// The effect program: loaded, and run as the firmware's Custom effect, the
// extension effect that runs it (RGB Studio compiles one, ADR 0050). Pure.

import { validateStudioProgram } from "../model/lighting/program-format";
import { about, integer, list, object } from "../model/schema";
import { failed, type Operation } from "./types";

export const runEffectProgram: Operation<{ program: readonly number[]; effect: number }> = {
  name: "run_effect_program",
  description: "Loads an effect program in place of the keyboard's one, and makes the effect that runs it the keyboard's effect. Custom RGB from RGB Studio is experimental.",
  input: object({
    program: about(list(integer(0, 255)), "The program's bytes."),
    effect: about(integer(0), "The effect that runs it (Custom), by its index."),
  }),
  run(image, { program, effect }) {
    if (image.program === undefined || !image.extension) return failed("This keyboard does not run effect programs.");
    const checked = validateStudioProgram(Uint8Array.from(program));
    if ("error" in checked) return failed(checked.error);
    return { ok: true, image: { ...image, program: [...program], extension: { ...image.extension, effect } } };
  },
};
