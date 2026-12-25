// Review & send: what the draft changes, grouped (keys and lighting per layer,
// encoders, slots, layers, settings, lock and battery lights), each group with its own Discard, then
// Send, which writes it all to the keyboard in one go and says how it went.
// When Guard finds something broken it says so, with the way to Guard; Send stays.
// Discard all drops the whole draft, after the same question as a group of it
// would get nowhere else. The window is the confirm box's kind, a modal
// <dialog>: focus stays inside and Escape closes it.

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { layerName } from "../shared/layer-names";
import { useWorkbench } from "../shared/state";
import { Button } from "../shared/kit";
import { CloseIcon, ShieldAlertIcon, SpinnerIcon } from "../shared/icons";
import { openCheckLayout } from "../check/store";
import { useGuardLevel } from "../check/useGuardLevel";
import { keyChanges, type DraftGroup } from "../../workbench/draft/changes";
import type { KeyAction } from "../../model/action-types";
import { keyAtPosition, keyPlaceName } from "../../model/key-address";
import { useKeyText } from "../shared/useKeyText";
import type { LayerStructure } from "../../model/layer-structure";
import { useDraft } from "./useDraft";
import { useTerms, type TermLookup } from "../shared/terms";
import { layerMetadataOf } from "../../workbench/wanted";

/** How many keys of a group are spelled out; the rest are counted. */
const SHOWN = 4;

