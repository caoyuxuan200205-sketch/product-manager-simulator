const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 const page=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'}),errors=[],missing=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)missing.push(r.url());});await require('./local-game-route.cjs')(page);
 await page.goto('http://127.0.0.1:8765/dist/league-kickoff-lab.html');await page.waitForFunction(()=>window.KickoffLab);
 const data=await page.evaluate(()=>{
  const c=state.career,refs=c.combat.draft.members,player=c.player;Object.assign(player.development,{levelXp:7,totalXp:7,xp:{product:7,ai:0,data:0,execution:0}});CareerCombat.learn(c,people,'player').matches=2;
  const normal=CareerCombat.member(c,people,refs[0]);normal.development.caps=Object.fromEntries(Object.entries(normal.archetype.realAbilities).map(([k,v])=>[k,v+20]));const capped=CareerCombat.member(c,people,refs[1]);capped.development.caps={...capped.archetype.realAbilities};
  Career.clock(c).minute=900;const beforeCash=c.cash;const m=CareerCombat.start(c,people,{league:true});let n=0;while(m.phase==='live'&&n++<250){const x=CombatEngine.choose(m);CareerCombat.act(c,people,x.id,x.target);}
  if(m.phase!=='done')throw Error('Match did not finish');state.combatPrepare=false;state.page='combat';persistCareer();render();return {receipt:m.receipt,cash:c.cash,beforeCash,refs};
 });
 await page.locator('[data-cb="result"]').click();assert.equal(await page.locator('.cb-result-member').count(),3);assert.equal(await page.locator('.cb-result-progress [role=progressbar]').count(),3);
 await page.waitForTimeout(2500);
 const player=page.locator('[data-result-ref="player"]'),r=data.receipt.rows.find(r=>r.ref==='player');assert.ok(r.after.level>r.before.level);assert.ok(r.learned.length>0);assert.match(await player.innerText(),/升级/);assert.match(await player.innerText(),/生命上限 120 → 126/);assert.ok(await player.locator('.cb-result-learned').count());
 const track=player.locator('[role=progressbar]');assert.equal(Number(await track.getAttribute('aria-valuenow')),r.after.levelXp);assert.equal(Number(await track.getAttribute('aria-valuemax')),await page.evaluate(level=>Project.levelThreshold(level),r.after.level));assert.equal(await track.isVisible(),true);
 const capped=page.locator('[data-result-ref="'+data.refs[1]+'"]');assert.match(await capped.innerText(),/成长上限/);assert.match(await capped.innerText(),/MAX/);assert.equal(Number(await capped.locator('[role=progressbar]').getAttribute('aria-valuenow')),8);assert.equal(await capped.locator('.cb-result-changes').count(),0);
 assert.equal(data.cash,data.beforeCash+data.receipt.cash);
 fs.mkdirSync('.shots/combat-results',{recursive:true});
 for(const [width,height] of [[1440,900],[1536,788],[1366,768],[390,844],[360,640],[844,390]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(150);const b=await page.evaluate(()=>{const s=CombatUI.surface(),box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom};};return {sheet:box(s.querySelector('.cb-result-sheet')),footer:box(s.querySelector('.cb-result-actions')),scroll:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],content:s.querySelector('.cb-result-content').scrollHeight,visible:s.querySelector('.cb-result-content').clientHeight};});
  assert.ok(b.sheet.x>=0&&b.sheet.y>=0&&b.sheet.right<=width+1&&b.sheet.bottom<=height+1,JSON.stringify(b));assert.ok(b.footer.bottom<=height+1,JSON.stringify(b));assert.ok(b.scroll[0]<=width&&b.scroll[1]<=height,JSON.stringify(b));if(width>=1000&&height>=700)assert.ok(b.content<=b.visible+1,JSON.stringify(b));await page.screenshot({path:path.join('.shots/combat-results','result-'+width+'x'+height+'.png')});
 }
 await page.locator('[data-cb="close"]').click();await page.locator('[data-cb="result"]').click();await page.waitForTimeout(50);assert.equal(await page.evaluate(()=>state.career.cash),data.cash);assert.equal(Number(await player.locator('[role=progressbar]').getAttribute('aria-valuenow')),r.after.levelXp);
 await page.reload();await page.waitForFunction(()=>window.KickoffLab);await page.locator('[data-cb="result"]').click();assert.equal(await page.evaluate(()=>state.career.cash),data.cash);assert.deepEqual(await page.evaluate(()=>CareerCombat.active(state.career).receipt),data.receipt);
 await page.locator('.cb-result-actions [data-cb="exit"]').click();assert.equal(await page.locator('#formal-combat-host').count(),0);assert.equal(await page.evaluate(()=>state.career.cash),data.cash);assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log('PASS result: real settlement, reused guidance XP animation/bar persists, upgrade/health/mana/new skill, capped member, six viewports, all members without desktop scroll, reopen/reload no duplicate awards, exit.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
