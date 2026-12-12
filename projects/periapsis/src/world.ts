import * as T from "three";
import { construct } from "./craft.ts";
import { Mission, random, clamp } from "./sim.ts";
import { bake } from "./sky.ts";
const rand = random(134),
  pi = Math.PI;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(54, 1, 0.1, 1800);
const renderer = new T.WebGLRenderer({ antialias: true, alpha: false });
export const canvas = renderer.domElement;
document.body.prepend(canvas);
const sun = new T.DirectionalLight(0xffdfae, 3.8),
  fill = new T.HemisphereLight(0xbde4ff, 0x59607c, 1.58);
sun.position.set(-7, 8, -3);
scene.add(sun, fill);
const rim = new T.DirectionalLight(0x75bfff, 2);
rim.position.set(6, 2, 4);
scene.add(rim);
const white = construct(),
  black = construct(false, true),
  ark = construct(true);
const dot = document.createElement("canvas");
dot.width = dot.height = 128;
const ctx = dot.getContext("2d")!,
  grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
for (const [v, a] of [
  [0, 1],
  [0.12, 0.92],
  [0.28, 0.39],
  [0.57, 0.1],
  [1, 0],
])
  grad.addColorStop(v, "rgba(255,255,255," + a + ")");
ctx.fillStyle = grad;
ctx.fillRect(0, 0, 128, 128);
const glow = new T.CanvasTexture(dot);
function flare(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  size: number,
  color: number,
) {
  const obj = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
  );
  obj.position.set(x, y, z);
  obj.scale.setScalar(size);
  parent.add(obj);
  return obj;
}
const bulb = (c: number) => new T.MeshBasicMaterial({ color: c });
const drive = new T.Mesh(new T.CircleGeometry(0.37, 20), bulb(0xb5ffff));
const hero = white.clone();
scene.add(hero);
const jets = [-1, 1].map((s) => {
  let disc = drive.clone();
  disc.position.set(1.47 * s, 0.08, 2.77);
  hero.add(disc);
  flare(hero, 4.76 * s, 0.29, 2.4, 0.85, s < 0 ? 0xff3820 : 0x00ffff);
  flare(hero, 1.47 * s, 0.08, 2.89, 3.4, 0x16aaff);
  return flare(hero, 1.47 * s, 0.08, 3.2, 1.6, 0x65efff);
});
const capitals = Array.from({ length: 6 }, (_, i) => {
  const a = ark.clone();
  scene.add(a);
  for (let s of [-1, 1]) {
    flare(a, s * 2, 0, 35.3, 12, 0x51baff);
    for (let j = 0; j < 4; j++)
      flare(a, s * 8.15, 0, -18 + j * 12, 2.4, j === 0 ? 0xff4000 : 0x79ffff);
  }
  return a;
});
const rock = new T.IcosahedronGeometry(1, 1),
  pos = rock.attributes.position;
for (let i = 0; i < pos.count; i++) {
  let x = pos.getX(i),
    y = pos.getY(i),
    z = pos.getZ(i),
    k = 1 + 0.23 * Math.sin(x * 68 + y * 17 + z * 13);
  pos.setXYZ(i, x * k, y * k * 0.77, z * k);
}
rock.computeVertexNormals();
const iceMat = new T.MeshStandardMaterial({
  color: 0x697584,
  flatShading: true,
  roughness: 0.72,
});
const rocks = new T.InstancedMesh(rock, iceMat, 680),
  fleet = new T.InstancedMesh(white.geometry, white.material, 22);
const far = new T.InstancedMesh(
  new T.ConeGeometry(1, 5, 4).rotateX(-pi / 2),
  new T.MeshLambertMaterial({ color: 0xb5d0e7 }),
  350,
);
const stars = new T.InstancedMesh(
  new T.BoxGeometry(0.038, 0.038, 1),
  bulb(0x8cbbd6),
  500,
);
const helper = new T.Object3D();
for (let group of [rocks, fleet, far, stars]) {
  scene.add(group);
  group.frustumCulled = false;
}
const debris = Array.from({ length: rocks.count }, (_, i) => [
  (i % 2 ? 1 : -1) * (35 + rand() * 520),
  rand() * 140 - 70,
  rand() * 890,
  rand() ** 5 * 8 + 0.22,
]);
const lines = new T.InstancedMesh(
  new T.BoxGeometry(0.092, 0.092, 14),
  bulb(0xff773c),
  48,
);
scene.add(lines);
lines.frustumCulled = false;
function put(
  o: T.InstancedMesh,
  i: number,
  x: number,
  y: number,
  z: number,
  s: number,
  a = 0,
  b = 0,
  c = 0,
  l = 1,
) {
  helper.position.set(x, y, z);
  helper.scale.set(s, s, s * l);
  helper.rotation.set(a, b, c);
  helper.updateMatrix();
  o.setMatrixAt(i, helper.matrix);
}
const portal = new T.Group();
scene.add(portal);
const panel = new T.Mesh(
  new T.BoxGeometry(1, 1, 1),
  new T.MeshStandardMaterial({ color: 0x384554 }),
);
const strip = new T.Mesh(panel.geometry, bulb(0x7cedff));
for (let j = 0; j < 10; j++)
  for (let s of [-1, 1]) {
    for (let side of [true, false]) {
      const p = panel.clone();
      p.position.set(side ? 34 * s : 0, side ? 0 : 24 * s, -j * 9);
      p.scale.set(side ? 4 : 70, side ? 48 : 4, 8.85);
      portal.add(p);
      const light = strip.clone();
      light.position.set(
        side ? 31.8 * s : 19 * s,
        side ? 10 * s : 21.8 * s,
        -j * 9,
      );
      light.scale.set(side ? 0.3 : 1.2, 0.35, 7);
      portal.add(light);
    }
  }
