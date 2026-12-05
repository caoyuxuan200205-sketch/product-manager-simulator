const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],missing=[];
  if(process.env.GAME_LOCAL_ROUTE)await require('./local-game-route.cjs')(page);
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))missing.push(r.url());});
  fs.mkdirSync('.shots/career-setup',{recursive:true});
  await page.goto('http://127.0.0.1:8765/dist/index.html');await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:60000});await page.locator('#game-loading').waitFor({state:'detached'});
  await page.locator('[data-action="start-game"]').click();
  async function fit(step){
   const result=await page.evaluate(()=>({w:innerWidth,h:innerHeight,sw:document.documentElement.scrollWidth,sh:document.documentElement.scrollHeight,footer:(()=>{const r=document.querySelector('.creation-footer').getBoundingClientRect();return {y:r.y,b:r.bottom};})()}));
   assert.ok(result.sw<=result.w+1&&result.sh<=result.h+1,JSON.stringify(result));assert.ok(result.footer.y>0&&result.footer.b<=result.h+1,JSON.stringify(result));
   assert.equal(await page.locator('.career-creation').getAttribute('data-creation-step'),String(step));
   for(const b of await page.locator('.creation-footer button').all())assert.ok(await b.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),'footer control unobscured');
  }
  assert.equal(await page.locator('[data-action="setup-confirm"]').count(),0);assert.equal(await page.locator('#wizard-name-input').count(),0);
  assert.ok(await page.locator('.creation-company-art img').evaluateAll(imgs=>imgs.every(i=>i.complete&&i.naturalWidth>0)));
  for(const [w,h] of [[1440,900],[1920,1080],[1366,768],[1280,720],[844,390],[390,844],[360,640]]){
   await page.setViewportSize({width:w,height:h});await fit(1);await page.screenshot({path:`.shots/career-setup/company-${w}.png`});
   if(w<=390){
    const cards=await page.locator('.creation-company').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {top:r.top,bottom:r.bottom};}));
    for(let i=1;i<cards.length;i++)assert.ok(cards[i].top>=cards[i-1].bottom,'company cards must not overlap');
    await page.locator('[data-company-tier="bigtech"]').scrollIntoViewIfNeeded();await page.locator('[data-company-tier="bigtech"]').click();assert.ok(await page.locator('.creation-companies').evaluate(el=>el.scrollTop)>100,'selection preserves panel scroll');await fit(1);
   }
   await page.locator('[data-action="setup-next"]').click();await fit(2);await page.screenshot({path:`.shots/career-setup/character-${w}.png`});
   if(w<=390){await page.locator('[data-bg-id="overseas"]').scrollIntoViewIfNeeded();await page.locator('[data-bg-id="overseas"]').click();assert.ok(await page.locator('.creation-character-layout').evaluate(el=>el.scrollTop)>100,'origin selection preserves panel scroll');await page.locator('#wizard-major-input').scrollIntoViewIfNeeded();await fit(2);assert.equal(await page.evaluate(()=>scrollY),0);}
   await page.locator('[data-action="setup-prev"]').click();
  }
  await page.setViewportSize({width:1440,height:900});
  // Keyboard selection and back/forward preserve both route and custom fields.
  await page.locator('[data-company-tier="startup"]').focus();await page.keyboard.press('Enter');assert.equal(await page.locator('[data-company-tier="startup"]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-action="setup-next"]').click();await page.locator('[data-gender="女"]').click();await page.locator('[data-bg-id="cross_grassroots"]').click();
  await page.locator('#wizard-name-input').fill('林<&舒');await page.locator('#wizard-school-input').fill('自定义学院');await page.locator('#wizard-major-input').fill('产品研究');assert.equal(await page.locator('[data-creation-name]').textContent(),'林<&舒');
  await page.locator('[data-action="setup-prev"]').click();assert.equal(await page.locator('[data-company-tier="startup"]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-action="setup-next"]').click();assert.equal(await page.locator('#wizard-name-input').inputValue(),'林<&舒');assert.equal(await page.locator('#wizard-school-input').inputValue(),'自定义学院');assert.equal(await page.locator('#wizard-major-input').inputValue(),'产品研究');assert.equal(await page.locator('[data-gender="女"]').getAttribute('aria-pressed'),'true');
  await page.screenshot({path:'.shots/career-setup/custom-character.png'});
  await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();await page.locator('.office-page').waitFor();
  const career=await page.evaluate(()=>({company:state.career.company.id,name:state.career.player.name,gender:state.career.player.gender,school:state.career.player.school,major:state.career.player.major,background:state.career.player.backgroundId,cash:state.career.cash}));
  assert.deepEqual(career,{company:'startup',name:'林<&舒',gender:'女',school:'自定义学院',major:'产品研究',background:'cross_grassroots',cash:7000});
  await page.evaluate(()=>{state.page='title';render();});await page.locator('[data-action="new-game"]').click();assert.equal(await page.locator('.career-creation').getAttribute('data-creation-step'),'1');await page.locator('[data-action="setup-cancel"]').click();assert.equal(await page.evaluate(()=>state.career.player.name),'林<&舒');
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);console.log('PASS: two-step creation, 7 viewports/no page scroll, fixed footer, keyboard selection, back/forward draft retention, live name, female/custom origin creation, cancel preserves current save');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
