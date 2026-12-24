import { describe, expect, it } from "vitest";
import { handshakeError, UnreadableKeyError, VersionMismatchError } from "../../session/errors";
import { connectErrorWords } from "./connect-error";
import { termFor, type TermLookup } from "./terms";

/** The client's own error, as RMK words it. */
const mismatch = (firmware: string) =>
  handshakeError(
    Object.assign(
      new Error(`protocol version mismatch: firmware speaks v${firmware}, this tool speaks v0.3. Update the firmware or the tool so both speak the same version.`),
      { name: "VersionMismatch" },
    ),
  );
const technical: TermLookup = (id, values) => termFor(id, "technical", values);
const friendly: TermLookup = (id, values) => termFor(id, "friendly", values);

describe("why a keyboard did not open", () => {
  it("says to update the keyboard when its firmware is the older, in both voices", () => {
    expect(connectErrorWords(mismatch("0.2"), technical)).toBe(
      "This keyboard's firmware speaks Rynk 0.2, older than the 0.3 GLIDE4RMK speaks. Update the keyboard's firmware to one with Rynk 0.3, then connect again.",
    );
    expect(connectErrorWords(mismatch("0.2"), friendly)).toBe(
      "This keyboard's firmware is older than GLIDE4RMK works with. Update the keyboard's firmware, then connect again.",
    );
  });

  it("says to update GLIDE4RMK when the keyboard is the newer", () => {
    for (const newer of ["0.4", "1.0", "0.10"]) {
      expect(connectErrorWords(mismatch(newer), technical)).toContain(`Rynk ${newer}, newer than the 0.3 GLIDE4RMK speaks. Update GLIDE4RMK`);
      expect(connectErrorWords(mismatch(newer), friendly)).toMatch(/newer than this GLIDE4RMK\. Update GLIDE4RMK/);
    }
  });

  it("says a key could not be read, that nothing changed and what to do, in both voices", () => {
    for (const voice of [technical, friendly]) {
      expect(connectErrorWords(new UnreadableKeyError(), voice)).toMatch(/GLIDE4RMK (does not know|cannot read), most likely a sticky key.*Nothing on (the|your) keyboard was changed\. Take the sticky keys/);
    }
  });

  it("leaves any other failure in its own words", () => {
    expect(connectErrorWords(new Error("port closed"), friendly)).toBe("port closed");
    const odd = Object.assign(new Error("versions differ"), { name: "VersionMismatch" });
    expect(handshakeError(odd)).toBe(odd);
    expect(handshakeError(odd)).not.toBeInstanceOf(VersionMismatchError);
  });
});
