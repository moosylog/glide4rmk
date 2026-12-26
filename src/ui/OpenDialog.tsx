// Open or Import from the top bar: the one Open (OpenLayout.tsx) in a dialog.
// It closes once the layout has been read; what follows (the question about
// unsaved changes, the import and its report) is the document transfer's.

import { useEffect, useId, useRef } from "react";
import { OpenLayout, type TakeLayout } from "./OpenLayout";
import type { ImportSource } from "./shared/transfer-actions";
import { cx } from "./shared/cx";
import { Button } from "./shared/kit";
import { useTerms } from "./shared/terms";

export function OpenDialog({ mode, importSource, onClose }: { mode: "open" | "import"; importSource: ImportSource; onClose: () => void }) {
  const term = useTerms();
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal?.();
  }, []);

  const take: TakeLayout = async (layout, signal) => {
    const prepared = await importSource(layout);
    if (prepared.error) return prepared.error;
    if (signal.aborted) {
      await prepared.discard();
      return null;
    }
    onClose();
    void prepared.run();
    return null;
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={cx(
        "m-auto w-[min(30rem,calc(100vw-2rem))] rounded-2xl border border-line bg-panel p-0 text-ink shadow-xl",
        "backdrop:bg-well/70 backdrop:backdrop-blur-[1px]",
      )}
    >
      <div className="flex flex-col gap-4 p-5">
        <h2 id={titleId} className="text-title font-semibold text-ink">
          {term(mode === "open" ? "open.titleOpen" : "open.titleImport")}
        </h2>
        <OpenLayout mode={mode} onLayout={take} />
        <div className="flex justify-end">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </dialog>
  );
}
