// GLIDE's key pictures (ADR 0095): every one is plain, static markup the key faces can draw.

import { describe, expect, it } from "vitest";
import { hasPicture } from "./keyFace";
import { DECORATION_ICON_DATA, iconData, KEY_ICON_DATA } from "./keyIconData";
import { pictureSets } from "./pictures";

describe("GLIDE's key pictures", () => {
  it("are drawable markup: a viewBox and only paths and circles", () => {
    const ids = Object.keys(DECORATION_ICON_DATA);
    expect(ids.length).toBeGreaterThan(150);
    for (const id of ids) {
      const icon = DECORATION_ICON_DATA[id];
      expect(icon.viewBox.split(" ").map(Number).every(Number.isFinite), id).toBe(true);
      expect([...icon.body.matchAll(/<(\w+)/g)].every(([, tag]) => tag === "path" || tag === "circle"), id).toBe(true);
      expect(icon.body, id).not.toMatch(/on\w+=|<script|javascript:/i);
    }
  });

  it("know GLIDE's names, and the key faces' own, and nothing else", () => {
    expect(hasPicture("fa-angle-double-up")).toBe(true);
    expect(hasPicture("bluetooth")).toBe(true);
    expect(hasPicture("fa-no-such-thing")).toBe(false);
    expect(hasPicture("constructor")).toBe(false);
    expect(iconData("moergo")?.viewBox).toBeDefined();
    expect(Object.keys(DECORATION_ICON_DATA).filter((id) => id in KEY_ICON_DATA)).toEqual([]);
  });

  it("are offered by set, found by every word of the search", () => {
    const all = pictureSets("");
    expect(all.map((set) => set.name)).toEqual(["Font Awesome", "Tabler", "Game icons", "Other"]);
    expect(all.flatMap((set) => set.ids)).toHaveLength(Object.keys(DECORATION_ICON_DATA).length);
    expect(pictureSets("double UP").flatMap((set) => set.ids)).toContain("fa-angle-double-up");
    expect(pictureSets("angle-double").flatMap((set) => set.ids).every((id) => id.includes("angle") && id.includes("double"))).toBe(true);
    expect(pictureSets("no-such-thing")).toEqual([]);
  });
});
