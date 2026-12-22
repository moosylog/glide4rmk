# Lights

## Purpose

Everything about light, in the panel under the board (ADR 0099, 0100): the one Lights switch and brightness at the left, and the tabs All, Key, Status and Advanced. The board's Keys | Lights switch, the key editor's Key lighting tab, RGB Studio's Put and "What do you want to do?" open it.

## Diagram

```
+-------------------+----------+---------------------------------+
| Lights       (on) | All      |  (the chosen tab)               |
| Brightness ---o-- | Key      |                                 |
| Other half …      | Status   |                                 |
| (the clicked key) | Advanced |          [Revert]  [Apply …]    |
+-------------------+----------+---------------------------------+
```

## Parts

| Part | Files |
|---|---|
| Which editor is under the board | `src/ui/lighting/BoardEditor.tsx`, `useLightsBoard.ts` |
| The panel and its tabs; opening it at one of them | `src/ui/lighting/LightsEditor.tsx`, `openLights.ts` |
| Lights and brightness (staged; Apply says where: `src/ui/draft/useApplyLabel.ts`) | `src/ui/lighting/LightsPanel.tsx` |
| **All**: the effect, its colours and speed ([rgb-effects.md](rgb-effects.md)) | `LightsAllTab.tsx`, `EffectsApply.tsx` |
| **Key**: the clicked key's light, Paint and Select | `LightsKeyTab.tsx` |
| **Status**: status lights ([rgb-status-lights.md](rgb-status-lights.md)) | `LightsStatusTab.tsx` |
| **Advanced**: second effect, effect settings, RGB Studio, Try out, each layer's lights ([rgb-layer-lights.md](rgb-layer-lights.md)), built-in lights, background | `LightsAdvancedTab.tsx` |
| Turning the effect and the background off ("Why is this key lit?") | `src/ui/lighting/useLightActions.ts` |

## States

- **Offered** on a keyboard or file with any lighting, with LEDs or without.
- **The clicked key** opens the Key tab from All; a tab picked stays.
- **The other half** says here when it is behind (ADR 0064).

## Tests

`src/ui/lighting/LightsEditor.click.test.tsx`, `LightsEffects.test.tsx`, `LightsStatusTab.test.tsx`, `src/ui/every-light-removed.click.test.tsx` (every source removed from the panel, on the simulated Glove80 and the Go60).
