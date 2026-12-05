const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../.shots/hud');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
const page=await browser.newPage({viewport:{width:1672,height:940}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://127.0.0.1:8765/dist/index.html');await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:60000});await page.locator('#game-loading').waitFor({state:'detached'});
await page.locator('[data-action="start-game"]').click();await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
await page.evaluate(()=>{Career.clock(state.career).paused=true;OfficeMessages.tick=()=>{};OfficeUI.action('floor',{floor:1});document.querySelector('#toast')?.classList.remove('show');});
for(const [name,width,height] of [['desktop',1672,940],['laptop',1440,900],['mobile',390,844],['landscape',844,390]]){
await page.setViewportSize({width,height});await page.waitForTimeout(700);await page.screenshot({path:path.join(out,name+'.png')});
assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no horizontal page scroll '+name);
const clock=await page.locator('#office-clock-pause').boundingBox();assert.ok(clock&&clock.y+clock.height<=height&&clock.x>=0,'clock visible '+name);
const tracker=await page.locator('.task-office-tracker').boundingBox();assert.ok(tracker.x>=clock.x+clock.width||tracker.y+tracker.height<=clock.y||tracker.x+tracker.width<=clock.x,'tracker does not cover clock '+name);
}
await page.setViewportSize({width:1672,height:940});await page.locator('[data-office="floor"][data-floor="3"]').click();await page.waitForTimeout(400);await page.screenshot({path:path.join(out,'workspace.png')});
await page.locator('[data-page="tasks"]').click();await page.waitForTimeout(300);await page.screenshot({path:path.join(out,'tasks.png')});
for(const [name,width,height] of [['desktop',1440,900],['mobile',390,844],['landscape',844,390]]){
await page.setViewportSize({width,height});await page.evaluate(()=>modal('项目进展通知','<p>当前项目的进度与反馈。长消息应在面板内滚动，底部操作始终可见。</p>'.repeat(40)));
const box=await page.locator('#modal').boundingBox(),actions=await page.locator('#modal .actions').boundingBox();assert.ok(box.y>=0&&box.y+box.height<=height+1,'event fits '+name);assert.ok(actions.y+actions.height<=height,'event actions visible '+name);
assert.ok(await page.locator('#modal .modal-body-content').evaluate(e=>e.scrollHeight>e.clientHeight),'event body scrolls '+name);await page.screenshot({path:path.join(out,'event-'+name+'.png')});await page.keyboard.press('Escape');
}
assert.equal(await page.locator('[data-office="renderer"]').count(),0);assert.deepEqual(errors,[]);console.log('HUD viewport / clock / navigation checks passed');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
