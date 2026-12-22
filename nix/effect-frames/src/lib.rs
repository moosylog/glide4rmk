//! The frames the keyboard would show for its effects, computed by the
//! firmware's own effect crate. No effect is written here: this holds the
//! state `rmk_palettefx::rmk_lighting::PaletteFxSource` holds (that adapter
//! needs RMK; this does without it) and calls the same stack the same way.
//! `src/config/effect-frames.golden.test.ts` compares the two.

use rmk_palettefx::color::{Hsv, Rgb};
use rmk_palettefx::effects::{CometParams, CrosshairParams, Effect, EffectStack, FrameParams, KeyfallParams, RainParams};
use rmk_palettefx::layout::LedLayout;
use rmk_palettefx::palette::{BUILTIN_PALETTE_NAMES, BUILTIN_PALETTES};
use rmk_palettefx::program::Program;
use wasm_bindgen::prelude::*;

/// Key presses the reactive effects remember: the MoErgo firmware's
/// `REACTIVE_HITS`.
const HITS: usize = 16;
const EFFECTS: usize = Effect::<HITS>::NAMES.len();

/// LED places on the effects' 0..=255 grid, as the firmware's `TopologyLayout`
/// makes them: one scale for both axes, from the board's own units.
struct Positions(Vec<(u8, u8)>);

impl Positions {
    fn new(raw: &[i32]) -> Self {
        let points = raw.chunks_exact(2).map(|p| (p[0] as i64, p[1] as i64));
        let min_x = points.clone().map(|p| p.0).min().unwrap_or(0);
        let min_y = points.clone().map(|p| p.1).min().unwrap_or(0);
        let max_x = points.clone().map(|p| p.0).max().unwrap_or(0);
        let max_y = points.clone().map(|p| p.1).max().unwrap_or(0);
        let span = (max_x - min_x).max(max_y - min_y).max(1);
        Self(points.map(|(x, y)| (((x - min_x) * 255 / span) as u8, ((y - min_y) * 255 / span) as u8)).collect())
    }
}

impl LedLayout for Positions {
    fn count(&self) -> usize {
        self.0.len()
    }

    fn position(&self, index: usize) -> (u8, u8) {
        self.0[index]
    }
}

/// Each effect's own settings, kept across switching as the firmware keeps them.
struct Tuning {
    rain: [RainParams; EFFECTS],
    crosshair: [CrosshairParams; EFFECTS],
    keyfall: [KeyfallParams; EFFECTS],
    comet: [CometParams; EFFECTS],
}

impl Tuning {
    fn sync(&self, effect: &mut Effect<HITS>) {
        let index = effect.index() as usize;
        effect.set_rain_params(self.rain[index]);
        effect.set_crosshair_params(self.crosshair[index]);
        effect.set_keyfall_params(self.keyfall[index]);
        effect.set_comet_params(self.comet[index]);
    }
}

fn overlay_seed(seed: u64) -> u64 {
    seed ^ 0xD1B5_4A32_D192_ED03
}

#[wasm_bindgen]
pub fn effect_names() -> Vec<String> {
    Effect::<HITS>::NAMES.iter().map(|name| name.to_string()).collect()
}

#[wasm_bindgen]
pub fn palette_names() -> Vec<String> {
    BUILTIN_PALETTE_NAMES.iter().map(|name| name.to_string()).collect()
}

/// One board's effects: what is selected and how far each animation is.
#[wasm_bindgen]
pub struct Effects {
    layout: Positions,
    stack: EffectStack<HITS>,
    tuning: Tuning,
    program: Option<Program>,
    hits: Vec<usize>,
    scratch: Vec<Hsv>,
    frame: Vec<Rgb>,
    last_now_ms: u64,
}

