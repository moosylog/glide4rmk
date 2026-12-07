# WASM clients built by CI

Built with Nix from moosylog/glide4rmk@d9e672661d3c3a350b071602707743e280fe9548 by the deploy on master.
WASM_KEY is `node scripts/wasm-key.mjs` of that commit: the hash of flake.nix,
flake.lock and nix/. `scripts/setup-session.sh` copies these into src/vendor/
and warns when WASM_KEY differs from the checkout's own. Force-pushed, one commit.
