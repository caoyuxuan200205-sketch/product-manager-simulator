const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
async function ready(){try{await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:90000});await page.locator('#game-loading').waitFor({state:'detached'});}catch(error){console.error(await page.evaluate(()=>window.GameLoader?.status),errors);throw error;}}
await page.goto('http://127.0.0.1:8765/dist/index.html');await ready();assert.equal(await page.evaluate(()=>state.page),'title');
await page.locator('[data-action="start-game"]').click();await page.getByRole('button',{name:'已有激活码'}).click();await page.getByLabel('输入你的激活码').fill('开局');await page.getByRole('button',{name:'激活并解锁'}).click();await page.locator('#modal [data-purchase="enter"]').click();await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').waitFor();
// An unfinished tutorial must also wait behind the home screen, without intercepting Continue.
await page.reload();await ready();assert.equal(await page.evaluate(()=>state.page),'title');assert.equal(await page.locator('.office-page').count(),0);
assert.equal(await page.locator('[data-onboarding="skip"]').count(),0);await page.locator('[data-action="resume-game"]').click();await page.locator('[data-onboarding="skip"]').click();
await page.evaluate(()=>{Career.clock(state.career).minute=1130;persistCareer();});const saved=await page.evaluate(()=>({cash:state.career.cash,day:state.career.day,minute:Career.clock(state.career).minute}));
await page.reload();await ready();assert.equal(await page.evaluate(()=>state.page),'title');await page.waitForTimeout(800);
assert.deepEqual(await page.evaluate(()=>({cash:state.career.cash,day:state.career.day,minute:Career.clock(state.career).minute})),saved);assert.equal(await page.evaluate(()=>Career.clock(state.career).paused),true);
await page.locator('[data-action="resume-game"]').click();await page.locator('.office-page').waitFor();assert.equal(await page.evaluate(()=>Career.clock(state.career).minute),saved.minute);assert.deepEqual(errors,[]);
console.log('PASS: fresh visit, saved visit and unfinished tutorial enter home; Continue restores progress; home clock paused');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
