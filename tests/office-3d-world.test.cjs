const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function setup(arrived=true){
 const x={console,URLSearchParams,location:{search:''}};x.window=x;vm.createContext(x);
 for(const f of ['career','office','office-walk','office-3d-floor','office-3d-layout','office-3d-life','office-3d-clock','office-3d-world'])vm.runInContext(fs.readFileSync(`dist/${f}.js`,'utf8'),x);
 x.OfficeCharacters={resolve:()=>({id:2})};
 const people=[{id:0,name:'甲',state:'已入职',role:'产品实习生'},{id:1,name:'乙',state:'已入职',role:'产品实习生'}],c=x.Career.init(people);
 x.Office.assign(c,people,3,'A01','player');x.Office.assign(c,people,3,'G04','talent:0');x.Office.assign(c,people,4,'B02','talent:1');
 if(arrived)c.office.attendance={day:c.day,arrived:{player:true,'talent:0':true,'talent:1':true}};
 const w=new x.Office3DWorld.World(c,people);
 const until=fn=>{for(let n=0;n<12000&&!fn();n++)w.step(.05);assert.ok(fn(),JSON.stringify([...w.records.keys()].map(ref=>w.status(ref))));};
 return {x,c,people,w,until};
}
test('all floors share a world; lobby arrivals are recorded once and reload at desks',()=>{
 const {x,c,people,w,until}=setup(false);w.auto=false;
 assert.equal(w.status('player').floor,1);until(()=>[...w.records.values()].every(r=>r.a.state==='working'));
 assert.equal(c.office.attendance.arrived.player,true);assert.equal(w.floors.get(4).actors[0].homeFloor,4);
 w.checkpoint();const restored=new x.Office3DWorld.World(c,people);assert.equal(restored.journeys.size,0);assert.equal(restored.status('player').state,'working');
 c.day++;const tomorrow=new x.Office3DWorld.World(c,people);assert.equal(tomorrow.status('player').floor,1);
});
test('autonomous coworkers use staggered timers on other floors without moving the player or spending AP',()=>{
 const {c,w,until}=setup();const ap=c.ap;until(()=>w.records.get('talent:1').visits>0);
 assert.equal(w.records.get('talent:0').visits,1);assert.equal(w.status('player').state,'working');assert.equal(c.ap,ap);
});
test('meal uses the original 2F pickup and seated routine and returns to the home desk',()=>{
 const {w,until}=setup();w.auto=false;assert.equal(w.command('player','eat'),true);
 until(()=>w.status('player').floor===2);assert.equal(w.records.get('player').a.hidden,true);
 until(()=>w.status('player').state==='orderingFood');until(()=>w.status('player').state==='eating');
 const seat=w.journeys.get('player').diningSeat;assert.ok(seat);until(()=>w.status('player').state==='working');assert.equal(w.journeys.size,0);
});
test('meal save/load keeps the restaurant position and allows an early return',()=>{
 const {x,c,people,w,until}=setup();w.auto=false;w.command('player','eat');until(()=>w.status('player').state==='eating');w.checkpoint();
 const old=w.journeys.get('player'),restored=new x.Office3DWorld.World(c,people);restored.auto=false;
 assert.deepEqual(restored.journeys.get('player').position,old.position);assert.equal(restored.journeys.get('player').diningSeat.id,old.diningSeat.id);
 assert.equal(restored.command('player','return'),true);for(let n=0;n<6000&&restored.status('player').state!=='working';n++)restored.step(.05);
 assert.equal(restored.status('player').state,'working');
});
test('lunch is once per day, shared pause freezes every floor, and layout reset preserves journeys',()=>{
 const {x,c,w,until}=setup();x.Career.clock(c).minute=720;w.step(.05);assert.equal(w.records.get('talent:0').lunched,true);assert.equal(w.records.get('talent:1').lunched,true);
 until(()=>w.status('talent:1').floor===2);w.resetFloor(4,w.floors.get(4).layout);assert.equal(w.status('talent:1').floor,2);assert.equal(w.records.get('talent:1').a.hidden,true);
 const clock=new x.Office3DClock.Clock(c,{snapshot:()=>null,step:dt=>w.step(dt),cancel(){}}),times=[...w.floors.values()].map(l=>l.time);
 clock.step(5,{reading:true});assert.deepEqual([...w.floors.values()].map(l=>l.time),times);
 until(()=>[...w.records.values()].every(r=>r.a.state==='working'));w.step(.05);assert.equal(w.journeys.size,0);
});
test('restaurant seats are reserved before departure and never duplicated across floors',()=>{
 const {x,c,people}=setup();
 for(let n=2;n<12;n++){people.push({id:n,name:'成员'+n,state:'已入职',role:'产品实习生'});x.Office.assign(c,people,5,x.Office.DESKS[n].id,'talent:'+n);c.office.attendance.arrived['talent:'+n]=true;}
 const w=new x.Office3DWorld.World(c,people);w.auto=false;
 const started=[...w.records.keys()].filter(ref=>w.command(ref,'eat'));assert.equal(started.length,x.OfficeWalk.DINING_SEATS.length);
 for(let n=0;n<5000&&w.meals.size;n++){
  w.step(.05);const ids=[...w.meals.values()].map(s=>s.id);assert.equal(new Set(ids).size,ids.length);
 }
 assert.equal(w.meals.size,0);assert.ok(started.every(ref=>w.status(ref).floor!==2));
});
test('a player without an assigned desk remains available at the office entrance after a renderer handoff',()=>{
 const {x,c,people}=setup();x.Office.unassign(c,people,3,'A01');
 const w=new x.Office3DWorld.World(c,people),r=new x.OfficeWalk.PlayerRoutine(w.map,null);r.beginCommute();
 w.adopt([{member:{ref:'player'},routine:r}]);assert.equal(w.status('player').state,'idle');assert.equal(w.status('player').floor,3);assert.equal(w.records.get('player').a.hidden,false);
});
test('coworkers leave at distinct saved times, lights-out clears every floor and tomorrow restarts arrivals',()=>{
 const {x,c,people,w,until}=setup();w.auto=false;
 let chosen=false;for(let seed=0;seed<1000;seed++){c.officeShift={day:c.day,seed};if(x.Career.departure(c,'talent:0')<=1105&&x.Career.departure(c,'talent:1')>1200){chosen=true;break;}}
 assert.ok(chosen);x.Career.clock(c).minute=1110;w.step(.1);
 assert.equal(w.records.get('talent:0').departing,true);assert.equal(w.records.get('talent:1').a.state,'working');
 until(()=>w.records.get('talent:0').a.state==='away');assert.equal(w.records.get('talent:1').a.state,'working');
 x.Career.clock(c).minute=1380;w.step(.1);assert.ok([...w.records.values()].every(r=>r.a.hidden&&r.a.state==='away'));
 w.checkpoint();const restored=new x.Office3DWorld.World(c,people);assert.ok([...restored.records.values()].every(r=>r.a.hidden));
 c.day++;x.Career.clockReset(c);const tomorrow=new x.Office3DWorld.World(c,people);assert.equal(tomorrow.status('player').floor,1);assert.equal(tomorrow.status('player').hidden,false);
});
test('2D routines walk out via the lobby and stay away until the next commute',()=>{
 const {x,w}=setup(),r=new x.OfficeWalk.PlayerRoutine(w.map,'3:A01');r.restoreAtWork();r.goHome();
 for(let n=0;n<2400&&r.phase!=='away';n++)r.tick(100);
 assert.equal(r.phase,'away');assert.equal(r.floor,0);r.tick(100000);assert.equal(r.phase,'away');
 r.beginCommute();assert.equal(r.floor,1);assert.equal(r.activity,'commute');
});
