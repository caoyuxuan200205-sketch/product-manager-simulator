const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const manifest=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../dist/game-assets.json'),'utf8'));
const out=path.resolve(__dirname,'../.shots/game-loader');fs.mkdirSync(out,{recursive:true});
const url='http://127.0.0.1:8765/dist/index.html';
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const context=await browser.newContext({viewport:{width:1440,height:900}}),page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.addInitScript(()=>localStorage.setItem('pm-game-access-v1','unlocked'));
 await page.addInitScript(()=>{window.bootSamples=[];new MutationObserver(()=>{const bar=document.querySelector('.boot-progress');if(bar)window.bootSamples.push(Number(bar.getAttribute('aria-valuenow')));}).observe(document,{subtree:true,attributes:true,attributeFilter:['aria-valuenow']});});
 await page.goto(url);await page.locator('.boot-poster').waitFor();assert.equal(await page.locator('#app').getAttribute('inert'),'');
 await page.screenshot({path:path.join(out,'cold-desktop.png')});await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:60000});await page.locator('#game-loading').waitFor({state:'detached'});
 const cold=await page.evaluate(()=>GameLoader.status);assert.equal(cold.prepared,manifest.resources.length);assert.equal(cold.progress,100);assert.ok(cold.downloaded>0);
 const samples=await page.evaluate(()=>window.bootSamples);assert.ok(samples.every((n,i)=>!i||n>=samples[i-1]));assert.equal(samples.at(-1),100);
 await page.locator('[data-action="start-game"]').click();await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();const cash=await page.evaluate(()=>state.career.cash);
 // The first successful visit must already cache the entry; no online reload is required.
 await context.setOffline(true);await page.reload();await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:60000});await page.locator('#game-loading').waitFor({state:'detached'});await context.setOffline(false);
 const warm=await page.evaluate(()=>GameLoader.status);assert.equal(warm.cached,manifest.resources.length);assert.equal(warm.downloaded,0);assert.equal(await page.evaluate(()=>state.career.cash),cash);
 // Offline reload uses the cached entry, manifest, scripts and all game assets.
 await context.setOffline(true);await page.reload();await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:30000});await page.locator('#game-loading').waitFor({state:'detached'});assert.equal(await page.evaluate(()=>state.career.cash),cash);await context.setOffline(false);
 assert.deepEqual(errors,[]);await context.close();
 // Block workers here so network failures can be injected deterministically.
 const retryContext=await browser.newContext({serviceWorkers:'block',viewport:{width:1440,height:900}}),testPage=await retryContext.newPage();let fail=true;
 await retryContext.addInitScript(()=>localStorage.setItem('pm-game-access-v1','unlocked'));
 const target=manifest.resources.find(r=>r.kind==='image'&&!r.url.includes('loading-poster'));
 await testPage.route('**/'+target.url.split('?')[0]+'*',route=>fail?route.abort():route.continue());await testPage.goto(url);
 await testPage.waitForFunction(()=>window.GameLoader?.status.phase==='error',null,{timeout:60000});assert.equal(await testPage.locator('#app').innerHTML(),'');assert.ok((await testPage.evaluate(()=>GameLoader.status.progress))<100);
 const before=await testPage.evaluate(()=>GameLoader.status);assert.equal(before.failures.length,1);await testPage.screenshot({path:path.join(out,'failure-desktop.png')});fail=false;await testPage.locator('.boot-retry').click();
 await testPage.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:60000});assert.equal(await testPage.evaluate(()=>GameLoader.status.prepared),manifest.resources.length);
 // Delay a resource while taking layout screenshots; never use a fake progress timer.
 await retryContext.close();const layout=await browser.newContext({serviceWorkers:'block'}),layoutPage=await layout.newPage();let release;const blocked=new Promise(r=>release=r);
 await layout.addInitScript(()=>localStorage.setItem('pm-game-access-v1','unlocked'));
 await layoutPage.route('**/'+target.url.split('?')[0]+'*',async route=>{await blocked;await route.continue();});await layoutPage.goto(url);
 await layoutPage.waitForFunction(()=>document.querySelector('.boot-poster').complete&&document.querySelector('.boot-poster').naturalWidth>0);
 await layoutPage.waitForTimeout(1500);
 for(const viewport of [{width:1440,height:900},{width:1366,height:768},{width:390,height:844},{width:360,height:640},{width:844,height:390}]){
  await layoutPage.setViewportSize(viewport);const bounds=await layoutPage.locator('.boot-dock').boundingBox();assert.ok(bounds.y>=0&&bounds.y+bounds.height<=viewport.height+1,JSON.stringify(bounds));
  assert.ok(await layoutPage.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth+1));await layoutPage.screenshot({path:path.join(out,`loading-${viewport.width}x${viewport.height}.png`)});
 }
 await layoutPage.emulateMedia({reducedMotion:'reduce'});assert.equal(await layoutPage.locator('.boot-poster').evaluate(el=>getComputedStyle(el).animationName),'none');release();await layoutPage.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:60000});await layout.close();
 console.log(JSON.stringify({ok:true,cold,warm,checks:'完整预加载、实际进度、缓存复用、离线进入、失败重试、存档保留、五种尺寸'},null,2));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
