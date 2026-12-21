// The theme editor (todo 34), in Settings → Look: make a theme from the twelve
// main colours GLIDE's themes are made of, see it as a picture and see where it
// would be hard to read, undo and redo the changes, and save it, kept in this
// browser (custom.ts). Saving wears it; the app works every other colour out.

import { useState } from "react";
import { Button, Segmented, TextInput } from "../kit";
import { contrastWarnings } from "./checks";
import { MAIN_NAMES, newCustomId, saveCustomTheme } from "./custom";
import { canRedo, canUndo, draftTokens, editDraft, redoDraft, startDraft, undoDraft, type ThemeDraft } from "./editor";
import { setTheme } from "./index";
import { Swatch } from "./Swatch";
import { swatchOf, type Main } from "./themes";

const LABELS: Record<keyof Main, string> = {
  "bg-base": "App background",
  "bg-surface": "Panels",
  "text-main": "Text",
  "text-muted": "Muted text",
  "accent-primary": "Accent",
  canvas: "Keyboard canvas",
  "key-face": "Key caps",
  "key-legend": "Key legend",
  select: "Selected key",
  "special-custom": "Custom keys",
  "special-bluetooth": "Bluetooth keys",
  "special-action": "Action keys",
};

export function ThemeEditor({ id, from, onClose }: { id?: string; from: ThemeDraft; onClose: () => void }) {
  const [history, setHistory] = useState(() => startDraft(from));
  const draft = history.present;
  const tokens = draftTokens(draft);
  const warnings = contrastWarnings(tokens);
  const named = draft.name.trim() !== "";
  const save = () => {
    const theme = { id: id ?? newCustomId(), ...draft, name: draft.name.trim() };
    saveCustomTheme(theme);
    setTheme(theme.id);
    onClose();
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-line bg-raised p-3">
      <label className="flex flex-col gap-1 text-small font-semibold text-mute">
        Theme name
        <TextInput value={draft.name} maxLength={40} onChange={(event) => setHistory(editDraft(history, "name", event.target.value))} />
      </label>
      <Segmented
        value={draft.scheme}
        onChange={(scheme) => setHistory(editDraft(history, "scheme", scheme))}
        items={[
          { value: "dark", label: "Dark", title: "Light text on a dark background" },
          { value: "light", label: "Light", title: "Dark text on a light background" },
        ]}
      />
      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
        {MAIN_NAMES.map((name) => (
          <label key={name} className="flex items-center justify-between gap-2 text-body text-mute">
            {LABELS[name]}
            <input
              type="color"
              value={draft.main[name]}
              onChange={(event) => setHistory(editDraft(history, name, event.target.value))}
              className="size-7 shrink-0 cursor-pointer rounded border border-line bg-transparent p-0"
            />
          </label>
        ))}
      </div>
      <Swatch colors={swatchOf(tokens)} />
      <div className="text-small" role="status">
        {warnings.length === 0 ? (
          <p className="text-mute">Every text and key colour reads well.</p>
        ) : (
          <ul className="flex flex-col gap-0.5 text-warn">
            {warnings.map((warning) => (
              <li key={warning.fg}>{warning.message}</li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Button variant="ghost" disabled={!canUndo(history)} onClick={() => setHistory(undoDraft(history))}>
          Undo
        </Button>
        <Button variant="ghost" disabled={!canRedo(history)} onClick={() => setHistory(redoDraft(history))}>
          Redo
        </Button>
        <span className="flex-1" />
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="primary" disabled={!named} reason={named ? undefined : "Give the theme a name"} onClick={save}>
          Save theme
        </Button>
      </div>
    </div>
  );
}
