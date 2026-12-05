const test=require('node:test'),assert=require('node:assert/strict');global.window=global;
const Pool=require('../dist/internPool.js');global.Prestige=require('../dist/prestige.js');
for(const f of ['project','mindset','spine','calendar','orgchart','league','tasks'])require('../dist/'+f+'.js');
global.Career=require('../dist/career.js');for(const f of ['combat-catalog','combat-health','combat-mana'])require('../dist/'+f+'.js');
const E=require('../dist/combat-engine.js'),G=require('../dist/career-combat.js'),M=global.LeagueMatchday,clone=x=>JSON.parse(JSON.stringify(x));
const fighter=ref=>({ref,name:ref,skills:['strike','burst','guard','heal'],maxHp:100,abilities:{product:70,ai:70,data:70,execution:70}});
function boot(n=0){const people=Pool.buildTalentPool(),c=Career.init(people);global.state={career:c,page:'combat'};global.people=people;c.taskProgress.unlocks.hackathon=true;people.slice(0,n).forEach(p=>{p.state='已入职';p.offer={salary:150};});G.ensure(c);M.ensure(c);c.day=M.peek(c).day;Career.clock(c).minute=900;return {c,people,members:people.slice(0,n).map(p=>'talent:'+p.id)};}
function finish(m){let n=0;while(m.phase==='live'&&n++<300){const a=E.choose(m);E.act(m,a.id,a.target);}assert.equal(m.phase,'done');}

test('league always fields three opponents, preview is identical and XP belongs only to entrants',()=>{
 for(const n of [0,1,2]){const {c,people,members}=boot(n),opponent=M.peek(c).opponent.id,preview=G.leagueLineup(c,opponent),m=G.start(c,people,{league:true,members});
  assert.equal(m.fighters.filter(f=>f.side==='ally').length,n+1);const enemies=m.fighters.filter(f=>f.side==='enemy');assert.equal(enemies.length,3);
  for(let i=0;i<3;i++)for(const key of ['ref','skills','maxHp','maxMp','profile','abilities'])assert.deepEqual(enemies[i][key],preview[i][key]);
  const copy=clone(m);finish(m);finish(copy);assert.deepEqual(copy,m);const r=G.settle(c,people);assert.equal(r.rows.length,n+1);assert.ok(r.xp>0);
  const fixture=c.league.rounds[0].find(f=>f.combatId===m.id);assert.equal(fixture.homeTeamSize,fixture.home==='player'?n+1:3);assert.equal(fixture.awayTeamSize,fixture.away==='player'?n+1:3);
 }
});
test('every member receives one slot in unequal teams, including enemy-first overtime after reload',()=>{
 const firstSides=new Set();for(const n of [1,2,3]){const m=E.create(Array.from({length:n},(_,i)=>fighter('a'+i)),[fighter('b0'),fighter('b1'),fighter('b2')]);assert.equal(m.order.length,n+3);assert.equal(new Set(m.order).size,n+3);finish(m);}
 for(let seed=0;seed<6;seed++){
  const m=E.create([fighter('a')],[fighter('b0'),fighter('b1'),fighter('b2')],{decisiveVersion:1,fixtureId:'unequal-'+seed});
  m.fighters[0].hp=30;m.fighters[1].hp=m.fighters[2].hp=0;m.fighters[3].hp=90;m.round=30;m.cursor=m.order.length-1;
  E.act(m,'guard','b2');assert.ok(m.overtime);firstSides.add(m.overtime.firstSide);assert.equal(m.order.length,4);assert.equal(new Set(m.order).size,4);
  const saved=clone(m);finish(m);finish(saved);assert.deepEqual(saved,m);
 }assert.deepEqual([...firstSides].sort(),['ally','enemy']);
 assert.throws(()=>E.create([], [fighter('b')]),/1–3/);assert.throws(()=>E.create([fighter('a')],[]),/1–3/);
});
test('department practice continues to match the real player team size',()=>{
 for(const n of [0,1,2]){const {c,people,members}=boot(n),m=G.start(c,people,{members,opponent:'rd'});assert.equal(m.fighters.length,(n+1)*2);G.abandon(c,people);assert.equal(m.phase,'abandoned');assert.equal(c.league.currentRound,0);}
});
test('league surrender settles a loss, preserves real damage and gives no growth, cash or completion credit',()=>{
 const {c,people,members}=boot(2),m=G.start(c,people,{league:true,members});G.act(c,people,'strike',m.fighters.find(f=>f.side==='enemy').ref);
 const damage=clone(m.damageStats),cash=c.cash,growth=JSON.stringify([c.player,...people.slice(0,2)].map(p=>p.development)),learning=JSON.stringify(c.combat.learning),metrics=Object.keys(c.taskProgress.facts.matches||{}).length;
 const receipt=G.abandon(c,people);assert.equal(m.phase,'done');assert.equal(m.result,'loss');assert.equal(m.decision.kind,'forfeit');assert.equal(c.league.table.player.lost,1);assert.equal(c.league.table.player.points,0);assert.equal(c.league.currentRound,1);assert.equal(c.league.rounds[0].filter(f=>f.status==='played').length,8);
 assert.deepEqual(m.damageStats,damage);assert.equal(c.league.table.player.damageDealt,damage.ally.dealt);assert.equal(c.league.table.player.damageTaken,damage.ally.taken);
 assert.equal(receipt.cash,0);assert.equal(receipt.xp,0);assert.equal(c.cash,cash);assert.equal(JSON.stringify([c.player,...people.slice(0,2)].map(p=>p.development)),growth);assert.equal(JSON.stringify(c.combat.learning),learning);assert.equal(Object.keys(c.taskProgress.facts.matches||{}).length,metrics);
 const storage={v:{},setItem(k,v){this.v[k]=v;},getItem(k){return this.v[k]||null;}};Career.save(storage,1,{career:c,page:'combat'},people);const loaded=Career.load(storage,1),saved=JSON.stringify(loaded.state.career);G.settle(loaded.state.career,loaded.people);assert.equal(JSON.stringify(loaded.state.career),saved);assert.throws(()=>G.start(c,people,{league:true,members}),/下一比赛日/);
});
test('failed surrender settlement restores the live battle without consuming its fixture',()=>{
 const {c,people}=boot(),m=G.start(c,people,{league:true});m.damageStats.ally.dealt=10;const before=JSON.stringify(c);assert.throws(()=>G.abandon(c,people),/伤害统计/);assert.equal(JSON.stringify(c),before);assert.equal(m.phase,'live');assert.equal(c.league.currentRound,0);
});
