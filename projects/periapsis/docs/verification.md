# Release checks

## Reproduce

1. Run npm ci, npm test and npm run build on Node 24.
2. Run tests/check.mjs against the container as described in the README. Preserve results before repeating with URL=https://leonardo-maglanoc.com/periapsis/.
3. Run tests/replay.mjs against the built files. It drives a virtual 250 ms frame clock and a precomputed keyboard trace through the actual release bundle. It neither mutates nor reads private game state. The independent reference pilot computes the expected score using the same simulation module. The test asserts the visible ending and score and records seven frames. This is a deterministic integration check, not a usability study or a real-time benchmark.
4. For ongoing development, compare flight results using the same mission seed. Compare launch, ice, shadow and return screenshots at matching sizes. Test sustained performance separately on hardware.

## Evidence

[Initial release](https://github.com/LeoMaglanoc/LeoMaglanoc.github.io/commit/5983192a5d65cf5700fa6f3701d2ed13ef0e58f8) · [Docker and Chrome run with screenshots](https://github.com/LeoMaglanoc/LeoMaglanoc.github.io/actions/runs/48995067216) · [Publish workflow](https://github.com/LeoMaglanoc/LeoMaglanoc.github.io/actions/runs/48995067221)

Two repeat runs of the headless simulation ended at 480.017 s with 68 cleared drones, 36 collected rings, 100 hull and all five transports. The no-input desktop simulation failed at 93.083 s. The browser smoke checks cover the manual, launch, pause, resume, nose camera, telemetry, restart, portrait rotation and input controls. The 360px case switches orientation and back. The default tests fail on browser errors. They do not automatically score visual fidelity.

Local cloud Chromium used SwiftShader with Playwright, a device pixel ratio of one and emulated touch for phone viewports. Recorded frame intervals include menu, transitions, screenshot capture and loading. Results below belong to the initial release. The final HTML uses ASCII pause bars to avoid missing glyphs. The JS engine and CSS are unchanged.

| Viewport | Frames sampled | Median ms | p95 ms |
| --- | ---: | ---: | ---: |
| 1366 × 768 | 207 | 83.3 | 216.7 |
| 1920 × 1080 | 199 | 83.4 | 233.4 |
| 360 × 800 | 279 | 33.3 | 133.3 |
| 412 × 915 | 277 | 49.9 | 100.0 |
| 800 × 360 | 261 | 83.3 | 166.6 |
| 915 × 412 | 247 | 83.3 | 183.3 |

These results do not meet the desktop target or establish a sustained 30 fps mobile experience. No physical phone, thermal test, long-session heap trend or GPU trace was available. The final heap sample in each JSON file is a single browser estimate. It cannot establish leak freedom. On hardware, record a full eight-minute session, repeat after warm-up, compare p95 intervals, check simultaneous steering and firing, and rotate while holding a control.

## Replay and multi-touch results

The release bundle completed 1,921 virtual frames at 640 × 360. The visible ending was Jump complete with five surviving transports, 68 drones cleared and 36 gates. The end overlay was correct. Rapid virtual frames caused stale HUD pixels in the final screenshot, so inspect real-time transitions separately. The touch test drives a two-contact drag plus fire, rotates from 915 × 412 to 412 × 915, and verifies portrait controls, pause and resume. The telemetry screenshot showed lateral displacement during the drag. No page errors were reported.
