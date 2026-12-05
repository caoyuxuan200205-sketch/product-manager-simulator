const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../.shots/task-loot');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await require('./local-game-route.cjs')(page);
  await page.route('**/game-assets.json',async route=>{
   const manifest=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../dist/game-assets.json'),'utf8'));
   manifest.resources=manifest.resources.filter(r=>/\.(?:js|css)(?:\?|$)/.test(r.url));
   manifest.totalBytes=manifest.resources.reduce((n,r)=>n+r.bytes,0);
   await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(manifest)});
  });
  await page.goto('http://127.0.0.1:8765/dist/index.html');
  try{await page.locator('[data-action="start-game"]').click({timeout:120000});}
  catch(e){console.error('Loader state',await page.evaluate(()=>({status:window.GameLoader?.status,text:document.body.innerText.slice(0,500)})),errors);throw e;}
  await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
  await page.evaluate(()=>{const c=state.career;c.taskProgress.completed.M06={day:c.day,lootId:'E101'};state.page='tasks';state.taskTab='main';state.taskChapter=1;render();});
  const card=page.locator('[data-task-card="M06"]');
  assert.equal(await page.locator('[data-task-card="M07"] .task-cash .task-coin').count(),1);
  assert.equal(await page.locator('.task-summary-cash .task-coin').count(),1);
  assert.equal(await page.locator('[data-task-card="M07"] .task-coin').evaluate(e=>e.complete&&e.naturalWidth>0),true);
  assert.equal(await page.locator('[data-task-card="M09"] .task-cash>span').evaluate(e=>getComputedStyle(e).width),await page.locator('[data-task-card="M09"] .task-loot img').evaluate(e=>getComputedStyle(e).width));
  assert.equal(await card.locator('.task-loot img').count(),1);
  assert.match(await card.innerText(),/需求卡片夹/);
  assert.equal(await card.locator('.task-loot img').evaluate(e=>e.complete&&e.naturalWidth>0),true);
  await page.screenshot({path:path.join(out,'task-preview.png')});
  const cash=await page.evaluate(()=>state.career.cash);
  await card.locator('[data-task-action="claim"]').click();
  assert.equal(await page.evaluate(()=>state.career.cash),cash+80);
  assert.equal(await page.evaluate(()=>EquipmentSystem.ensure(state.career).equipmentInstances.filter(x=>x.definitionId==='E101').length),1);
  assert.match(await page.locator('.reward-list').innerText(),/需求卡片夹 ×1/);
  assert.equal(await page.locator('.reward-loot img').evaluate(e=>e.complete&&e.naturalWidth>0),true);
  assert.equal(await page.locator('.reward-cash img').evaluate(e=>e.complete&&e.naturalWidth>0),true);
  assert.equal(await page.locator('.reward-cash img').evaluate(e=>getComputedStyle(e).width),await page.locator('.reward-loot img').evaluate(e=>getComputedStyle(e).width));
  await page.waitForTimeout(1100);
  await page.screenshot({path:path.join(out,'reward-receipt.png')});
  await page.locator('.reward-continue').click();
  await page.evaluate(()=>{const c=state.career,t=c.taskProgress;t.completed.M05={day:c.day};t.claimed.M05=true;delete t.lootVersion;render();});
  assert.equal(await page.locator('[data-task-action="backfill"][data-task-id="all"]').count(),1);
  const before=await page.evaluate(()=>state.career.cash);
  await page.locator('[data-task-action="backfill"][data-task-id="all"]').click();
  assert.equal(await page.evaluate(()=>state.career.cash),before);
  assert.equal(await page.evaluate(()=>EquipmentSystem.ensure(state.career).itemStacks.I102),1);
  assert.match(await page.locator('.reward-list').innerText(),/鼓励卡 ×1/);
  assert.match(await page.locator('.reward-total').innerText(),/历史物资补发[\s\S]*1 件/);
  await page.locator('.reward-continue').click();
  assert.equal(await page.locator('[data-task-action="backfill"][data-task-id="all"]').count(),0);
  await page.setViewportSize({width:390,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  console.log('任务物品预览、图标、领取入库、旧档补领和窄屏布局通过。');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
