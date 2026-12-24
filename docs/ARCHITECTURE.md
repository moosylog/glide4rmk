# Architecture

How GLIDE4RMK is built, in one page: the picture, why it holds, how a change travels from a click to the keyboard and back, each layer by its job, the tests that keep it so, and where it does not hold yet. Decisions are in [adr/](adr/README.md), modules in [specs/](specs/README.md); this page links them and does not repeat them.

## At a glance

```
 a click ──▶ ui/  screens: show the state, call io; never write
              │  io.* (useWorkbench)
              ▼
         workbench/  state + reducer + io + the draft ◀── Guard judges first (domain/guard.ts)
              │            │
              │            └─ operations/  named changes, image in, image out (Flows call these)
              │ Send, or at once in Live
              ▼
         sync/  read fresh ─▶ plan the difference ─▶ write it ─▶ read back
              │
         session/  one interface ─▶ WebHID · Web Serial · Web Bluetooth · Tauri · simulated · file
              │
           keyboard ──▶ topic events (layer, battery, lights) ──▶ reducer ──▶ screens

 below, used by all: model/ (plain data, pure rules) · domain/ (reference graph) ·
                     capabilities/ (what this keyboard can do) · config/ (layout files)
```

The workbench holds two pictures of the keyboard as `KeyboardImage`s (`sync/image.ts`): `base`, what it held at the last read, and what you want. Every edit changes what you want. The draft is their difference; Send writes only that and reads it back into `base`.

## Why it holds

Each idea removes a class of bugs instead of fixing them one at a time. Where an idea is only partly true in the code, [todo.md](todo.md) has the item.

1. **Two pictures; a change is their difference** (ADR 0018, 0022). Review & send, Send, Discard, the kept draft and Undo all read the same two images, so there is no second bookkeeping to drift. Both are stored: `state.base` and `state.want` (ADR 0058, `workbench/draft/base.ts`); screens read `want` directly or through `workbench/wanted.ts`.
2. **One way to the keyboard** (ADR 0012, 0021; [specs/sync.md](specs/sync.md)). Read fresh, check nobody changed the same thing, write only what differs, read back.
3. **A change is a named, pure function** (ADR 0019, 0020, 0031). Image in, image out, typed inputs as data, tested in milliseconds. Flows call exactly what a click calls (ADR 0025).
4. **A guard that understands the layout** (ADR 0011, 0036, 0044). Guard reads the reference graph and judges a change whole, before it is made; it stops what breaks a reference, asks before cutting a layer off, and reads every saved file back. It is on by default in `io` (`workbench/guard.ts`), so a caller other than the screen is judged too; with nobody to ask, a question is a no.
5. **Layers that cannot lean the wrong way** (ADR 0001, 0017). The rules are tests; a screen that reaches for a transport, or a core module that reaches for React, fails the build.
6. **Capabilities, not versions or board names** (ADR 0002, 0037, 0054). A screen asks what this keyboard can do (`useCapability`), and what it offers when that needs more than one capability, a board fact or a connection (`useOffer`); a board's facts live in its profile.

What it buys: Undo covers every edit in Draft and Live, and in Live puts the keyboard back; a send that fails part-way leaves the rest in the draft; a new bulk change is one operation and its test, and staging, Guard, Send, Undo and Live atomicity come with it.

## How a change flows

