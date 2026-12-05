const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1672,height:941}}),errors=[],missing=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))missing.push(r.url());});
  const base=process.env.GAME_URL||'http://127.0.0.1:8765/dist/index.html';
  async function ready(){await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:60000});await page.locator('#game-loading').waitFor({state:'detached'});}
  async function home(){await page.evaluate(()=>{state.page='title';render();});await page.waitForTimeout(850);}
  async function fit(){
   const info=await page.evaluate(()=>({w:innerWidth,h:innerHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,rects:[...document.querySelectorAll('.title-dock button,.title-logo,.title-local-status')].map(el=>{const r=el.getBoundingClientRect();return {name:el.getAttribute('data-action')||el.className,x:r.x,y:r.y,right:r.right,bottom:r.bottom};})}));
   assert.ok(info.sw<=info.w+1&&info.sh<=info.h+1,JSON.stringify(info));
   for(const r of info.rects)assert.ok(r.x>=0&&r.y>=0&&r.right<=info.w+1&&r.bottom<=info.h+1,JSON.stringify(r));
   for(const b of await page.locator('.title-dock button').all()){
    assert.ok(await b.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'button hit target');
   }
  }
  fs.mkdirSync('.shots/title-lobby',{recursive:true});
  await page.goto(base);await ready();await page.waitForTimeout(1000);await fit();
  assert.equal(await page.locator('[data-action="resume-game"]').count(),0);
  assert.equal(await page.locator('.title-logo img').getAttribute('alt'),'燃烧吧！产品经理');
  assert.ok(await page.locator('.title-lobby img').evaluateAll(imgs=>imgs.every(i=>i.complete&&i.naturalWidth>0)));
  assert.equal(await page.evaluate(()=>window.TitleScreen.slides.length),4);
  assert.equal(await page.evaluate(()=>window.TitleScreen.intervalMs),10000);
  assert.equal(await page.locator('.title-backdrop-slide').count(),4);
  assert.equal(await page.evaluate(()=>window.TitleScreen.currentIndex),0);
  await page.evaluate(()=>window.TitleScreen.nextSlide(true));
  assert.equal(await page.evaluate(()=>window.TitleScreen.currentIndex),1);
  assert.equal(await page.locator('.title-backdrop.is-transitioning').count(),1);
  assert.equal(await page.locator('.title-backdrop-slide.is-active.is-entering').getAttribute('data-slide-index'),'1');
  assert.equal(await page.locator('.title-backdrop-slide.is-leaving').getAttribute('data-slide-index'),'0');
  await page.screenshot({path:'.shots/title-lobby/slide-2-transition.png'});
  await page.evaluate(()=>window.TitleScreen.nextSlide(true));
  assert.equal(await page.evaluate(()=>window.TitleScreen.currentIndex),2);
  await page.screenshot({path:'.shots/title-lobby/slide-3-transition.png'});
  await page.evaluate(()=>window.TitleScreen.setSlide(0,false));
  await page.screenshot({path:'.shots/title-lobby/fresh-1672.png'});
  await page.locator('[data-action="view-saves"]').click();assert.equal(await page.locator('#modal .save-row').count(),3);await page.locator('#modal .modal-close-icon-btn').click();
  await page.locator('[data-action="start-game"]').click();await page.locator('[data-action="setup-next"]').click();await page.locator('#wizard-name-input').fill('曹宇轩');await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
  await page.evaluate(()=>{state.career.day=2;persistCareer();});await home();await page.waitForTimeout(1900);
  assert.equal(await page.locator('.title-player-name').textContent(),'曹宇轩');
  for(const [w,h] of [[1672,941],[1920,1080],[3072,1572],[1366,768],[1280,800],[844,390],[390,844],[360,640]]){
   await page.setViewportSize({width:w,height:h});await page.waitForTimeout(150);await fit();await page.screenshot({path:`.shots/title-lobby/saved-${w}.png`});
  }
  await page.setViewportSize({width:1672,height:941});
  await page.locator('[data-action="title-edit-name"]').click();await page.locator('#title-player-name').fill('');await page.keyboard.press('Enter');assert.ok(await page.locator('#modal').isVisible());
  const name='测<&试长姓名测试';await page.locator('#title-player-name').fill(name);await page.keyboard.press('Enter');assert.equal(await page.locator('.title-player-name').textContent(),name);
  await page.reload();await ready();assert.equal(await page.locator('.title-player-name').textContent(),name);
  await page.locator('[data-action="new-game"]').click();assert.equal(await page.evaluate(()=>state.page),'setup');await page.locator('[data-action="setup-cancel"]').click();assert.equal(await page.locator('.title-player-name').textContent(),name);
  await page.locator('[data-action="view-saves"]').click();await page.locator('[data-action="career-load"]').first().click();await page.locator('.office-page').waitFor();assert.equal(await page.evaluate(()=>state.career.player.name),name);
  await home();await page.locator('[data-action="resume-game"]').focus();await page.keyboard.press('Enter');await page.locator('.office-page').waitFor();
  await page.emulateMedia({reducedMotion:'reduce'});await home();assert.equal(await page.locator('.title-backdrop').evaluate(el=>getComputedStyle(el).animationName),'none');
  await page.evaluate(()=>{state.career.player.gender='女';state.career.player.name='林舒';render();});await page.screenshot({path:'.shots/title-lobby/female-1672.png'});
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log('PASS title lobby: artwork loaded, eight screen sizes, fresh/saved state, rename escaping + persistence, saves/load, new/cancel, keyboard Continue, reduced motion, no errors/missing assets');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
