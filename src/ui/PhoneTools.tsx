// The top bar's tools on a phone: Undo and Save stay in view beside the status
// chip (Review & send), and everything else is in one ⋮ menu. The windows the
// menu opens are those of the wide bar; Settings and "What do you want to do?"
// stay mounted out of sight to hold theirs.

import type { Area } from "./shared/areas";
import { openCheckLayout } from "./check/store";
import { FileMenus } from "./FileMenus";
import { openFlows } from "./flows/store";
import { openProperties } from "./properties/store";
import type { MenuEntry } from "./shared/RowMenu";
import { setSettingsOpen } from "./settings-open";
import { SettingsPanel } from "./SettingsPanel";
import { useWorkbench } from "./shared/state";
import { useTerms } from "./shared/terms";
import { useSharedDocumentTransfer } from "./shared/transfer-actions";
import { UndoButton } from "./HistoryButtons";
import { useGuardLevel } from "./check/useGuardLevel";
import { openWhatYouWant } from "./want/store";
import { WhatYouWantButton } from "./want/WhatYouWantButton";

export function PhoneTools({
  areas,
  onArea,
  onKeymap,
}: {
  areas: Area[];
  onArea: (area: Area) => void;
  onKeymap: () => void;
}) {
  const term = useTerms();
  const { bundle, history } = useWorkbench();
  const { closeFile } = useSharedDocumentTransfer();
  const offline = bundle.session.kind === "offline";
  const guard = useGuardLevel();
  const guardText = guard.text ? `${term("check.buttonLabel")}: ${guard.text}` : term("check.buttonLabel");

  const items: MenuEntry[] = [
    { id: "want", label: term("want.button") },
    { id: "redo", label: "Redo", disabled: !history.canRedo, reason: "Nothing to redo" },
    "-",
    ...areas.map((area) => ({ id: `area:${area.id}`, label: term(area.term) })),
    { id: "check", label: guardText },
    { id: "flows", label: "Flows" },
    "-",
    { id: "properties", label: term("properties.title") },
    { id: "settings", label: "Settings" },
    ...(offline ? [{ id: "close", label: "Close file" }] : []),
  ];
  const onAction = (id: string) => {
    const area = areas.find((candidate) => `area:${candidate.id}` === id);
    if (area) onArea(area);
    else if (id === "redo") void history.redo();
    else if (id === "want") openWhatYouWant();
    else if (id === "check") openCheckLayout();
    else if (id === "flows") openFlows();
    else if (id === "properties") openProperties();
    else if (id === "settings") setSettingsOpen(true);
    else if (id === "close") void closeFile();
  };

  return (
    <div className="flex min-w-0 flex-1 items-center justify-end gap-1">
      <UndoButton />
      <FileMenus
        phone={{
          items,
          onAction,
          alert: guard.level === "fine" ? undefined : { tone: guard.level === "broken" ? "danger" : "warn", text: guardText },
        }}
      />
      <div hidden>
        <SettingsPanel onKeymap={onKeymap} />
        <WhatYouWantButton sections={areas.flatMap((area) => area.sections)} />
      </div>
    </div>
  );
}
