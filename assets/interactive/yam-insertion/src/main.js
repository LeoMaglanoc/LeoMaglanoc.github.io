import { Mesh, MeshStandardMaterial } from 'three';
import { Simulation, read } from './simulation.js';
import { Renderer } from '../../yam-sandbox/src/renderer.js';
import { CrossSection } from './cross-section.js';

const element = id => document.getElementById(id);
const sim = new Simulation();
let view;
let running = false;
let paused = false;
let generation = 0;
let time = 0;
let accumulator = 0;
let frame;
let pending;
let disposed = false;

function update() {
  element('depth').textContent = `${(1000 * sim.depth).toFixed(1)} mm`;
  element('load').textContent = `${sim.peak.toFixed(1)} N`;
  element('status').textContent = sim.outcome || (paused ? 'Paused' : running ? 'Inserting…' : 'Ready');
  element('status').dataset.outcome = sim.outcome || '';
  element('pause').textContent = paused ? 'Resume' : 'Pause';
  element('pause').disabled = !running;
  element('run').disabled = running || !!sim.outcome;
}

function restart() {
  generation++;
  running = paused = false;
  accumulator = 0;
  sim.reset(sim.fixtures.cases[element('offset').value].ppo.offset);
  view.update();
  update();
}

function camera() {
  if (view instanceof CrossSection) return;
  const landscape = innerHeight < 480;
  view.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.25));
  view.setCameraPreset({
    position: [.20, -.78, 1.13], target: [-.23, -.18, .86], fov: landscape ? 31 : 39,
    minDistance: .18, maxDistance: 2.7,
  });
}

function fail(error) {
  running = false;
  if (frame) cancelAnimationFrame(frame);
  for (const id of ['method', 'offset', 'run', 'pause', 'reset']) element(id).disabled = true;
  element('loading').hidden = false;
  element('loading').textContent = `Simulation unavailable. ${error.message}`;
  element('status').textContent = 'Simulation error';
  console.error(error);
}

function animate(now) {
  if (disposed) return;
  const elapsed = time ? Math.min(.1, (now - time) / 1000) : 0;
  time = now;
  if (running && !paused && !document.hidden) {
    accumulator = Math.min(2 * sim.dt, accumulator + elapsed);
    if (!pending && accumulator >= sim.dt) {
      const active = generation;
      accumulator -= sim.dt;
      pending = sim.command(element('method').value).then(action => {
        if (active !== generation || paused || !running || document.hidden) return;
        sim.apply(action);
        if (sim.outcome) running = false;
        update();
      }).catch(fail).finally(() => { pending = null; });
    }
  } else accumulator = 0;
  view.update();
  frame = requestAnimationFrame(animate);
}

async function start() {
  await sim.init();
  const results = await (await read('results/summary.json')).json();
  element('comparison').textContent =
    `Held-out offsets · PPO ${results.ppo.successes}/${results.ppo.trials} · Spiral ${results.spiral.successes}/${results.spiral.trials}`;
  if (sim.fixtures.cases.recovery) {
    element('offset').prepend(new Option('PPO recovery example', 'recovery', true, true));
  }
  const canvas = element('scene');
  let shankMaterial;
  // A successful context probe prevents Three.js from logging an error on machines
  // with WebGL disabled. MuJoCo and ONNX do the same work in either display mode.
  if (canvas.getContext('webgl2', { antialias: true, alpha: false })) {
    view = new Renderer({ canvas, mujoco: sim.mj, model: sim.model, data: sim.data,
      geomGroups: [0, 2], shadows: false, maxGeoms: 200 });
    view.initialize();
    const pegId = sim.id('geom', 'peg');
    const peg = Array.from(view.objects.values()).find(mesh => mesh.userData.geomId === pegId);
    shankMaterial = new MeshStandardMaterial({ color: '#879a95', metalness: .42, roughness: .45 });
    const shank = new Mesh(peg.geometry, shankMaterial);
    shank.position.z = -1.84;
    shank.scale.set(1.12, 1.12, .87);
    peg.add(shank);
    view.setBackground('#132326');
  } else {
    view = new CrossSection(canvas, sim);
  }
  camera();
  restart();
  element('loading').hidden = true;
  for (const id of ['method', 'offset', 'run', 'reset']) element(id).disabled = false;
  element('method').onchange = restart;
  element('offset').onchange = restart;
  element('reset').onclick = restart;
  element('run').onclick = () => { running = true; accumulator = 0; update(); };
  element('pause').onclick = () => { paused = !paused; generation++; accumulator = 0; update(); };
  window.addEventListener('resize', camera);
  document.addEventListener('visibilitychange', () => { time = accumulator = 0; });
  window.addEventListener('pagehide', async event => {
    if (event.persisted) return;
    disposed = true;
    generation++;
    cancelAnimationFrame(frame);
    await pending;
    shankMaterial?.dispose();
    view.dispose();
    await sim.dispose();
  });
  if (new URLSearchParams(location.search).has('debug')) window.insertion = sim;
  frame = requestAnimationFrame(animate);
}

start().catch(fail);
