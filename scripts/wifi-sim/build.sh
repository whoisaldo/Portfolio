#!/usr/bin/env bash
# scripts/wifi-sim/build.sh: builds the two engines of "Break the Wi-Fi", the
# figure on the Eternal Monitor page, from Eternal Monitor's public
# repository. Each is this crate linked with the app's own `proto` crate from
# one commit, compiled to WebAssembly; see README.md for the commits. It also
# copies the repository's MIT licence, which has to go with the binaries, to
# public/licenses/eternal-monitor.txt, where the site serves it.
#
#   scripts/wifi-sim/build.sh
#
# Needs git, a Rust toolchain and its wasm32-unknown-unknown target
# (`rustup target add wasm32-unknown-unknown`). EM_REPO names another copy of
# the repository to fetch from; WORK keeps the build somewhere other than a
# temporary directory.
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
out="$here/../../src/assets/wifi-sim"
licence="$here/../../public/licenses/eternal-monitor.txt"
repo="${EM_REPO:-https://github.com/sidebandstudio/EternalMonitor.git}"
# v0.3.4, the last release before the keyframe change; its proto/ is the same
# as that of 6daa9d5, the commit before the change (190fbba).
before=2f9058fb84a910b304e69d0013796f13ebe47294
# v0.3.6.
after=7971d0c9a8c77743e838a06fb53755ea653d6f73

if [ -n "${WORK:-}" ]; then
  work="$WORK"
  mkdir -p "$work"
else
  work="$(mktemp -d)"
  trap 'rm -rf "$work"' EXIT
fi

rm -rf "$work/src.git"
git init -q --bare "$work/src.git"
git -C "$work/src.git" fetch -q --depth 1 "$repo" "$before" "$after"

# The licence is the same at both commits; the copy is the one at v0.3.6.
git -C "$work/src.git" diff --quiet "$before" "$after" -- LICENSE
mkdir -p "$(dirname "$licence")"
git -C "$work/src.git" show "$after:LICENSE" > "$licence"
echo "licence: $(head -n 3 "$licence" | tail -n 1)"

mkdir -p "$out"
for side in before after; do
  commit="${!side}"
  dir="$work/$side"
  rm -rf "$dir"
  mkdir -p "$dir"
  cp -R "$here/Cargo.toml" "$here/Cargo.lock" "$here/src" "$dir/"
  git -C "$work/src.git" archive "$commit" proto | tar -x -C "$dir"
  # Source paths end up in the file (where a panic would be reported); name
  # them the same wherever it is built, so every build is the same bytes.
  CARGO_ENCODED_RUSTFLAGS="--remap-path-prefix=$dir=/src"$'\x1f'"--remap-path-prefix=${CARGO_HOME:-$HOME/.cargo}=/cargo" \
    cargo build --quiet --release --target wasm32-unknown-unknown --manifest-path "$dir/Cargo.toml"
  cp "$dir/target/wasm32-unknown-unknown/release/wifi_sim.wasm" "$out/$side.wasm"
  echo "$side: $commit, $(wc -c < "$out/$side.wasm" | tr -d ' ') bytes"
done