// Amber approach beacons and structural ribs
for (let j = 0; j < 10; j++)
  for (const side of [-1, 1]) {
    const rail = panel.clone();
    rail.position.set(side * 30, 0, -9 * j - 4);
    rail.scale.set(4, 44, 1.3);
    portal.add(rail);
    const trim = strip.clone();
    trim.position.set(side * 27.9, 0, -9 * j - 4);
    trim.scale.set(0.6, 16, 0.22);
    portal.add(trim);
    flare(portal, side * 27, 8, -9 * j - 4, 9, 0xff7214);
  }
const gate = new T.Mesh(new T.TorusGeometry(5, 0.12, 6, 56), bulb(0x57ffef));
const ice = new T.Mesh(rock, iceMat);
ice.scale.setScalar(3.4);
const pool = new Map<number, T.Object3D>();
const sparks = Array.from({ length: 20 }, () =>
  flare(scene, 0, 0, 0, 1, 0xff7832),
);
let idx = 0;
export function impact(x: number, y: number, z: number, size: number) {
  const f = sparks[idx++ % sparks.length];
  f.position.set(x, y, -z);
  f.scale.setScalar(size);
}
const shot = new T.Mesh(
  new T.CylinderGeometry(0.048, 0.025, 1, 5),
  bulb(0x86ffff),
);
const lasers = [shot, shot.clone()];
scene.add(...lasers);
let background: T.WebGLRenderTarget,
  scale = 1;
