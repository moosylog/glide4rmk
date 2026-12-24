// One status light as a card, styled like the effect cards: its name and icon,
// its colours as dots, how many keys have it, and (for a set lock light) the
// board with those keys lit. An unset card is small, with "+". A muted line
// says which other layers have it.

import type { LightingRgb8 } from "../../../model/lighting-types";
import { cssRgb } from "../../../model/lighting/color";
import { cardDots } from "../../../model/lighting/status-cards";
import { keyCards, type CardId } from "../../../model/lighting/status-match";
import { MiniBoard } from "../../shared/canvas/MiniBoard";
import { cx } from "../../shared/cx";
import { useWorkbench } from "../../shared/state";
import { useTerms } from "../../shared/terms";
import { CardIcon } from "./cardInfo";
import type { StatusCards } from "./useStatusCards";

const Dot = ({ color }: { color: LightingRgb8 }) => <span className="size-2.5 shrink-0 rounded-full border border-cap-edge" style={{ background: cssRgb(color) }} />;

export function StatusCard({ card, cards, picture }: { card: CardId; cards: StatusCards; /** Set, it shows the board. */ picture?: boolean }) {
  const { bundle } = useWorkbench();
  const term = useTerms();
  const { layer, rules, set, byLayer, builtIn, active, lights } = cards;
  const leds = set.get(card) ?? [];
  const has = leds.length > 0;
  const chosen = active === card;
  const own = has ? leds.flatMap((led) => keyCards(rules, layer, led).find((each) => each.card === card)?.rules ?? []) : [];
  const firmware = !has ? builtIn.get(card) : undefined;
  const dots = cardDots(has ? own : (firmware ?? []).map((rule) => ({ rule })));
  const elsewhere = byLayer.flatMap((found, index) => (index !== layer && found.has(card) ? [cards.nameOfLayer(index)] : []));
  const line = [
    firmware && term("status.builtIn"),
    elsewhere.length > 0 && term(has ? "status.alsoOn" : "status.on", { layers: elsewhere.join(", ") }),
  ].filter(Boolean).join(" · ");
  const lit = new Set(leds);

  return (
    <button
      type="button"
      data-status-card={card}
      data-set={has || undefined}
      aria-pressed={chosen}
      disabled={!lights.writable}
      onClick={() => void cards.click(card)}
      className={cx(
        "flex min-w-0 cursor-pointer flex-col justify-start gap-1 rounded-lg border px-2.5 py-1.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        chosen ? "border-accent bg-accent-dim text-ink" : "border-line-strong text-mute enabled:hover:border-mute enabled:hover:text-ink",
      )}
    >
      {/* A name that leaves no room for the count and dots sends them to the next line. */}
      <span className="flex w-full min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
        <span className="flex max-w-full flex-auto items-center gap-1.5">
          <span className="shrink-0"><CardIcon card={card} /></span>
          <span className="min-w-0 flex-1 truncate text-body font-semibold">{cards.nameOf(card)}</span>
          {!has && <span aria-hidden className="shrink-0 text-ui leading-4 text-faint">+</span>}
        </span>
        {(leds.length > 1 || dots.length > 0) && (
          <span className="flex shrink-0 items-center gap-1.5">
            {leds.length > 1 && <span className="text-caption text-faint">{term("lights.several", { count: leds.length })}</span>}
            {dots.slice(0, 3).map((color) => <Dot key={cssRgb(color)} color={color} />)}
          </span>
        )}
      </span>
      {has && picture && (
        <span className="block h-11 w-full">
          <MiniBoard
            model={bundle.model}
            tiny
            marked={(key) => key.ledId !== undefined && lit.has(key.ledId)}
            colorOf={() => (dots[0] ? cssRgb(dots[0]) : undefined)}
          />
        </span>
      )}
      {line && <span className="block truncate text-caption text-faint">{line}</span>}
    </button>
  );
}

export const CARD_GRID = "grid grid-cols-3 items-start gap-1.5 max-sm:grid-cols-2";
