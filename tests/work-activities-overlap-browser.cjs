// 回归：相邻工位的两名角色同时推进任务时，头顶进度卡组不得互相遮挡。
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{const p=await b.newPage({viewport:{width:1600,height:1000},serviceWorkers:'block'});await p.route('**/*',r=>r.abort());await require('./local-game-route.cjs')(p);await p.goto('http://127.0.0.1:8765/dist/index.html');await p.locator('[data-action="start-game"]').click({timeout:90000});await p.locator('[data-action="setup-next"]').click();await p.locator('[data-action="setup-confirm"]').click();await p.locator('[data-onboarding="skip"]').click();const assert=require('node:assert/strict'),errors=[];p.on('pageerror',e=>errors.push(e.message));
// 玩家与一名新入职成员安排到同一工位组的两个相邻席位（组内间距约 60–136px，小于卡组 208px 宽），并各推进同一任务。
await p.evaluate(()=>{OfficeMessages.close();const c=state.career;c.cash=999999;Project.createProduct(c,people,{name:'双卡去重叠',category:'work',audience:'sales',job:'followup',scope:'focus'});const t=c.project.tasks[0];Project.ensureTaskSeats(t);t.seats.find(s=>s.id===2).unlocked=true;const member=people.find(p=>!p.orgEmployee&&p.state!=='已入职');member.state='已入职';member.joinedDay=c.day;member.offer={salary:200};Project.assignSeat(c,people,t.id,1,'player');Project.assignSeat(c,people,t.id,2,member.id);Office.ensure(c,people);let pair=null;for(const z of ['C','F','A','B','D','E','G']){const free=Office.DESKS.filter(d=>d.zone===z&&!c.office.assignments['3:'+d.id]);if(free.length>=2){pair=[free[0],free[1]];break;}}Office.assign(c,people,3,pair[0].id,'player');Office.assign(c,people,3,pair[1].id,'talent:'+member.id);window.__mate='talent:'+member.id;state.page='office';Career.clockPause(c);render();});
await p.waitForTimeout(1000);
await p.waitForFunction(()=>{for(const ref of ['player',window.__mate])if(OfficeActor.snapshot(ref)?.phase!=='working')OfficeActor.advance(240000,ref);return OfficeActor.snapshot('player')?.phase==='working'&&OfficeActor.snapshot(window.__mate)?.phase==='working';},{timeout:30000}).catch(()=>{});
await p.waitForTimeout(800);
const result=await p.evaluate(()=>{
  document.getElementById('modal')?.close();  // 新成员欢迎会议弹窗会自动打开，关掉后再截屏验证
  const view=document.querySelector('#office-viewport')?.getBoundingClientRect();
  const stacks=[...document.querySelectorAll('.work-progress-stack')].map(el=>el.getBoundingClientRect());
  const overlap=stacks.some((r,i)=>stacks.some((s,j)=>i<j&&r.left<s.right-2&&s.left<r.right-2&&r.top<s.bottom-2&&s.top<r.bottom-2));
  const inside=stacks.every(r=>!view||(r.top>=view.top+10&&r.left>=view.left+10&&r.right<=view.right-10&&r.bottom<=view.bottom+10));
  return {actors:[...document.querySelectorAll('.work-progress-stack')].map(el=>el.dataset.actor),cards:document.querySelectorAll('.work-progress-card').length,phases:[OfficeActor.snapshot('player')?.phase,OfficeActor.snapshot(window.__mate)?.phase],overlap,inside};
});
console.log(result);
await p.screenshot({path:'.shots/work-activities-two-actors.png'});
assert.equal(result.cards,2);assert.equal(result.phases.filter(x=>x==='working').length,2);
assert.equal(result.overlap,false);assert.equal(result.inside,true);
assert.deepEqual(errors,[]);console.log('UI: 相邻工位双卡组已去重叠');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
