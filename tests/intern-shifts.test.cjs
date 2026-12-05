const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function boot(seed=1){
 const x={console};x.window=x;vm.createContext(x);
 for(const f of ['career','project','intern-shifts','work-activities'])vm.runInContext(fs.readFileSync('dist/'+f+'.js','utf8'),x);
 const people=[{id:0,name:'小林',state:'已入职',skills:[],offer:{salary:200},archetype:{ambition:90,stress:80,realAbilities:{product:80,ai:80,data:80,execution:80}},mindset:{morale:80,loyalty:80,burnout:0}}];
 x.people=people;const c=x.Career.init(people);people[0].state='已入职';x.Project.ensure(c,people);
 const t=c.projects[0].tasks[0];t.deps=[];t.effort=100000;c.project=c.projects[0];x.Project.assignSeat(c,people,t.id,1,0);c.officeShift={day:c.day,seed};
 c.officeClock={minute:1079.5,speed:1,paused:false};return {x,c,t,p:people[0],people};
}
function tick(z,minutes){z.x.Career.clockTick(z.c,minutes/0.0015);}
function staying(){for(let seed=0;seed<100;seed++){const z=boot(seed);tick(z,.5);if(z.c.internShifts.records[0].until>1080)return z;}throw Error('no stay seed');}
test('attributes and fatigue affect probability; exhaustion and consecutive overtime prevent it',()=>{
 const z=boot(),S=z.x.InternShifts,rows=z.x.WorkActivities.sync(z.c),p=z.p;
 const base=S.chance(z.c,p,rows,false);p.archetype.ambition=20;assert.ok(S.chance(z.c,p,rows,false)<base);
 p.mindset.burnout=80;assert.equal(S.chance(z.c,p,rows,true),0);p.mindset.burnout=0;
 p.internOvertime={day:z.c.day-1,streak:3};assert.equal(S.chance(z.c,p,rows,true),0);
 assert.equal(S.chance(z.c,p,[],true),0);
});
test('decision persists, actual work stops at chosen deadline, fatigue only accrues once',()=>{
 const z=staying(),r=z.c.internShifts.records[0],until=r.until;
 tick(z,10);assert.ok(z.t.progress>0);assert.ok(z.p.mindset.burnout>0);
 z.c=JSON.parse(JSON.stringify(z.c));z.p.archetype.ambition=0;
 tick(z,150);const rec=z.c.internShifts.records[0];assert.equal(rec.until,until);assert.equal(rec.left,true);
 assert.ok(Math.abs(rec.minutes-(until-1080))<1e-6);const progress=z.c.projects[0].tasks[0].progress,burnout=z.p.mindset.burnout;
 tick(z,20);assert.equal(z.c.projects[0].tasks[0].progress,progress);assert.equal(z.p.mindset.burnout,burnout);
 z.x.InternShifts.settle(z.c,z.people);z.x.InternShifts.settle(z.c,z.people);assert.equal(z.p.internOvertime.streak,1);
});
test('completion releases intern early and new assignments never recall them',()=>{
 const z=staying();tick(z,5);z.t.status='待验收';tick(z,1);const r=z.c.internShifts.records[0];assert.equal(r.left,true);assert.ok(r.until<1170);
 z.t.status='进行中';tick(z,20);assert.equal(r.left,true);assert.equal(z.x.InternShifts.available(z.c,'talent:0',z.c.officeClock.minute),false);
});
test('simulation chunk size and speed do not change decisions or output',()=>{
 const seed=staying().c.officeShift.seed,a=boot(seed),b=boot(seed);
 tick(a,100);for(let i=0;i<200;i++)tick(b,.5);
 assert.equal(a.c.internShifts.records[0].until,b.c.internShifts.records[0].until);
 assert.ok(Math.abs(a.t.progress-b.t.progress)<1e-6);assert.ok(Math.abs(a.p.mindset.burnout-b.p.mindset.burnout)<1e-6);
});
test('old evening saves do not retroactively gain production; next day recovers and decides afresh',()=>{
 const z=boot();z.c.officeClock.minute=1200;tick(z,1);assert.equal(z.t.progress,0);assert.equal(z.c.internShifts.records[0].left,true);
 z.p.mindset.burnout=30;z.x.InternShifts.settle(z.c,z.people);assert.equal(z.p.mindset.burnout,18);
 z.c.day++;z.x.Career.clockReset(z.c);z.c.officeClock.paused=false;tick(z,30);assert.ok(z.t.progress>0);
});
