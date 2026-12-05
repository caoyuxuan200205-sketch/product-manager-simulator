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
    const audioRequests = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => {
      if (/apple-reflection\.m4a/.test(r.url())) {
        audioRequests.push({ url: r.url(), status: r.status() });
      }
    });

    const base = process.env.GAME_URL || 'http://127.0.0.1:8765/dist/index.html';
    async function ready() {
      await page.waitForFunction(() => window.GameLoader?.status.phase === 'ready', null, { timeout: 90000 });
      await page.locator('#game-loading').waitFor({ state: 'detached' });
    }

    await page.goto(base);
    await ready();

    // 1. 验证 CallAudio 存在且正确指向 Reflection
    const callAudioInfo = await page.evaluate(async () => {
      const ca = window.CallAudio;
      if (!ca) return { exists: false };
      const buf = await ca.preload();
      return {
        exists: true,
        ringTrack: ca.ringTrack,
        hasBuffer: !!buf,
        duration: buf ? buf.duration : 0,
        sampleRate: buf ? buf.sampleRate : 0
      };
    });

    assert.equal(callAudioInfo.exists, true, 'window.CallAudio should exist');
    assert.equal(callAudioInfo.ringTrack, 'assets/audio/apple-reflection.m4a');
    assert.equal(callAudioInfo.hasBuffer, true, 'AudioBuffer for reflection should decode');
    assert.ok(callAudioInfo.duration > 4 && callAudioInfo.duration < 6, `Duration should be ~5.06s, got ${callAudioInfo.duration}`);

    // 2. 模拟播放 ring 并检查状态
    await page.evaluate(() => {
      window.CallAudio.play('ring');
    });
    assert.equal(await page.evaluate(() => window.CallAudio.mode), 'ring');

    await page.waitForTimeout(500);

    // 3. 停止播放并检查状态
    await page.evaluate(() => {
      window.CallAudio.stop();
    });
    assert.equal(await page.evaluate(() => window.CallAudio.mode), null);

    // 4. 进入工位页面，测试来电触发逻辑
    await page.locator('[data-action="start-game"]').click();
    await page.locator('[data-action="setup-next"]').click();
    await page.locator('[data-action="setup-confirm"]').click();

    if (await page.locator('[data-onboarding="skip"]').count()) {
      await page.locator('[data-onboarding="skip"]').click();
      await page.waitForTimeout(400);
    }

    // 5. 模拟一次 leadership call incoming
    await page.evaluate(() => {
      const c = state.career;
      if (c && window.LeadershipCalls) {
        // 创建一个模拟的视频来电
        const call = {
          id: 9999,
          eventId: 'sim_call_1',
          title: '【加急汇报】产品方案复盘',
          person: { id: 1, name: '何总', title: '分管业务副总裁', role: 'executive' },
          status: 'incoming',
          day: c.day,
          time: '14:30',
          category: 'urgent',
          kind: 'product'
        };
        LeadershipCalls.ensure(c).records.push(call);
        LeadershipCalls.ensure(c).activeId = call.id;
        LeadershipCalls.ensure(c).sound = true;
        LeadershipCalls.ensure(c).guide.done = true;
        LeadershipCallsUI.mount();
      }
    });

    await page.waitForTimeout(600);
    const incomingDialog = page.locator('dialog.leadership-incoming');
    if (await incomingDialog.count() > 0) {
      assert.equal(await page.evaluate(() => window.CallAudio.mode), 'ring', 'CallAudio should be ringing on incoming call');
      // 点击接听
      const acceptBtn = incomingDialog.locator('[data-leadership="accept"]');
      if (await acceptBtn.count() > 0) {
        await acceptBtn.click();
        await page.waitForTimeout(400);
        assert.notEqual(await page.evaluate(() => window.CallAudio.mode), 'ring', 'Ringing should stop after accept');
      }
    }

    assert.deepEqual(errors, []);
    console.log('PASS CallAudio iPhone Reflection: official audio asset decoded, ringing lifecycle validated without errors.');
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
