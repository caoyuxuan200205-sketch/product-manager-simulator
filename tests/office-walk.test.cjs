const test=require('node:test'),assert=require('node:assert/strict');
const O=require('../dist/office.js'),W=require('../dist/office-walk.js'),MAP=W.buildMap(O.DESKS);
const runUntil=(r,phase,limit=60000)=>{for(let t=0;t<limit&&r.phase!==phase;t+=100)r.tick(100);assert.equal(r.phase,phase);};
const assertPointNear=(actual,expected)=>assert.ok(W.distance(actual,expected)<1e-6,`${actual} should match ${expected}`);
test('28 个工位均可从电梯到达，并可前往茶水区，路线避开桌椅及房间',()=>{
  for(const d of O.DESKS){
    const seat=MAP.seat(d.id);assert.ok(MAP.walkable(seat.approach),d.id);
    for(const [a,b] of [[W.ENTRY,seat.approach],[seat.approach,W.PANTRY]]){
      const route=MAP.path(a,b);assert.ok(route.length>=2);
      for(let i=1;i<route.length;i++){
        const from=route[i-1],to=route[i],n=Math.ceil(W.distance(from,to)/2);
        for(let s=0;s<=n;s++){const p=[from[0]+(to[0]-from[0])*s/n,from[1]+(to[1]-from[1])*s/n];assert.ok(MAP.walkable(p),`${d.id} route crosses furniture at ${p}`);}
      }
    }
  }
});
test('电梯→工位工作→主动接水→喝水→回原工位完整循环',()=>{
  const r=new W.PlayerRoutine(MAP,'1:A01');assert.equal(r.phase,'arriving');runUntil(r,'working');assert.deepEqual(r.position,MAP.seat('A01').foot);
  assert.equal(r.water(),true);assert.equal(r.phase,'toPantry');runUntil(r,'drinking');assertPointNear(r.position,W.PANTRY);
  r.tick(5500);assert.equal(r.phase,'returning');runUntil(r,'working');assert.deepEqual(r.position,MAP.seat('A01').foot);assert.equal(r.visits,1);assert.equal(r.workTime,150000);
});
test('暂停不推进位置与停留时长，继续后恢复；零与非数值时间安全',()=>{
  const r=new W.PlayerRoutine(MAP,'1:C01');r.tick(200);r.paused=true;const before=r.snapshot();r.tick(5000);assert.deepEqual(r.snapshot(),before);
  r.paused=false;r.tick(1000);assert.notDeepEqual(r.position,before.position);const t=r.time;r.tick(NaN);r.tick(-100);assert.equal(r.time,t);
});
test('同一工位重复挂载不重新入场，换座重新寻路，跨楼层从电梯进入',()=>{
  const r=new W.PlayerRoutine(MAP,'1:A01');runUntil(r,'working');r.tick(2000);r.sync('1:A01');assert.equal(r.phase,'working');assert.equal(r.elapsed,2000);
  r.sync('1:G04');assert.equal(r.phase,'arriving');runUntil(r,'working');assert.deepEqual(r.position,MAP.seat('G04').foot);
  r.sync('2:B02');assert.equal(r.floor,2);assert.deepEqual(r.position,W.ENTRY);runUntil(r,'working');assert.deepEqual(r.position,MAP.seat('B02').foot);
});
test('未安排时留在电梯厅，移出工位后回电梯，不继续去已释放的座位',()=>{
  const r=new W.PlayerRoutine(MAP);r.tick(60000);assert.equal(r.phase,'waiting');assert.equal(r.water(),false);
  r.sync('1:F03');runUntil(r,'working');r.sync(null);assert.equal(r.phase,'leaving');runUntil(r,'waiting');assert.deepEqual(r.position,W.ENTRY);assert.equal(r.seatKey,null);
});
test('接水途中可返回工位，行走位置连续，无瞬间跳跃',()=>{
  const r=new W.PlayerRoutine(MAP,'1:D03');runUntil(r,'working');r.water();r.tick(700);const previous=[...r.position];r.returnToDesk();assert.deepEqual(r.position,previous);
  for(let n=0;n<1000&&r.phase!=='working';n++){const before=[...r.position];r.tick(100);assert.ok(W.distance(before,r.position)<=6.501);}
  assert.equal(r.phase,'working');
});
test('六个目的地均可到达、停留后自动返回工位；无工位时不可前往',()=>{
  const free=new W.PlayerRoutine(MAP);assert.equal(free.visit('meeting'),false);
  for(const [name,spot] of Object.entries(W.SPOTS)){
    const r=new W.PlayerRoutine(MAP,'1:A01');runUntil(r,'working');
    assert.equal(r.visit(name),true,name);assert.equal(r.phase,spot.go);
    runUntil(r,spot.stay);assertPointNear(r.position,spot.portal?spot.inside:spot.point);
    r.tick(spot.dwell);if(spot.portal)runUntil(r,'returning');else assert.equal(r.phase,'returning');
    runUntil(r,'working');assert.deepEqual(r.position,MAP.seat('A01').foot);
  }
});
test('男女洗手间分别停留，离开后恢复人物显示并按原路线返回',()=>{
  for(const [name,stay] of [['mensRoom','usingMensRoom'],['womensRoom','usingWomensRoom']]){
    const r=new W.PlayerRoutine(MAP,'2:G04');runUntil(r,'working');
    assert.equal(r.visit(name),true);runUntil(r,stay);assert.equal(r.snapshot().status.includes('洗手间'),true);
    assert.equal(r.returnToDesk(),true);runUntil(r,'working');assert.deepEqual(r.position,MAP.seat('G04').foot);
  }
});
test('停留期间可随时叫回工位',()=>{
  const r=new W.PlayerRoutine(MAP,'1:B02');runUntil(r,'working');r.visit('lounge');
  runUntil(r,'resting');assert.equal(r.returnToDesk(),true);runUntil(r,'working');
  assert.deepEqual(r.position,MAP.seat('B02').foot);
});

