// Golden frames from the firmware's own PaletteFxSource and TopologyLayout, run
// natively; scripts/effect-golden.sh appends this to a copy of rmk-palettefx as
// a test module. It reads the cases from the fixture and writes their frames back.
extern crate std;
use std::{boxed::Box, format, string::String, vec::Vec};
use super::*;
use rmk::lighting::topology::{LedId, LedMetadata, MatrixSize, ZoneSpan};
use rmk::physical_layout::{Coordinate, PhysicalLayout, Point3};
use serde_json::{Value, json};

const N: usize = 80;
type Source = PaletteFxSource<TopologyLayout<N>, N, 16>;

fn layout(raw: &[i16]) -> TopologyLayout<N> {
    let leds: Vec<LedMetadata> = (0..N).map(|i| LedMetadata {
        id: LedId(i as u16), key: None,
        position: Some(Point3::new(Coordinate::from_raw(raw[2 * i]), Coordinate::from_raw(raw[2 * i + 1]), Coordinate::ZERO)),
        zones: ZoneSpan::EMPTY,
    }).collect();
    let topology = LightingTopology { matrix: MatrixSize::new(1, 1), keys: &[], physical_layout: PhysicalLayout::EMPTY, leds: &leds, zones: &[], zone_memberships: &[] };
    TopologyLayout::new(&topology)
}

fn u(v: &Value) -> u64 { v.as_u64().unwrap() }

#[test]
fn golden() {
    let input: Value = serde_json::from_str(&std::fs::read_to_string(std::env::var("GOLDEN_IN").unwrap()).unwrap()).unwrap();
    let raw: Vec<i16> = input["positions"].as_array().unwrap().iter().map(|v| v.as_i64().unwrap() as i16).collect();
    let code = {
        use crate::program::op::{CONST, DUP, INPUT, MUL, RET_RGBA};
        crate::program::tests::load(&[255.0, 0.0, 1.0], 0, &[INPUT, 0, CONST, 0, MUL, CONST, 1, DUP, CONST, 2, RET_RGBA]).unwrap().bytes().to_vec()
    };
    let mut cases = Vec::new();
    for case in input["cases"].as_array().unwrap() {
        let mut case = case.clone();
        let hits: &'static HitQueue<16> = Box::leak(Box::new(HitQueue::new()));
        let slot: &'static ProgramSlot = Box::leak(Box::new(ProgramSlot::new()));
        if !case["program"].is_null() {
            slot.install(&code).unwrap();
            case["program"] = json!(code);
        }
        let mut source: Source = PaletteFxSource::new(layout(&raw), hits, PaletteFxConfig {
            initial_effect: u(&case["effect"]) as u8,
            initial_overlay: case["overlay"].as_u64().map(|v| v as u8).filter(|_| case["overlay"].as_i64().unwrap() >= 0),
            initial_palette: u(&case["palette"]) as usize,
            initial_val: u(&case["value"]) as u8,
            initial_speed: u(&case["speed"]) as u8,
            ..PaletteFxConfig::default()
        }).with_program_slot(slot);
        for p in case["params"].as_array().unwrap() {
            assert!(<Source as LightingSource<Rgb8, ()>>::apply_extension_param(&mut source, u(&p[0]) as u8, u(&p[1]) as u8, u(&p[2]) as u8));
        }
        let mut frames = Vec::new();
        for t in (0..=1600u64).step_by(40) {
            for h in case["hits"].as_array().unwrap() {
                if u(&h[0]) == t { hits.record(u(&h[1]) as u8); }
            }
            if case["switch"][0].as_u64() == Some(t) {
                let s = &case["switch"];
                let mut state = <Source as LightingSource<Rgb8, ()>>::extension_state(&source).unwrap();
                state.effect = u(&s[1]) as u8;
                assert!(<Source as LightingSource<Rgb8, ()>>::apply_extension_state(&mut source, state));
                let overlay = u8::try_from(s[2].as_i64().unwrap()).ok();
                assert!(<Source as LightingSource<Rgb8, ()>>::apply_extension_layer_state(&mut source, ExtensionLayerState { overlay }));
            }
            source.tick_frame(t);
            if t % 400 == 0 && t > 0 {
                frames.push(source.frame.iter().map(|c| format!("{:02x}{:02x}{:02x}", c.r, c.g, c.b)).collect::<String>());
            }
        }
        case["frames"] = json!(frames);
        cases.push(case);
    }
    let out = json!({ "from": input["from"], "positions": raw, "cases": cases });
    std::fs::write(std::env::var("GOLDEN_OUT").unwrap(), serde_json::to_string(&out).unwrap() + "\n").unwrap();
}
