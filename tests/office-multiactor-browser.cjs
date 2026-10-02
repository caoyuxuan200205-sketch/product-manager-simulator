const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1050}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8765/dist/office-mvp.html');
  await page.waitForFunction(()=>OfficeActor.snapshots().length===20&&OfficeActor.snapshots().every(a=>a.ready));
  const start=await page.evaluate(()=>OfficeActor.snapshots());
  assert.deepEqual(start.filter(a=>a.ref!=='player').map(a=>a.name).sort(),['赵启航','钟子昂','卢子枫','魏星澜','沈悦','周砚','陆清和','孟修远','程川','贺川','叶青岚','林悦','秦锋','许知行','任静','杜景峰','梁叙','韩知微','韩牧川'].sort());
  assert.equal(new Set(start.map(a=>a.source)).size,20);
  await page.evaluate(()=>{
   for(const a of OfficeActor.snapshots()){
    for(let t=0;t<60000&&OfficeActor.snapshot(a.ref).phase!=='working';t+=100)OfficeActor.advance(100,a.ref);
    OfficeActor.action('pause',a.ref);
   }
  });
  assert.ok((await page.evaluate(()=>OfficeActor.snapshots())).every(a=>a.phase==='working'));
  assert.equal(await page.locator('.office-seat.actor-working').count(),20);
  await page.screenshot({path:'.shots/office-team-working.png'});
  const zhao=start.find(a=>a.name==='赵启航').ref,zhong=start.find(a=>a.name==='钟子昂').ref;
  await page.locator('#office-life-person').selectOption(zhao);
  await page.locator('#office-pause').click();
  await page.locator('#office-water').click();
  await page.evaluate(ref=>{
   for(let t=0;t<60000&&OfficeActor.snapshot(ref).phase!=='drinking';t+=100)OfficeActor.advance(100,ref);
   OfficeActor.action('pause',ref);
  },zhao);
  assert.equal(await page.evaluate(ref=>OfficeActor.snapshot(ref).phase,zhao),'drinking');
  assert.ok((await page.evaluate(()=>OfficeActor.snapshots())).filter(a=>a.ref!==zhao).every(a=>a.phase==='working'&&a.paused));
  await page.screenshot({path:'.shots/office-team-water.png'});
  await page.locator('#office-pause').click();await page.locator('#office-return').click();
  await page.evaluate(ref=>{for(let t=0;t<60000&&OfficeActor.snapshot(ref).phase!=='working';t+=100)OfficeActor.advance(100,ref);OfficeActor.action('pause',ref);},zhao);
  assert.equal(await page.evaluate(ref=>OfficeActor.snapshot(ref).phase,zhao),'working');
  await page.evaluate(ref=>{Office.assign(state.career,people,4,'B02',ref);render();},zhong);
  assert.equal(await page.evaluate(ref=>OfficeActor.snapshot(ref).floor,zhong),4);
  assert.ok(await page.locator('[data-office="actor-select"][data-ref="'+zhong+'"]').isHidden());
  await page.evaluate(ref=>{OfficeActor.action('pause',ref);for(let t=0;t<90000&&OfficeActor.snapshot(ref).phase!=='working';t+=100)OfficeActor.advance(100,ref);OfficeActor.action('pause',ref);},zhong);
  await page.locator('[data-office="floor"][data-floor="4"]').click();
  assert.ok(await page.locator('#office-player-hit').isHidden());
  await page.waitForFunction(ref=>!document.querySelector(`[data-office="actor-select"][data-ref="${ref}"]`)?.hidden,zhong,{timeout:20000});
  assert.ok(await page.locator('[data-office="actor-select"][data-ref="'+zhong+'"]').isVisible());
  await page.locator('[data-office="floor"][data-floor="3"]').click();
  await page.locator('[data-office="clear-floor"]').click();
  const cleared=await page.evaluate(()=>OfficeActor.snapshots());
  assert.ok(cleared.filter(a=>a.ref!==zhong).every(a=>!a.seatKey));
  assert.equal(cleared.find(a=>a.ref===zhong).seatKey,'4:B02');
  await page.evaluate(()=>{for(const a of OfficeActor.snapshots().filter(a=>a.floor===3)){OfficeActor.action('pause',a.ref);OfficeActor.advance(60000,a.ref);}});
  assert.equal(await page.locator('[data-office="actor-select"]:visible').count(),1);
  // Recreating the career object simulates deserialization: refs and art survive, old routines do not.
  await page.evaluate(()=>{state.career=JSON.parse(JSON.stringify(state.career));render();});
  const restored=await page.evaluate(()=>OfficeActor.snapshots());
  assert.equal(restored.find(a=>a.ref===zhong).seatKey,'4:B02');
  assert.equal(restored.length,2);
  assert.deepEqual(errors,[]);
  assert.equal(await page.evaluate(()=>activeSlot),null);
  console.log(JSON.stringify({actors:start.map(a=>({name:a.name,source:a.source})),checks:'independent work, water and return; pause isolation; floor changes; clear current floor; restore assignments',errors}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
