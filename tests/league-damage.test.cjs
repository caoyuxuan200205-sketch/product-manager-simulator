const test=require('node:test'),assert=require('node:assert/strict');global.window=global;
const Pool=require('../dist/internPool.js');global.Prestige=require('../dist/prestige.js');for(const f of ['project','mindset','spine','calendar','orgchart','league','tasks'])require('../dist/'+f+'.js');global.Career=require('../dist/career.js');for(const f of ['combat-catalog','combat-health','combat-mana'])require('../dist/'+f+'.js');const E=require('../dist/combat-engine.js'),G=require('../dist/career-combat.js'),M=global.LeagueMatchday,clone=x=>JSON.parse(JSON.stringify(x)),q=x=>Math.round(x*10)/10||0;
const fighter=(ref,skills=['strike','burst','guard','heal'])=>({ref,name:ref,skills,maxHp:100,abilities:{product:70,ai:70,data:70,execution:70}});
const match=(skills=['strike','burst','guard','heal'],n=1)=>E.create(Array.from({length:n},(_,i)=>fighter('a'+i,i?undefined:skills)),Array.from({length:n},(_,i)=>fighter('b'+i)),{kind:'league',decisiveVersion:1,damageVersion:1,fixtureId:'damage-test'});
function equalSides(m){assert.equal(m.damageStats.ally.dealt,m.damageStats.enemy.taken);assert.equal(m.damageStats.enemy.dealt,m.damageStats.ally.taken);for(const side of ['ally','enemy']){const people=m.fighters.filter(f=>f.side===side);for(const stat of ['dealt','taken'])assert.equal(q(people.reduce((n,f)=>n+m.damageStats.fighters[f.ref][stat],0)),m.damageStats[side][stat]);}}
function boot(){const people=Pool.buildTalentPool(),c=Career.init(people);global.state={career:c,page:'combat'};global.people=people;c.taskProgress.unlocks.hackathon=true;G.ensure(c);M.ensure(c);return {c,people};}
function start(c,people){const p=M.peek(c);c.day=p.day;Career.clock(c).minute=900;return G.start(c,people,{league:true});}
function finish(c,people){let i=0;while(G.active(c).phase==='live'&&i++<300){const a=E.choose(G.active(c));G.act(c,people,a.id,a.target);}assert.equal(G.active(c).phase,'done');return G.active(c);}

