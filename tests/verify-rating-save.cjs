// 复现玩家真实流程：招募候选人 → 面试进行中 → 我的评价 → 点星 + 保存评价
const { chromium } = require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true
  });
  const result = { pass: true, steps: [] };
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
    page.on('console', msg => { if (msg.type() === 'error') errors.push('CONSOLE: ' + msg.text()); });

    await require('./local-game-route.cjs')(page);
    await page.goto('http://127.0.0.1:8765/dist/index.html');
    await page.locator('[data-action="start-game"]').click({ timeout: 90000 });
    await page.locator('[data-action="setup-next"]').click();
    await page.locator('[data-action="setup-confirm"]').click();
    await page.locator('[data-onboarding="skip"]').click();

    // 模拟已招募：官网渠道立即收简历
    await page.evaluate(() => {
      Career.recruit(state.career, people, 'hr');
      const active = Career.activeCandidates(state.career, people);
      if (!active.length) throw new Error('招募后无候选人');
      const p = active[0];
      state.page = 'interns';
      state.person = p.id;
      state.started[p.id] = true;   // 面试进行中（对应用户截图「面试进行中」）
      state.tab = '我的评价';
      render();
    });

    const rateCount = await page.locator('#interview-panel [data-rate]').count();
    result.steps.push(`[data-rate] 按钮数: ${rateCount}`);
    if (rateCount !== 20) { result.pass = false; throw new Error('评价按钮未渲染'); }

    // 点击「产品思维」第 3 颗星
    await page.locator('#interview-panel [data-rate="0:3"]').click();
    const afterRate = await page.evaluate(() => {
      const p = people.find(x => x.id === state.person) || people[state.person];
      const btn = document.querySelector('#interview-panel [data-rate="0:3"]');
      return { rating: state.ratings[p.id]?.['0'], rated: btn?.classList.contains('rated'), id: p.id };
    });
    result.steps.push(`点星后 rating[0]=${afterRate.rating}, rated类=${afterRate.rated}`);
    if (afterRate.rating !== 3 || !afterRate.rated) { result.pass = false; throw new Error('点星未生效'); }

    // 输入备注并保存
    await page.locator('#interview-panel #note').fill('项目经历有水分，需复核。');
    await page.locator('#interview-panel [data-action="save-note"]').click();
    await page.waitForTimeout(300);
    const afterSave = await page.evaluate(() => {
      const p = people.find(x => x.id === state.person) || people[state.person];
      const btn = document.querySelector('[data-action="save-note"]');
      const dialog = document.querySelector('dialog[open]');
      const toast = document.getElementById('toast');
      const toastInDialog = dialog ? dialog.contains(toast) : false;
      return {
        note: state.notes[p.id],
        pNote: p.notes,
        btnText: btn?.textContent,
        btnSaved: btn?.classList.contains('saved'),
        toastText: toast?.textContent,
        toastShown: toast?.classList.contains('show'),
        toastInDialog
      };
    });
    result.steps.push(`保存后 note="${afterSave.note}", 按钮文案="${afterSave.btnText}", saved类=${afterSave.btnSaved}`);
    result.steps.push(`toast="${afterSave.toastText}", show=${afterSave.toastShown}, 在弹窗内=${afterSave.toastInDialog}`);
    if (afterSave.note !== '项目经历有水分，需复核。') { result.pass = false; throw new Error('备注未同步'); }
    if (!/评价已保存/.test(afterSave.btnText || '')) { result.pass = false; throw new Error('按钮无成功反馈'); }
    if (!afterSave.toastShown || !afterSave.toastInDialog) { result.pass = false; throw new Error('Toast 不可见或不在弹窗内'); }

    result.errors = errors;
    if (errors.length) result.pass = false;

    // ===== 场景二：新人教程激活但阶段偏离 evaluation（旧代码在此场景点星被拦截）=====
    await page.evaluate(() => {
      state.career.onboarding.status = 'active';
      state.career.onboarding.step = 15;  // 「发出 Offer」步骤：教程不会强制切走页签，但旧代码会拦截星标点击
      state.career.onboarding.recruitment ??= { status: 'pending', candidateId: null, joinedId: null, round: null };
      state.career.onboarding.recruitment.candidateId = state.person;
      render();
    });
    const rateCount2 = await page.locator('#interview-panel [data-rate]').count();
    result.steps.push(`[教程激活·offer步骤] data-rate 按钮数: ${rateCount2}`);
    if (rateCount2 !== 20) { result.pass = false; throw new Error('教程激活时评价按钮未渲染'); }

    await page.locator('#interview-panel [data-rate="1:4"]').click();
    const afterRate2 = await page.evaluate(() => {
      const p = people.find(x => x.id === state.person) || people[state.person];
      const btn = document.querySelector('#interview-panel [data-rate="1:4"]');
      return { rating: state.ratings[p.id]?.['1'], rated: btn?.classList.contains('rated') };
    });
    result.steps.push(`[教程激活] 点星后 rating[1]=${afterRate2.rating}, rated类=${afterRate2.rated}`);
    if (afterRate2.rating !== 4 || !afterRate2.rated) { result.pass = false; throw new Error('教程激活时点星仍被拦截'); }
    if (errors.length) result.pass = false;
  } catch (e) {
    result.pass = false;
    result.fatal = e.message;
  } finally {
    await browser.close();
  }
  console.log(JSON.stringify(result, null, 2));
  process.exit(result.pass ? 0 : 1);
})();
