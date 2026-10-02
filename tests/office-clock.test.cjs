const test=require('node:test'),assert=require('node:assert/strict');
const Career=require('../dist/career.js');

const people=()=>[{id:0,name:'测试',portraitId:1,skills:[],state:'待面试',channel:'hr'}];

test('默认工作日从 09:00 到 18:00，1 倍速耗时 12 分钟',()=>{
  const c=Career.init(people());
  assert.equal(Career.clockLabel(c),'09:00');
  assert.equal(Career.clock(c).paused,false);
  let result=Career.clockTick(c,4*60*1000);
  assert.equal(result.ended,false);assert.equal(Career.clockLabel(c),'12:00');
  result=Career.clockTick(c,8*60*1000);
  assert.equal(result.ended,true);assert.equal(Career.clockLabel(c),'18:00');
  assert.equal(Career.clock(c).paused,true);
  assert.deepEqual(Career.clockTick(c,1000),{simMs:0,ended:false});
  assert.equal(Career.clockToggle(c),false,'18:00 不能重新启动当天时钟');
});

test('暂停不消耗时间，2 倍速六分钟到下班，日结才重置到次日',()=>{
  const ps=people(),c=Career.init(ps);
  Career.clockPause(c);assert.deepEqual(Career.clockTick(c,60000),{simMs:0,ended:false});
  Career.clockSpeed(c);assert.equal(Career.clock(c).speed,2);
  assert.equal(Career.clockToggle(c),true);
  assert.equal(Career.clockTick(c,6*60*1000).ended,true);
  assert.equal(c.day,1,'到 18:00 不自动跨天');
  Career.next(c,ps);
  assert.equal(c.day,2);assert.equal(Career.clockLabel(c),'09:00');
  assert.equal(Career.clock(c).speed,2);assert.equal(Career.clock(c).paused,true);
});

test('保存时刻，载入旧档默认为 09:00；载入时不补算离线时间',()=>{
  const ps=people(),c=Career.init(ps),data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
  Career.clockTick(c,80000);const minute=Career.clock(c).minute;
  Career.save(storage,1,{career:c},ps);
  const restored=Career.load(storage,1).state.career;
  assert.equal(Career.clock(restored).minute,minute);
  assert.equal(Career.clock(restored).paused,true);
  delete c.officeClock;Career.save(storage,2,{career:c},ps);
  const legacy=Career.load(storage,2).state.career;
  assert.equal(Career.clockLabel(legacy),'09:00');
  assert.equal(Career.clock(legacy).paused,true);
});
