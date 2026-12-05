const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../.shots/office-3d-ambient');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1100}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8765/dist/office-mvp.html?v=game-4');
  await page.evaluate(()=>{state.career.spine.messages=[];officePreview=false;setStoredActiveSlot(1);persistCareer();});
  await page.locator('[data-office="renderer"]').click();await page.waitForFunction(()=>Office3DGame.current?.clock);
  await page.locator('[data-office="floor"][data-floor="3"]').click();await page.waitForFunction(()=>Office3DGame.current?.floor===3&&Office3DGame.current?.clock);
  await page.evaluate(()=>{Office3DGame.world.auto=false;Office3DGame.current.api.advance(120);});
  const refs=await page.evaluate(()=>[...Office3DGame.world.records.values()].filter(r=>r.a.ref!=='player'&&r.a.homeFloor===3&&r.a.state==='working').map(r=>r.a.ref));assert.ok(refs.length>=2);
  // Click an actual label: both the profile and tracking state must change.
  await page.evaluate(ref=>{const a=Office3DGame.world.records.get(ref).a;Office3DGame.current.api.focus(a.position.x,a.position.z,3);},refs[0]);
  await page.locator('.person-label').filter({hasText:await page.evaluate(ref=>Office3DGame.world.records.get(ref).a.name,refs[0])}).first().click();
  assert.deepEqual(await page.evaluate(()=>Office3DGame.selection()),{ref:refs[0],following:true});
  await page.waitForFunction(()=>Office3DGame.current.api.selection().highlight);
  assert.equal(await page.locator('.person-label.is-selected').count(),1);
  await page.locator('[data-close-person]').click();
  await page.locator('[aria-label="查看楼内成员"]').selectOption('player');
  const old=await page.evaluate(()=>Office3DGame.current.api.selection().pan);
  await page.evaluate(()=>{Office3DGame.world.command('player','water');Office3DGame.current.api.advance(12);});
  await page.waitForFunction(old=>{const p=Office3DGame.current.api.selection().pan;return Math.hypot(p.x-old.x,p.z-old.z)>.5;},old);
  await page.screenshot({path:path.join(out,'following.png')});
  const box=await page.locator('#viewport canvas').boundingBox();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down({button:'right'});await page.mouse.move(box.x+box.width/2+60,box.y+box.height/2+30);await page.mouse.up({button:'right'});
  assert.equal(await page.evaluate(()=>Office3DGame.selection().following),false);
  assert.equal(await page.evaluate(()=>Office3DGame.current.api.selection().highlight),true);
  await page.evaluate(()=>{Office3DGame.world.command('player','return');Office3DGame.current.api.advance(60);});
  await page.locator('[data-travel="follow"]').click();
  // Cross-floor following must use the public-floor projection then return to 3D.
  await page.locator('[data-travel="eat"]').click();
  await page.evaluate(()=>{for(let i=0;i<3000&&Office3DGame.world.status('player').floor!==2;i++)Office3DGame.current.api.advance(.1);});
  await page.waitForFunction(()=>Office3DGame.current?.floor===2&&Office3DGame.current?.clock);
  await page.waitForFunction(()=>Office3DGame.current.api.selection().ref==='player'&&Office3DGame.current.api.selection().following);
  await page.evaluate(()=>Office3DGame.current.api.advance(25));
  await page.screenshot({path:path.join(out,'follow-dining.png')});
  await page.locator('[data-travel="return"]').click();
  await page.evaluate(()=>{for(let i=0;i<3000&&Office3DGame.world.status('player').floor!==3;i++)Office3DGame.current.api.advance(.1);});
  await page.waitForFunction(()=>Office3DGame.current?.floor===3&&Office3DGame.current?.clock);
  await page.evaluate(()=>Office3DGame.current.api.advance(50));
  await page.waitForFunction(()=>Office3DGame.current.api.selection().highlight);
  // Use the real NPC scheduler, then inspect arrival-only settlement and bubbles.
  const before=await page.evaluate(()=>({ap:state.career.ap,pressure:state.career.spine.pressure}));
  const social=await page.evaluate(()=>{
   const w=Office3DGame.world;w.auto=true;w.ambient.random=()=>.7;
   for(let i=0;i<2000&&!w.ambient.sessions.size;i++)Office3DGame.current.api.advance(.1);
   const s=[...w.ambient.sessions][0];if(!s)throw Error('No autonomous conversation');w.auto=false;
   const initial=OfficeAmbientRules.pair(state.career,s.a,s.b).count;
   for(let i=0;i<2000&&s.control.snapshot()?.state!=='talking';i++)Office3DGame.current.api.advance(.1);
   if(s.control.snapshot()?.state!=='talking')throw Error('NPC rendezvous failed');
   Office3DGame.track(s.a);return {a:s.a,b:s.b,initial,count:OfficeAmbientRules.pair(state.career,s.a,s.b).count};
  });
  assert.notEqual(social.a,'player');assert.notEqual(social.b,'player');assert.equal(social.count,social.initial+1);
  await page.screenshot({path:path.join(out,'npc-conversation.png')});
  assert.ok(await page.locator('.person-label.speaking').count()>0);
  await page.locator('#office-clock-pause').click();
  const paused=await page.evaluate(()=>JSON.stringify(Office3DGame.world.ambient.snapshot()));
  await page.evaluate(()=>Office3DGame.current.api.advance(10));assert.equal(await page.evaluate(()=>JSON.stringify(Office3DGame.world.ambient.snapshot())),paused);
  await page.locator('#office-clock-pause').click();
  await page.evaluate(()=>Office3DGame.current.api.advance(60));
  assert.deepEqual(await page.evaluate(()=>({ap:state.career.ap,pressure:state.career.spine.pressure})),before);
  assert.equal(await page.evaluate(({a,b})=>OfficeAmbientRules.pair(state.career,a,b).count,social),social.count);
  await page.evaluate(()=>persistCareer());
  assert.equal(await page.evaluate(({a,b})=>OfficeAmbientRules.pair(Career.load(localStorage,1).state.career,a,b).count,social),social.count);
  await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.locator('[data-travel="follow"]').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,'mobile.png'),fullPage:true});
  assert.deepEqual(errors,[]);console.log(JSON.stringify({ok:true,checks:['NPC autonomy and arrival settlement','no player costs','pause','saved relationships','selected highlight','camera follow','manual pan cancels follow','cross-floor following','mobile'],out}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
