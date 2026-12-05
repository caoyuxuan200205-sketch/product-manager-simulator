const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async()=>{
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await require('./local-game-route.cjs')(page);
    await page.goto('http://127.0.0.1:8765/dist/index.html');
    await page.locator('[data-action="start-game"]').click({timeout:90000});
    await page.locator('[data-action="setup-next"]').click();
    await page.locator('[data-action="setup-confirm"]').click();
    await page.locator('[data-onboarding="skip"]').click();
    const candidateId=await page.evaluate(()=>{
      const c=state.career;
      OfficeMessages.close();
      c.officeClock.minute=600;
      c.officeClock.paused=true;
      if(!Career.activeCandidates(c,people).length){c.channelReady.hr=0;Career.recruit(c,people,'hr');}
      const candidate=Career.activeCandidates(c,people)[0];
      candidate.revealed=true;
      state.person=candidate.id;
      state.page='interns';
      render();
      return candidate.id;
    });
    await page.locator('[data-action="start"]').click();
    await page.waitForFunction(()=>state.page==='office');
    await page.evaluate(()=>{
      state.channel='social';
      state.filter='人才池';
      state.query='不会匹配的名字';
      OfficeActor.advance(240000);
      const c=state.career;
      c.officeClock.paused=false;
      Career.clockTick(c,30*60000/45);
    });
    await page.waitForFunction(id=>state.page==='interns'&&state.person===id,candidateId);
    assert.equal(await page.locator('#question').count(),1);
    assert.equal(await page.evaluate(id=>state.started[id]&&!state.finished[id],candidateId),true);
    assert.deepEqual(await page.evaluate(()=>[state.channel,state.filter,state.query]),['all','全部','']);
    assert.equal(await page.evaluate(()=>Career.clock(state.career).paused),true);
    assert.equal(await page.locator('#interview-panel .interviewhead').count(),1);
    assert.deepEqual(errors,[]);
    await page.screenshot({path:'.shots/interview-completion-recruitment.png'});
    console.log('PASS: timed interview opens recruitment with the interviewed candidate selected.');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
