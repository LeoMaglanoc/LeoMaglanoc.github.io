// Feed a fixed keyboard trace into the release bundle. No game state hooks.
import { chromium } from "playwright-core";
import { Mission, dt } from "../src/sim.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
fs.mkdirSync("results", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/google-chrome",
  args: [
    ...(process.env.LITE ? ["--disable-webgl"] : []),
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
  ],
});
try {
  const p = await browser.newPage({ viewport: { width: 640, height: 360 } });
  let errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (e) => {
    if (e.type() === "error") errors.push(e.text());
  });
  if (!process.env.URL)
    await p.route("http://127.0.0.1:4173/**", (r) => {
      let path = new URL(r.request().url()).pathname;
      return r.fulfill({
        path: "dist" + (path === "/" ? "/index.html" : path),
      });
    });
  await p.addInitScript(() => {
    window.requestAnimationFrame = (f) => {
      window.frame = f;
      return 1;
    };
  });
  await p.goto(process.env.URL || "http://127.0.0.1:4173/");
  await p.waitForSelector("#start:enabled");
  await p.evaluate(() => {
    window.frame(0);
    document.querySelector("#audio").click();
    document.querySelector("#start").click();
  });
  const m = new Mission(),
    trace = [];
  let acc = 0;
  for (let i = 0; i < 1921; i++) {
    let b = m.bodies[0],
      x = 0,
      y = 0;
    if (b) {
      let ex = (b.kind === "ice" ? (b.x < 0 ? 15 : -15) : b.x) - m.x,
        ey = b.y - m.y;
      x = Math.abs(ex) > 3 ? Math.sign(ex) : 0;
      y = Math.abs(ey) > 2.8 ? Math.sign(ey) : 0;
    }
    trace.push([x, y]);
    acc += 0.25;
    while (acc >= dt) {
      m.step(x, y, true, false);
      acc -= dt;
    }
  }
  console.log("Reference pilot", m.time, m.kills, m.hp, m.ships);
  assert(m.time >= 480);
  let previous = 0;
  for (const stop of [65, 460, 865, 1240, 1600, 1880, 1921]) {
    await p.evaluate(
      ({ previous, actions }) => {
        actions.forEach(([x, y], j) => {
          for (const [code, on] of Object.entries({
            KeyD: x > 0,
            KeyA: x < 0,
            KeyW: y > 0,
            KeyS: y < 0,
            Space: true,
          }))
            window.dispatchEvent(
              new KeyboardEvent(on ? "keydown" : "keyup", { code }),
            );
          window.frame((previous + j + 1) * 250);
        });
      },
      { previous, actions: trace.slice(previous, stop) },
    );
    previous = stop;
    await p.screenshot({
      timeout: 150000,
      path: "results/replay" + stop + ".jpg",
    });
    console.log("frame", stop);
  }
  assert.equal(await p.locator("#episode").textContent(), "JUMP COMPLETE");
  assert(
    (await p.locator("#story").textContent()).startsWith(
      m.ships + " transports  /  " + m.kills + " drones",
    ),
  );
  assert.deepEqual(errors, []);
  console.log("Replay matched");
} finally {
  await browser.close();
}
