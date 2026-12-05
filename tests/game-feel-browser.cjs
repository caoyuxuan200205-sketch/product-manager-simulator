const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../.shots/game-feel');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8765/dist/index.html');await page.locator('[data-action="start-game"]').click();await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
 await page.evaluate(()=>{Career.clock(state.career).paused=true;OfficeMessages.tick=()=>{};document.querySelector('.game-milestone')?.remove();});
 // Spending uses the real rule; presentation must not spend again on another render.
 const ap=await page.evaluate(()=>state.career.ap);
 await page.evaluate(()=>{Career.spend(state.career,1);render();});assert.equal(await page.evaluate(()=>state.career.ap),ap-1);assert.match(await page.locator('.game-stat-delta').first().innerText(),/-1 行动力/);
 await page.screenshot({path:path.join(out,'action-feedback.png')});await page.evaluate(()=>render());assert.equal(await page.locator('.game-stat-delta').count(),0);assert.equal(await page.evaluate(()=>state.career.ap),ap-1);
 // A new floor animates once; a regular refresh of that floor stays steady.
 await page.locator('[data-office="floor"][data-floor="2"]').click();assert.equal(await page.locator('.game-scene-arrive').count(),1);await page.evaluate(()=>render());assert.equal(await page.locator('.game-scene-arrive').count(),0);
 const canvas=page.locator('.office-canvas'),box=await canvas.boundingBox();await page.mouse.click(box.x+box.width*.1,Math.max(250,box.y+box.height*.4));assert.equal(await page.locator('.game-scene-ping').count(),1);await page.waitForFunction(()=>!document.querySelector('.game-scene-ping'));
 // Task notices use persisted actual completion flags; reload cannot replay them.
 await page.evaluate(()=>{const c=state.career;c.taskProgress.completed.M02={day:c.day};c.taskProgress.notices.push('完成主线：第一份候选名单');render();});
 assert.match(await page.locator('.game-milestone').innerText(),/第一份候选名单/);const before=await page.evaluate(()=>JSON.stringify(state.career));await page.evaluate(()=>GameFeel.mount());assert.equal(await page.evaluate(()=>JSON.stringify(state.career)),before);
 for(const viewport of [{width:1440,height:900},{width:1366,height:768},{width:390,height:844},{width:360,height:640},{width:844,height:390}]){
  await page.setViewportSize(viewport);await page.evaluate(()=>GameFeel.notice(['完成主线：第一份候选名单']));
  const banner=await page.locator('.game-milestone').boundingBox(),clock=await page.locator('#office-clock-pause').boundingBox();
  assert.ok(banner.x>=0&&banner.x+banner.width<=viewport.width+1&&banner.y+banner.height<=viewport.height+1,JSON.stringify(banner));assert.ok(banner.y+banner.height<=clock.y||banner.x>=clock.x+clock.width||banner.x+banner.width<=clock.x,'banner clear of clock');
  await page.screenshot({path:path.join(out,`office-${viewport.width}x${viewport.height}.png`)});
  await page.locator('.sidebar [data-page="tasks"]').click();
  await page.mouse.move(viewport.width-8,viewport.height-8);await page.waitForTimeout(350);
  assert.equal(await page.locator('.task-chapters .quest-crest').count(),6);assert.ok(await page.locator('.quest-key-art').evaluate(el=>el.complete&&el.naturalWidth>0));
  const frame=await page.evaluate(()=>({width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,vw:innerWidth,vh:innerHeight}));
  await page.screenshot({path:path.join(out,`journey-${viewport.width}x${viewport.height}.png`)});
  assert.ok(frame.width<=frame.vw+1&&frame.height<=frame.vh+1,JSON.stringify(frame));
  const list=await page.locator('.task-list').boundingBox();assert.ok(list.height>=60&&list.y+list.height<=viewport.height+1,JSON.stringify(list));
  await page.screenshot({path:path.join(out,`journey-${viewport.width}x${viewport.height}.png`)});await page.locator('.sidebar [data-page="office"]').click();
 }
 await page.setViewportSize({width:1440,height:900});await page.locator('.sidebar [data-page="tasks"]').click();const cash=await page.evaluate(()=>state.career.cash);
 await page.locator('[data-task-action="claim"][data-task-id="M02"]').click();await page.locator('.reward-dialog[open]').waitFor();assert.equal(await page.evaluate(()=>state.career.cash),cash+60);assert.match(await page.locator('.tb-cash .game-stat-delta').innerText(),/\+¥60/);await page.locator('.reward-continue').click();
 await page.reload();await page.locator('[data-action="resume-game"]').click();await page.locator('.sidebar').waitFor();assert.equal(await page.locator('.game-milestone,.game-stat-delta').count(),0);assert.equal(await page.evaluate(()=>state.career.cash),cash+60);
 await page.emulateMedia({reducedMotion:'reduce'});await page.locator('.sidebar [data-page="office"]').click();await page.locator('[data-office="floor"][data-floor="3"]').click();
 assert.equal(await page.locator('.office-canvas').evaluate(el=>getComputedStyle(el).animationName),'none');await page.evaluate(()=>GameFeel.notice(['完成支线：在这里工作的日子']));assert.equal(await page.locator('.game-milestone').evaluate(el=>getComputedStyle(el).animationName),'none');
 assert.equal(await page.locator('[data-office="renderer"]').count(),0);assert.deepEqual(errors,[]);console.log('Game feel: real action/reward deltas, no duplicate spending, floor transition, scene ping cleanup, saved completion notices, five viewport sizes, reduced motion and 2.5D entry passed.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
