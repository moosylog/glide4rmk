// The left side panel, as in GLIDE: the keymap's contents as lists. Layers
// (add one with the button under them, AddLayer.tsx; pick one, and from its ⋮ menu or a right-click: rename, copy, paste, move,
// delete, and copy or clear its lights; Ctrl/⌘-click picks several to copy, Ctrl/⌘ C and V in the list copy
// and paste) and Combos (ComboList.tsx; a row opens Focus Mode), and
// under them the way into the Behavior Library (behaviors/BehaviorLibrary.tsx).
// The panel never edits a key; it chooses what the canvas and the editor show:
// Layers closes a combo open in Focus Mode, as Done does, so the canvas shows
// the layer again.

import { useEffect, useMemo, useState } from "react";
import { layerName } from "../shared/layer-names";
import { occupiedLayers } from "../../model/layer-names";
import { pointingDraftDirty } from "../../workbench";
import { unsafeToRewrite } from "../../workbench/io-layers";
import { useBusy, useDevice, useWorkbench } from "../shared/state";
import { useCapabilities, useCapability } from "../shared/use-capabilities";
import { askConfirm, showToast } from "../shared/messages/store";
import { deletionBlockedMessage, layerDeletionBlockers } from "../../workbench/layer-impact";
import { useTerms } from "../shared/terms";
import { cx } from "../shared/cx";
import { GripIcon, MoreIcon } from "../shared/icons";
import { RowMenu, type MenuEntry } from "../shared/RowMenu";
import { useRowMenu } from "../shared/use-row-menu";
import { ComboList } from "./ComboList";
import { useLayerLightsMenu } from "./useLayerLightsMenu";
import { AddLayer } from "./AddLayer";
import { useComboFocus } from "../keymap/useComboFocus";
import { BehaviorLibrary, LibraryEntry } from "../behaviors/BehaviorLibrary";
import type { LibraryKind } from "../behaviors/library";
import { useRowDrag } from "./useRowDrag";
import { useMagicClipboard } from "../clipboard/useMagicClipboard";
import { usePick } from "../clipboard/usePick";
import { ListPaste, PickBar } from "../clipboard/ListClipboard";
import { onClipKeys, PICKED } from "../clipboard/listKeys";
import { copyLabel, listPasteLabel, pasteBlocked } from "../clipboard/clipBar";
import { layerMetadataOf } from "../../workbench/wanted";
import { LayerDetails } from "../details/RowDetails";
import { inDraft } from "../../model/link-state";
import { analyzeUsage, layerReach, usageInputOf, type LayerReach, type SiteTarget } from "../../workbench/usage";
import { useGoToSite } from "../behaviors/useGoToSite";

/** GLIDE's drop line (its .drop-line-before/after): where a dragged layer lands,
 *  a 3 px accent line with a glow in the gap above or below the row. */
const DROP_LINE =
  "before:pointer-events-none before:absolute before:inset-x-1.5 before:z-20 before:h-[3px] before:rounded-full before:bg-accent before:shadow-[0_0_10px_var(--color-accent)] before:content-['']";

type List = "layers" | "combos";

