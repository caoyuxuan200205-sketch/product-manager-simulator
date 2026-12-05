const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
const C=require('../dist/combat-catalog.js'),M=require('../dist/combat-mana.js'),E=require('../dist/combat-engine.js'),legacy=require('./combat-legacy-fixture.cjs');
const clone=x=>JSON.parse(JSON.stringify(x));
const f=(ref,id='burst',extra={})=>({ref,name:ref,profile:ref==='player'?'player':'archetype:packaging_master',level:1,maxHp:200,abilities:{product:70,ai:70,data:70,execution:70},skills:[...new Set(['strike',id,'guard','heal','burst'])].slice(0,4),...extra});
const match=(id='burst')=>E.create([f('player',id)],[f('e')]);

test('every skill has a fixed integer mana cost and new skills have no cooldown or recovery quota',()=>{
 assert.equal(Object.keys(C.skills).length,88);for(const s of Object.values(C.skills)){assert.ok(Number.isInteger(s.manaCost));assert.ok(s.id==='strike'?s.manaCost===0:s.manaCost>0);assert.equal(s.cooldown,0);assert.equal(s.recoveryCost,0);assert.ok(!s.desc.includes('恢复额度'));}
});
test('seven bodies, all 28 colleagues and levels derive capped, deterministic mana',()=>{
 const values=[];for(const key of Object.keys(C.mana.vitality)){const spec=C.mana.vitality[key],a=M.calculate(f('player','burst',{profile:key==='player'?'player':'archetype:'+key,ref:key,portraitId:10}));const b=M.calculate({...f(key),profile:key==='player'?'player':'archetype:'+key,portraitId:10,level:2});assert.equal(b.maxMp-a.maxMp,spec[1]);assert.equal(M.calculate({...f(key),profile:'archetype:'+key,level:1000}).maxMp,240);values.push(spec[0]);}
 assert.equal(new Set(values).size,6);for(const [key,[base,rate]]of Object.entries(C.mana.npcMana)){const a=M.calculate(f('npc:'+key,'burst',{profile:'npc:'+key})),b=M.calculate(f('npc:'+key,'burst',{profile:'npc:'+key,level:5}));assert.equal(a.maxMp,base);assert.equal(b.maxMp-a.maxMp,4*rate);}
 for(const key of Object.keys(C.archetypes))for(let portraitId=0;portraitId<181;portraitId++){const input=f('talent:1','burst',{profile:'archetype:'+key,portraitId}),a=M.calculate(input);assert.ok(a.personal>=-4&&a.personal<=4);assert.deepEqual(M.calculate({...input,ref:'talent:999',name:'changed'}),a);}
 assert.throws(()=>M.calculate(f('a','burst',{level:0})),/等级/);
});
test('new battles start full and allow consecutive casts despite old ready/recovery fields',()=>{
 const m=match(),a=E.actor(m);assert.equal(a.mp,90);assert.equal(a.manaTurn,1);a.ready.burst=100;a.recoveryUses=99;E.act(m,'burst','e');assert.equal(m.fighters[0].mp,66);E.act(m,'guard','e');assert.equal(m.fighters[0].mp,71);assert.ok(E.legal(m,E.actor(m),'burst'));E.act(m,'burst','e');assert.equal(m.fighters[0].mp,47);assert.equal(m.fighters[0].ready.burst,100);
});
test('exact-cost cast succeeds and insufficient MP rejects atomically without advancing a turn',()=>{
 const m=match();m.fighters[0].mp=24;E.act(m,'burst','e');assert.equal(m.fighters[0].mp,0);E.act(m,'guard','e');assert.equal(m.fighters[0].mp,5);assert.match(E.reason(m,E.actor(m),'burst'),/缺 19 蓝/);const before=JSON.stringify(m);assert.throws(()=>E.act(m,'burst','e'),/缺 19 蓝/);assert.equal(JSON.stringify(m),before);
 m.fighters[0].mp=24;assert.throws(()=>E.act(m,'burst','player'),/有效目标/);assert.equal(m.fighters[0].mp,24);
});
test('zero-MP basic remains legal, restores six even into a shield, and cannot overfill',()=>{
 const m=match();m.fighters[0].mp=0;m.fighters[1].shield=40;const hp=m.fighters[1].hp,log=E.act(m,'strike','e');assert.equal(m.fighters[0].mp,6);assert.equal(m.fighters[1].hp,hp);assert.equal(log.events.find(e=>e.cause==='basic').value,6);E.act(m,'guard','e');assert.equal(m.fighters[0].mp,11);
 const full=match();full.fighters[0].mp=89;E.act(full,'strike','e');assert.equal(full.fighters[0].mp,90);
});
test('multihit, group damage, healing and drain charge once per skill with no two-use limit',()=>{
 for(const id of ['npc_aiDirector_a','npc_aiDirector_b','heal','v_blessing']){const m=E.create([f('player',id),f('b')],[f('x'),f('y')]);m.fighters[0].hp=90;m.fighters[0].recoveryUses=20;const target=E.targets(m,E.actor(m),id)[0];const log=E.act(m,id,target.ref);assert.equal(log.events.filter(e=>e.type==='mana-spend').length,1);assert.equal(m.fighters[0].mp,90-C.skills[id].manaCost);}
 const m=match('heal');for(let i=0;i<3;i++){m.fighters[0].hp=100;m.fighters[0].mp=90;E.act(m,'heal','player');E.act(m,'strike','player');}assert.equal(m.fighters[0].recoveryUses,0);
});
test('turn regeneration belongs only to that actor and damage-over-time death prevents it',()=>{
 const m=E.create([f('player'),f('b')],[f('x'),f('y')]);for(const f of m.fighters)f.mp=0;E.act(m,'strike','x');assert.deepEqual(m.fighters.map(f=>f.mp),[6,0,0,0]);E.act(m,'strike','b');assert.equal(m.fighters.find(f=>f.ref==='b').mp,0);
 const death=match();death.fighters[0].hp=2;death.fighters[0].mp=0;E.act(death,'strike','e');death.fighters[0].statuses.poison={value:.03,cap:8,ticks:2};const log=E.act(death,'guard','e');assert.equal(death.fighters[0].hp,0);assert.equal(death.fighters[0].mp,6);assert.ok(!log.events.some(e=>e.ref==='player'&&e.type==='mana-restore'));
});
test('basic counter death does not grant mana; poison, drains and reflection never grant basic recovery',()=>{
 const m=match();m.fighters[0].hp=1;m.fighters[0].mp=0;m.fighters[1].statuses.counter={value:1,cap:18,expires:8};const log=E.act(m,'strike','e');assert.equal(m.fighters[0].hp,0);assert.equal(m.fighters[0].mp,0);assert.ok(!log.events.some(e=>e.cause==='basic'));
 const drain=match('v_blessing');drain.fighters[0].hp=50;const log2=E.act(drain,'v_blessing','e');assert.ok(log2.events.some(e=>e.type==='lifesteal'));assert.ok(!log2.events.some(e=>e.cause==='basic'));
});
test('previews include the exact deduction/recovery without changing MP or turn markers; JSON resumes exactly',()=>{
 for(const id of ['burst','strike','v_blessing','npc_rd_b','heal']){const m=match(id);m.fighters[0].hp=60;m.fighters[0].mp=60;const before=JSON.stringify(m),ref=E.targets(m,E.actor(m),id)[0].ref,p=E.preview(m,id,ref);assert.equal(JSON.stringify(m),before);const log=E.act(m,id,ref);assert.deepEqual(log.events.filter(e=>e.cause!=='turn-start'),p.events);const saved=clone(m),choice=E.choose(m);E.act(m,choice.id,choice.target);E.act(saved,choice.id,choice.target);assert.deepEqual(saved,m);}
});
test('old started v1.1 matches retain cooldown, recovery uses, and absent mana through JSON',()=>{
 const m=legacy(match());assert.equal(M.uses(m),false);E.act(m,'burst','e');E.act(m,'guard','e');assert.match(E.reason(m,E.actor(m),'burst'),/行动 2 次/);assert.equal(m.fighters[0].mp,undefined);assert.equal(m.fighters[0].ready.burst,4);assert.deepEqual(clone(m),m);
});
test('AI cannot overspend, can save a poisoned teammate and can use an empty-blue basic',()=>{
 const m=match();m.fighters[0].mp=0;assert.equal(E.choose(m).id,'strike');
 const rescue=E.create([f('player','g_monk'),f('b')],[f('x'),f('y')]);rescue.fighters[1].hp=2;rescue.fighters[1].statuses.poison={value:.03,cap:8,ticks:3};const choice=E.choose(rescue);assert.ok(['g_monk','heal'].includes(choice.id));E.act(rescue,choice.id,choice.target);assert.ok(rescue.fighters[0].mp>=0);
});
test('new resource remains bounded and all six archetypes complete across health and team sizes',()=>{
 for(const profile of Object.values(C.profiles).filter(p=>p.type==='archetype'))for(const level of [1,5,10])for(const n of [1,2,3]){const mk=(ref,i)=>f(ref,'burst',{profile:profile.id,level,portraitId:i,skills:profile.initial,maxHp:100+level*6});const m=E.create(Array.from({length:n},(_,i)=>mk('a'+i,i)),Array.from({length:n},(_,i)=>mk('e'+i,i+3)));let turns=0;while(m.phase==='live'&&turns++<180){const choice=E.choose(m);E.act(m,choice.id,choice.target);assert.ok(m.fighters.every(f=>Number.isInteger(f.mp)&&f.mp>=0&&f.mp<=f.maxMp));}assert.equal(m.phase,'done');}
});
