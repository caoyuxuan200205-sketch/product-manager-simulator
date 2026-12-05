const test=require('node:test'),assert=require('node:assert/strict');
const O=require('../dist/office.js'),W=require('../dist/office-walk.js');
const {Session,duration,turnAt}=require('../dist/office-interaction.js'),map=W.buildMap(O.DESKS);
function run(r,phase){for(let i=0;i<1000&&r.phase!==phase;i++)r.tick(100);assert.equal(r.phase,phase);}
function seated(id){const r=new W.PlayerRoutine(map,'1:'+id,{workTime:1e7});run(r,'working');return r;}
function drive(session,until='done'){
  for(let i=0;i<1000&&!session.done&&(until==='done'||session.state!==until);i++){
    session.player.tick(100);session.target.tick(100);session.afterTick(100);
  }
  if(until==='done')assert.equal(session.done,true);else assert.equal(session.state,until);
}
test('28 个工位的双人会合均可到达，停靠位置分开，结束后走回各自工位',()=>{
  for(const desk of O.DESKS){
    const player=seated(desk.id==='A01'?'G04':'A01'),target=seated(desk.id);let count=0;
    const s=new Session({player,target,ref:'npc:test',kind:'chat',day:1,onBegin:()=>{count++;return {reply:'你好'};}});
    assert.equal(count,0);drive(s,'talking');assert.equal(count,1);
    assert.ok(W.distance(player.position,target.position)>=28);
    assert.ok(map.walkable(player.position)&&map.walkable(target.position));
    assert.ok(map.clear(player.position,target.position));
    const positions=[...player.position];drive(s);assert.deepEqual(player.position,positions);
    run(player,'working');run(target,'working');assert.equal(count,1);
  }
});
test('一起喝水在茶水区会合，双方使用喝水状态且不会重叠',()=>{
  const player=seated('G04'),target=seated('C02');let count=0;
  const s=new Session({player,target,ref:'npc:test',kind:'drink',day:1,onBegin:()=>{count++;return {};}});
  drive(s,'talking');assert.equal(player.phase,'socialDrinking');assert.equal(target.phase,'socialDrinking');
  assert.deepEqual(target.position,W.PANTRY);assert.ok(W.distance(player.position,W.PANTRY)<=65);
  drive(s);run(player,'working');run(target,'working');assert.equal(count,1);
});
test('刚发起或赴约途中取消不结算、不瞬移，也不会卡在椅子内',()=>{
  for(const steps of [0,1,20]){
    const player=seated('A01'),target=seated('G04');let count=0;
    const s=new Session({player,target,ref:'npc:test',kind:'chat',day:1,onBegin:()=>{count++;}});
    for(let i=0;i<steps;i++){player.tick(100);target.tick(100);s.afterTick(100);}
    const p=[...player.position],t=[...target.position];s.cancel();
    assert.equal(count,0);assert.deepEqual(player.position,p);assert.deepEqual(target.position,t);
    run(player,'working');run(target,'working');
  }
});
test('开始交流时资源不足会取消并恢复双方，不重复结算',()=>{
  const player=seated('A01'),target=seated('G04');let attempts=0;
  const s=new Session({player,target,ref:'npc:test',kind:'advice',day:1,onBegin:()=>{attempts++;throw Error('行动力不足');}});
  drive(s);assert.equal(s.state,'cancelled');assert.equal(s.reason,'行动力不足');
  s.afterTick(1000);s.cancel();assert.equal(attempts,1);
  run(player,'working');run(target,'working');
});
test('中断接水途中和休息中活动，交流后继续原活动',()=>{
  const player=seated('A01'),target=seated('G04');player.water();player.tick(400);target.visit('lounge');run(target,'resting');
  const s=new Session({player,target,ref:'npc:test',kind:'advice',day:1,onBegin:()=>({})});
  drive(s);run(player,'drinking');run(target,'resting');
});
test('手动停留期间社交不会被自动回座打断，交流后重新停留 5 秒',()=>{
  const player=new W.PlayerRoutine(map,'3:A01'),target=new W.PlayerRoutine(map,'3:G04');
  run(player,'working');run(target,'working');
  player.moveTo([850,800]);run(player,'atPoint');player.tick(4500);
  const session=new Session({player,target,ref:'npc:test',kind:'chat',day:1,onBegin:()=>({reply:'你好'})});
  drive(session,'talking');session.afterTick(5000);assert.equal(session.state,'talking');
  assert.notEqual(player.phase,'returning');drive(session);
  run(player,'atPoint');assert.equal(player.elapsed,0);
  player.tick(4999);assert.equal(player.phase,'atPoint');player.tick(1);assert.equal(player.phase,'returning');
  run(player,'working');
});

test('未安排工位的玩家仍可交流，结束后回到电梯厅',()=>{
  const player=new W.PlayerRoutine(map),target=seated('G04');
  const s=new Session({player,target,ref:'npc:test',kind:'chat',day:1,onBegin:()=>({})});
  drive(s);run(player,'waiting');assert.deepEqual(player.position,W.ENTRY);run(target,'working');
});
test('路径规划失败不改变双方原活动；日期或工位变更可检测',()=>{
  const player=seated('A01'),target=seated('G04'),before=player.captureSocial(),original=player.planSocial;
  player.planSocial=()=>{throw Error('无路线');};
  assert.throws(()=>new Session({player,target,ref:'npc:test',kind:'chat',day:1,onBegin:()=>({})}),/到达/);
  assert.deepEqual(player.captureSocial(),before);assert.equal(target.phase,'working');player.planSocial=original;
  const s=new Session({player,target,ref:'npc:test',kind:'chat',day:1,onBegin:()=>({})});
  assert.equal(s.valid(1),true);assert.equal(s.valid(2),false);s.cancel();
});
test('多回合对话按顺序交替播放，最后一轮结束才恢复活动',()=>{
  const rounds=[['第一句','第一答'],['第二句','第二答'],['第三句','第三答']];
  const result={line:rounds[0][0],reply:rounds[0][1],rounds};
  assert.equal(duration(result),18000);
  assert.deepEqual([0,3000,6000,9000,12000,15000].map(ms=>turnAt(result,ms).text),['第一句','第一答','第二句','第二答','第三句','第三答']);
  const player=seated('A01'),target=seated('G04');
  const session=new Session({player,target,ref:'npc:test',kind:'argue',day:1,onBegin:()=>result});
  drive(session,'talking');
  session.afterTick(17900);assert.equal(session.state,'talking');
  session.afterTick(100);assert.equal(session.state,'completed');
  run(player,'working');run(target,'working');
  assert.equal(duration({line:'你好',reply:'你好'}),6500);
  assert.equal(turnAt({line:'你好',reply:'你好'},2400).speaker,1);
});
