const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../.shots/rewards');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await require('./local-game-route.cjs')(page);
 await page.goto('http://127.0.0.1:8765/dist/index.html');await page.locator('[data-action="start-game"]').click();await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();await page.locator('.sidebar [data-page="tasks"]').click();
 const cash=await page.evaluate(()=>state.career.cash);await page.locator('[data-task-action="claim"][data-task-id="M01"]').click();
 assert.equal(await page.evaluate(()=>state.career.cash),cash+60);await page.locator('.reward-dialog[open]').waitFor();assert.equal(await page.locator('.reward-list article').count(),1);
 await page.waitForFunction(()=>document.querySelector('[data-reward-amount]').textContent==='60');assert.match(await page.locator('.reward-list').innerText(),/找到自己的位置/);
 await page.screenshot({path:path.join(out,'single-desktop.png')});
 await page.keyboard.press('Tab');assert.ok(await page.evaluate(()=>document.activeElement.closest('.reward-dialog')));
 await page.locator('.reward-continue').click();await page.locator('.reward-dialog').waitFor({state:'detached'});assert.equal(await page.locator('.reward-dialog').count(),0);assert.equal(await page.evaluate(()=>state.career.cash),cash+60);
 assert.equal(await page.locator('.reward-flight').count(),1);await page.waitForFunction(()=>!document.querySelector('.reward-flight'));
 await page.reload();await page.locator('[data-action="resume-game"]').click();await page.locator('.sidebar [data-page="tasks"]').click();assert.equal(await page.locator('.reward-dialog').count(),0);assert.equal(await page.evaluate(()=>state.career.cash),cash+60);
 assert.equal(await page.evaluate(()=>{try{Tasks.claim(state.career,'M01');return false;}catch{return true;}}),true);
 // UI fixtures mark earned tasks; the real claim function still records and pays them.
 await page.evaluate(()=>{const t=state.career.taskProgress;t.completed.M02={day:1};t.completed.M09={day:1};t.completed['S-days-1']={day:5};t.unlocks.peer=true;render();});
 await page.locator('[data-task-action="claim"][data-task-id="all"]').click();await page.waitForFunction(()=>document.querySelector('[data-reward-amount]').textContent==='240');
 assert.equal(await page.evaluate(()=>state.career.cash),cash+300);assert.equal(await page.locator('.reward-list article').count(),3);assert.match(await page.locator('.reward-list').innerText(),/同事推荐已开放/);
 await page.screenshot({path:path.join(out,'bundle-desktop.png')});await page.keyboard.press('Escape');await page.locator('.reward-dialog').waitFor({state:'detached'});assert.equal(await page.locator('.reward-dialog').count(),0);
 await page.evaluate(()=>{const c=state.career;for(const m of Tasks.main)c.taskProgress.completed[m.id]??={day:c.day};for(const chain of Tasks.chains)chain.targets.forEach((_,i)=>c.taskProgress.completed[`S-${chain.id}-${i+1}`]??={day:c.day});render();});
 await page.locator('[data-task-action="claim"][data-task-id="all"]').click();await page.waitForFunction(()=>document.querySelector('[data-reward-amount]').textContent==='20,600');
 assert.equal(await page.evaluate(()=>state.career.cash),cash+20900);assert.equal(await page.locator('.reward-list article').count(),74);
 for(const viewport of [{width:1440,height:1000},{width:1366,height:768},{width:390,height:844},{width:360,height:640},{width:844,height:390}]){
  await page.setViewportSize(viewport);
  const geometry=await page.locator('.reward-dialog').evaluate(el=>{const r=el.getBoundingClientRect(),list=el.querySelector('.reward-list');return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,vw:innerWidth,vh:innerHeight,listHeight:list.clientHeight,listScrollHeight:list.scrollHeight,bodyHeight:document.documentElement.scrollHeight};});
  assert.ok(geometry.left>=0&&geometry.right<=geometry.vw+1&&geometry.top>=0&&geometry.bottom<=geometry.vh+1,JSON.stringify(geometry));assert.ok(geometry.listHeight>=60&&geometry.listScrollHeight>geometry.listHeight,JSON.stringify(geometry));assert.ok(geometry.bodyHeight<=geometry.vh+1,JSON.stringify(geometry));
  const footer=await page.locator('.reward-footer').boundingBox(),area=await page.locator('.reward-list').boundingBox();await page.locator('.reward-list').evaluate(el=>el.scrollTop=0);
  await page.mouse.move(area.x+area.width/2,area.y+area.height/2);await page.mouse.wheel(0,600);await page.waitForFunction(()=>document.querySelector('.reward-list').scrollTop>0);assert.ok(Math.abs((await page.locator('.reward-footer').boundingBox()).y-footer.y)<1);assert.equal(await page.evaluate(()=>scrollY),0);
  await page.screenshot({path:path.join(out,`bundle-${viewport.width}x${viewport.height}.png`)});
 }
 await page.locator('.reward-close').click();await page.locator('.reward-dialog').waitFor({state:'detached'});await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>RewardUI.show({amount:100,balance:state.career.cash,items:[{title:'在这里工作的日子',label:'长期支线 · 5 个工作日',amount:100,side:true}]}));
 assert.equal(await page.locator('[data-reward-amount]').innerText(),'100');assert.equal(await page.locator('.coin-center').evaluate(el=>getComputedStyle(el).animationName),'none');await page.keyboard.press('Escape');await page.locator('.reward-dialog').waitFor({state:'detached'});
 await page.emulateMedia({reducedMotion:'no-preference'});await page.evaluate(()=>RewardUI.show({amount:100,balance:state.career.cash,items:[{title:'快速关闭',label:'展示检查',amount:100}]}));await page.keyboard.press('Escape');await page.locator('.reward-dialog').waitFor({state:'detached'});
 await page.waitForTimeout(1200);assert.equal(await page.locator('.reward-dialog,.reward-flight').count(),0);assert.deepEqual(errors,[]);
 console.log('单项与批量奖励、金额动画、防重复入账、刷新恢复、金币回流、键盘关闭、74项框内滚动、五种尺寸和减少动画设置通过。');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
