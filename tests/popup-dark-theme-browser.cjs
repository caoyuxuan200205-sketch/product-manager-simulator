// Audit real popup content, including gradients, populated projects and nested sheets.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000},serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.abort());await require('./local-game-route.cjs')(page);
  await page.goto('http://127.0.0.1:8765/dist/index.html');
  await page.locator('[data-action="start-game"]').click({timeout:90000});
  await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
  await page.evaluate(()=>{
   OfficeMessages.close();state.career.cash=999999;
   Project.createProduct(state.career,people,{name:'深色界面验证',category:'work',audience:'sales',job:'followup',scope:'focus'});
   const candidates=people.filter(x=>!x.orgEmployee).slice(0,4);
   candidates.forEach(x=>{x.revealed=true;x.state='待面试'});state.career.activeRecruitIds=candidates.map(x=>x.id);
  });
  async function audit(name){
   const issues=await page.evaluate(()=>{
    const root=document.querySelector('#modal[open]')||document.querySelector('.message-window[open]');if(!root)return ['Missing dialog'];
    return [...root.querySelectorAll('*')].filter(e=>{
     const r=e.getBoundingClientRect();if(r.width<100||r.height<45||e.matches('.portrait,.portrait-art,.hh-btn.gold')||e.closest('.hh-prototype'))return false;
     const c=getComputedStyle(e);return [c.backgroundColor,...(c.backgroundImage.match(/rgba?\([^)]+\)/g)||[])].some(v=>{
      const rgb=v.match(/[\d.]+/g).map(Number);return Math.min(...rgb.slice(0,3))>170&&(rgb[3]??1)>.3;
     });
    }).map(e=>e.tagName+'.'+e.className);
   });
   assert.deepEqual(issues,[],name+' has a leftover light panel');
  }
  for(const name of ['projects','calendar','tasks','interns','catalog','orgchart','analytics','tactics','hackathon','messages']){
   await page.evaluate(name=>{state.messageWindowOpen=false;state.page=name;render()},name);await audit(name);
  }
  await page.evaluate(()=>{state.messageWindowOpen=false;state.page='projects';render()});
  await page.locator('[data-action="project-open-assign-modal"]').first().click();await audit('assignment');
  assert.equal(await page.locator('.assign-shell h2').evaluate(e=>getComputedStyle(e).color),'rgb(226, 241, 251)');
  await page.evaluate(()=>{document.querySelector('#modal').close();openProductComposer(state.career)});await audit('product creation');
  await page.evaluate(()=>{
   document.querySelector('#modal').close();state.page='office';render();
   const x=people.find(x=>!x.orgEmployee);x.state='已入职';x.joinedDay=state.career.day;x.offer={salary:210};MemberWelcomeUI.open(x.id);
  });
  await audit('welcome');await page.locator('.wm-dialogue-bubble').hover();await audit('welcome hover');
  const bubble=page.locator('.wm-dialogue-bubble');
  assert.equal(await bubble.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(13, 38, 55)');
  for(const name of ['prestige','contest','growth','mentor','reassign','generic']){
   await page.evaluate(name=>{
    document.querySelector('#modal').close();const x=people.find(x=>x.state==='已入职'&&!x.orgEmployee);
    if(name==='prestige')openPrestigeModal();if(name==='contest')openContestModal();if(name==='growth')showGrowth(x);
    if(name==='mentor')openMentorModal(x.id);if(name==='reassign')openReassignModal(x.id);if(name==='generic')modal('确认操作','<p>说明文字</p>');
   },name);await audit(name);
  }
  await page.evaluate(()=>{document.querySelector('#modal').close();state.page='orgchart';render()});
  await page.setViewportSize({width:390,height:844});await audit('narrow company');
  await page.evaluate(()=>{state.page='interns';render()});await audit('narrow recruitment');
  assert.deepEqual(errors,[]);console.log('PASS: 10 workspace pages, populated projects, nested dialogs, welcome hover, narrow views and reassignment opening');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
