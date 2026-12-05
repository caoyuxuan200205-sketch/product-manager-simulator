const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await require('./local-game-route.cjs')(page);await page.goto('http://127.0.0.1:8765/dist/index.html');
await page.locator('[data-action="start-game"]').click({timeout:90000});await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
await page.emulateMedia({reducedMotion:'reduce'});
async function finish(){await page.locator('[data-ending="ok"]').click();assert(await page.locator('.meeting-ending-line').innerText());await page.locator('[data-ending="finish"]').click();await page.waitForTimeout(450);}
await page.evaluate(()=>{Spine.markRead(state.career);OfficeMessages.close();const c=state.career,p=people.find(p=>!p.orgEmployee);p.state='已入职';p.offer={salary:200};p.joinedDay=c.day;Mindset.onJoin(c,p);MemberWelcome.invite(c,p);MemberWelcome.next(c,people,p.id);for(let i=0;i<3;i++){MemberWelcome.choose(c,people,p.id,0);MemberWelcome.next(c,people,p.id);}MemberWelcomeUI.open(p.id);});
assert((await page.locator('.meeting-ending-line').innerText()).includes('还有什么需要我注意'));await finish();
await page.evaluate(()=>{const c=state.career;Project.createProduct(c,people,{name:'评审收尾',category:'work',audience:'sales',job:'followup',scope:'focus'});const pr=Project.findProject(c,'main',c.product.id);for(const id of ['research','analysis'])pr.tasks.find(t=>t.id===id).status='已验收';c.ap=6;MeetingUI.openBattle(pr.id);});
for(let i=0;i<2;i++){await page.locator('[data-meeting="battle-choose"]').first().click();await page.locator('[data-meeting="battle-next"]').click();}
assert((await page.locator('.meeting-ending-line').innerText()).includes('你还有什么想确认'));await finish();
await page.evaluate(()=>{const c=state.career;LeadershipCalls.ensure(c).guide.done=true;const r=LeadershipCalls.invite(c,people,'resources');if(!r)throw Error('invite failed');LeadershipCalls.accept(c,r.id);LeadershipCallsUI.open(r.id);});
await page.locator('[data-leadership="choose"]').first().click();
assert((await page.locator('.meeting-ending-line').innerText()).includes('一起说'));await finish();
await page.evaluate(()=>{const c=state.career;c.onboarding.status='active';state.page='office';OnboardingMeeting.start();c.onboarding.step=OnboardingMeeting.steps.length-1;OnboardingMeeting.mount();});
await page.locator('[data-onboarding="finish"]').click();assert.equal(await page.locator('.om-card .meeting-ending').count(),1);await finish();
assert.equal(await page.evaluate(()=>state.career.onboarding.status),'completed');
assert.deepEqual(errors,[]);console.log('PASS: newcomer, RD, leadership and onboarding farewell adapters; all require explicit goodbye.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1)});
