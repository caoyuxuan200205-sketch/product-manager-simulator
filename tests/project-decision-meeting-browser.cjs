const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000},serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.abort());await require('./local-game-route.cjs')(page);await page.goto('http://127.0.0.1:8765/dist/index.html');
  await page.locator('[data-action="start-game"]').click({timeout:90000});await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
  const initial=await page.evaluate(()=>{
   const c=state.career;Career.clockPause(c);OfficeMessages.close();OfficeMessages.tick=()=>{};LeadershipCallsUI.tick=()=>{};Spine.markRead(c);document.getElementById('modal').close();delete c.activeMeeting;
   const pr=c.project,t=pr.tasks[0];t.status='待验收';delete c.spine.warned.b3_mainReview;Spine.onMainFirstReview(c,pr);
   const m=c.spine.messages.find(m=>m.subject.startsWith('上线口径确认'));m.read=true;m.officeNotice={day:c.day,minute:600,shown:true};
   // Reproduce a saved legacy task reader with no active meeting record.
   c.office.messageSession={id:m.id,day:c.day,automatic:false,resume:false};state.page='office';render();persistCareer();
   return {id:m.id,projectId:pr.id,taskId:t.id,day:c.day,cash:c.cash,trust:c.spine.boss.trust,pressure:c.spine.pressure};
  });
  const meeting=page.locator('dialog.meeting-dialog[open]');await meeting.waitFor();assert.equal(await page.locator('.desk-message.expanded').count(),0);
  assert.match(await meeting.locator('.wm-scene>header').innerText(),/上线口径确认/);assert.equal(await meeting.locator('[data-meeting="choose"]').count(),3);assert.equal(await meeting.locator('.classic-cinematic-frame svg').count(),1);
  assert.equal(await page.evaluate(()=>MeetingUI.supports({from:'boss',kind:'alert',projectTarget:{projectId:'test'}})),false,'operational notices remain task readers');
  assert.equal(await page.evaluate(()=>MeetingUI.supports({from:'boss',kind:'decision',report:{},projectTarget:{},options:[{}]})),false,'reports do not become meetings');
  await meeting.locator('.wm-dialogue-bubble>p').click();fs.mkdirSync('.shots/meetings',{recursive:true});await page.screenshot({path:'.shots/meetings/project-launch-confirmation.png'});
  // Reloading a legacy reader also migrates into the meeting frame on resume.
  await page.evaluate(()=>{delete state.career.activeMeeting;persistCareer();});await page.reload();await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready'&&window.state?.career,{},{timeout:90000});
  if(await page.evaluate(()=>state.page==='title'))await page.locator('[data-action="resume-game"]').click({timeout:30000});
  await meeting.waitFor();await page.evaluate(()=>{OfficeMessages.tick=()=>{};LeadershipCallsUI.tick=()=>{};});
  await meeting.locator('[data-meeting="project"]').click();assert.equal(await page.evaluate(()=>state.page),'projects');assert.equal(await meeting.count(),0);assert.equal(await page.evaluate(()=>state.career.activeMeeting),undefined);
  assert.equal(await page.evaluate(id=>state.career.spine.messages.find(m=>m.id===id).resolved,initial.id),null,'opening the project never chooses a meeting response');assert.equal(await page.evaluate(()=>state.inspectProjectId),initial.projectId);
  await page.evaluate(id=>OfficeMessages.open(id),initial.id);await meeting.waitFor();await page.keyboard.press('Escape');await page.evaluate(()=>handleCareerAction('career-end',{},null));
  assert.equal(await page.evaluate(()=>state.career.day),initial.day,'unanswered decisions still block ending the day');
  await page.evaluate(id=>OfficeMessages.open(id),initial.id);await meeting.locator('.wm-dialogue-bubble>p').click();await meeting.locator('[data-meeting="choose"][data-option="0"]').click();
  assert.equal(await page.evaluate(id=>state.career.spine.messages.find(m=>m.id===id).resolved,initial.id),0);assert.equal(await page.evaluate(()=>state.career.spine.boss.trust),initial.trust+4);assert.equal(await page.evaluate(()=>state.career.spine.pressure),initial.pressure+3);
  const settled=await page.evaluate(()=>JSON.stringify({trust:state.career.spine.boss.trust,pressure:state.career.spine.pressure,cash:state.career.cash,day:state.career.day}));
  await page.keyboard.press('Escape');await page.evaluate(id=>OfficeMessages.open(id),initial.id);assert.equal(await meeting.locator('[data-meeting="choose"]').count(),0);assert.equal(await page.evaluate(()=>JSON.stringify({trust:state.career.spine.boss.trust,pressure:state.career.spine.pressure,cash:state.career.cash,day:state.career.day})),settled);
  await page.setViewportSize({width:390,height:844});const box=await meeting.boundingBox();assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=391&&box.y+box.height<=845);await page.screenshot({path:'.shots/meetings/project-launch-confirmation-mobile.png'});
  assert.deepEqual(errors,[]);console.log('Project decisions: real launch event, legacy-reader migration, project jump, urgent guard, single settlement and mobile verified.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
