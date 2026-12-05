const test=require('node:test'),assert=require('node:assert/strict');global.window=global;
const Pool=require('../dist/internPool.js');global.Prestige=require('../dist/prestige.js');for(const f of ['project','mindset','spine','calendar','orgchart','league','tasks'])require('../dist/'+f+'.js');global.Career=require('../dist/career.js');
const C=require('../dist/combat-catalog.js'),E=require('../dist/combat-engine.js'),O=require('../dist/league-opponents.js'),G=require('../dist/career-combat.js'),L=global.League,M=global.LeagueMatchday,clone=x=>JSON.parse(JSON.stringify(x));
function boot(){const people=Pool.buildTalentPool(),c=Career.init(people);global.people=people;global.state={career:c,page:'combat'};c.taskProgress.unlocks.hackathon=true;G.ensure(c);M.ensure(c);return {c,people};}
function begin(c,people){const p=M.peek(c);c.day=p.day;Career.clock(c).minute=900;return G.start(c,people,{league:true});}
function finish(m){let count=0;while(m.phase==='live'&&count++<300){const a=E.choose(m);E.act(m,a.id,a.target);}assert.equal(m.phase,'done');}

test('all fifteen clubs have distinct named tactics; all eight members rotate and six archetypes are represented',()=>{
 const {c}=boot(),profiles=new Set(),names=new Set();assert.equal(Object.keys(O.CLUBS).length,15);
 for(const club of L.CLUBS){const seen=new Set(),lineups=new Set(),first=O.scouting(c,club.id,1);names.add(first.tactic.name);assert.deepEqual(first.slots,[0,2,7]);
  for(let round=1;round<=30;round++){const p=O.scouting(c,club.id,round);assert.equal(p.fighters.length,3);assert.equal(new Set(p.fighters.map(f=>f.ref)).size,3);assert.equal(p.slots[0],0);p.fighters.forEach(f=>{seen.add(f.ref);profiles.add(f.profile);});lineups.add(p.fighters.map(f=>f.ref).join('|'));}
  assert.equal(seen.size,8);assert.ok(lineups.size>=7);assert.notDeepEqual(O.lineup(c,club.id,1).map(f=>f.ref),O.lineup(c,club.id,16).map(f=>f.ref));
 }assert.equal(names.size,15);assert.equal(profiles.size,6);
});
test('scouting is repeatable across JSON and independent of player power, clock, money and roster order',()=>{
 const {c}=boot();L.ensure(c);const before=JSON.stringify(c),preview=O.scouting(c,'tencent',13);assert.equal(JSON.stringify(c),before);assert.deepEqual(O.scouting(clone(c),'tencent',13),preview);
 c.player.archetype.realAbilities={product:99,ai:99,data:99,execution:99};c.player.development.level=50;c.league.players.reverse();c.cash=1;c.day=999;Career.clock(c).minute=1070;
 assert.deepEqual(O.scouting(c,'tencent',13),preview);
});
test('growth is bounded, skill loadouts contain only learned moves and later stages actually vary',()=>{
 const {c}=boot();for(const club of L.CLUBS){const first=O.scouting(c,club.id,1),late=O.scouting(c,club.id,30);assert.equal(first.level,1);assert.equal(late.level,5);assert.equal(first.unlocks,0);assert.equal(late.unlocks,4);assert.ok(late.fighters[0].maxHp>first.fighters[0].maxHp);assert.notDeepEqual(late.fighters[0].skills,first.fighters[0].skills);
  for(const round of [1,7,13,19,25,30])for(const f of O.lineup(c,club.id,round)){const pool=C.profiles[f.profile];assert.equal(f.skills.length,4);assert.equal(new Set(f.skills).size,4);assert.ok(f.skills.includes('strike'));assert.ok(f.skills.every(id=>pool.skills.includes(id)&&f.leagueTraining.learned.includes(id)));assert.equal(f.leagueTraining.learned.length,4+Math.floor((round-1)/6));assert.ok(Object.values(f.abilities).every(v=>v>=0&&v<=100));}
 }
 c.league.season=2;assert.equal(O.scouting(c,'tencent',1).level,3);c.league.season=99;const capped=O.scouting(c,'tencent',30);assert.equal(capped.level,12);assert.equal(capped.unlocks,4);assert.ok(capped.fighters.every(f=>f.maxHp<250&&f.maxMp<=240));
});
test('started matches freeze roster, skills, AI style and training; a saved old lineup is never reconstructed',()=>{
 const {c,people}=boot(),opponent=M.peek(c).opponent.id,preview=G.leagueScouting(c,opponent),m=begin(c,people);assert.equal(m.lineupVersion,1);assert.equal(m.opponentPlan.tactic.name,preview.tactic.name);
 assert.deepEqual(m.fighters.filter(f=>f.side==='enemy').map(f=>({ref:f.ref,skills:f.skills,maxHp:f.maxHp,maxMp:f.maxMp,aiStyle:f.aiStyle})),preview.fighters.map(f=>({ref:f.ref,skills:f.skills,maxHp:f.maxHp,maxMp:f.maxMp,aiStyle:f.aiStyle})));
 const saved=clone(m);for(const p of c.league.players)p.abilities.product=1;c.day+=20;c.player.development.level=40;
 finish(m);finish(saved);assert.deepEqual(saved,m);
 const old=clone(m);delete old.lineupVersion;delete old.opponentPlan;for(const f of old.fighters){delete f.aiStyle;delete f.leagueTraining;}const frozen=JSON.stringify(old.fighters);c.combat.active=old;G.ensure(c);assert.equal(JSON.stringify(old.fighters),frozen);
});
test('all eight round fixtures use the same round-specific plans and archive their exact starters',()=>{
 const {c,people}=boot(),m=begin(c,people);finish(m);G.settle(c,people);
 for(const fixture of c.league.rounds[0]){assert.equal(fixture.lineupVersion,1);for(const side of ['home','away'])if(fixture[side]!=='player'){const actual=fixture[side+'Lineup'],expected=O.lineup(c,fixture[side],1);assert.deepEqual(actual.map(f=>f.ref),expected.map(f=>f.ref));assert.deepEqual(actual.map(f=>f.skills),expected.map(f=>f.skills));assert.ok(actual.every(f=>f.level===1));}}
});
test('late-season AI starters share one generic healing slot while school heals stay available',()=>{
 const {c}=boot();
 require('../dist/combat-schools.js');
 c.league.season=2;
 for(const schoolVersion of [undefined,1]){
  c.combat.schoolVersion=schoolVersion;
  for(const club of L.CLUBS)for(let round=13;round<=30;round++){
   const starters=O.lineup(c,club.id,round);
   assert.ok(starters.filter(f=>f.skills.includes('heal')).length<=1);
   assert.ok(starters.every(f=>f.skills.length===4&&f.leagueTraining.learned.length>=7));
  }
 }
});
test('AI preferences change tactical choices, stay deterministic and still prioritize a decisive kill',()=>{
 const f=ref=>({ref,name:ref,skills:['strike','guard','burst','p_pie'],maxHp:160,abilities:{product:75,ai:75,data:75,execution:75}}),m=E.create([f('a'),f('c')],[f('b'),f('d')]);m.fighters[0].hp=20;m.fighters[2].shield=m.fighters[3].shield=36;
 m.fighters[0].aiStyle='burst';assert.equal(E.choose(m).id,'burst');m.fighters[0].aiStyle='protect';assert.equal(E.choose(m).id,'p_pie');const before=JSON.stringify(m);assert.deepEqual(E.choose(clone(m)),E.choose(m));assert.equal(JSON.stringify(m),before);
 for(const style of ['burst','protect','sustain','control','attrition']){const n=E.create([f('a')],[f('b')]);n.fighters[0].aiStyle=style;n.fighters[1].hp=1;const a=E.choose(n);assert.ok(C.skills[a.id].effects.some(e=>e.type==='damage'));E.act(n,a.id,a.target);assert.equal(n.result,'win');}
});
