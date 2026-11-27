# YAM peg insertion

[Run the demo](https://leonardo-maglanoc.com/yam-insertion/) · [Episode-level data](results/evaluation.json) · [PPO checkpoints](models/)

One YAM arm carries a rigidly mounted cylindrical peg. A shared descent controller moves the tool down. PPO, scripted spiral search, and straight descent choose lateral targets under the same actuator limits. Compare controllers on the same fixture position. The recovery example was selected after the evaluation as an illustration of a case where only PPO seated the peg.

## Measured results

One seed (41), 98,304 transitions, 82.444 seconds of headless CPU training on ChatGPT Work. A 2,048-transition pilot measured 1,287.56 transitions/s, including PPO updates. The final checkpoint at the configured budget was selected by step count. All three controllers ran against the same 48 fixed, scrambled Halton offsets within ±8 mm per axis.

| Controller | Seated | Median episode peak contact load |
| --- | ---: | ---: |
| Straight descent | 7/48 | 5.821 N |
| Spiral search | 12/48 | 6.560 N |
| PPO | 6/48 | 5.699 N |

PPO seated two cases where the spiral timed out. The spiral seated eight cases where PPO timed out. These are results for one training seed and one simulated fixture. Peak load includes failed and successful trials. The reported load is the sum of contact normal forces sensed at the peg, with the maximum tracked at every physics substep.

## Reproduce or improve

Run from the repository root on an x86-64 host. Docker Compose builds a pinned Python 3.12 CPU environment. GitHub Actions runs the mechanical checks and continues and evaluates a saved checkpoint in Docker. The original training run used the pinned Python packages directly in Work because the executor denied Docker daemon socket creation.

```sh
docker compose -f projects/yam-insertion/compose.yaml build lab
docker compose -f projects/yam-insertion/compose.yaml run --rm lab
docker compose -f projects/yam-insertion/compose.yaml run --rm lab python -m tools.train --steps 2048 --out artifacts/pilot
docker compose -f projects/yam-insertion/compose.yaml run --rm lab python -m tools.train --steps 98304 --seconds 180 --seed 41 --out artifacts/retrain
docker compose -f projects/yam-insertion/compose.yaml run --rm lab python -m tools.train --resume models/ppo-098304.zip --seed 42 --steps 2048 --out artifacts/resume
docker compose -f projects/yam-insertion/compose.yaml run --rm lab python -m tools.evaluate artifacts/resume/ppo-100352.zip --out artifacts/resume
docker compose -f projects/yam-insertion/compose.yaml run --rm lab python -m tools.evaluate models/ppo-098304.zip
python3 scripts/publish-project-assets.py --site-only
```

Each `ppo-*.zip` contains the SB3 actor, critic and optimizer state. The adjacent JSON records transition count, scene digest, seed, and timing. Completed updates are retained at 32,768, 65,536, and 98,304 transitions. Resume continues the optimizer and counters from fresh episodes with the requested seed. Observations use fixed scales from [the contract](contract.json), so there are no running normalization statistics to restore. The local resume smoke test added 2,048 transitions. The ONNX actor is for browser deployment. The evaluator writes it, the frozen browser fixtures, all evaluation rows, and the [compressed traces](results/example-traces.json.gz). For example:

```sh
gzip -dc projects/yam-insertion/results/example-traces.json.gz | jq '."edge:straight"[-1]'
```

## Simulation and learning contract

- The [scene builder](tools/build_scene.py) derives the left arm and actuators from the [YAM sandbox](../yam-sandbox/). It generates a local Cartesian-to-joint linearization at the reset pose with MuJoCo's site Jacobian and a bounded pose fit. The controller varies XY within ±9 mm while holding orientation in the local linearization. Native Python and browser JavaScript consume the same contract and MJCF.
- The 11 mm diameter peg and 15 mm square opening give 2 mm nominal side clearance. Four convex boxes form the opening. The arm runs 20 physics steps at 2 ms per policy tick. Shared Z descent advances at 1 mm per tick until 16 mm of commanded travel. The controller budget is 150 ticks.
- The eight inputs are nominal-relative peg tip XYZ, current peg normal load, previous normalized XY action, episode progress, and previous peg normal load. The two clipped actor outputs specify nominal-relative XY servo targets. The actor never receives the offset. The training reward uses measured depth, fixture-relative lateral error, a load penalty, and a seating bonus.
- The seating test uses the measured tip depth, lateral clearance of the shaft through the opening, tilt, and fixture floor. Five consecutive policy ticks must satisfy the test at 8 mm or more penetration into the opening. Centered seating, rim jam, collision removal, partial insertion, floor penetration, and target limits have dedicated tests.
- The scenario keeps orientation, geometry, friction, and descent fixed. The policies operate on simulated state and contact data. The affine IK and position servos are shared simplifications for exploring contact. The result supports comparison within this scene.

## Browser verification

[Chrome for Testing 158 results](results/chrome-validation.json) cover desktop 1440×900 and touch-emulated 390×844 portrait and 844×390 landscape. All three passed the live scenarios. The largest native/browser action error was 1.2e-7 in normalized action units and the largest actuator target error was 4.7e-9 rad. The phone runs used Chrome viewport and touch emulation on cloud Linux.

The startup check compares deterministic browser actions and joint targets with native fixtures. The Chrome runner exercises observation assembly, centered seating, scripted seating, rim jam, pause/resume, reset, and the recovery example at desktop, phone portrait, and phone landscape sizes. [The same Chrome checks passed with WebGL explicitly disabled](results/chrome-no-webgl.json). In that mode, the page draws a cross-section of the live fixture in X–Z while preserving the same simulation, policy, telemetry, and scoring. Inference uses single-threaded ONNX Runtime WASM and MuJoCo 3.11.0. Three.js and all robot meshes are shared with existing site assets. See the [existing YAM project notices](../yam-sandbox/THIRD_PARTY_NOTICES.md) for the I2RT/YAM and runtime licenses.

```sh
npm ci --prefix projects/yam-sandbox
python3 -m http.server 8765
# In a second shell:
export NODE_PATH="$PWD/projects/yam-sandbox/node_modules"
CHROME_PATH=/usr/bin/google-chrome node projects/yam-insertion/tools/browser-test.cjs
INSERTION_DISABLE_WEBGL=1 CHROME_PATH=/usr/bin/google-chrome node projects/yam-insertion/tools/browser-test.cjs
```
