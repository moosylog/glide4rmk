// What PrintHost.tsx is asked to make of a layer (ADR 0096).

import { createWorkbenchStore } from "../shared/workbench-store";

export type Job = { layer: number; to: "paper" | "picture"; name: string } | null;

export const job = createWorkbenchStore<Job>(null);

/** Asks for the layer on paper (the browser's print dialog, which also saves a PDF). */
export const printLayer = (layer: number, name: string) => job.set({ layer, to: "paper", name });

/** Asks for the layer as a PNG file. */
export const saveLayerPicture = (layer: number, name: string) => job.set({ layer, to: "picture", name });
