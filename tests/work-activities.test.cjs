const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function boot(){
 const x={console};x.window=x;vm.createContext(x);
 for(const f of ['career.js','project.js','intern-shifts.js','work-activities.js'])vm.runInContext(fs.readFileSync('dist/'+f,'utf8'),x);
 const people=[{id:0,name:'小林',portraitId:1,role:'产品经理',channel:'hr',state:'已入职',skills:[],major:'计算机',offer:{salary:200},archetype:{realAbilities:{product:75,ai:75,data:75,execution:75}}}];
 const c=x.Career.init(people);people[0].state='已入职';x.people=people;x.Project.ensure(c,people);const pr=c.projects[0];c.project=pr;
 const t=pr.tasks[0];t.deps=[];x.Project.assignSeat(c,people,t.id,1,'player');
 return {x,c,people,pr,t,W:x.WorkActivities,P:x.Project,C:x.Career};
}
function advance(z,minutes){z.C.clock(z.c).paused=false;z.C.clockTick(z.c,minutes*60000/90);}

test('new focused work suspends project output and restores it automatically on completion',()=>{
 const z=boot();z.t.effort=100000;advance(z,10);const before=z.t.progress;
 const assignment=z.W.sync(z.c).find(a=>a.kind==='project'),a=z.W.start(z.c,'research',{title:'临时用户访谈'});
 advance(z,20);assert.equal(a.elapsed,20);assert.equal(z.t.progress,before);assert.equal(assignment.paused,false);
 assert.deepEqual([...z.W.activeRows(z.c).map(a=>a.id)],[a.id]);
 advance(z,25);assert.equal(z.W.ensure(z.c).history.filter(h=>h.id===a.id).length,1);
 advance(z,10);assert.ok(z.t.progress>before);assert.equal(assignment.paused,false);assert.equal(z.t.seats[0].assignee,'player');
});

test('nested focused work resumes in order after save/reload without losing partial progress',()=>{
 const z=boot();z.t.effort=100000;const older=z.W.start(z.c,'research',{title:'用户访谈'});advance(z,10);
 const newer=z.W.start(z.c,'check',{taskId:z.t.id,projectId:z.pr.id,title:'临时检查'});advance(z,15);
 assert.equal(older.elapsed,10);assert.equal(newer.elapsed,15);assert.equal(z.t.progress,0);
 z.c=JSON.parse(JSON.stringify(z.c));z.pr=z.c.projects[0];z.t=z.pr.tasks[0];
 advance(z,15);assert.equal(z.W.sync(z.c).find(a=>a.id===older.id).elapsed,10);
 advance(z,35);assert.equal(z.W.ensure(z.c).history.length,2);assert.equal(z.t.progress,0);
 advance(z,5);assert.ok(z.t.progress>0);
 assert.deepEqual([...z.W.ensure(z.c).history.map(a=>a.id)],[older.id,newer.id]);
});

test('focus only interrupts participating actors and preserves an explicit manual pause',()=>{
 const z=boot();z.t.effort=100000;z.P.unlockSeat(z.c,z.t.id,2);z.P.assignSeat(z.c,z.people,z.t.id,2,0);
 const rows=z.W.sync(z.c),player=rows.find(a=>a.actors.includes('player')),intern=rows.find(a=>a.actors.includes('talent:0'));
 z.W.start(z.c,'research',{title:'玩家访谈'});advance(z,15);
 assert.equal(player.elapsed,0);assert.equal(intern.elapsed,15);
 player.paused=true;advance(z,30);const elapsed=player.elapsed;advance(z,10);
 assert.equal(player.elapsed,elapsed);assert.equal(player.paused,true);assert.ok(intern.elapsed>15);
});

test('shared focus suspends both participants; failed work releases the automatic hold',()=>{
 const z=boot();z.t.effort=100000;z.P.unlockSeat(z.c,z.t.id,2);z.P.assignSeat(z.c,z.people,z.t.id,2,0);
 const a=z.P.coach(z.c,z.people,0,'ai');advance(z,15);assert.equal(z.t.progress,0);assert.equal(a.elapsed,15);
 z.people[0].development.guidedDay=z.c.day;advance(z,15);
 assert.equal(z.W.ensure(z.c).history.find(h=>h.id===a.id).cancelled,true);
 advance(z,10);assert.ok(z.t.progress>0);assert.ok(z.W.sync(z.c).every(a=>!a.paused));
});

