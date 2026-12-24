// What the app shows over the open workbench while it reconnects, and why it
// could not (ADR 0110). The app shell owns the recovery; this only shows it.

import { SpinnerIcon } from "./shared/icons";

/** Why the keyboard is not back, and whether Reconnect opens the chooser. */
export interface NotReconnected {
  error: string | null;
  choose: boolean;
}

export function ReconnectStatus({ attempt, failure, onCancel, onDismiss }: {
  attempt: { attempt: number; total: number } | null;
  failure: NotReconnected | null;
  onCancel: () => void;
  onDismiss: () => void;
}) {
  if (attempt) {
    return (
      <div
        className="absolute inset-0 z-50 flex items-center justify-center bg-bg/72 backdrop-blur-[2px]"
        role="status"
        aria-live="assertive"
      >
        <div className="flex min-w-72 flex-col items-center rounded-2xl border border-line bg-panel px-8 py-7 shadow-2xl">
          <SpinnerIcon size={24} className="text-accent" />
          <div className="mt-4 text-title font-semibold text-ink">Reconnecting to keyboard…</div>
          <div className="mt-1 text-body text-mute">
            {attempt.attempt > 0 ? `Attempt ${attempt.attempt} of ${attempt.total}` : "Preparing connection recovery"}
          </div>
          <button type="button" onClick={onCancel} className="mt-4 cursor-pointer rounded-full border border-line-strong px-4 py-1 text-body font-semibold text-ink hover:border-mute">
            Cancel
          </button>
        </div>
      </div>
    );
  }
  if (!failure) return null;
  return (
    <div role="alert" className="absolute bottom-4 left-1/2 z-40 flex w-max max-w-[min(92vw,36rem)] -translate-x-1/2 items-start gap-3 rounded-xl border border-line-strong bg-panel px-4 py-3 text-body text-ink shadow-lg">
      <span>
        <span className="font-semibold text-danger">Not reconnected.</span> {failure.error}
        {failure.choose && <span className="block text-mute">Plugged in another keyboard? Press Reconnect and choose it.</span>}
      </span>
      <button type="button" onClick={onDismiss} className="cursor-pointer text-mute hover:text-ink">
        Dismiss
      </button>
    </div>
  );
}
