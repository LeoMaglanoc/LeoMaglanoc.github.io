# Engineering notes and continuation

## Flight model

The simulation in src/sim.ts advances at 60 Hz. In src/main.ts a capped accumulator converts browser frames into ticks. Frames over 250 ms discard excess wall time. Pause freezes simulation time. The vehicle moves along a forward corridor and accelerates laterally toward a requested velocity. Each tick closes 11% of the velocity error. The horizontal and vertical limits are ±25 and ±16. Cruise speed reaches 38 units per second in four seconds. Boost raises it to 65, consumes 28 charge per second and restores 14 while released.

| Start (s) | Beat | Behavior |
| --- | --- | --- |
| 0 | Departure | Pass through nine intervals between ten hangar ribs |
| 10 | First contact | Two-hit drones, repairs and occasional ice |
| 112 | Ice belt | Denser ice with repair gates |
| 212 | Umbra | Sun fades from 204 to 216 seconds, returns from 303 to 321 |
| 305 | Lifeline | Three-hit drones threaten the transports |
| 440 | Homebound | Repair run, then automatic carrier approach at 468 seconds |

A seeded linear congruential generator schedules contacts. The default mission seed is 5481. For a different run change the seed initializer before the generator is constructed. New contacts start at a depth of 245. The closest drone within the widening aim cone gets priority. The pulse cooldown is 170 ms. Contacts resolve when crossing the player plane. Scenery does not participate in collisions. The five transports are represented by capital ships. A sixth vessel is a flyby. The 22 escort agents track oscillating formation slots with damped velocity tracking and short-range pairwise repulsion. Distant traffic and tracer streaks are visual effects. The game has no learned policy or training process.

## Art and rendering

The visual reference was the [Cassini ring shadow study](https://science.nasa.gov/photojournal/rings-and-shadows/). The shader in src/sky.ts builds a screen-space planet with warped latitude bands, a day-night terminator, limb scattering approximation, projected annuli, occlusion and a solar flare. Bake it once per resize into a render target. Eclipse lighting changes the background intensity and three scene lights. The background is static in camera space. This is an artistic projection, not orbital mechanics.

src/craft.ts merges color-attributed triangles from cross sections, extrusions, panels and engine assemblies. The interceptor and carrier detail seeds are 53 and 454. Rows in shell are [longitudinal position, half-width, half-height, vertical offset]. Remove UVs before merging because generated shells use vertex colors only. Edit each silhouette in the launch screen and verify the rear profile in chase view. Adjust drive discs and flares in src/world.ts if the engines move.

src/world.ts uses seed 134 for a field of 680 instanced rocks, 350 distant craft, 500 streaks, 48 tracer lines, and instanced escorts. Nearby contacts are streamed separately. The renderer caps its initial pixel budget at 1.75 million and its pixel ratio at 1.7. A moving frame-time average scales the 3D layer down to roughly half resolution, leaving the HUD sharp. Audio in src/sound.ts uses an engine oscillator and short frequency envelopes. No recorded audio or downloaded textures are involved.

## Checkpoint map

| Tag | Restore point |
| --- | --- |
| v0.1 | Simulation and reference pilot |
| v0.2 | Procedural planet |
| v0.3 | Ship generators |
| v0.4 | Flight scene and cameras |
| v0.5 | First playable build, inputs and sound |
| v0.6 | Escort simulation, lighting and container |
| v0.7 | Responsive checks and timing collection |
| v1.0 | Release source, replay and documentation |

For visual experiments isolate the change to one generator, keep seeds fixed, rebuild and compare matching screenshots. The replay uses the same fixed tick accumulator with a virtual frame clock and ordinary keyboard events. It samples the six chapters and final result. Rendering cadence influences purely cosmetic effects. A numerical match does not imply pixel identity across GPUs.

## Next experiments

1. Capture hardware traces in Android Chrome after several complete runs. Separate vertex load, fragment cost, CPU scene traversal and GPU synchronization before raising object counts. Test a reduced-detail escort mesh first.
2. Replace camera-fixed rings with a direction-aware sky and measure the extra mobile cost. Keep the current bake for comparison.
3. For experimental controllers, wrap Mission.step in a headless environment. Save randomized scenario seeds, inputs, simulation revision and outcomes. Compare held-out runs with the deterministic pilot. No neural checkpoints exist in this release.

### v1.1 · Browser compatibility

src/main.ts selects the renderer before enabling launch. src/lite.ts rasterizes the generated meshes with a depth-sorted triangle pass at startup and draws cached sprites onto a 2D canvas during play. The flight model stays in sim.ts. Test both launch paths when changing the mesh layouts. The Lite scene abbreviates the hangar, debris and traffic. The UI now explicitly hides the HUD at mission end and on pause to prevent stale pixels during fast replay.
