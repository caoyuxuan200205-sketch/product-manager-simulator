const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE ||
  'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const output = '.shots/office-visual-style';

(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true,
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await require('./local-game-route.cjs')(page);
    await page.addInitScript(() => {
      const draw = CanvasRenderingContext2D.prototype.drawImage;
      window.voxelRows = new Set();
      window.teamHeads = new Set();
      CanvasRenderingContext2D.prototype.drawImage = function (image, ...coords) {
        if (/\/voxel-(actors|team-[mf][01])\.webp$/.test(image.src)) {
          window.voxelRows.add(Math.floor(coords[1] / 160) % 4);
          if (image.src.includes('/voxel-team-')) window.teamHeads.add(image.src + '#' + Math.floor(coords[0] / 360));
        }
        return draw.call(this, image, ...coords);
      };
    });
    await page.addInitScript(() => localStorage.setItem('pm-game-access-v1', 'unlocked'));
    await page.goto('http://127.0.0.1:8765/dist/index.html');
    await page.locator('[data-action="start-game"]').click({ timeout: 90000 });
    await page.locator('[data-action="setup-next"]').click();
    await page.locator('[data-action="setup-confirm"]').click();
    await page.locator('[data-onboarding="skip"]').click();
    await page.evaluate(() => {
      document.querySelector('#modal').close();
      OfficeMessages.tick = () => {};
      Career.clock(state.career).paused = true;
      OfficeUI.action('floor', { floor: 3 });
      for (const a of OfficeActor.entries()) if (a.routine.seatKey) a.routine.restoreAtWork();
      window.originalCanvas = document.querySelector('#office-actor-layer');
      persistCareer();
    });
    const mode = style => page.locator('[data-office="visual-style"][data-style="' + style + '"]');
    const waitForArt = () => page.locator('.office-background').evaluate(img => img.decode());
    const waitForActorResolution = () => page.waitForFunction(() => {
      const canvas = document.querySelector('#office-actor-layer');
      const width = Math.round(canvas.getBoundingClientRect().width * devicePixelRatio);
      return canvas.width === Math.max(1536, Math.min(3072, width));
    });
    await waitForArt();
    await page.waitForFunction(() => OfficeActor.snapshots().some(s => s.ready && s.phase === 'working'));
    assert.equal(await mode('original').getAttribute('aria-pressed'), 'true');
    const railColor = () => page.locator('.sidebar').evaluate(el => getComputedStyle(el).backgroundColor);
    const originalRail = await railColor();
    const geometry = () => page.evaluate(() => {
      const vp = document.querySelector('#office-viewport');
      return [vp.scrollLeft, vp.scrollTop, document.querySelector('.office-map-tools output').textContent,
        JSON.stringify(state.career.office.assignments)];
    });
    const before = await geometry();
    await page.screenshot({ path: output + '/original.png' });
    await mode('pixel').click();
    await waitForArt();
    await page.waitForFunction(() => window.voxelRows.has(2) && window.teamHeads.size >= 4);
    assert.deepEqual(await geometry(), before);
    await waitForActorResolution();
    assert.ok(await page.evaluate(() => originalCanvas === document.querySelector('#office-actor-layer') &&
      originalCanvas.width > 1536 && getComputedStyle(originalCanvas).imageRendering === 'auto'));
    await page.screenshot({ path: output + '/pixel.png' });
    assert.notEqual(await railColor(), originalRail);
    const pin = page.locator('.sidebar-pin');
    await pin.click();
    await page.waitForFunction(() => document.querySelector('.sidebar').offsetWidth >= 219);
    await page.screenshot({ path: output + '/pixel-workspace.png' });
    await pin.click();
    await page.mouse.move(400, 190);
    await page.waitForFunction(() => document.querySelector('.sidebar').offsetWidth < 80);
    const actor = await page.evaluate(() => OfficeActor.snapshots().find(s =>
      s.floor === 3 && s.ready && s.phase === 'working' && s.position[0] > 640 && s.position[0] < 840).ref);
    const hit = page.locator('[data-office="actor-select"][data-ref="' + actor + '"]');
    await hit.scrollIntoViewIfNeeded();
    const center = await hit.boundingBox();
    await page.mouse.move(center.x + center.width / 2, center.y + center.height / 2);
    for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -160);
    await page.waitForFunction(() => document.querySelector('.office-map-tools output').textContent === '250%');
    await waitForActorResolution();
    async function captureActor(name) {
      await hit.evaluate(el => {
        const vp = document.querySelector('#office-viewport'), area = vp.getBoundingClientRect();
        const actor = el.getBoundingClientRect(), scale = window.GameDisplay?.scale || 1;
        vp.scrollLeft += (actor.x + actor.width / 2 - area.x - area.width / 2) / scale;
        vp.scrollTop += (actor.y + actor.height / 2 - area.y - area.height / 2) / scale;
      });
      const r = await hit.boundingBox();
      const x = Math.max(0, Math.min(1440 - 440, Math.round(r.x + r.width / 2 - 220)));
      const y = Math.max(0, Math.min(900 - 260, Math.round(r.y + r.height / 2 - 130)));
      await page.screenshot({ path: output + '/' + name + '.png', clip: { x, y, width: 440, height: 260 } });
    }
    await captureActor('seated-detail');
    await page.evaluate(ref => {
      OfficeActor.action('water', ref);
      OfficeActor.advance(1800, ref);
    }, actor);
    assert.notEqual(await page.evaluate(ref => OfficeActor.snapshot(ref).phase, actor), 'working');
    await captureActor('walking-detail');
    await page.evaluate(ref => {
      for (let i=0; i<600 && OfficeActor.snapshot(ref).phase!=='drinking'; i++) OfficeActor.advance(150,ref);
    }, actor);
    await page.waitForFunction(() => window.voxelRows.has(3));
    await captureActor('drinking-detail');
    await hit.click();
    await page.locator('[data-office="social-details"]').click();
    const profile = page.locator('.office-social-card:not(.office-quick-menu)');
    await profile.waitFor();
    assert.equal(await profile.evaluate(el => getComputedStyle(el).borderTopLeftRadius), '2px');
    await profile.screenshot({path:output + '/pixel-profile.png'});
    await profile.locator('[data-office="social-close"]').click();
    await page.locator('[data-office="decor-open"]').click();
    await page.locator('[data-material="oak"]').click();
    const oak = page.locator('[data-decor-image][visibility="visible"]');
    await oak.waitFor({state:'attached'});
    assert.match(await oak.getAttribute('href'), /pixel\/lobby-oak/);
    await mode('original').click();
    assert.equal(await railColor(), originalRail);
    await oak.waitFor({state:'attached'});
    assert.match(await oak.getAttribute('href'), /decor\/lobby-oak/);
    await page.locator('.office-decor-footer [data-office="decor-cancel"]').click();
    await mode('pixel').click();
    for (const floor of [1, 2, 4, 5]) {
      await page.locator('[data-office="floor"][data-floor="' + floor + '"]').click();
      await waitForArt();
      assert.match(await page.locator('.office-background').getAttribute('src'), /office\/pixel\//);
    }
    await page.reload();
    await page.locator('[data-action="resume-game"]').click({ timeout: 90000 });
    await mode('pixel').waitFor();
    assert.equal(await mode('pixel').getAttribute('aria-pressed'), 'true');
    await page.setViewportSize({ width: 390, height: 844 });
    await mode('original').click();
    await waitForArt();
    assert.doesNotMatch(await page.locator('.office-background').getAttribute('src'), /pixel/);
    await mode('pixel').click();
    await waitForArt();
    await mode('pixel').evaluate(el => Promise.allSettled(el.getAnimations().map(animation => animation.finished)));
    await page.screenshot({ path: output + '/mobile.png' });
    assert.ok(await page.evaluate(() => {
      const b = document.querySelector('.office-style-switch').getBoundingClientRect();
      const clock = document.querySelector('.office-map-footer').getBoundingClientRect();
      const manage = document.querySelector('.work-manage-button').getBoundingClientRect();
      const zoom = document.querySelector('.office-map-tools').getBoundingClientRect();
      const separate = !zoom.width || zoom.bottom <= manage.top || zoom.left >= manage.right;
      return b.left >= 0 && b.right <= innerWidth + 1 && b.bottom < clock.top &&
        separate && document.documentElement.scrollWidth <= innerWidth + 1;
    }));
    async function inspectPopup(section, screenshot) {
      await page.locator('.sidebar [data-page="'+section+'"]').click();
      const dialog = page.locator('dialog.message-window[open]');
      await dialog.waitFor();
      const bounds = await dialog.boundingBox();
      const footer = await page.locator('.office-map-footer').boundingBox();
      assert.ok(bounds.y + bounds.height <= footer.y + 1, section + ' covers the clock');
      assert.equal(await dialog.evaluate(el => getComputedStyle(el).clipPath), 'none');
      await page.screenshot({ path: output + '/' + screenshot + '.png' });
      await dialog.locator('.message-window-close').click();
      await dialog.waitFor({state:'hidden'});
    }
    await inspectPopup('calendar','pixel-calendar-mobile');
    await page.setViewportSize({ width: 1440, height: 900 });
    await waitForActorResolution();
    await inspectPopup('messages','pixel-inbox');
    await inspectPopup('calendar','pixel-calendar');
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false });
    await waitForActorResolution();
    assert.deepEqual(errors, []);
    console.log('PASS office art switch, same actors and viewport, decoration draft, five floors, reload, mobile.');
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
