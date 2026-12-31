# Performance budgets

Measure on an iPhone XR/11 or Galaxy A14/Redmi 12 class device in the internal TapCraft app.

| Metric | Target | Hard limit |
|---|---:|---:|
| Tap to first frame | 1.5 s | 3 s |
| Tap to playable offline | 3 s | 8 s |
| Gameplay frame p95 | 17 ms | 33 ms |
| Peak memory (low-tier) | 300 MB | 450 MB |
| Memory growth after warm-up | — | 10% |
| Uncaught errors before ready | 0 | 0 |

## Size limits

Enforced by `tapcraft check`; MB = 1,048,576 bytes.

| Item | Warns above | Errors above |
|---|---:|---:|
| Pack zip (kit 2.2.0+; `budgets.packMB` can only tighten) | 15 MB | 20 MB |
| Pack zip (kit 2.1.x) | 8 MB | 15 MB |
| One file in the pack (engine excluded) | 2 MB | 30 MB |
| One remote bundle (aim for 1–5 MB) | 5 MB | 20 MB |
| One remote file | — | 2 MB |
| All remote content | — | 250 MB |

## Startup

- Boot under about 300 KB: camera, canvas, background, logo, progress.
- No heavy work at module scope; no remote request on the path to `tc.ready()`.
- Defer physics, Spine, particles, pools, audio and large JSON until needed.

## Pack and GPU memory

- Content not needed in the first 30 seconds goes in remote bundles.
- Use real atlases (2048 or less, `hub-art`/`hub-ui`); native dynamic atlas is off.
- Texture memory is dimensions × format, not file size: 2048² RGBA is 16 MB.
- Compressed mono SFX and compressed/remote music; no large WAV.
- Subset fonts; avoid a whole CJK font.

## Frame time

- Under 50 draw calls for typical 2D gameplay; pool spawned nodes.
- No per-frame allocation of arrays, closures, strings or vectors.
- No per-frame Label changes; use CHAR cache or BMFont for counters.
- Prefetch in safe time, decode/instantiate at transitions, spread heavy setup across frames.
- 60 fps for gameplay, optionally 30 for static screens.

## Memory

- Destroy nodes and references, then release idle bundles (music, level, world, shop).
- Free pools in `tc.lifecycle.onMemoryWarning`.
- No global maps that retain assets or prefabs.
- Measure across repeated level transitions, not only after launch.
