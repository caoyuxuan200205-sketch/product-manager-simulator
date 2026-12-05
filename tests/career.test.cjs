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

test('recruitment rolls the confirmed odds and fits actual stats to the revealed tier',()=>{
  const people=Pool.buildTalentPool(),c=Career.init(people);
  c.prestige={score:0};
  const ids=Career.available(c,people,'hr').slice(0,4);
  const rolls=[0,.999,0,0,0,.5,0];
  const random=Math.random;
  try{Math.random=()=>rolls.shift()??0;Career.recruit(c,people,'hr');}
  finally{Math.random=random;}
  assert.deepEqual(ids.map(id=>people[id].rarity),['red','gold','white','red']);
  for(const id of ids){
    const p=people[id],values=Object.values(p.archetype.realAbilities);
    assert.equal(Pool.rarityOf({...p,rarity:undefined}).id,p.rarity);
    assert.ok(Math.max(...values)<=(p.rarity==='gold'?90:80));
    if(p.rarity==='gold')assert.ok(values.reduce((sum,n)=>sum+n,0)/4<=87);
  }
  assert.equal(Career.recruitOdds(c,'hr',people).firstWebsite,false);
  for(const score of [0,29,30,99,100,299,300,799,800,80000]){
    c.prestige.score=score;
    for(const channel of Object.keys(Career.CHANNELS)){
      const {weights}=Career.recruitOdds(c,channel,people);
      assert.equal(Object.values(weights).reduce((sum,n)=>sum+n,0),10000);
      assert.ok(weights.gold>0);
      assert.equal(weights.purple===0,score<100);
    }
  }
  assert.equal(Career.recruitOdds(c,'peer',people).weights.gold,5250);
});

test('delayed recruits keep the launch-day roll through prestige changes and a reload',()=>{
  const people=Pool.buildTalentPool(),c=Career.init(people);
  c.prestige={score:0};
  const saved=new Map(),storage={setItem:(key,value)=>saved.set(key,value),getItem:key=>saved.get(key)};
  Career.recruit(c,people,'social');
  const ids=c.campaigns[0].ids;
  const snapshot=(pool)=>ids.map(id=>[pool[id].rarity,pool[id].archetype.realAbilities]);
  const launch=snapshot(people);
  assert.ok(ids.every(id=>!people[id].revealed));
  c.prestige.score=800;
  Career.save(storage,1,{career:c},people);
  const loaded=Career.load(storage,1);
  Career.next(loaded.state.career,loaded.people);
  Career.next(loaded.state.career,loaded.people);
  assert.ok(ids.every(id=>loaded.people[id].revealed));
  assert.deepEqual(snapshot(loaded.people),launch);
  assert.equal(Career.recruitOdds(loaded.state.career,'hr',loaded.people).firstWebsite,true);
});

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
  const {people,c}=setup(),p=applicant(c,people);Career.spend(c,2);Career.send(c,people,p,240);assert.equal(c.ap,6);
  const cashBefore = c.cash;
  Career.next(c,people);assert.equal(p.state,'待入职');assert.equal(c.cash,cashBefore);
  Career.next(c,people);assert.equal(p.state,'已入职');
  const cashAfterJoin = c.cash;
  Career.next(c,people);assert.equal(c.cash,cashAfterJoin-240);assert.equal(c.ap,6);
});
test('reject, counteroffer acceptance, cancellation and expiration release slots',()=>{
  let {people,c}=setup(),p=applicant(c,people);Career.send(c,people,p,200);Career.next(c,people);assert.equal(p.state,'议价中');
  Career.acceptCounter(c,people,p);assert.equal(c.ap,6);Career.next(c,people);assert.equal(p.state,'已入职');assert.equal(p.offer.salary,240);
  ({people,c}=setup());p=applicant(c,people);Career.send(c,people,p,200);Career.next(c,people);Career.next(c,people);Career.next(c,people);assert.equal(p.state,'已拒绝');assert.equal(Career.committed(people),0);
  ({people,c}=setup());p=applicant(c,people,1);p.offerRoll=.99;Career.send(c,people,p,240);Career.next(c,people);assert.equal(p.state,'已拒绝');
  ({people,c}=setup());p=applicant(c,people,2);Career.send(c,people,p,240);Career.cancel(p);assert.equal(p.state,'已撤回');assert.equal(Career.committed(people),0);
});
test('guards fail atomically for hidden candidates and insolvency; zero legacy AP does not block offers',()=>{
  const {people,c}=setup(),p=applicant(c,people);
  Career.send(c,people,p,300);
  const hidden=people.find(p=>!p.revealed);if(hidden){hidden.state='已面试';assert.throws(()=>Career.send(c,people,hidden,200));}
  const q=applicant(c,people,1);Career.send(c,people,q,300);
  Career.cancel(q);c.ap=0;const r=applicant(c,people,2);Career.send(c,people,r,100);assert.equal(r.state,'已发Offer');assert.equal(c.ap,0);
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

test('首次官网招聘引导免费发 Offer，当天入职且不能重复或影响后续 Offer',()=>{
  const people=Pool.buildTalentPool(),c=Career.init(people);
  Career.recruit(c,people,'hr');const [p,q]=Career.activeCandidates(c,people);
  p.state='已面试';p.salary='200–240 元 / 天';p.offerRoll=.99;
  c.onboarding={status:'active',recruitment:{phase:'offer',candidateId:p.id,round:c.recruitRound,joinedId:null}};
  Career.spend(c,2);
  assert.throws(()=>Career.send(c,people,p,200),/期望日薪/);assert.equal(c.ap,6);assert.equal(p.state,'已面试');
  const cash=c.cash;Career.send(c,people,p,240);
  assert.equal(c.ap,6);assert.equal(c.cash,cash);assert.equal(c.day,1);
  assert.equal(p.state,'已入职');assert.equal(p.joinedDay,1);assert.equal(p.offer.salary,240);
  assert.equal(c.onboarding.recruitment.joinedId,p.id);
  const before=JSON.stringify(c);assert.throws(()=>Career.send(c,people,p,240));assert.equal(JSON.stringify(c),before);
  q.state='已面试';q.salary='200–240 元 / 天';Career.send(c,people,q,240);
  assert.equal(q.state,'已发Offer');assert.equal(q.offer.replyDay,2,'subsequent hires still wait');
});

test('已跳过指引、不同人选和不同招聘轮次均保持正常 Offer 等待',()=>{
  for(const scenario of ['skipped','wrong-candidate','wrong-round']){
    const people=Pool.buildTalentPool(),c=Career.init(people);Career.recruit(c,people,'hr');
    const p=Career.activeCandidates(c,people)[0];p.state='已面试';
    c.onboarding={status:scenario==='skipped'?'skipped':'active',recruitment:{phase:'offer',candidateId:scenario==='wrong-candidate'?-1:p.id,round:scenario==='wrong-round'?-1:c.recruitRound,joinedId:null}};
    Career.send(c,people,p,Career.expected(p));assert.equal(p.state,'已发Offer');assert.equal(p.offer.replyDay,c.day+1);
  }
});
