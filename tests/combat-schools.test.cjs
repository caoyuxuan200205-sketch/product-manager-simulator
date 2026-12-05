const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
const Pool=require('../dist/internPool.js');global.Prestige=require('../dist/prestige.js');
for(const name of ['project','mindset','spine','calendar','orgchart','league','tasks'])require('../dist/'+name+'.js');
global.Career=require('../dist/career.js');
const C=require('../dist/combat-catalog.js'),legacySkills=JSON.stringify(C.skills),legacyProfiles=JSON.stringify(C.profiles);
const S=require('../dist/combat-schools.js'),E=require('../dist/combat-engine.js'),G=require('../dist/career-combat.js');
const clone=x=>JSON.parse(JSON.stringify(x));
function boot(){const people=Pool.buildTalentPool(),c=Career.init(people);c.taskProgress.unlocks.hackathon=true;people.slice(0,2).forEach(p=>{p.state='已入职';p.offer={salary:150};});G.ensure(c);return {c,people};}
const fighter=(ref,skills)=>({ref,name:ref,skills,profile:'player',abilities:{product:75,ai:75,data:75,execution:75},level:1,maxHp:120,maxMp:120});
function finish(m){let n=0;while(m.phase==='live'&&n++<300){const x=E.choose(m);E.act(m,x.id,x.target);}assert.equal(m.phase,'done');}
test('five shared schools expose 33 distinct themed moves without rewriting legacy skill definitions',()=>{
 assert.deepEqual(S.ids.map(id=>S.schools[id].skills.length),[7,5,4,7,10]);const ids=S.ids.flatMap(id=>S.schools[id].skills);assert.equal(new Set(ids).size,33);
 for(const [id,s] of Object.entries(JSON.parse(legacySkills)))assert.deepEqual(C.skills[id],s);
 assert.equal(JSON.stringify(C.profiles),legacyProfiles);
 for(const id of ids){const s=C.skills[id];assert.ok(s&&s.manaCost>0&&s.manaCost<=34,id);assert.ok(s.effects.every(e=>!['stun','silence','confuse'].includes(e.type)));}
});
test('new careers progress from four to exactly eight learned moves and keep four legal slots across reload',()=>{
 for(const id of S.ids){const {c,people}=boot();G.chooseSchool(c,people,'player',id);const l=G.learn(c,people,'player');assert.equal(l.learned.length,4);
  for(const [matches,total] of [[3,5],[6,6],[10,7],[15,8]]){l.matches=matches;G.learn(c,people,'player');assert.equal(l.learned.length,total);assert.equal(new Set(l.learned).size,total);assert.equal(l.equipped.length,4);}
  assert.deepEqual(l.learned.filter(x=>S.common.includes(x)).sort(),[...S.common].sort());assert.equal(l.schoolChoices.length,4);
  assert.deepEqual(G.learn(clone(c),clone(people),'player'),l);l.matches=0;assert.equal(G.learn(c,people,'player').learned.length,8);
 }
 const {c,people}=boot(),l=G.learn(c,people,'player');c.player.development.level=l.levelCap;G.learn(c,people,'player');assert.equal(l.learned.length,8);
});
test('reselection is validated atomically, repairs equipped slots and persists stable intern schools',()=>{
 const {c,people}=boot(),l=G.learn(c,people,'player');l.matches=15;G.learn(c,people,'player');
 const choice=S.schools.nayina.skills.slice(-4);G.chooseSchoolSkills(c,people,'player',choice);assert.deepEqual(l.schoolChoices,choice);assert.equal(l.learned.length,8);assert.ok(l.equipped.every(id=>l.learned.includes(id)));
 const before=JSON.stringify(c);for(const ids of [choice.slice(1),[...choice.slice(0,3),'player_copy'],Array(4).fill(choice[0])])assert.throws(()=>G.chooseSchoolSkills(c,people,'player',ids));assert.equal(JSON.stringify(c),before);
 const ref='talent:'+people[0].id,pool=G.profile(ref,people[0],c),saved=clone(c);assert.equal(G.profile(ref,people[0],saved).school,pool.school);
 assert.deepEqual(G.profile(ref,people[0],c).skills,G.profile('player',c.player,{combat:{schools:{player:pool.school}}}).skills);
 assert.throws(()=>G.chooseSchool(c,people,ref,S.ids.find(id=>id!==pool.school)),/系别已确定/);
 const vitality=G.vitality(c,people,'player'),mana=G.mana(c,people,'player');G.chooseSchool(c,people,'player','zhenhuan');assert.deepEqual(G.vitality(c,people,'player'),vitality);assert.deepEqual(G.mana(c,people,'player'),mana);
});
test('legacy saves preserve eight skills until explicit conversion, retain backups and freeze live matches',()=>{
 const {c,people}=boot();delete c.combat.schoolVersion;delete c.combat.schools;const l=G.learn(c,people,'player');l.matches=15;G.learn(c,people,'player');assert.ok(l.learned.includes('player_align'));assert.equal(G.profile('player',c.player,c).school,undefined);
 const old=clone(l),m=G.start(c,people,{opponent:'rd'}),snapshot=JSON.stringify(m);assert.throws(()=>G.chooseSchool(c,people,'player','nayina'),/比赛进行中/);assert.throws(()=>G.chooseSchoolSkills(c,people,'player',[]),/比赛进行中/);assert.equal(JSON.stringify(m),snapshot);
 G.abandon(c);G.chooseSchool(c,people,'player','sanmeng');assert.deepEqual(c.combat.schoolBackups.player.learning,old);assert.equal(G.learn(c,people,'player').learned.length,8);assert.ok(m.skillBook.player_align);assert.equal(m.skillBook.school_face,undefined);
 assert.equal(G.profile('talent:'+people[0].id,people[0],c).school,undefined);
 const storage={v:{},setItem(k,v){this.v[k]=v;},getItem(k){return this.v[k]||null;}};Career.save(storage,1,{career:c,page:'combat'},people);const loaded=Career.load(storage,1);assert.deepEqual(loaded.state.career.combat.schoolBackups,c.combat.schoolBackups);assert.deepEqual(G.learn(loaded.state.career,loaded.people,'player'),G.learn(c,people,'player'));
});
test('all themed moves resolve, and three-hit and exposed bonus effects match previews',()=>{
 for(const id of S.ids.flatMap(id=>S.schools[id].skills)){
  const m=E.create([fighter('a',['strike',id,'guard','heal'])],[fighter('b',['strike','burst','guard','heal'])]);m.fighters[0].hp=60;m.fighters[0].statuses.burn={value:4,ticks:2};m.fighters[1].shield=20;m.fighters[1].statuses.focus={value:.2,expires:4};
  const t=E.targets(m,E.actor(m),id)[0];assert.ok(t,id);const preview=E.preview(m,id,t.ref),copy=clone(m),log=E.act(copy,id,t.ref);assert.deepEqual(log.events.filter(e=>e.cause!=='turn-start'),preview.events,id);assert.ok(copy.fighters.every(f=>Number.isFinite(f.hp)&&f.hp>=0&&f.hp<=f.maxHp&&f.shield>=0),id);
 }
 const m=E.create([fighter('a',['strike','school_bang','guard','heal'])],[fighter('b',['strike','burst','guard','heal'])]);assert.equal(E.act(m,'school_bang','b').events.filter(e=>e.type==='damage').length,3);
 const damage=exposed=>{const n=E.create([fighter('a',['strike','school_blood','guard','heal'])],[fighter('b',['strike','burst','guard','heal'])]);if(exposed)n.fighters[1].statuses.exposed={value:.25,expires:4};return E.act(n,'school_blood','b').events.find(e=>e.type==='damage').value;};assert.ok(damage(true)>damage(false)*1.6);
});
test('shared school AI finishes 1v1 through 3v3 and league progression learns at most eight skills',()=>{
 for(let i=0;i<S.ids.length;i++)for(const size of [1,2,3]){const p=S.profile(C.profiles.player,S.schools[S.ids[i]]),q=S.profile(C.profiles.player,S.schools[S.ids[(i+1)%5]]);finish(E.create(Array.from({length:size},(_,j)=>fighter('a'+j,p.initial)),Array.from({length:size},(_,j)=>fighter('b'+j,q.initial))));}
 const {c,people}=boot();for(const club of League.CLUBS)for(const round of [1,7,13,19,25,30])for(const f of G.leagueLineup(c,club.id,round)){assert.equal(f.skills.length,4);assert.ok(f.skills.every(id=>f.leagueTraining.learned.includes(id)));assert.equal(f.leagueTraining.learned.length,4+Math.floor((round-1)/6));assert.equal(new Set(f.leagueTraining.learned).size,f.leagueTraining.learned.length);}
 LeagueMatchday.ensure(c);c.day=LeagueMatchday.peek(c).day;Career.clock(c).minute=LeagueMatchday.KICKOFF;const m=G.start(c,people,{league:true,members:people.slice(0,2).map(p=>'talent:'+p.id)});finish(m);G.settle(c,people);assert.equal(c.league.currentRound,1);assert.equal(G.learn(c,people,'player').matches,1);
 const cash=c.cash;G.settle(c,people);assert.equal(c.cash,cash);
});
