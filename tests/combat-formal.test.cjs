const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
const Pool=require('../dist/internPool.js');
global.Prestige=require('../dist/prestige.js');
require('../dist/project.js');require('../dist/mindset.js');require('../dist/spine.js');require('../dist/calendar.js');require('../dist/orgchart.js');require('../dist/league.js');
require('../dist/tasks.js');
global.Career=require('../dist/career.js');
const Catalog=require('../dist/combat-catalog.js'),E=require('../dist/combat-engine.js'),G=require('../dist/career-combat.js');
// Explicit 100-HP fixtures isolate the original skill arithmetic from vitality tuning.
const fighter=(ref,skills=['strike','burst','guard','heal'])=>({ref,name:ref,skills,abilities:{product:70,ai:70,data:70,execution:70},level:1,maxHp:100});
const legacy=require('./combat-legacy-fixture.cjs');
const match=(skills)=>E.create([fighter('player',skills)],[fighter('enemy')]);
function boot(){const people=Pool.buildTalentPool(),c=Career.init(people);c.taskProgress.unlocks.hackathon=true;global.people=people;global.state={career:c,page:'combat'};for(const p of people.slice(0,2)){p.state='已入职';p.offer={salary:150};}G.ensure(c);return {c,people};}
function toMatchday(c){LeagueMatchday.ensure(c);c.day=LeagueMatchday.peek(c).day;Career.clock(c).minute=LeagueMatchday.KICKOFF;}
function finish(c,people){let steps=0;while(G.active(c).phase==='live'&&steps++<190){const x=E.choose(G.active(c));G.act(c,people,x.id,x.target);}assert.equal(G.active(c).phase,'done');return G.active(c);}
test('88 approved skills and 35 eight-skill pools are the shipped catalog',()=>{
 const approved=require('../docs/combat-skill-catalog-v1.json');assert.deepEqual(Catalog.skills,approved.skills);assert.deepEqual(Catalog.profiles,approved.profiles);assert.equal(Object.keys(Catalog.skills).length,88);
 for(const p of Object.values(Catalog.profiles)){assert.equal(new Set(p.skills).size,8);assert.equal(p.initial.length,4);assert.ok(p.initial.includes('strike'));}
});
test('formal full-screen styles reuse the MVP and include preparation styles',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),ctx={window:{}};vm.runInNewContext(fs.readFileSync('dist/combat-view-style.js','utf8'),ctx);
 const expected=['combat-mvp.css','combat-mvp-theme.css','combat-mvp-reference.css','work-activities.css','guidance-feedback.css','combat-components.css','combat-prep.css','combat-prep-theme.css','combat-results.css','onboarding-meeting.css','combat-tutorial.css'].map(f=>fs.readFileSync('dist/'+f,'utf8').replaceAll('\r\n','\n').replaceAll(':root{',':host{').replaceAll('body{',':host{')).join('\n');assert.equal(ctx.window.CombatViewStyles,expected);
});
test('every shipped effect can resolve a legal action, and invalid target is atomic',()=>{
 for(const skill of Object.values(Catalog.skills)){
  const ids=[...new Set(['strike',skill.id,'guard','heal','burst'])].slice(0,4),m=match(ids),a=E.actor(m),enemy=m.fighters[1];
  a.hp=60;a.shield=0;a.statuses={burn:{value:4,ticks:2},weak:{value:.2,expires:4},growth:{value:0}};
  enemy.shield=20;enemy.statuses={focus:{value:.3,expires:4},counter:{value:.35,cap:10,expires:4}};
  const target=E.targets(m,a,skill.id)[0];assert.ok(target,skill.id);E.act(m,skill.id,target.ref);assert.ok(m.fighters.every(f=>Number.isFinite(f.hp)&&f.hp>=0&&f.hp<=100&&f.shield>=0&&f.shield<=40),skill.id);
 }
 const m=match(),before=JSON.stringify(m);assert.throws(()=>E.act(m,'strike','player'));assert.equal(JSON.stringify(m),before);
});
test('cooldown counts the actor own opportunities, including CD2 N+3 reuse',()=>{
 const m=legacy(match());E.act(m,'burst','enemy');E.act(m,'guard','enemy');assert.equal(E.cooldown(E.actor(m),'burst'),2);
 E.act(m,'guard','player');E.act(m,'strike','player');assert.equal(E.cooldown(E.actor(m),'burst'),1);
 E.act(m,'strike','enemy');E.act(m,'strike','player');assert.equal(E.cooldown(E.actor(m),'burst'),0);
});
test('beta removes shield before damage; sound wave bypasses each target shield',()=>{
 const m=match(['strike','npc_rd_b','guard','heal']);m.fighters[1].shield=20;E.act(m,'npc_rd_b','enemy');assert.equal(m.fighters[1].hp,79.5);assert.equal(m.log[0].events.find(e=>e.type==='damage').value,17.5);assert.equal(m.fighters[1].statuses.poison.ticks,2);assert.equal(m.fighters[1].shield,0);
 const n=E.create([fighter('a',['strike','npc_entertainment_a','guard','heal']),fighter('b')],[fighter('x'),fighter('y')]);n.fighters.filter(f=>f.side==='enemy').forEach(f=>f.shield=20);E.act(n,'npc_entertainment_a','x');for(const f of n.fighters.filter(f=>f.side==='enemy'))assert.equal(f.hp,95.4);
});
test('one multi-hit consumes one exposed/focus and triggers at most one nonrecursive counter',()=>{
 const m=match(['strike','npc_aiDirector_a','guard','heal']);m.fighters[0].statuses.focus={value:.3,expires:3};m.fighters[0].statuses.counter={value:.35,cap:10,expires:3};m.fighters[1].statuses={exposed:{value:.25,expires:3},counter:{value:.35,cap:10,expires:3}};
 const log=E.act(m,'npc_aiDirector_a','enemy');assert.equal(log.events.filter(e=>e.type==='damage').length,3);assert.equal(log.events.filter(e=>e.type==='counter').length,1);assert.ok(log.events.find(e=>e.type==='counter').value<=10);assert.equal(m.fighters[0].statuses.focus,undefined);assert.equal(m.fighters[1].statuses.exposed,undefined);
});
test('dispelled counter does not retaliate; lethal counter resolves simultaneous knockout',()=>{
 const m=match(['strike','r_cannot','guard','heal']);m.fighters[1].statuses.counter={value:.35,cap:10,expires:3};assert.equal(E.act(m,'r_cannot','enemy').events.filter(e=>e.type==='counter').length,0);
 const n=match();n.fighters[0].hp=1;n.fighters[1].hp=1;n.fighters[1].statuses.counter={value:1,cap:10,expires:3};E.act(n,'strike','enemy');assert.equal(n.result,'draw');
});
test('all restoration shares two uses, growth caps, recoil leaves one, burn can kill',()=>{
 const m=legacy(match(['strike','heal','b_progress','guard']));m.fighters[0].hp=20;
 E.act(m,'heal','player');E.act(m,'strike','player');E.act(m,'b_progress','player');E.act(m,'strike','player');assert.equal(m.fighters[0].recoveryUses,2);assert.match(E.reason(m,E.actor(m),'heal'),/两次/);
 const n=match(['strike','b_grow','guard','heal']);for(let i=0;i<4;i++){n.fighters[1].hp=100;n.fighters[0].ready={};n.fighters[1].ready={};E.act(n,'b_grow','enemy');E.act(n,'guard','enemy');}assert.equal(n.fighters[0].statuses.growth.value,.24);
 const r=match(['strike','v_blessing','guard','heal']);r.fighters[0].hp=2;const rl=E.act(r,'v_blessing','enemy');assert.equal(r.fighters[0].hp,1.2);assert.equal(rl.events.find(e=>e.type==='lifesteal').value,7.2);assert.equal(rl.events.find(e=>e.type==='recoil').value,8);
 const b=match(['strike','npc_rd_a','guard','heal']);b.fighters[1].hp=27;E.act(b,'npc_rd_a','enemy');assert.equal(b.phase,'done');assert.equal(b.result,'win');
});
test('actual roster, player growth and JSON resume; invalid members cannot enter',()=>{
 const {c,people}=boot();assert.throws(()=>G.start(c,people,{members:['talent:'+people[3].id]}),/已入职/);assert.throws(()=>G.start(c,people,{members:['talent:0','talent:0']}),/不同/);
 const m=G.start(c,people,{members:['talent:0','talent:1'],opponent:'entertainment'});assert.deepEqual(m.fighters.filter(f=>f.side==='ally').map(f=>f.name),[c.player.name,people[0].name,people[1].name]);assert.equal(m.fighters[3].name,'贺川');assert.equal(m.fighters[0].ref,'player');
 const before=JSON.stringify(m),x=E.choose(m);G.act(c,people,x.id,x.target);const copy=JSON.parse(JSON.stringify(G.active(c)));
 while(G.active(c).phase==='live'){const x=E.choose(G.active(c));G.act(c,people,x.id,x.target);}while(copy.phase==='live'){const x=E.choose(copy);E.act(copy,x.id,x.target);}
 assert.equal(copy.result,G.active(c).result);assert.notEqual(JSON.stringify(m),before);
 assert.ok(c.player.development.totalXp>0);assert.ok(people[0].development.totalXp>0);
 const storage={v:{},setItem(k,v){this.v[k]=v;},getItem(k){return this.v[k]||null;}};Career.save(storage,1,{career:c,page:'combat'},people);const loaded=Career.load(storage,1);const cash=loaded.state.career.cash,xp=loaded.state.career.player.development.totalXp;G.settle(loaded.state.career,loaded.people);assert.equal(loaded.state.career.cash,cash);assert.equal(loaded.state.career.player.development.totalXp,xp);
});
test('clock and daily settlement cannot advance during combat; retreat grants nothing',()=>{
 const {c,people}=boot();G.start(c,people);const cash=c.cash,xp=c.player.development.totalXp,minute=Career.clock(c).minute;Career.clock(c).paused=false;Career.clockTick(c,10000);assert.equal(Career.clock(c).minute,minute);assert.throws(()=>Career.next(c,people),/角色比赛/);G.abandon(c);G.settle(c,people);assert.equal(c.cash,cash);assert.equal(c.player.development.totalXp,xp);
});
test('real awards are once-only and skill learning fallback counts unique completed matches',()=>{
 const {c,people}=boot();const learning=G.learn(c,people,'player');assert.equal(learning.learned.length,4);
 for(let i=0;i<3;i++){c.day=i+1;G.start(c,people,{opponent:'rd'});const cash=c.cash,m=finish(c,people);assert.equal(c.cash,cash+m.receipt.cash);const xp=c.player.development.totalXp;G.settle(c,people);assert.equal(c.player.development.totalXp,xp);}
 assert.equal(G.learn(c,people,'player').matches,3);assert.ok(G.learn(c,people,'player').learned.length>=5);
});
test('league battle closes a full round and updates eight fixtures exactly once',()=>{
 const {c,people}=boot();toMatchday(c);const m=G.start(c,people,{league:true}),id=m.fixtureId;finish(c,people);
 assert.equal(c.league.currentRound,1);assert.equal(c.league.rounds[0].filter(f=>f.status==='played').length,8);assert.equal(c.league.table.player.played,1);assert.equal(c.league.rounds[0].find(f=>f.id===id).combatId,m.id);const table=JSON.stringify(c.league);G.settle(c,people);assert.equal(JSON.stringify(c.league),table);
});
test('formal combat satisfies the match task and permits actual post-match project review',()=>{
 const {c,people}=boot();G.start(c,people);finish(c,people);assert.ok(Tasks.metrics(c)[23].ready);
 const t=c.project.tasks[0];t.status='待验收';t.contributed=t.effort;t.qualityTotal=t.effort*85;c.ap=6;Project.review(c,people,t.id);
 assert.ok(Object.keys(c.taskProgress.facts.postMatchReviews).length>0);assert.ok(Tasks.meeting(c,'team'));
});
test('all 30 league rounds complete using the same combat rules and archive one season',()=>{
 const {c,people}=boot();for(let i=0;i<30;i++){toMatchday(c);G.start(c,people,{league:true});finish(c,people);}
 assert.equal(c.league.currentRound,30);assert.equal(c.league.status,'finished');assert.equal(c.league.history.length,1);assert.equal(c.league.rounds.flat().filter(f=>f.status==='played').length,240);
 assert.ok(Object.values(c.league.table).every(row=>row.played===30));assert.throws(()=>G.start(c,people,{league:true}),/赛季/);
});
test('every skill archetype finishes 1v1, 2v2 and 3v3 within the declared bound',()=>{
 for(const p of Object.values(Catalog.profiles).filter(p=>p.type==='archetype'))for(const n of [1,2,3]){
  const m=E.create(Array.from({length:n},(_,i)=>fighter('a'+i,p.initial)),Array.from({length:n},(_,i)=>fighter('e'+i,p.initial)));let actions=0;
  while(m.phase==='live'&&actions++<181){const x=E.choose(m);E.act(m,x.id,x.target);}assert.equal(m.phase,'done',p.id);assert.ok(m.round<=31);assert.ok(actions<=180);
 }
});
