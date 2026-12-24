// The board default's keys that make a hold (RMK's profile 255), in the editor
// shell as a profile's are: the timing a tap-hold without a profile follows is
// the keyboard's (Properties), so this window holds the keys alone.
// Apply is one operation, set_hold_triggers.

import { useState } from "react";
import type { MatrixPosition } from "../../../model/action-types";
import { holdTriggerProblem, holdTriggersOf, sameKeys } from "../../../model/hold-triggers";
import { DEFAULT_TAP_HOLD_PROFILE } from "../../../model/morse";
import { showToast } from "../../shared/messages/store";
import { useWorkbench } from "../../shared/state";
import { useTerms } from "../../shared/terms";
import { useCapability } from "../../shared/use-capabilities";
import { EditorShell } from "./EditorShell";
import { HoldTriggerKeys } from "./HoldTriggerKeys";
import { useHoldKeysSummary } from "./holdKeysSummary";
import { FieldBox } from "./parts";
import { holdTriggerPositionsOf } from "../../../workbench/wanted";

export function BoardDefaultEditor({ onClose }: { onClose: () => void }) {
  const { state, io } = useWorkbench();
  const term = useTerms();
  const summary = useHoldKeysSummary();
  const keysTable = useCapability("behaviors.profiles.holdTriggers");
  const table = holdTriggerPositionsOf(state);
  const [original] = useState<MatrixPosition[]>(() => holdTriggersOf(table, DEFAULT_TAP_HOLD_PROFILE));
  const [keys, setKeys] = useState<MatrixPosition[]>(original);
  const name = term("profile.default");
  const apply = async () => {
    const done = await io.apply("set_hold_triggers", { keys });
    showToast(done.ok ? `${name} saved` : `${name} not saved: ${done.message}`, { tone: done.ok ? "ok" : "danger" });
    return done.ok;
  };

  return (
    <EditorShell
      kind="profiles"
      subtitle={term("profile.defaultSub")}
      name={name}
      namePlaceholder=""
      cards={[{ id: "keys", root: true, value: term("holdKeys.title"), sub: keysTable ? summary(keys, 0) : term("holdKeys.unsupportedShort") }]}
      selected="keys"
      onSelect={() => {}}
      dirty={!sameKeys(keys, original)}
      problem={holdTriggerProblem(table, DEFAULT_TAP_HOLD_PROFILE, keys, keysTable?.slots ?? null)}
      onApply={apply}
      onClose={onClose}
      fit={!keysTable}
    >
      {keysTable ? (
        <FieldBox>
          <HoldTriggerKeys
            inline
            profile={DEFAULT_TAP_HOLD_PROFILE}
            keys={keys}
            onChange={setKeys}
            boardDefault={0}
            others={table.filter((position) => position.profile !== DEFAULT_TAP_HOLD_PROFILE).length}
            capacity={keysTable.slots}
          />
        </FieldBox>
      ) : (
        <p className="text-body text-faint">{term("holdKeys.unsupported")}</p>
      )}
    </EditorShell>
  );
}
