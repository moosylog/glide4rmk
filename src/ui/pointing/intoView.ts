/** A ref for a part that opens below the fold, the key picker: brought into view as it appears. */
export const intoView = (part: HTMLElement | null) => part?.scrollIntoView?.({ block: "nearest" });
