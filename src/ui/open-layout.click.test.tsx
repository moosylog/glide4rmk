// @vitest-environment happy-dom
// The one Open: on the start screen and in the dialog behind Open / Import.

import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadCatalog, renderDocument, snapshotFromState } from "../config/document";
import { glove80Board } from "../session/mock/glove80";
import { fixtureText } from "../test/harness";
import { key } from "../test/image";
import { mount, mountWorkbench, type Mounted } from "../test/mount";
import { speak, VOICES } from "../test/voices";
import { ConnectScreen } from "./ConnectScreen";
import { FileMenus, FileReport } from "./FileMenus";
import { OpenLayout, type TakeLayout } from "./OpenLayout";
import { MessageHost } from "./shared/messages/MessageHost";
import { termFor } from "./shared/terms";
import { useStrayDrops } from "./useStrayDrops";

const Shell = () => (
  <>
    <FileMenus />
    <FileReport />
    <MessageHost />
  </>
);

afterEach(() => vi.restoreAllMocks());

const LINK = "https://github.com/owner/repo/blob/main/travel.toml";

function start(onLayout: TakeLayout = async () => null) {
  const taken = vi.fn(onLayout);
  const tree = mount(<OpenLayout mode="open" onLayout={taken} />);
  return { tree, taken };
}

const field = (root: ParentNode) => root.querySelector<HTMLInputElement>('input[type="url"]')!;
const codeShown = (root: ParentNode) => root.querySelector('[role="alert"]')?.getAttribute("data-code");

async function paste(root: ParentNode, value: string) {
  const input = field(root);
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

/** What Enter in the field does. */
async function enter(root: ParentNode) {
  await act(async () => {
    field(root).form!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await new Promise((done) => setTimeout(done, 0));
  });
}

async function drop(files: File[], folder = false, target: EventTarget = document.body) {
  const event = new Event("drop", { bubbles: true, cancelable: true });
  const items = folder ? [{ webkitGetAsEntry: () => ({ isDirectory: true }) }] : [];
  Object.defineProperty(event, "dataTransfer", { value: { types: ["Files"], files, items } });
  await act(async () => {
    target.dispatchEvent(event);
    await new Promise((done) => setTimeout(done, 0));
  });
  return event;
}

describe("Open", () => {
  it("opens a pasted link on Enter, never on the paste", async () => {
    const fetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("x = 1"));
    const { tree, taken } = start();
    await paste(tree.page, LINK);
    expect(fetch).not.toHaveBeenCalled();
    await enter(tree.page);
    expect(taken.mock.calls[0][0]).toEqual({ name: "travel.toml", text: "x = 1" });
    tree.unmount();
  });

  it("takes a dropped file, and refuses several or a folder", async () => {
    const { tree, taken } = start();
    const file = new File(["x = 1"], "a.toml");
    await drop([file, file]);
    expect(codeShown(tree.page)).toBe("not-one-file");
    await drop([file], true);
    expect(codeShown(tree.page)).toBe("not-one-file");
    expect(taken).not.toHaveBeenCalled();
    await drop([file]);
    expect(taken.mock.calls[0][0]).toEqual({ name: "a.toml", text: "x = 1" });
    tree.unmount();
  });

  it("keeps the link and says why beside it", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("", { status: 404 }));
    const { tree } = start();
    await paste(tree.page, LINK);
    await enter(tree.page);
    expect(codeShown(tree.page)).toBe("not-found");
    expect(field(tree.page).value).toBe(LINK);
    tree.unmount();
  });

  it("cancels a download, ignores a late answer and starts no second one meanwhile", async () => {
    let answer!: (response: Response) => void;
    const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(() => new Promise((resolve) => (answer = resolve)));
    const { tree, taken } = start();
    await paste(tree.page, LINK);
    await enter(tree.page);
    await enter(tree.page);
    await drop([new File(["x"], "a.toml")]);
    expect(fetch).toHaveBeenCalledOnce();
    const signal = fetch.mock.calls[0][1]!.signal!;
    const cancel = [...tree.page.querySelectorAll("button")].find((one) => one.textContent === "Cancel")!;
    await act(async () => cancel.click());
    expect(signal.aborted).toBe(true);
    await act(async () => answer(new Response("x = 1")));
    expect(taken).not.toHaveBeenCalled();
    expect(codeShown(tree.page)).toBeUndefined();
    tree.unmount();
  });

  it("cancels when it is closed", async () => {
    const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(() => new Promise(() => {}));
    const { tree } = start();
    await paste(tree.page, LINK);
    await enter(tree.page);
    tree.unmount();
    expect(fetch.mock.calls[0][1]!.signal!.aborted).toBe(true);
  });

  it.each(VOICES)("speaks the %s voice on the start screen, errors included", async (voice) => {
    speak(voice);
    const tree = mount(
      <ConnectScreen
        providers={[]}
        attempt={null}
        notice={null}
        offlineBusy={false}
        onConnect={() => {}}
        onOpenFile={async () => null}
        onNewFile={() => {}}
      />,
    );
    await paste(tree.page, "not a link");
    await enter(tree.page);
    const text = tree.page.textContent ?? "";
    expect(text).toContain(termFor("open.choose", voice));
    expect(field(tree.page).placeholder).toBe(termFor("open.linkLabel", voice));
    expect(field(tree.page).getAttribute("aria-label")).toBe(termFor("open.linkLabel", voice));
    expect(text).toContain(termFor("open.error.not-a-link", voice));
    tree.unmount();
  });
});

