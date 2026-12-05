const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../.shots/meetings');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.MEETING_TEST_URL||'http://127.0.0.1:8765/dist/index.html');
  await page.locator('[data-action="start-game"]').click();await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();
  await page.locator('[data-onboarding="skip"]').click();
  const first=await page.evaluate(()=>{
   Spine.markRead(state.career);
   const c=state.career,m={id:++c.spine.msgSeq,day:c.day,from:'boss',kind:'decision',subject:'紧急进度同步',text:'上线时间不能变。你准备怎么调整本轮的交付范围？',read:false,resolved:null,options:[{label:'先跑通核心闭环',trust:3,pressure:-2,wellbeing:1,reply:'可以，先把关键路径守住。'},{label:'维持完整范围',trust:1,pressure:4,wellbeing:-2,reply:'好，把风险同步清楚。'}]};
   c.spine.messages.push(m);render();persistCareer();return {id:m.id,trust:c.spine.boss.trust,pressure:c.spine.pressure,wellbeing:c.spine.wellbeing,ap:c.ap,cash:c.cash,day:c.day,minute:c.officeClock.minute};
  });
  // The urgent action opens a full meeting, and closing/reading cannot bypass the end-day guard.
  await page.locator('[data-action="career-next-urgent"]').click();
  await page.locator('dialog.meeting-dialog[open]').waitFor();
  assert.equal(await page.evaluate(()=>state.career.officeClock.paused),true);
  assert.equal(await page.locator('.wm-header h2').innerText(),'周砚 · 产品总监');
  assert.equal(await page.locator('.wm-options button').count(),2);
  const portrait=await page.locator('.wm-standing').boundingBox();assert.ok(Math.abs(portrait.width/portrait.height-2/3)<.01);
  await page.screenshot({path:path.join(out,'boss-urgent.png')});
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>Spine.pendingDecisions(state.career).length),1);
  await page.evaluate(()=>handleCareerAction('career-end',{},null));
  await page.locator('dialog.meeting-dialog[open]').waitFor();
  assert.equal(await page.evaluate(()=>state.career.day),first.day);
  await page.reload();await page.locator('dialog.meeting-dialog[open]').waitFor();
  await page.locator('[data-meeting="choose"][data-option="0"]').click();
  assert.equal(await page.locator('.wm-response').count(),1);
  assert.equal(await page.evaluate(()=>Spine.pendingDecisions(state.career).length),0);
  assert.deepEqual(await page.evaluate(()=>({trust:state.career.spine.boss.trust,pressure:state.career.spine.pressure,wellbeing:state.career.spine.wellbeing})),{trust:first.trust+3,pressure:first.pressure-2,wellbeing:first.wellbeing+1});
  const settled=await page.evaluate(()=>JSON.stringify(state.career.spine.boss));
  await page.reload();await page.locator('.wm-response').waitFor();
  assert.equal(await page.locator('[data-meeting="choose"]').count(),0);
  assert.equal(await page.evaluate(()=>JSON.stringify(state.career.spine.boss)),settled);
  assert.deepEqual(await page.evaluate(()=>({ap:state.career.ap,cash:state.career.cash,day:state.career.day,minute:state.career.officeClock.minute})),{ap:first.ap,cash:first.cash,day:first.day,minute:first.minute});
  await page.screenshot({path:path.join(out,'boss-feedback.png')});
  await page.locator('.wm-footer [data-meeting="leave"]').click();
  await page.evaluate(id=>{state.page='messages';state.msgId=id;render();},first.id);
  assert.equal(await page.locator('.ibx-read [data-action="spine-decision"]').count(),0);
  await page.locator(`.ibx-read [data-meeting="open"][data-msg-id="${first.id}"]`).click();
  assert.equal(await page.locator('.wm-response').count(),1);await page.keyboard.press('Escape');
  // Actual HR and RD events reuse the frame, preserving their original rule options.
  const ids=await page.evaluate(()=>{
   const c=state.career,p=people.find(p=>!p.orgEmployee);p.state='已入职';p.offer={salary:200};p.joinedDay=c.day;Mindset.onJoin(c,p);MemberWelcome.invite(c,p).autoSeen=true;
   Spine.onRaiseRequest(c,p);Spine.onFirstSideFinished(c,{name:"测试支线"});render();
   return c.spine.messages.filter(m=>m.kind==='decision'&&m.resolved===null).map(m=>m.id);
  });
  for(const id of ids){
   await page.evaluate(id=>OfficeMessages.open(id),id);
   const count=await page.evaluate(id=>state.career.spine.messages.find(m=>m.id===id).options.length,id);
   assert.equal(await page.locator('.wm-options button').count(),count);
   await page.locator('[data-meeting="choose"][data-option="0"]').click();await page.keyboard.press('Escape');
  }
  assert.equal(ids.length,2);
  // Boss risk briefings have no fabricated choices/bonuses; operational task notices retain their project entry.
  await page.evaluate(()=>{
   const c=state.career,m={id:++c.spine.msgSeq,day:c.day,from:'boss',kind:'alert',subject:'Deadline 预警 · 还剩 3 个工作日',text:'请优先确保核心交付。',read:false};c.spine.messages.push(m);MeetingUI.open(m.id);
  });
  assert.equal(await page.locator('.wm-options button').count(),0);await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>MeetingUI.supports({from:'boss',kind:'alert',projectTarget:{projectId:'test'}})),false);
  // A real two-round requirement review keeps AP costs, helper support, saved feedback and the prototype gate.
  const prId=await page.evaluate(()=>{
   const c=state.career;Project.createProduct(c,people,{name:'会议测试产品',category:'work',audience:'sales',job:'followup',scope:'focus'});const pr=Project.findProject(c,'main',c.product.id);
   for(const id of ['research','analysis'])pr.tasks.find(t=>t.id===id).status='已验收';
   c.ap=5;state.page='projects';render();persistCareer();return pr.id;
  });
  await page.locator('[data-action="project-open-battle"]').click();
  assert.equal(await page.locator('.wm-header h2').innerText(),'秦锋 · 研发负责人');
  await page.locator('#battle-helper').selectOption({index:1});
  const helperId=await page.locator('#battle-helper').inputValue();
  await page.screenshot({path:path.join(out,'rd-review.png')});
  await page.locator('[data-meeting="battle-choose"]').first().click();
  assert.equal(await page.evaluate(()=>state.career.ap),4);
  assert.equal(await page.locator('.wm-response').count(),1);
  await page.reload();await page.locator('.wm-response').waitFor();
  assert.equal(await page.evaluate(()=>state.career.ap),4);
  assert.equal(await page.locator('[data-meeting="battle-choose"]').count(),0);
  await page.locator('[data-meeting="battle-next"]').click();
  assert.equal(await page.locator('#battle-helper').inputValue(),helperId);
  await page.evaluate(()=>{state.career.ap=0;persistCareer();MeetingUI.openBattle(state.career.activeMeeting.id);});
  assert.equal(await page.locator('[data-meeting="battle-choose"]:disabled').count(),3);
  await page.evaluate(()=>{state.career.ap=4;persistCareer();MeetingUI.openBattle(state.career.activeMeeting.id);});
  await page.setViewportSize({width:360,height:640});
  await page.screenshot({path:path.join(out,'mobile-review.png')});
  const bounds=await page.locator('dialog[open]').boundingBox();assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=360&&bounds.y+bounds.height<=640);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.locator('[data-meeting="battle-choose"]').first().click();
  assert.equal(await page.evaluate(()=>state.career.ap),3);
  assert.equal(await page.evaluate(prId=>Battle.ensure(state.career,state.career.projects.find(p=>p.id===prId)).status,prId),'已解决');
  await page.locator('[data-meeting="battle-next"]').click();await page.locator('.wm-summary').waitFor();
  assert.equal(await page.locator('.wm-summary article').count(),2);
  await page.screenshot({path:path.join(out,'review-notes.png')});
  await page.keyboard.press('Escape');
  await page.evaluate(prId=>MeetingUI.openBattle(prId),prId);
  assert.equal(await page.evaluate(()=>state.career.ap),3);
  assert.equal(await page.locator('[data-meeting="battle-choose"]').count(),0);
  await page.keyboard.press('Escape');await page.reload();await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:60000});await page.locator('#game-loading').waitFor({state:'detached'});
  assert.equal(await page.locator('dialog[open]').count(),0);
  // Old product meeting notes stay available after the active product changes.
  await page.evaluate(prId=>{state.career.product.id='new-product-test';MeetingUI.openBattle(prId);},prId);
  assert.equal(await page.locator('.wm-summary article').count(),2);
  assert.equal(await page.evaluate(()=>state.career.ap),3);
  await page.keyboard.press('Escape');
  assert.deepEqual(errors,[]);console.log(JSON.stringify({ok:true,screenshots:out}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
