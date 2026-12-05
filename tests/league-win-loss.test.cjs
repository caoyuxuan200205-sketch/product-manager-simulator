const test=require('node:test'),assert=require('node:assert/strict');global.window=global;
const Pool=require('../dist/internPool.js');global.Prestige=require('../dist/prestige.js');for(const f of ['project','mindset','spine','calendar','orgchart','league','tasks'])require('../dist/'+f+'.js');global.Career=require('../dist/career.js');for(const f of ['combat-catalog','combat-health','combat-mana'])require('../dist/'+f+'.js');const E=require('../dist/combat-engine.js'),G=require('../dist/career-combat.js'),M=global.LeagueMatchday,clone=x=>JSON.parse(JSON.stringify(x));
const fighter=(ref,maxHp=100)=>({ref,name:ref,skills:['strike','burst','guard','heal'],maxHp,abilities:{product:70,ai:70,data:70,execution:70}});
const match=(n=1,extra={},maxHp=100)=>E.create(Array.from({length:n},(_,i)=>fighter('a'+i,maxHp)),Array.from({length:n},(_,i)=>fighter('b'+i,maxHp)),{kind:'league',decisiveVersion:1,fixtureId:'s1_r1_m1',...extra});
function endTurn(m){m.round=30;m.cursor=m.order.length-1;const a=E.actor(m);E.act(m,'guard',a.ref);}
function finish(m){let n=0;while(m.phase==='live'&&n++<300){const a=E.choose(m);E.act(m,a.id,a.target);}assert.equal(m.phase,'done');return n;}
function boot(){const people=Pool.buildTalentPool(),c=Career.init(people);global.state={career:c,page:'combat'};global.people=people;c.taskProgress.unlocks.hackathon=true;G.ensure(c);M.ensure(c);return {c,people};}
function start(c,people){const p=M.peek(c);c.day=p.day;Career.clock(c).minute=900;return G.start(c,people,{league:true});}
function careerFinish(c,people){let n=0;while(G.active(c).phase==='live'&&n++<300){const a=E.choose(G.active(c));G.act(c,people,a.id,a.target);}assert.equal(G.active(c).phase,'done');return G.active(c);}

test('new league resolves round limit by survivors before normalized HP, then HP',()=>{
 const m=match(3);m.fighters[1].hp=m.fighters[2].hp=0;for(const f of m.fighters.filter(f=>f.side==='enemy'))f.hp=1;endTurn(m);assert.equal(m.result,'loss');assert.equal(m.decision.kind,'survivors');
 const n=match();n.fighters[1].hp=80;endTurn(n);assert.equal(n.result,'win');assert.equal(n.decision.kind,'health');assert.equal(n.overtime,undefined);
});
test('exact tie enters real overtime, clears shields/statuses, and rejects support atomically',()=>{
 const m=match();m.fighters[0].statuses.focus={value:.2,expires:99};endTurn(m);assert.equal(m.phase,'live');assert.equal(m.result,null);assert.equal(m.round,31);assert.ok(m.overtime);assert.ok(m.fighters.every(f=>f.shield===0&&!Object.keys(f.statuses).length));
 const a=E.actor(m),before=JSON.stringify(m);assert.match(E.reason(m,a,'heal'),/决胜加赛/);assert.throws(()=>E.act(m,'heal',a.ref),/决胜加赛/);assert.equal(JSON.stringify(m),before);assert.equal(E.choose(m).id,'strike');assert.ok(finish(m)<20);assert.ok(['win','loss'].includes(m.result));assert.equal(m.decision.kind,'overtime');
});
test('overtime seed, turn and outcome survive JSON reload; both sides can draw initiative',()=>{
 const choices=new Set();for(let i=0;i<12;i++){const m=match(1,{fixtureId:'s1_r'+(i+1)+'_m1'});endTurn(m);choices.add(m.overtime.firstSide);const copy=clone(m);finish(m);finish(copy);assert.deepEqual(copy,m);}assert.deepEqual([...choices].sort(),['ally','enemy']);
});
test('simultaneous knockout revives one captain per side, counts each ref once, and finishes',()=>{
 const m=match(3);for(const f of m.fighters)f.hp=0;m.fighters[0].hp=1;m.fighters[3].hp=1;m.fighters[3].statuses.counter={value:1,cap:10,expires:3};E.act(m,'strike','b0');assert.ok(m.overtime);assert.deepEqual(m.overtime.revived,['a0','b0']);assert.equal(m.knockoutRefs.length,6);assert.equal(m.fighters.filter(f=>f.hp>0).length,2);finish(m);assert.equal(new Set(m.knockoutRefs).size,6);assert.ok(['win','loss'].includes(m.result));
});
test('escalating overtime terminates even at maximum supported HP',()=>{const m=match(3,{},10000);endTurn(m);const actions=finish(m);assert.ok(actions<90,actions);assert.ok(m.round<=43);});
test('department and existing snapshots keep their original draw rules',()=>{const m=match();delete m.decisiveVersion;delete m.knockoutRefs;delete m.tiebreakSeed;m.fighters[0].hp=m.fighters[1].hp=1;m.fighters[1].statuses.counter={value:1,cap:10,expires:3};E.act(m,'strike','b0');assert.equal(m.result,'draw');assert.equal(m.overtime,undefined);});

