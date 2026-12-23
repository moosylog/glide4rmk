// Key details (ADR 0041), GLIDE's "Show details": everything about one key on
// one layer, read-only, to read or copy for support or a note. Three views:
// Friendly (GLIDE's report in plain words, keyFriendly.ts, ADR 0115), RMK (the
// key and what it uses as the layout file writes them, or Rynk's value where
// the board has no file) and JSON (the report with the wire values). It opens in
// the voice the app speaks. Copy puts the view on the system clipboard, which
// is not the key clipboard.

import { keyAtPosition, keyPlaceName } from "../../model/key-address";
import { useMemo } from "react";
import { bleProfilesOf } from "../../capabilities";
import type { KeyView } from "../../model/keyboard";
import { buildKeyReport, keyFindings, keyReportJson } from "../../workbench/key-report";
import { keyAsRynk, keyFromFile } from "../../workbench/key-report-file";
import { checkLayout, layoutCheckInputOf } from "../../workbench/layout-check";
import { formatFinding } from "../check/format";
import { DetailsDialog } from "../details/DetailsDialog";
import { Markdown } from "../details/Markdown";
import { useWorkbench } from "../state";
import { useCapabilities } from "../use-capabilities";
import { useKeyText } from "../useKeyText";
import { keyFriendly } from "./keyFriendly";
import { layerMetadataOf, morseProfilesOf } from "../../workbench/wanted";
import { KeyDetailsHeader } from "./KeyDetailsHeader";
import { useLayoutFile } from "./useLayoutFile";

export function KeyDetails({ keyView, layer, onClose }: { keyView: KeyView; layer: number; onClose: () => void }) {
  const { bundle, state } = useWorkbench();
  const keyText = useKeyText();
  const capabilities = useCapabilities();
  const file = useLayoutFile();
  const cols = bundle.caps.num_cols;

  const report = useMemo(
    () => buildKeyReport(state, cols, { layer, row: keyView.row, col: keyView.col, address: keyView.address, led: keyView.ledId }),
    [state, cols, layer, keyView],
  );
  const findings = useMemo(() => checkLayout(layoutCheckInputOf(state, bundle)).findings, [state, bundle]);
  const friendly = useMemo(() => {
    // A key as support writes it, "LH C5R3"; a board without addresses, in words.
    const where = (row: number, col: number) => {
      const key = keyAtPosition(bundle.model.keys, { row, col });
      return key.address?.replace("-", " ") ?? keyPlaceName(key);
    };
    const profiles = morseProfilesOf(state);
    const words = { wording: "friendly" as const, cols, metadata: layerMetadataOf(state), keys: bundle.model.keys, labels: state.notes.labels, profiles };
    return keyFriendly(report, {
      os: keyText.os,
      names: state.want.layers.map((_, i) => keyText.layer(i)),
      labels: state.notes.labels,
      morse: state.want.morse,
      morseProfiles: profiles,
      forks: state.want.forks,
      bleProfiles: bleProfilesOf(capabilities),
      userActions: bundle.boardProfile?.userActions ?? [],
      combos: state.want.combos,
      where,
      notes: keyFindings(findings, report).map((finding) => formatFinding(finding, words).explanation),
      build: __APP_BUILD__,
      keyboard: bundle.boardProfile?.id ?? bundle.model.name,
    });
  }, [report, findings, keyText, capabilities, bundle, state, cols]);

  const rmk = file ? keyFromFile(report, file, state.want) : keyAsRynk(report);
  const json = useMemo(() => keyReportJson(report), [report]);

  return (
    <DetailsDialog
      header={<KeyDetailsHeader keyView={keyView} action={report.action} decoration={report.decoration} />}
      ariaLabel="Key details"
      copiedMessage="Key details copied"
      testId="key-details"
      friendly={{ text: friendly, view: <Markdown text={friendly} testId="key-details-friendly" /> }}
      rmk={rmk}
      rmkLoading={file === undefined}
      json={json}
      onClose={onClose}
    />
  );
}
