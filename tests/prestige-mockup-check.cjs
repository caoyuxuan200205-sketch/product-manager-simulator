const fs = require('node:fs');
const { chromium } = require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await require('./local-game-route.cjs')(page);
    await page.goto('http://127.0.0.1:8765/dist/index.html');
    await page.locator('[data-action="start-game"]').click({ timeout: 90000 });
    await page.locator('[data-action="setup-next"]').click();
    await page.locator('[data-action="setup-confirm"]').click();
    await page.locator('[data-onboarding="skip"]').click();

    // Set career prestige state matching the user mockup
    await page.evaluate(() => {
      const c = state.career;
      c.prestige = {
        score: 87,
        peak: 87,
        lifetime: 87,
        legacyMigrated: true,
        history: [
          {
            id: 'm1',
            day: 3,
            amount: 1,
            rawAmount: 2,
            mult: 0.7,
            reason: '【444】达成 DAU 突破 100',
            source: 'analytics'
          },
          {
            id: 'm2',
            day: 3,
            amount: 1,
            rawAmount: 1,
            mult: 0.7,
            reason: '【444】达成 DAU 突破 50',
            source: 'analytics'
          },
          {
            id: 'm3',
            day: 3,
            amount: 1,
            rawAmount: 1,
            mult: 0.7,
            reason: '【444】达成 累计用户突破 100',
            source: 'analytics'
          }
        ]
      };
      openPrestigeModal();
    });

    await page.waitForSelector('#modal[open] .prestige-sheet');
    fs.mkdirSync('.shots', { recursive: true });
    
    // Screenshot whole screen
    await page.screenshot({ path: '.shots/prestige-mockup-match.png' });

    // Screenshot just the modal element
    const modalEl = await page.locator('#modal[open]');
    await modalEl.screenshot({ path: '.shots/prestige-modal-card.png' });

    console.log('PASS: prestige mockup match screenshot captured');
  } finally {
    await browser.close();
  }
})().catch(e => {
  console.error(e);
  process.exit(1);
});
