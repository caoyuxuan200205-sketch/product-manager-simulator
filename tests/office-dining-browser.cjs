const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu']});
  try{
    const page=await browser.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:2}),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://127.0.0.1:8765/dist/office-mvp.html');
    await page.waitForFunction(()=>OfficeActor.snapshot('player')&&OfficeActor.snapshots().find(a=>a.ref==='player')?.ready);
    await page.evaluate(()=>{
      for(let i=0;i<900&&OfficeActor.snapshot('player').phase!=='working';i++)OfficeActor.advance(100,'player');
    });
    assert.equal(await page.locator('#office-eat').isEnabled(),true);
    await page.locator('#office-eat').click();
    const start=await page.evaluate(()=>OfficeActor.snapshot('player'));
    assert.equal(start.phase,'toDiningElevator');assert.equal(start.floor,3);
    await page.evaluate(()=>{for(let i=0;i<1200&&OfficeActor.snapshot('player').phase!=='orderingFood';i++)OfficeActor.advance(100,'player');});
    const pickup=await page.evaluate(()=>OfficeActor.snapshot('player'));
    assert.equal(pickup.phase,'orderingFood');assert.deepEqual(pickup.position,[610,455]);
    await page.screenshot({path:'.shots/office-dining-pickup.png',clip:{x:520,y:230,width:620,height:440},animations:'disabled'});
    await page.evaluate(()=>{for(let i=0;i<1200&&OfficeActor.snapshot('player').phase!=='eating';i++)OfficeActor.advance(100,'player');});
    await page.waitForFunction(()=>document.querySelector('[data-office="floor"][data-floor="2"]')?.getAttribute('aria-pressed')==='true');
    const eating=await page.evaluate(()=>OfficeActor.snapshot('player'));
    assert.equal(eating.floor,2);assert.equal(eating.phase,'eating');assert.ok(eating.diningSeatId);
    await page.evaluate(()=>OfficeActor.action('pause','player'));
    const second=await page.evaluate(()=>{
      const npc=OfficeActor.snapshots().find(a=>a.ref!=='player'&&a.ready&&a.seatKey);
      for(let i=0;i<900&&OfficeActor.snapshot(npc.ref).phase!=='working';i++)OfficeActor.advance(100,npc.ref);
      OfficeActor.action('eat',npc.ref);
      for(let i=0;i<1200&&OfficeActor.snapshot(npc.ref).phase!=='eating';i++)OfficeActor.advance(100,npc.ref);
      OfficeActor.action('pause',npc.ref);const result=OfficeActor.snapshot(npc.ref);OfficeActor.select('player');return result;
    });
    assert.notEqual(second.diningSeatId,eating.diningSeatId);
    assert.equal(second.direction,3);assert.equal(eating.direction,2);
    const third=await page.evaluate(()=>{
      const npc=OfficeActor.snapshots().find(a=>a.ref!=='player'&&a.ready&&a.seatKey&&!a.diningSeatId);
      OfficeActor.previewTest.prepare([npc.ref]);OfficeActor.action('eat',npc.ref);
      for(let i=0;i<1200&&OfficeActor.snapshot(npc.ref).phase!=='eating';i++)OfficeActor.advance(100,npc.ref);
      OfficeActor.action('pause',npc.ref);OfficeActor.select('player');return OfficeActor.snapshot(npc.ref);
    });
    assert.equal(third.direction,1);assert.equal(third.phase,'eating');
    assert.equal(await page.locator('[data-office="actor-select"][data-ref="player"]').isVisible(),true);
    assert.match(await page.locator('#office-life-status').textContent(),/已暂停活动/);
    await page.screenshot({path:'.shots/office-dining-eating.png',animations:'disabled'});
    await page.screenshot({path:'.shots/office-dining-eating-detail.png',clip:{x:650,y:340,width:520,height:390},animations:'disabled'});
    const motion=await page.evaluate(()=>{
      const canvas=document.querySelector('#office-actor-layer'),scale=canvas.width/1536;
      const sample=()=>Array.from(canvas.getContext('2d').getImageData(690*scale,399*scale,60*scale,35*scale).data).join(',');
      const before=sample(),elapsed=OfficeActor.snapshot('player').elapsed;
      OfficeActor.advance(800,'player');
      const paused=sample()===before&&OfficeActor.snapshot('player').elapsed===elapsed;
      OfficeActor.action('pause','player');OfficeActor.advance(1200,'player');OfficeActor.action('pause','player');
      return {paused,animated:sample()!==before};
    });
    assert.deepEqual(motion,{paused:true,animated:true});
    await page.screenshot({path:'.shots/office-dining-bite-detail.png',clip:{x:650,y:340,width:520,height:390},animations:'disabled'});
    await page.evaluate(()=>OfficeActor.action('pause','player'));
    await page.evaluate(()=>{for(let i=0;i<1200&&!(OfficeActor.snapshot('player').phase==='working'&&OfficeActor.snapshot('player').floor===3);i++)OfficeActor.advance(100,'player');});
    await page.waitForFunction(()=>document.querySelector('[data-office="floor"][data-floor="3"]')?.getAttribute('aria-pressed')==='true');
    const returned=await page.evaluate(()=>OfficeActor.snapshot('player'));
    assert.equal(returned.phase,'working');assert.equal(returned.seatKey,'3:A01');assert.equal(returned.diningSeatId,null);
    const lunchRef=await page.evaluate(()=>{
      const npc=OfficeActor.snapshots().find(a=>a.ref!=='player'&&a.ready&&a.seatKey);
      OfficeActor.previewTest.prepare([npc.ref]);Career.clock(state.career).minute=790;return npc.ref;
    });
    await page.waitForFunction(ref=>!!OfficeActor.snapshot(ref)?.diningSeatId,lunchRef,{timeout:5000});
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({eating:{floor:eating.floor,seat:eating.diningSeatId,position:eating.position},returned:{floor:returned.floor,phase:returned.phase},automaticLunch:lunchRef,errors}));
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