test('排队接水时可以主动回工位',()=>{
  const r=new W.PlayerRoutine(MAP,'1:B02');runUntil(r,'working');r.water();runUntil(r,'drinking');
  r.phaseTo('waterQueue');assert.equal(r.returnToDesk(),true);runUntil(r,'working');
  assert.deepEqual(r.position,MAP.seat('B02').foot);
});

test('28 个工位往返所有活动点，整条路线含末段均不穿家具或会议室墙体',()=>{
  for(const desk of O.DESKS){
    const start=MAP.seat(desk.id).approach;
    for(const spot of Object.values(W.SPOTS)){
      const stops=spot.portal?[start,spot.portal]:[start,...spot.via,spot.point];
      for(let i=1;i<stops.length;i++){
        const path=MAP.path(stops[i-1],stops[i]);
        for(let k=1;k<path.length;k++)assert.ok(MAP.clear(path[k-1],path[k]),desk.id+' outbound');
      }
      const back=MAP.path(spot.portal||spot.point,start);
      for(let k=1;k<back.length;k++)assert.ok(MAP.clear(back[k-1],back[k]),desk.id+' return');
    }
  }
});

test('禁止把桌面当目的地，最后一段不能强行接到障碍内部',()=>{
  assert.equal(MAP.walkable([700,420]),false);
  assert.throws(()=>MAP.path(W.ENTRY,[700,420]),/不在可通行区域/);
  assert.throws(()=>MAP.path([700,420],W.ENTRY),/不在可通行区域/);
});

test('会议室停靠点在室内，路线只通过指定门洞进出',()=>{
  const spot=W.SPOTS.meeting;
  assert.ok(W.inside(spot.point,W.MEETING_ROOM));
  const path=MAP.path(W.ENTRY,spot.point);let crossing=null;
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],n=Math.ceil(W.distance(a,b));
    for(let j=1;j<=n;j++){
      const p=[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n];
      if(W.inside(p,W.MEETING_ROOM)){crossing=p;break;}
    }
    if(crossing)break;
  }
  assert.ok(crossing);assert.ok(W.distance(crossing,[590,376])<24,JSON.stringify(crossing));
});

