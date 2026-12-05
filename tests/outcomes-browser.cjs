const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../.shots/outcomes');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:"block"}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.abort());await require('./local-game-route.cjs')(page);
 await page.goto('http://127.0.0.1:8765/dist/index.html');await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:60000});await page.locator('#game-loading').waitFor({state:'detached'});
 await page.locator('[data-action="start-game"]').click();await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
 // Disposable test career. Set up earned work, then invoke the same handlers as the UI.
 await page.evaluate(()=>{OfficeMessages.tick=()=>{};document.querySelector('#modal').close();const c=state.career;c.cash=18000;c.ap=c.maxAp;Career.clock(c).paused=true;Career.clock(c).minute=1020;for(const m of c.spine.messages)if(m.kind==='decision'&&m.resolved===null)m.resolved=0;
  const p=people.find(p=>!p.orgEmployee);p.state='已入职';p.offer={salary:100};p.joinedDay=c.day;p.name='林悦';Project.ensure(c,people);window.demoMember=p.id;
  for(const k of Object.keys(p.archetype.realAbilities)){p.archetype.realAbilities[k]=59;p.development.caps[k]=90;p.development.xp[k]=9;}
  p.development.level=1;p.development.levelXp=7;p.development.totalXp=7;p.development.xp={product:7,ai:0,data:0,execution:0};
  Project.start(c,people,'feedback');const pr=c.project;pr.name='用户体验优化 · 反馈闭环';pr.tasks.forEach(t=>{t.status='已验收';t.finalQuality=88;t.participants=[p.id];t.guidance=15;});
  const t=pr.tasks[0];t.status='待验收';t.progress=t.effort;t.contributed=t.effort;t.qualityTotal=t.effort*88;
  state.page='office';OfficeUI.showFloor(3);render();for(const a of OfficeActor.entries())a.routine.restoreAtWork();window.reviewTaskId=t.id;
 });
 await page.evaluate(()=>handleProjectAction('project-review',{taskId:reviewTaskId}));await page.locator('.outcome-dialog[open]').waitFor();assert.match(await page.locator('.outcome-growth').innerText(),/59 →/);
 const reviewCash=await page.evaluate(()=>state.career.cash);await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>state.career.cash),reviewCash);
 await page.evaluate(()=>{handleProjectAction('project-finish',{});document.getElementById('toast').classList.remove('show');});await page.locator('.outcome-dialog[open]').waitFor();assert.match(await page.locator('.outcome-gains').innerText(),/2,120/);
 const paid=await page.evaluate(()=>state.career.cash);await page.screenshot({path:path.join(out,'delivery-desktop.png')});
 async function geometry(){const r=await page.locator('#modal').evaluate(el=>{const b=el.getBoundingClientRect(),f=el.querySelector('.outcome-footer').getBoundingClientRect(),h=document.querySelector('.topbar').getBoundingClientRect(),clock=document.querySelector('.office-map-footer').getBoundingClientRect();return {top:b.top,bottom:b.bottom,left:b.left,right:b.right,footer:f.bottom,height:innerHeight,width:innerWidth,hud:h.bottom,clock:clock.top,scroll:document.documentElement.scrollHeight};});assert.ok(r.left>=0&&r.right<=r.width+1&&r.bottom<=r.height+1&&r.top>=r.hud&&r.bottom<=r.clock+1&&r.footer<=r.bottom+1&&r.scroll<=r.height+1,JSON.stringify(r));}
 for(const size of [{width:1440,height:900},{width:1366,height:768},{width:390,height:844},{width:360,height:640},{width:844,height:390}]){await page.setViewportSize(size);await page.waitForTimeout(180);await geometry();await page.screenshot({path:path.join(out,`delivery-${size.width}x${size.height}.png`)});}
 await page.locator('.outcome-continue').click();assert.equal(await page.evaluate(()=>state.career.cash),paid);assert.equal(await page.evaluate(()=>{try{Project.finish(state.career,people);return false;}catch{return true;}}),true);
 await page.setViewportSize({width:1440,height:900});
 const openingCash=await page.evaluate(()=>state.career.dailyBaseline.cash);
 await page.evaluate(()=>{const c=state.career;document.querySelector('#modal').close();for(const m of c.spine.messages)if(m.kind==='decision'&&m.resolved===null)m.resolved=0;Project.start(c,people,'metrics');const t=c.project.tasks[0],p=people[demoMember];t.status='进行中';t.progress=t.effort-20;t.contributed=t.progress;t.qualityTotal=t.progress*88;t.participants=[p.id];t.seats[0].unlocked=true;t.seats[0].assignee=p.id;for(const k of Object.keys(p.development.xp))p.development.xp[k]=9;render();handleCareerAction('career-next',{});});
 await page.locator('.daily-outcome').waitFor();await page.evaluate(()=>{OfficeUI.showFloor(3);render();renderDayAdvance();});const cashBeforeAnimation=await page.evaluate(()=>state.career.cash);
 assert.equal(await page.locator('.daily-outcome').getAttribute('data-revealing'),'true');
 await page.waitForTimeout(400);
 const counting=await page.locator('.daily-metric.cash .daily-count').evaluate(el=>({target:Number(el.dataset.numberValue),shown:Number(el.querySelector('.daily-number-value').textContent.replace(/[^0-9.-]/g,''))}));
 assert(counting.shown>0&&counting.shown<counting.target,JSON.stringify(counting));
 await page.waitForFunction(()=>!document.querySelector('.daily-outcome')?.dataset.revealing);
 assert.equal(await page.evaluate(()=>state.career.cash),cashBeforeAnimation);
 const metrics=await page.locator('.daily-metric').allInnerTexts();assert.equal(metrics.length,3);assert.match(metrics[0],/今日金钱变化/);assert.match(metrics[1],/今日产品用户数变化/);assert.match(metrics[2],/已上线产品数/);
 assert.equal(await page.locator('.daily-outcome .daily-paper-frame').count(),1);
 const day=await page.evaluate(()=>state.career.day),settledCash=await page.evaluate(()=>state.career.cash);
 assert.equal(await page.evaluate(()=>state.dayAdvance.digest.cash),settledCash-openingCash);
 assert.deepEqual(await page.evaluate(()=>({day:state.career.dailyBaseline.day,cash:state.career.dailyBaseline.cash})),{day,cash:settledCash});
 const totals=await page.evaluate(()=>{const a={id:'a',latestLaunch:{users:90},dailyStats:[{totalUsers:110}]},b={id:'b',latestLaunch:{users:50}};const c={day:3,cash:950,products:[a,b],product:b};return OutcomeUI.daily(c,[],{cash:900,users:{a:100}},[],{day:2,cash:1000,users:{a:90}});});
 assert.deepEqual({cash:totals.cash,users:totals.users,products:totals.products},{cash:-50,users:70,products:2});
 for(const size of [{width:1440,height:900},{width:1366,height:768},{width:390,height:844},{width:360,height:640},{width:844,height:390}]){await page.setViewportSize(size);await page.waitForTimeout(180);await geometry();await page.screenshot({path:path.join(out,`daily-${size.width}x${size.height}.png`)});const layout=await page.evaluate(()=>{const el=document.querySelector('#modal'),rect=el.getBoundingClientRect(),area=document.querySelector('.daily-outcome .outcome-scroll').getBoundingClientRect(),hud=document.querySelector('.topbar')?.getBoundingClientRect();let top=Math.max(12,(hud?.bottom||0)+10),bottom=innerHeight-12;for(const selector of ['.office-map-footer','.office-life']){const r=document.querySelector(selector)?.getBoundingClientRect();if(r&&r.height&&r.top>top)bottom=Math.min(bottom,r.top-10);}const side=document.querySelector('.sidebar')?.getBoundingClientRect(),left=side?.right||0,targetX=innerWidth-left>=rect.width+24?(left+innerWidth)/2:innerWidth/2,actualX=(rect.left+rect.right)/2,actualY=(rect.top+rect.bottom)/2,targetY=(top+bottom)/2,css=getComputedStyle(el);return {centered:Math.abs(actualY-targetY)<2&&Math.abs(actualX-targetX)<2,actualX,targetX,actualY,targetY,centerVar:css.getPropertyValue('--outcome-center-y'),top:css.top,transform:css.transform,visible:[...document.querySelectorAll('.daily-metric strong')].every(node=>{const r=node.getBoundingClientRect();return r.top>=area.top-1&&r.bottom<=area.bottom+1;})};});assert(layout.centered,`daily dialog not centered at ${size.width}x${size.height}: ${JSON.stringify(layout)}`);assert(layout.visible,`daily metrics clipped at ${size.width}x${size.height}`);}
 await page.setViewportSize({width:1440,height:900});await page.locator('.outcome-ledger summary').click();assert.ok(await page.locator('.outcome-ledger').getAttribute('open')!==null);await geometry();await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>state.dayAdvance),null);assert.equal(await page.evaluate(()=>state.career.day),day);assert.equal(await page.evaluate(()=>state.career.cash),settledCash);
 await page.reload();await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:60000});assert.equal(await page.evaluate(()=>state.career.cash),settledCash);assert.equal(await page.locator('.outcome-dialog[open]').count(),0);assert.deepEqual(errors,[]);
 // Advance real days, then revisit archived reports without changing gameplay state.
 for(let i=0;i<3;i++){
  await page.evaluate(()=>{const c=state.career;for(const m of c.spine.messages)if(m.kind==='decision'&&m.resolved==null)m.resolved=0;document.querySelector('#modal').close();handleCareerAction('career-next',{});});
  await page.locator('.daily-outcome').waitFor();
  if(i<2)await page.locator('[data-action="career-advance-continue"]').click();
 }
 const archive=await page.evaluate(()=>structuredClone(state.career.dailyOutcomes));
 assert.deepEqual(archive.map(r=>r.fromDay),[2,3,4]);
 const current=await page.evaluate(()=>({day:state.career.day,cash:state.career.cash}));
 await page.locator('[data-action="career-advance-history"][data-report-day="2"]').click();
 assert.match(await page.locator('.daily-outcome h2').innerText(),/第 2 天结算/);
 assert.equal(await page.locator('.daily-history [aria-pressed="true"]').getAttribute('data-report-day'),'2');
 assert.deepEqual(await page.evaluate(()=>({day:state.career.day,cash:state.career.cash})),current);
 assert.deepEqual(await page.evaluate(()=>state.career.dailyOutcomes),archive);
 await page.waitForFunction(()=>!document.querySelector('.daily-outcome')?.dataset.revealing);
 await page.screenshot({path:path.join(out,'daily-history.png')});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.locator('[data-action="career-advance-history"][data-report-day="4"]').click();
 assert.match(await page.locator('[data-action="career-advance-continue"]').innerText(),/第 5 天/);
 assert.equal(await page.locator('.daily-outcome').getAttribute('data-revealing'),null);
 const finalCash=await page.locator('.daily-metric.cash .daily-number-value').innerText();
 assert.equal(finalCash,await page.locator('.daily-metric.cash strong').getAttribute('aria-label'));
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.locator('[data-action="career-advance-continue"]').click();
 await page.reload();await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:60000});
 assert.deepEqual(await page.evaluate(()=>state.career.dailyOutcomes),archive);
 assert.deepEqual(await page.evaluate(()=>({day:state.career.day,cash:state.career.cash})),current);
 assert.deepEqual(errors,[]);
 console.log('PASS: real review/finish/day handlers, growth, exact cash, no repeated payout, reload, keyboard continuation, ledger, 5 viewports and safe clock area.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});


