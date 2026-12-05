const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
  if(process.env.GAME_LOCAL_ROUTE)await require('./local-game-route.cjs')(page);
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))missing.push(r.url());});
  fs.mkdirSync('.shots/player-looks',{recursive:true});
  async function ready(){await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:60000});await page.locator('#game-loading').waitFor({state:'detached'});}
  async function settled(id){await page.waitForFunction(id=>{const f=document.querySelector('[data-appearance-frame]');return f.children.length===1&&f.firstElementChild.dataset.appearanceId===id&&f.getAnimations({subtree:true}).length===0;},id);}
  const next=()=>page.locator('[data-action="setup-look-next"]').click();
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:8765/dist/index.html');await ready();
  await page.locator('[data-action="start-game"]').click();await page.locator('[data-action="setup-next"]').click();
  const portraits=[];
  for(const [gender,prefix] of [['男','male'],['女','female']]){
   await page.locator(`[data-gender="${gender}"]`).click();
   for(let i=1;i<=6;i++){
    const id=`${prefix}-0${i}`;await settled(id);
    assert.equal(await page.locator('[data-look-number]').textContent(),`0${i}`);
    assert.ok(await page.locator('[data-appearance-frame] img').evaluate(img=>img.complete&&img.naturalWidth>0));
    portraits.push(await page.locator('[data-appearance-frame]').innerHTML());
    if(i===1||i===6)await page.screenshot({path:`.shots/player-looks/${id}.png`});
    await next();
   }
   await settled(`${prefix}-01`);await page.locator('[data-action="setup-look-prev"]').click();await settled(`${prefix}-06`);
  }
  // Inspect all twelve actual CSS crops together without modifying the source images.
  const proof=await browser.newPage({viewport:{width:1240,height:790}});
  if(process.env.GAME_LOCAL_ROUTE)await require('./local-game-route.cjs')(proof);
  await proof.setContent(`<style>body{margin:0;padding:25px;background:#091621;color:#ddc591;font:13px sans-serif}.grid{display:grid;grid-template-columns:repeat(6,1fr);gap:20px}.tile{text-align:center}.avatar{display:block;position:relative;height:295px;overflow:hidden;border-radius:90px 90px 8px 8px;border:1px solid #938158;margin-bottom:12px}.portrait-art{position:absolute;inset:0;overflow:hidden}.player-look-sheet{position:absolute;top:0;width:300%;max-width:none;height:auto}</style><div class="grid">${portraits.map((html,i)=>`<div class="tile">${html.replaceAll('src="assets/','src="http://127.0.0.1:8765/dist/assets/')}${i<6?'男性':'女性'} · ${i%6+1}</div>`).join('')}</div>`);
  await proof.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));await proof.screenshot({path:'.shots/player-looks/all-characters.png'});await proof.close();
  await page.locator('#wizard-name-input').fill('林舒');await page.locator('#wizard-school-input').fill('保留院校');
  await page.locator('[data-appearance-gallery]').focus();await page.keyboard.press('ArrowRight');await settled('female-01');await page.keyboard.press('ArrowLeft');await settled('female-06');
  // Rapid user input has a bounded layer count and lands on the last requested portrait.
  await page.evaluate(()=>{for(let i=0;i<17;i++)document.querySelector('[data-action="setup-look-next"]').click();});await settled('female-05');
  assert.equal(await page.locator('#wizard-name-input').inputValue(),'林舒');assert.equal(await page.locator('#wizard-school-input').inputValue(),'保留院校');
  await page.locator('[data-gender="男"]').click();await settled('male-06');await next();await settled('male-01');
  await page.locator('[data-gender="女"]').click();await settled('female-05');
  await page.locator('[data-action="setup-prev"]').click();await page.locator('[data-action="setup-next"]').click();await settled('female-05');
  await page.emulateMedia({reducedMotion:'reduce'});await next();await settled('female-06');assert.equal(await page.locator('[data-appearance-frame]').evaluate(el=>el.getAnimations({subtree:true}).length),0);
  await page.emulateMedia({reducedMotion:'no-preference'});
  for(const [width,height] of [[1440,900],[1280,720],[844,390],[390,844],[360,640]]){
   await page.setViewportSize({width,height});await page.locator('[data-appearance-gallery]').scrollIntoViewIfNeeded();
   const rect=await page.evaluate(()=>({w:innerWidth,h:innerHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight}));assert.ok(rect.sw<=rect.w+1&&rect.sh<=rect.h+1,JSON.stringify(rect));
   for(const arrow of await page.locator('.creation-look-arrow').all())assert.ok(await arrow.evaluate(el=>{const r=el.getBoundingClientRect();return r.x>=0&&r.right<=innerWidth&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'arrow hit target');
   await page.screenshot({path:`.shots/player-looks/selection-${width}.png`});
  }
  await page.setViewportSize({width:1440,height:900});await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();await page.locator('.office-page').waitFor();
  assert.equal(await page.evaluate(()=>state.career.player.appearanceId),'female-06');assert.ok(await page.locator('.player-avatar[data-appearance-id="female-06"]').count()>0);
  await page.evaluate(()=>{persistCareer();state.page='title';render();});assert.equal(await page.locator('.title-dock .player-avatar').getAttribute('data-appearance-id'),'female-06');
  await page.screenshot({path:'.shots/player-looks/title-avatar.png'});await page.reload();await ready();assert.equal(await page.locator('.title-dock .player-avatar').getAttribute('data-appearance-id'),'female-06');
  await page.locator('[data-action="resume-game"]').click();await page.locator('.office-page').waitFor();assert.equal(await page.evaluate(()=>state.career.player.appearanceId),'female-06');
  // Existing saves retain the original portrait until a new appearance is selected.
  await page.evaluate(()=>{delete state.career.player.appearanceId;persistCareer();state.page='title';render();});await page.reload();await ready();assert.equal(await page.locator('.title-dock .player-avatar[data-appearance-id]').count(),0);assert.equal(await page.locator('.title-dock .player-avatar').count(),1);
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log('PASS: 12 portraits, bidirectional wrap/keyboard/rapid input, per-gender memory, draft preservation, reduced motion, 5 viewports, saved appearance in game/title/reload, legacy save compatibility');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
