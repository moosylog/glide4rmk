// The Appearance tab's Label and Description: saved on Enter or when the field
// is left, one Undo step, not one per letter; empty removes it.

import { useEffect, useRef, useState } from "react";

const FIELD = "w-full rounded-lg border border-line-strong bg-raised px-3 py-1.5 text-body text-ink outline-none focus:border-accent";

export function AppearanceText({
  name,
  value,
  max,
  placeholder,
  multiline,
  onSave,
}: {
  name: string;
  value: string;
  max: number;
  placeholder: string;
  multiline?: boolean;
  onSave: (text: string) => void;
}) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const save = () => {
    if (text.trim() !== value) onSave(text.trim());
  };
  // A key clicked on the board re-targets the field without leaving it first:
  // the field (keyed by its keys) saves what was typed to the keys it was typed for.
  const pending = useRef(save);
  pending.current = save;
  useEffect(() => () => pending.current(), []);
  const props = {
    "aria-label": name,
    value: text,
    maxLength: max,
    placeholder,
    className: FIELD,
    onChange: (event: { target: { value: string } }) => setText(event.target.value),
    onBlur: save,
    onKeyDown: (event: React.KeyboardEvent) => {
      if (event.key !== "Enter" || event.shiftKey) return;
      event.preventDefault();
      save();
    },
  };
  return (
    <div className="flex max-w-[520px] flex-col gap-0.5">
      {multiline ? <textarea rows={2} {...props} /> : <input type="text" {...props} />}
      {text.length > max * 0.8 && (
        <span className="self-end text-caption text-mute">
          {text.length} / {max}
        </span>
      )}
    </div>
  );
}