1. **Click.** A screen calls `io` from `useWorkbench()` (`ui/shared/state.tsx`). It never calls the session for the layout, and dispatches only `view` (what it shows: section, layer, selection, hover; ADR 0087).
2. **Guard.** The io judges every write with its judge (`workbench/guard.ts`): a key, slot, encoder, default layer or Undo before it is made, and so every draft-only edit (Paint, a layer's lights, rules, pointing, the lighting controls in Draft, a group's discard, a kept draft's restore) through one path, `judgedEdit` (`workbench/guard-io.ts`); a commit (operation, import, paste) once, whole; Send checks the draft again for stops. Each is refused while Send runs. Dropping the whole draft is refused while Send runs but not judged: it goes back to what the keyboard holds. The screen's `guardJudge` (`ui/guard/guardIo.ts`) gives it words and questions; with nobody to ask, a question is a no, and a refusal says why and what Guard found. Stop: nothing changes. Ask: only after a yes.
3. **Commit.** `commitImage` dispatches one `commit`: what you want changes, and the history gains one step of patches (`workbench/draft/history.ts`). The reducer (`workbench/reducer.ts`) is the only place state changes.
4. **Draft.** In Draft the change waits; the connection chip counts it and Review & send lists it by area and layer (`workbench/draft/changes.ts`). In Live a commit goes at once through Send's path; Paint, rules and pointing go 0.6 s after the last change, sent by the workbench itself (`workbench/host.ts`).
5. **Sync.** Send (`workbench/draft/send.ts`) reads the keyboard (`sync/read.ts`), runs the three-way check (`sync/conflicts.ts`) and asks before overwriting a change made on the keyboard, plans only the difference with keys by whole rows (`sync/plan.ts`), and writes it (`sync/write.ts`).
6. **Read-back.** What was written is read again into `base`, so what reached the keyboard leaves the draft and what did not stays.

The full description, with what goes through this path and what does not yet: [specs/sync.md](specs/sync.md).

## The layers, by job

| Layer | Its job | Imports (tested) |
|---|---|---|
| `ui/` | Screens, of three kinds (ADR 0125). `shared/`: React context and hooks, the kit, words (`terms.ts`), themes, key faces, the canvas, messages, module stores that end with the workbench (`workbench-store.ts`). Every other folder: one feature (`keymap/`, `lighting/`, Guard's questions in `guard/`). The files in `ui/` itself: the shell | anything below; never a transport, a simulated board or the wire package. `shared/` imports no feature and no shell, a feature never the shell, `lighting/` never `keymap/` |
| `workbench/` | The open workbench without a screen (`host.ts`: the screens, the tests and WebMCP open the same one): opening a keyboard (`open.ts`), state (`initial-state.ts`), `reducer.ts`, `io.ts` and its parts (`io-keys`, `io-layers`, `io-lighting`, `io-settings`, `io-import`, `io-drafts`, `io-device`), committing (`apply.ts`), the draft (`draft/`), the usage report (`usage.ts`), key details (`key-report.ts`) | every core layer; never `ui/` |
| `operations/` | Named changes, the catalog (`catalog.ts`), the description Flows read (`describe.ts`), the `.flows` runner (`flows/`) | `model/`, `domain/`, `layers/`, the pure parts of `sync/`; never a session, `config/`, `workbench/` or `ui/` |
| `sync/` | The write path: `image`, `items`, `patch`, `plan`, `read`, `write`, `conflicts` | `model/`, the session interface |
| `domain/` | The reference graph (`sources.ts`, the edge table; `graph.ts`; `queries.ts`) and Guard's rules (`guard.ts`) | `model/`; the wire types (`model/wire.ts`) only in `sources.ts` |
| `layers/` | Layer move and delete rewrites | below `operations/` |
| `config/` | Layout files in and out: TOML, MoErgo JSON, the import (`transfer.ts`, `import-layout.ts`), a snapshot moved between boards (`snapshot-transfer.ts`), the saved-file check | below `operations/` |
| `model/` | Plain data and pure rules: key slots, selection, combos, macros, morse, lighting, board profiles (`boards/`), what a screen shows (`view-types.ts`) and the domain types the session speaks (layer metadata, lighting topology, runtime rules) | the bottom: imports only itself and the wire seam (ADR 0088) |
| `capabilities/` | Capability ids and their resolution from the connect-time facts | nothing outside itself |
| `session/` | The interface (`types.ts`), what an open produces (`bundle.ts`), the protocol core (`link-session.ts`, with its watchdog, keymap and lighting parts in `link-*.ts`), transports, simulated boards (`mock/`), files (`offline/`) | below `operations/` |
| `vendor/` | The generated WASM clients (`rynk-wasm`, `moergo-config-wasm`, `effects-wasm`), never committed | — |

Below `sync/` the layers are a set, not a stack, but `model/` is the bottom of it: it imports nothing else but the wire seam, and the session takes its domain types from it (ADR 0088). The offline boards in `session/` parse files with `config/`. Where a new piece of code goes is one question: what does it need? Only data: `model/`. The workbench, the graph or the write path: `workbench/`. React, words or the person's attention: `ui/` (ADR 0017).

## The tests that keep the architecture

| Test | Keeps |
|---|---|
| `src/architecture/boundaries.test.ts` | The import rules above, among them that only the session's protocol files import the wire package (ADR 0071, 0129); `boundaries.baseline.json` (empty) |
| `src/architecture/dispatching.test.ts` | Screens dispatch no edits; `dispatching.baseline.json` |
| `src/architecture/probing.test.ts` | Screens read no raw firmware field; `probing.baseline.json` |
| `src/architecture/live-writes.test.ts` | Nothing outside `session/` and `sync/` writes the keyboard but through the write path (device settings excepted, ADR 0056); no baseline |
| `src/architecture/board-facts.test.ts` | Only board profiles name a board (ADR 0037) |
| `src/architecture/wording.test.ts` | No screen writes a word `ui/shared/terms.ts` holds (ADR 0040) |
| `src/architecture/modifier-text.test.ts` | No modifier symbol written in code |
| `src/architecture/test-states.test.ts` | Every test builds its `WorkbenchState` with `testState` (`src/test/state.ts`) |
| `src/architecture/file-size.test.ts` | Files at most 500 lines; the listed older ones only shrink |
| `src/architecture/adr-index.test.ts` | The ADR table matches the records; no number used twice |
| `src/architecture/docs.test.ts` | Every file, link, ADR and todo item a doc names exists; every ADR's Status is an allowed form |
| `src/ui/every-screen.test.tsx` | Every area and section opens on every simulated board |
| `src/workbench/usage.golden.test.ts`, `src/layers/remap.golden.test.ts` | The graph's answers and the layer rewrites, against golden cases |
| `tests/e2e/smoke.spec.ts` | In Chromium: each simulated board opens, a key changes, Send writes it, no page error |

A baseline may only shrink: a fixed entry must be removed from it, and a new violation fails.

## Known limits

Each is a todo item.

- The simulated board is the only keyboard the tests know (todo 22, 78); a real keyboard is checked against the session contract by hand (`src/session/contract.ts`).
- A caller without the screens reads through the queries (`workbench/queries.ts`) and calls through `catalog()` (`workbench/calls.ts`), file imports included, and `workbench/offer.ts` lists both as tools for an assistant, which `ui/webmcp.ts` registers while the Assistant setting is on (ADR 0090).
