// Tap timing, a tap pattern's own or a profile's, made as GLIDE's Tap or Hold
// settings: the hold time and the decision mode in a box, the rest under "More
// settings". Every field is named once (model/morse-timing.ts) and left empty
// follows the keyboard's defaults. RMK's words in the technical voice.

import { useState, type ReactNode } from "react";
import type { MorseMode, MorseProfile } from "../../../model/action-types";
import {
  TIMING_RANGE,
  timingIssues,
  withSwitch,
  type TimingMillis,
  type TimingSwitch,
} from "../../../model/morse-timing";
import { EXTENDED_MODE, EXTENDED_TIMING } from "../../../model/standard-rmk";
import { Segmented, TextInput } from "../../shared/kit";
import { MORSE_MODES, TIMING_RANGE_TEXT, timingLine } from "../../shared/morse-profile";
import { useTerms, useWording, type TermId } from "../../shared/terms";
import { useCapability } from "../../shared/use-capabilities";
import { FieldBox, Wide } from "./parts";
import { ChevronRightIcon } from "../../shared/icons";

const NAME = "text-body font-semibold text-ink";
const HELP = "text-small text-mute";
const SWITCH_STATES = [
  { value: "default", label: "Default" },
  { value: "on", label: "On" },
] as const;

/** The fields in the order they are shown, each with its words. */
type Words = { term: TermId; help: TermId };
type Field = ({ millis: TimingMillis } | { switch: TimingSwitch }) & Words;
const HOLD: Field = {
  millis: "hold_timeout_ms",
  term: "timing.hold",
  help: "timing.help.hold",
};
const GAP: Field = { millis: "gap_timeout_ms", term: "timing.gap", help: "timing.help.gap" };
/** The rest, folded under "More settings" until one of them is set. */
const MORE: ReadonlyArray<Field> = [
  GAP,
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
  patterns = false,
  children,
  childrenSet = false,
}: {
  value: MorseProfile;
  onChange: (next: MorseProfile) => void;
  /** A tap pattern's: the wait for the next tap stands with the hold time, as on GLIDE's Multi-Tap. */
  patterns?: boolean;
  /** More settings of the caller's own (a profile's keys), after the fields. */
  children?: ReactNode;
  /** Whether those are set, so "More settings" opens on them. */
  childrenSet?: boolean;
}) {
  const term = useTerms();
  const wording = useWording();
  // Standard RMK keeps the fork's own timings and does nothing with them.
  const extended = useCapability("keys.extended") !== undefined;
  const issues = timingIssues(value);
  const millis = ({ term: label, help }: Words, key: TimingMillis) => {
    const issue = issues.find((one) => one.key === key);
    return (
      <div key={key} className="flex flex-col gap-1.5">
        <label className="flex flex-col gap-1.5">
          <span className={NAME}>{term(label)} (ms)</span>
          <TextInput
            type="number"
            min={TIMING_RANGE.min}
            max={TIMING_RANGE.max}
            aria-invalid={issue !== undefined}
            placeholder={term("timing.placeholder")}
            value={value[key] ?? ""}
            onChange={(event) => onChange({ ...value, [key]: event.target.value === "" ? undefined : Number(event.target.value) })}
            className="w-full"
          />
        </label>
        <p className="text-small text-faint">
          {term("timing.allowed")} {TIMING_RANGE_TEXT}.
        </p>
        <p className={HELP}>{term(help)}</p>
        {issue && (
          <p role="alert" className="text-small text-danger">
            {timingLine(issue)}
          </p>
        )}
      </div>
    );
  };
  // Three states, not a checkbox: left alone, a switch follows the keyboard.
  const choice = ({ term: label, help }: Words, key: TimingSwitch) => (
    <div key={key} data-timing={key} className="flex items-center justify-between gap-3">
      <div>
        <span className={NAME}>{term(label)}</span>
        <p className={`${HELP} mt-0.5`}>{term(help)}</p>
      </div>
      <div role="group" aria-label={term(label)} className="shrink-0">
        <Segmented
          size="sm"
          items={[...SWITCH_STATES, { value: "off", label: term("state.off") }]}
          value={value[key] === undefined ? "default" : value[key] ? "on" : "off"}
          onChange={(next) => onChange(withSwitch(value, key, next === "default" ? undefined : next === "on"))}
        />
      </div>
    </div>
  );
  const main = patterns ? [HOLD, GAP] : [HOLD];
  const rest = MORE.filter((one) => !main.includes(one) && (extended || !EXTENDED_TIMING.has("millis" in one ? one.millis : one.switch)));
  const isSet = (field: Field) => value["millis" in field ? field.millis : field.switch] !== undefined;
  const anySet = childrenSet || rest.some(isSet);
  const [shown, setShown] = useState(anySet);
  if (anySet && !shown) setShown(true);
  const field = (one: Field) => ("millis" in one ? millis(one, one.millis) : choice(one, one.switch));
  const modes: ReadonlyArray<{ value: MorseMode | "default"; label: string }> = [{ value: "default", label: "Default" }, ...MORSE_MODES.filter(({ id }) => extended || id !== EXTENDED_MODE).map(({ id, label }) => ({ value: id, label }))];
  const mode = value.mode ?? "default";
  const modeHelp = (id: MorseMode | "default") => term(id === "default" ? "timing.mode.default" : (`timing.mode.${id}` as TermId));
  return (
    <div className="flex shrink-0 flex-col gap-4">
      <FieldBox>
        {main.map(field)}
        <span className={NAME}>{term("timing.mode")}</span>
        <div role="group" aria-label={term("timing.mode")} className="flex flex-wrap gap-2">
          {modes.map((item) => (
            <Wide key={item.value} on={item.value === mode} onClick={() => onChange({ ...value, mode: item.value === "default" ? undefined : item.value })}>
              {item.label}
            </Wide>
          ))}
        </div>
        {wording === "friendly" ? (
          <p className={HELP}>{modeHelp(mode)}</p>
        ) : (
          <dl className="flex flex-col gap-0.5">
            {modes.map((item) => (
              <div key={item.value} className={`${HELP} ${item.value === mode ? "text-ink" : ""}`}>
                <dt className="inline font-medium">{item.label}: </dt>
                <dd className="inline">{modeHelp(item.value)}</dd>
              </div>
            ))}
          </dl>
        )}
      </FieldBox>
      <details open={shown} onToggle={(event) => setShown(event.currentTarget.open)} className="group">
        <summary className="flex cursor-pointer list-none items-center gap-1 text-small font-semibold text-mute hover:text-ink">
          <span className="inline-block transition-transform group-open:rotate-90">
            <ChevronRightIcon size={12} />
          </span>
          {term("timing.more")}
        </summary>
        <div className="mt-3">
          <FieldBox>
            {rest.map(field)}
            {children}
          </FieldBox>
        </div>
      </details>
    </div>
  );
}
