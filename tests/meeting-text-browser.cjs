const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../.shots/meeting-text');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000},serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await require('./local-game-route.cjs')(page);
  await page.goto('http://127.0.0.1:8765/dist/index.html');await page.waitForFunction(()=>GameLoader.status.phase==='ready');await page.locator('#game-loading').waitFor({state:'detached'});
  await page.locator('[data-action="start-game"]').click();await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();
  await page.locator('#onboarding-meeting').waitFor();
  const state=()=>page.evaluate(()=>({ap:state.career.ap,cash:state.career.cash,day:state.career.day,minute:state.career.officeClock.minute,step:state.career.onboarding.step}));
  const initial=await state();
  const ink=page.locator('#om-copy > p .meeting-text-ink');await ink.waitFor();
  const full=await page.locator('#om-copy > p .meeting-text-layout').textContent();
  const partial=await ink.textContent();assert.ok(partial.length<full.length);
  await page.waitForFunction(count=>(document.querySelector('#om-copy > p .meeting-text-ink')?.textContent.length||0)>count,partial.length,{timeout:1500});
  assert.equal(await ink.getAttribute('aria-hidden'),'true');
  await page.screenshot({path:path.join(out,'onboarding-partial.png')});
  // Full-copy layout and partial-copy layout have identical panels and controls.
  async function motion(value){await page.emulateMedia({reducedMotion:value});if(value==='reduce')await page.waitForFunction(()=>!document.querySelector('.meeting-text-ink'));}
  async function geometry(){await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));return page.locator('.om-card,.om-card button').evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height];}));}
  const during=await geometry();await motion('reduce');assert.equal(await ink.count(),0);assert.equal(await page.locator('#om-copy > p').first().textContent(),full);assert.deepEqual(await geometry(),during);
  assert.deepEqual(await state(),initial);
  await motion('no-preference');
  // Advancing retains the original one-click behavior while the text is typing.
  await page.locator('[data-onboarding="next"]').click();assert.equal((await state()).step,1);
  assert.equal(await page.locator('[data-onboarding="next"]').isDisabled(),true);
  await page.locator('[data-onboarding="seat"][data-seat="3:F04"]').click();assert.equal((await state()).step,1);
  await page.locator('[data-onboarding="next"]').click();assert.equal((await state()).step,2);
  for(const [width,height] of [[1440,1000],[1366,768],[390,844],[360,640],[844,390]]){
   await page.setViewportSize({width,height});await motion('reduce');
   const before=await geometry();await motion('no-preference');
   await page.locator('#om-copy > p').first().evaluate(el=>MeetingUI.revealText(el,{},'layout'));
   assert.deepEqual(await geometry(),before);
   await page.screenshot({path:path.join(out,`typing-${width}x${height}.png`)});
   await motion('reduce');assert.deepEqual(await geometry(),before);
  }
  await page.setViewportSize({width:1440,height:1000});await motion('no-preference');
  // Use a controlled browser clock to check real punctuation pauses and completion.
  await page.clock.install();
  await page.evaluate(()=>{const p=document.createElement('p');p.id='cadence-proof';p.textContent='甲，乙。丙';document.querySelector('#om-copy').append(p);MeetingUI.revealText(p,{},'cadence');});
  const cadence=page.locator('#cadence-proof .meeting-text-ink');
  await page.clock.runFor(128);assert.equal(await cadence.textContent(),'甲，');
  await page.clock.runFor(48);assert.equal(await cadence.textContent(),'甲，');
  await page.clock.runFor(80);assert.equal(await cadence.textContent(),'甲，乙。');
  await page.clock.runFor(128);assert.equal(await cadence.textContent(),'甲，乙。');
  await page.clock.runFor(96);assert.equal(await cadence.count(),0);assert.equal(await page.locator('#cadence-proof').textContent(),'甲，乙。丙');
  await page.locator('#cadence-proof').evaluate(el=>el.remove());await page.clock.resume();
  // New-member meetings use the same reveal, without delaying or changing choices.
  await page.locator('[data-onboarding="skip"]').click();
  const id=await page.evaluate(()=>{const p=people.find(p=>!p.orgEmployee&&p.state!=='已入职');p.state='已入职';p.offer={salary:200};p.joinedDay=state.career.day;Mindset.onJoin(state.career,p);Spine.onMemberJoined(state.career,p,people);render();return p.id;});
  await page.locator('dialog.welcome-dialog[open]').waitFor();assert.equal(await page.locator('.welcome-dialog .meeting-text-ink').count(),1);
  await page.locator('.wm-dialogue-bubble.wm-advance').click();assert.equal(await page.evaluate(id=>state.career.memberMeetings[id].stage,id),1);
  await page.locator('[data-welcome="choose"][data-option="0"]').click();assert.equal(await page.locator('.wm-response .meeting-text-ink').count(),1);
  const settled=await page.evaluate(id=>JSON.stringify({results:state.career.memberMeetings[id].results,mindset:people[id].mindset,ap:state.career.ap,cash:state.career.cash}),id);
  await motion('reduce');assert.equal(await page.locator('.meeting-text-ink').count(),0);
  assert.equal(await page.evaluate(id=>JSON.stringify({results:state.career.memberMeetings[id].results,mindset:people[id].mindset,ap:state.career.ap,cash:state.career.cash}),id),settled);
  await page.screenshot({path:path.join(out,'member-response.png')});
  await page.locator('.wm-close[data-welcome="leave"]').click();await page.waitForTimeout(50);assert.deepEqual(errors,[]);
  console.log('PASS: gradual text, comma/sentence pauses, stable layout at five sizes, original navigation/choices, unchanged settlement, reduced motion, safe teardown');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
