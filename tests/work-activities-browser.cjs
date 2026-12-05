const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{const p=await b.newPage({viewport:{width:1600,height:1000},serviceWorkers:'block'});await p.route('**/*',r=>r.abort());await require('./local-game-route.cjs')(p);await p.goto('http://127.0.0.1:8765/dist/index.html');await p.locator('[data-action="start-game"]').click({timeout:90000});await p.locator('[data-action="setup-next"]').click();await p.locator('[data-action="setup-confirm"]').click();await p.locator('[data-onboarding="skip"]').click();const assert=require('node:assert/strict'),errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.evaluate(()=>{OfficeMessages.close();OfficeMessages.tick=()=>{};const c=state.career;Spine.markRead(c);c.cash=999999;Project.createProduct(c,people,{name:'工作日试玩',category:'work',audience:'sales',job:'followup',scope:'focus'});const t=c.project.tasks[0];Project.assignSeat(c,people,t.id,1,'player');state.page='office';Career.clockPause(c);render();});
await p.waitForTimeout(1000);
await p.evaluate(()=>{OfficeActor.entries().find(a=>a.member.ref==='player').routine.restoreAtWork();OfficeActor.advance(0);WorkActivities.start(state.career,'research',{title:'用户访谈'});WorkActivities.start(state.career,'self',{title:'亲自写方案',taskId:state.career.project.tasks[0].id,projectId:state.career.project.id});});
await p.waitForTimeout(1000);
assert.equal(await p.locator('.work-progress-card').count(),3);
// Reading surfaces and individual controls preserve manual pause intent.
await p.evaluate(()=>{Career.clock(state.career).paused=false;});
await p.locator('.sidebar [data-page="projects"]').click();
assert.equal(await p.evaluate(()=>state.page),'projects');
assert.equal(await p.evaluate(()=>Career.clock(state.career).paused),true,'reading a workspace pauses automatically');
await p.locator('.workspace-window .message-window-close').click();
assert.equal(await p.evaluate(()=>state.page),'office');
assert.equal(await p.evaluate(()=>Career.clock(state.career).paused),false,'closing a workspace resumes the previous running clock');
for(const fold of ['life','clock']){
  const toggle=p.locator(`[data-fold="${fold}"]`);
  const initial=await toggle.getAttribute('aria-expanded');
  await toggle.click();assert.equal(await toggle.getAttribute('aria-expanded'),String(initial!=='true'),`${fold} toggles while work runs`);
  await toggle.click();assert.equal(await toggle.getAttribute('aria-expanded'),initial,`${fold} restores its original state while work runs`);
}
assert.equal(await p.evaluate(()=>Career.clock(state.career).paused),false,'folding does not pause work');
await p.locator('[data-work="manage"]').click();
assert.equal(await p.evaluate(()=>Career.clock(state.career).paused),true,'work manager pauses automatically');
await p.locator('#modal [data-action="close"]').first().click();
await p.waitForFunction(()=>!Career.clock(state.career).paused);
await p.locator('.sidebar [data-page="messages"]').click();
assert.equal(await p.evaluate(()=>Career.clock(state.career).paused),true,'message history pauses automatically');
await p.locator('.message-window:not(.workspace-window) .message-window-close').click();
assert.equal(await p.evaluate(()=>Career.clock(state.career).paused),false,'closing message history resumes');
await p.locator('[data-action="office-time-pause"]').click();
assert.equal(await p.evaluate(()=>Career.clock(state.career).paused),true);
await p.locator('.sidebar [data-page="projects"]').click();
await p.locator('.workspace-window .message-window-close').click();
assert.equal(await p.evaluate(()=>Career.clock(state.career).paused),true,'manual pause survives opening and closing a workspace');
await p.locator('.work-progress-card [data-work="toggle"]').first().click();
assert.equal(await p.evaluate(()=>Career.clock(state.career).paused),true);
await p.evaluate(()=>{const c=state.career;for(const a of WorkActivities.sync(c))a.paused=false;Career.clock(c).paused=false;Career.clockTick(c,40*Career.WORK_REAL_MS/(Career.WORK_END-Career.WORK_START));Career.clockPause(c);refreshOfficeClock();});
await p.waitForTimeout(500);await p.screenshot({path:'.shots/work-activities-stacked.png'});
const summary=await p.evaluate(()=>{
 const c=state.career,task=c.project.tasks[0],before=task.progress;
 const call=LeadershipCalls.invite(c,people,'late');LeadershipCalls.accept(c,call.id);LeadershipCalls.defer(c,call.id);Career.clockPause(c);Career.clockTick(c,60000);if(task.progress!==before)throw Error('call pause lost progress');
 // Complete the workday using simulation minutes through the formal clock API.
 while(c.officeClock.minute<1080){c.officeClock.paused=false;Career.clockTick(c,Math.min(5,1080-c.officeClock.minute)*Career.WORK_REAL_MS/(Career.WORK_END-Career.WORK_START));}
 Career.clockPause(c);const end=task.progress;Project.tick(c,people);if(end!==task.progress)throw Error('double daily settlement');
 return {minute:c.officeClock.minute,progress:task.progress,effort:task.effort,history:WorkActivities.ensure(c).history.map(a=>({title:a.title,duration:a.duration})),pending:WorkActivities.sync(c).length};
});console.log('完整工作日',summary);assert.equal(summary.minute,1080);assert.equal(summary.history.length,2);assert.equal(summary.progress,summary.effort);
// Start a real interview from the recruitment screen; questions stay gated until its activity completes.
await p.evaluate(()=>{const c=state.career;document.getElementById('modal')?.close();OfficeMessages.close();c.officeClock.minute=600;WorkActivities.pauseAll(c);if(!Career.activeCandidates(c,people).length){c.channelReady.hr=0;Career.recruit(c,people,'hr');}const person=Career.activeCandidates(c,people)[0];person.revealed=true;state.person=person.id;state.page='interns';render();});
await p.locator('[data-action="start"]').click();await p.waitForTimeout(800);assert.equal(await p.evaluate(()=>state.page),'office');
const pid=await p.evaluate(()=>{OfficeActor.entries().find(a=>a.member.ref==='player').routine.restoreAtWork();OfficeActor.advance(0);const c=state.career,a=WorkActivities.sync(c).find(a=>a.kind==='interview');c.officeClock.paused=false;Career.clockTick(c,30*Career.WORK_REAL_MS/(Career.WORK_END-Career.WORK_START));Career.clockPause(c);return a.personId;});
assert.equal(await p.evaluate(id=>state.started[id],pid),true);
await p.waitForFunction(id=>state.page==='interns'&&state.person===id,pid);
assert.equal(await p.locator('#question').count(),1);
// First-hire guidance starts its conversation directly; later interviews use timed work.
await p.evaluate(()=>{const c=state.career;const p=Career.activeCandidates(c,people)[1];state.person=p.id;state.started[p.id]=false;state.finished[p.id]=false;
 c.onboarding={version:4,status:'active',step:OnboardingMeeting.steps.findIndex(s=>s.recruit==='start'),recruitment:{status:'pending',candidateId:p.id,round:c.recruitRound}};state.page='interns';render();});
await p.locator('[data-action="start"]').click();await p.waitForTimeout(700);
assert.equal(await p.evaluate(()=>state.page),'interns');assert.equal(await p.evaluate(()=>state.started[state.person]),true);
assert.equal(await p.evaluate(()=>WorkActivities.sync(state.career).some(a=>a.kind==='interview')),false);
assert.equal(await p.locator('#onboarding-meeting').count(),1);assert.equal(await p.evaluate(()=>Career.clock(state.career).paused),true);
await p.evaluate(()=>{const c=state.career;c.onboarding.status='skipped';state.page='office';render();const member=people.find(p=>!p.orgEmployee&&p.id!==state.person);member.state='已入职';member.joinedDay=c.day;member.offer={salary:200};Project.ensure(c,people);const calls=LeadershipCalls.ensure(c);calls.activeId=null;for(const r of calls.records)if(r.status==='deferred')r.status='resolved';const r=LeadershipCalls.invite(c,people,'dev-review');LeadershipCalls.accept(c,r.id);LeadershipCallsUI.open(r.id);});
assert.ok(await p.locator('[data-leadership="delegate"]').count()>0);await p.locator('[data-leadership="delegate"]').first().click();await p.locator('[data-leadership="delegate-confirm"]').first().click();await p.waitForTimeout(500);
assert.ok(await p.evaluate(()=>WorkActivities.sync(state.career).some(a=>a.kind==='callWork'&&a.actors[0].startsWith('talent:'))));
assert.deepEqual(errors,[]);console.log('UI: stacked cards, automatic work interruption, manual pause, full workday, call interruption and interview gating passed');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
