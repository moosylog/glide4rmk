# 0102. The Keys view shows no lights

**Status:** Accepted; amended by 0113

**History:** Amends ADR 0016 and 0100. Amended by ADR 0113: one list of tabs; no Keys | Lights switch.

## Context

With the Keys | Lights switch (ADR 0099), the Keys view still coloured its keys, carried a sun button, a Key lighting tab and light colours in the key menu. Two places showed and set lights, and neither told the whole truth.

## Decision

Lights are seen and set under Lights only.

- The Keys view draws no key colours or effects, and marks no light change.
- The sun button and the key editor's Key lighting tab are gone; the board's Lights switch is the way.
- The key menu offers a light's colour and "Paste its light only" under Lights only.

## Alternatives

- Keeping the sun button, off by default: still a second, partial view of the lights.

## Consequences

- A key's light is one click further from the key editor. Paste of keys still carries their lights.

## Kept true by

`src/ui/lighting/LightsEditor.click.test.tsx`, `src/ui/keymap/KeymapCenter.lights.test.tsx`.
