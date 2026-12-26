// A file dropped where nothing takes it is ignored. Without this the browser
// opens the file itself and leaves the app, open layout and all. Listens on the
// window, after what does take drops (ui/OpenLayout.tsx, on the document).

import { useEffect } from "react";

export function useStrayDrops() {
  useEffect(() => {
    const block = (event: DragEvent) => {
      if (event.defaultPrevented || !event.dataTransfer?.types.includes("Files")) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "none";
    };
    window.addEventListener("dragover", block);
    window.addEventListener("drop", block);
    return () => {
      window.removeEventListener("dragover", block);
      window.removeEventListener("drop", block);
    };
  }, []);
}
