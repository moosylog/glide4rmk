// Shared read-only Details window (ADR 0041): used by Key, Layer, Combo and
// Behavior details, laid out as GLIDE's (ui/keyDetails.jsx): a header with the
// view switch, one reading area of a fixed height, then "Show Markdown" (the
// Friendly view), Close and Copy. Three views — Friendly, RMK (layout-file
// fragment or Rynk notation) and JSON — opening in the voice the app speaks.
// Copy writes to the system clipboard, never the Magic Clipboard.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { appShortcut } from "../shared/keyface/modifiers";
import { Button } from "../shared/kit";
import { cx } from "../shared/cx";
import { showToast } from "../shared/messages/store";
import { detectOs } from "../shared/preferences";
import { useWording } from "../shared/terms";
import { CheckIcon, CopyIcon } from "./icons";

type View = "friendly" | "rmk" | "json";

const VIEWS: ReadonlyArray<{ value: View; label: string }> = [
  { value: "friendly", label: "Friendly" },
  { value: "rmk", label: "RMK" },
  { value: "json", label: "JSON" },
];

/** Close and Copy, at GLIDE's size. */
const ACTION = "rounded-xl px-5 py-2.5 font-semibold";

/** How long Copy reads "Copied". */
const COPIED_MS = 1500;

const AREA = "h-[min(26rem,55dvh)] w-full shrink rounded-lg border border-line-strong bg-raised";

export interface DetailsDialogProps {
  /** What the window is about: a key's picture and place, or a title. It shares
   *  its row with the view switch, which wraps under it on a phone. */
  header: ReactNode;
  ariaLabel: string;
  copiedMessage: string;
  testId: string;
  /** The Friendly view as it is shown, and the Markdown Copy gives. */
  friendly: { text: string; view: ReactNode };
  rmk: string;
  rmkLoading?: boolean;
  json: string;
  onClose: () => void;
}

/** The header of a window about a row: its name, and a line under it. */
export function DetailsTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="min-w-[9rem] flex-1 leading-tight">
      <h2 className="truncate text-ui font-semibold text-ink">{title}</h2>
      {subtitle && <p className="truncate text-small font-medium text-mute">{subtitle}</p>}
    </div>
  );
}

export function DetailsDialog({ header, ariaLabel, copiedMessage, testId, friendly, rmk, rmkLoading = false, json, onClose }: DetailsDialogProps) {
  const wording = useWording();
  const [view, setView] = useState<View>(wording === "friendly" ? "friendly" : "rmk");
  const [source, setSource] = useState(false); // Friendly view: the Markdown text instead of the formatted page
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const text = view === "friendly" ? friendly.text : view === "json" ? json : rmk;
  const loading = view === "rmk" && rmkLoading;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const copy = () => {
    const done = () => {
      setCopied(true);
      showToast(copiedMessage);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), COPIED_MS);
    };
    const failed = () => showToast(`Could not copy: select the text and press ${appShortcut("C", detectOs())}`, { tone: "danger" });
    try {
      void navigator.clipboard.writeText(text).then(done, failed);
    } catch {
      failed();
    }
  };

  const dialog = (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-well/80 p-4 backdrop-blur-md" onPointerDown={onClose}>
      <div
        role="dialog"
        aria-label={ariaLabel}
        data-testid={testId}
        onPointerDown={(event) => event.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-xl flex-col rounded-2xl border border-line-strong bg-panel p-5 shadow-2xl"
      >
        <div className="mb-3 flex flex-wrap items-center gap-3">
          {header}
          <div className="flex shrink-0 overflow-hidden rounded-md border border-line-strong text-caption font-semibold" role="group" aria-label="Format">
            {VIEWS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={view === value}
                onClick={() => setView(value)}
                className={cx("cursor-pointer px-2.5 py-1", view === value ? "bg-accent-fill text-on-accent" : "text-mute hover:text-ink")}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {loading ? (
          <p className={cx(AREA, "p-4 text-body text-faint")}>Writing the layout file…</p>
        ) : view === "friendly" && !source ? (
          <div className={cx(AREA, "overflow-y-auto p-4")}>{friendly.view}</div>
        ) : (
          <textarea
            data-testid={view === "friendly" ? `${testId}-source` : `${testId}-${view}`}
            readOnly
            value={text}
            spellCheck={false}
            className={cx(AREA, "resize-none p-3 font-mono text-small leading-relaxed text-ink outline-none")}
          />
        )}
        <div className="mt-4 flex items-center justify-end gap-2">
          {view === "friendly" && (
            <button type="button" onClick={() => setSource(!source)} className="mr-auto cursor-pointer text-small font-semibold text-mute underline hover:text-ink">
              {source ? "Show formatted" : "Show Markdown"}
            </button>
          )}
          <Button onClick={onClose} className={ACTION}>Close</Button>
          <Button variant="primary" className={ACTION} onClick={copy} disabled={loading} reason="The layout file is still being written">
            {copied ? <CheckIcon /> : <CopyIcon />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      </div>
    </div>
  );

  return typeof document === "undefined" ? dialog : createPortal(dialog, document.body);
}
