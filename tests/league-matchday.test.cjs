const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
const Pool=require('../dist/internPool.js');global.Prestige=require('../dist/prestige.js');
require('../dist/project.js');require('../dist/mindset.js');require('../dist/spine.js');require('../dist/calendar.js');require('../dist/orgchart.js');require('../dist/league.js');require('../dist/tasks.js');
global.Career=require('../dist/career.js');require('../dist/combat-catalog.js');require('../dist/combat-health.js');require('../dist/combat-mana.js');
const E=require('../dist/combat-engine.js'),G=require('../dist/career-combat.js'),M=global.LeagueMatchday;
const clone=x=>JSON.parse(JSON.stringify(x));
function boot(unlock=true){const people=Pool.buildTalentPool(),c=Career.init(people);global.state={career:c,page:'office'};global.people=people;c.taskProgress.unlocks.hackathon=unlock;Tasks.sync(c,people,state);return {c,people};}
function finish(c,people){let i=0;while(G.active(c).phase==='live'&&i++<180){const a=E.choose(G.active(c));G.act(c,people,a.id,a.target);}assert.equal(G.active(c).phase,'done');return G.active(c);}

test('locked careers do not schedule a league or create matchday messages',()=>{
 const {c,people}=boot(false);assert.equal(M.ensure(c),null);assert.equal(M.peek(c),null);Career.next(c,people);assert.equal(c.league?.matchdays,undefined);assert.equal(c.spine.messages.filter(m=>m.leagueMatch).length,0);
});
test('unlock schedules tomorrow then every three workdays, preserving all fixed opponents and venues',()=>{
 const {c}=boot();const l=League.ensure(c),before=l.rounds.map(r=>r.map(f=>[f.id,f.home,f.away]));assert.equal(M.peek(c).day,2);assert.equal(M.peek(c).due,false);
 assert.deepEqual(l.matchdays.days,Array.from({length:30},(_,i)=>2+i*3));assert.deepEqual(l.rounds.map(r=>r.map(f=>[f.id,f.home,f.away])),before);assert.ok(l.rounds.every((r,i)=>r.every(f=>f.scheduledDay===2+i*3)));
 assert.match(M.date(c,5),/4月17/);assert.match(M.date(c,6),/4月20/);
});
test('real MVP unlock starts the schedule on the observed unlock day without retroactive fixtures',()=>{
 const {c,people}=boot(false);c.day=9;Tasks.record(c,'mvpLaunches','real-launch');Tasks.sync(c,people,state);assert.ok(Tasks.can(c,'hackathon'));assert.equal(c.league.matchdays.registeredDay,9);assert.equal(M.peek(c).day,10);assert.equal(M.peek(c).due,false);
});
test('real day advance generates one delivered nonmodal notice; refresh/save sync never duplicates it',()=>{
 const {c,people}=boot();const clock=Career.clock(c),cash=c.cash;assert.equal(c.spine.messages.filter(m=>m.leagueMatch).length,0);Career.next(c,people);assert.equal(c.day,2);assert.ok(M.peek(c).due);
 const list=c.spine.messages.filter(m=>m.leagueMatch);assert.equal(list.length,1);assert.equal(list[0].kind,'note');assert.equal(list[0].officeNotice.shown,true);assert.equal(list[0].read,false);assert.equal(list[0].leagueMatch.fixtureId,M.peek(c).fixtureId);assert.equal(list[0].options,undefined);assert.equal(c.cash,cash);
 for(let i=0;i<5;i++)Tasks.sync(c,people,state);const copy=clone(c);M.sync(copy);assert.equal(copy.spine.messages.filter(m=>m.leagueMatch).length,1);assert.equal(copy.league.matchdays.notices[list[0].leagueMatch.fixtureId].messageId,list[0].id);assert.equal(Career.clock(c).minute,540);assert.equal(c.combat?.active??null,null);
});
test('before matchday official league is rejected, while department practice remains available',()=>{
 const {c,people}=boot(),cash=c.cash;assert.throws(()=>G.start(c,people,{league:true}),/下一比赛日/);assert.equal(c.combat.active,null);assert.equal(c.cash,cash);const m=G.start(c,people,{opponent:'rd'});assert.equal(m.kind,'department');
});
test('calendar lists future league dates and overdue catchup without consuming appointment slots or changing results',()=>{
 const {c,people}=boot();const before=JSON.stringify(c.league),items=clone(c.calendar.items);const rows=Calendar.agenda(c,people,2).filter(x=>x.leagueMatch);assert.equal(rows.length,1);assert.equal(rows[0].leagueMatch.fixtureId,M.peek(c).fixtureId);assert.match(rows[0].detail,new RegExp(M.peek(c).opponent.name));assert.equal(JSON.stringify(c.league),before);assert.deepEqual(c.calendar.items,items);
 c.day=4;assert.equal(Calendar.agenda(c,people,4).filter(x=>x.leagueMatch).length,1);assert.match(Calendar.agenda(c,people,4).find(x=>x.leagueMatch).title,/待补赛/);
});
test('later survives refresh for this day and reappears next workday without forfeit or duplicate notification',()=>{
 const {c,people}=boot();Career.next(c,people);const p=M.peek(c);M.dismiss(c,p.fixtureId);assert.ok(M.peek(clone(c)).dismissed);Career.next(c,people);assert.equal(M.peek(c).dismissed,false);assert.ok(M.peek(c).overdue);assert.equal(c.league.currentRound,0);assert.equal(c.league.table.player.played,0);assert.equal(c.spine.messages.filter(m=>m.leagueMatch).length,1);assert.throws(()=>M.dismiss(c,'stale-fixture'),/已失效/);
});
test('confirmed matchday uses scheduled opponent, locks office clock and resumes the exact active snapshot',()=>{
 const {c,people}=boot();Career.next(c,people);Career.clock(c).minute=M.KICKOFF;const p=M.peek(c),m=G.start(c,people,{league:true});assert.equal(m.fixtureId,p.fixtureId);assert.equal(m.opponent,p.opponent.id);assert.equal(m.leagueRound,p.round);assert.ok(Career.clock(c).paused);assert.equal(M.peek(c).live,true);const before=clone(m),copy=clone(c);M.sync(copy);assert.deepEqual(copy.combat.active,before);assert.equal(copy.spine.messages.filter(m=>m.leagueMatch).length,1);assert.throws(()=>Career.next(c,people),/比赛/);
});
test('league surrender records a loss and advances the fixture without rewards or a replay',()=>{
 const {c,people}=boot();Career.next(c,people);Career.clock(c).minute=M.KICKOFF;const p=M.peek(c),cash=c.cash;G.start(c,people,{league:true});G.abandon(c,people);assert.equal(c.cash,cash);assert.equal(c.league.currentRound,1);assert.equal(c.league.table.player.lost,1);assert.notEqual(M.peek(c).fixtureId,p.fixtureId);assert.equal(M.peek(c).day,5);assert.equal(M.peek(c).due,false);assert.throws(()=>G.start(c,people,{league:true}),/下一比赛日/);
});
test('finishing one real league bout settles all eight fixtures and schedules only the next matchday',()=>{
 const {c,people}=boot();Career.next(c,people);Career.clock(c).minute=M.KICKOFF;G.start(c,people,{league:true});const m=finish(c,people),before=JSON.stringify(c.league),cash=c.cash;assert.equal(c.league.currentRound,1);assert.ok(c.league.rounds[0].every(f=>f.status==='played'&&f.playedDay===2));assert.equal(M.peek(c).round,2);assert.equal(M.peek(c).day,5);assert.equal(M.peek(c).due,false);assert.equal(c.league.matchdays.completed[m.fixtureId].combatId,m.id);G.settle(c,people);assert.equal(c.cash,cash);assert.equal(JSON.stringify(c.league),before);assert.throws(()=>G.start(c,people,{league:true}),/下一比赛日/);
});
test('late catchup postpones future rounds with three-workday spacing and never replays old results',()=>{
 const {c,people}=boot();c.day=14;Tasks.sync(c,people,state);G.start(c,people,{league:true});finish(c,people);assert.equal(c.league.rounds[0][0].scheduledDay,2);assert.equal(c.league.rounds[0][0].playedDay,14);assert.equal(M.peek(c).day,17);assert.equal(c.league.matchdays.days[2],20);assert.equal(c.league.rounds[1][0].scheduledDay,17);assert.equal(c.league.table.player.played,1);
});
test('older started leagues migrate without changing fighters, scores or the existing active fixture',()=>{
 const {c,people}=boot();c.day=2;Career.clock(c).minute=M.KICKOFF;G.start(c,people,{league:true});const snapshot=clone(c.combat.active),fixtures=c.league.rounds.map(r=>r.map(f=>[f.homeScore,f.awayScore,f.status]));delete c.league.matchdays;for(const f of c.league.rounds.flat())delete f.scheduledDay;M.sync(c);assert.equal(M.peek(c).day,2);assert.equal(M.peek(c).live,true);assert.deepEqual(c.combat.active,snapshot);assert.deepEqual(c.league.rounds.map(r=>r.map(f=>[f.homeScore,f.awayScore,f.status])),fixtures);
});
test('finished seasons never generate a round 31 or another matchday notice',()=>{
 const {c}=boot();c.league.currentRound=30;c.league.status='finished';const messages=c.spine.messages.length;M.sync(c);assert.equal(M.peek(c),null);assert.match(M.reason(c),/赛季已经结束/);assert.equal(c.spine.messages.length,messages);
});
test('kickoff is 15:00, before-time battle is rejected atomically and the exact minute is playable',()=>{
 const {c,people}=boot();Career.next(c,people);assert.equal(M.peek(c).minute,900);assert.equal(M.time(c),'15:00');assert.equal(M.peek(c).due,true);assert.equal(M.peek(c).ready,false);Career.clock(c).minute=899.99;
 const cash=c.cash,seq=c.combat.seq;assert.throws(()=>G.start(c,people,{league:true}),/15:00/);assert.equal(c.cash,cash);assert.equal(c.combat.seq,seq);assert.equal(c.combat.active,null);Career.clock(c).minute=900;assert.equal(M.peek(c).ready,true);assert.ok(G.start(c,people,{league:true}));
});
test('clock stops exactly at kickoff at either speed, advances work only to that point and never starts a battle',()=>{
 const original=global.WorkActivities;
 try{for(const speed of [1,2]){const {c,people}=boot();Career.next(c,people);Object.assign(Career.clock(c),{minute:899.9,paused:false,speed});const calls=[];global.WorkActivities={advance(c,people,from,to){assert.equal(Career.clock(c).paused,false);calls.push([from,to]);},running(){return [];}};const result=Career.clockTick(c,100000);assert.equal(Career.clock(c).minute,900);assert.equal(Career.clock(c).paused,true);assert.equal(result.matchday,true);assert.deepEqual(calls,[[899.9,900]]);assert.equal(c.combat.active,null);assert.ok(M.shouldOpen(c));assert.equal(c.league.matchdays.autoOpened[M.peek(c).fixtureId],undefined);}}
 finally{global.WorkActivities=original;}
});
test('auto-opening acknowledgement persists once per fixture and closing the panel can resume ordinary time',()=>{
 const {c,people}=boot();Career.next(c,people);Career.clock(c).minute=900;const p=M.peek(c);assert.ok(M.shouldOpen(c));assert.equal(M.markAutoOpened(c,'stale-fixture'),false);assert.equal(M.markAutoOpened(c,p.fixtureId),true);assert.equal(M.markAutoOpened(c,p.fixtureId),false);assert.equal(M.shouldOpen(clone(c)),false);assert.equal(c.league.matchdays.autoOpened[p.fixtureId].minute,900);Career.clock(c).paused=false;Career.clockTick(c,1000);assert.ok(Career.clock(c).minute>900);
});
test('a missed unsurfaced kickoff pauses on return without rewinding or duplicating its notice',()=>{
 const {c,people}=boot();Career.next(c,people);Object.assign(Career.clock(c),{minute:937,paused:false});const before=c.spine.messages.filter(m=>m.leagueMatch).length,result=Career.clockTick(c,1000);assert.equal(Career.clock(c).minute,937);assert.equal(Career.clock(c).paused,true);assert.equal(result.matchday,true);assert.ok(M.shouldOpen(c));M.sync(c);assert.equal(c.spine.messages.filter(m=>m.leagueMatch).length,before);
});
test('a different active competition defers auto-opening until it finishes or retreats',()=>{
 const {c,people}=boot();Career.next(c,people);Career.clock(c).minute=900;G.start(c,people,{opponent:'rd'});assert.equal(M.shouldOpen(c),false);assert.equal(M.markAutoOpened(c,M.peek(c).fixtureId),false);G.abandon(c);assert.ok(M.shouldOpen(c));
});
test('older matchday records gain kickoff fields without changing planned days, notices or an active battle',()=>{
 const {c,people}=boot();Career.next(c,people);Career.clock(c).minute=900;G.start(c,people,{league:true});const days=clone(c.league.matchdays.days),notices=clone(c.league.matchdays.notices),battle=clone(c.combat.active);delete c.league.matchdays.kickoffMinute;delete c.league.matchdays.autoOpened;Career.clock(c).minute=600;M.ensure(c);assert.equal(M.time(c),'15:00');assert.deepEqual(c.league.matchdays.days,days);assert.deepEqual(c.league.matchdays.notices,notices);assert.deepEqual(c.combat.active,battle);assert.equal(M.shouldOpen(c),false);assert.ok(c.league.rounds[1].every(f=>f.scheduledMinute===900));
});
