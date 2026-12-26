// The one way to open a layout from outside: choose or drop a file, or paste a
// link. The same on the start screen and in the dialog behind Open / Import
// (OpenDialog.tsx). It reads the source (config/layout-source.ts) and hands the
// layout on; a reason for not opening it stays here, beside what was typed.

import { useEffect, useId, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { readLayoutSource, type SourceError } from "../config/layout-source";
import type { LayoutText } from "../config/url-import";
import { cx } from "./shared/cx";
import { FileConfigIcon, SpinnerIcon, WarningIcon } from "./shared/icons";
import { Button, TextInput } from "./shared/kit";
import { useTerms } from "./shared/terms";

/** Takes a read layout: null when it is taken, else why it cannot be. `signal`
 *  is aborted when the person cancelled, and a late layout must not be used. */
export type TakeLayout = (layout: LayoutText, signal: AbortSignal) => Promise<SourceError | null>;

export interface OpenLayoutProps {
  /** Opens a layout offline ("open") or imports it into a keyboard ("import"). */
  mode: "open" | "import";
  onLayout: TakeLayout;
  disabled?: boolean;
  /** Told when an open starts and ends, so the screen holds its other actions. */
  onRunning?: (running: boolean) => void;
}

const carriesFiles = (event: DragEvent) => event.dataTransfer?.types.includes("Files") ?? false;

/** The dropped file, or null for a folder or several. */
function oneFile(data: DataTransfer): File | null {
  const folder = [...(data.items ?? [])].some((item) => item.webkitGetAsEntry?.()?.isDirectory);
  return !folder && data.files.length === 1 ? data.files[0] : null;
}

export function OpenLayout({ mode, onLayout, disabled = false, onRunning }: OpenLayoutProps) {
  const term = useTerms();
  const linkId = useId();
  const errorId = useId();
  const picker = useRef<HTMLInputElement>(null);
  const running = useRef<AbortController | null>(null);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState<"downloading" | "opening" | null>(null);
  const [error, setError] = useState<SourceError | null>(null);
  const [dragging, setDragging] = useState(false);

  const finish = () => {
    running.current = null;
    setBusy(null);
    onRunning?.(false);
  };
  const cancel = () => {
    running.current?.abort();
    finish();
  };

  const open = async (source: File | string) => {
    if (running.current || disabled) return;
    const controller = new AbortController();
    running.current = controller;
    const { signal } = controller;
    setError(null);
    setBusy(typeof source === "string" ? "downloading" : "opening");
    onRunning?.(true);
    const read = await readLayoutSource(source, { signal });
    if (signal.aborted) return;
    let refusal: SourceError | null;
    if (read.ok) {
      setBusy("opening");
      refusal = await onLayout(read.layout, signal);
    } else {
      refusal = read.error;
    }
    if (signal.aborted) return;
    finish();
    setError(refusal);
  };

  // A drop anywhere on this screen or dialog. The listeners are on the
  // document, ahead of the app's guard against stray drops (useStrayDrops).
  const openRef = useRef(open);
  openRef.current = open;
  useEffect(() => {
    const over = (event: DragEvent) => {
      if (!carriesFiles(event)) return;
      event.preventDefault();
      setDragging(true);
    };
    const leave = (event: DragEvent) => {
      if (!event.relatedTarget) setDragging(false);
    };
    const drop = (event: DragEvent) => {
      if (!carriesFiles(event)) return;
      event.preventDefault();
      setDragging(false);
      const file = oneFile(event.dataTransfer!);
      if (file) void openRef.current(file);
      else if (!running.current) setError({ code: "not-one-file" });
    };
    document.addEventListener("dragover", over);
    document.addEventListener("dragleave", leave);
    document.addEventListener("drop", drop);
    return () => {
      document.removeEventListener("dragover", over);
      document.removeEventListener("dragleave", leave);
      document.removeEventListener("drop", drop);
      // Closing cancels.
      running.current?.abort();
      running.current = null;
    };
  }, []);

  const choose = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void open(file);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void open(link);
  };
  const off = disabled || busy !== null;

  return (
    <div className="flex flex-col gap-3">
      <input ref={picker} type="file" accept=".toml,.json,application/json,application/toml" className="hidden" onChange={choose} />
      <button
        type="button"
        disabled={off}
        onClick={() => picker.current?.click()}
        className={cx(
          "flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed px-3 py-4 text-body font-medium text-ink transition-colors hover:border-line-strong hover:bg-raised disabled:cursor-not-allowed disabled:opacity-40",
          dragging ? "border-accent bg-raised" : "border-line bg-panel",
        )}
      >
        <FileConfigIcon size={15} />
        {term("open.choose")}
      </button>
      <form onSubmit={submit} className="flex flex-col gap-1.5" noValidate>
        <label htmlFor={linkId} className="text-small font-medium text-mute">
          {term("open.linkLabel")}
        </label>
        <div className="flex gap-2">
          <div className="min-w-0 flex-1">
            <TextInput
              id={linkId}
              type="url"
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="go"
              aria-describedby={error ? errorId : undefined}
              disabled={off}
              value={link}
              placeholder="https://…"
              onChange={(event) => {
                setLink(event.target.value);
                setError(null);
              }}
            />
          </div>
          <Button type="submit" variant="primary" disabled={off || link.trim() === ""} reason={term("open.linkLabel")}>
            {term(mode === "open" ? "open.submitOpen" : "open.submitImport")}
          </Button>
        </div>
      </form>
      {busy && (
        <div role="status" className="flex items-center gap-2 text-body text-mute">
          <SpinnerIcon size={14} className="text-accent" />
          <span className="min-w-0 flex-1">{term(busy === "downloading" ? "open.downloading" : "open.opening")}</span>
          {busy === "downloading" && (
            <Button variant="ghost" onClick={cancel}>
              {term("open.cancelDownload")}
            </Button>
          )}
        </div>
      )}
      {error && (
        <div
          id={errorId}
          role="alert"
          data-code={error.code}
          className="flex items-start gap-2 rounded-xl border border-danger/40 bg-well px-3 py-2.5 text-body leading-relaxed text-danger"
        >
          <WarningIcon size={15} className="mt-0.5 shrink-0" />
          <span className="min-w-0 flex-1 whitespace-pre-line break-words">
            {term(`open.error.${error.code}`, { name: error.name ?? "", status: error.status ?? "", board: error.board ?? "" })}
            {error.detail && <span className="mt-1 block text-small">{error.detail}</span>}
          </span>
        </div>
      )}
    </div>
  );
}
