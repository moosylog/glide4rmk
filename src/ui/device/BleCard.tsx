// The keyboard's Bluetooth profiles, numbered from 1: which computer it types
// to, switching, and forgetting one (or all) from the ⋮ menu after asking.
// Follow the cable sits under them. All at once, never drafted (ADR 0056).

import { useEffect, useState } from "react";
import { bleProfilesOf } from "../../capabilities";
import { selectedBle } from "../../model/device-state";
import type { IoResult } from "../../workbench";
import { errorMessage } from "../../session/errors";
import { cx } from "../shared/cx";
import { BleIcon, MoreIcon } from "../shared/icons";
import { Button, Chip, Panel, SectionLabel } from "../shared/kit";
import { askConfirm } from "../shared/messages/store";
import { RowMenu } from "../shared/RowMenu";
import { useDevice, useWorkbench } from "../shared/state";
import { useTerms } from "../shared/terms";
import { useCapabilities } from "../shared/use-capabilities";
import { useRowMenu } from "../shared/use-row-menu";
import { AutoSwitchToggle } from "./AutoSwitchToggle";

export function BleCard() {
  const { io } = useWorkbench();
  const term = useTerms();
  const device = useDevice();
  const profiles = bleProfilesOf(useCapabilities());
  const menu = useRowMenu<number>();
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState<{ message: string; locked: boolean } | null>(null);
  // The connection topic carries BLE state, so the card reads what the rest of
  // the workbench already has instead of keeping a second, staler copy.
  const status = device.connection ? selectedBle(device.connection) : null;

  useEffect(() => {
    if (device.connection !== null) return;
    let cancelled = false;
    io.loadBleStatus().catch((error) => {
      if (!cancelled) setRefusal({ message: errorMessage(error), locked: false });
    });
    return () => {
      cancelled = true;
    };
  }, [io, device.connection]);

  const run = async (change: () => Promise<IoResult>) => {
    setBusy(true);
    setRefusal(null);
    const result = await change();
    if (!result.ok) setRefusal({ message: result.message, locked: result.reason === "locked" });
    setBusy(false);
  };

  const forget = async (slot: number | "all") => {
    const all = slot === "all";
    const yes = await askConfirm({
      title: all ? term("ble.askForgetAll") : term("ble.askForget", { slot: slot + 1 }),
      body: term("ble.askForgetBody"),
      confirmLabel: all ? term("ble.forgetAll") : term("ble.forget"),
      danger: true,
    });
    if (yes) await run(() => (all ? io.forgetAllBleProfiles() : io.forgetBleProfile(slot)));
  };

  return (
    <Panel className="p-4" data-card="bluetooth">
      <div className="flex items-center justify-between gap-2">
        <SectionLabel>{term("ble.profiles")}</SectionLabel>
        {status && (
          <Chip tone={status.state === "Connected" ? "accent" : "neutral"}>
            <BleIcon size={11} />
            {term(`ble.state.${status.state}`)}
          </Chip>
        )}
      </div>
      <div className="mt-2 flex flex-col gap-1">
        {Array.from({ length: profiles }, (_, slot) => {
          const active = status?.profile === slot;
          return (
            <div key={slot} className={cx("flex min-h-10 items-center gap-2.5 rounded-lg border px-3 py-1", active ? "border-accent-deep bg-accent-dim/20" : "border-line bg-raised")}>
              <span className={cx("text-body", active ? "text-accent" : "text-ink")}>
                {term("ble.profile")} {slot + 1}
              </span>
              {active && <Chip tone="accent">{term("ble.active")}</Chip>}
              <div className="flex-1" />
              {!active && (
                <Button variant="ghost" className="px-2 py-0.5 text-small" disabled={busy} title={term("ble.switchTitle", { slot: slot + 1 })} onClick={() => void run(() => io.switchBleProfile(slot))}>
                  {term("ble.switch")}
                </Button>
              )}
              <button
                type="button"
                aria-label={`${term("ble.profile")} ${slot + 1}: ${term("ble.more")}`}
                disabled={busy}
                onClick={(event) => menu.openFrom(event, slot)}
                className="cursor-pointer rounded-md p-1.5 text-mute hover:bg-hover hover:text-ink disabled:opacity-40"
              >
                <MoreIcon size={14} />
              </button>
            </div>
          );
        })}
      </div>
      {menu.at && (
        <RowMenu
          x={menu.at.x}
          y={menu.at.y}
          label={`${term("ble.profile")} ${menu.at.id + 1}`}
          items={[
            { id: "forget", label: term("ble.forget"), danger: true },
            { id: "all", label: term("ble.forgetAll"), danger: true },
          ]}
          onAction={(id) => void forget(id === "all" ? "all" : (menu.at?.id ?? 0))}
          onClose={menu.close}
        />
      )}
      {refusal && <div className="mt-2 text-body text-danger">{refusal.locked ? term("device.locked") : term("device.notChanged", { message: refusal.message })}</div>}
      <div className="mt-2">
        <AutoSwitchToggle />
      </div>
    </Panel>
  );
}
