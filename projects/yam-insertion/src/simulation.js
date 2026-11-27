import loadMujoco from '../../dexterous-rl/runtime/mujoco.js';
import * as ort from '../../language-vision/vendor/ort.wasm.min.mjs';

const asset = path => new URL('../' + path, import.meta.url);
export async function read(path) {
  const response = await fetch(asset(path));
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response;
}
const clip = (number, limit) => Math.max(-limit, Math.min(limit, number));

export class Simulation {
  async init() {
    this.spec = await (await read('contract.json')).json();
    this.mj = await loadMujoco();
    const { FS } = this.mj;
    FS.mkdir('/insertion');
    FS.mkdir('/insertion/assets');
    const bytes = await (await read('scene/insertion.xml')).arrayBuffer();
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
      byte => byte.toString(16).padStart(2, '0')).join('');
    if (hash !== this.spec.sceneSha256) throw new Error('Unexpected scene revision');
    FS.writeFile('/insertion/insertion.xml', new Uint8Array(bytes));
    await Promise.all(this.spec.assets.map(async path => {
      const response = await read('../yam-sandbox/scene/' + path);
      FS.writeFile('/insertion/' + path, new Uint8Array(await response.arrayBuffer()));
    }));
    this.model = this.mj.MjModel.from_xml_path('/insertion/insertion.xml');
    this.data = new this.mj.MjData(this.model);
    this.site = this.id('site', 'peg_tip');
    this.fixture = this.id('body', 'fixture');
    this.forceIndex = this.model.sensor_adr[this.id('sensor', 'peg_normal')];
    this.joints = this.spec.arm.map(name => this.jointAddress(name));
    this.fingers = ['left_left_finger', 'left_right_finger'].map(name => this.jointAddress(name));
    this.gripper = this.id('actuator', 'left_gripper');
    this.actuators = this.spec.arm.map(name => this.id('actuator', name));
    this.dt = this.model.opt.timestep * this.spec.substeps;
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmPaths = {
      mjs: new URL('../../language-vision/vendor/ort-wasm-simd-threaded.mjs', import.meta.url).href,
      wasm: new URL('../../euroguessr/vendor/ort-wasm-simd-threaded.wasm', import.meta.url).href,
    };
    this.actor = await ort.InferenceSession.create(asset('models/actor.onnx').href,
      { executionProviders: ['wasm'] });
    this.fixtures = await (await read('results/browser-fixtures.json')).json();
    this.parity = await this.verifyActor();
  }

  id(type, name) {
    const view = this.model[type](name);
    try { return view.id; } finally { view.delete(); }
  }

  jointAddress(name) {
    return this.model.jnt_qposadr[this.id('jnt', name)];
  }

  async policy(observation) {
    const input = new ort.Tensor('float32', Float32Array.from(observation), [1, 8]);
    try {
      const { action } = await this.actor.run({ observation: input });
      try { return Array.from(action.data, number => clip(number, 1)); }
      finally { action.dispose(); }
    } finally { input.dispose(); }
  }

  target(action, tick) {
    const { home, ik, xyScale, zTravel, descendPerTick } = this.spec;
    const dx = action[0] * xyScale;
    const dy = action[1] * xyScale;
    const dz = -Math.min(zTravel, (tick + 1) * descendPerTick);
    return home.map((value, i) => value + ik[i][0] * dx + ik[i][1] * dy + ik[i][2] * dz);
  }

  async verifyActor() {
    let maxActionError = 0;
    let maxTargetError = 0;
    for (const { obs, action, actuators, tick } of this.fixtures.golden) {
      const actual = await this.policy(obs);
      const targets = this.target(actual, tick);
      maxActionError = Math.max(maxActionError, ...actual.map((n, i) => Math.abs(n - action[i])));
      maxTargetError = Math.max(maxTargetError, ...targets.map((n, i) => Math.abs(n - actuators[i])));
    }
    if (!(maxActionError <= 2e-5 && maxTargetError <= 2e-6)) throw new Error('Native actor parity failed');
    return { maxActionError, maxTargetError };
  }

  reset(offset) {
    this.mj.mj_resetData(this.model, this.data);
    for (const i of [0, 1]) this.model.body_pos[this.fixture * 3 + i] = this.spec.origin[i] + offset[i];
    this.spec.home.forEach((value, i) => {
      this.data.qpos[this.joints[i]] = value;
      this.data.ctrl[this.actuators[i]] = value;
    });
    this.data.qpos[this.fingers[0]] = .032;
    this.data.qpos[this.fingers[1]] = -.032;
    this.data.ctrl[this.gripper] = .032;
    this.mj.mj_forward(this.model, this.data);
    this.offset = offset;
    this.tick = this.dwell = this.load = this.previousLoad = this.peak = 0;
    this.action = [0, 0];
    this.depth = this.spec.rim - this.tip()[2];
    this.outcome = null;
  }

  tip() {
    return Array.from(this.data.site_xpos.subarray(this.site * 3, this.site * 3 + 3));
  }

  observe() {
    const { origin, xyScale, zTravel, forceScale, horizon } = this.spec;
    const tip = this.tip();
    return [ (tip[0] - origin[0]) / xyScale, (tip[1] - origin[1]) / xyScale,
      (tip[2] - origin[2]) / zTravel, this.load / forceScale, ...this.action,
      this.tick / horizon, this.previousLoad / forceScale ].map(n => clip(n, 5));
  }

  apply(action) {
    this.previousLoad = this.load;
    this.action = action.map(n => clip(n, 1));
    this.target(this.action, this.tick).forEach((n, i) => { this.data.ctrl[this.actuators[i]] = n; });
    for (let i = 0; i < this.spec.substeps; i++) {
      this.mj.mj_step(this.model, this.data);
      this.load = this.data.sensordata[this.forceIndex];
      this.peak = Math.max(this.peak, this.load);
    }
    this.mj.mj_kinematics(this.model, this.data);
    this.tick++;
    const [x, y, z] = this.tip();
    const { origin, rim, floor, depth, radialSlack, maxTilt, dwell, horizon } = this.spec;
    const axis = [2, 5, 8].map(i => this.data.site_xmat[this.site * 9 + i]);
    const dx = x - origin[0] - this.offset[0];
    const dy = y - origin[1] - this.offset[1];
    this.depth = rim - z;
    const slide = this.depth / Math.min(-.5, axis[2]);
    const error = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dx + slide * axis[0]),
      Math.abs(dy + slide * axis[1]));
    const seated = this.depth >= depth && z >= floor - .00025 && error <= radialSlack + .00005
      && axis[2] <= -Math.cos(maxTilt);
    this.dwell = seated ? this.dwell + 1 : 0;
    if (this.dwell >= dwell) this.outcome = 'Seated';
    else if (this.tick >= horizon) this.outcome = 'Timed out';
  }

  async command(method) {
    if (method === 'ppo') return this.policy(this.observe());
    if (method === 'spiral') {
      const radius = Math.min(1, this.tick / (this.spec.horizon - 1));
      const phase = this.tick * .25;
      return [radius * Math.cos(phase), radius * Math.sin(phase)];
    }
    return [0, 0];
  }

  async dispose() {
    await this.actor?.release();
    this.data?.delete();
    this.model?.delete();
  }
}
