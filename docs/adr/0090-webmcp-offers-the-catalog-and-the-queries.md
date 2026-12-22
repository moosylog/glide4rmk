# 0090. WebMCP offers the catalog and the queries

**Status:** Accepted

**History:** Accepted. Todo 48; builds on ADR 0017 (the host), 0025 (Flows) and 0078 (JSON Schema inputs).

## Context

Everything a click does is a call in `catalog()` (`workbench/calls.ts`) and everything a screen reads is a query (`workbench/queries.ts`), both described in JSON Schema (ADR 0078) and both running without a screen on the host (ADR 0017). Nothing offered them to an assistant in the page.

## Decision

- **One list over the host.** `offeredTools(context)` (`src/workbench/offer.ts`) turns `catalog()` and `queries()` into tools: a name, a description, the input schema and a `run` that takes JSON. A call runs through `callByName`, so it goes through the io as a click does: Guard judges it, and Draft or Live decides where it goes. A query runs through `runQuery` and writes nothing. The layer adds no call and no check of its own, and the answer is the one the io gives (`ok`, or the `reason` and `findings`).
- **Nothing more than the catalog.** Send, Draft or Live and Discard are offered because the catalog has them; the layer adds none. `run_flow` is offered only where a Flow can run (the caller gives a Flow environment); the page has no `jq` runner to give it, so the page does not offer it. A Flow changes only what you want (ADR 0025).
- **A setting, off by default.** The Assistant setting (`PREFERENCES.assistant`, key `rynk:assistant`, kept with `ui/settings.ts`, a choice in Settings) turns it on. An assistant that can change a keyboard is something the person lets in, so until then it finds no tools, and the setting's text says so. The browser is the other switch: without WebMCP in it, nothing is registered. Turning the setting on registers the tools at once, without a reload.
- **Registered once, at app start.** `ui/webmcp.ts` starts with the top-level page and, while the setting is on, has the tools registered with no keyboard needed, so an assistant lists them at once; a tool runs on the workbench open at that moment and says so when there is none. It is the one file that knows the browser's API: `document.modelContext`, else the older `navigator.modelContext`; a tool leaves when its signal aborts.

## Alternatives

- A separate tool list for assistants: a second description of every call that would drift from the catalog.
- Leaving out Send and Draft or Live: the person turns the setting on to let an assistant in their browser use the page, and Guard and the draft still judge every change; a smaller list is a change to the catalog, not to this layer.
- A transport of our own (a server speaking MCP): a process to run and secure; WebMCP is the page's own tools.

## Consequences

- An assistant sees what changed through the `draft` and `usage` queries and cannot change what Guard refuses.
- A call or query added to the catalog or the list is offered without a change here.

## Kept true by

`src/workbench/offer.test.ts`, `src/ui/webmcp.test.ts`
