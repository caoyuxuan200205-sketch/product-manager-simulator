const test=require('node:test'),assert=require('node:assert/strict');global.window=global;
const Pool=require('../dist/internPool.js');global.Prestige=require('../dist/prestige.js');
for(const f of ['project','mindset','spine','calendar','orgchart','league','tasks'])require('../dist/'+f+'.js');global.Career=require('../dist/career.js');
for(const f of ['combat-catalog','combat-health','combat-mana'])require('../dist/'+f+'.js');
const E=require('../dist/combat-engine.js'),G=require('../dist/career-combat.js'),L=global.League,M=global.LeagueMatchday,clone=x=>JSON.parse(JSON.stringify(x));
function boot(){const people=Pool.buildTalentPool(),c=Career.init(people);global.state={career:c,page:'combat'};global.people=people;c.taskProgress.unlocks.hackathon=true;people.slice(0,2).forEach(p=>{p.state='已入职';p.offer={salary:150};});G.ensure(c).draft.members=people.slice(0,2).map(p=>'talent:'+p.id);Project.levelStatus(c.player);M.ensure(c);return {c,people};}
function bout(c,people,retire=false){const p=M.peek(c);c.day=p.day;Career.clock(c).minute=900;const m=G.start(c,people,{league:true});if(retire){G.abandon(c,people);return m;}let n=0;while(m.phase==='live'&&n++<300){const a=E.choose(m);G.act(c,people,a.id,a.target);}assert.equal(m.phase,'done');return m;}

test('two real seasons archive independently, pay once, retain growth and generate fresh fixtures and matchdays',()=>{
 const {c,people}=boot();let last,previousCash;for(let i=0;i<30;i++){previousCash=c.cash;last=bout(c,people);}
 const first=L.seasonSummary(c),archive=JSON.stringify(first);assert.equal(first.standings.length,16);assert.equal(first.rounds.flat().length,240);assert.equal(first.reward.completed,30);assert.equal(first.reward.amount,L.prize(first.rank));assert.equal(first.reward.paid,true);
 assert.equal(c.cash,previousCash+last.receipt.cash+first.reward.amount);assert.deepEqual(last.receipt.league.seasonSummary.reward,first.reward);const afterCash=c.cash;L.completeSeason(c);G.settle(c,people);assert.equal(L.claimSeasonReward(c,1),0);assert.equal(c.cash,afterCash);
 const growth=JSON.stringify([c.player,...people.slice(0,2)].map(p=>p.development)),learning=JSON.stringify(c.combat.learning),draft=JSON.stringify(c.combat.draft),oldIds=new Set(first.rounds.flat().map(f=>f.id)),day=c.day;
 assert.equal(L.startNextSeason(c,1),2);c.company.name='向光新名字';M.ensure(c);assert.equal(c.league.currentRound,0);assert.equal(M.peek(c).day,day+5);assert.equal(M.peek(c).minute,900);assert.equal(M.shouldOpen(c),false);assert.equal(Object.keys(c.league.matchdays.autoOpened).length,0);
 assert.ok(c.league.rounds.flat().every(f=>f.id.startsWith('s2_')&&!oldIds.has(f.id)));assert.ok(Object.values(c.league.table).every(r=>r.played===0&&r.points===0&&r.damageDealt===0&&r.damageTaken===0));assert.equal(JSON.stringify(c.combat.learning),learning);assert.equal(JSON.stringify(c.combat.draft),draft);assert.equal(JSON.stringify([c.player,...people.slice(0,2)].map(p=>p.development)),growth);
 assert.throws(()=>L.startNextSeason(c,1),/切换/);assert.throws(()=>L.startNextSeason(c,2),/三十轮/);assert.equal(JSON.stringify(L.seasonSummary(c,1)),archive);assert.throws(()=>G.start(c,people,{league:true}),/下一比赛日/);
 const secondFirst=bout(c,people),secondDay=c.day;assert.equal(secondFirst.leagueSeason,2);assert.equal(secondFirst.leagueRound,1);assert.equal(c.league.table.player.played,1);
 const missing=clone(c);delete missing.league.matchdays;M.ensure(missing);assert.equal(missing.league.matchdays.days[0],secondDay,'schedule reconstruction must ignore season-one battles');
 for(let i=1;i<30;i++)bout(c,people);assert.equal(c.league.history.length,2);assert.equal(L.seasonSummary(c,2).reward.completed,30);assert.equal(JSON.stringify(L.seasonSummary(c,1)),archive);assert.equal(c.league.history.filter(h=>h.season===2).length,1);assert.equal(M.peek(c),null);
 const storage={v:{},setItem(k,v){this.v[k]=v;},getItem(k){return this.v[k]||null;}};Career.save(storage,1,{career:c,page:'hackathon'},people);const loaded=Career.load(storage,1),savedCash=loaded.state.career.cash;L.completeSeason(loaded.state.career);G.settle(loaded.state.career,loaded.people);assert.equal(loaded.state.career.cash,savedCash);assert.equal(loaded.state.career.league.history.length,2);
});
test('surrender rounds do not generate season prize money or growth',()=>{
 const {c,people}=boot(),cash=c.cash,growth=JSON.stringify([c.player,...people.slice(0,2)].map(p=>p.development));for(let i=0;i<30;i++)bout(c,people,true);
 const entry=L.seasonSummary(c);assert.equal(entry.reward.completed,0);assert.equal(entry.reward.amount,0);assert.equal(entry.reward.paid,true);assert.equal(c.cash,cash);assert.equal(JSON.stringify([c.player,...people.slice(0,2)].map(p=>p.development)),growth);assert.equal(c.league.table.player.lost,30);assert.equal(c.league.table.player.points,0);
});
test('old finished season migrates from real final data, never pays on read, and claims once before rollover',()=>{
 const {c,people}=boot();for(let i=0;i<30;i++)bout(c,people,true);const completed=c.league.rounds.flat().find(f=>f.home==='player'||f.away==='player');completed.decision='health';const old=c.league.history[0];c.league.history=[{season:old.season,champion:old.champion,rank:old.rank,day:old.day}];const cash=c.cash;
 L.ensure(c);const entry=L.seasonSummary(c);assert.equal(c.cash,cash);assert.equal(entry.reward.paid,false);assert.equal(entry.reward.completed,1);assert.equal(entry.reward.amount,Math.round(L.prize(entry.rank)/30));assert.equal(entry.standings.length,16);assert.equal(c.league.history.length,1);
 const amount=entry.reward.amount;L.startNextSeason(c);assert.equal(c.cash,cash+amount);assert.equal(L.claimSeasonReward(c,1),0);assert.equal(c.cash,cash+amount);
});
test('partial seasons cannot be archived, rewarded or replaced; historical names and results stay frozen',()=>{
 const {c}=boot(),before=JSON.stringify(c);assert.equal(L.seasonSummary(c),null);assert.throws(()=>L.completeSeason(c),/尚未结束/);assert.throws(()=>L.claimSeasonReward(c),/没有可结算/);assert.throws(()=>L.startNextSeason(c),/三十轮/);assert.equal(JSON.stringify(c),before);
 const ids=L.ensure(c).clubIds;for(const season of [1,2,12]){const fixtures=L.schedule(ids,season).flat();assert.equal(new Set(fixtures.map(f=>f.id)).size,240);assert.ok(fixtures.every(f=>f.id.startsWith('s'+season+'_')));for(const id of ids){assert.equal(fixtures.filter(f=>f.home===id).length,15);assert.equal(fixtures.filter(f=>f.away===id).length,15);}}
});
