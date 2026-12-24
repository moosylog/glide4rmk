// The keyboard's pointing devices as a list, beside an encoder in the side
// panel: what each does by default, Configure (its window, TouchpadWindow.tsx),
// remove, and adding a device by its firmware number. For boards whose devices
// have no place on the drawing; a pad drawn on the canvas opens from there.

import { useState } from "react";
import {
  POINTING_DEVICE_CAPACITY,
  activePointingDevices,
  addPointingDevice,
  removePointingDevice,
} from "../../model/pointing";
import type { PointingConfig } from "../../model/action-types";
import { PlusIcon, TrashIcon, WarningIcon } from "../shared/icons";
import { Button, SectionLabel, TextInput } from "../shared/kit";
import { askConfirm } from "../shared/messages/store";
import { useWorkbench } from "../shared/state";
import { useCapabilities } from "../shared/use-capabilities";
import { PadIcon } from "../shared/canvas/PadIcon";
import { usePadLabel, usePadWords } from "./padWords";
import { openTouchpad } from "./touchpadWindow";

const firstFree = (used: Set<number>) => Array.from({ length: 256 }, (_, id) => id).find((id) => !used.has(id)) ?? 0;

export function DeviceList() {
  const { state, io } = useWorkbench();
  const capabilities = useCapabilities();
  const { term, summary } = usePadWords();
  const labelOf = usePadLabel();
  const config = state.want.pointing;
  const devices = config ? activePointingDevices(config) : [];
  const [newId, setNewId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!capabilities.has("pointing") || !config) return null;
  const nextId = newId ?? String(firstFree(new Set(devices.map((device) => device.device_id))));

  const edit = async (change: (config: PointingConfig) => PointingConfig) => {
    try {
      const result = await io.setPointing(change(config));
      setError(result.ok || result.guarded ? null : result.message);
      return result.ok;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
      return false;
    }
  };

  return (
    <div className="mt-4 flex flex-col gap-2 border-t border-line-soft pt-4" data-testid="pointing-devices">
      <div className="flex items-center justify-between">
        <SectionLabel>{term("review.pointing")}</SectionLabel>
        <span className="text-caption text-faint">
          {devices.length}/{POINTING_DEVICE_CAPACITY}
        </span>
      </div>
      {devices.map((device) => {
        const label = labelOf(device.device_id);
        return (
          <div key={device.device_id} className="flex items-center gap-2 rounded-lg border border-line bg-raised px-2.5 py-2">
            <PadIcon className="size-4 shrink-0 text-faint" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-body font-medium text-ink">{label}</div>
              <div className="truncate text-small text-faint">{summary(device.mode)}</div>
            </div>
            <Button variant="ghost" className="px-2 py-1" onClick={() => openTouchpad(device.device_id)}>
              Configure…
            </Button>
            <button
              type="button"
              title={`Remove ${label} and its layer settings`}
              aria-label={`Remove ${label}`}
              className="cursor-pointer text-faint hover:text-danger"
              onClick={() =>
                void askConfirm({
                  title: `Remove ${label}?`,
                  body: "Its settings and every layer's own setting for it are removed.",
                  confirmLabel: "Remove device",
                  danger: true,
                }).then((yes) => yes && edit((now) => removePointingDevice(now, device.device_id)))
              }
            >
              <TrashIcon size={12} />
            </button>
          </div>
        );
      })}
      <div className="flex items-center gap-2">
        <TextInput aria-label="New pointing device ID" type="number" min={0} max={255} value={nextId} onChange={(event) => setNewId(event.target.value)} className="w-20 py-1" />
        <Button
          variant="outline"
          className="flex-1 py-1"
          disabled={devices.length >= POINTING_DEVICE_CAPACITY}
          reason={`At most ${POINTING_DEVICE_CAPACITY} devices`}
          onClick={() => void edit((now) => addPointingDevice(now, Number(nextId))).then((ok) => ok && setNewId(null))}
        >
          <PlusIcon size={11} /> Add device
        </Button>
      </div>
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-danger/40 bg-danger-dim/20 px-2.5 py-2 text-small text-danger">
          <WarningIcon size={13} className="mt-0.5 shrink-0" />
          <span className="min-w-0 flex-1">{error}</span>
        </div>
      )}
    </div>
  );
}