/** A keys group key by key: where it is, then what it does now and after Send. */
function KeyChanges({ group }: { group: DraftGroup }) {
  const { bundle, state } = useWorkbench();
  const keyText = useKeyText();
  const term = useTerms();
  const cols = bundle.caps.num_cols;
  const changes = keyChanges(state, group);
  const words = (before: KeyAction, after: KeyAction) => {
    const [a, b] = [keyText.glyph(before).text, keyText.glyph(after).text];
    // The legend where it tells the two apart, else the sentence.
    return a && b && a !== b ? `${a} → ${b}` : `${keyText.describe(before)} → ${keyText.describe(after)}`;
  };
  return (
    <ul className="text-small text-mute">
      {changes.slice(0, SHOWN).map(({ offset, before, after }) => (
        <li key={offset} data-testid="review-change">
          {keyPlaceName(keyAtPosition(bundle.model.keys, { row: Math.floor(offset / cols), col: offset % cols }))}: <span className="text-ink">{words(before, after)}</span>
        </li>
      ))}
      {changes.length > SHOWN && <li>{term("review.moreKeys", { count: changes.length - SHOWN })}</li>}
    </ul>
  );
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const quoted = (names: readonly string[]) => names.map((name) => `“${name}”`).join(", ");

/** A layer delete, add or move as one line: what happened to the layers, then how much it rewrites
 *  (the moved layers' keys and lights, and every reference to them; ADR 0062). */
function structureText(structure: LayerStructure, count: number, term: TermLookup): { title: string; count: string } {
  const parts = [
    structure.deleted.length > 0 && `${quoted(structure.deleted)} deleted`,
    structure.added.length > 0 && `${quoted(structure.added)} added`,
    structure.moved > 0 && `${plural(structure.moved, "layer")} moved`,
  ].filter(Boolean);
  return {
    title: term("review.layersChanged", { parts: parts.join(", ") }),
    count: `${plural(count, "change")}, the moved layers' keys and lights and what names them`,
  };
}

function groupText(group: DraftGroup, name: (layer: number) => string, term: TermLookup): { title: string; count: string } {
  switch (group.area) {
    case "keys":
      return {
        title: group.layer === undefined ? term("pick.keys") : term("review.keysOn", { layer: name(group.layer) }),
        count: plural(group.count, "key"),
      };
    case "encoders":
      return {
        title: group.layer === undefined ? term("device.encoders") : term("review.encodersOn", { layer: name(group.layer) }),
        count: group.count === 1 ? term("review.encoderOne") : term("review.encoderMany", { count: group.count }),
      };
    case "combos":
      return { title: term("section.combos"), count: plural(group.count, "combo") };
    case "morse":
      return {
        title: term("section.morse"),
        count: group.count === 1 ? term("review.morseOne") : term("review.morseMany", { count: group.count }),
      };
    case "forks":
      return {
        title: term("section.forks"),
        count: group.count === 1 ? term("review.forkOne") : term("review.forkMany", { count: group.count }),
      };
    case "lighting":
      return { title: group.layer === undefined ? term("rgb.layers") : term("rgb.layersOn", { layer: name(group.layer) }), count: plural(group.count, "key") };
    case "lightRules":
      return { title: term("rgb.status"), count: plural(group.count, "key") };
    case "macros":
      return { title: term("section.macros"), count: "changed" };
    case "layers":
      return group.structure
        ? structureText(group.structure, group.count, term)
        : { title: term("review.layerNames"), count: plural(group.count, "change") };
    case "profiles":
      return { title: term("review.profiles"), count: plural(group.count, "change") };
    case "pointing":
      return { title: term("review.pointing"), count: "changed" };
    case "settings":
      return { title: term("review.settings"), count: plural(group.count, "setting") };
    case "lightingControls":
      return { title: term("rgb.controls"), count: plural(group.count, "setting") };
  }
}

/** What is broken in the layout, before it is sent: a word and the way to Guard, never a stop. */
function GuardNotice({ onOpen }: { onOpen: () => void }) {
  const term = useTerms();
  const { level, count } = useGuardLevel();
  if (level !== "broken") return null;
  return (
    <div data-testid="review-guard" className="flex items-center gap-3 rounded-xl border border-danger px-3 py-2">
      <ShieldAlertIcon size={16} className="shrink-0 text-danger" />
      <span className="min-w-0 flex-1">
        <span className="block text-ui font-semibold text-ink">
          {count === 1 ? term("review.guardOne") : term("review.guardMany", { count })}
        </span>
        <span className="block text-small text-mute">{term("review.guardWhy")}</span>
      </span>
      <Button className="shrink-0" onClick={onOpen}>
        {term("review.guardOpen")}
      </Button>
    </div>
  );
}

export function ReviewWindow({ onClose }: { onClose: () => void }) {
  const { bundle, state } = useWorkbench();
  const draft = useDraft();
  const term = useTerms();
  const name = (layer: number) => layerName(layerMetadataOf(state), layer);
  const keyboard = bundle.info.product_name || "the keyboard";
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal?.();
    // Closing hands the focus back to where it was.
    return () => element?.close?.();
  }, []);

  return createPortal(
    <dialog
      ref={dialog}
      aria-label="Review and send"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // A click on the backdrop lands on the dialog element itself.
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto w-[min(440px,calc(100vw-2rem))] rounded-2xl border border-line-strong bg-panel p-0 text-ink shadow-2xl backdrop:bg-well/70 backdrop:backdrop-blur-[1px]"
    >
      <div className="flex max-h-[80vh] flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-title font-bold text-ink">Send to {keyboard}</h2>
            <p className="text-small text-mute">
              {draft.size === 0
                ? "Nothing to send: the keyboard has every change."
                : `${plural(draft.size, "change")} not on the keyboard yet.`}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex size-7 cursor-pointer items-center justify-center rounded-md text-faint hover:bg-hover hover:text-ink">
            <CloseIcon size={11} />
          </button>
        </div>

        {draft.groups.length > 0 && (
          <ul className="flex min-h-0 flex-col gap-1.5 overflow-y-auto">
            {draft.groups.map((group) => {
              const text = groupText(group, name, term);
              return (
                <li key={`${group.area}:${group.layer ?? ""}`} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2">
                  <span className="size-2 shrink-0 rounded-full bg-accent" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-ui font-semibold text-ink">{text.title}</span>
                    <span className="block text-small text-mute">{text.count}</span>
                    <KeyChanges group={group} />
                  </span>
                  <button
                    type="button"
                    disabled={draft.sending}
                    onClick={() => void draft.discardGroup(group)}
                    className="cursor-pointer text-small text-mute underline-offset-2 hover:text-ink hover:underline disabled:opacity-40"
                  >
                    Discard
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {draft.size > 0 && (
          <GuardNotice
            onOpen={() => {
              onClose();
              openCheckLayout();
            }}
          />
        )}

        <p className="text-small text-faint">{term("review.atOnce")}</p>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {draft.size > 0 && (
            <Button
              variant="ghost"
              className="mr-auto"
              disabled={draft.sending}
              reason="Sending"
              onClick={() => void draft.discard().then((done) => done && onClose())}
            >
              {term("review.discardAll")}
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            {term("button.keepEditing")}
          </Button>
          <Button
            variant="primary"
            disabled={draft.size === 0 || draft.sending}
            reason={draft.sending ? "Sending" : "Nothing to send"}
            onClick={() => void draft.send().then((done) => done && onClose())}
          >
            {draft.sending ? (
              <>
                <SpinnerIcon size={13} /> {draft.sendingText}
              </>
            ) : (
              `Send ${plural(draft.size, "change")}`
            )}
          </Button>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
