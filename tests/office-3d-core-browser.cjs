const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out = path.resolve(__dirname, '../.shots/office-3d-core'); fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1050 } }), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(process.env.OFFICE_TEST_URL || 'http://127.0.0.1:8765/dist/office-3d.html?v=core-3');
    await page.waitForFunction(() => window.Office3DStudy?.life());
    await page.locator('#life-auto').uncheck();
    const until = async (state, index = 0) => {
      const result = await page.evaluate(({ state, index }) => {
        for (let i = 0; i < 1800; i++) {
          Office3DStudy.advance(.1); const s = Office3DStudy.life();
          if (state === 'all' ? s.actors.every(a => a.state === 'working') : s.actors[index].state === state) return s;
        }
        throw Error(JSON.stringify(Office3DStudy.life()));
      }, { state, index });
      return result;
    };
    await until('all');
    const original = await page.evaluate(() => Office3DStudy.snapshot());
    assert.deepEqual(original.core, { restrooms: 2, cubicles: 6, sinks: 4, lifts: 3, stairs: true });
    assert.equal(original.validation.ok, true);
    await page.screenshot({ path: path.join(out, 'overview.png') });
    for (const zone of ['restroom', 'mensRoom', 'womensRoom', 'stairs', 'elevator']) {
      await page.locator(`[data-zone="${zone}"]`).click();
      await page.screenshot({ path: path.join(out, `${zone}.png`) });
      const camera = await page.evaluate(() => Office3DStudy.snapshot().camera);
      camera.rotation.forEach((v, i) => assert.ok(Math.abs(v - original.camera.rotation[i]) < 1e-10));
    }
    for (const index of [0, 1]) {
      await page.locator('#life-person').selectOption(String(index));
      await page.locator('[data-action="restroom"]').click();
      await page.locator(`[data-zone="${index ? 'womensRoom' : 'mensRoom'}"]`).click();
      const entered = await until('openingStall', index);
      assert.equal(entered.actors[index].hidden, false); assert.equal(entered.actors[index].inRestroom, true);
      assert.ok(entered.actors[index].position.z < -12);
      await page.screenshot({ path: path.join(out, `inside-${index}.png`) });
      const used = await until('using', index); assert.equal(used.actors[index].hidden, true);
      const washing = await until('washing', index); assert.equal(washing.actors[index].hidden, false);
      assert.equal(await page.locator('#life-focus').isDisabled(), false);
      await page.screenshot({ path: path.join(out, `washing-${index}.png`) });
      const returned = await until('working', index);
      assert.equal(returned.actors[index].inRestroom, false);
      assert.ok(Object.values(returned.doors).every(v => v === 0));
    }
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ ok: true, screenshots: out }));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
