const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve('.shots/combat-mvp');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 const page=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));await require('./local-game-route.cjs')(page);
 await page.goto('http://127.0.0.1:8765/dist/combat-mvp.html');await page.locator('[data-combat="start"]').waitFor();assert.equal(await page.locator('canvas').count(),6);
 assert.equal(await page.evaluate(()=>Object.keys(CombatPreview.assets).length),6);
 assert.equal(await page.locator('.battle-header').count(),1);
 assert.equal(await page.locator('.turns').count(),0);
 assert.match(await page.locator('.battle-status').innerText(),/第 01 回合/);
 assert.match(await page.locator('.arena').evaluate(e=>getComputedStyle(e).backgroundImage),/combat-arena-v1.webp/);
 assert.equal(await page.locator('.title-control-frame').count()>0,true);
 assert.equal(await page.locator('.title-dock-frame').count(),1);
 assert.equal(await page.locator('.brand-mark img').evaluate(e=>e.complete&&e.naturalWidth>0),true);
 await page.screenshot({path:path.join(out,'ready-desktop.png')});
 await page.locator('[data-combat="setup"]').click();await page.locator('[data-combat="equip"][data-person="0"][data-skill="burst"]').click();await page.locator('[data-combat="equip"][data-person="0"][data-skill="wave"]').click();await page.locator('[data-combat="new"]').click();
 assert.equal(await page.locator('.skill').count(),4);await page.locator('[data-combat="skill"][data-skill="wave"]').click();assert.equal(await page.locator('.fighter.targetable').count(),3);await page.locator('.fighter.targetable').first().click();
 await page.waitForTimeout(1000);assert.ok(await page.evaluate(()=>CombatPreview.match.fighters.filter(p=>p.side==='enemy').every(p=>p.hp<100)));
 await page.waitForTimeout(1900);await page.reload();await page.locator('.arena').waitFor();assert.ok(await page.evaluate(()=>CombatPreview.match.log.length)>=2);
 for(const [w,h] of [[1920,1080],[1440,900],[1366,768],[390,844],[360,640],[844,390]]){
  await page.setViewportSize({width:w,height:h});await page.waitForTimeout(80);
  const box=await page.evaluate(()=>({sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,w:innerWidth,h:innerHeight,skills:[...document.querySelectorAll('.skill')].map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom};})}));
  assert.ok(box.sw<=w+1&&box.sh<=h+1,JSON.stringify(box));for(const s of box.skills)assert.ok(s.x>=0&&s.y>=0&&s.right<=w+1&&s.bottom<=h+1);
  assert.equal(await page.locator('[data-combat="auto"]>span').isVisible(),true);
  assert.equal(await page.locator('[data-combat="speed"]>span').isVisible(),true);
  const logo=await page.locator('.brand-mark').boundingBox(),logoImage=await page.locator('.brand-mark img').boundingBox();assert.ok(logoImage.y+logoImage.height<=logo.y+logo.height+1);
  const dock=await page.locator('.command-panel').boundingBox(),controls=await page.locator('.battle-footer').boundingBox(),safeBottom=await page.locator('#combat-app').evaluate(e=>parseFloat(getComputedStyle(e).paddingBottom));assert.ok(safeBottom>=(w<601||h<601?12:18));assert.ok(Math.abs(h-dock.y-dock.height-safeBottom)<2);assert.ok(controls.y+controls.height<dock.y);assert.ok(dock.height<=(w<601?180:h<600?85:140));
  const sideSafe=await page.locator('#combat-app').evaluate(e=>{const s=getComputedStyle(e);return {left:parseFloat(s.paddingLeft),right:parseFloat(s.paddingRight),gap:parseFloat(s.getPropertyValue('--combat-side-gap'))};});assert.ok(dock.x-sideSafe.left>=sideSafe.gap-1);assert.ok(w-dock.x-dock.width-sideSafe.right>=sideSafe.gap-1);
  if(w>1200){const summary=await page.locator('.commander').boundingBox(),skills=await page.locator('.skill-grid').boundingBox(),header=await page.locator('.battle-header').boundingBox();assert.ok(summary.width<=w*.17);assert.ok(skills.width>=dock.width*.5);assert.ok(header.height<=(w>=1500?96:86));}
  const formation=await page.evaluate(()=>{const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,height:r.height};};return {reference:document.querySelector('.arena').classList.contains('reference-formation'),arena:rect(document.querySelector('.arena')),cards:[...document.querySelectorAll('.fighter')].map(rect),sprites:[...document.querySelectorAll('.fighter.ally .sprite')].map(rect),visible:[...document.querySelectorAll('.fighter')].flatMap((p,i)=>[p.querySelector('.sprite'),p.querySelector('.fighter-label')].map(e=>({...rect(e),owner:i})))};});
  for(const a of formation.cards)assert.ok(a.y>=formation.arena.y&&a.bottom<=formation.arena.bottom,JSON.stringify(formation));
  for(let i=0;i<formation.visible.length;i++){const a=formation.visible[i];for(const b of formation.visible.slice(i+1))if(a.owner!==b.owner)assert.ok(Math.min(a.right,b.right)-Math.max(a.x,b.x)<=1||Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)<=1,`Visible character art overlaps at ${w}x${h}: ${JSON.stringify(formation)}`);}
  assert.ok(formation.sprites[0].height<formation.sprites[1].height);
  if(formation.reference)assert.ok(formation.cards[0].bottom<formation.cards[1].bottom&&formation.cards[1].bottom<formation.cards[2].bottom);
  else assert.ok(Math.abs(formation.cards[1].bottom-formation.cards[2].bottom)<1);
  assert.equal(await page.locator('.fighter-label [role="progressbar"]').count(),6);
  assert.equal(await page.locator('.skill .combat-art-icon').count(),4);
  assert.equal(await page.locator('.commander img,.commander canvas,.commander-portrait').count(),0);
  assert.match(await page.locator('.commander-info').innerText(),/Lv\./);
  await page.screenshot({path:path.join(out,`battle-${w}x${h}.png`)});
 }
 // Simulate an additional device gesture area above the normal comfort gap.
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>{const s=document.querySelector('#combat-app').style;s.setProperty('--combat-device-bottom','28px');s.setProperty('--combat-device-left','20px');s.setProperty('--combat-device-right','28px');window.dispatchEvent(new Event('resize'));});
 const deviceDock=await page.locator('.command-panel').boundingBox();assert.ok(844-deviceDock.y-deviceDock.height>=39);assert.ok(deviceDock.x>=31);assert.ok(390-deviceDock.x-deviceDock.width>=39);await page.screenshot({path:path.join(out,'device-safe-bottom.png')});
 await page.evaluate(()=>{const s=document.querySelector('#combat-app').style;for(const k of ['--combat-device-bottom','--combat-device-left','--combat-device-right'])s.removeProperty(k);window.dispatchEvent(new Event('resize'));});
 await page.setViewportSize({width:1440,height:900});await page.locator('[data-combat="speed"]').click();await page.locator('[data-combat="auto"]').click();await page.locator('[data-combat="result"]').waitFor({timeout:90000});
 await page.locator('.xp-person').first().waitFor();assert.equal(await page.locator('.xp-person').count(),3);assert.match(await page.locator('.sheet').innerText(),/升级/);await page.screenshot({path:path.join(out,'result-desktop.png')});
 const total=await page.evaluate(()=>CombatPreview.people.map(p=>p.development.totalXp));await page.reload();await page.locator('[data-combat="result"]').waitFor();assert.deepEqual(await page.evaluate(()=>CombatPreview.people.map(p=>p.development.totalXp)),total);
 await page.locator('[data-combat="result"]').click();await page.locator('[data-combat="rematch"]').click();await page.locator('[data-combat="setup"]').click();await page.locator('[data-combat="count"][data-count="1"]').click();await page.locator('[data-combat="new"]').click();assert.equal(await page.locator('canvas').count(),2);
 await page.emulateMedia({reducedMotion:'reduce'});await page.locator('[data-combat="skill"][data-skill="strike"]').click();await page.locator('.fighter.targetable').click();await page.waitForTimeout(1000);
 // A missing/stale chrome export must never prevent the battle from rendering.
 await page.evaluate(()=>{delete window.GameChrome;});
 await page.locator('[data-combat="setup"]').click();await page.locator('.loadout-list').first().waitFor();
 assert.equal(await page.locator('.sheet').count(),1);await page.locator('[data-combat="close"]').click();
 assert.deepEqual(errors,[]);console.log('Combat MVP browser: assets, loadout, manual AoE, enemy turns, reload, 5 viewports, automatic full match, upgrade, reward idempotency, 1v1, reduced motion passed.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
