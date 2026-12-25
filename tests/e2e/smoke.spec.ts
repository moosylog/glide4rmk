// The browser smoke test: what the Node tests cannot see (layout, real
// hit-testing, the production build). On each simulated board: it opens, a key
// is clicked and changed from its quick menu, Review & send writes the change,
// and the page logs no error on the way.
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const BOARDS = ["Demo: Glove80", "Demo: Ortho 60", "Dev stub 4×12", "Demo: Plain 36", "Demo: Standard RMK 42"];

/** Every error the page reports: console errors and uncaught exceptions. */
function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

for (const board of BOARDS) {
  test(`${board}: opens, a key is changed and sent, no console error`, async ({ page, isMobile }) => {
    const errors = collectErrors(page);
    // A phone's bar says "Send" for short. No Send button: the keyboard holds everything.
    const send = page.getByRole("button", { name: isMobile ? /^Send \d/ : /Review & send/ });
    await page.goto("/");
    await page.getByRole("button", { name: board }).click();

    // A key on the canvas, clicked, then changed from its quick menu.
    const key = page.locator("svg [data-key-row][data-key-col][role=button]").first();
    await expect(key).toBeVisible();
    await expect(send).toHaveCount(0);
    await key.click();
    await key.click({ button: "right" });
    const menu = page.getByRole("menu");
    const clear = menu.getByRole("menuitem", { name: "Clear key" });
    const transparent = menu.getByRole("menuitem", { name: "Same as layer below" });
    await ((await clear.isDisabled()) ? transparent : clear).click();

    await send.click();
    const review = page.getByRole("dialog", { name: "Review and send" });
    await review.getByRole("button", { name: "Send 1 change" }).click();
    await expect(page.getByText("1 change sent")).toBeVisible();
    await expect(send).toHaveCount(0);

    expect(errors).toEqual([]);
  });
}

// The picture of a layer (ADR 0096) needs a real browser: SVG with its colours
// written in, drawn on a canvas, saved as a PNG.
test("Save as a picture: a PNG of the layer's size, with the board drawn on it", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Demo: Glove80" }).click();
  await expect(page.locator("svg [data-key-row][role=button]")).toHaveCount(80);
  // The sheet is on the page only while the picture is made: its shape is noted as it appears.
  await page.evaluate(`new MutationObserver(() => {
    const box = document.querySelector(".print-host svg")?.getAttribute("viewBox");
    if (box) window.sheetBox = box;
  }).observe(document.body, { childList: true, subtree: true })`);

  await page.getByRole("button", { name: "More ways to save" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "Save as a picture (PNG)" }).click();
  const file = await (await download).path();

  const [, , boxWidth, boxHeight] = String(await page.evaluate("window.sheetBox")).split(" ").map(Number);
  // The middle of the picture, below the title: how many different colours it holds.
  // Run as text: the tests are typed without the browser's globals.
  const picture = (await page.evaluate(`(async () => {
    const png = await (await fetch("data:image/png;base64,${readFileSync(file).toString("base64")}")).blob();
    const bitmap = await createImageBitmap(png);
    const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
    context.drawImage(bitmap, 0, 0);
    const { data } = context.getImageData(bitmap.width / 4, bitmap.height / 4, bitmap.width / 2, bitmap.height / 2);
    const colours = new Set();
    for (let at = 0; at < data.length; at += 4) colours.add(data.slice(at, at + 4).join());
    return { width: bitmap.width, height: bitmap.height, colours: colours.size };
  })()`)) as { width: number; height: number; colours: number };
  expect(picture.width).toBe(2000);
  // As tall as the board's shape says, under a title band of 120 px.
  expect(picture.height).toBe(Math.round((2000 * boxHeight!) / boxWidth!) + 120);
  expect(picture.colours).toBeGreaterThan(2);
  expect(errors).toEqual([]);
});

// A layout file opens on the board it is for, with no keyboard connected.
for (const [file, keys] of [
  ["src/test/fixtures/go60-factory-default.json", 60],
  ["src/test/fixtures/glove80-plain.toml", 80],
] as const) {
  test(`${file.split("/").pop()}: opens on its own board (${keys} keys), no console error`, async ({ page }) => {
    const errors = collectErrors(page);
    await page.goto("/");
    await page.locator("input[type=file]").setInputFiles(file);
    await expect(page.locator("svg [data-key-row][data-key-col][role=button]")).toHaveCount(keys);
    expect(errors).toEqual([]);
  });
}

