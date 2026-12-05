// Requires the local server: exercise a real service worker with stale title art.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 const context=await browser.newContext(),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8765/dist/combat-mvp.html');await page.locator('[data-combat="start"]').waitFor();
 await page.evaluate(async()=>{
  const reg=await navigator.serviceWorker.register('game-sw.js',{scope:'/dist/'});await navigator.serviceWorker.ready;
  if(!navigator.serviceWorker.controller)await new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}));
  const manifest={resources:[{url:'title-ui.js',hash:'legacy-title-without-chrome'}]};
  const cache=await caches.open('pm-game-assets-v1');await cache.put('http://127.0.0.1:8765/dist/title-ui.js?__pm_hash=legacy-title-without-chrome',new Response('window.LegacyTitleCache=true;window.TitleScreen={};',{headers:{'Content-Type':'text/javascript'}}));
  await new Promise(resolve=>{const channel=new MessageChannel();channel.port1.onmessage=resolve;navigator.serviceWorker.controller.postMessage({type:'PM_MANIFEST',manifest},[channel.port2]);});
 });
 assert.match(await page.evaluate(()=>fetch('title-ui.js').then(r=>r.text())),/LegacyTitleCache/);
 await page.reload();await page.locator('[data-combat="start"]').waitFor();
 assert.equal(await page.evaluate(()=>typeof GameChrome.frame),'function');assert.equal(await page.locator('canvas').count(),6);
 await page.locator('[data-combat="start"]').click();await page.locator('[data-combat="skill"][data-skill="strike"]').click();await page.locator('.fighter.targetable').first().click();
 assert.ok(await page.evaluate(()=>CombatPreview.match.log.length)>0);assert.deepEqual(errors,[]);
 await page.goto('http://127.0.0.1:8765/dist/index.html');await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:60000});await page.locator('.title-game-primary').waitFor();assert.equal(await page.locator('.title-dock-frame').count(),1);assert.deepEqual(errors,[]);
 console.log('Real stale-cache regression passed: old title script is cached, combat loads and attacks; formal game refreshes manifest and title renders shared frames.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
