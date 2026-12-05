const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../.shots/member-welcome');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.WELCOME_TEST_URL||'http://127.0.0.1:8765/dist/index.html');
  await page.locator('[data-action="start-game"]').click();await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();
  await page.locator('[data-onboarding="skip"]').click();
  assert.equal(await page.evaluate(()=>Office.locate(state.career,'player')),'3:C01','skipping still assigns a default seat');
  const seatedColleagues=await page.evaluate(()=>({...state.career.office.assignments}));
  const id=await page.evaluate(()=>{
   const p=people.find(p=>!p.orgEmployee&&p.state!=='已入职');
   p.name='马书航';p.state='待入职';p.offer={salary:210,joinDay:state.career.day+1};p.revealed=true;
   Spine.markRead(state.career);render();persistCareer();return p.id;
  });
  await page.locator('[data-action="career-end"]').click();await page.locator('[data-action="career-next"]').click();
  await page.locator('[data-action="career-advance-skip"]').click();await page.locator('[data-action="career-advance-continue"]').click();
  await page.locator('dialog.welcome-dialog[open]').waitFor();
  assert.equal(await page.evaluate(id=>state.career.activeWelcomeMember===id,id),true);
  const newcomerSeat=await page.evaluate(id=>Office.locate(state.career,'talent:'+id),id);
  assert.equal(await page.evaluate(k=>state.career.office.seating.reserved.includes(k),newcomerSeat),true,'real hire automatically seats the intern nearby');
  for(const [seat,ref] of Object.entries(seatedColleagues))assert.equal(await page.evaluate(k=>state.career.office.assignments[k],seat),ref);
  assert.equal(await page.evaluate(()=>state.career.officeClock.paused),true);
  await page.screenshot({path:path.join(out,'intro.png')});
  const initial=await page.evaluate(id=>{const p=people.find(p=>p.id===id);return {morale:p.mindset.morale,loyalty:p.mindset.loyalty,ap:state.career.ap,cash:state.career.cash,day:state.career.day,minute:state.career.officeClock.minute};},id);
  const bubble=page.locator('.wm-dialogue-bubble.wm-advance');
  const rect=await bubble.boundingBox();
  await bubble.click({position:{x:15,y:rect.height-15}});
  assert.equal(await page.evaluate(id=>state.career.memberMeetings[id].stage,id),1,'blank corner of the speech bubble continues');
  assert.equal(await page.evaluate(id=>people[id].mindset.morale,id),initial.morale,'continuing does not choose a reply');
  await page.locator('.wm-dialogue-bubble').click({position:{x:12,y:12}});
  assert.equal(await page.evaluate(id=>state.career.memberMeetings[id].stage,id),1,'choice dialogue does not advance by clicking its text');
  await page.locator('[data-welcome="choose"][data-option="0"]').click();
  assert.equal(await page.evaluate(id=>people[id].mindset.morale,id),initial.morale+8);
  await page.screenshot({path:path.join(out,'response.png')});
  await page.reload();await page.locator('dialog.welcome-dialog[open]').waitFor();
  assert.equal(await page.evaluate(id=>state.career.memberMeetings[id].stage,id),1);
  assert.equal(await page.locator('.wm-response').count(),1);
  await page.locator('[data-welcome="leave"]').last().click();
  assert.equal(await page.locator('dialog[open]').count(),0);
  await page.locator('.sidebar nav [data-page="orgchart"]').click();await page.locator('[data-org="company-tab"][data-tab="team"]').click();
  await page.locator(`.company-team-page [data-welcome="open"][data-member="${id}"]`).click();
  await page.locator('.wm-response [data-welcome="next"]').click();
  await page.screenshot({path:path.join(out,'choices.png')});
  await page.locator('[data-welcome="choose"][data-option="1"]').click();await page.locator('.wm-response [data-welcome="next"]').click();
  await page.locator('[data-welcome="choose"][data-option="0"]').click();await page.locator('.wm-response [data-welcome="next"]').click();
  await page.locator('.wm-summary').waitFor();
  assert.equal(await page.evaluate(id=>state.career.memberMeetings[id].status,id),'completed');
  const settled=await page.evaluate(id=>JSON.stringify({mindset:people[id].mindset,abilities:people[id].archetype.realAbilities,xp:people[id].development.xp}),id);
  assert.deepEqual(await page.evaluate(()=>({ap:state.career.ap,cash:state.career.cash,day:state.career.day,minute:state.career.officeClock.minute})),{ap:initial.ap,cash:initial.cash,day:initial.day,minute:initial.minute});
  await page.screenshot({path:path.join(out,'summary.png')});
  await page.locator('.wm-footer [data-welcome="leave"]').click();
  await page.reload();assert.equal(await page.locator('dialog[open]').count(),0);
  // Completed meetings are read-only, and messages retain a direct entry.
  await page.evaluate(id=>{state.page='messages';state.msgId=state.career.spine.messages.find(m=>m.memberMeetingId===id).id;render();},id);
  await page.locator(`.ibx-read [data-welcome="open"][data-member="${id}"]`).click();
  assert.equal(await page.locator('[data-welcome="choose"]').count(),0);
  assert.equal(await page.evaluate(id=>JSON.stringify({mindset:people[id].mindset,abilities:people[id].archetype.realAbilities,xp:people[id].development.xp}),id),settled);
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(out,'mobile-summary.png')});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.keyboard.press('Escape');assert.equal(await page.locator('dialog[open]').count(),0);
  // Several same-day joiners get independent meetings, leaving keeps progress pending.
  const pair=await page.evaluate(id=>{
   const arr=people.filter(p=>p.id!==id&&!p.orgEmployee).slice(0,2);
   for(const p of arr){p.state='已入职';p.offer={salary:200};p.joinedDay=state.career.day;Mindset.onJoin(state.career,p);Spine.onMemberJoined(state.career,p,people);}
   render();return arr.map(p=>p.id);
  },id);
  assert.equal(await page.evaluate(()=>state.career.activeWelcomeMember),pair[0]);
  await page.setViewportSize({width:360,height:640});
  await page.locator('.wm-dialogue-bubble.wm-advance').focus();await page.keyboard.press('Enter');
  await page.screenshot({path:path.join(out,'mobile-choices.png')});
  const bounds=await page.locator('dialog[open]').boundingBox();assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=360&&bounds.y+bounds.height<=640);
  await page.locator('[data-welcome="choose"][data-option="2"]').click();
  await page.locator('.wm-footer [data-welcome="leave"]').click();
  assert.equal(await page.evaluate(()=>state.career.activeWelcomeMember),pair[1]);
  await page.locator('.wm-footer [data-welcome="leave"]').click();
  await page.reload();assert.equal(await page.locator('dialog[open]').count(),0);
  assert.deepEqual(errors,[]);console.log(JSON.stringify({ok:true,screenshots:out}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
