# WASM clients built by CI

Built with Nix from moosylog/glide4rmk@c66b19c0f56431a66fe205294288d3113e51ca2f by the WASM workflow on master.
WASM_KEY is `node scripts/wasm-key.mjs` of that commit: the hash of flake.nix,
flake.lock and nix/. `scripts/setup-session.sh` copies these into src/vendor/
and warns when WASM_KEY differs from the checkout's own. Force-pushed, one commit.
