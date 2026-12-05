const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 const page=await browser.newPage({serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.abort());await require('./local-game-route.cjs')(page);
 await page.goto('http://127.0.0.1:8765/dist/index.html');await page.locator('[data-action="start-game"]').click({timeout:90000});await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
 const body='.workspace-window[data-workspace="tasks"] .workspace-window-body';
 fs.mkdirSync('.shots/tasks-window-wheel',{recursive:true});
 for(const size of [{width:1440,height:900},{width:1366,height:768},{width:390,height:844}]){
  await page.setViewportSize(size);await page.evaluate(()=>{state.page='tasks';state.taskTab='main';state.taskChapter=1;render();});
  for(const selector of ['.workspace-window-head','.task-header','.task-chapters button','.task-card h3','.task-card footer button']){
   await page.locator(body).evaluate(e=>e.scrollTop=0);const target=page.locator(selector).first();await target.scrollIntoViewIfNeeded();
   const pos=await page.locator(body).evaluate(e=>e.scrollTop),box=await target.boundingBox(),header=await page.locator('.workspace-window-head').boundingBox();
   await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.wheel(0,160);
   await page.waitForFunction(({body,pos})=>document.querySelector(body).scrollTop>pos,{body,pos});
   assert.equal((await page.locator('.workspace-window-head').boundingBox()).y,header.y);
   const down=await page.locator(body).evaluate(e=>e.scrollTop);
   const h=await page.locator('.workspace-window-head').boundingBox();await page.mouse.move(h.x+30,h.y+10);await page.mouse.wheel(0,-100);
   await page.waitForFunction(({body,down})=>document.querySelector(body).scrollTop<down,{body,down});
  }
  await page.locator(body).evaluate(e=>e.scrollTop=e.scrollHeight);await page.mouse.wheel(0,900);await page.waitForTimeout(100);
  assert.equal(await page.evaluate(()=>scrollY),0);assert.ok(await page.locator(body).evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  await page.screenshot({path:`.shots/tasks-window-wheel/main-${size.width}.png`});
  await page.evaluate(()=>{state.taskTab='side';render();});await page.locator(body).evaluate(e=>e.scrollTop=200);
  const h=await page.locator('.workspace-window-head').boundingBox();await page.mouse.move(h.x+30,h.y+10);await page.mouse.wheel(0,180);
  await page.waitForFunction(body=>document.querySelector(body).scrollTop>200,body);
  await page.locator('.workspace-window .message-window-close').click();assert.equal(await page.evaluate(()=>state.page),'office');
 }
 assert.deepEqual(errors,[]);console.log('Passed: cards, buttons, chapters and headers scroll both directions; main/side; fixed close control; no outer overflow; desktop/mobile');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