test('pausing the foreground resumes prior work, while an invalid request leaves work untouched',()=>{
 const z=boot();z.t.effort=100000;const a=z.W.start(z.c,'research',{title:'访谈'});advance(z,10);
 a.paused=true;advance(z,10);const progress=z.t.progress;assert.ok(progress>0);assert.equal(a.elapsed,10);
 assert.throws(()=>z.W.start(z.c,'invalid'),/未知工作活动/);advance(z,10);assert.ok(z.t.progress>progress);assert.equal(a.paused,true);
});
test('intern stops exactly at 18:00, preserves assignment on reload and resumes next morning',()=>{
 const z=boot();z.P.unassignSeat(z.c,z.people,z.t.id,1);z.P.assignSeat(z.c,z.people,z.t.id,1,0);
 z.people[0].mindset={morale:20,burnout:0,loyalty:50};
 z.t.effort=100000;z.c.officeClock.minute=1079.5;
 advance(z,2);assert.equal(z.W.sync(z.c)[0].elapsed,.5);
 const progress=z.t.progress;advance(z,60);assert.equal(z.t.progress,progress);
 z.c=JSON.parse(JSON.stringify(z.c));advance(z,20);
 assert.equal(z.W.sync(z.c)[0].elapsed,.5);assert.equal(z.c.projects[0].tasks[0].seats[0].assignee,0);
 z.c.day++;z.C.clockReset(z.c);advance(z,30);assert.equal(z.W.sync(z.c)[0].elapsed,30.5);
});
test('shared mentoring waits overnight without blocking the player solo work',()=>{
 const z=boot();z.c.officeClock.minute=1070;z.t.effort=100000;
 z.people[0].mindset={morale:20,burnout:0,loyalty:50};
 const a=z.W.start(z.c,'coach',{personId:0,focus:'product',actors:['player','talent:0']});
 advance(z,10);const elapsed=a.elapsed,progress=z.t.progress;
 advance(z,60);assert.equal(a.elapsed,elapsed);assert.ok(z.t.progress>progress);
 z.c.day++;z.C.clockReset(z.c);advance(z,60);assert.ok(z.W.ensure(z.c).history.some(h=>h.id===a.id));
});
test('free decisions do not consume AP or time; manual pause stops all work',()=>{
 const z=boot(),{c,C,t,W}=z;const before=C.clock(c).minute; c.ap=0;C.spend(c,99);assert.equal(c.ap,0);assert.equal(C.clock(c).minute,before);
 C.clockPause(c);C.clockTick(c,60000);assert.equal(t.progress,0);assert.equal(C.clock(c).minute,before);
 advance(z,45);assert.ok(t.progress>0);const p=t.progress;W.pauseAll(c);advance(z,45);assert.equal(t.progress,p);
});
test('same actor splits production across assignments instead of moving seats',()=>{
 const a=boot(),b=boot();const t2=structuredClone(b.t);t2.id='parallel';t2.name='并行任务';t2.seats.forEach(s=>s.assignee=null);b.pr.tasks.push(t2);b.P.assignSeat(b.c,b.people,t2.id,1,'player');
 advance(a,45);advance(b,45);assert.equal(b.t.seats[0].assignee,'player');assert.ok(Math.abs(b.t.progress-a.t.progress/2)<1e-7);assert.ok(t2.progress>0);
});
test('intern throughput is split and completion stops output',()=>{
 const z=boot();z.P.unassignSeat(z.c,z.people,z.t.id,1);z.P.assignSeat(z.c,z.people,z.t.id,1,0);const t2=structuredClone(z.t);t2.id='other';t2.seats.forEach(s=>s.assignee=null);z.pr.tasks.push(t2);z.P.assignSeat(z.c,z.people,t2.id,1,0);
 advance(z,120);assert.ok(z.t.progress>0&&t2.progress>0);assert.ok(z.W.sync(z.c).every(a=>Math.abs(a.elapsed-60)<1e-7));z.t.status='待验收';const before=z.t.progress;advance(z,20);assert.equal(z.t.progress,before);
});
test('90 minutes of personal writing completes once; time is not charged twice',()=>{
 const z=boot();z.W.pauseAll(z.c);const a=z.P.self(z.c,z.t.id);assert.equal(z.t.progress,0);assert.equal(a.duration,90);
 advance(z,89);assert.equal(z.t.progress,0);advance(z,1);assert.ok(z.t.progress>20);assert.equal(z.W.ensure(z.c).history.length,1);const p=z.t.progress;advance(z,20);assert.equal(z.t.progress,p);
});
test('interruption, serialization and next-day settlement preserve partial work',()=>{
 const z=boot();advance(z,30);const p=z.t.progress;z.C.clockPause(z.c);z.C.clockTick(z.c,60000);assert.equal(z.t.progress,p);
 const saved=JSON.parse(JSON.stringify(z.c));assert.ok(saved.workActivities.items[0].elapsed>0);
 z.P.tick(z.c,z.people);assert.equal(z.t.progress,p,'no end-of-day catch-up');z.c.day++;z.C.clockReset(z.c);advance(z,30);assert.ok(z.t.progress>p);
});
test('complete simulated workday, speed independence and overtime boundary',()=>{
 const a=boot(),b=boot();a.t.effort=b.t.effort=1000;b.C.clock(b.c).speed=2;
 advance(a,540);advance(b,270);assert.ok(Math.abs(a.t.progress-b.t.progress)<1e-6);assert.equal(a.C.clock(a.c).minute,1080);const p=a.t.progress;assert.ok(p>140&&p<160);
 advance(a,60);assert.ok(a.t.progress>p,'18:00 后加班仍产出');
 a.C.clock(a.c).minute=1365;const q=a.t.progress;advance(a,60);assert.equal(a.t.progress,q,'22:45 后不再产出');
});
test('interview takes 30 focus minutes; explicit pause and reload preserve it',()=>{
 const z=boot();z.W.pauseAll(z.c);z.x.state={career:z.c,started:{},finished:{},chats:{}};
 const a=z.W.start(z.c,'interview',{personId:0,title:'面试'});advance(z,15);a.paused=true;advance(z,40);assert.equal(a.elapsed,15);assert.equal(z.x.state.started[0],undefined);
 z.c.workActivities=JSON.parse(JSON.stringify(z.c.workActivities));z.c.workActivities.items.find(i=>i.id===a.id).paused=false;advance(z,15);assert.equal(z.x.state.started[0],true);
});
test('physical social/drink/commute does not simultaneously produce task output',()=>{
 const z=boot();z.x.OfficeActor={snapshot:()=>({phase:'drinking',paused:false})};advance(z,30);assert.equal(z.t.progress,0);assert.equal(z.C.clock(z.c).minute,570);
});
test('professional mentoring settles growth after 30 minutes, not on click',()=>{
 const z=boot();z.W.pauseAll(z.c);const p=z.people[0],before=p.development.totalXp;
 z.P.coach(z.c,z.people,0,'product');assert.equal(p.development.totalXp,before);advance(z,29);assert.equal(p.development.totalXp,before);advance(z,1);assert.ok(p.development.totalXp>before);assert.equal(p.development.guidedDay,z.c.day);
});
test('mentoring feedback records real XP and levels once, including equipment guidance bonus',()=>{
 const z=boot();z.W.pauseAll(z.c);const p=z.people[0];let consumed=0;
 z.x.EquipmentSystem={guidanceBonus:()=>{consumed++;return 3;}};
 p.development.levelXp=0;p.development.totalXp=0;p.development.xp.product=0;p.development.caps.product=95;
 const a=z.P.coach(z.c,z.people,0,'product');advance(z,30);
 const h=z.W.ensure(z.c).history.find(h=>h.id===a.id),s=h.growth.level;
 assert.equal(h.guidanceFeedback,'pending');assert.equal(s.before,1);assert.equal(s.after,2);
 assert.equal(s.experience,11);assert.equal(s.xp,3);assert.equal(s.threshold,20);assert.equal(consumed,1);
 advance(z,30);assert.equal(consumed,1);assert.equal(z.W.ensure(z.c).history.filter(h=>h.id===a.id).length,1);
 assert.equal(JSON.parse(JSON.stringify(z.c)).workActivities.history[0].growth.level.after,2);
});
test('XP-only and weighted task guidance feedback never invent an ability increase',()=>{
 const z=boot();z.W.pauseAll(z.c);z.people[0].development.level=2;z.people[0].development.totalXp=8;const a=z.P.coach(z.c,z.people,0,'data');advance(z,30);
 const s=z.W.ensure(z.c).history.find(h=>h.id===a.id).growth.level;
 assert.equal(s.before,s.after);assert.equal(s.experience,8);assert.equal(s.xp,8);
 z.c.day++;z.C.clockReset(z.c);z.P.unassignSeat(z.c,z.people,z.t.id,1);z.P.assignSeat(z.c,z.people,z.t.id,1,0);
 z.t.weights={product:.5,ai:.5};z.t.effort=100000;for(const item of z.W.sync(z.c))item.paused=true;
 const b=z.P.guide(z.c,z.people,0);advance(z,30);
 const h=z.W.ensure(z.c).history.find(h=>h.id===b.id);
 assert.equal(h.growth.skills.length,0);assert.equal(h.growth.level.experience,8);assert.equal(h.growth.level.before,h.growth.level.after);
 assert.equal(z.people[0].archetype.realAbilities.product,75);assert.equal(z.people[0].archetype.realAbilities.ai,75);
});
test('cancelled mentoring has no saved growth feedback or reward',()=>{
 const z=boot();z.W.pauseAll(z.c);const p=z.people[0],a=z.P.coach(z.c,z.people,0,'ai');
 p.development.guidedDay=z.c.day;advance(z,30);
 const h=z.W.ensure(z.c).history.find(h=>h.id===a.id);
 assert.equal(h.cancelled,true);assert.equal(h.guidanceFeedback,undefined);assert.equal(h.growth,undefined);assert.equal(p.development.xp.ai,0);
});
test('delegated call work uses intern capacity and settles after the budget once',()=>{
 const z=boot();for(const f of ['leadership-calls.js','workplace-events.js'])vm.runInContext(fs.readFileSync('dist/'+f,'utf8'),z.x);
 z.c.spine={boss:{trust:60},pressure:20,wellbeing:70,messages:[],msgSeq:0};z.c.products=[{id:'product',name:'测试',latestLaunch:{day:1}}];z.x.ProductRevenue={products:c=>c.products,release:()=>{},ensure:()=>{},advance:()=>{}};
 const C=z.x.LeadershipCalls,r=C.invite(z.c,z.people,'ops-conversion');C.accept(z.c,r.id);r.workDelegateId=0;C.choose(z.c,r.id,1,z.people);
 const a=z.W.sync(z.c).find(a=>a.kind==='callWork');assert.deepEqual([...a.actors],['talent:0']);assert.equal(z.c.products[0].workplaceEffects,undefined);advance(z,29);assert.equal(z.c.products[0].workplaceEffects,undefined);advance(z,1);assert.equal(z.c.products[0].workplaceEffects.length,1);advance(z,40);assert.equal(z.c.products[0].workplaceEffects.length,1);assert.equal(r.result.workCompleted,true);
});
test('collaborators on one task speed it up but with diminishing returns',()=>{
  const solo=boot(),duo=boot();
  const intern=(z,id)=>z.people.push({id,name:id===1?'小陈':'小刘',state:'已入职',joinedDay:z.c.day,offer:{salary:200},archetype:{realAbilities:{product:80,ai:80,data:80,execution:80}}});
  solo.t.effort=100000;solo.t.progress=0;solo.c.ap=10;intern(solo,1);
  solo.P.unassignSeat(solo.c,solo.people,solo.t.id,1);
  solo.P.assignSeat(solo.c,solo.people,solo.t.id,1,1);
  advance(solo,45);
  const spread=solo.t.progress;
  duo.t.effort=100000;duo.t.progress=0;duo.c.ap=10;intern(duo,1);intern(duo,2);
  duo.P.unassignSeat(duo.c,duo.people,duo.t.id,1);
  duo.P.assignSeat(duo.c,duo.people,duo.t.id,1,1);
  duo.P.unlockSeat(duo.c,duo.t.id,2);
  duo.P.assignSeat(duo.c,duo.people,duo.t.id,2,2);
  advance(duo,45);
  const focused=duo.t.progress;
  assert.ok(Math.abs(focused/spread-1.84)<0.03,`多人协作应约 1.84×（2×0.92），实际 ${focused/spread}`);
  assert.ok(focused<spread*2,'收益递减应低于线性 2×');
});
test('overtime past 18:00 still produces but costs pressure and wellbeing',()=>{
  const z=boot();
  z.c.spine={boss:{trust:60},pressure:20,wellbeing:70};
  z.t.effort=100000;z.t.progress=0;
  z.c.officeClock.minute=1080;z.c.officeClock.paused=false;
  advance(z,60);
  assert.ok(z.t.progress>0,'18:00 后加班仍产出任务进度');
  assert.equal(z.c.spine.pressure,24,'60 分钟加班 = 2 个刻度 → 压力 +4');
  assert.equal(z.c.spine.wellbeing,68,'60 分钟加班 = 2 个刻度 → 幸福感 -2');
});
