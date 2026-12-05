const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out = path.resolve(__dirname, '../.shots/office-3d-life'); fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1050 } }), errors = [], failed = [];
    page.on('pageerror', e => errors.push(e.message)); page.on('response', r => { if (r.status() >= 400) failed.push(r.url()); });
    await page.goto(process.env.OFFICE_TEST_URL || 'http://127.0.0.1:8765/dist/office-3d.html');
    await page.waitForFunction(() => window.Office3DStudy?.life(), { timeout: 30000 });
    await page.locator('#life-auto').uncheck();
    const stepUntil = async (state, index = 0, seconds = 160) => {
      const result = await page.evaluate(({ state, index, seconds }) => {
        for (let i = 0; i < seconds * 10; i++) { Office3DStudy.advance(.1); const s = Office3DStudy.life(); if (state === 'allWorking' ? s.actors.every(a => a.state === 'working') : s.actors[index].state === state) return s; }
        return Office3DStudy.life();
      }, { state, index, seconds });
      assert.ok(state === 'allWorking' ? result.actors.every(a => a.state === 'working') : result.actors[index].state === state, JSON.stringify(result)); return result;
    };
    await page.locator('[data-zone="elevator"]').click();
    await stepUntil('exiting'); await page.screenshot({ path: path.join(out, 'arrival.png') });
    await stepUntil('allWorking');
    assert.equal((await page.evaluate(() => Office3DStudy.life())).actors.length, 8);
    await page.locator('#fit').click(); await page.screenshot({ path: path.join(out, 'overview.png') });
    await page.locator('[data-action="water"]').click(); await stepUntil('drinking');
    await page.locator('[data-zone="pantry"]').click(); await page.screenshot({ path: path.join(out, 'water.png') });
    await stepUntil('working');
    await page.locator('[data-action="restroom"]').click(); await stepUntil('opening');
    await page.evaluate(() => Office3DStudy.advance(.3)); await page.locator('[data-zone="restroom"]').click();
    await page.screenshot({ path: path.join(out, 'restroom-door.png') });
    const wc = await stepUntil('using'); assert.equal(wc.actors[0].hidden, true); assert.equal(wc.doors.mensRoom, 0);
    assert.equal(await page.locator('#life-focus').isDisabled(), true);
    await page.locator('[data-action="return"]').click(); await stepUntil('working');
    await page.locator('#life-meeting').click(); await stepUntil('meeting');
    const allMeeting = await page.evaluate(() => { for (let i = 0; i < 1200; i++) { Office3DStudy.advance(.1); if (Office3DStudy.life().actors.slice(0, 3).every(a => a.state === 'meeting')) return true; } return false; });
    assert.equal(allMeeting, true);
    await page.locator('[data-zone="meeting"]').click(); await page.screenshot({ path: path.join(out, 'meeting.png') });
    await stepUntil('allWorking');
    for (const [action, state] of [['lounge', 'resting'], ['printer', 'printing'], ['reception', 'receiving'], ['stroll', 'strolling'], ['eat', 'eating']]) {
      await page.locator(`[data-action="${action}"]`).click(); const s = await stepUntil(state);
      if (action === 'eat') assert.equal(s.actors[0].hidden, true);
      if (action === 'lounge') { await page.locator('[data-zone="lounge"]').click(); await page.screenshot({ path: path.join(out, 'resting.png') }); }
      await stepUntil('working');
    }
    await page.evaluate(() => { for (let i = 0; i < 8; i++) Office3DStudy.command(i, 'water'); });
    await stepUntil('drinking'); await page.locator('[data-zone="pantry"]').click();
    await page.screenshot({ path: path.join(out, 'queue.png') }); await stepUntil('allWorking', 0, 360);
    await page.locator('#pause').click(); const before = await page.evaluate(() => Office3DStudy.life().time);
    await page.evaluate(() => Office3DStudy.advance(20)); assert.equal(await page.evaluate(() => Office3DStudy.life().time), before);
    assert.equal(await page.locator('[data-action="water"]').isDisabled(), true); await page.locator('#pause').click();
    await page.locator('#mode-edit').click(); const edit = await page.evaluate(() => Office3DStudy.life().time);
    await page.evaluate(() => Office3DStudy.advance(10)); assert.equal(await page.evaluate(() => Office3DStudy.life().time), edit);
    await page.locator('#cancel').click();
    await page.locator('#life-person').selectOption('1'); await page.locator('[data-action="restroom"]').click(); const womens = await stepUntil('using', 1); assert.equal(womens.actors[1].slot, 'womensRoom');
    await page.locator('[data-group="G"]').click(); await page.locator('[data-desk="G04"]').click();
    await page.locator('#mode-edit').click(); await page.keyboard.press('ArrowDown'); await page.locator('#apply').click();
    const reset = await page.evaluate(() => Office3DStudy.life()); assert.equal(reset.owners.womensRoom, undefined); assert.equal(reset.doors.womensRoom, 0);
    await stepUntil('allWorking');
    await page.locator('#life-auto').check(); await page.evaluate(() => Office3DStudy.advance(240));
    const final = await page.evaluate(() => ({ life: Office3DStudy.life(), scene: Office3DStudy.snapshot() }));
    assert.ok(final.life.actors.every(a => !a.error)); assert.ok(final.scene.actors.every(a => a.chairVisible));
    await page.setViewportSize({ width: 390, height: 844 }); await page.locator('#fit').click();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.screenshot({ path: path.join(out, 'mobile.png'), fullPage: true });
    assert.deepEqual(errors, []); assert.deepEqual(failed, []);
    console.log(JSON.stringify({ ok: true, actors: final.life.actors.length, drawCalls: final.scene.drawCalls, screenshots: out }));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
