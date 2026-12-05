const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
const C=require('../dist/combat-catalog.js'),E=require('../dist/combat-engine.js');
const legacy=require('./combat-legacy-fixture.cjs');
const clone=x=>JSON.parse(JSON.stringify(x));
const f=(ref,skill='burst',maxHp=100)=>({ref,name:ref,maxHp,level:1,abilities:{product:70,ai:70,data:70,execution:70},skills:[...new Set(['strike',skill,'guard','heal','burst'])].slice(0,4)});
const battle=(id='p_jargon',maxHp=100)=>E.create([f('a',id)],[f('e','burst',maxHp)]);
const pauseEnemy=m=>{const enemy=E.actor(m);enemy.ready={};if(E.legal(m,enemy,'guard'))E.act(m,'guard',enemy.ref);else E.act(m,'strike','a');};

test('six revised signatures stay in their existing eight-skill pools and use the mana resource',()=>{
 for(const id of ['v_blessing','d_ks','npc_enterprise_b']){assert.ok(C.skills[id].effects.some(e=>e.type==='lifesteal'));assert.equal(C.skills[id].recoveryCost,0);assert.ok(C.skills[id].manaCost>0);assert.ok(Object.values(C.profiles).some(p=>p.skills.includes(id)));}
 for(const id of ['p_jargon','npc_rd_b','npc_social_a'])assert.ok(C.skills[id].effects.some(e=>e.status==='poison'));
 assert.equal(Object.keys(C.skills).length,88);for(const p of Object.values(C.profiles))assert.equal(p.skills.length,8);
});
test('poison ticks on own opportunities, bypasses shields, uses max HP and ends after three ticks',()=>{
 const m=battle('p_jargon',200);m.fighters[1].shield=40;
 const log=E.act(m,'p_jargon','e');assert.equal(m.fighters[1].hp,194);assert.equal(log.events.find(e=>e.type==='poison').value,6);assert.equal(m.fighters[1].statuses.poison.ticks,2);
 pauseEnemy(m);E.act(m,'guard','a');assert.equal(m.fighters[1].hp,188);assert.equal(m.fighters[1].statuses.poison.ticks,1);
 pauseEnemy(m);m.fighters[0].ready={};E.act(m,'guard','a');assert.equal(m.fighters[1].hp,182);assert.equal(m.fighters[1].statuses.poison,undefined);
 assert.ok(m.fighters[1].shield>0);
 const high=battle('p_jargon',1000);E.act(high,'p_jargon','e');assert.equal(high.log[0].events.find(e=>e.type==='poison').value,8);
});
test('reapplication refreshes poison without stacking damage, and survives JSON resume exactly',()=>{
 const m=battle();E.act(m,'p_jargon','e');pauseEnemy(m);m.fighters[0].ready={};const log=E.act(m,'p_jargon','e');assert.equal(m.fighters[1].statuses.poison.value,.03);assert.equal(m.fighters[1].statuses.poison.ticks,2);assert.equal(log.events.filter(e=>e.type==='poison').length,1);
 const loaded=clone(m);for(let n=0;n<10&&m.phase==='live';n++){const choice=E.choose(m);E.act(m,choice.id,choice.target);E.act(loaded,choice.id,choice.target);assert.deepEqual(loaded,m);}
});
test('burn and poison coexist; lethal damage-over-time prevents regeneration and is not reflected',()=>{
 const m=battle();m.fighters[1].hp=6;m.fighters[1].shield=40;m.fighters[1].statuses={burn:{value:4,ticks:2},poison:{value:.03,cap:8,ticks:3},regen:{value:50,ticks:2},counter:{value:1,cap:10,expires:8}};
 const log=E.act(m,'guard','a');assert.equal(m.fighters[1].hp,0);assert.equal(m.result,'win');assert.deepEqual(m.fighters[1].statuses,{});assert.equal(m.fighters[0].hp,100);assert.equal(log.events.filter(e=>e.type==='heal'||e.type==='counter').length,0);
 assert.deepEqual(log.events.filter(e=>['burn','poison'].includes(e.type)).map(e=>e.value),[4,2]);
});
test('cleanse removes poison first; transfer preserves remaining ticks instead of refreshing three',()=>{
 const clean=battle('d_bucket');clean.fighters[0].statuses={poison:{value:.03,cap:8,ticks:2},weak:{value:.2,expires:8}};E.act(clean,'d_bucket','a');assert.equal(clean.fighters[0].statuses.poison,undefined);assert.ok(clean.fighters[0].statuses.weak);
 const m=battle('npc_boss_b');m.fighters[0].statuses.poison={value:.03,cap:8,ticks:2};const log=E.act(m,'npc_boss_b','e');assert.equal(m.fighters[0].statuses.poison,undefined);assert.equal(m.fighters[1].statuses.poison.ticks,1);assert.ok(log.events.some(e=>e.type==='transfer'&&e.status==='poison'));
});
test('lifesteal sums actual multi-hit HP damage once, then counter and recoil resolve',()=>{
 const m=battle('v_blessing');m.fighters[0].hp=50;m.fighters[1].statuses.counter={value:.35,cap:10,expires:8};
 const log=E.act(m,'v_blessing','e'),events=log.events;assert.equal(events.filter(e=>e.type==='lifesteal').length,1);assert.equal(events.find(e=>e.type==='lifesteal').value,7.2);assert.equal(m.fighters[0].hp,39.2);
 assert.ok(events.findIndex(e=>e.type==='lifesteal')<events.findIndex(e=>e.type==='counter'));assert.ok(events.findIndex(e=>e.type==='counter')<events.findIndex(e=>e.type==='recoil'));
});
test('lifesteal excludes shield absorption and overkill, caps at max HP and spends mana even if zero',()=>{
 const shield=battle('d_ks');shield.fighters[0].hp=50;shield.fighters[1].shield=40;let log=E.act(shield,'d_ks','e');assert.equal(log.events.find(e=>e.type==='lifesteal').value,0);assert.equal(shield.fighters[0].mp,shield.fighters[0].maxMp-C.skills.d_ks.manaCost);assert.equal(shield.fighters[0].recoveryUses,0);
 const kill=battle('d_ks');kill.fighters[0].hp=50;kill.fighters[1].hp=1.2;log=E.act(kill,'d_ks','e');assert.equal(log.events.find(e=>e.type==='lifesteal').value,.3);assert.equal(kill.fighters[0].hp,50.3);
 const cap=battle('d_ks');cap.fighters[0].hp=99;log=E.act(cap,'d_ks','e');assert.equal(log.events.find(e=>e.type==='lifesteal').value,1);assert.equal(cap.fighters[0].hp,100);
});
test('legacy lifesteal and healing use the same two charges, with atomic rejection when exhausted',()=>{
 const m=legacy(battle('d_ks'));m.fighters[0].hp=50;E.act(m,'d_ks','e');pauseEnemy(m);E.act(m,'heal','a');pauseEnemy(m);m.fighters[0].ready={};assert.equal(m.fighters[0].recoveryUses,2);const before=JSON.stringify(m);assert.match(E.reason(m,E.actor(m),'d_ks'),/两次/);assert.throws(()=>E.act(m,'d_ks','e'),/两次/);assert.equal(JSON.stringify(m),before);assert.ok(E.legal(m,E.actor(m),'strike'));
});
test('lethal retaliation cannot be reversed by lifesteal or recoil, including fractional HP',()=>{
 const m=battle('v_blessing',200);m.fighters[0].hp=1;m.fighters[1].statuses.counter={value:1,cap:18,expires:8};E.act(m,'v_blessing','e');assert.equal(m.fighters[0].hp,0);assert.equal(m.result,'loss');
 const tiny=battle('v_deadline');tiny.fighters[0].hp=.5;E.act(tiny,'v_deadline','e');assert.equal(tiny.fighters[0].hp,.5);
});
test('previews use real resolution, including drain/counter/shield, without mutating save state',()=>{
 for(const id of ['p_jargon','npc_rd_b','v_blessing','d_ks','npc_enterprise_b','r_counter','heal']){
  const m=battle(id,150);m.fighters[0].hp=45;m.fighters[1].shield=10;m.fighters[1].statuses.counter={value:.35,cap:10,expires:8};const before=JSON.stringify(m),target=E.targets(m,E.actor(m),id)[0].ref,p=E.preview(m,id,target);assert.equal(JSON.stringify(m),before);const log=E.act(m,id,target);assert.deepEqual(p.events,log.events.filter(e=>e.cause!=='turn-start'),id);
 }
});
test('existing v1.0 snapshots retain old skills, recovery costs and numerical caps',()=>{
 for(const [id,expected]of [['npc_rd_b',82.5],['v_blessing',69]]){
  const m=legacy(battle(id));delete m.effectVersion;delete m.skillBook;m.rulesVersion='combat-design-v1.0';m.fighters[1].shield=id==='npc_rd_b'?20:0;m.fighters[0].hp=50;const log=E.act(m,id,'e');assert.equal(m.fighters[1].hp,expected);assert.equal(m.fighters[0].recoveryUses,0);assert.ok(!log.events.some(e=>e.type==='poison'||e.type==='lifesteal'));
 }
 const m=legacy(battle('guard'));delete m.effectVersion;delete m.skillBook;m.fighters[0].maxHp=500;assert.equal(E.shieldLimit(m,m.fighters[0]),40);
});
test('new matches snapshot skill definitions so later catalog edits cannot change a live battle',()=>{
 const m=battle('p_jargon'),old=clone(C.skills.p_jargon);try{C.skills.p_jargon.effects=[];C.skills.p_jargon.desc='changed';assert.deepEqual(E.skill(m,'p_jargon'),old);E.act(m,'p_jargon','e');assert.ok(m.fighters[1].statuses.poison);}finally{C.skills.p_jargon=old;}
});
test('support and damage-over-time scale moderately with max HP, with explicit upper caps',()=>{
 const m=battle('r_counter');m.fighters[0].maxHp=500;m.fighters[0].hp=500;assert.equal(E.shieldLimit(m,m.fighters[0]),80);E.act(m,'r_counter','a');assert.equal(m.fighters[0].statuses.counter.cap,18);
 const heal=battle('heal');heal.fighters[0].maxHp=500;heal.fighters[0].hp=100;assert.equal(E.act(heal,'heal','a').events.find(e=>e.type==='heal').value,38.4);
 const burn=battle('npc_rd_a',500);assert.equal(E.act(burn,'npc_rd_a','e').events.find(e=>e.type==='burn').value,8);
});
test('AI values a new poison and saves a teammate from imminent poison death by cleansing',()=>{
 const attack=battle('p_jargon',300);assert.equal(E.choose(attack).id,'p_jargon');
 const m=E.create([f('a','g_monk'),f('b')],[f('x'),f('y')]);m.fighters[1].hp=2;m.fighters[1].statuses.poison={value:.03,cap:8,ticks:2};const chosen=E.choose(m);assert.ok(['heal','g_monk'].includes(chosen.id));E.act(m,chosen.id,chosen.target);assert.ok(m.fighters[1].hp>3||!m.fighters[1].statuses.poison);
});
test('poison/lifesteal configurations finish at several health levels and team sizes without illegal values',()=>{
 const ids=['p_jargon','npc_rd_b','npc_social_a','v_blessing','d_ks','npc_enterprise_b'];
 for(const hp of [90,150,300])for(const n of [1,2,3])for(const id of ids){const m=E.create(Array.from({length:n},(_,i)=>f('a'+i,id,hp)),Array.from({length:n},(_,i)=>f('e'+i,ids[(ids.indexOf(id)+1)%ids.length],hp)));let count=0;while(m.phase==='live'&&count++<180){const x=E.choose(m);E.act(m,x.id,x.target);assert.ok(m.fighters.every(f=>f.hp>=0&&f.hp<=f.maxHp&&f.shield>=0&&f.shield<=E.shieldLimit(m,f)&&f.recoveryUses<=2));}assert.equal(m.phase,'done');}
});
