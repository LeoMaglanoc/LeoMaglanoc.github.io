// A Canvas 2D renderer for clients without WebGL 2. Simulation and HUD are shared.
import { Mission, random } from "./sim.ts";
import { construct } from "./craft.ts";
import * as T from "three";
export const canvas = document.createElement("canvas");
document.body.prepend(canvas);
const c = canvas.getContext("2d")!,
  sky = document.createElement("canvas"),
  s = sky.getContext("2d")!;
const pi = Math.PI,
  cyan = "#8bffff";
let w = 0,
  h = 0,
  px = 0,
  py = 0,
  first = false;
document.querySelector("footer span:last-child")!.textContent =
  "CANVAS  /  LITE";
function glow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  col: string,
) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.15, col);
  g.addColorStop(1, col + "00");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
// Rasterize the procedural mesh into a reusable orthographic sprite with painter sorting.
function sprite(carrier: boolean, angle: number, enemy = false) {
  const mesh = construct(carrier, enemy),
    g = mesh.geometry;
  g.rotateY(angle);
  g.rotateX(0.39);
  const img = document.createElement("canvas");
  img.width = 1000;
  img.height = 600;
  const ctx = img.getContext("2d")!,
    scale = carrier ? 12 : 95;
  ctx.translate(500, 300);
  const a = g.attributes.position,
    b = g.attributes.color;
  const faces = [];
  for (let i = 0; i < a.count; i += 3) {
    const v = [0, 1, 2].map((j) =>
      new T.Vector3().fromBufferAttribute(a, i + j),
    );
    const normal = new T.Triangle(
      ...(v as [T.Vector3, T.Vector3, T.Vector3]),
    ).getNormal(new T.Vector3());
    let color = new T.Color(b.getX(i), b.getY(i), b.getZ(i)).multiplyScalar(
      0.22 + Math.abs(normal.dot(new T.Vector3(-0.6, 0.8, 0.24))) * 0.95,
    );
    faces.push({
      z: v.reduce((f, u) => f + u.z, 0),
      v,
      color: color.getStyle(),
    });
  }
  faces.sort((a, b) => a.z - b.z);
  for (const f of faces) {
    ctx.fillStyle = ctx.strokeStyle = f.color;
    ctx.beginPath();
    for (const v of f.v) ctx.lineTo(v.x * scale, -v.y * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  for (let sign of [-1, 1]) {
    const e = new T.Vector3(
      sign * (carrier ? 2 : 1.47),
      0.1,
      carrier ? 35 : 2.77,
    )
      .applyAxisAngle(new T.Vector3(0, 1, 0), angle)
      .applyAxisAngle(new T.Vector3(1, 0, 0), 0.39);
    glow(
      ctx,
      e.x * scale,
      -e.y * scale,
      carrier ? 68 : 104,
      enemy ? "#ff4811" : "#00baff",
    );
    glow(
      ctx,
      e.x * scale,
      -e.y * scale,
      carrier ? 30 : 42,
      enemy ? "#ff9b37" : cyan,
    );
  }
  g.dispose();
  return img;
}
const cover = sprite(false, -0.82),
  hero = sprite(false, 0),
  enemy = sprite(false, 0, true),
  ark = sprite(true, 1.12);
export function resolution(q: number) {
  const r = Math.min(devicePixelRatio, 1.5) * q;
  canvas.width = w * r;
  canvas.height = h * r;
  c.setTransform(r, 0, 0, r, 0, 0);
}
export function resize() {
  w = innerWidth;
  h = innerHeight;
  resolution(1);
  sky.width = w;
  sky.height = h;
  const r = random(2367);
  s.fillStyle = "#061122";
  s.fillRect(0, 0, w, h);
  for (let i = 0; i < 2300; i++) {
    s.fillStyle = "rgba(195,222,255," + r() * 0.87 + ")";
    s.fillRect(r() * w, r() * h, r() * 1.7, r() * 1.6);
  }
  s.save();
  s.translate(w * 0.76, h * (w < h ? 0.21 : 0.24));
  s.rotate(-0.31);
  const R = h * (w < h ? 0.37 : 0.64);
  function rings(start: number) {
    for (let i = 0; i < 780; i++) {
      const d = R * (1.17 + r() * 2.2);
      s.strokeStyle =
        "rgba(243,203,159," + r() * (d > 2.65 * R ? 0.16 : 0.52) + ")";
      s.lineWidth = r() * 2.8;
      s.beginPath();
      s.ellipse(0, 0, d, d * 0.24, 0, start, start + pi);
      s.stroke();
    }
  }
  rings(pi);
  s.save();
  s.shadowBlur = 42;
  s.shadowColor = "#ffc880";
  s.fillStyle = "#f9c990";
  s.beginPath();
  s.arc(0, 0, R, 0, pi * 2);
  s.fill();
  s.clip();
  s.shadowBlur = 0;
  for (let i = -R; i < R; i += 0.8) {
    s.strokeStyle =
      "rgba(109,45,19," + (0.23 + 0.13 * Math.sin(i / 15) + r() * 0.17) + ")";
    s.lineWidth = 1.4;
    s.beginPath();
    s.moveTo(-R, i);
    s.quadraticCurveTo(0, i + R * 0.25, R, i);
    s.stroke();
  }
  const night = s.createRadialGradient(-R, -R * 0.3, 0, -R, -R * 0.3, 1.93 * R);
  night.addColorStop(0, "#fff6d8d0");
  night.addColorStop(0.44, "#4e353524");
  night.addColorStop(0.78, "#0c182bef");
  night.addColorStop(1, "#0b172b");
  s.fillStyle = night;
  s.fillRect(-R, -R, 2 * R, 2 * R);
  s.restore();
  rings(0);
  glow(s, -R, 0.1 * R, 0.2 * R, "#ffb461");
  s.restore();
}
export function screen(x: number, y: number, z: number) {
  const f =
    (h * (w < h ? 0.68 : 0.98)) /
    (Math.max(0, z) + (first ? 1 : w < h ? 19 : 14));
  return [
    w / 2 + (x - px * 0.89) * f,
    h * 0.425 - (y - py * 0.91 - (first ? 1.4 : 5)) * f,
  ];
}
let flash = [0, 0, 0, 0];
export function impact(x: number, y: number, z: number, size: number) {
  flash = [x, y, z, size];
}
function ship(
  img: HTMLCanvasElement,
  x: number,
  y: number,
  size: number,
  roll = 0,
) {
  c.save();
  c.translate(x, y);
  c.rotate(roll);
  c.drawImage(img, -size * 0.5, -size * 0.3, size, size * 0.6);
  c.restore();
}
export function draw(m: Mission, t: number, menu: boolean, nose: boolean) {
  px = m.x;
  py = m.y;
  first = nose;
  c.drawImage(sky, 0, 0, w, h);
  c.fillStyle = "rgba(2,7,18," + m.shade * 0.87 + ")";
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 340; i++) {
    let z = 530 - ((i * 28.44 + (menu ? t * 3 : m.distance)) % 530);
    const u = (i % 2 ? 1 : -1) * (45 + Math.abs(Math.sin(i * 42)) * 310);
    const [x, y] = screen(u, Math.cos(i) * 48 + u * 0.3, z);
    if (x < 0 || x > w || y < 0 || y > h) continue;
    c.fillStyle = i % 2 ? "#475568" : "#8592a4";
    let r = (h / (z + 10)) * (1.2 + Math.cos(i * 13));
    c.beginPath();
    c.arc(x, y, r, 0, 2 * pi);
    c.fill();
  }
  if (menu) {
    ship(ark, w * 0.8, h * 0.26, w * 0.37, -0.14);
    ship(
      cover,
      w * (w < h ? 0.52 : 0.74),
      h * (w < h ? 0.47 : 0.68) + Math.sin(t) * 5,
      Math.min(w * 0.93, h * 0.99),
      -0.19,
    );
  } else {
    for (let i = 0; i < m.ships; i++)
      ship(
        ark,
        w * (i % 2 ? 0.13 : 0.87) + Math.sin(t * 0.12 + i) * w * 0.11,
        h * (0.12 + i * 0.135),
        h * 0.37,
        i % 2 ? -0.18 : 0.2,
      );
    for (let a of m.wing.members) {
      const [x, y] = screen(a.x, a.y, -a.z);
      ship(hero, x, y, (6 * h) / (14 - a.z), a.vx * 0.12);
    }
    for (let b of m.bodies) {
      const [x, y] = screen(b.x, b.y, b.z),
        r = (4 * h) / (14 + b.z);
      if (b.kind === "drone") ship(enemy, x, y, 2 * r, Math.sin(t + b.id));
      else {
        c.beginPath();
        c.arc(x, y, r, 0, 2 * pi);
        c.strokeStyle = cyan;
        c.lineWidth = 2;
        if (b.kind === "gate") c.stroke();
        else {
          c.fillStyle = "#585f6b";
          c.fill();
        }
      }
    }
    const [x, y] = screen(m.x, m.y, 0);
    if (m.cool > 0.085) {
      let b = m.target();
      const [tx, ty] = screen(b?.x ?? m.x, b?.y ?? m.y, b?.z ?? 140);
      c.beginPath();
      c.moveTo(x, first ? h : y);
      c.lineTo(tx, ty);
      c.strokeStyle = cyan;
      c.stroke();
    }
    if (flash[3] > 1) {
      const [a, b] = screen(flash[0], flash[1], flash[2]);
      glow(c, a, b, flash[3] * 3, "#ff7b32");
      flash[3] *= 0.87;
    }
    if (!nose) ship(hero, x, y, Math.min(h * 0.42, w * 0.48), m.vx * 0.021);
  }
  return { calls: 0, triangles: 0 };
}