test('刚离开椅子便叫回或改座，不会因仍在椅子范围内而寻路失败',()=>{
  const r=new W.PlayerRoutine(MAP,'1:A01');runUntil(r,'working');r.water();r.tick(100);
  assert.equal(r.returnToDesk(),true);runUntil(r,'working');
  r.water();r.tick(100);r.sync('1:D03');assert.equal(r.error,null);runUntil(r,'working');
  assert.deepEqual(r.position,MAP.seat('D03').foot);
});

test('餐厅每个座位都有可通行的取餐和返程路线，不穿过餐台或餐桌',()=>{
  const map=W.DINING_MAP,via=W.DINING_SERVICE_VIA;
  assert.equal(new Set(W.DINING_SEATS.map(s=>s.pickup.join(','))).size,W.DINING_SEATS.length);
  assert.ok(map.clear(via[0],via[1]),'service aisle must be direct and clear');
  for(const seat of W.DINING_SEATS){
    assert.ok(map.walkable(seat.approach),seat.id+' approach');
    assert.ok(map.walkable(seat.pickup),seat.id+' pickup');
    assert.ok(W.inside(seat.plate,seat.table),seat.id+' plate must be on its visible tabletop');
    for(const [from,to] of [[W.ENTRY,via[0]],[via[0],via[1]],[via[1],seat.pickup],[seat.pickup,seat.approach],[seat.approach,W.ENTRY]]){
      const route=map.path(from,to);
      for(let i=1;i<route.length;i++){
        const a=route[i-1],b=route[i],n=Math.ceil(W.distance(a,b)/2);
        for(let step=0;step<=n;step++)assert.ok(map.walkable([a[0]+(b[0]-a[0])*step/n,a[1]+(b[1]-a[1])*step/n]),seat.id+' route crosses furniture');
      }
    }
  }
});

test('办公层经电梯到 2F 取餐、落座用餐，再乘电梯回原工位',()=>{
  const r=new W.PlayerRoutine(MAP,'3:A01');runUntil(r,'working');
  assert.equal(r.eat(W.DINING_SEATS[0]),true);assert.equal(r.floor,3);
  runUntil(r,'boardingDiningElevator');assert.equal(r.floor,3);
  runUntil(r,'arrivingDiningElevator');assert.equal(r.floor,2);
  runUntil(r,'eating',120000);assert.deepEqual(r.position,W.DINING_SEATS[0].foot);
  assert.equal(r.diningSeat.id,'C01');
  runUntil(r,'boardingReturnElevator',120000);assert.equal(r.floor,2);
  runUntil(r,'arrivingReturnElevator');assert.equal(r.floor,3);
  runUntil(r,'working',120000);assert.deepEqual(r.position,MAP.seat('A01').foot);
  assert.equal(r.visits,1);assert.equal(r.diningSeat,null);
});

test('用餐时可提前回工位；改到 5F 后从餐厅电梯抵达新楼层',()=>{
  const r=new W.PlayerRoutine(MAP,'4:B01');runUntil(r,'working');r.eat(W.DINING_SEATS[2]);runUntil(r,'eating',120000);
  r.paused=true;const paused=r.snapshot();r.tick(3000);assert.deepEqual(r.snapshot(),paused);r.paused=false;
  r.sync('5:G04');assert.equal(r.phase,'toDiningExit');
  runUntil(r,'arrivingReturnElevator',120000);assert.equal(r.floor,5);
  runUntil(r,'working',120000);assert.equal(r.seatKey,'5:G04');
  assert.deepEqual(r.position,MAP.seat('G04').foot);
});

test('刚发出去吃饭指令就取消或换楼层，仍从原椅子走向电梯',()=>{
  const cancelled=new W.PlayerRoutine(MAP,'3:A01');runUntil(cancelled,'working');cancelled.eat(W.DINING_SEATS[0]);
  assert.equal(cancelled.returnToDesk(),true);runUntil(cancelled,'working');assert.equal(cancelled.floor,3);
  const moved=new W.PlayerRoutine(MAP,'3:A01');runUntil(moved,'working');moved.eat(W.DINING_SEATS[0]);moved.sync('5:B01');
  assert.equal(moved.error,null);runUntil(moved,'working',120000);assert.equal(moved.floor,5);
  assert.deepEqual(moved.position,MAP.seat('B01').foot);
});
