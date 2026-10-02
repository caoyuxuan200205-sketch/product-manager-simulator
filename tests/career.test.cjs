const test=require('node:test'),assert=require('node:assert/strict');
const Career=require('../dist/career.js'),Pool=require('../dist/internPool.js');
function setup(){
  const people=Pool.buildTalentPool();
  const c=Career.init(people);
  // 先得到一轮立即简历，再开启下一轮；上一轮候选人不能累积到下一轮。
  Career.recruit(c,people,'hr');
  Career.next(c,people);
  Career.recruit(c,people,'social');
  Career.next(c,people); Career.next(c,people); // 第 4 天送达小红书本轮
  // Reset AP for tests
  c.ap = 6;
  return {people,c};
}
function applicant(c,people,index=0){const p=Career.activeCandidates(c,people)[index];p.state='已面试';p.salary='200–240 元 / 天';p.offerRoll=.3;return p;}

test('招聘候选人按轮次结算，开启新一轮不会累积旧人才池',()=>{
  const people=Pool.buildTalentPool();
  const c=Career.init(people);
  assert.equal(people.filter(p=>p.revealed).length,0,'init reveals no one');
  Career.recruit(c,people,'hr');
  assert.equal(Career.activeCandidates(c,people).length,4,'官网渠道立即给出本轮 4 人');
  const firstRound=Career.activeCandidates(c,people).map(p=>p.id);
  Career.recruit(c,people,'social');
  assert.equal(Career.activeCandidates(c,people).length,0,'等待简历期间没有可累积的候选人');
  assert.ok(firstRound.every(id=>people[id].state==='已过期'),'上一轮未推进候选人全部离场');
  assert.throws(()=>Career.recruit(c,people,'peer'),/本轮招聘还在收简历/,'简历未送达时不能叠加下一批');
  Career.next(c,people); Career.next(c,people);
  const secondRound=Career.activeCandidates(c,people);
  assert.equal(secondRound.length,6,'小红书新一轮仅保留自己的 6 人');
  assert.ok(secondRound.every(p=>p.channel==='social'));
});
test('招聘候选人仅当天有效，进入下一天后未发 Offer 人选全部离场',()=>{
  const people=Pool.buildTalentPool();
  const c=Career.init(people);
  Career.recruit(c,people,'hr');
  const today=Career.activeCandidates(c,people);
  const protectedCandidate=today[0];
  protectedCandidate.state='已面试';
  protectedCandidate.salary='200–240 元 / 天';
  Career.send(c,people,protectedCandidate,240);
  const unprocessed=today.slice(1);
  const lines=Career.next(c,people);
  assert.equal(Career.activeCandidates(c,people).length,0,'跨天后招聘页不再显示上一天的人选');
  assert.ok(unprocessed.every(p=>p.state==='已过期'&&p.expiredDay===c.day),'未进入 Offer 流程的人选在新工作日过期');
  assert.notEqual(protectedCandidate.state,'已过期','已发 Offer 人选继续进入回复流程');
  assert.ok(lines.some(line=>/招聘日结：3 位/.test(line)),'日结信息明确提示离场人数');
});
test('offer acceptance, delayed onboarding, wage charged only after working a day',()=>{
  const {people,c}=setup(),p=applicant(c,people);Career.spend(c,2);Career.send(c,people,p,240);assert.equal(c.ap,3);
  const cashBefore = c.cash;
  Career.next(c,people);assert.equal(p.state,'待入职');assert.equal(c.cash,cashBefore);
  Career.next(c,people);assert.equal(p.state,'已入职');
  const cashAfterJoin = c.cash;
  Career.next(c,people);assert.equal(c.cash,cashAfterJoin-240);assert.equal(c.ap,6);
});
test('reject, counteroffer acceptance, cancellation and expiration release slots',()=>{
  let {people,c}=setup(),p=applicant(c,people);Career.send(c,people,p,200);Career.next(c,people);assert.equal(p.state,'议价中');
  Career.acceptCounter(c,people,p);assert.equal(c.ap,5);Career.next(c,people);assert.equal(p.state,'已入职');assert.equal(p.offer.salary,240);
  ({people,c}=setup());p=applicant(c,people);Career.send(c,people,p,200);Career.next(c,people);Career.next(c,people);Career.next(c,people);assert.equal(p.state,'已拒绝');assert.equal(Career.committed(people),0);
  ({people,c}=setup());p=applicant(c,people,1);p.offerRoll=.99;Career.send(c,people,p,240);Career.next(c,people);assert.equal(p.state,'已拒绝');
  ({people,c}=setup());p=applicant(c,people,2);Career.send(c,people,p,240);Career.cancel(p);assert.equal(p.state,'已撤回');assert.equal(Career.committed(people),0);
});
test('guards fail atomically for hidden candidates, action points and insolvency',()=>{
  const {people,c}=setup(),p=applicant(c,people);
  Career.send(c,people,p,300);
  const hidden=people.find(p=>!p.revealed);if(hidden){hidden.state='已面试';assert.throws(()=>Career.send(c,people,hidden,200));}
  const q=applicant(c,people,1);Career.send(c,people,q,300);
  Career.cancel(q);c.ap=0;const r=applicant(c,people,2);assert.throws(()=>Career.send(c,people,r,100));assert.equal(r.state,'已面试');
  p.state='已入职';c.cash=1;const before=JSON.stringify(c);assert.throws(()=>Career.next(c,people));assert.equal(JSON.stringify(c),before);
});
test('three isolated saves round trip chats, candidate data and fixed offer outcomes',()=>{
  const memory=new Map(),storage={setItem:(k,v)=>memory.set(k,v),getItem:k=>memory.get(k)||null};
  const {people,c}=setup(),p=applicant(c,people);Career.send(c,people,p,200);
  const state={career:c,playerName:'测试',chats:{[p.id]:[{mine:true,text:'项目难点？'}]},notes:{[p.id]:'需核实'},ratings:{[p.id]:{0:4}}};
  Career.save(storage,1,state,people);const copy=Career.load(storage,1);assert.deepEqual(copy.state,state);assert.deepEqual(copy.people,people);
  Career.next(c,people);Career.next(copy.state.career,copy.people);assert.equal(copy.people[p.id].state,p.state);
  Career.save(storage,2,{...state,playerName:'第二档'},people);assert.equal(Career.load(storage,1).state.playerName,'测试');assert.equal(Career.load(storage,2).state.playerName,'第二档');assert.equal(Career.load(storage,3),null);
  storage.setItem('pm-simulator-career-v1-3','invalid');assert.throws(()=>Career.load(storage,3));assert.equal(storage.getItem('pm-simulator-career-v1-3'),'invalid');
  assert.throws(()=>Career.save({setItem(){throw Error('quota');}},1,state,people));
});
