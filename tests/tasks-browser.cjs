const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../.shots/tasks');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8765/dist/index.html');await page.locator('[data-action="start-game"]').click();await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
 assert.equal(await page.locator('.sidebar [data-page="tasks"]').count(),1);assert.equal(await page.locator('.sidebar [data-page="tactics"]').count(),0);assert.equal(await page.locator('.sidebar [data-page="hackathon"]').count(),1);
 await page.locator('.sidebar [data-page="interns"]').click();assert.equal(await page.locator('.channel-locked').count(),2);await page.locator('.channel-locked [data-task-id="M09"]').click();
 assert.equal(await page.evaluate(()=>state.page),'tasks');assert.equal(await page.locator('[data-task-card="M09"]').count(),1);
 await page.locator('[data-task-action="chapter"][data-task-id="0"]').click();const cash=await page.evaluate(()=>state.career.cash);
 await page.locator('[data-task-action="claim"][data-task-id="M01"]').click();assert.equal(await page.evaluate(()=>state.career.cash),cash+60);assert.equal(await page.locator('[data-task-action="claim"][data-task-id="M01"]').count(),0);await page.locator('.reward-continue').click();
 await page.reload();await page.locator('.sidebar [data-page="tasks"]').click();assert.equal(await page.evaluate(()=>state.career.cash),cash+60);assert.ok(await page.evaluate(()=>state.career.taskProgress.claimed.M01));
 for(let i=0;i<6;i++){await page.locator(`[data-task-action="chapter"][data-task-id="${i}"]`).click();assert.equal(await page.locator('[data-task-card]').count(),5);}
 assert.equal(await page.getByText('后续章节筹备中').count(),0);
 await page.locator('[data-task-action="chapter"][data-task-id="1"]').click();await page.screenshot({path:path.join(out,'main-desktop.png')});
 await page.locator('[data-task-action="go"][data-task-id="M10"]').click();await page.locator('dialog.meeting-dialog[open]').waitFor();await page.locator('[data-meeting="choose"]').first().click();await page.locator('[data-meeting="leave"]').last().click();assert.ok(await page.evaluate(()=>state.career.taskProgress.completed.M10));
 await page.locator('.sidebar [data-page="tasks"]').click();await page.locator('[data-task-action="tab"][data-task-id="side"]').click();assert.equal(await page.locator('[data-task-chain]').count(),8);await page.screenshot({path:path.join(out,'side-desktop.png')});
 for(const id of ['days','users'])await page.locator(`[data-task-action="track"][data-task-id="${id}"]`).click();await page.locator('[data-task-action="track"][data-task-id="reviews"]').click();assert.match(await page.locator('#toast').innerText(),/最多追踪/);
 await page.locator('.sidebar [data-page="hackathon"]').click();assert.equal(await page.locator('[aria-label="赛事子页面"] button').count(),3);await page.locator('[data-action="hack-workspace"][data-mode="prepare"]').click();assert.match(await page.locator('.hh-unlock').innerText(),/MVP/);assert.equal(await page.locator('.sidebar [data-page="hackathon"].active').count(),1);
 // Restored eligible career: real tournament start, switching pages must preserve the live match and its clock.
 await page.evaluate(()=>{state.career.taskProgress.unlocks.hackathon=true;persistCareer();render();});
 await page.locator('[data-action="hack-workspace"][data-mode="browse"]').click();await page.locator('[data-action="hack-view"][data-view="details"]').first().click();await page.locator('[data-action="hack-start"]').click();
 assert.equal(await page.evaluate(()=>state.hackMode),'command');const match=await page.evaluate(()=>({id:Hackathon.active(state.career).id,hour:Hackathon.active(state.career).hour,cash:state.career.cash,ap:state.career.ap}));
 await page.locator('[data-action="hack-step"]').click();await page.locator('[data-action="hack-workspace"][data-mode="prepare"]').click();assert.equal(await page.locator('[data-hack-role]').count(),5);
 await page.locator('[data-action="hack-workspace"][data-mode="browse"]').click();await page.locator('[data-action="hack-workspace"][data-mode="command"]').click();assert.deepEqual(await page.evaluate(()=>({id:Hackathon.active(state.career).id,hour:Hackathon.active(state.career).hour,cash:state.career.cash,ap:state.career.ap})),{...match,hour:1});
 await page.screenshot({path:path.join(out,'competition-command.png')});await page.reload();await page.locator('.sidebar [data-page="hackathon"]').click();await page.locator('[data-action="hack-workspace"][data-mode="command"]').click();assert.equal(await page.evaluate(()=>Hackathon.active(state.career).hour),1);
 // Seed completed delivery work, then exercise new branch and improvement flows through actual UI controls.
 await page.evaluate(()=>{
  const c=state.career;Hackathon.abandon(c);c.cash=1000000;
  const members=people.filter(p=>!p.orgEmployee&&!p.competitionTeamId).slice(0,2);
  for(const p of members){p.state='已入职';p.joinedDay=c.day;p.offer={salary:200};Mindset.onJoin(c,p);Tasks.joined(c,p);for(const k of Object.keys(p.archetype.realAbilities))p.archetype.realAbilities[k]=80;MemberWelcome.invite(c,p);c.memberMeetings[p.id].status='completed';c.memberMeetings[p.id].autoSeen=true;}
  Project.createProduct(c,people,{name:'后续任务测试',category:'work',topic:'sales_followup',audience:'sales',job:'followup',scope:'focus'});
  const complete=()=>{const pr=c.project;for(const t of pr.tasks){if(pr.kind==='main'&&t.id==='prototype'&&!Battle.resolved(c,pr)){c.ap=6;Battle.resolve(c,people,'scope','');Battle.resolve(c,people,'milestone','');}t.status='待验收';t.contributed=t.effort;t.qualityTotal=90*t.effort;c.ap=6;Project.review(c,people,t.id);}Project.finish(c,people);};
  const settle=()=>{const r=c.spine.stage.review;while(r.pending){const id=r.rewardSlots>r.chosen.length?['budget','energy','delivery'].find(id=>!r.chosen.includes(id)):'continue';Spine.chooseStageReward(c,people,id);}};
  complete();Project.chooseIteration(c,'retention');settle();complete();settle();state.page='tasks';state.taskTab='main';state.taskChapter=5;render();persistCareer();
 });
 await page.locator('[data-task-action="go"][data-task-id="M26"]').click();await page.locator('.task-project-dialog[open]').waitFor();await page.screenshot({path:path.join(out,'project-options.png')});await page.locator('[data-task-action="branch"]:not([disabled])').first().click();
 const a=await page.evaluate(()=>({id:state.career.project.id,kind:state.career.project.kind,name:state.career.project.name}));assert.equal(await page.locator('.pdh-title').innerText(),a.name);assert.ok(await page.evaluate(()=>state.career.taskProgress.completed.M26));
 await page.locator('[data-task-action="project-options"]').click();await page.locator(`[data-task-action="branch"]:not([disabled]):not([data-task-id="${a.kind}"])`).first().click();const b=await page.evaluate(()=>state.career.project.id);
 for(const id of [a.id,b]){
  await page.evaluate(id=>{const c=state.career,pr=c.projects.find(p=>p.id===id);state.inspectProjectId=id;state.inspectProjectKind=pr.kind;c.project=pr;const t=pr.tasks[0];t.status='待验收';t.contributed=t.effort;t.qualityTotal=90*t.effort;c.ap=6;render();},id);
  await page.locator('[data-action="project-review"]').first().click();
 }
 assert.ok(await page.evaluate(()=>state.career.taskProgress.completed.M27));await page.screenshot({path:path.join(out,'parallel-project.png')});
 await page.locator('.sidebar [data-page="tasks"]').click();await page.locator('[data-task-action="chapter"][data-task-id="5"]').click();await page.locator('[data-task-action="go"][data-task-id="M28"]').click();await page.locator('dialog.meeting-dialog[open]').waitFor();await page.screenshot({path:path.join(out,'improvement-meeting.png')});await page.locator('[data-meeting="choose"]').first().click();await page.locator('[data-meeting="leave"]').last().click();
 assert.equal(await page.evaluate(()=>!!state.career.taskProgress.completed.M28),false);
 await page.locator('.sidebar [data-page="tasks"]').click();await page.locator('[data-task-action="chapter"][data-task-id="5"]').click();await page.locator('[data-task-action="go"][data-task-id="M28"]').click();
 await page.evaluate(()=>{const c=state.career,plan=c.taskProgress.improvement,t=c.project.tasks.find(t=>t.id===plan.taskId);t.status='待验收';t.contributed=t.effort;t.qualityTotal=90*t.effort;c.ap=6;render();});await page.locator('[data-action="project-review"]').first().click();assert.ok(await page.evaluate(()=>state.career.taskProgress.completed.M28));
 await page.locator('.sidebar [data-page="tasks"]').click();await page.screenshot({path:path.join(out,'main-completed-desktop.png')});await page.setViewportSize({width:390,height:844});await page.locator('[data-task-action="tab"][data-task-id="main"]').click();await page.locator('[data-task-action="chapter"][data-task-id="5"]').click();await page.screenshot({path:path.join(out,'main-mobile.png')});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.locator('[data-task-action="tab"][data-task-id="side"]').click();await page.screenshot({path:path.join(out,'side-mobile.png')});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert.deepEqual(errors,[]);console.log('任务页面、六章与八条支线、一次领奖与读档、锁定渠道、会议以及赛事子页面切换通过。');
}finally{await browser.close();}})().catch(error=>{console.error(error);process.exitCode=1;});
