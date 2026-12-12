# Altstadt • Munich

A compact Three.js driving and walking game. Open the published game at https://leomaglanoc.github.io/assets/interactive/altstadt/ or serve a local build. The current model is an artistic reconstruction of Marienplatz. Streets, scale, shop signs and traffic are fictional. It is not a map or a photogrammetric reconstruction.

## Run and reproduce

Use Node 22, npm ci, then npm run build and serve dist/ over HTTP. Alternatively run `docker build -t altstadt .` and `docker run --rm -p 127.0.0.1:8080:80 altstadt`. With the server running, run npm ci and npm test. CHROME selects a Google Chrome executable and URL overrides the server address. The test captures JPEGs for desktop, phone portrait and landscape, checks the car switch, movement, pause and reset, and fails on uncaught page exceptions. Mobile viewports use synthetic touch input. On a real phone check frame pacing after a few minutes, simultaneous steering and throttle, rotation, thermal throttling and audio.

## Controls and progression

Use arrows or WASD, hold down to brake and reverse. Stop and press E or the door button to get out, walk back close to the car to re-enter. Drag to look. R returns to the start, Escape opens the menu. Touch players have a steering pair and pedals. Follow the three gold markers. Browser local storage remembers only the completed stop count. Restart route clears progress. Audio is optional.

## Reproducible model checkpoints

The procedural models are source code, not trained weights. Initial scene revision c126e037cc023ff8424f6ddbcdfd5572b7c618d3 contains both generator and bundle. Check out projects/altstadt at the current release revision in a separate worktree to reproduce the published build. The initial checkpoint predates the final module format and has different bundle bytes. For subsequent revisions retain package-lock.json and record the commit and screenshots. Copy dist/index.html and dist/game.js together to assets/interactive/altstadt/ in the website repo. Its Altstadt Chrome workflow checks binary parity. The separate Pages workflow publishes the site.

In main.js, seed 1867 produces the palette, paving, clouds and shopfronts. Changing random call order affects later details. X points east, negative Z north, Y up. One unit approximates one metre. The Rathaus is north of the square and the old gate east. Geometry before batch(staticRoot) casts a one-time shadow map. Add collision extents to walls for new obstacles. The vehicle and person factories feed per-frame instanced meshes. The minimap uses the same world coordinates. Mobile starts with a smaller shadow map and pixel ratio decreases after slow frame samples.

Limitations include simple proximity collisions, kinematic traffic, approximate architecture and stylized bodies. No external models, photo textures or network asset services. Three.js is bundled under THREE-LICENSE.txt. Reference for the landmark layout https://www.muenchen.de/sehenswuerdigkeiten/top-sehenswuerdigkeiten/marienplatz

## Split into two organization repositories

Run bash bootstrap.sh in this directory on a machine with Git identity configured and GitHub CLI signed in as LeoMaglanoc with permission to create private repos and push workflows. It initializes altstadt and agent-infra and skips existing repos. See infra/README.md for secret setup. Verify locally with python verify.py (requires PyYAML) using a mock CLI without credentials. Once split, sync changes to this website explicitly. No privileges to update the website are delegated to either project.
