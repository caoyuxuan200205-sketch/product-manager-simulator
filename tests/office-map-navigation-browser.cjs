const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1672,height:940},serviceWorkers:'block'}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>route.abort());await require('./local-game-route.cjs')(page);
    await page.goto('http://127.0.0.1:8765/dist/office-mvp.html',{waitUntil:'domcontentloaded'});
    await page.evaluate(()=>{state.career=Career.init(people);state.page='office';Office.ensure(state.career,people);Office.assign(state.career,people,3,'A01','player');Career.clock(state.career).paused=true;OfficeMessages.tick=()=>{};render();OfficeUI.action('floor',{floor:4});OfficeActor.cancelFollow();window.navigationCanvas=document.querySelector('.office-canvas');const vp=document.querySelector('#office-viewport');vp.scrollLeft=200;vp.scrollTop=200;});errors.length=0;
    const viewport=page.locator('#office-viewport'),bounds=await viewport.boundingBox();
    const point={x:bounds.x+bounds.width*.48,y:bounds.y+bounds.height*.38};
    async function sample(){return page.evaluate(point=>{const vp=document.querySelector('#office-viewport'),c=document.querySelector('.office-canvas'),r=c.getBoundingClientRect();return {width:r.width,x:(point.x-r.x)/r.width,y:(point.y-r.y)/r.height,left:vp.scrollLeft,top:vp.scrollTop,zoom:parseInt(document.querySelector('.office-map-tools output').textContent),same:c===window.navigationCanvas};},point);}
    const before=await sample();await page.mouse.move(point.x,point.y);await page.mouse.wheel(0,-100);
    await page.waitForFunction(w=>document.querySelector('.office-canvas').getBoundingClientRect().width>w,before.width);
    const larger=await sample();assert.ok(larger.zoom>before.zoom);assert.ok(larger.same,'wheel does not rebuild the map or characters');
    assert.ok(Math.abs(larger.x-before.x)*larger.width<2&&Math.abs(larger.y-before.y)*larger.width/1.5<2,'cursor stays on the same map point');
    await page.mouse.wheel(0,100);await page.waitForFunction(w=>document.querySelector('.office-canvas').getBoundingClientRect().width<w,larger.width);
    assert.ok(Math.abs((await sample()).width-before.width)<2,'opposite wheel motion reverses zoom');
    const panStart=await sample();await page.mouse.down();await page.mouse.move(point.x-80,point.y-60,{steps:8});await page.mouse.up();
    const panEnd=await sample();assert.ok(Math.abs(panEnd.left-panStart.left-80)<2&&Math.abs(panEnd.top-panStart.top-60)<2,'drag pans both axes');assert.equal(panEnd.width,panStart.width);
    assert.equal(await page.locator('.office-people-panel').count(),0,'drag does not select a desk');
    const playerFloor=await page.evaluate(()=>OfficeActor.snapshot('player').floor);
    await page.mouse.click(point.x,point.y,{clickCount:2,delay:80});
    await page.waitForFunction(f=>OfficeActor.selection().ref==='player'&&OfficeActor.selection().following&&document.querySelector(`.office-floor-tabs [data-floor="${f}"]`)?.classList.contains('active'),playerFloor);
    await page.waitForFunction(()=>{
      const vp=document.querySelector('#office-viewport'),canvas=document.querySelector('.office-canvas'),pos=OfficeActor.snapshot('player').position;
      const vr=vp.getBoundingClientRect(),r=canvas.getBoundingClientRect();
      const x=r.left+pos[0]/1536*r.width,y=r.top+pos[1]/1024*r.height;
      return x>=vr.left&&x<=vr.right&&y>=vr.top&&y<=vr.bottom;
    });
    assert.equal(await page.locator('.office-people-panel').count(),0,'double click recenters without opening a seat panel');
    await page.evaluate(()=>{OfficeActor.cancelFollow();OfficeUI.action('floor',{floor:4});window.navigationCanvas=document.querySelector('.office-canvas');});
    // Line/page wheel units and hard limits must not fall back to vertical scrolling.
    await viewport.evaluate(el=>{for(let i=0;i<12;i++)el.dispatchEvent(new WheelEvent('wheel',{deltaY:-3,deltaMode:2,clientX:600,clientY:400,bubbles:true,cancelable:true}));});
    assert.equal((await sample()).zoom,250);const max=await sample();await page.mouse.move(point.x,point.y);await page.mouse.wheel(0,-100);await page.waitForTimeout(100);assert.equal((await sample()).top,max.top);
    await viewport.evaluate(el=>{for(let i=0;i<30;i++)el.dispatchEvent(new WheelEvent('wheel',{deltaY:3,deltaMode:1,clientX:600,clientY:400,bubbles:true,cancelable:true}));});
    assert.equal((await sample()).zoom,100);const min=await sample();await page.mouse.wheel(0,100);await page.waitForTimeout(100);assert.equal((await sample()).top,min.top);
    await page.locator('[data-office="zoom-in"]').click();assert.equal((await sample()).zoom,125);
    await viewport.focus();await page.keyboard.press('Home');assert.equal((await sample()).zoom,100);
    await page.evaluate(()=>OfficeUI.action('player-character'));const roster=page.locator('.office-roster');await roster.hover();await page.mouse.wheel(0,250);
    await page.waitForFunction(()=>document.querySelector('.office-roster').scrollTop>0);assert.equal((await sample()).zoom,100,'panel wheel scrolls content without zooming the map');
    await page.evaluate(()=>{OfficeUI.action('close-panel');OfficeActor.entries().find(a=>a.member.ref==='player').routine.restoreAtWork();OfficeUI.action('floor',{floor:3});});
    async function screenAt(target){return page.evaluate(([x,y])=>{const vp=document.querySelector('#office-viewport'),canvas=document.querySelector('.office-canvas');vp.scrollLeft=x/1536*canvas.clientWidth-vp.clientWidth/2;vp.scrollTop=y/1024*canvas.clientHeight-vp.clientHeight/2;const rect=canvas.getBoundingClientRect();return {x:rect.left+x/1536*rect.width,y:rect.top+y/1024*rect.height};},target);}
    const near=(a,b,eps=2)=>Array.isArray(a)&&a.length===2&&Math.abs(a[0]-b[0])<=eps&&Math.abs(a[1]-b[1])<=eps;
    async function advanceUntil(phase){await page.evaluate(phase=>{const r=OfficeActor.entries().find(a=>a.member.ref==='player').routine;for(let i=0;i<1000&&r.phase!==phase;i++)r.tick(100);if(r.phase!==phase)throw Error('未进入状态 '+phase);OfficeActor.advance(0);},phase);}
    let target=await screenAt([400,650]);await page.mouse.click(target.x,target.y);
    await page.waitForFunction(()=>OfficeActor.snapshot('player').phase==='toPoint');
    assert.ok(near(await page.evaluate(()=>OfficeActor.entries().find(a=>a.member.ref==='player').routine.route.at(-1)),[400,650]),'single click sets the exact floor destination');
    target=await screenAt([700,700]);await page.mouse.click(target.x,target.y,{clickCount:2,delay:80});await page.waitForTimeout(350);
    assert.ok(near(await page.evaluate(()=>OfficeActor.entries().find(a=>a.member.ref==='player').routine.route.at(-1)),[400,650]),'double click recenters without changing the destination');
    await advanceUntil('atPoint');
    assert.ok(near((await page.evaluate(()=>OfficeActor.snapshot('player'))).position,[400,650]));
    target=await screenAt([850,800]);await page.mouse.move(target.x,target.y);await page.mouse.down();await page.mouse.move(target.x-55,target.y-40,{steps:5});await page.mouse.up();await page.waitForTimeout(350);
    assert.equal((await page.evaluate(()=>OfficeActor.snapshot('player'))).phase,'atPoint','dragging the same floor does not issue a move');
    target=await screenAt([850,800]);await page.mouse.click(target.x,target.y);await page.waitForFunction(()=>OfficeActor.snapshot('player').phase==='toPoint');
    await advanceUntil('atPoint');assert.ok(near((await page.evaluate(()=>OfficeActor.snapshot('player'))).position,[850,800]));
    await page.evaluate(()=>OfficeActor.advance(4999));assert.equal((await page.evaluate(()=>OfficeActor.snapshot('player'))).phase,'atPoint');
    await page.evaluate(()=>OfficeActor.advance(1));assert.equal((await page.evaluate(()=>OfficeActor.snapshot('player'))).phase,'returning');
    await advanceUntil('working');assert.ok(near((await page.evaluate(()=>OfficeActor.snapshot('player'))).position,await page.evaluate(()=>OfficeActor.map.seat('A01').foot)));
    assert.deepEqual(errors,[]);console.log('PASS: zoom, pan, double-click recenter, single-click pathfinding, 5-second idle return to desk, drag suppression, controls, panel scrolling');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
