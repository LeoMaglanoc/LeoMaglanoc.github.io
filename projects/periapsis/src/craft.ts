import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { random } from "./sim.ts";
const alloy = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.48,
  metalness: 0.27,
  side: T.DoubleSide,
});
export function construct(carrier = false, enemy = false) {
  const parts: T.BufferGeometry[] = [],
    r = random(carrier ? 454 : 53);
  const bone = enemy ? 0x474456 : 0xe5e4d7,
    dark = 0x202935,
    gray = 0x697786,
    red = enemy ? 0xff5b22 : 0xea4719;
  function add(
    g: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    roll = 0,
    pitch = 0,
  ) {
    const a = g.index ? g.toNonIndexed() : g;
    a.deleteAttribute("uv");
    a.rotateX(pitch);
    a.rotateZ(roll);
    a.translate(x, y, z);
    a.computeVertexNormals();
    let col = new T.Color(c),
      v = [];
    for (let i = 0; i < a.attributes.position.count; i++)
      v.push(col.r, col.g, col.b);
    a.setAttribute("color", new T.Float32BufferAttribute(v, 3));
    parts.push(a);
  }
  function box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    roll = 0,
    pitch = 0,
  ) {
    add(new T.BoxGeometry(w, h, l), c, x, y, z, roll, pitch);
  }
  function shell(c: number, x: number, y: number, rows: number[][], roll = 0) {
    const points: number[] = [];
    const point = (i: number, j: number) => {
      const [z, w, h, o = 0] = rows[i],
        a = ((j + 0.5) * Math.PI) / 4;
      points.push(w * Math.cos(a), o + h * Math.sin(a), z);
    };
    for (let i = 1; i < rows.length; i++)
      for (let j = 0; j < 8; j++) {
        point(i - 1, j);
        point(i - 1, j + 1);
        point(i, j);
        point(i, j);
        point(i - 1, j + 1);
        point(i, j + 1);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    add(g, c, x, y, 0, roll);
  }
  if (carrier) {
    shell(gray, 0, 0, [
      [-42, 0, 0],
      [-41, 4, 3],
      [-25, 7, 5],
      [21, 7, 5],
      [35, 4, 3],
      [35.1, 0, 0],
    ]);
    for (let s of [-1, 1]) {
      for (let i = 0; i < 17; i++) {
        const z = i * 4 - 33,
          w = 6 - Math.max(0, Math.abs(z) - 21) * 0.17;
        box(
          i === 4 || i === 14 ? red : bone,
          s * w,
          0.6,
          z,
          3.8,
          4 + r(),
          3.83,
        );
        box(dark, s * w, 0, z, 4.2, 1.5, 3.94);
        box(gray, s * 2.5, 4, z, 4.7, r() * 2, 3.8);
        for (let j = 0; j < 19; j++)
          box(
            r() > 0.6 ? gray : dark,
            s * (w + 1.93),
            r() * 3 - 1,
            z + r() * 4 - 2,
            r(),
            r() * 0.5,
            0.1 + r(),
          );
      }
      box(gray, s * 2, 6, 16, 3, 7, 9);
      box(bone, s * 2, 10, 16, 4, 2, 12);
      for (let i = 0; i < 8; i++)
        box(gray, s * r() * 3, 11, 13 + r() * 6, 0.1, r() * 9, 0.1);
    }
  } else {
    shell(bone, 0, 0, [
      [-5, 0, 0],
      [-4.7, 0.29, 0.2],
      [-1.2, 0.92, 0.6],
      [1.6, 1, 0.6],
      [2.5, 0.75, 0.44],
      [2.51, 0, 0],
    ]);
    shell(0x14293d, 0, 0.4, [
      [-3, 0, 0],
      [-1.55, 0.52, 0.57],
      [-0.55, 0.55, 0.69],
      [0.35, 0.49, 0.5],
      [1, 0, 0],
    ]);
    for (const s of [-1, 1]) {
      const shape = new T.Shape();
      shape.moveTo(0.45, -2.6);
      shape.lineTo(4.9, 1.55);
      shape.lineTo(4.9, 2.24);
      shape.lineTo(1, 1.65);
      const wing = new T.ExtrudeGeometry(shape, {
        depth: 0.13,
        bevelSize: 0.038,
        bevelThickness: 0.03,
        bevelSegments: 1,
      })
        .rotateX(Math.PI / 2)
        .scale(s, 1, 1);
      add(wing, bone, 0, 0, 0, s * 0.06);
      for (let j = 0; j < 7; j++) {
        const u = j * 0.39;
        box(
          j === 4 || j === 5 ? red : gray,
          s * (2 + u),
          0.136 + 0.023 * j,
          0.6 + u * 0.48,
          0.36,
          0.045,
          2.11 - u * 0.77,
        );
      }
      box(dark, 4.74 * s, 0.26, 1.46, 0.16, 0.19, 2.04);
      box(red, 4.74 * s, 0.26, 1.28, 0.19, 0.22, 0.52);
      shell(gray, s * 1.47, 0.05, [
        [-2.65, 0, 0],
        [-2.5, 0.48, 0.43],
        [0.6, 0.64, 0.59],
        [2.15, 0.59, 0.56],
        [2.2, 0, 0],
      ]);
      for (let j = 0; j < 9; j++) {
        const z = 1.35 + j * 0.16;
        add(
          new T.CylinderGeometry(0.52 - j * 0.012, 0.54 - j * 0.012, 0.16, 12),
          j % 3 === 0 ? gray : dark,
          s * 1.47,
          0.08,
          z,
          0,
          Math.PI / 2,
        );
      }
      for (let j = 0; j < 5; j++)
        box(
          j === 1 ? red : bone,
          s * 1.47,
          0.51,
          j * 0.68 - 1.82,
          0.77,
          0.15,
          0.65,
        );
      for (let j = 0; j < 12; j++)
        box(dark, s * 1.45, 0.611, 0.36 + j * 0.076, 0.53, 0.06, 0.044);
      box(gray, s * 1.96, 0.79, 1.71, 0.135, 1.79, 1.24, -s * 0.52, 0.31);
      box(red, s * 2.32, 1.44, 1.95, 0.15, 0.35, 1.23, -s * 0.52, 0.31);
      for (let j = 0; j < 16; j++)
        box(
          r() > 0.5 ? gray : dark,
          s * (0.63 + r() * 0.4),
          0.48,
          r() * 3 - 1,
          0.095,
          0.15,
          0.28,
        );
    }
    for (let i = 0; i < 9; i++)
      box(dark, 0, 0.59, 1 + i * 0.12, 0.72, 0.08, 0.08);
  }
  return new T.Mesh(mergeGeometries(parts), alloy);
}
