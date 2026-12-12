import { chromium } from "playwright-core";
import fs from "node:fs";
import assert from "node:assert/strict";
fs.mkdirSync("results", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
    ...(process.env.LITE ? ["--disable-webgl"] : []),
  ],
});
try {
  for (const [width, height] of [
    [1366, 768],
    [360, 800],
    [800, 360],
    [412, 915],
    [915, 412],
    [1920, 1080],
  ]) {
    const mobile = width < 1000;
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
    });
    const errors = [];
    await p.addInitScript(() => {
      window.times = [];
      const frame = (t) => {
        window.times.push(t);
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.on("console", (e) => {
      if (e.type() === "error") {
        errors.push(e.text());
        console.log(e.text());
      }
    });
    if (process.env.LOCAL)
      await p.route("http://127.0.0.1:4173/**", (r) => {
        let path = new URL(r.request().url()).pathname;
        return r.fulfill({
          path: "dist" + (path === "/" ? "/index.html" : path),
        });
      });
    await p.goto(process.env.URL || "http://127.0.0.1:4173/");
    await p.waitForSelector("#start:enabled");
    assert.equal(
      (await p.locator("footer").innerText()).includes("LITE"),
      !!process.env.LITE,
    );
    await p.waitForTimeout(900);
    const snap = async (s) =>
      p.screenshot({ path: "results/" + width + s + ".jpg", quality: 90 });
    await snap("menu");
    const click = (selector) => (mobile ? p.tap(selector) : p.click(selector));
    await click("#guide");
    await click("#back");
    await click("#start");
    await p.waitForSelector("#pause");
    if (!mobile) {
      await p.keyboard.down("KeyD");
      await p.keyboard.down("Space");
    } else {
      await click("#boost");
      if (width > height) await click("#fire");
    }
    await p.waitForTimeout(1800);
    await snap("launch");
    if (!mobile) {
      await p.keyboard.up("KeyD");
      await p.keyboard.up("Space");
    }
    await click("#view");
    await click("#inspect");
    if (width === 360) {
      await p.setViewportSize({ width: 800, height: 360 });
      await p.waitForTimeout(300);
      await p.setViewportSize({ width, height });
    }
    await click("#pause");
    await p.waitForSelector("#start");
    await click("#start");
    await click("#view");
    await click("#inspect");
    if (width === 360) {
      await p.setViewportSize({ width: 800, height: 360 });
      await p.waitForTimeout(300);
      await p.setViewportSize({ width, height });
    }
    await p.waitForTimeout(4500);
    await snap("flight");
    await click("#pause");
    await click("#guide");
    await p.waitForSelector("#pause");
    const metrics = await p.evaluate(() => {
      let a = window.times
        .slice(1)
        .map((t, i) => t - window.times[i])
        .sort((a, b) => a - b);
      return {
        samples: a.length,
        p50: a[Math.floor(a.length * 0.5)],
        p95: a[Math.floor(a.length * 0.95)],
        heap: performance.memory?.usedJSHeapSize,
      };
    });
    assert(metrics.samples > 4);
    fs.writeFileSync("results/" + width + ".json", JSON.stringify(metrics));
    assert.deepEqual(errors, []);
    console.log(width, "passed");
    await p.close();
  }
} finally {
  await browser.close();
}
