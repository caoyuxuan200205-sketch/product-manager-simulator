const { chromium } = require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));

    await require('./local-game-route.cjs')(page);
    await page.goto('http://127.0.0.1:8765/dist/index.html');
    await page.locator('[data-action="start-game"]').click({ timeout: 90000 });
    await page.locator('[data-action="setup-next"]').click();
    await page.locator('[data-action="setup-confirm"]').click();
    await page.locator('[data-onboarding="skip"]').click();

    // Now in 2.5D office mode.
    // Ensure we recruit HR channel candidates so we have active candidates:
    await page.evaluate(() => {
      Career.recruit(state.career, people, 'hr');
      state.page = 'interns';
      render();
    });

    console.log('Interns page rendered in 2.5D office dialog');

    // Check candidate and finish interview
    const candidateData = await page.evaluate(() => {
      const active = Career.activeCandidates(state.career, people);
      const p = active[0];
      state.person = p.id;
      state.started[p.id] = false;
      state.finished[p.id] = true;
      p.state = '已面试';
      state.tab = '我的评价';
      render();
      return { id: p.id, name: p.name, tab: state.tab, activeCount: active.length };
    });

    console.log('Candidate setup:', candidateData);

    const rateCount = await page.locator('[data-rate]').count();
    console.log('Found [data-rate] buttons count:', rateCount);

    if (rateCount > 0) {
      const firstStar = page.locator('[data-rate="0:4"]');
      console.log('Star [data-rate="0:4"] isVisible:', await firstStar.isVisible());
      await firstStar.click();
      console.log('Clicked [data-rate="0:4"]');

      const ratingsAfter = await page.evaluate((id) => {
        return state.ratings[id];
      }, candidateData.id);
      console.log('state.ratings after click:', ratingsAfter);

      // Also test note and save-note
      await page.fill('#note', '测试评价：表现优异，逻辑清晰。');
      await page.click('[data-action="save-note"]');

      const savedData = await page.evaluate((id) => {
        return {
          noteInState: state.notes[id],
          ratingsInState: state.ratings[id],
          toastText: document.getElementById('toast')?.textContent,
          toastShow: document.getElementById('toast')?.classList.contains('show'),
          toastZIndex: window.getComputedStyle(document.getElementById('toast')).zIndex
        };
      }, candidateData.id);
      console.log('Saved data:', savedData);
    }

    await page.screenshot({ path: 'C:/Users/24203/.gemini/antigravity-ide/brain/f7096a06-7219-4937-b870-9e96deadd498/.tempmediaStorage/test_ratings_result.png' });
    console.log('Errors:', errors);
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exit(1);
});
