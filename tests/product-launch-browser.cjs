const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.abort());await require('./local-game-route.cjs')(page);
  await page.goto('http://127.0.0.1:8765/dist/index.html');
  await page.locator('[data-action="start-game"]').click({timeout:90000});
  await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
  const before=await page.evaluate(()=>{
   OfficeMessages.close();Spine.markRead(state.career);const c=state.career;
   c.cash=999999;Project.createProduct(c,people,{name:'言语',category:'work',audience:'sales',job:'followup',scope:'focus'});
   c.product.latestLaunch={day:6,version:'MVP 内测',users:567,activation:62,retention:48,satisfaction:83,feedback:['会议后的行动项终于不再遗漏，交接也更清楚了。','希望跨团队协作时，能看到每一项任务的负责人。','敏感信息的边界需要更明确，才会推荐给更多同事。'],diagnosis:{title:'让用户形成持续使用习惯',detail:'围绕会议后的跟进与回顾，缩短用户再次获得价值的路径。'},organizationImpact:{label:'跨部门协作成熟',valueDelta:6,reliabilityDelta:7,growthDelta:5}};
   startProductLaunchReveal(c.product.latestLaunch,c.product);
   return {cash:c.cash,report:JSON.stringify(c.product.latestLaunch)};
  });
  fs.mkdirSync('.shots/product-launch',{recursive:true});
  assert.equal(await page.locator('.launch-metric.is-pending').count(),4);
  assert.equal(await page.locator('.launch-voices article').count(),0);
  assert.deepEqual(await page.locator('[data-launch-chart-value]').allTextContents(),['等待揭晓','等待揭晓']);
  assert.match(await page.locator('.launch-report').evaluate(e=>getComputedStyle(e).backgroundImage),/radial-gradient/);
  await page.screenshot({path:'.shots/product-launch/waiting.png'});
  await page.waitForFunction(()=>state.launchReveal.step===1&&document.querySelector('.launch-metric.is-counting'));
  await page.screenshot({path:'.shots/product-launch/revealing.png'});
  await page.waitForFunction(()=>state.launchReveal.done,{},{timeout:20000});
  assert.deepEqual(await page.locator('[data-launch-number]').allTextContents(),['567','62','48','83']);
  assert.deepEqual(await page.locator('[data-launch-chart-value]').allTextContents(),['62%','48%']);
  assert.deepEqual(await page.locator('[data-launch-visual]').evaluateAll(es=>es.map(e=>e.style.getPropertyValue('--launch-rate'))),['62%','48%']);
  assert.equal(await page.locator('.launch-more[open]').count(),0);
  assert(await page.locator('.launch-expand-label').isVisible());
  assert.equal(await page.locator('.launch-voices article').count(),3);
  assert.equal(await page.locator('.launch-diagnosis').count(),2);
  assert.equal(await page.locator('.launch-feedback-pending').count(),0);
  await page.waitForTimeout(800);
  await page.screenshot({path:'.shots/product-launch/complete.png'});
  await page.locator('#modal').screenshot({path:'.shots/product-launch/complete-modal.png'});
  assert(await page.locator('.launch-report-scroll').evaluate(e=>e.scrollHeight<=e.clientHeight+1),'Desktop overview fits without expanding details');
  await page.locator('.launch-more summary').click();
  assert.equal(await page.locator('.launch-more[open]').count(),1);
  assert(await page.locator('.launch-collapse-label').isVisible());
  assert(await page.locator('.launch-voices').isVisible());
  await page.screenshot({path:'.shots/product-launch/details-expanded.png'});
  async function audit(viewport){
   const result=await page.locator('#modal').evaluate(root=>{
    const box=root.getBoundingClientRect(),footer=root.querySelector('footer').getBoundingClientRect(),body=root.querySelector('.launch-report-scroll');
    const lights=[...root.querySelectorAll('*')].filter(e=>{const r=e.getBoundingClientRect();if(r.width<70||r.height<45||getComputedStyle(e).display==='none')return false;const s=getComputedStyle(e);return [s.backgroundColor,...(s.backgroundImage.match(/rgba?\([^)]+\)/g)||[])].some(v=>{const n=v.match(/[\d.]+/g).map(Number);return Math.min(...n.slice(0,3))>170&&(n[3]??1)>.3})}).map(e=>e.className);
    const clockBottom=document.querySelector('.topbar').getBoundingClientRect().bottom;
    return {top:box.top,bottom:box.bottom,left:box.left,right:box.right,clockBottom,footerBottom:footer.bottom,footerTop:footer.top,bodyHeight:body.clientHeight,bodyWidth:body.clientWidth,scrollWidth:body.scrollWidth,lights};
   });
   assert(result.top>=result.clockBottom&&result.left>=0&&result.right<=viewport.width+1&&result.bottom<=viewport.height,JSON.stringify(result));
   assert(result.footerBottom<=result.bottom&&result.footerTop>=result.top&&result.bodyHeight>35,JSON.stringify(result));
   assert(result.scrollWidth<=result.bodyWidth+1,JSON.stringify(result));
   assert.deepEqual(result.lights,[],'No leftover light panels');
   return result;
  }
  const layouts=[];
  for(const viewport of [{width:1440,height:900},{width:1366,height:768},{width:390,height:844},{width:360,height:640},{width:844,height:390}]){
   await page.setViewportSize(viewport);layouts.push(await audit(viewport));
   await page.locator('.launch-report-scroll').evaluate(e=>e.scrollTop=e.scrollHeight);
   const footer=await page.locator('.launch-report footer button').boundingBox();assert(footer.y+footer.height<=viewport.height);
   await page.screenshot({path:`.shots/product-launch/complete-${viewport.width}x${viewport.height}.png`});
  }
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>{const product=state.career.product;product.name='为跨部门团队设计的会议行动项协作与智能跟进助手';const reveal=getLaunchReveal(product.latestLaunch,product);reveal.done=true;reveal.step=5;openProductLaunch(product.latestLaunch,product)});
  await audit({width:390,height:844});
  await page.locator('[data-action="project-launch-close"]').click();
  assert.equal(await page.locator('#modal[open]').count(),0);
  assert.equal(await page.evaluate(()=>state.career.product.latestLaunch.seen),true);
  await page.setViewportSize({width:1440,height:900});
  await page.evaluate(()=>{delete state.career.product.latestLaunch.seen;startProductLaunchReveal(state.career.product.latestLaunch,state.career.product)});
  await page.locator('[data-action="project-launch-skip"]').click();
  assert.equal(await page.locator('.launch-metric.is-revealed').count(),4);
  assert.equal(await page.locator('.launch-voices article').count(),3);
  await page.waitForTimeout(750);
  assert.equal(await page.locator('.launch-metric.is-counting').count(),0);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(()=>startProductLaunchReveal(state.career.product.latestLaunch,state.career.product));
  await page.waitForFunction(()=>state.launchReveal.done);
  assert.equal(await page.locator('.launch-signal i').count(),0);
  assert.equal(await page.evaluate(()=>state.career.cash),before.cash);
  assert.equal(await page.evaluate(()=>JSON.stringify(state.career.product.latestLaunch)),before.report);
  assert.deepEqual(errors,[]);
  console.log('PASS: synchronized counters and percentage charts, compact overview, expandable feedback/contributions, five viewports, fixed footer, long title, skip cancellation, reduced motion, unchanged launch data and no runtime errors.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
