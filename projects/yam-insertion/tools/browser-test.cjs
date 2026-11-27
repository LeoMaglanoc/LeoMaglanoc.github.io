const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const url = process.env.INSERTION_URL || 'http://127.0.0.1:8765/assets/interactive/yam-insertion/?debug=1';
const reports = process.env.INSERTION_REPORT || '/tmp/yam-insertion-browser.json';
const screenshots = process.env.INSERTION_SCREENSHOTS;
const disableWebGL = process.env.INSERTION_DISABLE_WEBGL === '1';
const sizes = [
  ['desktop', 1440, 900, false],
  ['portrait', 390, 844, true],
  ['landscape', 844, 390, true],
];

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader',
      '--use-gl=angle', '--use-angle=swiftshader', ...(disableWebGL ? ['--disable-webgl'] : [])],
  });
  const report = { browser: browser.version(), disableWebGL, sizes: {} };
  try {
    for (const [name, width, height, mobile] of sizes) {
      const page = await browser.newPage({
        viewport: { width, height }, deviceScaleFactor: mobile ? 2 : 1,
        isMobile: mobile, hasTouch: mobile,
      });
      const errors = [];
      const warnings = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => {
        if (message.type() !== 'error') return;
        const text = message.text();
        if (text.includes('LogEarlyWarning] Unknown CPU vendor')) warnings.push('ONNX Runtime reported unknown CPU vendor');
        else errors.push(text);
      });
      page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
      await page.goto(url);
      const app = process.env.INSERTION_IFRAME ? page.frameLocator('iframe.demo-frame') : page;
      try {
        await app.locator('#run:enabled').waitFor({ timeout: 30000 });
      } catch (error) {
        throw Error(`${name}: ${await app.locator('body').innerText()} ${errors.join(', ')}`, { cause: error });
      }
      const body = app.locator('body');
      const canvas = await app.locator('canvas').boundingBox();
      const controls = await body.evaluate(node => {
        const footer = node.querySelector('footer').getBoundingClientRect();
        return { inViewport: footer.bottom <= innerHeight && node.scrollWidth <= innerWidth,
          canvasPixels: node.querySelector('canvas').width };
      });
      const canvasLabel = await app.locator('canvas').getAttribute('aria-label');
      assert.equal(canvasLabel.includes('cross-section'), disableWebGL);
      assert(controls.inViewport && controls.canvasPixels > 0 && canvas.height >= 85);
      const parity = await body.evaluate(() => window.insertion.parity);
      assert(parity.maxActionError < 2e-5 && parity.maxTargetError < 2e-6);

      await app.locator('#offset').selectOption('centered');
      await app.locator('#method').selectOption('ppo');
      const nativeObs = await body.evaluate(() => window.insertion.fixtures.golden[0].obs);
      const browserObs = await body.evaluate(() => window.insertion.observe());
      assert(Math.max(...browserObs.map((value, i) => Math.abs(value - nativeObs[i]))) < 2e-5);
      await app.locator('#run').click();
      await app.locator('#pause').click();
      const pausedAt = await body.evaluate(() => window.insertion.tick);
      await new Promise(resolve => setTimeout(resolve, 150));
      assert.equal(await body.evaluate(() => window.insertion.tick), pausedAt);
      await app.locator('#pause').click();
      await app.locator('#status[data-outcome="Seated"]').waitFor({ timeout: 15000 });
      const centered = await body.evaluate(() => {
        const s = window.insertion;
        return { tick: s.tick, depth_mm: 1000 * s.depth, peak_load_n: s.peak };
      });
      const expected = await body.evaluate(() => window.insertion.fixtures.cases.centered.ppo);
      assert.equal(centered.tick, expected.ticks);
      assert(Math.abs(centered.depth_mm - expected.depth_mm) < .02);

      await app.locator('#reset').click();
      assert.equal(await body.evaluate(() => window.insertion.tick), 0);
      await app.locator('#offset').selectOption('edge');
      await app.locator('#method').selectOption('straight');
      await app.locator('#run').click();
      await app.locator('#status[data-outcome="Timed out"]').waitFor({ timeout: 35000 });
      const jam = await body.evaluate(() => {
        const s = window.insertion;
        return { tick: s.tick, depth_mm: 1000 * s.depth, peak_load_n: s.peak };
      });
      assert.equal(jam.tick, 150);
      assert(jam.peak_load_n > 1 && jam.depth_mm < 1);

      await app.locator('#offset').selectOption('offset');
      await app.locator('#method').selectOption('spiral');
      await app.locator('#run').click();
      await app.locator('#status[data-outcome="Seated"]').waitFor({ timeout: 25000 });
      const spiral = await body.evaluate(() => ({ tick: window.insertion.tick, depth_mm: 1000 * window.insertion.depth }));
      const expectedSpiral = await body.evaluate(() => window.insertion.fixtures.cases.offset.spiral);
      assert(Math.abs(spiral.tick - expectedSpiral.ticks) <= 1);

      let recovery = null;
      if (await app.locator('#offset option[value="recovery"]').count()) {
        await app.locator('#offset').selectOption('recovery');
        await app.locator('#method').selectOption('ppo');
        await app.locator('#run').click();
        await app.locator('#status[data-outcome="Seated"]').waitFor({ timeout: 15000 });
        recovery = await body.evaluate(() => ({
          tick: window.insertion.tick, depth_mm: 1000 * window.insertion.depth,
          peak_load_n: window.insertion.peak,
        }));
        const expectedRecovery = await body.evaluate(() => window.insertion.fixtures.cases.recovery.ppo);
        assert.equal(recovery.tick, expectedRecovery.ticks);
        assert(Math.abs(recovery.depth_mm - expectedRecovery.depth_mm) < .02);
      }

      assert.deepEqual(errors, []);
      if (screenshots) {
        fs.mkdirSync(screenshots, { recursive: true });
        await page.screenshot({ path: path.join(screenshots, `${name}.png`) });
      }
      report.sizes[name] = { viewport: [width, height], parity, centered, jam, spiral, recovery, warnings, errors };
      await page.close();
    }
    fs.writeFileSync(reports, JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
