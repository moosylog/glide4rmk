// Print and picture of the layer shown (ADR 0096): the layer is drawn as a
// sheet (LayerSheet.tsx) in a host that is off-screen, or the only thing a
// printed page shows (index.css), in a light theme whatever the app wears.
// Print hands the page to the browser; the picture is made from the sheet's SVG
// with its colours written in (picture.ts) and downloaded as a PNG.

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { THEMES, type BuiltInThemeId } from "../theme/themes";
import { showToast } from "../messages/store";
import { createWorkbenchStore, useWorkbenchStore } from "../workbench-store";
import { pictureFileName, pictureSize, resolveCssVars } from "./picture";
import { LayerSheet } from "./LayerSheet";

type Job = { layer: number; to: "paper" | "picture"; name: string } | null;
const job = createWorkbenchStore<Job>(null);

/** Asks for the layer on paper (the browser's print dialog, which also saves a PDF). */
export const printLayer = (layer: number, name: string) => job.set({ layer, to: "paper", name });
/** Asks for the layer as a PNG file. */
export const saveLayerPicture = (layer: number, name: string) => job.set({ layer, to: "picture", name });

const PICTURE_WIDTH = 2000;
const TITLE_BAND = 120;

/** Puts a light theme on the page (the one worn, when it is light); the function that gives the page back its own. */
function lightTheme(): () => void {
  const root = document.documentElement;
  const worn = root.dataset.theme;
  const light = worn && Object.hasOwn(THEMES, worn) && THEMES[worn as BuiltInThemeId].scheme === "light" ? worn : (Object.keys(THEMES) as BuiltInThemeId[]).find((id) => THEMES[id].scheme === "light");
  if (light) root.dataset.theme = light;
  return () => {
    if (worn === undefined) delete root.dataset.theme;
    else root.dataset.theme = worn;
  };
}

async function makePicture(host: HTMLElement, name: string): Promise<void> {
  const svg = host.querySelector("svg");
  if (!svg) throw new Error("nothing drawn");
  const size = pictureSize(svg.getAttribute("viewBox") ?? "", PICTURE_WIDTH);
  const restore = lightTheme();
  let markup: string;
  let paper: string;
  let ink: string;
  let font: string;
  try {
    const style = getComputedStyle(document.documentElement);
    const lookup = (variable: string) => style.getPropertyValue(variable);
    markup = resolveCssVars(new XMLSerializer().serializeToString(svg), lookup).replace("<svg ", `<svg width="${size.width}" height="${size.height}" `);
    paper = lookup("--color-bg").trim();
    ink = lookup("--color-cap-ink").trim();
    font = lookup("--font-sans").trim();
  } finally {
    restore();
  }
  const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    await new Promise<void>((done, fail) => {
      image.onload = () => done();
      image.onerror = () => fail(new Error("the drawing would not load"));
      image.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height + TITLE_BAND;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("no canvas");
    context.fillStyle = paper;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = ink;
    context.font = `600 56px ${font}`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(name, canvas.width / 2, TITLE_BAND / 2);
    context.drawImage(image, 0, TITLE_BAND);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
    if (!blob) throw new Error("no picture");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = pictureFileName(name);
    link.click();
    URL.revokeObjectURL(link.href);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function PrintHost() {
  const asked = useWorkbenchStore(job);
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!asked || !host.current) return;
    const done = () => job.set(null);
    if (asked.to === "paper") {
      const restore = lightTheme();
      window.addEventListener(
        "afterprint",
        () => {
          restore();
          done();
        },
        { once: true },
      );
      window.print();
      return;
    }
    makePicture(host.current, asked.name)
      .catch(() => showToast("The picture could not be made. Print the layer instead and save it as a PDF.", { tone: "danger" }))
      .finally(done);
  }, [asked]);
  if (!asked) return null;
  return createPortal(
    <div ref={host} className="print-host">
      <LayerSheet layer={asked.layer} />
    </div>,
    document.body,
  );
}
