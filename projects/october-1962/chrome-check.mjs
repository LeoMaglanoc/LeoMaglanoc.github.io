import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE ?? "playwright-core");
const base = process.env.DEMO_ORIGIN ?? "http://127.0.0.1:8080";
const screenshotDir = resolve(process.env.SCREENSHOT_DIR ?? "october-1962-screenshots");
await mkdir(screenshotDir, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", executablePath: process.env.CHROME_EXECUTABLE });
try {
  for (const [view, width, height, mobile] of [
    ["desktop", 1440, 900, false],
    ["phone-portrait", 390, 844, true],
    ["phone-landscape", 844, 390, true],
  ]) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: mobile, isMobile: mobile, deviceScaleFactor: mobile ? 2 : 1 });
    try {
      const page = await context.newPage();
      const pageErrors = [];
      page.on("pageerror", (error) => pageErrors.push(error.message));
      assert.equal((await page.goto(base + "/assets/interactive/october-1962/")).status(), 200);
      await page.getByRole("heading", { name: "The private bargain" }).waitFor();
      assert.equal(await page.locator("#solution").isVisible(), false);
      await page.getByRole("radio", { name: /Private Turkey commitment/ }).check();
      await page.getByLabel("Your prediction for Moscow").selectOption("accept");
      await page.getByRole("button", { name: "Run this move" }).click();
      assert.match(await page.locator("#result").innerText(), /Moscow accepts.*prediction matches/);
      assert.match(await page.locator("#equilibrium").innerText(), /Equilibrium offer · Private Turkey commitment/);
      assert.match(await page.locator("#inequality").innerText(), /= 0.5/);

      // Real keyboard interaction with the native slider.
      const credibility = page.getByRole("slider", { name: /Private assurance credibility/ });
      await credibility.press("Home");
      assert.match(await page.locator("#equilibrium").innerText(), /No agreement this round/);
      assert.match(await page.locator("#result").innerText(), /Moscow rejects/);
      const publicCost = page.getByRole("slider", { name: /Cost of a public concession/ });
      await publicCost.press("Home");
      assert.match(await page.locator("#equilibrium").innerText(), /Public Turkey commitment/);
      await page.getByRole("slider", { name: /Moscow’s payoff from waiting/ }).press("Home");
      assert.match(await page.locator("#equilibrium").innerText(), /Non-invasion pledge/);
      await page.getByRole("button", { name: "Reset assumptions" }).click();
      assert.match(await page.locator("#equilibrium").innerText(), /Private Turkey commitment/);

      await page.getByRole("radio", { name: /Make no offer/ }).check();
      assert.equal(await page.getByLabel("Your prediction for Moscow").isDisabled(), true);
      await page.getByRole("button", { name: "Run this move" }).click();
      assert.match(await page.locator("#result").innerText(), /standoff continues/);
      await page.getByText("What happened in October 1962", { exact: true }).click();
      await page.getByRole("link", { name: "Read Khrushchev’s private letter ↗" }).waitFor();
      assert.deepEqual(pageErrors, []);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      await page.screenshot({ path: resolve(screenshotDir, view + ".png"), fullPage: true });
      console.log(`Chrome ${view} (${width} × ${height}): passed`);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
