const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve('.shots/intern-rarity');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000},serviceWorkers:'block',reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>r.abort());await require('./local-game-route.cjs')(page);
  async function ready(){await page.waitForFunction(()=>['ready','error'].includes(window.GameLoader?.status.phase),null,{timeout:90000});assert.equal(await page.evaluate(()=>GameLoader.status.phase),'ready',JSON.stringify(await page.evaluate(()=>GameLoader.status)));await page.waitForFunction(()=>GameLoader.status.presented);}
  await page.goto('http://127.0.0.1:8765/dist/index.html');await ready();
  // Start the isolated career fixture directly. Purchase has its own browser coverage.
  await page.evaluate(()=>careerStart());await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
  const data=await page.evaluate(()=>{
   OfficeMessages.tick=()=>{};LeadershipCallsUI.tick=()=>{};OfficeMessages.close();document.getElementById('modal').close();
   const c=state.career;delete c.activeMeeting;Career.clockPause(c);Spine.markRead(c);for(const m of c.spine.messages)if(m.officeNotice)m.officeNotice.shown=true;
   c.prestige.score=100;
   state.page='interns';render();
   const odds=document.querySelector('[data-recruit-odds="hr"]').textContent;
   if(!odds.includes('紫卡 18%')||!odds.includes('金卡 4.5%'))throw Error(odds);
   const random=Math.random,rolls=[0,.99,0,.85,0,0,0];
   try{Math.random=()=>rolls.shift()??.5;handleCareerAction('career-recruit',{channelId:'hr'});}
   finally{Math.random=random;}
   return state.recruitReveal.ids.map(id=>({personId:id,name:people[id].name,...InternPool.rarityOf(people[id])}));
  });
  assert.equal(new Set(data.map(p=>p.id)).size,4,'the actual recruitment path draws all four tiers in this controlled batch');
  const dialog=page.locator('#modal'),card=dialog.locator('.recruit-flip-card.single');
  const colors=[],backs=[];
  for(const [i,person] of data.entries()){
   await card.waitFor();assert.equal(await card.getAttribute('data-rarity'),null);
   assert.match(await card.getAttribute('class'),/is-current/);assert.equal(await card.locator('.talent-rarity-badge').count(),0);assert.equal(await dialog.locator('[data-rarity]').count(),0);
   assert.equal(await card.locator('.recruit-card-identity').count(),0,'identity stays hidden on the back');
   const back=await dialog.boundingBox();
   backs.push(await card.evaluate(el=>{const css=getComputedStyle(el),back=getComputedStyle(el.querySelector('.recruit-flip-back'));return [css.borderTopColor,css.backgroundImage,css.boxShadow,back.backgroundImage];}));
   assert.ok(await card.locator('.recruit-flip-back').evaluate(el=>getComputedStyle(el).backgroundImage.includes('rgb(16, 43, 98)')),'original blue card back is preserved');
   await page.screenshot({path:path.join(out,`${person.id}-back.png`)});
   await card.click();await dialog.locator('.recruit-card-identity').waitFor();
   assert.match(await card.getAttribute('class'),/is-open/);assert.equal(await card.getAttribute('data-rarity'),person.id);assert.match(await card.innerText(),new RegExp(person.name));
   assert.equal(await card.locator('.talent-rarity-badge:visible').innerText(),person.label);
   const front=await dialog.boundingBox();assert.ok(Math.abs(front.height-back.height)<=1,'flipping preserves dialog height');
   colors.push(await card.evaluate(el=>getComputedStyle(el).borderTopColor));
   await page.screenshot({path:path.join(out,`${person.id}-front.png`)});
   await dialog.locator('footer button[data-action="career-reveal-next"]').click();
  }
  assert.equal(new Set(backs.map(b=>JSON.stringify(b))).size,1,'all sealed tiers share identical neutral materials');
  assert.equal(new Set(colors).size,4,'every rarity has a distinct edge color');
  const summary=dialog.locator('.recruit-summary-card');assert.equal(await summary.count(),4);
  for(const p of data)assert.equal(await dialog.locator(`.recruit-summary-card[data-rarity="${p.id}"]`).count(),1);
  await page.screenshot({path:path.join(out,'four-rarities.png')});
  await dialog.locator('.recruit-summary').screenshot({path:path.join(out,'rarity-cards.png')});
  for(const size of [{width:390,height:844},{width:360,height:640},{width:844,height:390}]){
   await page.setViewportSize(size);await page.waitForTimeout(100);const b=await dialog.boundingBox();assert.ok(b.x>=0&&b.y>=0&&b.x+b.width<=size.width+1&&b.y+b.height<=size.height+1,JSON.stringify({size,b}));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.documentElement.scrollHeight<=innerHeight+1));
   await page.screenshot({path:path.join(out,`summary-${size.width}x${size.height}.png`)});
  }
  await dialog.locator('footer button[data-action="career-reveal-next"]').click();await page.setViewportSize({width:1440,height:1000});
  await page.evaluate(()=>{state.page='interns';render();});
  for(const p of data)assert.equal(await page.locator(`.candidate[data-person="${p.personId}"]`).getAttribute('data-rarity'),p.id);
  for(const p of data){
   await page.locator(`.candidate[data-person="${p.personId}"]`).click();
   const edge=colors[data.indexOf(p)];
   assert.notEqual(await page.locator(`.candidate[data-person="${p.personId}"]`).evaluate(el=>getComputedStyle(el).borderLeftColor),edge,'recruitment list uses neutral borders');
   assert.notEqual(await page.locator('.profilehero').evaluate(el=>getComputedStyle(el).borderTopColor),edge,'recruitment profile uses neutral borders');
   assert.equal(await page.locator('.profilehero .talent-rarity-badge').innerText(),p.label);
  }
  await page.screenshot({path:path.join(out,'recruitment-list.png')});
  await page.evaluate(()=>{state.page='catalog';render();});
  const frames=[];
  for(const p of data){
   const item=page.locator(`.catalog-card[data-rarity="${p.id}"]`).filter({has:page.locator(`[data-id="${p.personId}"]`)});
   const card=await item.evaluate(el=>({border:getComputedStyle(el).borderTopColor,frame:getComputedStyle(el,'::before').backgroundImage}));
   assert.equal(card.border,'rgba(0, 0, 0, 0)','catalog cards replace the flat stroke with an inset metallic frame');
   assert.ok(card.frame.includes('linear-gradient'),'catalog rarity frame is drawn as a metallic gradient');
   frames.push(card.frame);
  }
  assert.equal(new Set(frames).size,data.length,'each rarity keeps a distinct metallic frame');
  await page.evaluate(ids=>{
   for(const id of ids){const p=people[id];p.state='已入职';p.offer={salary:200};p.joinedDay=state.career.day;Mindset.onJoin(state.career,p);MemberWelcome.ensure(state.career,people);state.career.memberMeetings[id].autoSeen=true;state.career.memberMeetings[id].status='completed';}
   state.page='orgchart';state.companyTab='team';render();
  },data.map(p=>p.personId));
  assert.equal(await page.locator('.team-card[data-rarity]').count(),4);
  for(const [i,p] of data.entries())assert.equal(await page.locator(`.team-card[data-rarity="${p.id}"]`).evaluate(el=>getComputedStyle(el).borderTopColor),colors[i]);
  await page.screenshot({path:path.join(out,'team.png')});
  const white=data.find(p=>p.id==='white');
  const grown=await page.evaluate(id=>{const p=people[id],before=p.rarity;Project.grow(p,{product:1},50,state.career.day,'培养验证');return {before,after:p.rarity,level:p.development.level};},white.personId);
  assert.equal(grown.before,'white');assert.equal(grown.after,'white');assert.ok(grown.level>1);
  for(const p of [...data.filter(p=>p.id!=='white'),white]){
   await page.evaluate(id=>{state.page='hackathon';state.hackView='league-person';state.leaguePersonId='talent_'+id;state.fullscreenPersonId=id;render();},p.personId);
   const hero=page.locator('.fm-person-hero');assert.equal(await hero.getAttribute('data-rarity'),p.id);assert.equal(await hero.locator('.talent-rarity-badge').innerText(),p.label);
   assert.equal(await hero.evaluate(el=>getComputedStyle(el).borderTopColor),colors[data.indexOf(p)]);
  }
  await page.screenshot({path:path.join(out,'white-card-after-level-up.png')});
  for(const size of [{width:390,height:844},{width:844,height:390}]){
   await page.setViewportSize(size);await page.waitForTimeout(100);
   const hero=page.locator('.fm-person-hero'),badge=hero.locator('.talent-rarity-badge'),a=await hero.boundingBox(),b=await badge.boundingBox();
   assert.ok(b.x>=a.x&&b.x+b.width<=a.x+a.width+1,'rarity label fits the mobile profile');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.screenshot({path:path.join(out,`profile-${size.width}x${size.height}.png`)});
  }
  await page.setViewportSize({width:1440,height:1000});
  const saved=await page.evaluate(()=>{delete state.fullscreenPersonId;state.page='office';render();persistCareer();return JSON.stringify(people.map(p=>({id:p.id,rarity:p.rarity,abilities:p.archetype.realAbilities,level:p.development.level})));});
  await page.reload();await ready();assert.equal(await page.evaluate(()=>JSON.stringify(people.map(p=>({id:p.id,rarity:p.rarity,abilities:p.archetype.realAbilities,level:p.development.level})))),saved,'save and reload preserve rarity and growth together');
  assert.deepEqual(errors,[]);console.log('PASS: identical sealed backs hide quality; four rarity materials and labels on revealed faces, gallery, recruitment, team and profile; mobile, upgrades and reload verified.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
