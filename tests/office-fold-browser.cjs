const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1672,height:940},serviceWorkers:'block',reducedMotion:'no-preference'}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>route.abort());
    await require('./local-game-route.cjs')(page);
    async function ready(){await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:60000});await page.locator('#game-loading').waitFor({state:'detached'});}
    await page.goto('http://127.0.0.1:8765/dist/index.html',{waitUntil:'domcontentloaded'});await ready();
    await page.locator('[data-action="start-game"]').click();await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
    await page.evaluate(()=>{OfficeMessages.tick=()=>{};OfficeUI.action('floor',{floor:3});document.querySelector('#toast')?.classList.remove('show');});
    const footer=page.locator('.office-map-footer'),life=page.locator('.office-life');
    const clockToggle=page.locator('[data-fold="clock"]'),lifeToggle=page.locator('[data-fold="life"]');
    const settled=()=>page.waitForFunction(()=>!document.querySelector('.office-foldable.is-folding'));
    async function aligned(){
      await page.waitForFunction(()=>{
        const clock=document.querySelector('.office-map-footer').getBoundingClientRect(),life=document.querySelector('.office-life').getBoundingClientRect();
        return Math.abs(clock.left-life.left)<1&&Math.abs(clock.top-life.bottom-10)<1;
      });
    }
    const original=await footer.boundingBox(),time=await page.evaluate(()=>({...Career.clock(state.career)}));
    const toggleBox=await clockToggle.boundingBox();assert.ok(toggleBox.x>original.x+original.width-55,'clock toggle sits at far right');
    await clockToggle.click();await settled();
    const collapsed=await footer.boundingBox();assert.equal(collapsed.width,46);assert.equal(collapsed.x,original.x,'collapse stays anchored at left');
    assert.equal(await clockToggle.getAttribute('aria-expanded'),'false');assert.ok(await page.locator('.office-time').evaluate(el=>el.inert));
    assert.equal(await lifeToggle.getAttribute('aria-expanded'),'false','folding clock leaves tests folded');
    assert.equal(await page.evaluate(()=>Career.clock(state.career).paused),time.paused,'folding does not toggle time');
    assert.equal((await life.boundingBox()).width,46);
    await aligned();
    await page.screenshot({path:'.shots/office-fold-both.png'});
    await page.locator('[data-office="floor"][data-floor="4"]').click();
    assert.equal(await clockToggle.getAttribute('aria-expanded'),'false');assert.equal(await lifeToggle.getAttribute('aria-expanded'),'false');
    await page.reload({waitUntil:'domcontentloaded'});await ready();
    if(await page.locator('[data-action="resume-game"]').count())await page.locator('[data-action="resume-game"]').click();
    await footer.waitFor();assert.equal(await clockToggle.getAttribute('aria-expanded'),'false');assert.equal(await lifeToggle.getAttribute('aria-expanded'),'false');
    await aligned();
    await clockToggle.focus();await page.keyboard.press('Enter');await settled();
    assert.ok((await footer.boundingBox()).width>400);assert.equal(await lifeToggle.getAttribute('aria-expanded'),'false');
    await lifeToggle.click();await settled();
    await page.locator('[data-office="floor"][data-floor="3"]').click();assert.ok(await page.locator('#office-water').isVisible());
    assert.equal(await footer.locator('.office-edge-flow rect').count(),2,'border flow survives folding');
    for(const [width,height] of [[1672,940],[1366,768],[390,844]]){
      await page.setViewportSize({width,height});
      for(const toggle of [clockToggle,lifeToggle])assert.ok(await toggle.evaluate(el=>{const r=el.getBoundingClientRect();return r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'toggle fits and receives clicks');
      const clock=await footer.boundingBox(),tests=await life.boundingBox();assert.ok(tests.y+tests.height<=clock.y,'test controls do not cover clock');
      await aligned();
      await clockToggle.click();await settled();await aligned();
      await lifeToggle.click();await settled();await aligned();assert.equal((await footer.boundingBox()).width,46);assert.equal((await life.boundingBox()).width,46);
      await clockToggle.click();await settled();await aligned();
      await lifeToggle.click();await settled();await aligned();
    }
    await page.setViewportSize({width:1672,height:940});
    await page.screenshot({path:'.shots/office-fold-expanded.png'});
    await page.emulateMedia({reducedMotion:'reduce'});await clockToggle.click();assert.equal(await footer.evaluate(el=>el.classList.contains('is-folding')),false);
    await clockToggle.click();assert.deepEqual(errors,[]);
    console.log('PASS: independent left folding, far-right controls, stable time state, keyboard access, floor/reload persistence, three sizes, reduced motion');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
