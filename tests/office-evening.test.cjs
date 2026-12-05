const test=require('node:test'),assert=require('node:assert/strict'),Career=require('../dist/career.js');
test('未加载自主加班模块时实习生安全回退为18点下班',()=>{
 for(let seed=0;seed<100;seed++){
  const c={day:2,officeShift:{day:2,seed}};
  assert.equal(Career.departure(c,'talent:0'),1080);
  assert.equal(Career.departure(JSON.parse(JSON.stringify(c)),'talent:152'),1080);
  assert.equal(Career.departure(c,'player'),1365);
 }
});
test('18点继续流动，23点加速，午夜暂停结算，清晨恢复且不重复结算',()=>{
 const c={day:1,officeClock:{minute:1079,speed:1,paused:false}};
 Career.clockTick(c,1000);assert.equal(c.officeClock.minute,1080.5);assert.equal(c.officeClock.paused,false);
 c.officeClock.minute=1379.25;Career.clockTick(c,1000);assert.equal(c.officeClock.minute,1395);
 c.officeClock.minute=1440;assert.equal(Career.clockLabel(c),'00:00');assert.equal(Career.clockPhase(c),'night');
 assert.equal(Career.clockTick(c,60000).ended,true);assert.equal(c.officeClock.minute,1440);assert.equal(Career.clockLabel(c),'00:00');assert.equal(c.day,1);
 assert.equal(Career.clockTick(c,500).ended,false);assert.equal(Career.clockToggle(c),false);
 c.day++;c.officeClock.settled=true;c.officeClock.paused=false;c.officeClock.minute=1800;assert.equal(Career.clockPhase(c),'dawn');
 const result=Career.clockTick(c,60000);assert.equal(result.morning,true);assert.equal(result.ended,false);assert.equal(c.officeClock.minute,540);assert.equal(c.officeClock.settled,false);assert.equal(c.officeClock.paused,false);assert.equal(c.day,2);
});
test('加班名单可存档复现，普通下班与加班并存，所有人最晚23点离开',()=>{
 let overtime=0,normal=0,mixed=0;
 for(let seed=0;seed<100;seed++){
  const c={day:2,officeShift:{day:2,seed}},times=Array.from({length:40},(_,i)=>Career.departure(c,'npc:'+i));
  assert.ok(times.every(t=>t>=1080&&t<=1380));
  const copy=JSON.parse(JSON.stringify(c));assert.deepEqual(times,times.map((_,i)=>Career.departure(copy,'npc:'+i)));
  if(times.some(t=>t>1105)){overtime++;if(times.some(t=>t<=1105))mixed++;}else normal++;
 }
 assert.ok(overtime>0&&normal>0&&mixed>0);
});
test('晚上仍可暂停和恢复，存档不会把时钟截回18点',()=>{
 const c={day:2,officeClock:{minute:1500,speed:2,paused:true,settled:true}};assert.equal(Career.clock(c).minute,1500);
 assert.equal(Career.clockTick(c,500).simMs,0);Career.clockToggle(c);Career.clockTick(c,500);assert.equal(c.officeClock.minute,1530);
});
test('下班时先走出洗手间，再经过电梯和大堂离开',()=>{
 const Office=require('../dist/office.js'),W=require('../dist/office-walk.js'),r=new W.PlayerRoutine(W.buildMap(Office.DESKS),'3:A01');r.restoreAtWork();r.visit('mensRoom');
 for(let n=0;n<3000&&r.phase!=='usingMensRoom';n++)r.tick(100);assert.equal(r.phase,'usingMensRoom');
 for(let n=0;n<3000&&r.phase!=='away';n++){r.goHome();r.tick(100);}
 assert.equal(r.phase,'away');assert.equal(r.floor,0);assert.equal(r.error,null);
});
