const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu']});
  try{
    const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:8765/dist/office-mvp.html');
    await page.waitForFunction(()=>OfficeActor.snapshots().filter(a=>a.ready).length>=3);
    await page.evaluate(()=>{Career.clockPause(state.career);OfficeActor.select('player');});
    await page.waitForFunction(()=>document.querySelector('[data-floor="1"]').getAttribute('aria-pressed')==='true');
    const initial=await page.evaluate(()=>OfficeActor.snapshot());
    assert.equal(initial.floor,1);assert.equal(initial.phase,'toWorkElevator');
    await page.waitForTimeout(250);
    assert.deepEqual(await page.evaluate(()=>OfficeActor.snapshot()),initial,'global pause freezes lobby movement');
    const colleagues=await page.evaluate(()=>{
      const refs=OfficeActor.snapshots().filter(a=>a.ref!=='player'&&a.ready).slice(0,2).map(a=>a.ref);
      Office.assign(state.career,people,4,'A01',refs[0]);Office.assign(state.career,people,5,'A01',refs[1]);OfficeActor.ensure(state.career);
      OfficeActor.advance(5200,'player');return refs;
    });
    await page.screenshot({path:'.shots/office-commute-lobby.png',animations:'disabled'});
    await page.evaluate(()=>{for(let i=0;i<900&&OfficeActor.snapshot().phase!=='boardingWorkElevator';i++)OfficeActor.advance(100);});
    assert.equal(await page.evaluate(()=>OfficeActor.snapshot().floor),1);
    assert.equal(await page.locator('[data-office="actor-select"][data-ref="player"]').isVisible(),false);
    await page.evaluate(()=>{for(let i=0;i<900&&OfficeActor.snapshot().phase!=='working';i++)OfficeActor.advance(100);});
    await page.waitForFunction(()=>document.querySelector('[data-floor="3"]').getAttribute('aria-pressed')==='true');
    const destinations=await page.evaluate(refs=>{
      for(const ref of refs)for(let i=0;i<1200&&OfficeActor.snapshot(ref).phase!=='working';i++)OfficeActor.advance(100,ref);
      return ['player',...refs].map(ref=>({ref,floor:OfficeActor.snapshot(ref).floor,arrived:state.career.office.attendance.arrived[ref]}));
    },colleagues);
    assert.deepEqual(destinations.map(a=>a.floor),[3,4,5]);assert.ok(destinations.every(a=>a.arrived));
    await page.evaluate(()=>{state.career=JSON.parse(JSON.stringify(state.career));render();});
    assert.equal(await page.evaluate(()=>OfficeActor.snapshot().phase),'working','same-day loaded save must not replay arrival');
    await page.evaluate(()=>{state.career.day++;Career.clock(state.career).minute=540;render();});
    await page.waitForFunction(()=>document.querySelector('[data-floor="1"]').getAttribute('aria-pressed')==='true');
    const next=await page.evaluate(()=>({actors:OfficeActor.snapshots(),attendance:state.career.office.attendance}));
    assert.ok(next.actors.every(a=>a.floor===1&&a.phase==='toWorkElevator'));
    assert.equal(Object.keys(next.attendance.arrived).length,0);assert.ok(new Set(next.actors.map(a=>a.entryWait)).size>1);
    // Migrating a midday save must not rewind its workday to a morning commute.
    await page.evaluate(()=>{const c=JSON.parse(JSON.stringify(state.career));delete c.office.attendance;Career.clock(c).minute=780;state.career=c;render();});
    assert.equal(await page.evaluate(()=>OfficeActor.snapshot().phase),'working');
    await page.evaluate(()=>OfficeActor.previewTest.command('player','commute'));
    assert.equal(await page.evaluate(()=>OfficeActor.snapshot().floor),1);
    assert.equal(await page.evaluate(()=>OfficeActor.snapshot().phase),'toWorkElevator');
    assert.deepEqual(errors,[]);console.log(JSON.stringify({destinations,nextDay:next.attendance.day,errors}));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
