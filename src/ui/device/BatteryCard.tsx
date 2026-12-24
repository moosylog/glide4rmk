// The battery of each part of the keyboard that reports one, and whether the
// other parts of a split keyboard are linked. The first part's battery is kept
// current by the keyboard; the others are read when the card opens.

import { useEffect, useState } from "react";
import type { PeripheralStatus } from "../../model/device-state";
import type { BatteryStatus } from "../../model/device-state";
import { ask } from "../../workbench/queries";
import { BatteryGlyph } from "../shared/icons";
import { Panel, SectionLabel } from "../shared/kit";
import { useDevice, useWorkbench } from "../shared/state";
import { useTerms } from "../shared/terms";
import { useCapabilities, useOffer } from "../shared/use-capabilities";

/** The other parts of a split keyboard, as they answer; null while asking. */
function useOtherParts(): Array<PeripheralStatus | null> {
  const { bundle } = useWorkbench();
  const { session } = bundle;
  const capabilities = useCapabilities();
  const count = useOffer("device.peripherals").offered ? (capabilities.get("split")?.slots ?? 0) : 0;
  const [parts, setParts] = useState<Array<PeripheralStatus | null>>([]);
  useEffect(() => {
    let cancelled = false;
    setParts(Array.from({ length: count }, () => null));
    for (let slot = 0; slot < count; slot++) {
      ask({ bundle: { session } }, "split_half", { slot }).then(
        (part) => {
          if (!cancelled) setParts((all) => all.map((one, i) => (i === slot ? part : one)));
        },
        () => {},
      );
    }
    return () => {
      cancelled = true;
    };
  }, [session, count]);
  return parts;
}

function Level({ battery }: { battery: Extract<BatteryStatus, object>["Available"] }) {
  const term = useTerms();
  return (
    <span className="flex items-center gap-2">
      <BatteryGlyph level={battery.level ?? null} charging={battery.charge_state === "Charging"} size={22} />
      <span className="tnum text-body text-ink">{battery.level != null ? `${battery.level}%` : "—"}</span>
      {battery.charge_state === "Charging" && <span className="text-small text-mute">{term("battery.charging")}</span>}
    </span>
  );
}

const levelOf = (status: BatteryStatus) => (status !== "Unavailable" ? status.Available : null);

export function BatteryCard() {
  const term = useTerms();
  const device = useDevice();
  const others = useOtherParts();
  const main = levelOf(device.battery);
  if (!main && others.every((part) => part === null || (part.connected && !levelOf(part.battery)))) return null;
  const name = (slot: number) => (others.length === 1 ? term("battery.other") : term("battery.part", { n: slot + 2 }));
  return (
    <Panel className="p-4" data-card="battery">
      <SectionLabel>{term("device.battery")}</SectionLabel>
      <div className="mt-2 flex flex-col divide-y divide-line-soft">
        {main && (
          <div className="flex items-center justify-between gap-3 py-1.5">
            <span className="text-body text-mute">{others.length > 0 ? term("battery.main") : term("battery.keyboard")}</span>
            <Level battery={main} />
          </div>
        )}
        {others.map((part, slot) => {
          if (!part) return null;
          const battery = levelOf(part.battery);
          if (part.connected && !battery) return null;
          return (
            <div key={slot} className="flex items-center justify-between gap-3 py-1.5">
              <span className="text-body text-mute">{name(slot)}</span>
              {part.connected && battery ? <Level battery={battery} /> : <span className="text-body text-warn">{term("battery.unlinked")}</span>}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
