const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out = path.resolve(__dirname, '../.shots/office-3d-poses'); fs.mkdirSync(out, { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--enable-unsafe-swiftshader'] });
  const results = [];
  try {
    for (let rotation = 0; rotation < 4; rotation++) {
      const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } }), errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.addInitScript(rotation => localStorage.setItem('pm-office-3d-study-layout-v1', JSON.stringify({ version: 1, desks: [{ id: 'A01', x: -3, z: 0, rotation }, { id: 'A02', x: 1, z: 0, rotation }] })), rotation);
      await page.goto(process.env.OFFICE_TEST_URL || 'http://127.0.0.1:8765/dist/office-3d.html?scene=study');
      await page.waitForFunction(() => window.Office3DStudy?.snapshot().actors.every(a => a.pose));
      assert.equal(await page.evaluate(() => Office3DStudy.snapshot().layout[0].rotation), rotation);
      const phases = new Set();
      for (let i = 0; i < 100; i++) {
        await page.evaluate(() => Office3DStudy.advance(.2));
        const state = await page.evaluate(() => Office3DStudy.snapshot());
        state.actors.forEach(a => phases.add(a.state));
        assert.ok(state.actors.every(a => a.chairVisible));
        if (state.actors.every(a => a.state === 'working')) break;
      }
      await page.locator('#pause').click();
      const seated = await page.evaluate(() => Office3DStudy.snapshot());
      assert.ok(seated.actors.every(a => a.state === 'working'), `both sit at ${rotation * 90} degrees: ${JSON.stringify(seated.actors.map(a => ({ state: a.state, position: a.position })))}`);
      for (const a of seated.actors) {
        assert.equal(a.pose.facing, [3, 2, 0, 1][rotation]);
        assert.ok(Math.abs(a.pose.hip[1] - .55) < 1e-8, 'pelvis meets the seat surface');
        assert.ok(Math.abs(a.pose.foot[1] - .061) < 1e-8, 'feet meet floor');
        assert.equal(a.pose.mirror, rotation === 2 ? -1 : 1);
      }
      for (let i = 0; i < 6; i++) await page.locator('#zoom-in').click();
      await page.screenshot({ path: path.join(out, `seated-${rotation * 90}.png`) });
      // Keep a tightly framed but contextual workstation view for visual inspection.
      const center = await page.evaluate(() => Office3DStudy.project(1, .75, 0));
      await page.screenshot({ path: path.join(out, `detail-${rotation * 90}.png`), clip: { x: Math.max(0, center.x - 220), y: Math.max(0, center.y - 170), width: 440, height: 370 } });
      await page.locator('#demo').click();
      const movement = [];
      let deskBackCaptured = false;
      for (let i = 0; i < 180; i++) {
        await page.evaluate(() => Office3DStudy.advance(.25));
        const state = await page.evaluate(() => Office3DStudy.snapshot());
        for (const a of state.actors) {
          phases.add(a.state); assert.ok(a.chairVisible);
          if (a.state === 'moving') movement.push(a.position);
        }
        if (i === 0) await page.screenshot({ path: path.join(out, `rising-${rotation * 90}.png`) });
        if (!deskBackCaptured && state.actors[1].state === 'deskBack') {
          deskBackCaptured = true;
          await page.screenshot({ path: path.join(out, `behind-${rotation * 90}.png`), clip: { x: Math.max(0, center.x - 220), y: Math.max(0, center.y - 240), width: 440, height: 440 } });
        }
        const violations = await page.evaluate(() => {
          const s = Office3DStudy.snapshot(), L = Office3DLayout;
          return s.actors.filter(a => {
            if (['moving', 'coffee', 'glass', 'deskBack', 'waiting'].includes(a.state)) return !L.walkable(a.position, s.layout);
            if (['sitting', 'leaving'].includes(a.state)) {
              const d = s.layout.find(d => d.id === a.desk), p = L.rotate(a.position.x - d.x, a.position.z - d.z, 4 - d.rotation);
              return Math.abs(p.x) < .52 && p.z < 1.1; // walking may not cross chair seat/back
            }
            return false;
          });
        });
        assert.deepEqual(violations, [], 'walkers use the side aisle, not the chair or desk');
      }
      for (const phase of ['sitting', 'settling', 'working', 'rising', 'leaving', 'deskBack', 'glass', 'coffee']) assert.ok(phases.has(phase), `missing ${phase} at ${rotation * 90} degrees`);
      assert.deepEqual(errors, []); results.push({ rotation: rotation * 90, phases: [...phases], routeSamples: movement.length });
      await page.close();
    }
    console.log(JSON.stringify({ ok: true, results, screenshots: out }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
