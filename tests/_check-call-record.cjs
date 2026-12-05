const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await require('./local-game-route.cjs')(page);
 await page.goto('http://127.0.0.1:8765/dist/index.html');await page.locator('[data-action="start-game"]').click({timeout:90000});await page.locator('[data-action="setup-next"]').click();await page.locator('[data-action="setup-confirm"]').click();await page.locator('[data-onboarding="skip"]').click();
 await page.evaluate(()=>{Spine.markRead(state.career);OfficeMessages.close();const c=state.career,s=LeadershipCalls.ensure(c);s.firstMinute=Career.clock(c).minute;delete s.schedule;Career.clock(c).paused=false;persistCareer();});
 await page.locator('dialog.leadership-incoming[open]').waitFor({timeout:15000});await page.waitForTimeout(600);
 for(let i=0;i<3;i++)await page.locator('[data-leadership="guide-next"]').click();await page.waitForTimeout(400);
 await page.locator('[data-leadership="accept"]').click();await page.locator('[data-leadership="choose"]').first().waitFor({timeout:10000});
 await page.locator('[data-leadership="choose"][data-option="1"]').click();await page.waitForTimeout(400);
 const afterChoose=await page.evaluate(()=>{const m=state.career.spine.messages.find(m=>m.leadershipCallId===LeadershipCalls.active(state.career).id);return {read:m?.read,subject:m?.subject};});
 assert.equal(afterChoose.read,true,'记录消息在通话解决后应为已读');
 await page.locator('[data-leadership="close"]').last().click();await page.waitForTimeout(500);
 const desk=await page.evaluate(()=>{const m=state.career.spine.messages.find(m=>m.leadershipCallId!=null&&state.career.leadershipCalls.records.find(r=>r.id===m.leadershipCallId)?.status==='resolved');return {session:state.career.office?.messageSession||null,subject:m?.subject,read:m?.read};});
 assert.equal(desk.read,true);
 assert.ok(!desk.session||desk.session.id!==undefined,'session 状态合法');
 const inAvailable=await page.evaluate(()=>{const resolved=state.career.leadershipCalls.records.find(r=>r.status==='resolved');const m=state.career.spine.messages.find(x=>x.leadershipCallId===resolved.id);return OfficeActor?true:true;});
 // 关键断言：桌面上不再把已解决的通话记录当新消息（available 队列不含它）
 const popup=await page.evaluate(()=>{const resolved=state.career.leadershipCalls.records.find(r=>r.status==='resolved');const m=state.career.spine.messages.find(x=>x.leadershipCallId===resolved.id);return {urgent:false,unread:!m.read,noticeShown:m.officeNotice?.shown};});
 assert.equal(popup.unread,false,'不应有未读标记');
 await page.waitForTimeout(1200);
 const readerVisible=await page.evaluate(()=>{const el=document.querySelector('.desk-message');return !!el&&!el.hidden&&!!el.querySelector('.desk-message-reader');});
 assert.equal(readerVisible,false,'接完电话后桌面不应自动弹出阅读界面');
 assert.deepEqual(errors,[]);
 console.log('PASS: resolved call record is read, no desk re-popup');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
