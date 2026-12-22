#!/usr/bin/env bash
# Makes a checkout ready to typecheck, lint, test and build, without Nix:
#   - the WASM clients CI built into src/vendor/: from the release wasm-<WASM_KEY>
#     that matches this flake, else from the ci/vendor-wasm-out branch (ADR 0082);
#     skipped when src/vendor/WASM_KEY already matches this flake;
#   - `npm ci` when node_modules is missing or older than package-lock.json.
# Safe to run again: it fetches nothing it already has. Warns when the clients
# were built from another flake than this checkout's (master's WASM workflow publishes
# its flake's; a branch that changes flake.nix, flake.lock or nix/ needs Nix:
# `npm run wasm`).
#   scripts/setup-session.sh      WASM_REPO=owner/repo, WASM_BRANCH=… to read others
set -euo pipefail
cd "$(dirname "$0")/.."

ms() { node -e 'process.stdout.write(String(Date.now()))'; }
started=$(ms)
repo="${WASM_REPO:-moosylog/glide4rmk}"
branch="${WASM_BRANCH:-ci/vendor-wasm-out}"
clients="rynk-wasm moergo-config-wasm effects-wasm"

key=$(node scripts/wasm-key.mjs)
stamp=$(cat src/vendor/WASM_KEY 2>/dev/null || true)
present=yes
for c in $clients; do [ -e "src/vendor/$c" ] || present=no; done

# The release whose tag is this flake's key, unpacked into $1; fails when there is none.
from_release() {
  command -v curl >/dev/null || return 1
  curl -fsL --retry 2 "https://github.com/$repo/releases/download/wasm-$key/wasm-clients.tar.gz" | tar -xz -C "$1" 2>/dev/null || return 1
  [ "$(tr -d '[:space:]' < "$1/WASM_KEY" 2>/dev/null)" = "$key" ] || return 1
  for c in $clients; do [ -d "$1/$c" ] || return 1; done
}

# Replaces the clients in src/vendor/ with those in $1, stamped with $2 (none when empty).
install() {
  mkdir -p src/vendor
  for c in $clients; do rm -rf "src/vendor/$c"; cp -r "$1/$c" src/vendor/; done
  if [ -n "$2" ]; then echo "$2" > src/vendor/WASM_KEY; else rm -f src/vendor/WASM_KEY; fi
}

if [ "$present" = yes ] && [ "$stamp" = "$key" ]; then
  echo "WASM clients: match this flake (${key:0:12})"
else
  tmp=$(mktemp -d)
  trap 'rm -rf "$tmp"' EXIT
  if from_release "$tmp"; then
    install "$tmp" "$key"
    echo "WASM clients: from the release wasm-${key:0:12}…, match this flake"
  elif ! { echo "No release for this flake (${key:0:12}); trying $branch."; git fetch -q --depth 1 origin "+refs/heads/$branch:refs/remotes/origin/$branch"; }; then
    if [ "$present" = yes ]; then
      echo "Warning: no release for this flake (${key:0:12}) and could not fetch $branch; keeping the WASM clients in src/vendor/." >&2
    else
      echo "No release for this flake (${key:0:12}), could not fetch $branch, and src/vendor/ has no WASM clients." >&2
      exit 1
    fi
  else
    ref="origin/$branch"
    built=$(git show "$ref:WASM_KEY" 2>/dev/null | tr -d '[:space:]' || true)
    if [ "$present" = yes ] && [ -n "$built" ] && [ "$built" = "$stamp" ]; then
      echo "WASM clients: src/vendor/ already holds those on $branch."
    else
      # shellcheck disable=SC2086
      git archive "$ref" $clients | tar -x -C "$tmp"
      install "$tmp" "$built"
    fi
    if [ -z "$built" ]; then
      echo "Warning: $branch has no WASM_KEY, so whether its clients match this flake is unknown." >&2
    elif [ "$built" = "$key" ]; then
      echo "WASM clients: from $branch, match this flake (${key:0:12})"
    else
      echo "Warning: no release for this flake, and the WASM clients on $branch were built from another flake (${built:0:12}; this checkout is ${key:0:12})." >&2
      echo "  Tests run against them may not match. Master's WASM workflow publishes this flake's once it is merged; with Nix, npm run wasm builds them." >&2
    fi
  fi
fi

if [ ! -f node_modules/.package-lock.json ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  npm ci --no-audit --no-fund
else
  echo "node_modules: up to date"
fi

echo "Ready in $(( ($(ms) - started) )) ms. Tests: npm run t -- <paths> (or npx vitest run)."
