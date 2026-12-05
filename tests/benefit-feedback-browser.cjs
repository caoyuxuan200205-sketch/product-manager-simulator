const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000},serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.abort());await require('./local-game-route.cjs')(page);await page.goto('http://127.0.0.1:8765/dist/index.html');
  await page.locator('[data-action="start-game"]').click({timeout:90000});await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
  fs.mkdirSync('.shots/benefit-feedback',{recursive:true});
  const id=await page.evaluate(()=>{
   OfficeMessages.close();OfficeMessages.tick=()=>{};LeadershipCallsUI.tick=()=>{};const c=state.career;delete c.activeMeeting;document.getElementById('modal').close();Spine.markRead(c);
   for(const m of c.spine.messages)if(m.officeNotice)m.officeNotice.shown=true;
   Career.clockPause(c);c.officeClock.minute=600;c.cash=100000;
   const p=people.find(p=>!p.orgEmployee);p.state='已入职';p.joinedDay=c.day;p.offer={salary:200};p.revealed=true;Project.ensure(c,people);Mindset.ensure(c,people);MemberWelcome.ensure(c,people);c.memberMeetings[p.id].autoSeen=true;c.memberMeetings[p.id].status='completed';Office.seatNewMember(c,people,p);
   p.development.level=1;p.development.levelXp=0;p.development.totalXp=0;for(const k of ['product','ai','data','execution']){p.archetype.realAbilities[k]=75;p.development.xp[k]=0;p.development.caps[k]=95;}
   Object.assign(p.mindset,{burnout:3,morale:99,loyalty:80});const s=EquipmentSystem.ensure(c);s.equipmentInstances.push({uid:1,definitionId:'E101',level:0,ownerRef:null});s.nextInstanceId=2;Object.assign(s.itemStacks,{I101:1,I301:1,I103:1});
   state.page='office';render();return p.id;
  });
  await page.waitForTimeout(350);await page.evaluate(id=>{delete state.career.activeMeeting;document.getElementById('modal').close();EquipmentUI.open('talent:'+id);},id);
  await page.locator('[data-equipment="equip"][data-equipment-uid="1"]').click();
  const feedback=page.locator('.benefit-feedback');await feedback.waitFor();assert.ok((await feedback.boundingBox()).width<=184);assert.match(await feedback.innerText(),/装备生效/);
  assert.equal(await page.evaluate(id=>people[id].archetype.realAbilities.product,id),75,'equipment does not grant permanent growth');
  await page.waitForTimeout(1600);assert.equal(await feedback.locator('[data-benefit-key="product"] strong').innerText(),'78');
  await page.screenshot({path:'.shots/benefit-feedback/equipment.png'});await feedback.waitFor({state:'detached'});
  await page.locator('.equipment-tabs [data-equipment="tab"][data-equipment-tab="items"]').click();await page.locator('[data-equipment="use"][data-equipment-id="I101"]').click();await page.locator('[data-equipment="confirm-use"]').click();
  await feedback.waitFor();assert.match(await feedback.innerText(),/疲惫/);assert.equal(await feedback.locator('[data-benefit-key="burnout"] strong').innerText(),'-3');assert.equal(await feedback.locator('[data-benefit-key="morale"] strong').innerText(),'+1');assert.equal(await feedback.locator('img[alt="热茶券"]').count(),1);
  await page.screenshot({path:'.shots/benefit-feedback/recovery.png'});await feedback.waitFor({state:'detached'});
  await page.locator('[data-equipment="use"][data-equipment-id="I301"]').click();await page.locator('[data-equipment="confirm-use"]').click();await feedback.waitFor();
  assert.match(await feedback.innerText(),/等级经验/);assert.match(await feedback.innerText(),/\+12/);assert.equal(await feedback.locator('img[alt="专项训练名额"]').count(),1);
  await page.setViewportSize({width:390,height:844});await page.waitForTimeout(600);const box=await feedback.boundingBox();assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=390&&box.y+box.height<=844);await page.screenshot({path:'.shots/benefit-feedback/mobile-training.png'});await page.setViewportSize({width:1600,height:1000});
  await feedback.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>EquipmentSystem.ensure(state.career).itemStacks.I301),0);
  await page.locator('[data-equipment="close"]').click();
  const selection=await page.evaluate(()=>OfficeActor.selection().ref);
  await page.evaluate(id=>{
   const c=state.career,p=people[id],t=c.project.tasks[0];t.deps=[];t.weights={product:1};t.effort=100000;Project.assignSeat(c,people,t.id,1,id);p.development.xp.product=7.99;p.development.levelXp=7.99;p.development.totalXp=7.99;
   OfficeActor.advance(240000);OfficeActor.advance(240000,'talent:'+id);Career.clock(c).paused=false;Project.advanceWork(c,people,c.project,t,'talent:'+id,1);
  },id);
  await page.locator('.benefit-feedback [data-skill="level"]').waitFor();assert.equal(await page.evaluate(()=>Career.clock(state.career).paused),false,'automatic growth does not pause time');assert.equal(await page.evaluate(()=>OfficeActor.selection().ref),selection,'automatic feedback does not move the camera');assert.equal(await page.locator('dialog[open]').count(),0);
  await page.screenshot({path:'.shots/benefit-feedback/work-growth.png'});await page.evaluate(()=>Career.clockPause(state.career));await page.waitForFunction(()=>!document.querySelector('.benefit-feedback')&&!state.career.benefitFeedback.queue.length,{},{timeout:15000});
  await page.evaluate(id=>{
   const c=state.career,t=c.project.tasks[0],p=people[id];t.weights={ai:.5,data:.5};t.status='待验收';t.participants=[id];t.qualityTotal=80;t.contributed=1;p.development.levelXp=0;for(const k of Object.keys(p.development.xp))p.development.xp[k]=0;
   const before=OutcomeUI.snapshot(c,people);Project.review(c,people,t.id);const result=OutcomeUI.delivery(c,people,before,t);OutcomeUI.show(result);
  },id);
  assert.equal(await page.locator('.outcome-experience').count(),1);assert.match(await page.locator('.outcome-growth').innerText(),/14 \/ 60/);await page.screenshot({path:'.shots/benefit-feedback/delivery-experience.png'});await page.locator('.outcome-continue').click();
  // A read acknowledgment may be interrupted by a reload, but cannot replay rewards.
  await page.evaluate(id=>{people[id].mindset.burnout=10;EquipmentSystem.ensure(state.career).dailyUse={day:state.career.day,byRef:{}};EquipmentSystem.ensure(state.career).itemStacks.I101=1;EquipmentSystem.use(state.career,people,'I101','talent:'+id);},id);
  await feedback.waitFor();await page.evaluate(()=>persistCareer());const balance=await page.evaluate(()=>state.career.cash);await page.reload();await page.waitForFunction(()=>GameLoader.status.presented);await page.locator('[data-action="resume-game"]').waitFor({timeout:90000});await page.evaluate(()=>{OfficeMessages.tick=()=>{};delete state.career.activeMeeting;});await page.locator('[data-action="resume-game"]').click();await feedback.waitFor();
  assert.equal(await page.evaluate(()=>state.career.cash),balance);assert.equal(await page.evaluate(()=>EquipmentSystem.ensure(state.career).itemStacks.I101),0);
  await page.emulateMedia({reducedMotion:'reduce'});await feedback.locator('.is-settled').waitFor();assert.equal(await feedback.locator('[data-benefit-key="burnout"] strong').innerText(),'2');assert.equal(await feedback.evaluate(el=>el.getAnimations().length),0);
  await feedback.waitFor({state:'detached'});assert.equal(await page.evaluate(()=>state.career.benefitFeedback.presenting.length),0);
  assert.deepEqual(errors,[]);console.log('Benefit feedback: equipment, recovery, training, automatic growth, delivery XP, mobile and interrupted-save verified.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
