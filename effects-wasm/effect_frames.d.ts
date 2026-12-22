/* tslint:disable */
/* eslint-disable */

/**
 * One board's effects: what is selected and how far each animation is.
 */
export class Effects {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * The frame at `now_ms`, as r, g, b per LED. `value` is the brightness
     * (0 is off). Frames animate from the ones before, so ask with a clock
     * that moves forward.
     */
    frame(now_ms: number, palette: number, value: number, speed: number): Uint8Array;
    /**
     * A key was pressed; the next frame takes it up.
     */
    hit(led: number): void;
    /**
     * `positions` is x, y per LED in slot order, in any one unit. `overlay`
     * below 0 is none; an effect the firmware does not have starts Flow (or
     * no second effect).
     */
    constructor(positions: Int32Array, effect: number, overlay: number);
    /**
     * Change what runs. A slot whose effect stays keeps its animation.
     */
    select(effect: number, overlay: number): void;
    /**
     * Set one of an effect's own settings; false when the firmware would refuse it.
     */
    set_param(effect: number, index: number, value: number): boolean;
    /**
     * The program the Custom effect runs; empty unloads it. False when the
     * firmware would not take these bytes, keeping the program it had.
     */
    set_program(bytes: Uint8Array): boolean;
}

export function effect_names(): string[];

export function palette_names(): string[];

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_effects_free: (a: number, b: number) => void;
    readonly effect_names: () => [number, number];
    readonly effects_frame: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly effects_hit: (a: number, b: number) => void;
    readonly effects_new: (a: number, b: number, c: number, d: number) => number;
    readonly effects_select: (a: number, b: number, c: number) => void;
    readonly effects_set_param: (a: number, b: number, c: number, d: number) => number;
    readonly effects_set_program: (a: number, b: number, c: number) => number;
    readonly palette_names: () => [number, number];
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __externref_drop_slice: (a: number, b: number) => void;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