// The column of tabs needs real layout: in a tall window all seven show with no
// triangle; in a low one the triangles lead to the last.
test("The tabs under the board: all in sight, or a triangle away", async ({ page }) => {
  const up = page.getByRole("button", { name: "Scroll the tabs up" });
  const down = page.getByRole("button", { name: "Scroll the tabs down" });
  const last = page.getByRole("tab", { name: "Appearance" });
  const open = async (height: number) => {
    await page.setViewportSize({ width: 1280, height });
    await page.goto("/");
    await page.getByRole("button", { name: "Demo: Glove80" }).click();
    await expect(last).toBeAttached();
  };

  await open(1000);
  await expect(last).toBeInViewport({ ratio: 1 });
  await expect(down).toHaveCount(0);
  // Wider letters wrap the labels, as another machine's fonts may: the panel follows.
  await page.addStyleTag({ content: '[role="tab"] { letter-spacing: 0.1em }' });
  await expect(last).toBeInViewport({ ratio: 1 });
  await expect(down).toHaveCount(0);

  await open(720);
  await expect(down).toBeVisible();
  await expect(up).toBeHidden();
  await expect(async () => {
    if (await down.isVisible()) await down.click();
    await expect(down).toBeHidden({ timeout: 500 });
  }).toPass();
  await expect(up).toBeVisible();
  await expect(last).toBeInViewport({ ratio: 1 });
});

// The light tabs on a phone: the panel goes under the board, so neither covers the
// other and the Preview row sits above the keys.
test("Lights on a phone: nothing covers the board or the panel", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Demo: Glove80" }).click();
  await page.getByRole("tab", { name: "Effects", exact: true }).click();

  const board = page.locator(".canvas-well");
  const panel = page.locator("section").filter({ has: page.getByRole("tablist") });
  const bar = page.locator("[data-lights-bar]");
  const key = page.locator("svg [data-key-row][role=button]");
  const box = async (locator: typeof board) => (await locator.boundingBox())!;
  const [well, under, above] = [await box(board), await box(panel), await box(bar)];
  expect(under.y).toBeGreaterThanOrEqual(well.y + well.height - 1);
  for (let index = 0; index < 80; index += 1) {
    const cap = await box(key.nth(index));
    expect(cap.width).toBeGreaterThan(0);
    expect(cap.y).toBeGreaterThanOrEqual(above.y + above.height);
  }
  // Every row of tabs is on the first screen, with a key chosen too.
  await page.getByRole("tab", { name: "Colors" }).click();
  await key.first().click();
  await page.evaluate("window.scrollTo(0, 0)");
  for (const tab of await panel.getByRole("tab").all()) await expect(tab).toBeInViewport({ ratio: 1 });
  // The switch at the top of the panel is really clickable.
  await panel.getByRole("switch").first().click({ trial: true });
});

// Keys on a phone: the editor goes under the board too, so the selected key's
// heading is not squeezed away, and every key stays above it.
test("Keys on a phone: the editor sits under the board, with the key's heading", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Demo: Glove80" }).click();

  const board = page.locator(".canvas-well");
  const panel = page.locator("section").filter({ has: page.getByRole("tablist") });
  const key = page.locator("svg [data-key-row][role=button]");
  await key.first().click();
  const done = panel.getByRole("button", { name: "Done with this key" });
  const box = async (locator: typeof board) => (await locator.boundingBox())!;
  const [well, under, heading] = [await box(board), await box(panel), await box(done)];
  expect(under.y).toBeGreaterThanOrEqual(well.y + well.height - 1);
  for (let index = 0; index < 80; index += 1) {
    const cap = await box(key.nth(index));
    expect(cap.width).toBeGreaterThan(0);
    expect(cap.y + cap.height).toBeLessThanOrEqual(under.y);
  }
  // The heading is on screen, not squeezed or covered.
  expect(heading.y).toBeGreaterThanOrEqual(under.y);
  expect(heading.y + heading.height).toBeLessThanOrEqual(844);
  await done.click({ trial: true });
});