/** `value` null: neither list is on show (the Behavior Library is). A keyboard without combos has the layers alone. */
function ListSwitch({ value, onChange }: { value: List | null; onChange: (list: List) => void }) {
  const term = useTerms();
  const hasCombos = useCapability("combos") !== undefined;
  return (
    <div className="flex gap-1 rounded-lg border border-line bg-raised p-1 shadow-inner">
      {(
        [
          ["layers", term("layers.heading")],
          ["combos", term("section.combos")],
        ] as const
      ).filter(([id]) => id !== "combos" || hasCombos).map(([id, label]) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={cx(
            "flex-1 cursor-pointer rounded-md py-1.5 text-small font-semibold uppercase tracking-widest transition-all duration-150",
            value === id ? "bg-accent-fill text-on-accent shadow-sm" : "text-mute hover:text-ink",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/** One line under a layer row nothing can reach: why, and the place that would turn it on, a click away. */
function LayerReachNote({ reach, empty, onGo }: { reach: LayerReach | null; empty: boolean; onGo: (target: SiteTarget | null) => void }) {
  const term = useTerms();
  if (reach === null) return null;
  const place = "basis-full pb-2 pl-7 pr-2 -mt-1.5 text-left text-small";
  const line = cx(place, "text-warn");
  // An empty layer is one still being made: a next step in grey, not a warning.
  if (reach.kind === "nothing" && empty) return <p data-testid="layer-reach" className={cx(place, "text-mute")}>{term("layers.reachEmpty")}</p>;
  if (reach.kind === "nothing") return <p data-testid="layer-reach" className={line}>{term("layers.reachNothing")}</p>;
  const [first, ...more] = reach.sites;
  const where = more.length > 0 ? `${first.label} +${more.length}` : first.label;
  return (
    <button
      type="button"
      data-testid="layer-reach"
      title={reach.sites.map(({ label }) => label).join("\n")}
      onClick={() => onGo(first.target)}
      className={cx(line, "cursor-pointer hover:underline")}
    >
      {term("layers.reachFrom", { where })}
    </button>
  );
}

function LayerList({ onPicked }: { onPicked?: () => void }) {
  const { bundle, state, dispatch, io } = useWorkbench();
  const busy = useBusy();
  const device = useDevice();
  const capabilities = useCapabilities();
  const menu = useRowMenu<number>();
  const rows = useRowDrag((from, to) => void io.moveLayer(from, to));
  const term = useTerms();
  const magic = useMagicClipboard();
  const pick = usePick<number>();
  const lights = useLayerLightsMenu();
  const [renaming, setRenaming] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [details, setDetails] = useState<number | null>(null);
  // A layer added or removed elsewhere ends a rename; a refreshed copy of the
  // same names (switching layer on a keyboard) must not, or double-click never sticks.
  const metadata = layerMetadataOf(state);
  const layerCount = metadata?.length;
  useEffect(() => setRenaming(null), [layerCount]);

  const numLayers = bundle.caps.num_layers;
  const layers = occupiedLayers(metadata, numLayers);
  const canRename = metadata !== null;
  // A layer nothing can reach says so on its row, with the place that would turn it on a click away.
  const cols = bundle.caps.num_cols;
  const usage = useMemo(() => analyzeUsage(usageInputOf(state.want, cols)), [state.want, cols]);
  const reachOf = (layer: number) => {
    const found = usage.layers[layer];
    return found ? layerReach(found, metadata !== null || found.boundKeys > 0) : null;
  };
  const goTo = useGoToSite();
  const unsafe = unsafeToRewrite(state, {
    pointingSupported: capabilities.has("pointing"),
    lightingOutputSupported: capabilities.has("lighting.output"),
  });
  const block = unsafe !== null
    ? "This keyboard cannot change its layers yet"
    : busy.layerBusy
      ? term("layers.busy")
      : !inDraft(state) && pointingDraftDirty(state)
        ? "Wait for the pointing changes to reach the keyboard"
        : null;

  const remove = (layer: number) => {
    const label = layerName(layerMetadataOf(state), layer);
    // Say what still uses the layer now, before reading the keyboard to find out.
    const blockers = layerDeletionBlockers(
      {
        layers: state.want.layers,
        cols: bundle.caps.num_cols,
        layerMetadata: layerMetadataOf(state),
        combos: state.want.combos,
        morse: state.want.morse,
        forks: state.want.forks,
      },
      layer,
    );
    if (blockers.length > 0) {
      io.blockLayerDelete(deletionBlockedMessage(label, blockers));
      return;
    }
    void askConfirm({
      title: `Delete layer “${label}”?`,
      body: "Its keys are removed and the layers after it move up one place; keys that switch to those layers follow them. This cannot be undone.",
      confirmLabel: "Delete layer",
      danger: true,
    }).then(async (yes) => {
      if (!yes) return;
      const result = await io.deleteLayer(layer);
      if (result.ok) showToast(`Layer “${label}” deleted`, { tone: "ok" });
    });
  };

  const copy = (slots: readonly number[]) => {
    magic.copyLayers(slots);
    if (pick.picked.size > 0) pick.markCopied();
  };
  const held = magic.held;
  const noRoom =
    held?.kind === "layers" && layers.length + held.count > numLayers
      ? term("clip.noRoom", { used: layers.length, count: held.count, max: numLayers })
      : null;
  const pasteBlock = block ?? pasteBlocked(held, "layers", term) ?? noRoom;
  const paste = () => {
    pick.clear();
    if (pasteBlock === null) void magic.paste("layers");
    else showToast(pasteBlock, { tone: "danger" });
  };

  const items = (layer: number): MenuEntry[] => {
    const position = layers.indexOf(layer);
    return [
      { id: "rename", label: term("menu.rename"), disabled: !canRename, reason: "This keyboard does not store layer names" },
      "-",
      { id: "copy", label: copyLabel("layers", pick.rowsFor(layer).length, term) },
      { id: "paste", label: listPasteLabel(magic.held, "layers", term), disabled: pasteBlock !== null, reason: pasteBlock ?? undefined },
      { id: "details", label: term("details.show") },
      ...lights.entries(layer),
      "-",
      {
        id: "up",
        label: "Move up",
        disabled: block !== null || position <= 0,
        reason: block ?? "This is already the first layer",
      },
      {
        id: "down",
        label: "Move down",
        disabled: block !== null || position >= layers.length - 1,
        reason: block ?? "This is already the last layer",
      },
      "-",
      {
        id: "delete",
        label: "Delete",
        danger: true,
        disabled: block !== null || layers.length <= 1,
        reason: block ?? "A keyboard needs at least one layer",
      },
    ];
  };

  const act = (layer: number, id: string) => {
    if (id === "rename") {
      setName(layerName(layerMetadataOf(state), layer));
      setRenaming(layer);
    } else if (id === "copy") copy(pick.rowsFor(layer));
    else if (id === "paste") paste();
    else if (id === "details") setDetails(layer);
    else if (id === "up") void io.moveLayer(layer, layer - 1);
    else if (id === "down") void io.moveLayer(layer, layer + 1);
    else if (id === "delete") remove(layer);
  };

  return (
    <div data-clip-list className="flex flex-col gap-1.5" onKeyDown={onClipKeys(() => copy(pick.picked.size > 0 ? [...pick.picked] : [state.view.uiLayer]), paste)}>
      <PickBar kind="layers" count={pick.picked.size} copied={pick.copied} onCopy={() => copy([...pick.picked])} onClear={pick.clear} />
      {layers.map((layer) => {
        const picked = pick.isPicked(layer);
        // While rows are picked the active layer drops its own highlight.
        const active = layer === state.view.uiLayer && pick.picked.size === 0;
        const label = layerName(layerMetadataOf(state), layer);
        if (renaming === layer) {
          return (
            <form
              key={layer}
              onSubmit={(event) => {
                event.preventDefault();
                void io.renameLayer(layer, name).then((result) => {
                  if (result.ok) setRenaming(null);
                });
              }}
            >
              <input
                autoFocus
                onFocus={(event) => event.target.select()}
                value={name}
                maxLength={32}
                aria-label="Layer name"
                onChange={(event) => setName(event.target.value)}
                onBlur={() => setRenaming(null)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setRenaming(null);
                }}
                className="w-full rounded-xl border border-accent bg-panel px-3 py-2 text-body font-semibold text-ink outline-none"
              />
            </form>
          );
        }
        return (
          <div
            key={layer}
            data-row={layer}
            {...menu.rowProps(layer)}
            className={cx(
              "group relative flex flex-wrap items-center rounded-xl border transition-all duration-200",
              rows.drag?.from === layer && "border-dashed opacity-30",
              rows.edge(layer) && DROP_LINE,
              rows.edge(layer) === "top" && "before:-top-1.5",
              rows.edge(layer) === "bottom" && "before:-bottom-1.5",
              picked
                ? PICKED
                : active
                ? "border-accent bg-raised shadow-sm"
                : menu.openFor === layer
                  ? "border-line-strong bg-panel"
                  : "border-transparent hover:border-line-strong hover:bg-panel",
            )}
          >
            {block === null && layers.length > 1 && (
              <span
                {...rows.handle(layer)}
                aria-hidden
                title="Drag to reorder"
                className="ml-1.5 flex h-7 w-4 shrink-0 cursor-grab items-center justify-center text-faint hover:text-ink"
              >
                <GripIcon size={13} />
              </span>
            )}
            <button
              type="button"
              aria-current={active ? "true" : undefined}
              aria-pressed={pick.picked.size > 0 ? picked : undefined}
              onClick={(event) =>
                pick.click(event, layer, () => {
                  dispatch({ type: "show", layer });
                  onPicked?.();
                })
              }
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 py-2.5 pl-1.5 pr-1 text-left"
            >
              <span className="w-4 shrink-0 text-right font-mono text-caption text-faint">{layer}</span>
              <span className={cx("min-w-0 flex-1 truncate text-body font-semibold", active ? "text-accent" : "text-ink")}>
                {label}
              </span>
              {layer === device.currentLayer && layer !== state.view.uiLayer && (
                <span title="Active on the keyboard now" className="size-1.5 shrink-0 rounded-full bg-ok" />
              )}
            </button>
            <button
              type="button"
              aria-label={`Layer actions for ${label}`}
              title="Layer actions (or right-click the layer)"
              onClick={(event) => menu.openFrom(event, layer)}
              className={cx(
                "mr-1.5 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-mute transition-[opacity,visibility] hover:bg-hover hover:text-ink",
                active || menu.openFor === layer
                  ? "opacity-100"
                  : "sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100",
              )}
            >
              <MoreIcon size={15} />
            </button>
            <LayerReachNote reach={reachOf(layer)} empty={(usage.layers.find((each) => each.layer === layer)?.boundKeys ?? 0) === 0} onGo={goTo} />
          </div>
        );
      })}
      {menu.at && (
        <RowMenu
          x={menu.at.x}
          y={menu.at.y}
          label={layerName(layerMetadataOf(state), menu.at.id)}
          items={items(menu.at.id)}
          onAction={(id) => {
            if (!menu.at) return;
            act(menu.at.id, id);
            lights.act(menu.at, id);
          }}
          onClose={menu.close}
        />
      )}
      {lights.menu}
      {details !== null && <LayerDetails layer={details} onClose={() => setDetails(null)} />}
      <AddLayer
        onAdded={(layer, added) => {
          pick.clear();
          setName(added);
          setRenaming(layer);
        }}
      />
      <ListPaste kind="layers" onPaste={paste} blocked={block ?? noRoom} />
      {busy.layerError && (
        <p role="alert" className="mt-1 px-1 text-small leading-relaxed text-danger">
          {busy.layerError}
        </p>
      )}
    </div>
  );
}

/** The panel; on a phone it is a drawer the top bar opens. `libraryKinds`:
 *  the Behavior Library lists this keyboard has (none: no library). */
export function SidePanel({ onPicked, libraryKinds = [] }: { onPicked?: () => void; libraryKinds?: LibraryKind[] }) {
  const [list, setList] = useState<List>("layers");
  const [library, setLibrary] = useState(false);
  const combo = useComboFocus();
  const pick = (next: List) => {
    if (next === "layers") combo?.done();
    setList(next);
    setLibrary(false);
  };
  return (
    <aside className="flex h-full w-full min-w-0 flex-col border-r border-line bg-bg">
      <div className="shrink-0 border-b border-line bg-panel p-3">
        <ListSwitch value={library ? null : list} onChange={pick} />
        {libraryKinds.length > 0 && <LibraryEntry open={library} onToggle={() => setLibrary((shown) => !shown)} />}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {library ? <BehaviorLibrary kinds={libraryKinds} /> : list === "layers" ? <LayerList onPicked={onPicked} /> : <ComboList onPicked={onPicked} />}
      </div>
    </aside>
  );
}
