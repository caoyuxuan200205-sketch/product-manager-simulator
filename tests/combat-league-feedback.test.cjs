const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
const Pool=require('../dist/internPool.js');global.Prestige=require('../dist/prestige.js');
for(const f of ['project','mindset','spine','calendar','orgchart','league','tasks'])require('../dist/'+f+'.js');
global.Career=require('../dist/career.js');for(const f of ['combat-catalog','combat-health','combat-mana'])require('../dist/'+f+'.js');
const E=require('../dist/combat-engine.js'),G=require('../dist/career-combat.js'),M=global.LeagueMatchday,clone=x=>JSON.parse(JSON.stringify(x));
function boot(){const people=Pool.buildTalentPool(),c=Career.init(people);global.state={career:c,page:'combat'};global.people=people;c.taskProgress.unlocks.hackathon=true;G.ensure(c);M.ensure(c);return {c,people};}
function bout(c,people,result){const p=M.peek(c);c.day=p.day;Career.clock(c).minute=900;const m=G.start(c,people,{league:true});m.phase='done';m.result=result;G.settle(c,people);return m;}
test('league receipts snapshot the real score, points and rank after every fixture, once only',()=>{
 const {c,people}=boot();G.ensure(c).draft.positions=[null,null];G.ensure(c).draft.lineups=[{positions:[null,null],skills:{player:['strike']}}];const plans=clone(c.combat.draft.lineups);
 const first=bout(c,people,'win'),snapshot=clone(G.leagueSummary(c));assert.equal(snapshot.pointsDelta,3);assert.equal(snapshot.after.points,3);assert.equal(snapshot.before.played,0);assert.equal(snapshot.after.played,1);assert.equal(snapshot.after.rank,League.standings(c).findIndex(x=>x.id==='player')+1);assert.equal(snapshot.next.round,2);assert.equal(snapshot.next.day,5);assert.equal(snapshot.next.minute,900);
 const f=c.league.rounds[0].find(f=>f.combatId===first.id);assert.equal(snapshot.fixture.homeScore,f.homeScore);assert.equal(snapshot.fixture.awayScore,f.awayScore);assert.ok(c.league.rounds[0].every(f=>f.status==='played'));assert.deepEqual(c.combat.draft.lineups,plans);assert.deepEqual(c.combat.draft.positions,[null,null]);
 const cash=c.cash,xp=c.player.development.totalXp,before=JSON.stringify(c.league);for(let i=0;i<4;i++){G.settle(c,people);G.leagueSummary(c);}assert.equal(c.cash,cash);assert.equal(c.player.development.totalXp,xp);assert.equal(JSON.stringify(c.league),before);
 const second=bout(c,people,'win');assert.equal(second.receipt.league.pointsDelta,3);assert.equal(second.receipt.league.after.points,6);assert.equal(second.receipt.league.rankDelta,second.receipt.league.before.rank-second.receipt.league.after.rank);
 const third=bout(c,people,'loss');assert.equal(third.receipt.league.pointsDelta,0);assert.equal(third.receipt.league.after.points,6);assert.deepEqual(G.leagueSummary(c,first),snapshot);assert.equal(c.league.rounds.flat().filter(f=>f.status==='played').length,24);
 const restored=clone(c);assert.deepEqual(G.leagueSummary(restored,restored.combat.history.find(m=>m.id===first.id)),snapshot);
});
test('old receipts show only verified current fixture data without inventing historical changes',()=>{
 const {c,people}=boot(),m=bout(c,people,'loss');delete m.receipt.league;const cash=c.cash,league=JSON.stringify(c.league),s=G.leagueSummary(c,m);assert.ok(s.legacy);assert.equal(s.before,null);assert.equal(s.pointsDelta,null);assert.equal(s.rankDelta,null);assert.equal(c.cash,cash);assert.equal(JSON.stringify(c.league),league);
 const wrong=clone(m);wrong.fixtureId='not-a-fixture';assert.equal(G.leagueSummary(c,wrong),null);wrong.fixtureId=m.fixtureId;wrong.leagueSeason=99;assert.equal(G.leagueSummary(c,wrong),null);bout(c,people,'win');assert.equal(G.leagueSummary(c,m),null);
});
test('round 30 closes the season without a next opponent, department bouts have no league receipt',()=>{
 const {c,people}=boot();let m;for(let i=0;i<30;i++)m=bout(c,people,i%2?'loss':'win');const s=G.leagueSummary(c);assert.equal(s.round,30);assert.equal(s.next,null);assert.equal(s.seasonFinished,true);assert.equal(s.after.played,30);assert.equal(s.after.rank,c.league.history[0].rank);const cash=c.cash;G.settle(c,people);assert.equal(c.cash,cash);
 const d=G.start(c,people,{opponent:'rd'});d.phase='done';d.result='win';G.settle(c,people);assert.equal(d.receipt.league,undefined);assert.equal(G.leagueSummary(c),null);
});