async function openDialog(page: Mounted) {
  await page.click(page.button(page.bench.bundle.boardProfile!.documents!.importHint));
}

describe("Import, with a keyboard connected", () => {
  it("imports a link into Draft, closing the dialog, and writes nothing yet", async () => {
    const page = await mountWorkbench(<Shell />, { board: glove80Board, mode: "draft" });
    const { session, bundle } = page.bench;
    const catalog = await loadCatalog(session, page.state(), bundle.extensionEffectNames, bundle.extensionPaletteNames);
    const snapshot = structuredClone(snapshotFromState(page.state()));
    snapshot.layers[0][0] = key("Q");
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(renderDocument(snapshot, catalog, "toml")));
    const before = (await session.keymap.readAll())[0].actions[0];

    await openDialog(page);
    await paste(page.page, LINK);
    await enter(page.page);
    await page.until(() => page.shows("Imported 1 key from travel.toml into the draft"), "the import report");
    expect(page.page.querySelector("dialog")).toBeNull();
    expect(page.state().want.layers[0][0]).toEqual(key("Q"));
    expect((await session.keymap.readAll())[0].actions[0]).toEqual(before);
  });

  it("keeps an unreadable or wrong-board file in the dialog and changes nothing", async () => {
    const page = await mountWorkbench(<Shell />, { board: glove80Board, mode: "draft" });
    const before = structuredClone(page.state().want.layers);
    await openDialog(page);
    await drop([new File(["not = [valid"], "broken.toml")]);
    await page.until(() => codeShown(page.page) === "unreadable", "the reason");
    await drop([new File(["rows = 5\ncols = 12"], "other.toml")]);
    await page.until(() => codeShown(page.page) === "wrong-board", "the other reason");
    expect(page.state().want.layers).toEqual(before);
  });

  it("ignores a file dropped on the editor", async () => {
    const Guarded = () => {
      useStrayDrops();
      return <Shell />;
    };
    const page = await mountWorkbench(<Guarded />, { board: glove80Board, mode: "draft" });
    const before = structuredClone(page.state().want.layers);
    const event = await drop([new File([fixtureText("plain")], "a.toml")]);
    expect(event.defaultPrevented).toBe(true);
    expect(page.page.querySelector("dialog")).toBeNull();
    expect(page.state().want.layers).toEqual(before);
  });
});
