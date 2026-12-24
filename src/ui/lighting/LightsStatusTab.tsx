// The Lights panel's Status tab: the lights that follow the keyboard's state,
// as cards, for the layer shown. The three lock lights are on top, everything
// else under Advanced. The light being edited is in the panel's left column
// (status/StatusLightPanel.tsx). A keyboard without a rule table only says
// what it has.

import { useEffect, useRef } from "react";
import type { KeyView } from "../../model/keyboard";
import { layerName } from "../shared/layer-names";
import { SectionLabel } from "../shared/kit";
import { useWorkbench } from "../shared/state";
import { useTerms } from "../shared/terms";
import { useCapabilities } from "../shared/use-capabilities";
import { layerMetadataOf } from "../../workbench/wanted";
import { FirmwareRulesPanel } from "./FirmwareRulesPanel";
import { LOCK_CARDS } from "./status/cardNames";
import { StatusAdvanced } from "./status/StatusAdvanced";
import { CARD_GRID, StatusCard } from "./status/StatusCard";
import { StatusLightPanel } from "./status/StatusLightPanel";
import { statusStore, useStatusStore } from "./status/statusStore";
import { useStatusCards } from "./status/useStatusCards";
import { StatusSetupsInFlows } from "./StatusSetupsInFlows";

function StatusCardsTab({ stacked }: { stacked: boolean }) {
  const cards = useStatusCards();
  const term = useTerms();
  const { layer } = cards;

  // The next key on the board, for a card waiting for one.
  useEffect(() => {
    const taken = async (key: KeyView, mode: "assign" | "add") => {
      const { card } = statusStore.get();
      if (!card) return;
      if (key.ledId === undefined) return void cards.assign(card, [key]);
      statusStore.set({ picking: null, byCard: true });
      cards.selectKey(key);
      if (mode === "assign" || !cards.set.get(card)?.includes(key.ledId)) await cards.assign(card, [key]);
    };
    const stops = (["assign", "add"] as const).map((mode) => statusStore.onPick(mode, (key) => void taken(key, mode)));
    return () => stops.forEach((stop) => stop());
  });

  // Stacked, the light's settings are below the cards: bring them into view,
  // but not while a card waits for a key, which needs the board.
  const panel = useRef<HTMLDivElement>(null);
  const { reveal } = useStatusStore();
  useEffect(() => {
    if (!reveal) return;
    statusStore.set({ reveal: false });
    if (!statusStore.get().picking) panel.current?.scrollIntoView({ block: "nearest" });
  }, [reveal]);

  // Another layer, or leaving the tab, ends a pick.
  const stop = cards.stopPicking;
  useEffect(() => () => stop(), [layer]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className={CARD_GRID}>
        {LOCK_CARDS.map((card) => (
          <StatusCard key={card} card={card} cards={cards} picture />
        ))}
      </div>
      {cards.picking && <p className="text-small text-accent">{term(cards.picking === "keys" ? "status.pickKeys" : "lights.pickKey")}</p>}
      <StatusAdvanced cards={cards} />
      {stacked && (
        <div ref={panel} className="empty:hidden">
          <StatusLightPanel />
        </div>
      )}
    </>
  );
}

export function LightsStatusTab({ stacked = false }: { stacked?: boolean }) {
  const { state } = useWorkbench();
  const term = useTerms();
  const capabilities = useCapabilities();
  if (capabilities.has("lighting.rules")) {
    return (
      <div className="flex flex-col gap-3" data-lights-status>
        <StatusCardsTab stacked={stacked} />
      </div>
    );
  }
  const name = layerName(layerMetadataOf(state), state.view.uiLayer);
  return (
    <div className="flex flex-col gap-4" data-lights-status>
      <div>
        <SectionLabel>{term("lights.statusOn", { layer: name })}</SectionLabel>
        <p className="mt-1 text-small text-faint">{term("lights.statusNone", { layer: name })}</p>
      </div>
      <StatusSetupsInFlows />
      {capabilities.has("lighting.compiled") && <FirmwareRulesPanel />}
    </div>
  );
}
