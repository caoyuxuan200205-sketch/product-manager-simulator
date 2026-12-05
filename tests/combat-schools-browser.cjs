const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 const page=await browser.newPage({viewport:{width:1366,height:768},serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));await require('./local-game-route.cjs')(page);
 await page.goto('http://127.0.0.1:8765/'+(process.env.GAME_SCHOOLS_RELEASE==='1'?'outputs/game-release':'dist')+'/league-kickoff-lab.html');await page.waitForFunction(()=>window.KickoffLab&&window.CombatSchools);
 await page.evaluate(()=>{CareerCombat.ensure(state.career).tutorial={version:1,status:'skipped'};CombatUI.open(true);});
 const click=action=>page.locator('[data-cb="'+action+'"]').click(),loadout=()=>page.locator('[data-cb-slot="-1"] [data-cb="loadout"]').click();
 await loadout();assert.equal(await page.locator('.cb-loadout>button').count(),8);assert.match(await page.locator('.cb-sheet').innerText(),/那艺娜系.*已学 4\/8/);
 await click('schools');assert.equal(await page.locator('[data-cb="select-school"]').count(),5);await page.locator('[data-school="zhenhuan"]').click();assert.match(await page.locator('.cb-sheet').innerText(),/滴血认亲/);
 await click('close');assert.equal(await page.evaluate(()=>state.career.combat.schools.player),'nayina');
 await loadout();await click('schools');await page.locator('[data-school="zhenhuan"]').click();await click('save-school');assert.match(await page.locator('.cb-sheet').innerText(),/甄嬛传系/);assert.equal(await page.locator('.cb-loadout>button').count(),8);
 await click('close');await page.evaluate(()=>{const l=CareerCombat.learn(state.career,people,'player');l.matches=15;CareerCombat.learn(state.career,people,'player');persistCareer();render();});
 await loadout();await click('school-skills');assert.equal(await page.locator('.cb-loadout>button').count(),10);assert.equal(await page.locator('.cb-loadout>button[aria-pressed=true]').count(),4);
 const before=await page.evaluate(()=>[...CareerCombat.learn(state.career,people,'player').schoolChoices]);await page.locator('[data-cb="select-school-skill"][data-skill="'+before[0]+'"]').click();assert.equal(await page.locator('[data-cb="save-school-skills"]').isDisabled(),true);await page.locator('[data-cb="select-school-skill"][data-skill="school_chorus"]').click();await click('save-school-skills');
 assert.equal(await page.locator('.cb-loadout>button').count(),8);assert.match(await page.locator('.cb-sheet').innerText(),/已学 8\/8/);assert.equal(await page.locator('.cb-loadout>button[aria-pressed=true]').count(),4);
 fs.mkdirSync('.shots/combat-schools',{recursive:true});
 for(const [width,height] of [[1366,768],[390,844],[844,390]]){await page.setViewportSize({width,height});await page.screenshot({path:'.shots/combat-schools/loadout-'+width+'x'+height+'.png'});const box=await page.locator('.cb-sheet').boundingBox(),save=await page.locator('[data-cb="save-loadout"]').boundingBox();assert.ok(box.x>=0&&box.y>=0&&box.y+box.height<=height+1);assert.ok(save.y>=0&&save.y+save.height<=height+1);}
 await click('save-loadout');await page.reload();await page.waitForFunction(()=>window.KickoffLab);assert.equal(await page.evaluate(()=>state.career.combat.schools.player),'zhenhuan');assert.ok(await page.evaluate(()=>CareerCombat.learn(state.career,people,'player').schoolChoices.includes('school_chorus')));
 await page.setViewportSize({width:1366,height:768});await page.evaluate(()=>{Career.clock(state.career).minute=900;persistCareer();render();});await click('league');assert.ok(await page.evaluate(()=>CareerCombat.active(state.career).fighters.every(f=>f.school)));assert.equal(await page.locator('.arena').count(),1);assert.deepEqual(errors,[]);
 console.log('PASS schools: existing eight-card layout, five-school preview/cancel/confirm, validated reselection, desktop/mobile/landscape panel bounds, save reload, shared-school actual league battle.');
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
