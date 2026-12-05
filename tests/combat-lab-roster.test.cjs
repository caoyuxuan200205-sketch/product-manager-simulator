const test=require('node:test'),assert=require('node:assert/strict');global.window=global;
const Pool=require('../dist/internPool.js');global.Prestige=require('../dist/prestige.js');
for(const n of ['project','mindset','spine','calendar','orgchart','league','tasks'])require('../dist/'+n+'.js');global.Career=require('../dist/career.js');
for(const n of ['combat-catalog','combat-schools','combat-engine','career-combat'])require('../dist/'+n+'.js');
const G=CareerCombat,R=require('../dist/combat-lab-roster.js'),clone=x=>JSON.parse(JSON.stringify(x));R.install();
function boot(){const people=Pool.buildTalentPool(),c=Career.init(people);c.taskProgress.unlocks.hackathon=true;G.ensure(c);R.draft(c,people);return {c,people};}
const progress=(c,people)=>JSON.stringify({cash:c.cash,player:c.player,people,learning:c.combat.learning,history:c.combat.history,receipts:c.combat.receipts,league:c.league});
test('all 301 identities are available on either side without recruiting or changing their abilities',()=>{
 const {c,people}=boot(),rows=R.catalog(c,people);assert.equal(rows.length,301);assert.equal(new Set(rows.map(r=>r.ref)).size,301);assert.deepEqual(rows.reduce((a,r)=>(a[r.group]=(a[r.group]||0)+1,a),{}),{玩家:1,实习生:152,固定同事:28,联赛成员:120});
 const before=progress(c,people);for(const row of rows){c.labRoster.ally=[{ref:row.ref},null,null];c.labRoster.enemy=[{ref:row.ref},null,null];const m=R.start(c,people);assert.equal(m.fighters.length,2);assert.equal(m.fighters[0].name,row.name);assert.deepEqual(m.fighters[0].abilities,row.abilities);assert.notEqual(m.fighters[0].ref,m.fighters[1].ref);assert.equal(m.fighters[0].sourceRef,m.fighters[1].sourceRef);assert.equal(m.fighters[0].maxHp,m.fighters[1].maxHp);assert.ok(G.member(c,people,m.fighters[0].ref));}
 assert.equal(progress(c,people),before);assert.ok(people.every(p=>p.state!=='已入职'));
});
test('custom level, school and all-school loadouts snapshot and resume independent of the editor',()=>{
 const {c,people}=boot();c.labRoster.level=20;c.labRoster.ally=[{ref:'npc:hr',school:'zhenhuan',skills:['strike','school_chorus','school_blood','school_cannot']}];c.labRoster.enemy=[{ref:'talent:151'},{ref:'league:'+c.league.players[0].id}];
 const m=R.start(c,people);assert.equal(m.fighters.length,3);assert.equal(m.fighters[0].level,20);assert.equal(m.fighters[0].school,'zhenhuan');assert.equal(m.skillBook.school_chorus.name,'和爸爸妈妈一起大合唱');assert.ok(m.fighters[0].maxHp>200);const saved=clone(m);c.labRoster.ally[0].school='huyilian';assert.equal(m.fighters[0].school,'zhenhuan');
 let n=0;while(m.phase==='live'&&n++<300){const choice=CombatEngine.choose(m);G.act(c,people,choice.id,choice.target);}n=0;while(saved.phase==='live'&&n++<300){const choice=CombatEngine.choose(saved);CombatEngine.act(saved,choice.id,choice.target);}assert.equal(m.phase,'done');assert.equal(saved.result,m.result);assert.deepEqual(saved.fighters,m.fighters);assert.equal(m.receipt.cash,0);assert.equal(m.receipt.xp,0);assert.equal(c.league.currentRound,0);
});
test('invalid rosters are atomic and a running scheduled battle cannot be overwritten',()=>{
 const {c,people}=boot(),m=R.start(c,people);for(const patch of [{ally:[]},{level:0},{level:1.2},{level:51},{ally:[{ref:'missing'}]},{ally:[{ref:'player',school:'missing'}]},{ally:[{ref:'player',skills:['strike','guard','guard','heal']}]},{ally:Array(4).fill({ref:'player'})}]){c.labRoster={version:1,level:1,ally:[{ref:'player'}],enemy:[{ref:'npc:rd'}],...patch};assert.throws(()=>R.start(c,people));assert.equal(G.active(c),m);}
 m.kind='league';c.labRoster={version:1,level:1,ally:[{ref:'player'}],enemy:[{ref:'npc:rd'}]};assert.throws(()=>R.start(c,people),/先结束/);assert.equal(G.active(c),m);
});
test('sandbox rewards and progression stay unchanged, and production recruitment checks remain enforced',()=>{
 const {c,people}=boot();assert.throws(()=>G.start(c,people,{members:['talent:0']}),/已入职/);const before=progress(c,people),m=R.start(c,people);let n=0;while(m.phase==='live'&&n++<300){const choice=CombatEngine.choose(m);G.act(c,people,choice.id,choice.target);}assert.equal(m.phase,'done');G.settle(c,people);G.settle(c,people);assert.equal(progress(c,people),before);assert.throws(()=>G.start(c,people,{members:['talent:0']}),/已入职/);
});