// The clipboard bar on a phone: what is on it, the board it came from and every
// button side by side or under each other, all inside the window and off the keys.
test("Clipboard bar on a phone: nothing overlaps, and every button is in reach", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Demo: Glove80" }).click();
  const key = page.locator("svg [data-key-row][role=button]");
  await key.nth(20).click();
  await page.keyboard.press("ControlOrMeta+c");
  const bar = page.getByTestId("clip-bar");
  await expect(bar).toBeVisible();
  await key.nth(21).click();

  const box = async (locator: typeof bar) => (await locator.boundingBox())!;
  for (const width of [360, 390, 412]) {
    await page.setViewportSize({ width, height: 844 });
    const parts = [bar.getByText("1 key", { exact: true }), page.getByTestId("clip-board"), ...(await bar.getByRole("button").all())];
    expect(parts).toHaveLength(6);
    const boxes = await Promise.all(parts.map(box));
    for (const [index, one] of boxes.entries()) {
      expect(one.width, `${width} px`).toBeGreaterThan(8);
      expect(one.x + one.width, `${width} px`).toBeLessThanOrEqual(width);
      for (const other of boxes.slice(index + 1)) {
        const apart = one.x + one.width <= other.x || other.x + other.width <= one.x || one.y + one.height <= other.y || other.y + other.height <= one.y;
        expect(apart, `${width} px`).toBe(true);
      }
    }
    for (const button of await bar.getByRole("button").all()) await button.click({ trial: true });
    const under = await box(bar);
    for (let index = 0; index < 80; index += 1) expect((await box(key.nth(index))).y, `${width} px`).toBeGreaterThanOrEqual(under.y + under.height);
  }
});

// The side panel on a phone is a drawer over the board: Create combo closes it,
// so the board is there to take the combo's keys.
test("Side panel on a phone: Create combo closes the drawer", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Demo: Glove80" }).click();
  await page.getByTitle("Layers and combos").click();

  const drawer = page.locator("aside:visible");
  await drawer.getByRole("button", { name: "Combos", exact: true }).click();
  await drawer.getByRole("button", { name: "Create combo" }).click();
  await expect(drawer).toHaveCount(0);
});

// The top bar wraps rather than running off the window: the page is never wider
// than it, on a simulated keyboard and on an opened file, and from the `sm`
// width up every button of the bar is on screen.
for (const [name, open] of [
  ["a keyboard", (page: Page) => page.getByRole("button", { name: "Demo: Glove80" }).click()],
  ["an opened file", (page: Page) => page.locator("input[type=file]").setInputFiles("src/test/fixtures/glove80-plain.toml")],
] as const) {
  test(`Top bar with ${name}: the page is never wider than the window`, async ({ page }) => {
    await page.goto("/");
    await open(page);
    await expect(page.locator("svg [data-key-row][role=button]")).toHaveCount(80);
    for (const width of [390, 640, 768, 1024, 1280, 1700]) {
      await page.setViewportSize({ width, height: 844 });
      expect(await page.evaluate("document.documentElement.scrollWidth"), `${width} px`).toBeLessThanOrEqual(width);
      // On a phone the tools scroll sideways inside the bar; each can be brought into view.
      for (const button of await page.locator("header button:visible").all()) {
        if (width < 640) await button.scrollIntoViewIfNeeded();
        const box = (await button.boundingBox())!;
        expect(box.x, `${width} px`).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, `${width} px`).toBeLessThanOrEqual(width);
      }
    }
  });
}

// One row at 1280 px, also with a long name and Review & send, and what is
// left of the open space stays where it was when Review & send appears.
test("Top bar at 1280 px: one row with a long name and changes to send, and Undo stays put", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Demo: Glove80" }).click();
  const header = page.locator("header");
  const undo = header.getByRole("button", { name: "Undo" });
  await header.getByRole("button", { name: "Properties" }).click();
  await page.locator("#layout-name").fill("a-long-layout-name-for-the-keyboard-at-work");
  await page.locator("#layout-name").press("Enter");
  await page.keyboard.press("Escape");
  const before = (await undo.boundingBox())!;

  await page.locator("svg [data-key-row][role=button]").first().click({ button: "right" });
  await page.getByRole("menuitem", { name: "Clear key" }).click();
  await expect(header.getByRole("button", { name: /Review & send/ })).toBeVisible();
  expect((await undo.boundingBox())!.x).toBe(before.x);
  expect((await header.boundingBox())!.height).toBeLessThanOrEqual(56);
});
