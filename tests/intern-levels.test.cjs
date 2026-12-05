const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function boot(){
 const x={console};x.window=x;vm.createContext(x);
 for(const name of ['career','project','mindset','benefit-feedback'])vm.runInContext(fs.readFileSync(`dist/${name}.js`,'utf8'),x);
 const p={id:0,name:'等级测试',portraitId:1,role:'产品实习生',state:'已入职',skills:[],channel:'hr',offer:{salary:200},archetype:{realAbilities:{product:50,ai:50,data:50,execution:50}}};
 const people=[p],c=x.Career.init(people);p.state='已入职';x.people=people;x.Project.ensure(c,people);
 p.development.caps={product:90,ai:90,data:90,execution:90};
 return {x,p,people,c,P:x.Project};
}
const abilities=p=>JSON.stringify(p.archetype.realAbilities);
test('all growth is banked until an actual level boundary; focus determines the upgrade',()=>{
 const {p,P}=boot(),before=abilities(p);
 assert.equal(p.development.level,1);assert.equal(P.levelStatus(p).threshold,8);
 assert.equal(P.grow(p,{product:1},7,1,'指导').length,0);assert.equal(abilities(p),before);
 const changes=P.grow(p,{product:1},1,2,'指导');
 assert.equal(p.development.level,2);assert.equal(p.development.levelXp,0);assert.equal(P.levelStatus(p).threshold,20);
 assert.equal(p.archetype.realAbilities.product,54);assert.equal(p.archetype.realAbilities.ai,50);assert.equal(changes[0],'产品理解 +4');
 assert.match(p.development.log[0].text,/Lv.1 → Lv.2/);
});
test('weighted training, overflow and multiple upgrades conserve experience',()=>{
 const {p,P}=boot();P.grow(p,{product:.5,ai:.5},33,1,'实践');
 assert.equal(p.development.level,3);assert.equal(p.development.levelXp,5);assert.equal(p.development.totalXp,33);
 assert.equal(p.archetype.realAbilities.product,54);assert.equal(p.archetype.realAbilities.ai,54);
 assert.ok(Math.abs(Object.values(p.development.xp).reduce((a,b)=>a+b,0)-5)<1e-8);
 const split=boot();for(let i=0;i<33;i++)split.P.grow(split.p,{product:.5,ai:.5},1,1,'实践');
 assert.equal(abilities(split.p),abilities(p));assert.equal(split.p.development.levelXp,5);
});
test('cap spillover and final partial upgrade never exceed potential or advertise unused XP',()=>{
 const {p,P}=boot();p.development.caps={product:51,ai:51,data:51,execution:52};
 P.grow(p,{product:1},8,1,'指导');assert.equal(p.development.level,2);
 assert.ok(Object.entries(p.archetype.realAbilities).every(([k,v])=>v<=p.development.caps[k]));
 const before=P.growthSnapshot(p),last=Object.entries(p.development.caps).find(([k,v])=>v>p.archetype.realAbilities[k])[0];
 P.grow(p,{[last]:1},1000,2,'指导');
 assert.equal(p.development.level,3);assert.equal(p.development.totalXp,28);assert.equal(P.levelRows(p,before)[0].experience,20);
 assert.equal(P.levelStatus(p).capped,true);assert.equal(p.development.levelXp,0);
 const done=JSON.stringify(p);P.grow(p,{product:1},1000,3,'指导');assert.equal(JSON.stringify(p),done);
});
test('legacy migration preserves every ability, cap, pending XP, history and daily guidance slot, exactly once',()=>{
 const {p,P,c,people,x}=boot();p.archetype.realAbilities.product=55;p.archetype.realAbilities.ai=53;
 p.development={initial:{product:50,ai:50,data:50,execution:50},caps:{product:90,ai:90,data:90,execution:90},xp:{product:7,ai:3,data:2,execution:1},guidedDay:1,log:[{day:1,text:'历史培养'}]};
 const before=abilities(p),caps=JSON.stringify(p.development.caps);
 P.ensure(c,people);assert.equal(p.development.level,3);assert.equal(p.development.levelXp,13);assert.equal(p.development.totalXp,13);
 assert.equal(abilities(p),before);assert.equal(JSON.stringify(p.development.caps),caps);assert.equal(p.development.guidedDay,1);assert.equal(p.development.log[0].text,'历史培养');
 const snapshot=JSON.stringify(p);P.ensure(c,people);assert.equal(JSON.stringify(p),snapshot);
 const data={},storage={getItem:k=>data[k],setItem:(k,v)=>data[k]=v};x.Career.save(storage,1,{career:c},people);
 const restored=x.Career.load(storage,1);assert.equal(JSON.stringify(restored.people[0]),snapshot);
 P.grow(restored.people[0],{data:1},21,2,'指导');assert.equal(abilities(restored.people[0]),before);
 P.grow(restored.people[0],{data:1},1,3,'指导');assert.equal(restored.people[0].development.level,4);
});
test('mentor daily experience obeys the same level gate and does not directly grant attributes',()=>{
 const {x,p,P,c,people}=boot();const mentor=JSON.parse(JSON.stringify(p));mentor.id=1;mentor.name='导师';mentor.archetype.realAbilities.product=80;people.push(mentor);
 x.Mindset.onJoin(c,p);x.Mindset.onJoin(c,mentor);x.Mindset.assignMentor(c,people,0,1);
 const before=abilities(p);x.Mindset.tick(c,people);assert.equal(p.development.levelXp,.5);assert.equal(abilities(p),before);
 p.development.levelXp=7.5;p.development.totalXp=7.5;p.development.xp.product=7.5;
 x.Mindset.tick(c,people);assert.equal(p.development.level,2);assert.equal(p.archetype.realAbilities.product,54);
});
test('feedback reports one level XP pool and separate upgrade attributes; reading cannot grant rewards',()=>{
 const {x,p,P,c}=boot(),before=x.BenefitFeedback.capture(p);
 P.grow(p,{data:1},16,1,'指导');const snapshot=JSON.stringify(p),rows=x.BenefitFeedback.growthRows(p,before);
 assert.equal(rows.length,2);assert.equal(rows[0].label,'等级经验');assert.equal(rows[0].before,1);assert.equal(rows[0].after,2);assert.equal(rows[0].experience,16);assert.equal(rows[0].xp,8);
 assert.equal(rows[1].type,'attribute');assert.equal(rows[1].id,'data');assert.equal(rows[1].before,50);assert.equal(rows[1].after,54);
 x.BenefitFeedback.growth(c,p,before,'指导');x.BenefitFeedback.growthRows(p,before);assert.equal(JSON.stringify(p),snapshot);
});
test('invalid awards and capped focus have no effect',()=>{
 const {p,P}=boot(),before=JSON.stringify(p);
 for(const amount of [0,-1,NaN,Infinity])P.grow(p,{product:1},amount,1,'测试');
 P.grow(p,{bogus:1,product:NaN},10,1,'测试');assert.equal(JSON.stringify(p),before);
});

