const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../.shots/tasks-scroll');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8765/dist/index.html');await page.locator('[data-action="start-game"]').click();await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
 async function checkFrame(selector){
  const sizes=await page.locator(selector).evaluate(el=>({bottom:el.getBoundingClientRect().bottom,height:el.clientHeight,scrollHeight:el.scrollHeight,pageHeight:document.documentElement.scrollHeight,viewport:innerHeight,width:document.documentElement.scrollWidth,viewportWidth:innerWidth}));
  if(sizes.height<60||sizes.width>sizes.viewportWidth+1)console.log(await page.evaluate(()=>[...document.querySelectorAll('.main,.tasks-page,.task-header,.task-tabs,.task-deadline,.task-main-layout,.task-chapter-heading,.task-list,.topbar')].map(el=>({name:el.className,height:el.getBoundingClientRect().height,width:el.getBoundingClientRect().width,minHeight:getComputedStyle(el).minHeight,shrink:getComputedStyle(el).flexShrink}))));
  assert.ok(sizes.bottom<=sizes.viewport+1,JSON.stringify(sizes));assert.ok(sizes.pageHeight<=sizes.viewport+1,JSON.stringify(sizes));assert.ok(sizes.width<=sizes.viewportWidth+1,JSON.stringify(sizes));assert.ok(sizes.height>=60,JSON.stringify(sizes));
 }
 async function wheelInside(selector,header){
  const area=page.locator(selector);await area.evaluate(el=>el.scrollTop=0);const before=await page.locator(header).boundingBox(),box=await area.boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.wheel(0,600);
  await page.waitForFunction(selector=>document.querySelector(selector).scrollTop>0,selector);
  const after=await page.locator(header).boundingBox();assert.equal(after.y,before.y);assert.equal(await page.evaluate(()=>scrollY),0);
  await area.evaluate(el=>el.scrollTop=el.scrollHeight);await page.mouse.wheel(0,800);await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>scrollY),0);
 }
 for(const viewport of [{width:1440,height:1000},{width:1366,height:768},{width:390,height:844},{width:360,height:640},{width:844,height:390}]){
  await page.setViewportSize(viewport);await page.locator('.sidebar [data-page="tasks"]').click();await page.mouse.move(viewport.width-8,viewport.height-8);await page.waitForTimeout(350);await page.locator('[data-task-action="tab"][data-task-id="main"]').click();await page.locator('[data-task-action="chapter"][data-task-id="5"]').click();
  await checkFrame('.task-list');await wheelInside('.task-list','.task-header');
  // Last chapter remains visible in the chapter rail after re-render.
  const active=await page.locator('.task-chapters .active').boundingBox(),rail=await page.locator('.task-chapters').boundingBox();assert.ok(active.x+active.width<=rail.x+rail.width+2);
  await page.screenshot({path:path.join(out,`main-${viewport.width}x${viewport.height}.png`)});
  await page.locator('[data-task-action="tab"][data-task-id="side"]').click();await checkFrame('.task-grid');await wheelInside('.task-grid','.task-header');
  await page.locator('.task-grid').evaluate(el=>el.scrollTop=0);await page.locator('[data-task-action="track"][data-task-id="days"]').click();
  await page.locator('.task-grid').evaluate(el=>el.scrollTop=220);const scroll=await page.locator('.task-grid').evaluate(el=>el.scrollTop);
  await page.locator('[data-task-action="claim"][data-task-id="all"]').count().then(async n=>{if(n){await page.locator('[data-task-action="claim"][data-task-id="all"]').click();await page.locator('.reward-continue').click();}});
  assert.equal(await page.locator('.task-grid').evaluate(el=>el.scrollTop),scroll);
  await page.locator('.sidebar [data-page="hackathon"]').click();await checkFrame('.hh-scroll');
  await page.evaluate(()=>{const c=state.career;c.taskProgress.unlocks.hackathon=true;if(!Hackathon.busy(c)){c.ap=6;Hackathon.start(c,people);}state.page='tactics';state.hackMode='command';render();});
  await checkFrame('.hh-scroll');await wheelInside('.hh-scroll','.hh-workspace-tabs');await page.screenshot({path:path.join(out,`command-${viewport.width}x${viewport.height}.png`)});
 }
 assert.deepEqual(errors,[]);console.log('五种桌面、手机及横屏尺寸通过：页面无外层滚动，任务与赛事框内可滚动，固定控件和领奖位置保持稳定。');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
