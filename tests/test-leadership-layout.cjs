const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error('PAGE ERROR:', e); });
    await require('./local-game-route.cjs')(page);

    await page.goto('http://127.0.0.1:8765/dist/index.html');
    await page.locator('[data-action="start-game"]').click({ timeout: 90000 });
    await page.locator('[data-action="setup-next"]').click();
    await page.locator('[data-action="setup-confirm"]').click();
    await page.locator('[data-onboarding="skip"]').click();

    // Setup an enrolled employee and trigger dev-dependency call
    await page.evaluate(() => {
      const c = state.career;
      const member = people.find(p => !p.orgEmployee && p.id !== state.person);
      member.state = '已入职';
      member.joinedDay = c.day;
      member.offer = { salary: 200 };
      Project.ensure(c, people);

      const calls = LeadershipCalls.ensure(c);
      calls.activeId = null;
      for (const r of calls.records) if (r.status === 'deferred') r.status = 'resolved';

      const r = LeadershipCalls.invite(c, people, 'dev-dependency');
      LeadershipCalls.accept(c, r.id);
      LeadershipCallsUI.open(r.id);
    });

    await page.locator('.leadership-meeting .wm-options').waitFor({ timeout: 10000 });
    // Skip dialogue reveal if needed
    await page.evaluate(() => {
      const q = document.querySelector('.wm-question');
      if (q) {
        q.classList.remove('lc-awaiting-dialogue');
        q.classList.add('lc-choices-ready');
        q.inert = false;
        q.removeAttribute('aria-hidden');
        q.querySelectorAll('[data-leadership="choose"]').forEach(b => b.disabled = false);
      }
    });

    await page.waitForTimeout(600);

    const outDir = path.resolve(__dirname, '../.shots/leadership-layout');
    fs.mkdirSync(outDir, { recursive: true });
    const shotPath = path.join(outDir, 'dev-dependency-layout.png');
    await page.screenshot({ path: shotPath });

    const optionCount = await page.locator('[data-leadership="choose"]').count();
    const delegateCount = await page.locator('[data-leadership="delegate"]').count();
    const colCount = await page.locator('.lc-option-col').count();

    // Check if dialog has vertical scrollbar
    const scrollInfo = await page.evaluate(() => {
      const modal = document.getElementById('modal');
      return {
        scrollHeight: modal.scrollHeight,
        clientHeight: modal.clientHeight,
        hasScroll: modal.scrollHeight > modal.clientHeight + 2
      };
    });

    const info = await page.evaluate(() => {
      const b = document.querySelector('[data-leadership="delegate"]');
      if (!b) return null;
      const r = b.getBoundingClientRect();
      const s = window.getComputedStyle(b);
      const col = b.parentElement;
      const colRect = col.getBoundingClientRect();
      const chooseBtn = col.querySelector('[data-leadership="choose"]');
      return {
        btnRect: { x: r.x, y: r.y, width: r.width, height: r.height },
        display: s.display,
        visibility: s.visibility,
        opacity: s.opacity,
        zIndex: s.zIndex,
        colRect: { x: colRect.x, y: colRect.y, width: colRect.width, height: colRect.height },
        chooseRect: chooseBtn ? chooseBtn.getBoundingClientRect() : null,
        outerHTML: b.outerHTML
      };
    });
    console.log('Delegate Button Info:', JSON.stringify(info, null, 2));

    console.log('Test stats:', { optionCount, delegateCount, colCount, scrollInfo, shotPath });
    assert.equal(optionCount, 3, 'Should have 3 choose buttons');
    assert.equal(delegateCount, 1, 'Should have 1 delegate button (only Option A has ap)');
    assert.equal(colCount, 3, 'Should have 3 option columns');
    assert.equal(scrollInfo.hasScroll, false, 'Modal should fit in screen without scrollbar');

    // Test clicking delegate button opens member selection modal
    await page.locator('[data-leadership="delegate"]').first().click();
    await page.waitForTimeout(300);
    const confirmBtns = await page.locator('[data-leadership="delegate-confirm"]').count();
    assert.ok(confirmBtns > 0, 'Clicking delegate opens member selection');
    await page.locator('[data-leadership="delegate-confirm"]').first().click();
    await page.waitForTimeout(500);

    assert.deepEqual(errors, []);
    console.log('PASS: dev-dependency layout and delegation flow executed perfectly!');
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exit(1);
});