test('early progression upgrades on the first completion and slows down gradually',()=>{
 const {p,P}=boot();assert.deepEqual([1,2,3,4,5,6].map(P.levelThreshold),[8,20,35,50,60,70]);
 P.grow(p,{product:.25,ai:.25,data:.25,execution:.25},8,1,'首场完赛');assert.equal(p.development.level,2);assert.equal(p.development.levelXp,0);
 P.grow(p,{product:1},10,1,'比赛');assert.equal(p.development.level,2);assert.equal(p.development.levelXp,10);P.grow(p,{product:1},10,1,'比赛');assert.equal(p.development.level,3);assert.equal(p.development.levelXp,0);
});

test('old banked experience is converted once without new XP, lost levels, or potential changes',()=>{
 const {p,P}=boot();delete p.development.curveVersion;p.development.levelXp=49;p.development.totalXp=149;p.development.xp={product:49,ai:0,data:0,execution:0};const caps=JSON.stringify(p.development.caps),before={...p.archetype.realAbilities};
 P.ensureLevel(p);assert.equal(p.development.level,3);assert.equal(p.development.levelXp,21);assert.equal(p.development.totalXp,149);assert.equal(p.archetype.realAbilities.product,before.product+8);assert.equal(JSON.stringify(p.development.caps),caps);
 const once=JSON.stringify(p);P.ensureLevel(p);P.levelStatus(p);assert.equal(JSON.stringify(p),once);
});
