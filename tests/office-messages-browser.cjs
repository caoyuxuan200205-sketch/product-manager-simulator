const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu']});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8765/dist/office-mvp.html');
  await page.waitForFunction(()=>OfficeActor.snapshots().some(a=>a.ready));
  await page.evaluate(()=>{
   Career.clockPause(state.career);Spine.ensure(state.career,people);
   state.career.spine.messages=[{id:99001,day:state.career.day,from:'boss',kind:'broadcast',subject:'需求评审时间确认',text:'今天下午的需求评审提前到三点，请确认参会。',read:false},{id:99002,day:state.career.day,from:'hr',kind:'decision',subject:'确认你的选择',text:'这是一条需要回复的工位来信。',read:false,resolved:null,options:[{label:'收到，我来处理',trust:1,pressure:0,wellbeing:0}]}];
   state.career.spine.msgSeq=99002;
   for(let i=0;i<1400&&OfficeActor.snapshot().phase!=='working';i++)OfficeActor.advance(100);
   OfficeUI.action('message-desk');
  });
  await page.evaluate(()=>{
   const c=state.career;OfficeMessages.schedule(c);
   c.spine.messages[0].officeNotice.minute=540;
   c.spine.messages[1].officeNotice.minute=900;
   OfficeMessages.tick(performance.now(),false);
  });
  assert.equal(await page.evaluate(()=>state.career.spine.messages[0].officeNotice.shown),false,'pause does not deliver');
  await page.evaluate(()=>OfficeMessages.tick(performance.now(),true));
  assert.equal(await page.evaluate(()=>state.career.spine.messages[0].read),true,'automatic popup records the delivered message');
  await page.screenshot({path:'.shots/office-desk-message.png'});
  assert.equal(await page.evaluate(()=>OfficeMessages.isOpen()),true);
  assert.equal(await page.evaluate(()=>state.career.spine.messages[0].read),true);
  await page.evaluate(()=>Career.clock(state.career).paused=false);
  const before=await page.evaluate(()=>Career.clock(state.career).minute);
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(()=>Career.clock(state.career).minute),before,'reader holds game time');
  await page.screenshot({path:'.shots/office-desk-reader.png'});
  await page.locator('.desk-message-head [data-notice="close"]').click();
  await page.waitForTimeout(300);
  assert.ok(await page.evaluate(()=>Career.clock(state.career).minute)>before,'close resumes previously running time');
  await page.evaluate(()=>{Career.clockPause(state.career);OfficeMessages.open(99002);});
  await page.locator('dialog.meeting-dialog [data-meeting="choose"]').click();
  assert.equal(await page.evaluate(()=>state.career.spine.messages.find(m=>m.id===99002).resolved),0);
  assert.equal(await page.locator('dialog.meeting-dialog .wm-response').count(),1);
  await page.locator('.wm-footer [data-meeting="leave"]').click();
  assert.equal(await page.evaluate(()=>Career.clock(state.career).paused),true,'close preserves manual pause');
  const notice=await page.evaluate(()=>state.career.spine.messages[0].officeNotice);
  await page.evaluate(()=>{state.career=JSON.parse(JSON.stringify(state.career));render();});
  assert.deepEqual(await page.evaluate(()=>state.career.spine.messages[0].officeNotice),notice,'load preserves schedule');
  await page.evaluate(()=>{
   const m=state.career.spine.messages[0];m.read=false;
   OfficeUI.action('floor',{floor:2});OfficeMessages.tick(performance.now(),false);
  });
  assert.equal(await page.locator('.desk-message-locator').isVisible(),true,'other floor has locator');
  await page.locator('.desk-message-locator').click();
  assert.equal(await page.locator('[data-floor="3"]').getAttribute('aria-pressed'),'true');
  await page.evaluate(()=>OfficeUI.action('zoom-in'));
  await page.waitForTimeout(100);
  assert.deepEqual(errors,[]);console.log('Office desk messages: pause, preview, reading, reply, save/load, floors and zoom passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
