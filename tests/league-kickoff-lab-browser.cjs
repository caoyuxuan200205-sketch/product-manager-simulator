const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'}),errors=[],missing=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)missing.push(r.url());});
  await require('./local-game-route.cjs')(page);
  await page.addInitScript(()=>{localStorage.setItem('lab-formal-sentinel','formal-save-untouched');});
  await page.goto('http://127.0.0.1:8765/dist/league-kickoff-lab.html');
  await page.waitForFunction(()=>window.KickoffLab,{timeout:20000});
  const original=await page.evaluate(()=>JSON.stringify({...localStorage}));
  assert.equal(await page.locator('#lab-clock').innerText(),'14:58');
  assert.equal(await page.evaluate(()=>CareerCombat.roster(state.career,people).every(({person})=>!Project.levelStatus(person).capped&&Object.entries(person.archetype.realAbilities).every(([k,v])=>v<=person.development.caps[k]))),true);
  await page.evaluate(()=>{const p=people[0];state.career.labGrowthVersion=1;p.archetype.realAbilities={product:70,ai:70,data:70,execution:70};p.development.caps={product:55,ai:55,data:55,execution:55};p.development.levelXp=3;p.development.totalXp=3;p.development.xp={product:3,ai:0,data:0,execution:0};persistCareer();});
  await page.reload();await page.waitForFunction(()=>window.KickoffLab);assert.equal(await page.evaluate(()=>Project.levelStatus(people[0]).capped),false);assert.equal(await page.evaluate(()=>people[0].development.totalXp),3);await page.locator('[data-lab="reset"]').click();
  await page.locator('[data-lab="early"]').click();assert.match(await page.locator('#toast').innerText(),/15:00/);assert.equal(await page.evaluate(()=>CareerCombat.active(state.career)),null);
  fs.mkdirSync('.shots/league-kickoff-lab',{recursive:true});
  await page.screenshot({path:'.shots/league-kickoff-lab/dashboard.png'});
  for(const [width,height] of [[390,844],[844,390],[1440,900]]){await page.setViewportSize({width,height});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight));}
  await page.locator('[data-lab="automatic"]').click();await page.locator('#formal-combat-host').waitFor({timeout:12000});await page.evaluate(()=>{if(CombatTutorial.active())CombatTutorial.dismiss();});
  assert.equal(await page.evaluate(()=>Career.clock(state.career).minute),900);assert.equal(await page.evaluate(()=>KickoffLab.status().autoCount),1);assert.equal(await page.evaluate(()=>CareerCombat.active(state.career)),null);
  await page.screenshot({path:'.shots/league-kickoff-lab/automatic.png'});
  await page.locator('[data-cb="exit"]').click();await page.reload();await page.waitForFunction(()=>window.KickoffLab);await page.waitForTimeout(400);assert.equal(await page.locator('#formal-combat-host').count(),0);assert.equal(await page.evaluate(()=>KickoffLab.status().autoCount),1);
  await page.locator('[data-lab="meeting"]').click();assert.equal(await page.locator('#lab-meeting').getAttribute('open'),'');await page.waitForTimeout(400);assert.equal(await page.locator('#formal-combat-host').count(),0);
  await page.locator('[data-lab="end-meeting"]').click();await page.locator('#formal-combat-host').waitFor();await page.evaluate(()=>{if(CombatTutorial.active())CombatTutorial.dismiss();});assert.equal(await page.evaluate(()=>KickoffLab.status().autoCount),1);
  await page.locator('[data-cb="exit"]').click();await page.locator('[data-lab="late-load"]').click();await page.locator('#formal-combat-host').waitFor();await page.evaluate(()=>{if(CombatTutorial.active())CombatTutorial.dismiss();});assert.equal(await page.evaluate(()=>Career.clock(state.career).minute),905);
  assert.equal(await page.locator('[data-cb-member]:checked').count(),3);await page.locator('[data-cb="league"]').click();
  assert.equal(await page.evaluate(()=>CareerCombat.active(state.career).fighters.length),6);assert.equal(await page.evaluate(()=>CareerCombat.active(state.career).manaVersion),1);
  await page.waitForTimeout(1000);await page.screenshot({path:'.shots/league-kickoff-lab/battle.png'});
  await page.locator('[data-cb="skill"][data-skill="strike"]').click();await page.locator('.fighter.enemy.targetable').first().click();await page.waitForFunction(()=>CareerCombat.active(state.career).actionCount>=2);
  const saved=await page.evaluate(()=>({id:CareerCombat.active(state.career).id,count:CareerCombat.active(state.career).actionCount}));await page.reload();await page.waitForFunction(()=>window.KickoffLab);assert.deepEqual(await page.evaluate(()=>({id:CareerCombat.active(state.career).id,count:CareerCombat.active(state.career).actionCount})),saved);
  assert.equal(await page.evaluate(()=>JSON.stringify({...localStorage})),original);assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log('PASS isolated matchday browser: before-time gate, 3 viewports, exact 15:00 auto entry, close/reload no repeat, meeting deferral, 15:05 reload, real 6-fighter mana battle/action/resume, formal localStorage untouched.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
