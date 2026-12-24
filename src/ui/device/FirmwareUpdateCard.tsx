import { useEffect, useState } from "react";
import {
  firmwareInstallOrder,
  firmwareUpdateStatus,
  latestFirmwareRelease,
  type FirmwareRelease,
} from "../../firmware/releases";
import {
  installPreparedFirmware,
  nativeFirmwareInstallerAvailable,
  prepareFirmware,
} from "../../firmware/native";
import { describeBuild, parseBuildLabel } from "../../session/build-identity";
import { Button, Chip, Panel, Row, SectionLabel } from "../shared/kit";
import { errorMessage } from "../../session/errors";
import { useWorkbench } from "../shared/state";
import { askConfirm } from "../shared/messages/store";
import { useTerms } from "../shared/terms";
import { useHoldOpen } from "../properties/store";

export function FirmwareUpdateCard() {
  const { bundle, io } = useWorkbench();
  const term = useTerms();
  const firmware = bundle.boardProfile?.firmware;
  const [release, setRelease] = useState<FirmwareRelease | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activity, setActivity] = useState<string | null>(null);
  const [installError, setInstallError] = useState<string | null>(null);
  const automatic = nativeFirmwareInstallerAvailable();
  const [installing, setInstalling] = useState(false);
  useHoldOpen(installing);

  useEffect(() => {
    if (!firmware) return;
    const controller = new AbortController();
    setRelease(null);
    setLoadError(null);
    void latestFirmwareRelease(firmware, controller.signal)
      .then(setRelease)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setLoadError(errorMessage(error));
      });
    return () => controller.abort();
  }, [firmware]);

  if (!firmware) return null;

  const installed = bundle.build ? parseBuildLabel(bundle.build.label) : null;
  const status = firmwareUpdateStatus(installed, release);
  const current = status === "current";

  const install = async () => {
    if (!release) return;
    const yes = await askConfirm({
      title: term("firmware.askTitle", { version: release.tag }),
      body: term("firmware.askBody"),
      confirmLabel: term("firmware.askConfirm"),
      danger: true,
    });
    if (!yes) return;
    setInstallError(null);
    setInstalling(true);
    try {
      for (const { target, asset } of firmwareInstallOrder(release.targets)) {
        setActivity(`Downloading and verifying ${target.label}…`);
        const prepared = await prepareFirmware(asset, target.uf2FamilyId);
        setActivity(`Rebooting ${target.label} into its UF2 bootloader…`);
        await io.rebootToBootloader(target.bootloader);
        setActivity(`Flashing ${target.label}…`);
        await installPreparedFirmware(prepared.token, target.volumeLabels);
      }
      setActivity("Firmware installed. Reconnect after both halves finish rebooting.");
    } catch (error) {
      const message = errorMessage(error);
      setActivity(null);
      setInstallError(/\bLocked\b/i.test(message)
        ? "The keyboard's physical-presence lock is active. Unlock it on the keyboard, then try again."
        : message);
    } finally {
      setInstalling(false);
    }
  };

  return (
    <Panel className="p-4" data-card="firmware">
      <div className="flex items-center justify-between gap-3">
        <SectionLabel>{term("device.firmware")}</SectionLabel>
        {release && status !== "unidentified" && (
          <Chip tone={current ? "ok" : "accent"}>{term(current ? "firmware.current" : "firmware.newer")}</Chip>
        )}
      </div>
      <div className="mt-2 flex flex-col divide-y divide-line-soft">
        <Row label={term("device.installed")} mono>{(installed && describeBuild(installed)) ?? term("firmware.unknown")}</Row>
        <Row label={term("device.latest")} mono>{release?.tag ?? term(loadError ? "firmware.unavailable" : "firmware.checking")}</Row>
      </div>
      {loadError && <div className="mt-2 text-body text-danger">{loadError}</div>}
      {release && status === "unidentified" && <div className="mt-2 text-small leading-relaxed text-faint">{term("firmware.unidentified")}</div>}
      {release && !activity && (
        <Button
          variant={current ? "outline" : "primary"}
          className="mt-3"
          onClick={() => (automatic ? void install() : void window.open(release.pageUrl, "_blank", "noopener,noreferrer"))}
        >
          {automatic ? (current ? term("device.reinstallFirmware") : term("device.installFirmware")) : term("firmware.download")}
        </Button>
      )}
      {activity && <div className="mt-3 text-body text-accent">{activity}</div>}
      {installError && <div className="mt-2 text-body text-danger">{term("firmware.failed", { message: installError })}</div>}
    </Panel>
  );
}
