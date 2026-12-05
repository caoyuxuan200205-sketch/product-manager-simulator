const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const pause=page=>page.waitForTimeout(420);
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8765/dist/index.html');await page.locator('[data-action="start-game"]').click();await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
 await page.evaluate(()=>{Career.clock(state.career).paused=true;OfficeMessages.tick=()=>{};document.querySelector('#toast')?.classList.remove('show');});await page.mouse.move(900,400);await pause(page);
 const rail=page.locator('.sidebar'),map=page.locator('#office-viewport'),before=await map.boundingBox();assert.equal(Math.round((await rail.boundingBox()).width),72);
 await rail.hover();await pause(page);const expanded=await map.boundingBox();assert.equal(Math.round((await rail.boundingBox()).width),220);assert.equal(Math.round(expanded.x-before.x),148);assert.equal(Math.round(before.width-expanded.width),148);
 assert.equal(Math.round((await page.locator('.topbar').boundingBox()).x),0);await page.locator('[data-sidebar-pin]').click();await page.mouse.move(900,400);await pause(page);
 assert.equal(await page.locator('[data-sidebar-pin]').getAttribute('aria-pressed'),'true');assert.equal(Math.round((await rail.boundingBox()).width),220);
 await page.evaluate(()=>GameFeel.notice(['完成主线：找到自己的位置']));assert.ok((await page.locator('.game-milestone').boundingBox()).x>=220);await page.evaluate(()=>document.querySelector('.game-milestone').remove());
 fs.mkdirSync('.shots/sidebar',{recursive:true});await page.screenshot({path:'.shots/sidebar/pinned-office.png'});
 await page.locator('.sidebar [data-page="tasks"]').click();await page.mouse.move(1000,600);await pause(page);assert.equal(Math.round((await rail.boundingBox()).width),220);assert.ok((await page.locator('.tasks-page').boundingBox()).x>=220);await page.screenshot({path:'.shots/sidebar/pinned-tasks.png'});
 for(const id of ['projects','messages','calendar','orgchart','interns','analytics','hackathon']){
  await page.locator(`.sidebar [data-page="${id}"]`).click();await page.mouse.move(1100,400);await pause(page);
  assert.ok((await page.locator('.main').boundingBox()).x>=220,`${id} clears sidebar`);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${id} fits viewport`);
 }
 await page.reload();await page.locator('[data-action="resume-game"]').click();await page.mouse.move(900,400);await pause(page);assert.equal(await page.locator('[data-sidebar-pin]').getAttribute('aria-pressed'),'true');assert.equal(Math.round((await rail.boundingBox()).width),220);
 for(const viewport of [{width:1366,height:768},{width:844,height:390},{width:390,height:844},{width:360,height:640}]){
  await page.setViewportSize(viewport);await pause(page);
  const side=await rail.boundingBox(),main=await page.locator('.main').boundingBox(),clock=await page.locator('#office-clock-pause').boundingBox();
  assert.ok(main.x>=side.x+side.width-1,'main clears sidebar');assert.ok(clock.x>=main.x&&clock.x+clock.width<=viewport.width&&clock.y+clock.height<=viewport.height,'clock visible');
  const tracker=await page.locator('.task-office-tracker').boundingBox();assert.ok(tracker.x>=main.x&&tracker.x+tracker.width<=viewport.width+1,'tracker stays in workspace');assert.ok(tracker.y+tracker.height<=clock.y||tracker.x>=clock.x+clock.width,'tracker clears clock');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no page overflow');
  await page.screenshot({path:`.shots/sidebar/pinned-office-${viewport.width}.png`});
  await page.locator('.sidebar [data-page="tasks"]').click();await page.mouse.move(viewport.width-4,viewport.height-4);await pause(page);
  const frame=await page.locator('.task-list').boundingBox();assert.ok(frame.height>=60&&frame.y+frame.height<=viewport.height+1,JSON.stringify(frame));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.documentElement.scrollHeight<=innerHeight+1));
  await page.screenshot({path:`.shots/sidebar/pinned-tasks-${viewport.width}.png`});await page.locator('.sidebar [data-page="office"]').click();
 }
 await page.setViewportSize({width:1440,height:900});await page.locator('[data-sidebar-pin]').click();await page.mouse.move(900,400);await pause(page);assert.equal(Math.round((await rail.boundingBox()).width),72);assert.equal(await page.locator('[data-sidebar-pin]').getAttribute('aria-pressed'),'false');
 await page.locator('[data-sidebar-pin]').focus();await page.keyboard.press('Tab');await pause(page);assert.equal(Math.round((await rail.boundingBox()).width),220);assert.ok((await map.boundingBox()).x>=220);
 await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await rail.evaluate(e=>getComputedStyle(e).transitionDuration),'0s');assert.deepEqual(errors,[]);
 const touch=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await touch.goto('http://127.0.0.1:8765/dist/index.html');await touch.locator('[data-action="start-game"]').tap();await touch.locator('[data-action="setup-next"]').tap();await touch.locator('[data-action="setup-confirm"]').tap();await touch.locator('[data-onboarding="skip"]').tap();await touch.locator('[data-sidebar-pin]').tap();await pause(touch);assert.equal(await touch.locator('[data-sidebar-pin]').getAttribute('aria-pressed'),'true');assert.equal(Math.round((await touch.locator('.sidebar').boundingBox()).width),168);await touch.locator('[data-sidebar-pin]').tap();await pause(touch);assert.equal(Math.round((await touch.locator('.sidebar').boundingBox()).width),64);
 console.log('PASS: hover reflow, pin/unpin, page and reload persistence, topbar stability, keyboard, touch, five viewports, clock access and reduced motion');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
