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

    // Go to interns page
    await page.evaluate(() => {
      state.page = 'interns';
      render();
    });

    console.log('Navigated to interns page');

    // Get current candidate and finish interview
    const personInfo = await page.evaluate(() => {
      const active = Career.activeCandidates(state.career, people);
      const p = people.find(x => x.id === state.person) || active[0];
      state.person = p.id;
      state.started[p.id] = false;
      state.finished[p.id] = true;
      p.state = '已面试';
      state.tab = '我的评价';
      render();
      return { id: p.id, name: p.name, ratings: state.ratings[p.id], tab: state.tab };
    });

    console.log('Candidate info:', personInfo);

    // Check DOM elements for [data-rate]
    const rateBtnsCount = await page.locator('[data-rate]').count();
    console.log('Found [data-rate] buttons count:', rateBtnsCount);

    const firstRateBtn = page.locator('[data-rate]').first();
    const isVisible = await firstRateBtn.isVisible();
    const boundingBox = await firstRateBtn.boundingBox();
    console.log('First rate button visible:', isVisible, 'boundingBox:', boundingBox);

    // Let's inspect getComputedStyle of the star button and its parent
    const styles = await firstRateBtn.evaluate(el => {
      const cs = getComputedStyle(el);
      const parentCs = getComputedStyle(el.parentElement);
      return {
        pointerEvents: cs.pointerEvents,
        display: cs.display,
        color: cs.color,
        cursor: cs.cursor,
        parentPointerEvents: parentCs.pointerEvents
      };
    });
    console.log('Star button computed styles:', styles);

    // Click first rate button!
    console.log('Clicking first star button...');
    await firstRateBtn.click();

    // Check state.ratings after click
    const ratingsAfter = await page.evaluate(() => {
      return {
        ratings: state.ratings,
        person: state.person,
        pRatings: state.ratings[state.person]
      };
    });
    console.log('Ratings after click:', ratingsAfter);

    // Also check what button class is now
    const btnClasses = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('[data-rate]')).map(b => ({
        rate: b.dataset.rate,
        cls: b.className
      }));
    });
    console.log('Buttons classes:', btnClasses.slice(0, 5));

    console.log('Console/page errors:', errors);
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exit(1);
});