export function resize() {
  let w = innerWidth,
    h = innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  background?.dispose();
  background = bake(
    renderer,
    Math.min(w * devicePixelRatio, 1900),
    (Math.min(w * devicePixelRatio, 1900) / camera.aspect) | 0,
  );
  scene.background = background.texture;
  resolution(1);
}
export function resolution(q: number) {
  scale = q;
  renderer.setPixelRatio(
    Math.min(
      1.7,
      devicePixelRatio,
      Math.sqrt(1750000 / innerWidth / innerHeight),
    ) * scale,
  );
  renderer.setSize(innerWidth, innerHeight);
}
export function screen(x: number, y: number, z: number) {
  let p = new T.Vector3(x, y, -z).project(camera);
  return [((p.x + 1) * innerWidth) / 2, ((1 - p.y) * innerHeight) / 2];
}
export function draw(m: Mission, t: number, menu: boolean, first: boolean) {
  const tall = camera.aspect < 0.94,
    travel = menu ? t * 3 : m.distance,
    shade = m.shade;
  sun.intensity = 3.8 - shade * 3.78;
  fill.intensity = 1.58 - shade * 1.3;
  rim.intensity = 2 - shade * 1.4;
  scene.backgroundIntensity = 1 - shade * 0.95;
  camera.fov = menu ? 54 : tall ? 72 : 54;
  camera.updateProjectionMatrix();
  const x = m.x,
    y = m.y;
  if (menu) {
    camera.position.set(0, 0, 0);
    camera.rotation.set(0, 0, 0);
    hero.position.set(
      tall ? 0.19 : camera.aspect * 2.28,
      tall ? 0.12 : -1.55,
      tall ? -10.8 : -11.8,
    );
    hero.rotation.set(
      0.38 + Math.sin(t * 0.43) * 0.04,
      -0.83 + Math.sin(t * 0.21) * 0.1,
      0.28,
    );
    hero.scale.setScalar(tall ? 0.5 : 0.92);
  } else {
    const back = first ? -0.6 : tall ? 19 : 14;
    camera.position.set(
      x * 0.89,
      y * 0.91 + (first ? 1.4 : 5),
      back + (m.boost ? 2 : 0),
    );
    camera.rotation.set(first ? 0 : -0.095, 0, -m.vx * 0.003);
    hero.scale.setScalar(0.68);
    hero.position.set(x, y, 0);
    hero.rotation.set(m.vy * 0.01, -m.vx * 0.009, -m.vx * 0.022);
  }
  hero.visible = menu || !first;
  for (const f of jets)
    f.scale.setScalar((m.boost ? 4 : 1.75) + Math.sin(t * 75) * 0.14);
  portal.visible = !menu && (travel < 105 || m.time > 468);
  portal.position.z = m.time > 468 ? 30 - (480 - m.time) * 36 : travel;
  capitals.forEach((a, i) => {
    const side = i % 2 ? -1 : 1;
    a.visible = menu || i >= 5 - m.ships;
    if (menu) {
      a.position.set(
        [77, 118, -89, 38, -175, 166][i],
        [19, 40, -23, 18, 85, -43][i],
        [-148, -194, -154, -210, -370, -245][i],
      );
      a.rotation.set(0.12, i % 2 ? -0.76 : 0.92, 0.18);
      a.scale.setScalar(i === 0 ? 1.11 : 0.7);
    } else {
      a.position.set(
        side * (63 + i * 16 + 8 * Math.sin(t * 0.11 + i)),
        ((i % 3) - 1) * 25 + 7 * Math.sin(t * 0.14 + i),
        i === 5
          ? ((travel * 0.58) % 620) - 560
          : -125 - i * 20 + 49 * Math.sin(t * 0.08 + i),
      );
      a.rotation.set(0, 0.14 * Math.cos(i + t * 0.1), side * 0.085);
      a.scale.setScalar(i === 5 ? 2.8 : 1);
    }
  });
  for (let i = 0; i < rocks.count; i++) {
    const [u, v, z, s] = debris[i];
    let d = ((z + travel) % 890) - 837;
    put(
      rocks,
      i,
      u,
      v + u * 0.27,
      d,
      s * (m.phase === 2 ? 1.65 : 0.86),
      i,
      t * 0.05 + i,
      i * 5,
    );
  }
  for (let i = 0; i < stars.count; i++)
    put(
      stars,
      i,
      Math.sin(i * 12.7) * 72,
      Math.cos(i * 57) * 56,
      ((i * 45.82 + travel) % 183) - 173,
      1,
      0,
      0,
      0,
      m.boost ? 5 : 0.7,
    );
  for (let i = 0; i < far.count; i++)
    put(
      far,
      i,
      (i % 2 ? 1 : -1) *
        (65 + Math.sin(t * 0.18 + i) * 190 + Math.sin(i * 201.3) * 45),
      Math.cos(i * 7 + t * 0.2) * 58 + Math.sin(i * 413.7) * 44,
      ((i * 156 + travel * 0.46) % 570) - 735,
      0.81,
      0,
      i,
      0.3,
    );
  for (let i = 0; i < fleet.count; i++) {
    const a = m.wing.members[i];
    put(
      fleet,
      i,
      a.x,
      a.y,
      a.z,
      0.66 + (i % 3) * 0.14,
      a.vy * 0.05,
      -a.vx * 0.12,
      -a.vx * 0.16,
    );
  }
  for (let i = 0; i < lines.count; i++) {
    const u = (i * 0.397 + t * 0.54) % 1,
      side = i % 2 ? 1 : -1;
    put(
      lines,
      i,
      side * (u - 0.5) * 325,
      Math.sin(i) * 43 + (u - 0.5) * 22,
      -95 - ((i * 63) % 343),
      1,
      0,
      1.43,
      0.07 * side,
    );
  }
  for (let group of [rocks, fleet, far, stars, lines])
    group.instanceMatrix.needsUpdate = true;
  for (const [id, b] of pool)
    if (!m.bodies.some((o) => o.id === id)) {
      scene.remove(b);
      pool.delete(id);
    }
  for (const b of m.bodies) {
    let obj = pool.get(b.id);
    if (!obj) {
      obj = (b.kind === "gate" ? gate : b.kind === "ice" ? ice : black).clone();
      pool.set(b.id, obj);
      scene.add(obj);
      if (b.kind === "drone") {
        flare(obj, 0, 0, 2, 7, 0xff3d13);
        obj.scale.setScalar(0.74);
      }
    }
    obj.position.set(b.x, b.y, -b.z);
    obj.rotation.z = t * 0.5 + b.id;
  }
  for (const s of sparks) {
    s.scale.multiplyScalar(0.87);
    s.visible = s.scale.x > 0.3;
  }
  const lock = m.target();
  lasers.forEach((l, i) => {
    l.visible = m.cool > 0.087 && !menu;
    let start = new T.Vector3(x + (i ? 3 : -3), y, -1),
      end = new T.Vector3(lock?.x ?? x, lock?.y ?? y, -(lock?.z ?? 175));
    l.position.lerpVectors(start, end, 0.5);
    l.scale.y = start.distanceTo(end);
    l.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      end.sub(start).normalize(),
    );
  });
  renderer.render(scene, camera);
  return renderer.info.render;
}