test('real round records actual knockouts and independently credits its winner even at 0:0',()=>{
 const {c,people}=boot();people.slice(0,2).forEach(p=>{p.state='已入职';p.offer={salary:150};});G.ensure(c).draft.members=people.slice(0,2).map(p=>'talent:'+p.id);const m=start(c,people);assert.equal(m.decisiveVersion,1);const foe=m.fighters.find(f=>f.side==='enemy');foe.hp=Math.floor(foe.maxHp*.5);m.round=30;m.cursor=m.order.length-1;const actor=E.actor(m);actor.skills=['strike','burst','guard','heal'];m.skillBook.guard=CombatCatalog.skills.guard;G.act(c,people,'guard',actor.ref);assert.equal(m.result,'win');assert.equal(m.decision.kind,'health');const f=c.league.rounds[0].find(f=>f.combatId===m.id);assert.equal(f.homeScore,0);assert.equal(f.awayScore,0);assert.equal(f.winner,'player');assert.equal(c.league.table.player.points,3);assert.equal(c.league.table.player.won,1);assert.equal(c.league.table.player.drawn,0);assert.equal(c.league.table.player.knockoutPlayed,1);
 assert.ok(c.league.rounds[0].every(f=>f.scoringVersion===3&&[f.home,f.away].includes(f.winner)));assert.equal(Object.values(c.league.table).reduce((n,r)=>n+r.points,0),24);assert.equal(Object.values(c.league.table).reduce((n,r)=>n+r.drawn,0),0);assert.equal(m.receipt.league.fixture.winner,'player');assert.equal(m.receipt.league.fixture.scoringVersion,3);
 const before=JSON.stringify(c),xp=c.player.development.totalXp;G.settle(c,people);assert.equal(c.player.development.totalXp,xp);assert.equal(JSON.stringify(c),before);
});
test('normal combat score equals actual damage, unique KOs remain available, totals update once through reload and later rounds',()=>{
 const {c,people}=boot();let old;for(let i=0;i<3;i++){start(c,people);const m=careerFinish(c,people),f=c.league.rounds[i].find(f=>f.combatId===m.id),ally=m.fighters.filter(f=>f.side==='ally'&&m.knockoutRefs.includes(f.ref)).length,enemy=m.fighters.filter(f=>f.side==='enemy'&&m.knockoutRefs.includes(f.ref)).length;assert.equal(f.homeKnockouts,f.home==='player'?enemy:ally);assert.equal(f.awayKnockouts,f.away==='player'?enemy:ally);assert.equal(f.homeScore,m.damageStats[f.home==='player'?'ally':'enemy'].dealt);assert.equal(f.awayScore,m.damageStats[f.home==='player'?'enemy':'ally'].dealt);assert.equal(c.league.table.player.damagePlayed,i+1);assert.equal(c.league.table.player.drawn,0);if(i===0)old=clone(m.receipt.league);assert.equal(c.league.table.player.knockoutPlayed,i+1);}
 const r=c.league.table.player;assert.equal(r.knockoutDiff,r.knockouts-r.knockedOut);assert.equal(r.points,3*r.won);assert.deepEqual(c.combat.history.find(m=>m.leagueRound===1).receipt.league,old);const saved=clone(c),before=JSON.stringify(saved);League.ensure(saved);G.settle(saved,people);assert.equal(JSON.stringify(saved),before);
});
test('old synthetic scores are not migrated into knockout stats or awarded again',()=>{
 const {c}=boot(),l=c.league,f=l.rounds[0][0];Object.assign(f,{status:'played',homeScore:2,awayScore:0});for(const id of [f.home,f.away]){const r=l.table[id];Object.assign(r,{played:1,won:id===f.home?1:0,lost:id===f.away?1:0,points:id===f.home?3:0,for:id===f.home?2:0,against:id===f.away?2:0,diff:id===f.home?2:-2});for(const key of ['knockouts','knockedOut','knockoutDiff','knockoutPlayed'])delete r[key];}
 const before=clone(f),cash=c.cash;League.ensure(c);for(const id of [f.home,f.away]){const r=l.table[id];assert.equal(r.knockoutPlayed,0);assert.equal(r.knockouts,0);assert.equal(r.knockoutDiff,0);}assert.deepEqual(f,before);assert.equal(c.cash,cash);assert.equal(l.table[f.home].points,3);const snapshot=JSON.stringify(c);League.ensure(c);assert.equal(JSON.stringify(c),snapshot);
});
test('unfinished old league can settle its old draw; new matches still reject a draw atomically',()=>{
 const {c,people}=boot(),m=start(c,people);m.phase='done';m.result='draw';const before=JSON.stringify(c);assert.throws(()=>G.settle(c,people),/必须决出胜负/);assert.equal(JSON.stringify(c),before);delete m.decisiveVersion;G.settle(c,people);assert.equal(c.league.table.player.points,1);assert.equal(c.league.table.player.drawn,1);assert.equal(c.league.table.player.knockoutPlayed,0);assert.equal(m.receipt.league.fixture.scoringVersion,1);
});
test('finished legacy seasons retain their original damage tie-break',()=>{
 const {c}=boot(),l=c.league;l.currentRound=30;delete l.rankingVersion;for(const r of Object.values(l.table))r.points=0;for(const id of ['player','tencent'])Object.assign(l.table[id],{points:6,damageDiff:20,damagePlayed:2});l.table.player.diff=99;l.table.tencent.diff=-99;const f=l.rounds.flat().find(f=>[f.home,f.away].includes('player')&&[f.home,f.away].includes('tencent'));Object.assign(f,{status:'played',scoringVersion:2,homeScore:1,awayScore:1,winner:'tencent'});assert.equal(League.standings(c)[0].id,'tencent');l.table.player.damageDiff=30;assert.equal(League.standings(c)[0].id,'player');
});
test('tied points use head-to-head and quality of wins regardless of farmed damage',()=>{
 const {c}=boot(),l=c.league;
 Object.assign(l.table.player,{points:12,damageDiff:9000});
 Object.assign(l.table.tencent,{points:12,damageDiff:-500});
 l.table.baidu.points=9;
 l.table.jd.points=3;
 const award=(a,b,winner,leg=0)=>{
  const fixtures=l.rounds.flat().filter(f=>[f.home,f.away].includes(a)&&[f.home,f.away].includes(b));
  Object.assign(fixtures[leg],{status:'played',scoringVersion:3,winner});
 };
 award('player','tencent','tencent');
 award('player','baidu','player');
 award('tencent','jd','tencent');
 assert.equal(League.standings(c)[0].id,'tencent');
 award('player','tencent','player',1);
 assert.equal(League.standings(c)[0].id,'player');
 l.table.tencent.damageDiff=90000;
 assert.equal(League.standings(c)[0].id,'player');
});

test('legacy league pages distinguish missing damage history and keep draw only in historical notes',()=>{
 require('../dist/league-ui.js');const {c}=boot(),l=c.league;Object.assign(l.table.player,{played:3,won:1,lost:1,drawn:1,points:4,for:3,against:3,diff:0,form:['W','D','L']});const html=LeagueUI.page(c,'league-table');assert.doesNotMatch(html,/<th>平<\/th>|<th>净分<\/th>|<th>得分<\/th>/);assert.match(html,/伤害仅统计新制场次/);assert.match(html,/旧制平局/);assert.match(html,/>—<\/td>/);assert.equal(l.table.player.points,4);
});
