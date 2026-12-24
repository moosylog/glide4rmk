// Whether a keystroke is typed into a text field, so the board's own shortcuts
// (the arrows, Escape, copy and paste) leave it alone.

/** A control that edits text, or something inside one. */
export function isTextEditingTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== "object") return false;
  const element = target as {
    tagName?: string;
    isContentEditable?: boolean;
    closest?: (selector: string) => unknown;
  };
  const tag = element.tagName?.toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") return true;
  if (element.isContentEditable) return true;
  return Boolean(element.closest?.("input, textarea, select, [contenteditable]:not([contenteditable='false']), [role='textbox']"));
}
