import { Mission } from "../src/sim.ts";
import assert from "node:assert/strict";
for (const pilot of [false, true, true]) {
  const m = new Mission(),
    seen = new Set();
  while (!m.done) {
    seen.add(m.phase);
    const b = m.bodies[0];
    let x = 0,
      y = 0;
    if (pilot && b) {
      let avoid = b.kind === "ice";
      x = ((avoid ? (b.x < 0 ? 15 : -15) : b.x) - m.x) * 0.24;
      y = (b.y - m.y) * 0.24;
    }
    m.step(x, y, pilot, false);
  }
  console.log(m.time, m.kills, m.hp, m.ships, m.gates);
  assert.equal(m.time >= 480, pilot);
  if (pilot) assert.equal(seen.size, 6);
}
