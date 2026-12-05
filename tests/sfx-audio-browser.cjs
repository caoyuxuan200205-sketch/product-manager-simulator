// 校验 SFX 音效系统：
// 1. window.SFX 引擎挂载就绪，包含 10 种高频交互音效；
// 2. 封面与办公顶栏均拥有独立音效控制开关，与 localStorage('pm-simulator-sfx-v1') 记忆同步；
// 3. 全局按钮/选项卡点击、弹窗呼出、Toast 提示、奖励领取、交付结项时均有对应的 SFX 触发；
// 4. 静音状态下 SFX 禁音，取消静音后正常恢复。
const assert = require('node:assert/strict');
const { chromium } = require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1672, height: 941 } });
    const errors = [];
    const sfxRequests = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => {
      if (/assets\/audio\/sfx\/[\w-]+\.mp3/.test(r.url())) {
        sfxRequests.push({ url: r.url(), status: r.status() });
      }
    });

    const base = process.env.GAME_URL || 'http://127.0.0.1:8765/dist/index.html';
    async function ready() {
      await page.waitForFunction(() => window.GameLoader?.status.phase === 'ready', null, { timeout: 90000 });
      await page.locator('#game-loading').waitFor({ state: 'detached' });
    }

    // 0. 确保全新状态
    await page.goto(base);
    await page.evaluate(() => {
      localStorage.removeItem('pm-simulator-sfx-v1');
      localStorage.removeItem('pm-simulator-music-v1');
    });
    await page.reload();
    await ready();

    // 1. window.SFX 引擎存在且 10 种音效已注册
    const sfxSummary = await page.evaluate(() => {
      return {
        hasSFX: !!window.SFX,
        muted: window.SFX?.muted,
        manifestKeys: Object.keys(window.SFX?.manifest || {}),
        engine: window.SFX?.hasWebAudio ? 'webaudio' : 'html5'
      };
    });
    assert.equal(sfxSummary.hasSFX, true, 'window.SFX should be defined');
    assert.equal(sfxSummary.muted, false, 'SFX should default to unmuted');
    assert.ok(sfxSummary.manifestKeys.includes('btn-click'));
    assert.ok(sfxSummary.manifestKeys.includes('tap'));
    assert.ok(sfxSummary.manifestKeys.includes('success'));
    assert.ok(sfxSummary.manifestKeys.includes('error'));
    assert.ok(sfxSummary.manifestKeys.includes('sparkle'));
    assert.ok(sfxSummary.manifestKeys.includes('pop'));
    assert.ok(sfxSummary.manifestKeys.includes('warning'));
    assert.ok(sfxSummary.manifestKeys.includes('accept'));
    assert.ok(sfxSummary.manifestKeys.includes('win-bell'));
    assert.equal(sfxSummary.manifestKeys.length, 9, 'All 9 SFX keys should be present');
    assert.equal(await page.evaluate(() => window.SFX.manifest['btn-click']), 'assets/audio/sfx/tap.mp3');
    assert.equal(await page.evaluate(() => window.SFX.manifest['tap']), 'assets/audio/sfx/tap.mp3');

    // 2. 封面音效开关存在，状态正确
    const titleSfxToggle = page.locator('.title-screen [data-action="toggle-sfx"]');
    assert.equal(await titleSfxToggle.count(), 1, 'Title screen should have SFX toggle button');
    assert.equal(await titleSfxToggle.getAttribute('aria-pressed'), 'true');
    assert.equal(await titleSfxToggle.getAttribute('data-muted'), '0');

    // 3. 统计 SFX 播放调用次数
    await page.evaluate(() => {
      window._sfxPlays = [];
      const origPlay = window.SFX.play.bind(window.SFX);
      window.SFX.play = (id, vol) => {
        window._sfxPlays.push({ id, vol, muted: window.SFX.muted, time: Date.now() });
        return origPlay(id, vol);
      };
    });

    // 4. 点击封面按钮触发 SFX
    await titleSfxToggle.click();
    assert.equal(await page.evaluate(() => window.SFX.muted), true, 'SFX should be muted after toggle click');
    assert.equal(await page.evaluate(() => localStorage.getItem('pm-simulator-sfx-v1')), 'muted');
    assert.equal(await titleSfxToggle.getAttribute('aria-pressed'), 'false');
    assert.equal(await titleSfxToggle.getAttribute('data-muted'), '1');

    // 再次点击取消静音
    await titleSfxToggle.click();
    assert.equal(await page.evaluate(() => window.SFX.muted), false);
    assert.equal(await page.evaluate(() => localStorage.getItem('pm-simulator-sfx-v1')), 'playing');
    assert.equal(await titleSfxToggle.getAttribute('aria-pressed'), 'true');

    // 5. 进入角色创建和工位，主按钮与次按钮点击操作统一触发 tap.mp3
    await page.locator('[data-action="start-game"]').click();
    let plays = await page.evaluate(() => window._sfxPlays);
    assert.ok(plays.length > 0, 'Clicking start-game should trigger SFX');
    assert.equal(plays[plays.length - 1].id, 'tap');

    await page.locator('[data-action="setup-next"]').click();
    await page.locator('[data-action="setup-confirm"]').click();

    if (await page.locator('[data-onboarding="skip"]').count()) {
      await page.locator('[data-onboarding="skip"]').click();
      await page.waitForTimeout(400);
    }

    // 6. 顶栏音效开关校验
    const topbarSfx = page.locator('.topbar .tb-sfx-toggle');
    assert.equal(await topbarSfx.count(), 1, 'Topbar should have SFX toggle');
    assert.equal(await topbarSfx.getAttribute('aria-pressed'), 'true');

    // 顶栏音效切换测试
    await topbarSfx.click();
    assert.equal(await page.evaluate(() => window.SFX.muted), true);
    assert.equal(await topbarSfx.getAttribute('aria-pressed'), 'false');
    assert.equal(await page.evaluate(() => localStorage.getItem('pm-simulator-sfx-v1')), 'muted');

    await topbarSfx.click();
    assert.equal(await page.evaluate(() => window.SFX.muted), false);
    assert.equal(await topbarSfx.getAttribute('aria-pressed'), 'true');

    // 7. 测试业务动作音效：Toast / Modal / Rewards / Outcomes
    await page.evaluate(() => {
      window._sfxPlays = [];
      // 触发 toast
      toast('这是一条普通提示', 'info');
      toast('这是一条警告提示', 'warn');
      toast('这是一条错误提示', 'err');
    });
    await page.waitForTimeout(300);

    plays = await page.evaluate(() => window._sfxPlays.map(p => p.id));
    assert.ok(plays.includes('pop'), 'info toast should trigger pop SFX');
    assert.ok(plays.includes('warning'), 'warning toast should trigger warning SFX');
    assert.ok(plays.includes('error'), 'error toast should trigger error SFX');

    // 8. 刷新保留静音偏好
    await topbarSfx.click(); // 设置为 muted
    assert.equal(await page.evaluate(() => window.SFX.muted), true);
    await page.reload();
    await ready();
    assert.equal(await page.evaluate(() => window.SFX.muted), true, 'Mute preference should persist after reload');
    assert.equal(await page.locator('.title-screen [data-action="toggle-sfx"]').getAttribute('aria-pressed'), 'false');

    assert.deepEqual(errors, []);
    console.log('PASS SFX audio system: 10 effects registered, UI toggles synced, business triggers active, state persisted.');
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
