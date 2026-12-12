export function random(seed: number) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export const chapters = [
  [0, "Departure", "Clear the flight deck"],
  [10, "First contact", "Line up with red drones and fire"],
  [112, "Ice belt", "Dodge ice • fly through cyan rings to repair"],
  [212, "Umbra", "Track the drones by their heat signatures"],
  [305, "Lifeline", "Intercept drones before they reach the convoy"],
  [440, "Homebound", "Follow the cyan gates back to the carrier"],
] as const;
export const clamp = (a: number, b = -1, c = 1) => Math.min(c, Math.max(b, a));
export const dt = 1 / 60;
export type Body = {
  x: number;
  y: number;
  z: number;
  kind: "ice" | "drone" | "gate";
  hp: number;
  id: number;
  tx: number;
  ty: number;
};
export class Mission {
  wing = new Wing();
  seed = 5481;
  r = random(this.seed);
  time = 0;
  distance = 0;
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  hp = 100;
  ships = 5;
  kills = 0;
  gates = 0;
  charge = 100;
  cool = 0;
  next = 11;
  serial = 0;
  flash = 0;
  boost = false;
  done = false;
  bodies: Body[] = [];
  hit = (b: Body) => {};
  sound = (s: string) => {};
  get phase() {
    return chapters.filter((c) => this.time >= c[0]).length - 1;
  }
  get shade() {
    return clamp(
      Math.min((this.time - 204) / 12, (321 - this.time) / 18),
      0,
      1,
    );
  }
  target() {
    return this.bodies
      .filter(
        (b) =>
          b.kind === "drone" &&
          b.z > 1 &&
          Math.hypot(b.x - this.x, b.y - this.y) < 4 + b.z * 0.038,
      )
      .sort((a, b) => a.z - b.z)[0];
  }
  step(dx: number, dy: number, fire: boolean, boost: boolean) {
    if (this.done) return;
    this.wing.step(this.time);
    this.time += dt;
    this.cool -= dt;
    this.flash = Math.max(0, this.flash - dt);
    this.boost = boost && this.charge > 0;
    this.charge = clamp(
      this.charge + dt * (this.boost ? -28 : boost ? 0 : 14),
      0,
      100,
    );
    const v = (this.boost ? 65 : 38) * clamp(this.time / 4, 0, 1);
    this.distance += v * dt;
    this.vx += (clamp(dx) * 25 - this.vx) * 0.11;
    this.vy += (clamp(dy) * 22 - this.vy) * 0.11;
    this.x = clamp(this.x + this.vx * dt, -25, 25);
    this.y = clamp(this.y + this.vy * dt, -16, 16);
    const p = this.phase;
    if (this.time > this.next && this.time < 470) {
      const gate = p === 5 || this.serial % 5 === 3;
      const kind = gate
        ? "gate"
        : p === 2 || this.r() < (p === 4 ? 0.09 : 0.18)
          ? "ice"
          : "drone";
      const x = this.r() * 40 - 20,
        y = this.r() * 26 - 13;
      this.bodies.push({
        id: this.serial++,
        kind,
        x,
        y,
        z: 245,
        hp: p === 4 ? 3 : 2,
        tx: x,
        ty: y,
      });
      this.next +=
        (p === 2 ? 1.45 : p === 4 ? 2.45 : p === 5 ? 4 : 3.1) + this.r();
    }
    if (fire && this.cool <= 0) {
      this.cool = 0.17;
      this.sound("pulse");
      const b = this.target();
      if (b) {
        this.hit(b);
        if (--b.hp <= 0) {
          this.kills++;
          this.sound("burst");
        }
      }
    }
    for (const b of this.bodies) {
      if (b.hp <= 0) continue;
      b.z -= v * dt;
      if (b.kind === "drone") {
        b.x = b.tx + Math.sin(this.time * 1.35 + b.id) * 3;
        b.y = b.ty + Math.cos(this.time + b.id) * 2;
      }
      if (b.z <= 0) {
        const near = Math.hypot(b.x - this.x, b.y - this.y);
        if (b.kind === "gate") {
          if (near < 5) {
            this.gates++;
            this.hp = Math.min(100, this.hp + 22);
            this.sound("ring");
          }
        } else if (
          near < (b.kind === "ice" ? 4.2 : 3) ||
          (b.kind === "drone" && p !== 4)
        ) {
          this.hp -= b.kind === "ice" ? 24 : 7;
          this.flash = 0.38;
          this.sound("hurt");
        } else if (b.kind === "drone" && p === 4) {
          this.damage++;
          if (this.damage % 4 === 0) this.ships--;
          this.flash = 0.2;
          this.sound("hurt");
        }
      }
    }
    this.bodies = this.bodies.filter((b) => b.z > 0 && b.hp > 0);
    this.done = this.time >= 480 || this.hp <= 0 || this.ships === 0;
  }
  damage = 0;
}

// Escort autopilot. Track moving slots and repel neighbors inside a local bubble.
export class Wing {
  members = Array.from({ length: 22 }, (_, i) => ({
    x: (i % 2 ? 1 : -1) * (29 + i * 3),
    y: ((i % 4) - 2) * 10,
    z: -35 - ((i * 67) % 280),
    vx: 0,
    vy: 0,
    vz: 0,
  }));
  step(t: number) {
    for (const [i, a] of this.members.entries()) {
      const side = i % 2 ? 1 : -1,
        phase = i * 1.7 + t * 0.22;
      let ax = side * (36 + i * 3 + Math.cos(phase) * 22) - a.x,
        ay = Math.sin(phase * 0.84) * 24 - a.y;
      let az = -135 + Math.sin(phase * 0.83) * 120 - a.z;
      for (const b of this.members) {
        const x = a.x - b.x,
          y = a.y - b.y,
          z = a.z - b.z,
          d = x * x + y * y + z * z;
        if (d > 0 && d < 256) {
          const f = (256 - d) / (d + 4);
          ax += x * f;
          ay += y * f;
          az += z * f;
        }
      }
      a.vx += (ax * 0.6 - a.vx) * dt * 2;
      a.vy += (ay * 0.6 - a.vy) * dt * 2;
      a.vz += (az * 0.6 - a.vz) * dt * 2;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.z += a.vz * dt;
    }
  }
}
