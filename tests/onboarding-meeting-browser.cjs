const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../.shots/onboarding-meeting');fs.mkdirSync(out,{recursive:true});
async function passReveal(page){
 await page.locator('#modal.recruit-reveal-dialog[open]').waitFor();
 assert.equal(await page.locator('#onboarding-meeting').count(),0,'抽卡揭晓期间入职指引隐藏');
 for(let i=0;i<40&&await page.locator('#modal.recruit-reveal-dialog[open]').count();i++){
  const card=page.locator('#modal .recruit-flip-card:not([aria-disabled="true"])'),btn=page.locator('#modal footer button.primary');
  if(await card.count())await card.first().click();else if(await btn.count())await btn.click();
  await page.waitForTimeout(900);
 }
 await page.locator('#onboarding-meeting').waitFor();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
  if(process.env.GAME_LOCAL_ROUTE)await require('./local-game-route.cjs')(page);
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.ONBOARDING_TEST_URL||'http://127.0.0.1:8765/dist/index.html');
  await page.locator('[data-action="start-game"]').click();
  await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();
  await page.locator('#onboarding-meeting').waitFor();
  assert.equal(await page.evaluate(()=>state.career.onboarding.step),0);
  await page.screenshot({path:path.join(out,'welcome.png')});
  const initial=await page.evaluate(()=>({ap:state.career.ap,cash:state.career.cash,day:state.career.day,minute:state.career.officeClock.minute,trust:state.career.spine.boss.trust,pressure:state.career.spine.pressure,wellbeing:state.career.spine.wellbeing}));
  const walk=async()=>{
   for(let i=0;i<40;i++){
    const data=await page.evaluate(()=>({p:state.career.onboarding,s:OnboardingMeeting.steps[state.career.onboarding.step]}));
    if(data.p.status!=='active')return;
    assert.equal(await page.evaluate(()=>state.career.officeClock.paused),true);
    const card=await page.locator('.om-card').boundingBox(),view=page.viewportSize();
    assert.ok(card.x>=0&&card.y>=0&&card.x+card.width<=view.width+1&&card.y+card.height<=view.height+1,'card fits viewport');
    if(data.s.actionPage||data.s.actionTab){
     assert.equal(await page.locator('[data-onboarding="next"]').isDisabled(),true);
     await page.locator(data.s.target).click();
     if(data.s.actionTab){
      assert.equal(await page.evaluate(()=>state.page),'orgchart');
      assert.equal(await page.locator('.company-team-page').count(),1);
     }
    }else if(data.s.seatChoice){
     await page.locator('[data-onboarding="seat"][data-seat="3:F04"]').click();
     await page.locator('[data-onboarding="next"]').click();
    }else if(data.s.recruit){
     const phase=data.s.recruit;
     if(['channel','start','end'].includes(phase)){await page.locator('[data-onboarding="recruit-action"]').click();if(phase==='channel')await passReveal(page);}
     else if(phase==='candidate'){
      assert.equal(await page.locator('[data-onboarding="next"]').isDisabled(),true);
      await page.locator('[data-onboarding="candidate"]').first().click();
      await page.screenshot({path:path.join(out,`recruit-candidate-${view.width}.png`)});
      await page.locator('[data-onboarding="next"]').click();
     }else if(phase==='question'){
      assert.equal(await page.locator('[data-onboarding="next"]').isDisabled(),true);
      await page.locator('[data-onboarding="recruit-action"]').click();
      await page.locator('.om-answer').waitFor();
      const before=await page.evaluate(()=>({ap:state.career.ap,round:state.career.recruitRound,chats:JSON.stringify(state.chats),candidate:state.career.onboarding.recruitment.candidateId}));
      await page.reload();await page.locator('.om-answer').waitFor();
      assert.deepEqual(await page.evaluate(()=>({ap:state.career.ap,round:state.career.recruitRound,chats:JSON.stringify(state.chats),candidate:state.career.onboarding.recruitment.candidateId})),before,'reload preserves actual interview and does not spend again');
      await page.screenshot({path:path.join(out,`recruit-question-${view.width}.png`)});
      await page.locator('[data-onboarding="next"]').click();
     }else if(phase==='evaluation'){
      assert.equal(await page.locator('[data-onboarding="next"]').isDisabled(),true);
      for(let i=0;i<4;i++)await page.locator(`[data-onboarding="rating"][data-rating="${i}:4"]`).click();
      await page.screenshot({path:path.join(out,`recruit-evaluation-${view.width}.png`)});
      await page.locator('[data-onboarding="next"]').click();
     }else if(phase==='offer'){
      await page.locator('[data-onboarding="recruit-action"]').click();
      assert.equal(await page.locator('#modal[open] #offer-salary').count(),1);
      await page.keyboard.press('Escape');await page.locator('.om-card').waitFor();
      assert.equal(await page.evaluate(()=>state.career.onboarding.status),'active','cancel Offer returns to instruction');
      await page.locator('[data-onboarding="recruit-action"]').click();
      await page.screenshot({path:path.join(out,`recruit-offer-${view.width}.png`)});
      await page.locator('[data-action="confirm-offer"]').click();
     }else if(phase==='hired'){
      const hired=await page.evaluate(()=>{const r=state.career.onboarding.recruitment,p=people[r.joinedId];return {state:p.state,joinedDay:p.joinedDay,day:state.career.day,seat:Office.locate(state.career,'talent:'+p.id),reserved:state.career.office.seating.reserved};});
      assert.equal(hired.state,'已入职');assert.equal(hired.joinedDay,hired.day);assert.ok(hired.reserved.includes(hired.seat));
      await page.screenshot({path:path.join(out,`recruit-hired-${view.width}.png`)});
      await page.locator('[data-onboarding="next"]').click();
     }
    }else if(data.s.practice){
     await page.locator('[data-onboarding="practice"][data-choice="0"]').click();
     await page.locator('.om-feedback').waitFor();
     await page.screenshot({path:path.join(out,`practice-${view.width}.png`)});
     await page.locator('[data-onboarding="next"]').click();
    }else if(data.s.finish){await page.locator('[data-onboarding="finish"]').click();return;}
    else await page.locator('[data-onboarding="next"]').click();
   }
   throw Error('Meeting did not finish');
  };
  await page.locator('[data-onboarding="next"]').click();
  assert.equal(await page.locator('[data-onboarding="next"]').isDisabled(),true);
  assert.equal(await page.locator('[data-onboarding="seat"]').count(),8);
  const seating=await page.evaluate(()=>({fixed:{...state.career.office.assignments},colleagues:Office.roster(state.career,people).filter(m=>m.kind==='colleague').every(m=>Office.locate(state.career,m.ref))}));
  assert.equal(seating.colleagues,true);
  await page.screenshot({path:path.join(out,'seat-selection.png')});
  await page.locator('[data-onboarding="seat"][data-seat="3:F04"]').click();
  await page.reload();await page.locator('#onboarding-meeting').waitFor();
  assert.equal(await page.evaluate(()=>Office.locate(state.career,'player')),'3:F04');
  assert.equal(await page.evaluate(()=>state.career.onboarding.step),1);
  assert.equal(await page.locator('[data-onboarding="seat"][data-seat="3:F04"]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-office="seat"][data-desk="C01"]').click();
  assert.equal(await page.evaluate(()=>Office.locate(state.career,'player')),'3:C01');
  assert.equal(await page.evaluate(()=>state.career.office.seating.reserved.filter(k=>!state.career.office.assignments[k]).length),7);
  assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(state.career.office.assignments).filter(([,ref])=>ref!=='player'))),seating.fixed);
  await page.locator('[data-onboarding="next"]').click();
  await page.screenshot({path:path.join(out,'navigation.png')});
  await page.locator('.sidebar [data-page="calendar"]').click();
  assert.equal(await page.evaluate(()=>state.page),'office','unrelated highlighted controls cannot interrupt the meeting');
  await page.locator('[data-onboarding="next"]').click();
  await page.locator('[data-onboarding="next"]').click();
  await page.locator('.sidebar [data-page="projects"]').click();
  assert.equal(await page.evaluate(()=>state.career.onboarding.step),5);
  await page.reload();
  await page.locator('#onboarding-meeting').waitFor();
  assert.equal(await page.evaluate(()=>state.career.onboarding.step),5);
  assert.equal(await page.evaluate(()=>state.page),'projects');
  await page.screenshot({path:path.join(out,'project.png')});
  // Going back restores the previous page; the highlighted entrance remains a real button.
  await page.locator('[data-onboarding="prev"]').click();
  assert.equal(await page.evaluate(()=>state.page),'office');
  await walk();
  assert.equal(await page.locator('#onboarding-meeting').count(),0);
  assert.equal(await page.evaluate(()=>state.career.onboarding.status),'completed');
  assert.deepEqual(await page.evaluate(()=>({ap:state.career.ap,cash:state.career.cash,day:state.career.day,minute:state.career.officeClock.minute,trust:state.career.spine.boss.trust,pressure:state.career.spine.pressure,wellbeing:state.career.spine.wellbeing})),{...initial,ap:initial.ap-4},'guided real recruitment costs four AP without advancing time or settling salary');
  await page.locator('dialog.welcome-dialog[open]').waitFor();
  await page.locator('.wm-footer [data-welcome="leave"]').click();
  await page.reload();assert.equal(await page.locator('#onboarding-meeting').count(),0);
  assert.equal(await page.locator('.sidebar [data-page="team"]').count(),0);
  assert.equal(await page.locator('.sidebar button').filter({hasText:'家庭'}).count(),0);
  assert.equal(await page.locator('.sidebar nav [data-page="analytics"] + [data-page="title"]').count(),1);
  await page.locator('.sidebar nav [data-page="orgchart"]').click();
  await page.locator('[data-org="company-tab"][data-tab="team"]').click();
  assert.equal(await page.locator('.company-team-page').count(),1);
  assert.equal(await page.locator('.sidebar nav [data-page="orgchart"]').getAttribute('class'),'nav active ');
  await page.evaluate(async()=>{await Promise.all(document.getAnimations().map(a=>a.finished.catch(()=>{})));});
  await page.screenshot({path:path.join(out,'company-team.png')});
  await page.locator('[data-org="company-tab"][data-tab="intro"]').click();
  assert.equal(await page.locator('.company-team-page').count(),0);
  await page.locator('[data-org="company-tab"][data-tab="org"]').click();
  await page.locator('[data-org="members"]').first().click();
  assert.equal(await page.locator('.company-team-page').count(),1);
  // Old bookmarks and internal links to team still resolve into the company section.
  await page.evaluate(()=>{state.page='team';render();});
  assert.equal(await page.evaluate(()=>state.page),'orgchart');
  assert.equal(await page.locator('.company-team-page').count(),1);
  // Completed meetings have no replay entry; their state cannot be reset by the old public entry point.
  assert.equal(await page.locator('.om-replay, [data-onboarding="start"]').count(),0);
  await page.evaluate(()=>OnboardingMeeting.start());
  assert.equal(await page.locator('#onboarding-meeting').count(),0);
  // Legacy saves without onboarding load normally and never receive a replay prompt.
  await page.evaluate(()=>{delete state.career.onboarding;persistCareer();});await page.reload();
  assert.equal(await page.locator('#onboarding-meeting').count(),0);
  await page.evaluate(()=>OnboardingMeeting.start());
  assert.equal(await page.locator('#onboarding-meeting').count(),0);
  // Independently initialise a first meeting fixture at each phone width.
  const freshMeeting=async()=>{
   await page.evaluate(()=>{state.career=null;localStorage.clear();});await page.reload();
   await page.locator('[data-action="start-game"]').click();await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();
   await page.locator('#onboarding-meeting').waitFor();
  };
  const leaveWelcome=async()=>{await page.locator('dialog.welcome-dialog[open]').waitFor();await page.locator('.wm-footer [data-welcome="leave"]').click();};
  await page.setViewportSize({width:390,height:844});await freshMeeting();
  await page.screenshot({path:path.join(out,'mobile-welcome.png')});await walk();await leaveWelcome();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.setViewportSize({width:360,height:640});await freshMeeting();await walk();await leaveWelcome();
  await freshMeeting();await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>state.career.onboarding.status),'skipped');
  await page.reload();assert.equal(await page.locator('#onboarding-meeting').count(),0);
  // The historical invitation keeps its text, without inviting players to repeat the tutorial.
  await page.evaluate(()=>{state.page='messages';state.msgId=state.career.spine.messages.find(m=>/入职会议邀请/.test(m.subject)).id;render();});
  assert.equal(await page.locator('.ibx-read [data-onboarding="start"]').count(),0);
  assert.equal(await page.locator('.sidebarfoot, .org-sidebar-link').count(),0);
  await page.locator('.sidebar nav [data-page="title"]').click();
  assert.equal(await page.locator('[data-action="resume-game"]').count(),1);
  await page.locator('[data-action="resume-game"]').click();
  assert.equal(await page.evaluate(()=>state.page),'office');
  assert.equal(await page.locator('#onboarding-meeting').count(),0);
  assert.deepEqual(errors,[]);console.log(JSON.stringify({ok:true,screenshots:out}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
