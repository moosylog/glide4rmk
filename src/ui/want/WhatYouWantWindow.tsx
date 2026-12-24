// "What do you want to do?", as GLIDE's (its ui/flowModals.jsx
// CommandPaletteModal): a search box near the top of the screen; before a
// search, every place this keyboard offers ("How do I…"); while searching, the
// Flows and places that match, best first (workbench/what-you-want.ts). Each
// row is one click: a Flow opens in the Flows window, a place opens its
// screen, its Properties tab or its touchpad's window.

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Flow } from "../../operations/flows";
import { sectionTerm, type SectionId } from "../shared/areas";
import { shippedFlows } from "../../workbench/flow-catalog";
import { flowBoard } from "../../workbench/flows";
import { findWhatYouWant, placesOffered, type PlaceId, type WantAnswer, type WantFacts } from "../../workbench/what-you-want";
import { SearchIcon, CloseIcon } from "../shared/icons";
import { cx } from "../shared/cx";
import { useWorkbench } from "../shared/state";
import { useCapabilities } from "../shared/use-capabilities";
import { useTerms, type TermId } from "../shared/terms";
import { openFlow } from "../flows/store";
import { openLights } from "../lighting/openLights";
import { openProperties } from "../properties/store";
import { openTouchpad } from "../pointing/touchpadWindow";
import { closeWhatYouWant, useWhatYouTyped } from "./store";

/** Each place's words (ui/shared/terms-want.ts): a place without them fails the typecheck. */
const titleOf = (place: PlaceId): TermId => `want.${place}`;
const tipOf = (place: PlaceId): TermId => `want.${place}.tip`;

const ROW = "flex w-full cursor-pointer items-center gap-3 rounded-xl border border-transparent p-2.5 text-left text-body transition-all hover:border-line-strong hover:bg-raised";

function Group({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="px-1 text-caption font-semibold uppercase tracking-widest text-mute">{heading}</div>
      {children}
    </div>
  );
}

export function WhatYouWantWindow({ sections }: { sections: readonly SectionId[] }) {
  const term = useTerms();
  const { bundle, state, dispatch } = useWorkbench();
  const capabilities = useCapabilities();
  const [typed, setTyped] = useWhatYouTyped();
  const [flows, setFlows] = useState<Flow[]>([]);

  useEffect(() => {
    let live = true;
    void shippedFlows().then((loaded) => live && setFlows(loaded.flows));
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && closeWhatYouWant();
    window.addEventListener("keydown", onKey);
    return () => {
      live = false;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const capabilityIds = useMemo(() => capabilities.list().map(({ id }) => id as string), [capabilities]);
  const facts = useMemo<WantFacts>(
    () => ({
      flows,
      board: flowBoard(bundle, capabilityIds, state.notes.modules, state.notes.keyGroups),
      has: (capability) => capabilityIds.includes(capability),
      sections,
      connected: bundle.session.kind !== "offline",
      pads: bundle.model.pointingDevices.map(({ id, label }) => ({ id, label })),
    }),
    [flows, bundle, capabilityIds, state.notes.modules, state.notes.keyGroups, sections],
  );

  const searching = typed.trim().length > 0;
  const answers = searching ? findWhatYouWant(facts, typed) : placesOffered(facts);
  const found = answers.filter((answer) => answer.kind === "flow");
  const places = answers.filter((answer) => answer.kind === "place");

  const go = ({ target }: WantAnswer) => {
    closeWhatYouWant();
    if (target.kind === "flow") openFlow(target.uid);
    else if (target.kind === "section") dispatch({ type: "show", mode: target.section });
    else if (target.kind === "properties") openProperties(target.tab);
    else if (target.kind === "lights") openLights(dispatch, target.tab);
    else {
      dispatch({ type: "show", mode: "keymap" });
      openTouchpad(target.pad);
    }
  };
  const where = ({ target }: WantAnswer, pad?: string): string =>
    target.kind === "section" ? term(sectionTerm(target.section)) : target.kind === "properties" ? term("properties.title") : target.kind === "lights" ? term("lights.lights") : (pad ?? "");

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-well/80 pt-[12vh] backdrop-blur-md max-sm:pt-0" onClick={closeWhatYouWant}>
      <div
        role="dialog"
        aria-label={term("want.button")}
        onClick={(event) => event.stopPropagation()}
        className="mx-4 flex max-h-[70dvh] w-full max-w-xl flex-col rounded-2xl border border-line-strong bg-panel p-4 shadow-2xl max-sm:mx-0 max-sm:h-full max-sm:max-h-full max-sm:max-w-none max-sm:rounded-none"
      >
        <div className="relative mb-3 flex shrink-0 items-center gap-2">
          <SearchIcon size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-mute" />
          <input
            autoFocus
            type="text"
            data-testid="want-search"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder={term(capabilities.has("lighting.state") ? "want.placeholder" : "want.placeholderNoLights")}
            aria-label={term("want.button")}
            className="w-full rounded-xl border border-line-strong bg-raised py-2.5 pr-3 pl-9 text-ui text-ink placeholder:text-mute focus:border-accent"
          />
          <button type="button" data-testid="want-close" aria-label="Close" onClick={closeWhatYouWant} className="shrink-0 cursor-pointer px-1 text-mute hover:text-ink">
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="-mx-2 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-2">
          {!searching && <p className="px-1 py-2 text-body italic text-mute">{term("want.intro")}</p>}
          {searching && answers.length === 0 && (
            <p data-testid="want-nothing" className="py-4 text-center text-body italic text-mute">{term("want.nothing", { query: typed.trim() })}</p>
          )}

          {found.length > 0 && (
            <Group heading={term("flows.title")}>
              {found.map((answer) => answer.kind === "flow" && (
                <button key={answer.id} type="button" data-testid={`want-${answer.id}`} onClick={() => go(answer)} className={ROW}>
                  <span className="w-7 shrink-0 text-center text-heading">{answer.flow.icon}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-ink">{answer.flow.title}</span>
                    {answer.flow.subtitle && <span className="block truncate text-mute">{answer.flow.subtitle}</span>}
                  </span>
                  <span className="shrink-0 whitespace-nowrap text-caption text-faint">{answer.flow.category}</span>
                </button>
              ))}
            </Group>
          )}

          {places.length > 0 && (
            <Group heading={term("want.places")}>
              {places.map((answer) => answer.kind === "place" && (
                <button key={answer.id} type="button" data-testid={`want-${answer.id}`} onClick={() => go(answer)} className={cx(ROW, "items-start")}>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">{term(titleOf(answer.place), { pad: answer.pad ?? "" })}</span>
                    <span className="mt-0.5 block text-mute">{term(tipOf(answer.place))}</span>
                  </span>
                  <span className="shrink-0 whitespace-nowrap pt-0.5 text-small font-semibold text-accent">{where(answer, answer.pad)} →</span>
                </button>
              ))}
            </Group>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
