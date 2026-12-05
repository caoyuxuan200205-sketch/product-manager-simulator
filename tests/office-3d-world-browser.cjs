const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../.shots/office-3d-world');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1100}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')console.log(m.text());});
  await page.goto('http://127.0.0.1:8765/dist/office-mvp.html?v=game-3');
  await page.evaluate(()=>{state.career.spine.messages=[];Office.assign(state.career,people,4,'B02','npc:boss');officePreview=false;setStoredActiveSlot(1);persistCareer();});
  await page.locator('[data-office="renderer"]').click();await page.waitForFunction(()=>Office3DGame.current?.clock);
  await page.evaluate(()=>window.testWorld=Office3DGame.world);
  const floor=async(n)=>{await page.locator(`[data-office="floor"][data-floor="${n}"]`).click();await page.waitForFunction(n=>Office3DGame.current?.floor===n&&Office3DGame.current?.clock,n);};
  const advance=async(s)=>page.evaluate(s=>Office3DGame.current.api.advance(s),s);
  const until=async(ref,state)=>page.evaluate(({ref,state})=>{
   for(let n=0;n<4000;n++){const s=Office3DGame.world.status(ref);if(s.state===state||state==='2F'&&s.floor===2)return;s&&Office3DGame.current.api.advance(.1);}
   throw Error(JSON.stringify(Office3DGame.world.status(ref)));
  },{ref,state});
  await floor(1);assert.equal(await page.evaluate(()=>Office3DGame.current.public),true);
  await page.screenshot({path:path.join(out,'lobby.png')});await until('player','working');
  await floor(3);assert.equal(await page.evaluate(()=>Office3DGame.world===testWorld),true);
  assert.equal(await page.evaluate(()=>state.career.office.attendance.arrived.player),true);
  await advance(180);assert.ok(await page.evaluate(()=>Office3DGame.world.records.get('npc:boss').visits)>0);
  assert.equal(await page.evaluate(()=>Office3DGame.world.status('player').state),'working');
  await page.evaluate(()=>Office3DGame.world.auto=false);
  await page.locator('[data-travel="eat"]').click();await until('player','2F');
  assert.equal(await page.evaluate(()=>Office3DGame.world.records.get('player').a.hidden),true);
  await floor(2);await until('player','eating');
  await page.locator('#office-clock-pause').click();
  await page.screenshot({path:path.join(out,'dining.png')});
  const meal=await page.evaluate(()=>{persistCareer();return Office3DGame.world.journeys.get('player').snapshot();});
  await advance(5);assert.deepEqual(await page.evaluate(()=>Office3DGame.world.journeys.get('player').snapshot()),meal);
  await floor(3);assert.equal(await page.evaluate(()=>Office3DGame.world===testWorld),true);assert.equal(await page.evaluate(()=>Office3DGame.world.status('player').floor),2);
  await page.locator('[data-office="renderer"]').click();assert.equal(await page.evaluate(()=>OfficeActor.snapshot().phase),'eating');
  await page.locator('[data-office="renderer"]').click();await page.waitForFunction(()=>Office3DGame.current?.clock);assert.equal(await page.evaluate(()=>Office3DGame.world.status('player').state),'eating');
  await page.evaluate(()=>persistCareer());
  await page.goto('http://127.0.0.1:8765/dist/index.html?v=game-3');await page.evaluate(()=>{restoreActiveCareerSession();render();});
  await page.locator('[data-office="floor"][data-floor="3"]').click();await page.locator('[data-office="renderer"]').click();await page.waitForFunction(()=>Office3DGame.current?.clock);
  assert.equal(await page.evaluate(()=>Office3DGame.world.status('player').state),'eating');
  await floor(2);await page.locator('[data-travel="return"]').click();await page.locator('#office-clock-pause').click();await until('player','working');
  await floor(3);assert.equal(await page.evaluate(()=>Office3DGame.current.api.actors.find(a=>a.ref==='player').hidden),false);
  await page.screenshot({path:path.join(out,'returned.png')});
  await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.screenshot({path:path.join(out,'mobile.png'),fullPage:true});
  assert.deepEqual(errors,[]);console.log(JSON.stringify({ok:true,checks:['shared floors','lobby arrival','offscreen autonomy','dining seats','pause','2D/3D handoff','save/reload during meal','early return','mobile'],out}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
