# 0130. A part the firmware does not tell is absent

**Status:** Accepted

**History:** Accepted. Builds on ADR 0002 (capabilities), 0018 (an absent part is not compared), 0036 (Guard reads files back) and 0127.

## Context

Standard RMK and the fork the MoErgo boards run both call themselves Rynk 0.3, so the version cannot tell them apart; only refused commands do. Standard RMK counts its combos but has no command this app reads them with: its own `GetCombo` keeps a combo's layer in another shape than the fork's of the same name. That refusal counted as a broken read, so nothing could be saved or sent. An empty combo table, on the other hand, would read as "no combos", and a Send or a file could then act on something nobody read.

## Decision

- **A refusal is a fact, a failure is a fault.** A part marked optional in `sync/read.ts` that the firmware says it does not know is empty in every read, Send's too. Any other failure still blocks Save and Send.
- **The open says which parts those are** (`ConnectedBundle.lacks`). Capabilities are resolved from it: no `combos` where they were not told, and no `keys.extended` (the fork's own keys and tap-hold timings, `model/standard-rmk.ts`) on firmware without the fork's layer names.
- **What was not read is not written:** the planner skips a slot table it has no reading of, `keptWant` drops it from what you want (a draft kept from other firmware, an import), and a layout file says nothing about it rather than "none".
- **The simulated standard board refuses as the firmware does** (`session/mock/standard-rmk.ts`, taken from RMK's command table), and the real client is run against RMK's own frames (`session/standard-link.test.ts`).

## Alternatives

- Read combos with standard RMK's `GetCombo`: the browser's client decodes the fork's shape, so it needs a second client and a translation; later, if the fork's additions do not reach standard RMK.
- Report no combo slots in `caps`: kept limits (ADR 0123) would then tell every later file of that board that it holds none.

## Consequences

- A fork build so old that it keeps no layer names is taken for standard RMK and is not offered the fork's keys.
- A new part some firmware lacks is marked optional, and nothing else.

## Kept true by

`src/workbench/standard-rmk.test.ts`, `src/ui/standard-rmk.click.test.tsx`, `src/session/standard-link.test.ts`, `src/session/contract.test.ts`
