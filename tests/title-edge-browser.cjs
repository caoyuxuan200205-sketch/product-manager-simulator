const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../.shots/title-edge');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1672,height:941},serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await require('./local-game-route.cjs')(page);
  await page.goto('http://127.0.0.1:8765/dist/index.html');await page.waitForFunction(()=>GameLoader.status.phase==='ready');await page.locator('#game-loading').waitFor({state:'detached'});
  assert.equal(await page.locator('.title-edge-flow').count(),2);
  await page.locator('[data-action="start-game"]').click();await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
  await page.evaluate(()=>{state.page='title';render();});await page.waitForTimeout(1000);
  assert.equal(await page.locator('.title-edge-flow').count(),2);
  assert.equal(await page.locator('.title-game-secondary .title-edge-flow').count(),0);
  // Sample actual animation times: edge highlights move while controls stay still.
  async function sample(time){
   return page.evaluate(time=>{
    const rect=el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
    for(const el of document.querySelectorAll('.title-edge-flow path'))for(const animation of el.getAnimations()){animation.pause();animation.currentTime=time;}
    return {offsets:[...document.querySelectorAll('.title-edge-spark')].map(el=>getComputedStyle(el).strokeDashoffset),rects:[...document.querySelectorAll('.title-dock button')].map(rect)};
   },time);
  }
  const first=await sample(0);await page.locator('.title-command-area').screenshot({path:path.join(out,'edge-phase-0.png')});
  const next=await sample(2500);await page.locator('.title-command-area').screenshot({path:path.join(out,'edge-phase-2500.png')});
  assert.ok(first.offsets.every((offset,i)=>offset!==next.offsets[i]));assert.deepEqual(first.rects,next.rects);
  for(const [width,height] of [[3072,1574],[1672,941],[1366,768],[844,390],[390,844],[360,640]]){
   await page.setViewportSize({width,height});
   for(const button of await page.locator('.title-dock button').all())assert.ok(await button.evaluate(el=>{const r=el.getBoundingClientRect();return r.x>=0&&r.y>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'controls fit and remain clickable');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.documentElement.scrollHeight<=innerHeight+1));
   await page.screenshot({path:path.join(out,`edge-${width}x${height}.png`)});
  }
  await page.setViewportSize({width:1672,height:941});
  await page.locator('[data-action="view-saves"]').click();assert.equal(await page.locator('#modal .save-row').count(),3);await page.locator('#modal .modal-close-icon-btn').click();
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.ok(await page.locator('.title-edge-flow').evaluateAll(els=>els.every(el=>getComputedStyle(el).display==='none')));
  assert.ok(await page.locator('.title-edge-flow path').evaluateAll(els=>els.every(el=>el.getAnimations().length===0)));
  await page.locator('[data-action="resume-game"]').focus();await page.keyboard.press('Enter');await page.locator('.office-page').waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS: moving edge highlights, stable button positions, fresh/saved states, six sizes, mouse/keyboard controls, reduced-motion static border');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