#[wasm_bindgen]
impl Effects {
    /// `positions` is x, y per LED in slot order, in any one unit. `overlay`
    /// below 0 is none; an effect the firmware does not have starts Flow (or
    /// no second effect).
    #[wasm_bindgen(constructor)]
    pub fn new(positions: &[i32], effect: u8, overlay: i32) -> Effects {
        let layout = Positions::new(positions);
        let primary = Effect::from_index(effect, 0).unwrap_or_else(|| Effect::from_index(Effect::<HITS>::FLOW_INDEX, 0).unwrap());
        let overlay = u8::try_from(overlay).ok().and_then(|index| Effect::from_index(index, overlay_seed(0)));
        let count = layout.count();
        Effects {
            layout,
            stack: EffectStack::new(primary, overlay),
            tuning: Tuning {
                rain: [RainParams::DEFAULT; EFFECTS],
                crosshair: [CrosshairParams::DEFAULT; EFFECTS],
                keyfall: [KeyfallParams::DEFAULT; EFFECTS],
                comet: [CometParams::DEFAULT; EFFECTS],
            },
            program: None,
            hits: Vec::new(),
            scratch: vec![Hsv::default(); count],
            frame: vec![Rgb::default(); count],
            last_now_ms: 0,
        }
    }

    /// Change what runs. A slot whose effect stays keeps its animation.
    pub fn select(&mut self, effect: u8, overlay: i32) {
        let seed = 0xDEAD_C0DE_CAFE_F00D ^ self.last_now_ms;
        if effect != self.stack.primary().index()
            && let Some(mut next) = Effect::from_index(effect, seed)
        {
            self.tuning.sync(&mut next);
            self.stack.set_primary(next);
        }
        let wanted = u8::try_from(overlay).ok();
        if wanted != self.stack.overlay().map(Effect::index) {
            let next = wanted.and_then(|index| Effect::from_index(index, overlay_seed(seed)));
            self.stack.set_overlay(next.map(|mut next| {
                self.tuning.sync(&mut next);
                next
            }));
        }
    }

    /// Set one of an effect's own settings; false when the firmware would refuse it.
    pub fn set_param(&mut self, effect: u8, index: u8, value: u8) -> bool {
        let at = effect as usize;
        let accepted = if Effect::<HITS>::uses_rain_params(effect) {
            self.tuning.rain[at].set(index, value)
        } else if Effect::<HITS>::uses_crosshair_params(effect) {
            self.tuning.crosshair[at].set(index, value)
        } else if Effect::<HITS>::uses_keyfall_params(effect) {
            self.tuning.keyfall[at].set(index, value)
        } else if Effect::<HITS>::uses_comet_params(effect) {
            self.tuning.comet[at].set(index, value)
        } else {
            false
        };
        if accepted {
            if effect == self.stack.primary().index() {
                self.tuning.sync(self.stack.primary_mut());
            }
            if let Some(overlay) = self.stack.overlay_mut()
                && overlay.index() == effect
            {
                self.tuning.sync(overlay);
            }
        }
        accepted
    }

    /// The program the Custom effect runs; empty unloads it. False when the
    /// firmware would not take these bytes, keeping the program it had.
    pub fn set_program(&mut self, bytes: &[u8]) -> bool {
        if bytes.is_empty() {
            self.program = None;
            return true;
        }
        match Program::load(bytes) {
            Ok(program) => {
                self.program = Some(program);
                true
            }
            Err(_) => false,
        }
    }

    /// A key was pressed; the next frame takes it up.
    pub fn hit(&mut self, led: usize) {
        if led < self.layout.count() && self.hits.len() < HITS {
            self.hits.push(led);
        }
    }

    /// The frame at `now_ms`, as r, g, b per LED. `value` is the brightness
    /// (0 is off). Frames animate from the ones before, so ask with a clock
    /// that moves forward.
    pub fn frame(&mut self, now_ms: f64, palette: usize, value: u8, speed: u8) -> Vec<u8> {
        let now = now_ms.max(0.0) as u64;
        self.last_now_ms = now;
        for led in self.hits.drain(..) {
            self.stack.record_hit(&self.layout, led, now as u32);
        }
        let params = FrameParams {
            palette: BUILTIN_PALETTES[palette.min(BUILTIN_PALETTES.len() - 1)],
            speed,
            sat: 255,
            val: value,
            timer_ms: now as u32,
            program: self.program.as_ref(),
        };
        self.stack.tick(&self.layout, params, &mut self.scratch, &mut self.frame);
        self.frame.iter().flat_map(|c| [c.r, c.g, c.b]).collect()
    }
}
