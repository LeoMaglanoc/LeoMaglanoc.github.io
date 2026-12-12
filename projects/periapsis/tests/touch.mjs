import { chromium } from "playwright-core";
import fs from "node:fs";
import assert from "node:assert/strict";
fs.mkdirSync("results", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/google-chrome",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 915, height: 412 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  if (!process.env.URL)
    await p.route("http://127.0.0.1:4173/**", (r) => {
      let path = new URL(r.request().url()).pathname;
      return r.fulfill({
        path: "dist" + (path === "/" ? "/index.html" : path),
      });
    });
  await p.goto(process.env.URL || "http://127.0.0.1:4173/");
  await p.waitForSelector("#start:enabled");
  await p.tap("#start");
  await p.tap("#inspect");
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, touchPoints) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  const box = await p.locator("#fire").boundingBox();
  const fire = { id: 2, x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await touch("touchStart", [{ id: 1, x: 106, y: 259 }]);
  await touch("touchStart", [{ id: 1, x: 106, y: 259 }, fire]);
  await touch("touchMove", [{ id: 1, x: 159, y: 220 }, fire]);
  await p.waitForTimeout(1200);
  await p.screenshot({ path: "results/multitouch.jpg" });
  await touch("touchEnd", []);
  await p.setViewportSize({ width: 412, height: 915 });
  assert(await p.locator("#fire").isHidden());
  await p.tap("#pause");
  await p.tap("#start");
  await p.waitForTimeout(500);
  assert(await p.locator("#pause").isVisible());
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
