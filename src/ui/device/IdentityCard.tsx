// What the keyboard says it is.

import { Panel, Row, SectionLabel } from "../shared/kit";
import { useWorkbench } from "../shared/state";
import { useTerms } from "../shared/terms";

const hex4 = (n: number) => `0x${n.toString(16).padStart(4, "0")}`;

export function IdentityCard() {
  const { bundle } = useWorkbench();
  const term = useTerms();
  const { info, protocol } = bundle;
  return (
    <Panel className="p-4">
      <SectionLabel>{term("device.identity")}</SectionLabel>
      <div className="mt-2 flex flex-col divide-y divide-line-soft">
        <Row label={term("device.product")}>{info.product_name}</Row>
        <Row label={term("device.manufacturer")}>{info.manufacturer}</Row>
        <Row label={term("device.serial")} mono>
          {info.serial_number || "—"}
        </Row>
        <Row label={term("device.vidPid")} mono>
          {hex4(info.vendor_id)} · {hex4(info.product_id)}
        </Row>
        <Row label={term("device.rmkFirmware")} mono>
          v{info.rmk_version.major}.{info.rmk_version.minor}.{info.rmk_version.patch}
        </Row>
        <Row label={term("device.rynkProtocol")} mono>
          v{protocol.major}.{protocol.minor}
        </Row>
      </div>
    </Panel>
  );
}
