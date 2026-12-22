#!/usr/bin/env bash
# Writes the frames of src/test/fixtures/effect-frames.json anew from the
# firmware's effect code, after the flake's rmk-palettefx or rmk moved (ADR
# 0089). Needs cargo, the network and checkouts of both at the pinned revisions.
#   scripts/effect-golden.sh <rmk-palettefx checkout> <rmk checkout>
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
palettefx=${1:?usage: effect-golden.sh <rmk-palettefx checkout> <rmk checkout>}
rmk=$(cd "${2:?usage: effect-golden.sh <rmk-palettefx checkout> <rmk checkout>}" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

git -C "$palettefx" archive HEAD | tar -x -C "$work"
sed -i "s#^rmk = { git = \"[^\"]*\", branch = \"assembled\"#rmk = { path = \"$rmk/rmk\"#" "$work/Cargo.toml"
printf '\n[dev-dependencies.serde_json]\nversion = "1"\n' >> "$work/Cargo.toml"
cp "$root/scripts/effect-golden.rs" "$work/src/golden.rs"
printf '\n#[cfg(test)]\n#[path = "golden.rs"]\nmod golden;\n' >> "$work/src/rmk_lighting.rs"

from="rmk-palettefx $(git -C "$palettefx" rev-parse --short HEAD), rmk $(git -C "$rmk" rev-parse --short HEAD)"
fixture="$root/src/test/fixtures/effect-frames.json"
node -e 'const fs=require("fs");const [file,from,to]=process.argv.slice(1);fs.writeFileSync(to,JSON.stringify({...JSON.parse(fs.readFileSync(file)),from}))' "$fixture" "$from" "$work/in.json"
(cd "$work" && GOLDEN_IN="$work/in.json" GOLDEN_OUT="$fixture" cargo test --release --features rmk-lighting,program golden)
