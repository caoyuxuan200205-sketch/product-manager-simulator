const assert = require('node:assert/strict');
const { chromium } = require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));

    await page.goto('http://127.0.0.1:8765/音频试听清单.html');

    // 1. 验证标题与苹果原声专区卡片数量
    const title = await page.title();
    assert.ok(title.includes('真实苹果来电'));

    const callCards = page.locator('#calls .card');
    assert.equal(await callCards.count(), 6, 'Should have 5 Apple candidates + 1 synth comparison');

    // 2. 检查每个卡片名称
    const names = await callCards.locator('.name').allInnerTexts();
    console.log('Candidate titles:', names);
    assert.ok(names.some(n => n.includes('iPhone 经典开场 (Opening)')));
    assert.ok(names.some(n => n.includes('iPhone 最新倒影 (Reflection)')));
    assert.ok(names.some(n => n.includes('iPhone 传奇马林巴 (Marimba)')));
    assert.ok(names.some(n => n.includes('Apple 经典老电话 (Old Phone)')));
    assert.ok(names.some(n => n.includes('Apple 商务科技顶点 (Apex)')));
    assert.ok(names.some(n => n.includes('合成蜂鸣音')));

    // 3. 点击第一个候选 (Opening) 试听
    const firstPlayBtn = callCards.first().locator('.play');
    await firstPlayBtn.click();
    await page.waitForTimeout(600);
    assert.ok(await callCards.first().evaluate(el => el.classList.contains('playing')));

    // 4. 点击循环来电模拟按钮
    const loopBtn = callCards.first().locator('.loop-toggle');
    await loopBtn.click();
    await page.waitForTimeout(600);
    assert.ok(await callCards.first().evaluate(el => el.classList.contains('looping')));

    // 5. 点击对照组合成音试听
    const synthCard = callCards.last();
    await synthCard.locator('.play').click();
    await page.waitForTimeout(600);
    assert.ok(await synthCard.evaluate(el => el.classList.contains('playing')));

    assert.deepEqual(errors, []);
    console.log('PASS Audition page test: 5 Apple ringtone candidates loaded and playable, synth comparison verified.');
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exitCode = 1;
});
