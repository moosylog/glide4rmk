// Properties → Details, as GLIDE's: the layout's name and its keyboard
// (with Convert to the other MoErgo board). Layout files here carry no title,
// tags or notes; what the keyboard holds is on the Room tab.

import { useState } from "react";
import { useWorkbench } from "../shared/state";
import { useSharedDocumentTransfer } from "../shared/transfer-actions";
import { TextInput } from "../shared/kit";
import { closeProperties } from "./store";
import { AddOnsSection } from "./AddOnsSection";
import { KeyGroupsSection } from "./KeyGroupsSection";
import { ConversionMapping } from "./ConversionMapping";
import { useTerms } from "../shared/terms";

const LABEL = "mt-4 mb-1.5 block text-small font-semibold text-mute";

export function DetailsSection() {
  const { bundle } = useWorkbench();
  const term = useTerms();
  const { workspaceName, renameWorkspace, migrationTarget, previewMigration } = useSharedDocumentTransfer();
  const [name, setName] = useState(workspaceName);
  const keyboard = bundle.boardProfile?.name ?? bundle.model.name;
  const commit = () => {
    const next = name.trim();
    if (next && next !== workspaceName) renameWorkspace(next);
    else setName(workspaceName);
  };

  return (
    <div className="max-w-xl">
      <label className={LABEL} htmlFor="layout-name">
        Name
      </label>
      <TextInput
        id="layout-name"
        value={name}
        maxLength={80}
        onChange={(event) => setName(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
        }}
        className="w-full"
      />
      <p className="mt-1 text-small text-faint">Saving the layout uses this name for the file.</p>

      <span className={LABEL}>{term("layout.keyboard")}</span>
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-body font-semibold text-ink">{keyboard}</span>
        {migrationTarget && (
          <button
            type="button"
            onClick={() => {
              closeProperties();
              void previewMigration();
            }}
            className="cursor-pointer rounded-lg border border-line px-3 py-1.5 text-body font-semibold text-ink hover:bg-hover"
          >
            Convert to {migrationTarget}…
          </button>
        )}
      </div>
      {migrationTarget && (
        <p className="mt-1 text-small leading-relaxed text-faint">
          Moves your keys to the other keyboard and tells you what could not come along.
        </p>
      )}
      {migrationTarget && <ConversionMapping label={LABEL} />}

      <AddOnsSection label={LABEL} />
      <KeyGroupsSection label={LABEL} />
    </div>
  );
}
