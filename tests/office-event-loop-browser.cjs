const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../.shots/office-event-loop');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.OFFICE_TEST_URL||'http://127.0.0.1:8765/dist/index.html');
  await page.locator('[data-action="start-game"]').click();await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();
  await page.locator('[data-onboarding="skip"]').click();
  const before=await page.evaluate(()=>{
   const c=state.career;Spine.markRead(c);c.office.messageDelivery=null;c.officeClock.minute=540;c.officeClock.paused=true;
   const base={day:c.day,from:'hr',kind:'note',text:'这是工作时间送达的通知。',read:false};
   c.spine.messages.push(
    {...base,id:90001,subject:'入职资料已准备好',officeNotice:{day:c.day,minute:540,shown:false}},
    {...base,id:90002,from:'boss',kind:'decision',resolved:null,subject:'紧急上线安排',text:'请确认这一轮上线范围。',options:[{label:'先灰度验证',trust:2,pressure:-1,wellbeing:1,reply:'好，先验证再扩大范围。'}],officeNotice:{day:c.day,minute:600,shown:false}},
    {...base,id:90003,subject:'下午的办公通知',officeNotice:{day:c.day,minute:600,shown:false}},
    {...base,id:90004,subject:'稍后才会到达的消息',officeNotice:{day:c.day,minute:900,shown:false}}
   );c.spine.msgSeq=90004;render();persistCareer();return {ap:c.ap,cash:c.cash,day:c.day};
  });
  // Time pause prevents delivery; simply opening the archive never exposes future content.
  await page.evaluate(()=>OfficeMessages.tick(performance.now(),false));
  assert.equal(await page.locator('.desk-message.expanded').count(),0);
  await page.locator('.sidebar [data-page="messages"]').click();
  assert.equal(await page.locator('[data-action="msg-open"][data-id="90001"]').count(),0);
  assert.equal(await page.locator('dialog[open]').count(),0);
  await page.locator('.sidebar [data-page="office"]').click();
  assert.equal(await page.locator('[data-action="career-next-message"]').count(),0);
  assert.equal(await page.locator('.sidebarfoot, .org-sidebar-link').count(),0);
  await page.locator('#office-clock-pause').click();
  await page.locator('.desk-message.expanded').waitFor();
  assert.equal(await page.evaluate(()=>state.page),'office');
  assert.equal(await page.evaluate(()=>state.career.office.messageSession.id),90001);
  const readMinute=await page.evaluate(()=>Career.clock(state.career).minute);
  await page.waitForTimeout(400);assert.equal(await page.evaluate(()=>Career.clock(state.career).minute),readMinute);
  await page.screenshot({path:path.join(out,'automatic-message.png')});
  // A normal message restores its reading hold after save/reload even though it is now marked read.
  await page.reload();await page.locator('.desk-message.expanded').waitFor();
  assert.equal(await page.evaluate(()=>state.career.office.messageSession.id),90001);
  assert.equal(await page.evaluate(()=>Career.clock(state.career).minute),readMinute);
  await page.locator('.desk-message-head [data-notice="close"]').click();
  await page.waitForTimeout(300);assert.ok(await page.evaluate(()=>Career.clock(state.career).minute)>readMinute);
  await page.locator('.sidebar [data-page="messages"]').click();
  await page.locator('[data-action="msg-open"][data-id="90001"]').click();
  assert.equal(await page.locator('dialog[open]').count(),0);
  assert.equal(await page.locator('[data-action="msg-open"][data-id="90002"]').count(),0);
  assert.equal(await page.locator('[data-action="msg-open"][data-id="90004"]').count(),0);
  await page.screenshot({path:path.join(out,'history.png')});
  await page.locator('.sidebar [data-page="office"]').click();
  // Due decisions auto-open the common meeting, preserving clock-resume intent across reload.
  await page.evaluate(()=>{Career.clock(state.career).minute=610;});
  await page.locator('#office-clock-pause').click();await page.locator('dialog.meeting-dialog[open]').waitFor();
  assert.equal(await page.evaluate(()=>state.career.activeMeeting.id),90002);
  assert.equal(await page.evaluate(()=>state.career.office.messageSession.automatic),true);
  await page.reload();await page.locator('dialog.meeting-dialog[open]').waitFor();
  const meetingMinute=await page.evaluate(()=>Career.clock(state.career).minute);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>Spine.pendingDecisions(state.career).some(m=>m.id===90002)),true);
  assert.equal(await page.evaluate(()=>Career.clock(state.career).paused),false);
  await page.waitForTimeout(250);assert.ok(await page.evaluate(()=>Career.clock(state.career).minute)>meetingMinute);
  assert.equal(await page.locator('.desk-message.expanded').count(),0,'cooldown prevents a burst of queued arrivals');
  // Historical selection stays a record; explicit continuation takes the player back to the office.
  await page.locator('.sidebar [data-page="messages"]').click();
  await page.locator('[data-action="msg-open"][data-id="90002"]').click();
  assert.equal(await page.locator('dialog[open]').count(),0);
  await page.locator('.ibx-read [data-meeting="open"]').click();
  assert.equal(await page.evaluate(()=>state.page),'office');
  await page.locator('[data-meeting="choose"]').click();
  assert.equal(await page.evaluate(()=>Spine.pendingDecisions(state.career).length),0);
  const reply=await page.evaluate(()=>state.career.spine.messages.at(-1));
  assert.equal(reply.read,true);assert.equal(reply.officeNotice.shown,true);
  await page.keyboard.press('Escape');
  await page.evaluate(()=>{Career.clock(state.career).minute=650;Career.clock(state.career).paused=false;OfficeMessages.tick(performance.now(),true);});
  await page.locator('.desk-message.expanded').waitFor();
  assert.equal(await page.evaluate(()=>state.career.office.messageSession.id),90003);
  await page.setViewportSize({width:360,height:640});
  await page.screenshot({path:path.join(out,'mobile-message.png')});
  const bounds=await page.locator('.desk-message.expanded').boundingBox();
  assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=360&&bounds.y+bounds.height<=640);
  const sidebar=await page.evaluate(()=>{const el=document.querySelector('.sidebar');el.scrollTop=50;return {height:el.scrollHeight,client:el.clientHeight,top:el.scrollTop,width:getComputedStyle(el).scrollbarWidth,webkit:getComputedStyle(el,'::-webkit-scrollbar').display};});
  assert.equal(sidebar.width,'none');assert.equal(sidebar.webkit,'none');
  if(sidebar.height>sidebar.client)assert.ok(sidebar.top>0,'sidebar still scrolls with its scrollbar hidden');
  await page.locator('.desk-message-head [data-notice="close"]').click();
  assert.deepEqual(await page.evaluate(()=>({ap:state.career.ap,cash:state.career.cash,day:state.career.day})),before);
  // Daily settlement from a management page returns to the office instead of the inbox or old page.
  await page.evaluate(()=>{Career.clockPause(state.career);state.page='projects';render();});
  await page.locator('[data-action="career-end"]').click();await page.locator('[data-action="career-next"]').click();
  await page.locator('[data-action="career-advance-skip"]').click();await page.locator('[data-action="career-advance-continue"]').click();
  assert.equal(await page.evaluate(()=>state.page),'office');
  assert.equal(await page.evaluate(()=>state.career.day),before.day+1);
  assert.deepEqual(errors,[]);console.log(JSON.stringify({ok:true,screenshots:out}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
