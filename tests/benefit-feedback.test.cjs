const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function boot(){
 const x={console};x.window=x;vm.createContext(x);
 for(const f of ['career.js','project.js','mindset.js','equipment-catalog.js','equipment-system.js','intern-shifts.js','work-activities.js','benefit-feedback.js'])vm.runInContext(fs.readFileSync('dist/'+f,'utf8'),x);
 const people=[{id:0,name:'小林',state:'已入职',role:'产品实习生',salary:'200',offer:{salary:200},archetype:{realAbilities:{product:75,ai:75,data:75,execution:75}}}];x.people=people;
 const c=x.Career.init(people),p=people[0];p.state='已入职';x.Project.ensure(c,people);x.Mindset.onJoin(c,p);Object.assign(p.mindset,{morale:50,loyalty:50,burnout:20});
 for(const k of ['product','ai','data','execution']){p.development.caps[k]=95;p.development.xp[k]=0;}
 c.cash=100000;Object.assign(x.Career.clock(c),{minute:600,speed:1,paused:true});
 const t=c.project.tasks[0];t.deps=[];t.weights={product:1};t.effort=100000;x.Project.assignSeat(c,people,t.id,1,0);
 return {x,c,p,people,t,B:x.BenefitFeedback,S:x.EquipmentSystem,P:x.Project};
}
function give(z,id){const s=z.S.ensure(z.c),d=z.x.EquipmentCatalog.get(id);if(d.kind==='equipment'){const e={uid:s.nextInstanceId++,definitionId:id,level:0,ownerRef:null};s.equipmentInstances.push(e);return e;}s.itemStacks[id]=(s.itemStacks[id]||0)+1;}
test('work XP accumulates in one receipt and real level-ups flush immediately',()=>{
 const z=boot();z.P.advanceWork(z.c,z.people,z.c.project,z.t,'talent:0',29);assert.equal(z.B.ensure(z.c).queue.length,0);
 z.P.advanceWork(z.c,z.people,z.c.project,z.t,'talent:0',1);let rows=z.B.ensure(z.c).queue[0].rows;assert.ok(rows[0].experience>0);assert.equal(rows[0].after,1);
 const y=boot();y.p.development.xp.product=7.99;y.p.development.levelXp=7.99;y.p.development.totalXp=7.99;y.P.advanceWork(y.c,y.people,y.c.project,y.t,'talent:0',1);
 rows=y.B.ensure(y.c).queue[0].rows;assert.equal(rows[0].before,1);assert.equal(rows[0].after,2);assert.equal(rows[1].after,79);assert.equal(y.x.Career.clock(y.c).paused,true,'collecting a receipt cannot toggle the clock');
});
test('training consumes once and reports credited XP, including a growth cap',()=>{
 const z=boot();give(z,'I301');const before=z.B.capture(z.p);z.S.use(z.c,z.people,'I301','talent:0',{focus:'product'});
 const receipt=z.B.ensure(z.c).queue[0],r=receipt.rows[0];assert.equal(r.experience,12);assert.equal(r.after,2);assert.equal(r.xp,4);assert.equal(receipt.sources[0].id,'I301');assert.equal(z.S.ensure(z.c).itemStacks.I301,0);
 assert.throws(()=>z.S.use(z.c,z.people,'I301','talent:0',{focus:'product'}));assert.equal(z.p.archetype.realAbilities.product,79);
 const y=boot();give(y,'I401');for(const k of ['product','ai','data','execution'])y.p.development.caps[k]=75;y.p.development.caps.product=76;y.p.development.xp.product=6;y.p.development.levelXp=6;y.p.development.totalXp=6;y.S.use(y.c,y.people,'I401','talent:0',{focus:'product'});
 assert.equal(y.B.ensure(y.c).queue[0].rows[0].experience,2,'unused XP beyond the cap is not advertised as credited growth');assert.equal(before.abilities.product,75);
});
test('recovery feedback respects clamps and full-state rejection does not consume',()=>{
 const z=boot();give(z,'I101');Object.assign(z.p.mindset,{burnout:3,morale:99});z.S.use(z.c,z.people,'I101','talent:0');
 const rows=z.B.ensure(z.c).queue[0].rows;assert.equal(rows.find(r=>r.key==='burnout').delta,-3);assert.equal(rows.find(r=>r.key==='morale').delta,1);
 give(z,'I101');z.S.ensure(z.c).dailyUse={day:z.c.day,byRef:{}};assert.throws(()=>z.S.use(z.c,z.people,'I101','talent:0'));assert.equal(z.S.available(z.c,'I101'),1);
});
test('equip, upgrade and unequip report effective attributes without modifying base abilities',()=>{
 const z=boot(),e=give(z,'E101');z.S.equip(z.c,z.people,'talent:0',e.uid);
 assert.equal(z.B.ensure(z.c).queue[0].rows.find(r=>r.key==='product').after,78);assert.equal(z.p.archetype.realAbilities.product,75);
 give(z,'M101');z.S.upgrade(z.c,z.people,e.uid,'M101');const r=z.B.ensure(z.c).queue[0].rows.find(r=>r.key==='product');assert.equal(r.before,75);assert.equal(r.after,79);
 z.S.unequip(z.c,'talent:0','tool');assert.equal(z.S.effectiveStat(z.c,z.p,'product'),75);assert.equal(z.B.ensure(z.c).queue.length,0,'opposite queued changes cancel rather than show false gains');
});
test('pending work effects announce first valid trigger and expiration, with one consumption',()=>{
 const z=boot();give(z,'I103');z.S.use(z.c,z.people,'I103','talent:0');assert.equal(z.S.ensure(z.c).itemStacks.I103,1);assert.equal(z.B.ensure(z.c).queue.length,0);
 const first=z.S.workBonus(z.c,z.p,z.t,1,z.c.project.id);assert.equal(first.speed,5);assert.equal(z.S.ensure(z.c).itemStacks.I103,0);
 const q=z.B.ensure(z.c).queue;assert.equal(q[0].rows[0].value,'+5%');assert.equal(q[0].sources[0].id,'I103');
 z.S.workBonus(z.c,z.p,z.t,1,z.c.project.id);assert.equal(q.length,1);z.S.workBonus(z.c,z.p,z.t,58,z.c.project.id);z.S.workBonus(z.c,z.p,z.t,1,z.c.project.id);
 assert.equal(z.S.ensure(z.c).itemStacks.I103,0);assert.equal(q[0].rows[0].value,'已结束');
});
test('conditional gear never announces a speed benefit for an ineligible task',()=>{
 const z=boot(),e=give(z,'E101');z.S.equip(z.c,z.people,'talent:0',e.uid);z.B.ensure(z.c).queue=[];z.t.weights={ai:1};
 assert.equal(z.S.workBonus(z.c,z.p,z.t,1,z.c.project.id).speed,0);assert.equal(z.B.ensure(z.c).queue.length,0);
});
test('guidance attributes gear and consumables without duplicating its growth popup',()=>{
 const z=boot(),e=give(z,'E105');z.S.equip(z.c,z.people,'talent:0',e.uid);give(z,'I104');z.S.use(z.c,z.people,'I104','talent:0');z.B.ensure(z.c).queue=[];
 z.P.unassignSeat(z.c,z.people,z.t.id,1);const a=z.P.coach(z.c,z.people,0,'product');z.x.Career.clock(z.c).paused=false;z.x.Career.clockTick(z.c,30*60000/90);
 const h=z.c.workActivities.history.find(h=>h.id===a.id);assert.equal(h.growth.level.experience,12);assert.equal(h.growth.base,8);assert.deepEqual(Array.from(h.growth.sources,s=>s.value),[1,3]);assert.equal(z.S.ensure(z.c).itemStacks.I104,0);assert.equal(z.B.ensure(z.c).queue.length,0);
});
test('next-day passives report actual recovery and keep their source',()=>{
 const z=boot(),e=give(z,'E205');z.S.equip(z.c,z.people,'talent:0',e.uid);give(z,'I305');z.S.use(z.c,z.people,'I305','talent:0');z.B.ensure(z.c).queue=[];
 z.c.internShifts={day:1,records:{0:{minutes:30}}};z.S.ensure(z.c).workedMinutes={day:1,byRef:{'talent:0':30}};Object.assign(z.p.mindset,{burnout:10,morale:97});z.c.day=2;z.S.onNewDay(z.c,z.people);
 const r=z.B.ensure(z.c).queue[0];assert.equal(r.rows.find(r=>r.key==='burnout').delta,-10);assert.equal(r.rows.find(r=>r.key==='morale').delta,3);assert.equal(r.sources[0].id,'I305');assert.equal(z.S.ensure(z.c).itemStacks.I305,0);
});
test('management interventions expose clamped actual morale and loyalty changes',()=>{
 const z=boot();Object.assign(z.p.mindset,{morale:98,loyalty:99});z.x.Mindset.talk(z.c,z.p);
 const rows=z.B.ensure(z.c).queue[0].rows;assert.equal(rows.find(r=>r.key==='morale').delta,2);assert.equal(rows.find(r=>r.key==='loyalty').delta,1);
 const saved=JSON.parse(JSON.stringify(z.c));assert.equal(saved.benefitFeedback.queue[0].rows[0].after,100);assert.equal(saved.benefitFeedback.seq,1);
});
test('mentor pairing reports both people and the actual practice XP modifier',()=>{
 const z=boot();z.p.archetype.realAbilities={product:50,ai:50,data:50,execution:50};const mentor={id:1,name:'导师',state:'已入职',offer:{salary:200},archetype:{realAbilities:{product:90,ai:90,data:90,execution:90}}};z.people.push(mentor);z.x.Mindset.onJoin(z.c,mentor);Object.assign(mentor.mindset,{morale:50,loyalty:50});
 z.x.Mindset.assignMentor(z.c,z.people,0,1);const q=z.B.ensure(z.c).queue;
 assert.equal(q.length,2);assert.equal(q.find(r=>r.ref==='talent:0').rows.find(r=>r.key==='mentor-xp').value,'+50%');assert.equal(q.find(r=>r.ref==='talent:1').rows.find(r=>r.key==='loyalty').delta,4);
});
test('overtime fatigue mitigation is announced once when real overtime starts',()=>{
 const z=boot(),e=give(z,'E404');z.S.equip(z.c,z.people,'talent:0',e.uid);z.B.ensure(z.c).queue=[];
 z.c.internShifts={day:z.c.day,records:{0:{start:1080,until:1110,minutes:0,left:false,itemFatigue:0}}};z.x.InternShifts.accrue(z.c,z.people,1080,1081);z.x.InternShifts.accrue(z.c,z.people,1081,1082);
 const q=z.B.ensure(z.c).queue;assert.equal(q.length,1);assert.equal(q[0].rows.find(r=>r.key==='fatigue').value,'2/30分');assert.equal(q[0].sources[0].id,'E404');assert.equal(z.c.internShifts.records[0].minutes,2);
});
test('rest and next-morning equipment rewards merge into one daily receipt per person',()=>{
 const z=boot(),e=give(z,'E205');z.S.equip(z.c,z.people,'talent:0',e.uid);z.B.ensure(z.c).queue=[];z.S.ensure(z.c).workedMinutes={day:1,byRef:{'talent:0':30}};
 z.x.InternShifts.settle(z.c,z.people);z.c.day++;z.B.rollDay(z.c);z.S.onNewDay(z.c,z.people);
 const q=z.B.ensure(z.c).queue;assert.equal(q.length,1);assert.equal(q[0].category,'daily');assert.equal(q[0].day,2);assert.ok(q[0].rows.some(r=>r.key==='burnout'));assert.ok(q[0].rows.some(r=>r.key==='morale'));assert.equal(q[0].sources[0].id,'E205');
});
test('an expiring item identifies itself while remaining equipment bonuses stay active',()=>{
 const z=boot(),e=give(z,'E101');z.S.equip(z.c,z.people,'talent:0',e.uid);give(z,'I103');z.S.use(z.c,z.people,'I103','talent:0');z.B.ensure(z.c).queue=[];
 assert.equal(z.S.workBonus(z.c,z.p,z.t,60,z.c.project.id).speed,8);assert.equal(z.S.workBonus(z.c,z.p,z.t,1,z.c.project.id).speed,3);
 const receipt=z.B.ensure(z.c).queue[0];assert.match(receipt.reason,/专注计时贴结束/);assert.equal(receipt.rows.find(r=>r.key==='speed').value,'+3%');assert.equal(receipt.sources.find(s=>s.id==='I103').ended,true);assert.equal(receipt.sources.find(s=>s.id==='E101').ended,undefined);
});
