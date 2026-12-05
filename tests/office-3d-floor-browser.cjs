const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const shots = path.resolve(__dirname, '../.shots/office-3d-floor'); fs.mkdirSync(shots, { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: 1 });
    const errors = [], failed = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
    await page.goto(process.env.OFFICE_TEST_URL || 'http://127.0.0.1:8765/dist/office-3d.html?life=off');
    await page.waitForFunction(() => window.Office3DStudy?.snapshot().ready, { timeout: 30000 });
    const initial = await page.evaluate(() => Office3DStudy.snapshot());
    assert.equal(initial.floor, 'floor3'); assert.equal(initial.layout.length, 28); assert.equal(initial.renderedDeskCount, 28);
    assert.equal(initial.validation.ok, true); assert.equal(initial.storageKey, 'pm-office-3d-floor3-layout-v1');
    await page.evaluate(() => Office3DStudy.advance(12));
    const seated = await page.evaluate(() => Office3DStudy.snapshot().actors);
    assert.ok(seated.every(a => a.state === 'working' && a.chairVisible), JSON.stringify(seated));
    await page.screenshot({ path: path.join(shots, 'overview.png') });
    assert.equal(await page.locator('[data-group]').count(), 7);
    for (const zone of ['meeting', 'pantry', 'lounge', 'elevator']) {
      await page.locator(`[data-zone="${zone}"]`).click();
      await page.screenshot({ path: path.join(shots, `${zone}.png`) });
    }
    await page.locator('[data-group="G"]').click();
    assert.equal(await page.locator('[data-desk]').count(), 4);
    await page.locator('[data-desk="G04"]').click(); await page.locator('#focus-desk').click();
    assert.equal(await page.evaluate(() => Office3DStudy.snapshot().selected), 'G04');
    const rotation = await page.evaluate(() => Office3DStudy.snapshot().camera.rotation);
    rotation.forEach((v, i) => assert.ok(Math.abs(v - initial.camera.rotation[i]) < 1e-9));
    await page.locator('#mode-edit').click(); await page.keyboard.press('ArrowDown');
    assert.equal((await page.evaluate(() => Office3DStudy.snapshot())).validation.ok, true);
    await page.locator('#cancel').click(); assert.deepEqual(await page.evaluate(() => Office3DStudy.snapshot().layout), initial.layout);
    await page.locator('#mode-edit').click(); await page.keyboard.press('ArrowDown'); await page.locator('#apply').click();
    const saved = await page.evaluate(() => Office3DStudy.snapshot().layout);
    assert.notDeepEqual(saved, initial.layout);
    await page.evaluate(() => localStorage.setItem('pm-office-3d-study-layout-v1', 'study-sentinel'));
    await page.reload(); await page.waitForFunction(() => window.Office3DStudy?.snapshot().ready);
    assert.deepEqual(await page.evaluate(() => Office3DStudy.snapshot().layout), saved);
    assert.equal(await page.evaluate(() => localStorage.getItem('pm-office-3d-study-layout-v1')), 'study-sentinel');
    await page.locator('#demo').click();
    const phases = new Set();
    for (let i = 0; i < 200; i++) {
      const s = await page.evaluate(() => { Office3DStudy.advance(.5); return Office3DStudy.snapshot(); });
      s.actors.forEach(a => phases.add(a.state));
      assert.ok(s.actors.every(a => a.chairVisible));
      const blocked = await page.evaluate(() => {
        const s = Office3DStudy.snapshot();
        return s.actors.filter(a => ['moving', 'coffee', 'glass', 'deskBack', 'waiting'].includes(a.state) && !Office3DLayout.walkable(a.position, s.layout));
      });
      assert.deepEqual(blocked, [], 'actors avoid the expanded furniture and glass walls');
    }
    for (const phase of ['glass', 'coffee', 'working']) assert.ok(phases.has(phase), phase);
    await page.locator('#fit').click();
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.screenshot({ path: path.join(shots, 'mobile.png'), fullPage: true });
    assert.deepEqual(errors, []); assert.deepEqual(failed, []);
    console.log(JSON.stringify({ ok: true, drawCalls: initial.drawCalls, phases: [...phases], screenshots: shots }));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
