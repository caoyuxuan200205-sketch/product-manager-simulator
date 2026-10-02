const test=require('node:test'),assert=require('node:assert/strict');
const O=require('../dist/office.js'),W=require('../dist/office-walk.js'),map=W.buildMap(O.DESKS);
const until=(r,phase)=>{for(let i=0;i<1200&&r.phase!==phase;i++)r.tick(100);assert.equal(r.phase,phase);};

test('3–5F 员工上班先从 1F 大门行走，乘电梯后才进入目标层工位',()=>{
  for(const floor of [3,4,5]){
    const r=new W.PlayerRoutine(map,floor+':G04');r.beginCommute();
    assert.equal(r.floor,1);assert.deepEqual(r.position,W.LOBBY_ENTRANCE);
    for(let i=0;i<1200&&r.phase==='toWorkElevator';i++){
      const before=[...r.position];r.tick(100);assert.equal(r.floor,1);
      assert.ok(W.distance(before,r.position)<=6.501,'lobby travel must not teleport');
    }
    assert.equal(r.phase,'boardingWorkElevator');assert.deepEqual(r.position,W.LOBBY_ROUTE.at(-1));
    r.tick(1300);assert.equal(r.floor,1);r.tick(100);assert.equal(r.floor,floor);
    assert.equal(r.phase,'arrivingWorkElevator');until(r,'working');
    assert.deepEqual(r.position,map.seat('G04').foot);
  }
});

test('错峰延迟与上班路程均响应暂停；入场中改派工位沿用新楼层',()=>{
  const r=new W.PlayerRoutine(map,'3:A01');r.beginCommute(1500);r.tick(500);
  r.paused=true;const before=r.snapshot();r.tick(10000);assert.deepEqual(r.snapshot(),before);
  r.paused=false;r.tick(1000);assert.deepEqual(r.position,W.LOBBY_ENTRANCE);
  r.tick(100);assert.notDeepEqual(r.position,W.LOBBY_ENTRANCE);
  const position=[...r.position];r.sync('5:B01');assert.deepEqual(r.position,position);assert.equal(r.floor,1);
  until(r,'arrivingWorkElevator');assert.equal(r.floor,5);
  r.sync('4:C01');until(r,'working');assert.equal(r.floor,4);assert.deepEqual(r.position,map.seat('C01').foot);
});

test('未分配工位者在大堂候梯，安排工位后继续乘梯；次日可重新从入口上班',()=>{
  const r=new W.PlayerRoutine(map);r.beginCommute();until(r,'waitingForDesk');
  assert.equal(r.floor,1);r.sync('3:A01');until(r,'working');
  r.beginCommute();assert.equal(r.floor,1);assert.equal(r.phase,'toWorkElevator');
  assert.deepEqual(r.position,W.LOBBY_ENTRANCE);until(r,'working');assert.equal(r.floor,3);
});
