# Periapsis · Operation Long Night

[Play](https://leonardo-maglanoc.com/periapsis/) · [Demo index](https://leonardo-maglanoc.com/blog/AI-coding-agent-case-study/) · [Engineering notes](docs/engineering.md) · [Verification](docs/verification.md)

Fly escort through the rings of Aster. Keep at least one of five transports alive and finish the 480-second flight with a positive hull value. The game runs entirely on the client in a WebGL 2 browser. It uses no fetched art, sounds, backend or model weights.

## Flight manual

| Action | Desktop | Touch |
| --- | --- | --- |
| Steer | WASD, arrows or drag | Drag from any clear area |
| Fire | Hold Space or mouse button | Hold Fire in landscape, automatic in portrait |
| Boost | Hold Shift, release to recharge | Hold Boost |
| Nose camera | C | POV |
| Inspect | I | Telemetry |
| Pause | Escape | Top right pause control |

Move the small aiming circle toward red diamonds. A filled diamond indicates a lock. Keep firing until the drone disappears. Avoid marked ice. Align with cyan hoops and stay there until you pass through to recover 22 hull points. Unmarked objects belong to the scenery. During Lifeline, each fourth drone escaping past you costs a transport. In Homebound, survive the return approach. Docking is automatic. Pause to resume or restart. Reloading starts fresh.

## Build and test

Use Node 24 and npm with the checked-in lockfile. In the website repository, run these commands inside projects/periapsis.

```sh
npm ci
npm test
npm run build
npm run dev
```

For a production server, use Docker Compose. The Dockerfile runs simulation tests and compiles the browser assets before copying dist into nginx.

```sh
docker compose up --build -d
CHROME=$(which google-chrome) node tests/check.mjs
CHROME=$(which google-chrome) node tests/touch.mjs
CHROME=$(which google-chrome) node tests/replay.mjs
docker compose down
```

The check targets http://127.0.0.1:4173/ by default. Set URL to the deployed route to test a remote server. Without URL the replay uses the local dist output and an intercepted local origin. Run npm run build first. Tests write to results. Use the same Chrome executable and viewport when comparing runs.

## Release and continuation

The website stores the source in projects/periapsis and the static build in periapsis at its root. Copy the contents of dist into that publication directory after each build. Remove stale hashed assets belonging to this project only. Commit both directories together. The Periapsis flight check workflow runs Docker and Chrome independently of the website's Deploy site workflow. Check both jobs and the public link. Deployment serves the checked-in release, so a green container job alone cannot establish publication.

The accompanying Git bundle contains the independent development history. Clone it with `git clone periapsis.bundle periapsis` and inspect `git tag`. Start changes from v1.1. Earlier tags are construction milestones, some intentionally incomplete. In an independent checkout use the same commands from the repository root. See docs/engineering.md for generator parameters, limitations and the next experiments.

Three.js is bundled under its [MIT license](public/three-license.txt).

## Graphics compatibility

v1.1 chooses the WebGL 2 flight scene by default. When the graphics context is unavailable, the footer reads Canvas / Lite. That path uses Canvas 2D with the same flight simulation, controls, mission timing and HUD. It projects the generated meshes into cached sprites and simplifies the background, hangar and effects. The triangle and draw-call counters are WebGL only. Set LITE=1 before the Chrome check or replay to disable WebGL deliberately and exercise the fallback.
