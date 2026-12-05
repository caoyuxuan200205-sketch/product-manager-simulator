const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../.shots/office-3d-game');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']});
 try {
  const page=await browser.newPage({viewport:{width:1600,height:1100}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')console.log('console:',m.text());});
  await page.goto('http://127.0.0.1:8765/dist/office-mvp.html?v=game-2');
  // Seed only this isolated browser's test slot, then enter through the real game.
  await page.evaluate(()=>{officePreview=false;setStoredActiveSlot(1);persistCareer();});
  await page.goto('http://127.0.0.1:8765/dist/index.html?v=game-2');
  await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:60000});
  await page.locator('#game-loading').waitFor({state:'detached'});
  await page.evaluate(()=>{restoreActiveCareerSession();render();});
  // The entry must be discoverable on the initial lobby, including narrow windows.
  assert.equal(await page.locator('[data-office="renderer"]').isVisible(),true);
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.locator('[data-office="renderer"]').isVisible(),true);
  const entry=await page.locator('[data-office="renderer"]').boundingBox();assert.ok(entry.x>=0&&entry.x+entry.width<=390);
  await page.setViewportSize({width:1600,height:1100});
  await page.locator('[data-office="renderer"]').click();
  await page.waitForFunction(()=>Office3DGame.current?.api,{timeout:45000});
  assert.equal(await page.evaluate(()=>Office3DGame.current.floor),1);
  await page.locator('[data-office="floor"][data-floor="3"]').click();await page.waitForFunction(()=>Office3DGame.current?.floor===3&&Office3DGame.current?.api);
  assert.equal(await page.evaluate(()=>Office3DGame.current.floor),3);
  const until=async(state,ref='player')=>page.evaluate(({state,ref})=>{
    const e=Office3DGame.current;
    // The real career clock is paused; advance the shared simulation explicitly in this fixture.
    Office3DGame.world.auto=false;
    for(let i=0;i<2400;i++){Office3DGame.world.step(.1,e.control);e.api.advance(0);if(state==='all'?e.api.actors.every(a=>['working','idle'].includes(a.state)):state==='talking'?e.control.snapshot()?.state==='talking':!e.control.snapshot()&&e.api.actors.find(a=>a.ref===ref)?.state===state)return true;}
    throw Error(JSON.stringify({actors:e.api.simulation.snapshot(),session:e.control.snapshot()}));
  },{state,ref});
  await page.locator('#office-clock-pause').click();
  await until('all');
  const data=await page.evaluate(()=>{const e=Office3DGame.current;return {count:e.api.actors.length,expected:Office.roster(state.career,people).filter(m=>Office.locate(state.career,m.ref)?.startsWith('3:')).length,ref:e.api.actors.find(a=>a.ref!=='player').ref,ap:state.career.ap};});
  assert.equal(data.count,data.expected);
  const person=await page.evaluate(ref=>{const e=Office3DGame.current,a=e.api.actors.find(a=>a.ref===ref);e.api.focus(a.position.x,a.position.z,3);return e.api.project(a.position.x,1,a.position.z);},data.ref);
  await page.locator('[data-office-3d-host]').scrollIntoViewIfNeeded();
  // Click the rendered sprite rather than calling the selection handler.
  const screen=await page.evaluate(ref=>{const e=Office3DGame.current,a=e.api.actors.find(a=>a.ref===ref);return e.api.project(a.position.x,1,a.position.z);},data.ref);
  await page.mouse.click(screen.x,screen.y);
  await page.locator('[data-chat-menu]').click();
  await page.locator('[data-chat-kind="chat"][data-topic="recent"]').click();
  assert.equal(await page.evaluate(()=>state.career.ap),data.ap);
  await until('talking');
  assert.equal(await page.evaluate(()=>state.career.ap),data.ap-1);
  await page.screenshot({path:path.join(out,'chat.png')});
  await page.evaluate(()=>{Office3DGame.world.step(10,Office3DGame.current.control);Office3DGame.current.api.advance(0);});
  const result=await page.evaluate(ref=>({ap:state.career.ap,r:OfficeSocial.relationship(state.career,ref),actors:Office3DGame.current.api.actors.length}),data.ref);
  assert.equal(result.ap,data.ap-1);assert.equal(result.r.history.length,1);assert.equal(result.r.affection,23);assert.equal(result.actors,data.count);
  const saved=await page.evaluate(ref=>{const c=Career.load(localStorage,1).state.career;return {ap:c.ap,affection:OfficeSocial.relationship(c,ref).affection};},data.ref);
  assert.deepEqual(saved,{ap:data.ap-1,affection:23});
  assert.equal(await page.locator('[data-chat-menu]').isDisabled(),true);
  // Re-render retains the same scene and does not charge again.
  assert.equal(await page.evaluate(()=>{const old=Office3DGame.current.api;render();return Office3DGame.current.api===old;}),true);
  await page.locator('[data-close-person]').click();
  await until('working');await until('working',data.ref);
  await page.locator('[data-office="renderer"]').click();
  assert.equal(await page.evaluate(()=>Office3DGame.current),null);
  await page.locator('[data-office="renderer"]').click();await page.waitForFunction(()=>Office3DGame.current?.api);await until('all');
  assert.equal(await page.evaluate(()=>state.career.ap),data.ap-1);
  await page.screenshot({path:path.join(out,'roster.png')});
  // Click a desk and move its actual occupant through the existing assignment UI.
  await page.locator('[data-office="social-seat-target"]').count();
  const relocation=await page.evaluate(ref=>{const old=Office.locate(state.career,ref),desk=Office.DESKS.find(d=>!state.career.office.assignments['3:'+d.id]).id;OfficeUI.action('social-seat-target',{ref});return {old,desk};},data.ref);
  await page.locator('.office-people-panel').waitFor();
  await page.evaluate(desk=>OfficeUI.action('seat',{desk}),relocation.desk);
  await page.waitForFunction(({ref,desk})=>Office3DGame.current?.api?.actors.some(a=>a.ref===ref&&a.desk===desk),{ref:data.ref,desk:relocation.desk});
  assert.equal(await page.evaluate(ref=>Office.locate(Career.load(localStorage,1).state.career,ref),data.ref),'3:'+relocation.desk);
  await page.locator('[data-office="close-panel"]').click();
  await until('all');
  await page.locator('#start-edit').click();await page.locator('#apply').click();
  assert.equal(await page.evaluate(()=>Career.load(localStorage,1).state.career.office.layouts3d[3].length),28);
  // Reload the real save and verify the same outcome and assignment survive.
  await page.reload();await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:60000});await page.locator('#game-loading').waitFor({state:'detached'});await page.evaluate(()=>{restoreActiveCareerSession();render();});
  await page.locator('[data-office="floor"][data-floor="3"]').click();await page.locator('[data-office="renderer"]').click();
  await page.waitForFunction(()=>Office3DGame.current?.api);
  assert.equal(await page.evaluate(()=>state.career.ap),data.ap-1);
  assert.equal(await page.evaluate(ref=>Office3DGame.current.api.actors.find(a=>a.ref===ref).desk,data.ref),relocation.desk);
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.screenshot({path:path.join(out,'mobile.png'),fullPage:true});
  assert.deepEqual(errors,[]);console.log(JSON.stringify({ok:true,...result,screenshots:out}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
