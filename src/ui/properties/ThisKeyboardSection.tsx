// Properties → This keyboard: what a person looks up or changes about the
// keyboard itself (battery, firmware, Bluetooth, Follow the cable), with About,
// Advanced and Reset and flashing folded. Each part is drawn only where the
// keyboard has it; everything here happens at once (ADR 0056).

import { useEffect } from "react";
import { describeSplitTransport } from "../../model/device-state";
import { BatteryCard } from "../device/BatteryCard";
import { BleCard } from "../device/BleCard";
import { BuildCard } from "../device/BuildCard";
import { DangerZone } from "../device/DangerZone";
import { DiagnosticsCard, LightingReport } from "../device/DiagnosticsCard";
import { FirmwareUpdateCard } from "../device/FirmwareUpdateCard";
import { IdentityCard } from "../device/IdentityCard";
import { LightingOutputCard } from "../device/LightingOutputCard";
import { SplitLatencyCard } from "../device/SplitLatencyCard";
import { Panel, Row } from "../shared/kit";
import { useDevice, useWorkbench } from "../shared/state";
import { useTerms } from "../shared/terms";
import { useCapabilities, useOffer } from "../shared/use-capabilities";
import { hasLighting } from "../../workbench/properties-tabs";
import { Fold } from "./Fold";

export function ThisKeyboardSection() {
  const { bundle, io } = useWorkbench();
  const term = useTerms();
  const device = useDevice();
  const capabilities = useCapabilities();
  const radio = useOffer("device.bluetooth").offered && (capabilities.get("bluetooth")?.slots ?? 0) > 0;
  const firmwareUpdate = useOffer("device.firmwareUpdate").offered;
  const splitLatency = useOffer("device.splitLatency").offered;
  const link = describeSplitTransport(device.splitTransport);

  useEffect(() => {
    void io.refreshDeviceState();
  }, [io]);

  return (
    <div className="flex max-w-xl flex-col gap-3">
      <BatteryCard />
      {firmwareUpdate && <FirmwareUpdateCard />}
      {radio && <BleCard />}
      <Fold id="about" title={term("keyboard.about")}>
        <IdentityCard />
        <BuildCard build={bundle.build} appSource={bundle.boardProfile?.appSource} />
      </Fold>
      <Fold id="advanced" title={term("keyboard.advanced")}>
        {link && (
          <Panel className="p-4">
            <Row label={term("keyboard.splitLink")}>{link}</Row>
          </Panel>
        )}
        {splitLatency && <SplitLatencyCard />}
        <DiagnosticsCard />
        {hasLighting((id) => capabilities.has(id)) && (
          <>
            <LightingOutputCard />
            <Panel className="p-4">
              <LightingReport />
            </Panel>
          </>
        )}
      </Fold>
      <Fold id="reset" title={term("device.dangerZone")}>
        <DangerZone />
      </Fold>
    </div>
  );
}
