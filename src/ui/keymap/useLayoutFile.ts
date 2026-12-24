// The layout file a save would write now, for showing a piece of it (Key
// details' RMK tab and the read-only code dock): rendered by the board's
// document tools, as Save renders it, and never written anywhere. A board
// without document tools has no file: null. While it renders: undefined.

import { useEffect, useRef, useState } from "react";
import { loadDocumentAdapter } from "../../config/adapters";
import { useWorkbench } from "../shared/state";

export function useLayoutFile(): string | null | undefined {
  const { bundle, state } = useWorkbench();
  const tools = bundle.boardProfile?.documents;
  const toml = tools?.formats.includes("toml") ? tools : undefined;
  const [text, setText] = useState<string | null | undefined>(toml ? undefined : null);
  const latestStateRef = useRef(state);
  latestStateRef.current = state;

  useEffect(() => {
    if (!toml) {
      setText(null);
      return;
    }
    let live = true;
    const current = latestStateRef.current;
    void (async () => {
      try {
        const adapter = await loadDocumentAdapter(toml);
        const catalog = await adapter.loadCatalog(bundle.session, current, bundle.extensionEffectNames, bundle.extensionPaletteNames);
        const rendered = adapter.exportDocument(current, catalog, "toml", bundle.workspace?.sourceText ?? undefined, [], bundle.topology);
        if (live) setText(rendered);
      } catch {
        if (live) setText(null);
      }
    })();
    return () => {
      live = false;
    };
  }, [toml, bundle, state.want, state.notes.labels, state.notes.modules, state.notes.keyGroups, state.notes.decorations]);
  return text;
}