test('damage is actual lost HP: shield absorption and overkill never inflate it',()=>{
 const m=match();m.fighters[1].hp=10;m.fighters[1].shield=7;const log=E.act(m,'strike','b0');assert.equal(log.events.find(e=>e.type==='damage').value,10);assert.equal(m.damageStats.ally.dealt,10);equalSides(m);
 const n=match();n.fighters[1].shield=40;E.act(n,'strike','b0');assert.equal(n.damageStats.ally.dealt,0);assert.equal(n.damageStats.enemy.taken,0);equalSides(n);
});
test('counter credits the defender and clamps damage to actual HP lost',()=>{
 const m=match();m.fighters[0].hp=3;m.fighters[1].statuses.counter={value:.35,cap:10,expires:3};const log=E.act(m,'strike','b0'),damage=log.events.find(e=>e.type==='damage').value;assert.equal(m.damageStats.ally.dealt,damage);assert.equal(m.damageStats.enemy.dealt,3);assert.equal(m.damageStats.ally.taken,3);equalSides(m);
});
test('lifesteal, healing, self recoil and shield breaking do not count as incoming enemy damage',()=>{
 const m=match(['strike','v_blessing','guard','heal']);m.fighters[0].hp=50;const log=E.act(m,'v_blessing','b0'),damage=log.events.filter(e=>e.type==='damage').reduce((n,e)=>n+e.value,0);assert.ok(log.events.some(e=>e.type==='lifesteal'&&e.value>0));assert.ok(log.events.some(e=>e.type==='recoil'&&e.value>0));assert.equal(m.damageStats.ally.dealt,q(damage));assert.equal(m.damageStats.ally.taken,0);equalSides(m);
 const n=match();n.fighters[0].hp=40;E.act(n,'heal','a0');assert.deepEqual(n.damageStats.ally,{dealt:0,taken:0});equalSides(n);
 const b=match(['strike','npc_rd_b','guard','heal']);b.fighters[1].shield=20;const broken=E.act(b,'npc_rd_b','b0');assert.ok(broken.events.some(e=>e.type==='break-shield'&&e.value>0));assert.equal(b.damageStats.ally.dealt,q(broken.events.filter(e=>e.ref==='b0'&&['damage','poison'].includes(e.type)).reduce((n,e)=>n+e.value,0)));equalSides(b);
});
test('poison and burn count real ticks and attribute their source through JSON saves',()=>{
 for(const id of ['p_jargon','npc_rd_a']){const m=match(['strike',id,'guard','heal']);const log=E.act(m,id,'b0'),enemyEvents=log.events.filter(e=>e.ref==='b0'&&['damage','poison','burn'].includes(e.type));assert.equal(m.damageStats.ally.dealt,q(enemyEvents.reduce((n,e)=>n+e.value,0)));const key=id==='p_jargon'?'poison':'burn';assert.equal(m.fighters[1].statuses[key].source,'a0');const restored=clone(m);E.act(m,'guard','b0');E.act(restored,'guard','b0');E.act(m,'guard','a0');E.act(restored,'guard','a0');assert.deepEqual(restored,m);equalSides(m);}
});
test('damage-over-time still credits a defeated caster, and transfer credits its new caster',()=>{
 const m=match(['strike','p_jargon','guard','heal'],2);m.fighters[0].hp=1;E.act(m,'p_jargon','b0');const before=m.damageStats.fighters.a0.dealt;E.act(m,'strike','a0');assert.equal(m.fighters[0].hp,0);E.act(m,'guard','a1');E.act(m,'guard','b1');assert.equal(m.damageStats.fighters.a0.dealt,q(before+3));equalSides(m);
 const n=match(['strike','npc_boss_b','guard','heal']);n.fighters[0].statuses.poison={value:.03,cap:8,ticks:3,source:'b0'};E.act(n,'npc_boss_b','b0');assert.equal(n.fighters[1].statuses.poison.source,'a0');assert.ok(n.damageStats.ally.dealt>=3);assert.equal(n.damageStats.enemy.dealt,0);equalSides(n);
});
test('preview and AI evaluation do not mutate totals, and log pruning cannot erase damage',()=>{
 const m=match(),before=JSON.stringify(m);E.preview(m,'strike','b0');E.choose(m);assert.equal(JSON.stringify(m),before);E.act(m,'strike','b0');const total=m.damageStats.ally.dealt;m.log=[];E.act(m,'strike','a0');const restored=clone(m);E.act(m,'strike','b0');E.act(restored,'strike','b0');assert.deepEqual(restored,m);assert.ok(m.damageStats.ally.dealt>total);equalSides(m);
});
test('all eight fixtures settle measured damage, net damage is zero-sum and awards never repeat',()=>{
 const {c,people}=boot();start(c,people);const m=finish(c,people),fixture=c.league.rounds[0].find(f=>f.combatId===m.id),r=c.league.table.player;equalSides(m);assert.equal(m.damageVersion,1);assert.equal(fixture.scoringVersion,3);assert.equal(fixture.homeScore,fixture.homeDamage);assert.equal(fixture.awayScore,fixture.awayDamage);assert.equal(r.damageDealt,m.damageStats.ally.dealt);assert.equal(r.damageTaken,m.damageStats.ally.taken);assert.equal(r.damageDiff,q(r.damageDealt-r.damageTaken));assert.equal(r.damagePlayed,1);assert.equal(m.receipt.league.after.damageDiff,r.damageDiff);assert.ok(c.league.rounds[0].every(f=>f.scoringVersion===3&&[f.home,f.away].includes(f.winner)));const rows=Object.values(c.league.table);assert.equal(q(rows.reduce((n,r)=>n+r.damageDiff,0)),0);assert.equal(q(rows.reduce((n,r)=>n+r.damageDealt,0)),q(rows.reduce((n,r)=>n+r.damageTaken,0)));assert.ok(rows.every(r=>r.damagePlayed===1&&r.drawn===0));const snapshot=JSON.stringify(c);G.settle(c,people);assert.equal(JSON.stringify(c),snapshot);
});
test('old score and knockout-only records cannot be guessed into damage, points and cash stay intact',()=>{
 const {c}=boot(),l=c.league,f=l.rounds[0][0];Object.assign(f,{status:'played',scoringVersion:2,winner:f.home,homeScore:3,awayScore:1});for(const id of [f.home,f.away]){const r=l.table[id];Object.assign(r,{played:1,points:id===f.home?3:0,knockoutPlayed:1,knockouts:id===f.home?3:1,knockedOut:id===f.home?1:3});for(const key of ['damageDealt','damageTaken','damageDiff','damagePlayed'])delete r[key];}const cash=c.cash,old=JSON.stringify(f);League.ensure(c);assert.equal(l.table[f.home].damagePlayed,0);assert.equal(l.table[f.home].damageDiff,0);assert.equal(l.table[f.home].points,3);assert.equal(c.cash,cash);assert.equal(JSON.stringify(f),old);
});
test('missing or inconsistent damage counters abort settlement without awarding anything',()=>{
 const {c,people}=boot(),m=start(c,people);m.phase='done';m.result='win';m.damageStats.ally.dealt=10;const before=JSON.stringify(c);assert.throws(()=>G.settle(c,people),/伤害统计无效/);assert.equal(JSON.stringify(c),before);
});
