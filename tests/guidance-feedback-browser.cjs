const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000},serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install();
  async function ready(){
   await page.waitForFunction(()=>['ready','error'].includes(window.GameLoader?.status.phase),null,{timeout:90000});
   assert.equal(await page.evaluate(()=>GameLoader.status.phase),'ready',JSON.stringify(await page.evaluate(()=>GameLoader.status))+' '+errors.join('; '));
   await page.clock.runFor(5700);
   await page.waitForFunction(()=>GameLoader.status.presented&&!document.querySelector('#app[inert]'));
  }
  await page.route('**/*',r=>r.abort());await require('./local-game-route.cjs')(page);
  await page.goto('http://127.0.0.1:8765/dist/index.html');
  await ready();
  await page.locator('[data-action="start-game"]').click({timeout:90000});
  await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();
  await page.locator('[data-onboarding="skip"]').click();
  const id=await page.evaluate(()=>{
   OfficeMessages.close();OfficeMessages.tick=()=>{};LeadershipCallsUI.tick=()=>{};const c=state.career;delete c.activeMeeting;document.getElementById('modal').close();Spine.markRead(c);
   for(const m of c.spine.messages)if(m.officeNotice)m.officeNotice.shown=true;
   Career.clockPause(c);c.officeClock.minute=600;c.officeClock.speed=1;
   const p=people.find(p=>!p.orgEmployee);p.state='已入职';p.joinedDay=c.day;p.offer={salary:200};p.revealed=true;
   Project.ensure(c,people);Mindset.ensure(c,people);MemberWelcome.ensure(c,people);
   c.memberMeetings[p.id].autoSeen=true;c.memberMeetings[p.id].status='completed';
   Office.seatNewMember(c,people,p);p.archetype.realAbilities.product=75;p.development.caps.product=90;p.development.xp.product=42;p.development.levelXp=42;p.development.totalXp=42;
   state.page='office';render();return p.id;
  });
  await page.waitForFunction(id=>OfficeActor.snapshot('talent:'+id),id);
  await page.evaluate(id=>{delete state.career.activeMeeting;document.getElementById('modal').close();OfficeActor.advance(240000);OfficeActor.advance(240000,'talent:'+id);WorkActivities.sync(state.career);WorkActivities.pauseAll(state.career);Project.coach(state.career,people,id,'product');},id);
  await page.waitForTimeout(2800);
  const pausedTime=await page.evaluate(()=>Date.now());await page.clock.pauseAt(new Date(pausedTime+500));
  await page.evaluate(id=>{
   OfficeActor.advance(240000);OfficeActor.advance(240000,'talent:'+id);
   const c=state.career;Career.clock(c).paused=false;Career.clockTick(c,30*60000/90);
  },id);
  await page.clock.runFor(50);
  for(let i=0;i<45&&!await page.locator('.guidance-growth-bubble').isVisible();i++)await page.clock.runFor(50);
  const bubble=page.locator('.guidance-growth-bubble');
  await bubble.waitFor();
  assert.equal(await bubble.locator('.guidance-xp-label').innerText(),'等级经验');assert.match(await bubble.innerText(),/\+8/);
  assert.equal(await bubble.locator('header,.guidance-level-up').count(),0,'compact reward has only label, progress and gain');
  assert.equal(await bubble.locator('[role="progressbar"]').count(),1);
  const rewardBox=await bubble.boundingBox();assert.ok(rewardBox.height<=38&&rewardBox.width<=184,'reward stays compact after shortening the label');
  assert.equal(await page.locator('dialog.guidance-dialog[open]').count(),0,'bubble appears before the character dialogue');
  assert.equal(await page.evaluate(()=>Career.clock(state.career).paused),true);
  fs.mkdirSync('.shots/guidance-feedback/progress-frames',{recursive:true});
  const track=bubble.locator('[role="progressbar"]'),beforeXp=Number(await track.getAttribute('aria-valuenow'));
  let middleXp=0,filled=false;
  for(let i=0;i<=25;i++){
   if(i)await page.clock.runFor(100);
   const value=Number(await track.getAttribute('aria-valuenow'));if(i===8)middleXp=value;
   if(value>=49.99)filled=true;
   const box=await bubble.boundingBox(),clip={x:Math.max(0,box.x-40),y:Math.max(0,box.y-25),width:box.width+80,height:215};
   await page.screenshot({path:`.shots/guidance-feedback/progress-frames/${String(i).padStart(2,'0')}.png`,clip});
   if(i===8)await page.screenshot({path:'.shots/guidance-feedback/growth-bubble.png'});
  }
  assert.ok(middleXp>beforeXp,'experience bar fills over time');assert.ok(filled,'level-up fills the old bar first');
  assert.equal(Number(await track.getAttribute('aria-valuenow')),0,'level-up resets to the real retained XP');
  assert.equal(await bubble.locator('.guidance-xp-label').innerText(),'等级经验');
  assert.equal(await bubble.locator('.guidance-xp-gain').innerText(),'Lv.2','finished animation shows the real updated level');
  assert.equal(await track.isVisible(),false,'finished reward replaces the XP bar with the ability value');
  await page.screenshot({path:'.shots/guidance-feedback/final-ability.png'});
  await page.clock.resume();
  const popup=page.locator('dialog.guidance-dialog[open]');await popup.waitFor();
  assert.equal(await bubble.count(),0);assert.equal(await popup.locator('.classic-cinematic-frame svg').count(),1);
  assert.equal(await popup.locator('.wm-standing .portrait-art').count(),1);
  assert.match(await popup.locator('.wm-dialogue-bubble').innerText(),/谢谢你/);
  assert.match(await popup.locator('.guidance-result').innerText(),/75.*→.*79/s);
  await popup.locator('.wm-dialogue-bubble > p').click();
  await page.screenshot({path:'.shots/guidance-feedback/thank-you-dialogue.png'});
  await popup.locator('.wm-footer [data-guidance="close"]').click();
  await page.waitForFunction(()=>!Career.clock(state.career).paused);
  assert.equal(await page.evaluate(()=>Career.clock(state.career).paused),false,'automatic pause resumes after thanks');
  assert.equal(await page.evaluate(()=>state.career.workActivities.history[0].guidanceFeedback),'done');
  assert.equal(await page.evaluate(id=>people[id].archetype.realAbilities.product,id),79);
  // Save a real XP-only award and its receipt while preserving a manual pause.
  await page.evaluate(id=>{
   const c=state.career,p=people[id];Career.clockPause(c);
   const before=Project.growthSnapshot(p);Project.grow(p,{product:1},8,c.day,'指导测试');
   const rows=Project.levelRows(p,before);
   c.workActivities.history.unshift({id:'work:xp-only',kind:'coach',personId:id,focus:'ai',completedDay:c.day,guidanceFeedback:'pending',growth:{level:rows.find(r=>r.level),skills:rows.filter(r=>r.type==='attribute')}});
   persistCareer();
  },id);
  await page.reload();await ready();await page.locator('[data-action="resume-game"]').waitFor({timeout:90000});
  await page.evaluate(()=>{OfficeMessages.tick=()=>{};LeadershipCallsUI.tick=()=>{};delete state.career.activeMeeting;});
  await page.locator('[data-action="resume-game"]').click();
  await bubble.waitFor();assert.doesNotMatch(await bubble.innerText(),/能力 \+/);
  await page.setViewportSize({width:390,height:844});
  await bubble.locator('.is-settled').waitFor();
  assert.equal(await bubble.locator('.guidance-xp-gain').innerText(),'Lv.2','XP-only rewards retain the original level');
  await popup.waitFor();
  const bounds=await popup.boundingBox();assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=391&&bounds.y+bounds.height<=845);
  await page.screenshot({path:'.shots/guidance-feedback/mobile-dialogue.png'});
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>Career.clock(state.career).paused),true,'manual pause stays paused');
  await page.evaluate(()=>persistCareer());await page.reload();await ready();
  await page.locator('[data-action="resume-game"]').waitFor({timeout:90000});
  await page.locator('[data-action="resume-game"]').click();
  await page.waitForTimeout(3100);
  assert.equal(await page.locator('dialog.guidance-dialog[open],.guidance-growth-bubble').count(),0,'acknowledged feedback does not replay after loading');
  const saved=await page.evaluate(id=>JSON.stringify(people[id].development),id);
  for(const size of [{width:1440,height:900},{width:390,height:844},{width:360,height:640},{width:844,height:390}]){
   await page.setViewportSize(size);await page.evaluate(id=>showGrowth(people[id]),id);
   const profile=page.locator('#modal');assert.match(await profile.innerText(),/Lv.2.*等级经验 8.0 \/ 60/s);
   assert.doesNotMatch(await profile.innerText(),/下一点经验/);
   const rect=await profile.boundingBox();assert.ok(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=size.width+1&&rect.y+rect.height<=size.height+1,JSON.stringify({size,rect}));
   await page.screenshot({path:`.shots/guidance-feedback/level-profile-${size.width}x${size.height}.png`});
   await page.keyboard.press('Escape');
  }
  assert.equal(await page.evaluate(id=>JSON.stringify(people[id].development),id),saved,'opening growth profiles never grants experience or attributes');
  assert.deepEqual(errors,[]);console.log('Guidance: real growth → bubble → shared character dialogue; pause, mobile, Escape and save verified.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
