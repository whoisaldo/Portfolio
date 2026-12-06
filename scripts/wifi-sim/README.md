# wifi-sim

The engine of "Break the Wi-Fi", the figure on the Eternal Monitor page. It is Eternal Monitor's own frame reassembly, the `proto` crate's `reassembly.rs` that mirrors the iPad's `FrameAssembler.swift`, driven by `src/lib.rs` on the host and link model of the project's Wi-Fi test (`proto/tests/wifi_repair_sim.rs`), compiled to WebAssembly twice:

| File | Commit | What it is |
| --- | --- | --- |
| `src/assets/wifi-sim/before.wasm` | `2f9058fb84a910b304e69d0013796f13ebe47294` | v0.3.4. Its `proto/` is the same as that of `6daa9d5`, the commit before the keyframe change (`190fbba`, 0.3.5), so this is the receiver as it was right before it. |
| `src/assets/wifi-sim/after.wasm` | `7971d0c9a8c77743e838a06fb53755ea653d6f73` | v0.3.6. |

Both come from [sidebandstudio/EternalMonitor](https://github.com/sidebandstudio/EternalMonitor), MIT, Copyright (c) 2026 Sideband Studio. The reassembly code is linked unchanged. This crate is MIT too.

The licence asks for its notice to go with every copy, so `build.sh` copies the repository's `LICENSE` from the commits it builds to `public/licenses/eternal-monitor.txt`, and the site serves it beside the binaries at [`/licenses/eternal-monitor.txt`](https://aliyounes.dev/licenses/eternal-monitor.txt). `test/wifi-sim.test.mjs` checks it holds the copyright line and the permission notice.

To build them again:

```sh
rustup target add wasm32-unknown-unknown
scripts/wifi-sim/build.sh
```

The script fetches the two commits, puts each one's `proto/` beside a copy of this crate, and builds it for `wasm32-unknown-unknown`, optimised for size. A build is the same bytes wherever it runs, for a given Rust version (these are from rustc 1.98.0).

What the driver changes from the project's test: the share of packets lost and of repair requests held up can change while it runs; every random choice comes from a seed (seed 0 is the test's own, and with it each engine repeats what the project recorded: 148 of 390 keyframes complete and a longest freeze of 3.4 s before, 394 of 399 and 0.61 s after; `test/wifi-sim.test.mjs` checks this); it runs a step of simulated time at a time, for as long as the page asks; and it reports each frame once its fate is known. A frame is shown if it is a complete keyframe, or complete right after the frame before it was shown.

One thing in the driver is not in the test: the reassembler takes `std::time::Instant`s, and on `wasm32-unknown-unknown` std has no clock to make one from. The driver builds each instant from its simulated offset (on that target std's `Instant` is a `Duration`), and checks the arithmetic before every run.
