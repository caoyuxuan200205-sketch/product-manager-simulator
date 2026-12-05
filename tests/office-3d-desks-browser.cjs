const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const config = require('../dist/office-3d-floor.js'), out = path.resolve(__dirname, '../.shots/office-3d-desks'); fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1050 } }), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(desks => { if (!localStorage.getItem('paired-test')) { localStorage.setItem('pm-office-3d-floor3-layout-v1', JSON.stringify({ version: 1, desks })); localStorage.setItem('paired-test', 'yes'); } }, config.previousDesks);
    await page.goto('http://127.0.0.1:8765/dist/office-3d.html?v=desks-2');
    await page.waitForFunction(() => window.Office3DStudy?.life()); await page.locator('#life-auto').uncheck();
    assert.deepEqual(await page.evaluate(() => Office3DStudy.snapshot().layout), config.desks, 'untouched old defaults migrate to touching pairs');
    await page.evaluate(() => Office3DStudy.advance(40));
    assert.ok((await page.evaluate(() => Office3DStudy.life())).actors.every(a => a.state === 'working'));
    await page.locator('[data-group="A"]').click(); await page.locator('#focus-desk').click();
    await page.screenshot({ path: path.join(out, 'paired-desks.png') });
    await page.locator('[data-desk="A03"]').click(); await page.locator('#mode-edit').click();
    const original = config.desks.find(d => d.id === 'A03');
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
    const source = await page.evaluate(d => Office3DStudy.project(d.x + .9, .83, d.z + .5 - .32), original);
    const target = await page.evaluate(d => Office3DStudy.project(d.x + .9, .83, d.z + .1 - .32), original);
    await page.mouse.move(source.x, source.y); await page.mouse.down(); await page.mouse.move(target.x, target.y, { steps: 12 }); await page.mouse.up();
    let s = await page.evaluate(() => Office3DStudy.snapshot());
    assert.equal(s.selected, 'A03'); assert.ok(Math.abs(s.draft[2].z - original.z) < 1e-7, 'pointer drag snaps precisely to the tabletop edge');
    assert.equal(s.validation.ok, true); assert.match(await page.locator('#placement-status').textContent(), /已贴合 A01/);
    await page.keyboard.press('ArrowUp'); assert.equal(await page.locator('#apply').isDisabled(), true, 'actual overlap cannot be applied');
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.locator('#join-desk').click();
    s = await page.evaluate(() => Office3DStudy.snapshot()); assert.ok(Math.abs(s.draft[2].z - original.z) < 1e-7);
    await page.screenshot({ path: path.join(out, 'snapping.png') });
    await page.locator('#apply').click(); const saved = await page.evaluate(() => Office3DStudy.snapshot().layout);
    await page.reload(); await page.waitForFunction(() => window.Office3DStudy?.life());
    assert.deepEqual(await page.evaluate(() => Office3DStudy.snapshot().layout), saved);
    assert.deepEqual(errors, []); console.log(JSON.stringify({ ok: true, checks: ['old-default migration', 'paired seating', 'pointer magnet', 'overlap rejection', 'join button', 'save/reload'], screenshots: out }));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
