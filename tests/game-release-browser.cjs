const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const context=await browser.newContext(),page=await context.newPage(),errors=[],missing=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)missing.push(r.url());});
  await page.route('**/favicon.ico',route=>route.fulfill({status:204}));
  await page.goto(process.env.GAME_RELEASE_URL||'http://127.0.0.1:8766/index.html');
  await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:60000});
  await page.locator('#game-loading').waitFor({state:'detached'});
  const cold=await page.evaluate(()=>GameLoader.status);assert.equal(cold.prepared,cold.total);assert.equal(cold.progress,100);
  await page.locator('[data-action="start-game"]').click();await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
  assert.equal(await page.locator('[data-office="renderer"]').count(),0);assert.equal(await page.evaluate(()=>typeof window.Office3DGame),'undefined');
  assert.ok(await page.locator('#office-actor-layer').isVisible());await page.locator('[data-office="floor"][data-floor="1"]').click();assert.ok(await page.locator('#office-actor-layer').isVisible());
  assert.ok(await page.evaluate(async()=>!!(await (await caches.open('pm-game-bootstrap-v1')).match(new URL('index.html',location.href)))));
  await context.setOffline(true);await page.reload();await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:45000});
  assert.equal(await page.evaluate(()=>GameLoader.status.downloaded),0);assert.deepEqual(missing,[]);assert.deepEqual(errors,[]);
  console.log(JSON.stringify({ok:true,resources:cold.total,checks:'独立发布目录、完整资源、仅2.5D渲染、离线重载'}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
