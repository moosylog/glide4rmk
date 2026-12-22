// Settings, as in GLIDE (ui/settingsPanel.jsx there): a panel at the side of
// the screen, away from the Layers panel (a full sheet on phones), so the
// keyboard stays in view and every choice shows at once. Pictures and short
// labels; a word that needs explaining has an (i) that opens one line. Every
// choice is browser-local (preferences.ts) and never reaches the keyboard.

import { useEffect, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { LOCALES, getLocaleId, setLocaleId, subscribeLocale } from "./locale";
import { setTheme, useTheme } from "./theme";
import { themeList } from "./theme/themes";
import { Swatch } from "./theme/Swatch";
import { ThemeEditor } from "./theme/ThemeEditor";
import { copyOf, type ThemeDraft } from "./theme/editor";
import { deleteCustomTheme, customThemes } from "./theme/custom";
import { themeDef, DEFAULT_THEME } from "./theme/themes";
import { WORDING_CHOICES, setWording, useSavedWording, useTerms } from "./terms";
import { PREFERENCES, detectOs, resetPreferences, usePreference, type Os } from "./preferences";
import { modifierLook } from "./keyface/modifiers";
import type { Setting as Stored } from "./settings";
import { Button, cx } from "./kit";
import { CloseIcon, CodeIcon, GearIcon, InfoIcon } from "./icons";
import { setSettingsOpen, useSettingsOpen } from "./settings-open";
import { toggleCodeDock, useCodeDockOpen } from "./keymap/codeDockStore";

const OS_NAMES: Record<Os, string> = { mac: "Mac", win: "Windows", linux: "Linux" };

/** One choice of a few, each with an optional picture above its label. */
function Choices<T extends string | boolean>({
  value,
  onPick,
  options,
  label,
}: {
  value: T;
  onPick: (value: T) => void;
  options: readonly { value: T; label: string; picture?: ReactNode }[];
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-xl border border-line bg-raised p-1">
      {options.map((option) => (
        <button
          key={String(option.value)}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onPick(option.value)}
          className={cx(
            "flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1 rounded-lg px-1 py-1.5 text-body font-semibold transition-colors",
            value === option.value ? "bg-line text-ink shadow-sm" : "text-mute hover:text-ink",
          )}
        >
          {option.picture}
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** A stored preference as a set of choices. */
function PreferenceChoices<T extends string | boolean>({
  setting,
  ...rest
}: { setting: Stored<T> } & Omit<Parameters<typeof Choices<T>>[0], "value" | "onPick">) {
  const value = usePreference(setting);
  return <Choices value={value} onPick={setting.set} {...rest} />;
}

/** A setting: its label, an (i) when a word needs explaining, and its control. */
function Setting({ label, info, children }: { label: string; info?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1.5 text-body font-semibold text-ink">
        {label}
        {info && (
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label={`About ${label}`}
            title={info}
            className="cursor-pointer text-mute hover:text-ink"
          >
            <InfoIcon size={13} />
          </button>
        )}
      </div>
      {open && <p className="-mt-0.5 text-small leading-snug text-mute">{info}</p>}
      {children}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3.5">
      <h4 className="text-caption font-semibold tracking-widest text-mute uppercase">{title}</h4>
      {children}
    </section>
  );
}

/** A tiny screen showing where a panel sits, in the text colour. */
function Screen({ at }: { at: "bottom" | "right" | "left" }) {
  return (
    <svg width="34" height="22" viewBox="0 0 34 22" aria-hidden className="shrink-0">
      <rect x="0.5" y="0.5" width="33" height="21" rx="3" fill="none" stroke="currentColor" opacity="0.5" />
      {at === "bottom" && <rect x="2" y="14" width="30" height="6" rx="1.5" fill="currentColor" />}
      {at === "right" && <rect x="23" y="2" width="9" height="18" rx="1.5" fill="currentColor" />}
      {at === "left" && <rect x="2" y="2" width="9" height="18" rx="1.5" fill="currentColor" />}
    </svg>
  );
}

function ThemeChoice() {
  const theme = useTheme();
  useSyncExternalStore(customThemes.subscribe, customThemes.get, customThemes.get);
  const themes = themeList();
  const worn = themes.find((t) => t.id === theme);
  // The theme editor: starting from a copy of the worn theme, or from the worn custom theme itself.
  const [editing, setEditing] = useState<{ id?: string; from: ThemeDraft } | null>(null);
  const wornDef = themeDef(theme);
  return (
    <div className="flex flex-col gap-2">
      {/* Dark themes on the first row, light ones on the second, each Default first. */}
      {(["dark", "light"] as const).map((scheme) => (
        <div key={scheme} className="grid grid-cols-3 gap-2">
          {themes
            .filter((t) => t.scheme === scheme)
            .map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={theme === t.id}
                onClick={() => setTheme(t.id)}
                className={cx(
                  "flex cursor-pointer flex-col gap-1.5 rounded-xl border p-1.5 text-small font-semibold transition-colors",
                  theme === t.id ? "border-accent text-ink ring-2 ring-accent" : "border-line text-mute hover:text-ink",
                )}
              >
                <Swatch colors={t.swatch} />
                {t.name}
              </button>
            ))}
        </div>
      ))}
      {editing ? (
        <ThemeEditor key={editing.id ?? "new"} id={editing.id} from={editing.from} onClose={() => setEditing(null)} />
      ) : (
        <div className="flex flex-wrap gap-1.5">
          <Button variant="outline" onClick={() => wornDef && setEditing({ from: copyOf(wornDef) })}>
            Make your own theme
          </Button>
          {worn?.custom && wornDef && (
            <>
              <Button variant="ghost" onClick={() => setEditing({ id: theme, from: copyOf(wornDef, wornDef.name) })}>
                Edit {worn.name}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setTheme(DEFAULT_THEME);
                  deleteCustomTheme(theme);
                }}
              >
                Delete
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function SettingsBody({ onCode }: { onCode: () => void }) {
  const wording = useSavedWording();
  const term = useTerms();
  const localeId = useSyncExternalStore(subscribeLocale, getLocaleId, getLocaleId);
  const symbol = (text: string) => <span className="text-title leading-none">{text}</span>;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-5 py-4">
      <Section title="Look">
        <Setting label="Theme">
          <ThemeChoice />
        </Setting>
        <Setting
          label="Highlight special keys"
          info="Layer, Bluetooth, lighting and other special keys get the theme's highlight colours."
        >
          <PreferenceChoices
            label="Highlight special keys"
            setting={PREFERENCES.highlightSpecialKeys}
            options={[
              { value: false, label: term("state.off") },
              { value: true, label: "On" },
            ]}
          />
        </Setting>
        <Setting label={term("settings.litKeys")}>
          <PreferenceChoices
            label={term("settings.litKeys")}
            setting={PREFERENCES.litKeys}
            options={[
              { value: "dark", label: term("lights.darkKeys") },
              { value: "light", label: term("lights.lightKeys") },
            ]}
          />
        </Setting>
        <Setting
          label="Terminology"
          info="Friendly: plain words, like Tap patterns. RMK: RMK's and Rynk's own terms, like Morse. A screen's Friendly | RMK pill changes it until you close the keyboard."
        >
          <Choices
            label="Terminology"
            value={wording}
            onPick={setWording}
            options={WORDING_CHOICES.map(({ value, label }) => ({ value, label }))}
          />
        </Setting>
        <Setting
          label="Show shifted characters"
          info="The small extra character on a key: what Shift gives, like @ above the 2."
        >
          <PreferenceChoices
            label="Show shifted characters"
            setting={PREFERENCES.shiftedCharacters}
            options={[
              { value: "base", label: "Base layer" },
              { value: "all", label: "All layers" },
            ]}
          />
        </Setting>
      </Section>
      <Section title="Your computer">
        <PreferenceChoices
          label="Your computer"
          setting={PREFERENCES.os}
          options={[
            { value: "auto", label: "Auto", picture: <span className="text-caption font-semibold text-mute">{OS_NAMES[detectOs()]}</span> },
            { value: "mac", label: "Mac", picture: symbol(modifierLook("gui", "mac").symbol) },
            { value: "win", label: "Windows", picture: symbol(modifierLook("gui", "win").symbol) },
            { value: "linux", label: "Linux", picture: symbol(modifierLook("gui", "linux").symbol) },
          ]}
        />
        <Setting label="Keyboard layout" info="The layout your computer types with: it decides the characters keys show and the picker offers.">
          <select
            value={localeId}
            onChange={(event) => setLocaleId(event.target.value)}
            aria-label="Keyboard layout"
            className="w-full cursor-pointer rounded-lg border border-line bg-raised px-2 py-1.5 text-body text-ink hover:border-line-strong"
          >
            {LOCALES.map((locale) => (
              <option key={locale.id} value={locale.id}>
                {locale.name}
              </option>
            ))}
          </select>
        </Setting>
      </Section>
      <Section title="Assistant">
        <Setting label="WebMCP" info="Offers this layout's calls and queries to an assistant in your browser, through the same path a click takes: Guard judges every change, and Draft or Live decides where it goes. Off by default: the assistant finds no tools until you turn it on here.">
          <PreferenceChoices
            label="WebMCP"
            setting={PREFERENCES.assistant}
            options={[
              { value: false, label: term("state.off") },
              { value: true, label: "On" },
            ]}
          />
        </Setting>
      </Section>
      <Section title="Screen">
        <Setting label="Key editor">
          <PreferenceChoices
            label="Key editor"
            setting={PREFERENCES.keyEditorSide}
            options={[
              { value: "bottom", label: "Bottom", picture: <Screen at="bottom" /> },
              { value: "right", label: "Side", picture: <Screen at="right" /> },
            ]}
          />
        </Setting>
        <Setting label="Layers panel">
          <PreferenceChoices
            label="Layers panel"
            setting={PREFERENCES.sidePanelSide}
            options={[
              { value: "left", label: "Left", picture: <Screen at="left" /> },
              { value: "right", label: "Right", picture: <Screen at="right" /> },
            ]}
          />
        </Setting>
      </Section>
      <CodeDockButton onClick={onCode} />
      <button
        type="button"
        onClick={resetPreferences}
        title="Puts these settings back to default. Your keyboard layout stays as it is."
        className="cursor-pointer self-start text-small font-semibold text-mute underline underline-offset-2 hover:text-ink"
      >
        Reset settings to default
      </button>
    </div>
  );
}

/** Shows or hides the read-only code dock beside the board. */
function CodeDockButton({ onClick }: { onClick: () => void }) {
  const open = useCodeDockOpen();
  const term = useTerms();
  return (
    <Button data-testid="code-dock-toggle" aria-pressed={open} title={term("codeDock.toggle")} onClick={onClick} className="self-start">
      <CodeIcon size={15} />
      {term("codeDock.title")}
    </Button>
  );
}

/** The top bar's Settings button and the panel it opens. */
export function SettingsPanel({ onKeymap }: { onKeymap: () => void }) {
  const open = useSettingsOpen();
  const setOpen = setSettingsOpen;
  const panelRight = usePreference(PREFERENCES.sidePanelSide) === "right";

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) setSettingsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label="Settings"
        aria-expanded={open}
        title="Settings"
        className={cx(
          "flex size-8 cursor-pointer items-center justify-center rounded-lg transition-colors duration-150",
          open ? "bg-raised text-ink" : "text-mute hover:bg-hover hover:text-ink",
        )}
      >
        <GearIcon size={18} />
      </button>
      {open &&
        createPortal(
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <aside
              aria-label="Settings"
              className={cx(
                "fixed inset-0 z-50 flex flex-col bg-panel shadow-2xl animate-fade-up",
                "sm:inset-auto sm:top-3 sm:bottom-3 sm:w-[360px] sm:rounded-2xl sm:border sm:border-line",
                // Away from the Layers panel.
                panelRight ? "sm:left-3" : "sm:right-3",
              )}
            >
              <div className="flex shrink-0 items-center gap-2 border-b border-line px-5 py-4">
                <span className="text-accent">
                  <GearIcon size={18} />
                </span>
                <h3 className="flex-1 text-title font-bold text-ink">Settings</h3>
                <button type="button" onClick={() => setOpen(false)} aria-label="Close settings" className="cursor-pointer text-mute hover:text-ink">
                  <CloseIcon size={18} />
                </button>
              </div>
              <SettingsBody
                onCode={() => {
                  if (toggleCodeDock()) onKeymap();
                  setOpen(false);
                }}
              />
            </aside>
          </>,
          document.body,
        )}
    </>
  );
}
