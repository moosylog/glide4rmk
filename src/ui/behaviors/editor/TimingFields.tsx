// Tap timing, a tap pattern's own or a profile's: every field of it (named
// once, in model/morse-timing.ts), each left empty following the keyboard's
// defaults. RMK's words in the technical voice.

import { useState } from "react";
import type { MorseMode, MorseProfile } from "../../../model/action-types";
import {
  TIMING_RANGE,
  timingIssues,
  withSwitch,
  type TimingMillis,
  type TimingSwitch,
} from "../../../model/morse-timing";
import { Segmented, TextInput, type SegmentedItem } from "../../kit";
import { MORSE_MODES, TIMING_RANGE_TEXT, timingLine } from "../../morse-profile";
import { useTerms, type TermId } from "../../terms";

const SELECT =
  "rounded-lg border border-line bg-well px-2 py-1 text-body text-ink";
const ROW = "flex items-center justify-between gap-3 text-body text-mute";
const HELP = "text-small text-faint";

/** The fields in the order they are shown, each with its words. */
type Words = { term: TermId; help: TermId };
type Field = ({ millis: TimingMillis } | { switch: TimingSwitch }) & Words;
/** The one common field, shown after the mode. */
const COMMON: Field = {
  millis: "hold_timeout_ms",
  term: "timing.hold",
  help: "timing.help.hold",
};
/** The rest, folded under "More settings" until one of them is set. */
const MORE: ReadonlyArray<Field> = [
  { millis: "gap_timeout_ms", term: "timing.gap", help: "timing.help.gap" },
  {
    millis: "quick_tap_timeout_ms",
    term: "timing.quickTap",
    help: "timing.help.quickTap",
  },
  {
    switch: "unilateral_tap",
    term: "timing.unilateral",
    help: "timing.help.unilateral",
  },
  {
    switch: "opposite_hand_hold",
    term: "timing.oppositeHold",
    help: "timing.help.oppositeHold",
  },
  { switch: "enable_flow_tap", term: "timing.flow", help: "timing.help.flow" },
  {
    millis: "prior_idle_time_ms",
    term: "timing.idle",
    help: "timing.help.idle",
  },
  { switch: "retro_tap", term: "timing.retro", help: "timing.help.retro" },
  {
    switch: "hold_trigger_on_release",
    term: "timing.release",
    help: "timing.help.release",
  },
];

export function TimingFields({
  value,
  onChange,
}: {
  value: MorseProfile;
  onChange: (next: MorseProfile) => void;
}) {
  const term = useTerms();
  const issues = timingIssues(value);
  const millis = ({ term: label, help }: Words, key: TimingMillis) => {
    const issue = issues.find((one) => one.key === key);
    return (
    <div key={key} className="flex flex-col gap-0.5">
      <label className={ROW}>
        {term(label)}
        <span className="flex items-center gap-1.5">
          <TextInput
            type="number"
            min={TIMING_RANGE.min}
            max={TIMING_RANGE.max}
            aria-invalid={issue !== undefined}
            placeholder="default"
            value={value[key] ?? ""}
            onChange={(event) =>
              onChange({
                ...value,
                [key]:
                  event.target.value === ""
                    ? undefined
                    : Number(event.target.value),
              })
            }
            className="w-24 text-right"
          />
          <span className="text-faint">ms</span>
        </span>
      </label>
      <p className={HELP}>
        {term(help)} {term("timing.allowed")} {TIMING_RANGE_TEXT}.
      </p>
      {issue && (
        <p role="alert" className="text-small text-danger">
          {timingLine(issue)}
        </p>
      )}
    </div>
    );
  };
  const choice = ({ term: label, help }: Words, key: TimingSwitch) => (
    <div key={key} className="flex flex-col gap-0.5">
      <label className={ROW}>
        {term(label)}
        <select
          value={
            value[key] === undefined ? "default" : value[key] ? "on" : "off"
          }
          onChange={(event) =>
            onChange(
              withSwitch(
                value,
                key,
                event.target.value === "default"
                  ? undefined
                  : event.target.value === "on",
              ),
            )
          }
          className={SELECT}
        >
          <option value="default">Default</option>
          <option value="on">On</option>
          <option value="off">{term("state.off")}</option>
        </select>
      </label>
      <p className={HELP}>{term(help)}</p>
    </div>
  );
  const isSet = (field: Field) =>
    value["millis" in field ? field.millis : field.switch] !== undefined;
  const anySet = MORE.some(isSet);
  const [shown, setShown] = useState(anySet);
  if (anySet && !shown) setShown(true);
  const field = (one: Field) =>
    "millis" in one ? millis(one, one.millis) : choice(one, one.switch);
  const modes: readonly SegmentedItem<MorseMode | "default">[] = [
    { value: "default", label: "Default" },
    ...MORSE_MODES.map(({ id, label }) => ({ value: id, label })),
  ];
  const mode = value.mode ?? "default";
  const modeHelp = (id: MorseMode | "default") =>
    term(
      id === "default"
        ? "timing.mode.default"
        : (`timing.mode.${id}` as TermId),
    );
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-1.5">
        <span className={ROW}>{term("timing.mode")}</span>
        <Segmented
          items={modes}
          value={mode}
          size="sm"
          layout="grid3"
          onChange={(next) =>
            onChange({ ...value, mode: next === "default" ? undefined : next })
          }
        />
        <dl className="flex flex-col gap-0.5">
          {modes.map((item) => (
            <div
              key={item.value}
              className={`${HELP} ${item.value === mode ? "text-ink" : ""}`}
            >
              <dt className="inline font-medium">{item.label}: </dt>
              <dd className="inline">{modeHelp(item.value)}</dd>
            </div>
          ))}
        </dl>
      </div>
      {field(COMMON)}
      <details
        open={shown}
        onToggle={(event) => setShown(event.currentTarget.open)}
        className="rounded-lg border border-line-soft bg-well px-3 py-2"
      >
        <summary className="cursor-pointer text-body font-medium text-mute">
          {term("timing.more")}
        </summary>
        <div className="mt-2 flex flex-col gap-2">{MORE.map(field)}</div>
      </details>
    </div>
  );
}
