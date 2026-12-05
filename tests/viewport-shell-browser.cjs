const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await require('./local-game-route.cjs')(page);await page.goto('http://127.0.0.1:8765/dist/index.html');
await page.waitForFunction(()=>window.GameLoader?.status.presented);
assert.equal(await page.evaluate(()=>Number(getComputedStyle(document.documentElement).zoom)),.9);
const title=await page.locator('.title-lobby').boundingBox();assert(Math.abs(title.width-1440)<2&&Math.abs(title.height-900)<2,JSON.stringify(title));
await page.locator('[data-action="start-game"]').click({timeout:90000});await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();await page.evaluate(()=>{Spine.markRead(state.career);OfficeMessages.close();});
for(const size of [{width:2400,height:1200},{width:1440,height:900},{width:390,height:700}]){
await page.setViewportSize(size);
for(const name of ['office','recruitment','catalog','projects','messages','calendar','tasks','analytics','orgchart','hackathon','tactics']){
await page.evaluate(name=>{state.page=name;render();},name);
await page.mouse.move(size.width-20,size.height-40);await page.mouse.wheel(0,1800);
const result=await page.evaluate(()=>{window.scrollTo(0,500);const top=document.querySelector('.topbar').getBoundingClientRect(),main=document.querySelector('.layout>.main'),r=main.getBoundingClientRect();return {y:scrollY,top:top.top,bottom:r.bottom,h:innerHeight,canScroll:getComputedStyle(main).overflowY,overflow:main.scrollHeight>main.clientHeight+1};});
if(name==='calendar')assert(await page.evaluate(()=>{const cal=document.querySelector('.calendar-page'),main=cal.closest('.workspace-window-body')||document.querySelector('.layout>.main'),css=getComputedStyle(main);return Math.abs(cal.getBoundingClientRect().width-((main.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight))*(window.GameDisplay?.scale||1)))<2;}),'calendar fills workspace');
assert.equal(result.y,0,name);assert.equal(result.top,0,name);assert(result.bottom<=result.h+1,name+JSON.stringify(result));
if(result.overflow&&result.canScroll==='auto'){assert(await page.locator('.layout>.main').evaluate(el=>{el.scrollTop=el.scrollHeight;return el.scrollTop>0}),name+' inner scroll');}
}
}
assert.deepEqual(errors,[]);fs.mkdirSync('.shots/viewport',{recursive:true});await page.setViewportSize({width:1440,height:900});await page.evaluate(()=>{state.page='recruitment';render();});await page.screenshot({path:'.shots/viewport/recruitment.png'});await page.evaluate(()=>{state.page='office';render();});await page.screenshot({path:'.shots/viewport/office-90.png'});console.log('PASS: 90% scale, full-screen title, 11 pages at desktop and mobile sizes; root fixed, HUD stationary, workspace scroll accessible.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
