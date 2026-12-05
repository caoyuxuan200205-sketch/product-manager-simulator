const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
const Pool=require('../dist/internPool.js');global.Prestige=require('../dist/prestige.js');
require('../dist/project.js');require('../dist/mindset.js');require('../dist/spine.js');require('../dist/calendar.js');require('../dist/orgchart.js');require('../dist/league.js');require('../dist/tasks.js');
global.Career=require('../dist/career.js');require('../dist/combat-catalog.js');
const Health=require('../dist/combat-health.js'),E=require('../dist/combat-engine.js'),G=require('../dist/career-combat.js');
const clone=x=>JSON.parse(JSON.stringify(x));
function fighter(ref,extra={}){return {ref,name:ref,profile:'archetype:hidden_genius',level:1,portraitId:1,abilities:{product:70,ai:70,data:70,execution:70},skills:['strike','burst','guard','heal'],...extra};}
function boot(){const people=Pool.buildTalentPool(),c=Career.init(people);c.taskProgress.unlocks.hackathon=true;global.people=people;global.state={career:c,page:'combat'};for(const p of people.slice(0,2)){p.state='已入职';p.offer={salary:150};}G.ensure(c);return {c,people};}
function finish(c,people){for(let i=0;G.active(c).phase==='live'&&i<180;i++){const x=E.choose(G.active(c));G.act(c,people,x.id,x.target);}assert.equal(G.active(c).phase,'done');return G.active(c);}
test('all six archetypes have distinct base vitality and positive per-level growth',()=>{
 const types=Object.keys(Pool.ARCHETYPES),base=types.map(id=>Health.TYPES[id].base);assert.equal(new Set(base).size,6);
 for(const id of types){const f=fighter('talent:1',{profile:'archetype:'+id});const a=Health.calculate(f),b=Health.calculate({...f,level:2}),c=Health.calculate({...f,level:10});assert.equal(b.maxHp-a.maxHp,a.perLevel);assert.equal(c.maxHp-a.maxHp,a.perLevel*9);}
 assert.ok(Health.TYPES.overachiever.base<Health.TYPES.hidden_genius.base);assert.ok(Health.TYPES.sincere_beginner.perLevel>Health.TYPES.hidden_genius.perLevel);
});
test('every candidate portrait has deterministic personal vitality, stable across rename, reindex and save',()=>{
 for(const id of Object.keys(Pool.ARCHETYPES)){
  const values=new Set();for(const portraitId of Pool.CANDIDATE_PORTRAIT_IDS){const f=fighter('talent:0',{portraitId,profile:'archetype:'+id}),a=Health.calculate(f);assert.ok(a.personal>=-6&&a.personal<=6);assert.deepEqual(Health.calculate(clone(f)),a);assert.deepEqual(Health.calculate({...f,name:'新名字',ref:'talent:999'}),a);values.add(a.maxHp);}assert.ok(values.size>8,id);
 }
});
test('all 28 fixed colleagues have explicit vitality; unknown IDs use a safe finite baseline',()=>{
 assert.deepEqual(Object.keys(Health.NPCS).sort(),Object.keys(OrgChart.NPCS).sort());
 for(const key of Object.keys(OrgChart.NPCS)){const a=Health.calculate(fighter('npc:'+key,{profile:'npc:'+key})),b=Health.calculate(fighter('npc:'+key,{profile:'npc:'+key,level:5}));assert.equal(a.maxHp,Health.NPCS[key][0]);assert.equal(b.maxHp-a.maxHp,4*a.perLevel);}
 assert.ok(Health.NPCS.cloudProduct[0]>Health.NPCS.growth[0]);assert.ok(Number.isFinite(Health.calculate(fighter('unknown',{profile:'missing'})).maxHp));
 assert.throws(()=>Health.calculate(fighter('x',{level:-1})),/等级/);
});
test('formal start uses actual levels and bodies for player, employees, fixed NPCs and league squads',()=>{
 const {c,people}=boot();const before=clone(people[0].archetype.realAbilities);
 c.player.development.level=4;const m=G.start(c,people,{members:['talent:0','talent:1'],opponent:'cloudProduct'});
 assert.equal(m.fighters[0].maxHp,138);assert.ok(new Set(m.fighters.map(f=>f.maxHp)).size>=3);assert.ok(m.fighters.every(f=>f.hp===f.maxHp&&f.health.version===1));assert.deepEqual(people[0].archetype.realAbilities,before);
 G.abandon(c);LeagueMatchday.ensure(c);c.day=LeagueMatchday.peek(c).day;Career.clock(c).minute=LeagueMatchday.KICKOFF;const league=G.start(c,people,{league:true});const enemies=league.fighters.filter(f=>f.side==='enemy');assert.ok(enemies.every(f=>f.maxHp===f.health.maxHp));assert.ok(enemies[0].health.constitutionBonus>=6);
});
test('a real level-up raises next-match health, appears in the receipt, and never rewrites the finished battle',()=>{
 const {c,people}=boot(),d=c.player.development;d.levelXp=7;d.totalXp=7;d.xp={product:7,ai:0,data:0,execution:0};
 G.start(c,people,{opponent:'rd'});const m=finish(c,people),r=m.receipt.rows.find(r=>r.ref==='player');assert.equal(r.before.level,1);assert.equal(r.after.level,2);assert.equal(r.health.before.maxHp,120);assert.equal(r.health.after.maxHp,126);assert.equal(m.fighters[0].maxHp,120);
 assert.equal(r.mana.before.maxMp,90);assert.equal(r.mana.after.maxMp,94);assert.equal(m.fighters[0].maxMp,90);
 const cash=c.cash,xp=c.player.development.totalXp;G.settle(c,people);assert.equal(c.cash,cash);assert.equal(c.player.development.totalXp,xp);c.day++;const next=G.start(c,people,{opponent:'rd'});assert.equal(next.fighters[0].maxHp,126);assert.equal(next.fighters[0].maxMp,94);assert.equal(next.fighters[0].mp,94);
});
test('old 100-HP live matches retain exact snapshots through load and do not suddenly heal',()=>{
 const {c,people}=boot(),m=G.start(c,people);delete m.healthVersion;for(const f of m.fighters){f.hp=68.5;f.maxHp=100;delete f.health;}
 const expected=clone(m),storage={data:{},setItem(k,v){this.data[k]=v;},getItem(k){return this.data[k]||null;}};Career.save(storage,1,{career:c,page:'combat'},people);const loaded=Career.load(storage,1);G.ensure(loaded.state.career);assert.deepEqual(G.active(loaded.state.career),expected);
 G.abandon(loaded.state.career);assert.notEqual(G.start(loaded.state.career,loaded.people).fighters[0].maxHp,100);
});
test('healing and regeneration restore above 100, capped at actual max HP; shields remain separate',()=>{
 const m=E.create([fighter('a',{maxHp:150})],[fighter('e',{maxHp:120})]);m.fighters[0].hp=142;const log=E.act(m,'heal','a');assert.equal(m.fighters[0].hp,150);assert.equal(log.events.find(e=>e.type==='heal').value,8);
 m.fighters[0].statuses.regen={value:5,ticks:2};E.act(m,'guard','e');assert.equal(m.fighters[0].hp,150);assert.ok(m.fighters[1].shield<=40);
});
test('execute thresholds use max HP rather than a fixed 40 health',()=>{
 const run=hp=>{const m=E.create([fighter('a',{maxHp:150,skills:['strike','d_ks','guard','heal']})],[fighter('e',{maxHp:200})]);m.fighters[1].hp=hp;return E.act(m,'d_ks','e').events.find(e=>e.type==='damage').value;};assert.equal(run(80),38.2);assert.equal(run(81),19.1);
});
test('turn-limit winner uses remaining HP proportion, not absolute HP or shield totals',()=>{
 const m=E.create([fighter('a',{maxHp:200})],[fighter('e',{maxHp:100})]);m.fighters[0].hp=80;m.fighters[1].hp=50;m.round=30;E.act(m,'guard','a');E.act(m,'guard','e');assert.equal(m.result,'loss');
});
test('variable-vitality archetypes finish bounded 1v1/2v2/3v3 bouts at levels 1, 5 and 10',()=>{
 for(const id of Object.keys(Pool.ARCHETYPES))for(const level of [1,5,10])for(const count of [1,2,3]){
  const pool=CombatCatalog.profiles['archetype:'+id],m=E.create(Array.from({length:count},(_,i)=>fighter('a'+i,{profile:pool.id,level,portraitId:i,skills:pool.initial})),Array.from({length:count},(_,i)=>fighter('e'+i,{profile:pool.id,level,portraitId:i+3,skills:pool.initial})));
  let actions=0;while(m.phase==='live'&&actions++<181){const x=E.choose(m);E.act(m,x.id,x.target);}assert.equal(m.phase,'done');assert.ok(actions<=180);
 }
});
