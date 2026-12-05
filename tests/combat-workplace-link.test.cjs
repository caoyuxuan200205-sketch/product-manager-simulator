const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
const Pool=require('../dist/internPool.js');
global.Prestige=require('../dist/prestige.js');
for(const f of ['project','mindset','spine','calendar','orgchart','league','tasks','office-social','product-revenue','equipment-catalog','equipment-system','benefit-feedback'])require('../dist/'+f+'.js');
global.Career=require('../dist/career.js');
for(const f of ['combat-catalog','combat-health','combat-mana','combat-schools'])require('../dist/'+f+'.js');
const E=require('../dist/combat-engine.js'),G=require('../dist/career-combat.js'),M=global.LeagueMatchday,Eq=global.EquipmentSystem,Cat=global.EquipmentCatalog;

function boot(){
 const people=Pool.buildTalentPool(),c=Career.init(people);
 global.state={career:c,page:'combat'};global.people=people;
 c.taskProgress.unlocks.hackathon=true;c.cash=100000;
 for(const p of people.slice(0,2)){p.state='已入职';p.offer={salary:220};Mindset.onJoin(c,p);}
 Project.ensure(c,people);G.ensure(c);M.ensure(c);Eq.ensure(c);
 return {c,people};
}

function give(c,id,count=1){
 const s=Eq.ensure(c),d=Cat.get(id);
 if(d.kind==='equipment'){
  const e={uid:s.nextInstanceId++,definitionId:id,level:0,imprintId:null,imprintFocus:null,ownerRef:null};
  s.equipmentInstances.push(e);return e;
 }
 s.itemStacks[id]=(s.itemStacks[id]||0)+count;
 return s.itemStacks[id];
}

test('captain and interns share equipment inventory and gain combat stats, HP/MP, shield, focus and MP regen',()=>{
 const {c,people}=boot(),intern=people[0],internRef='talent:'+intern.id;
 const baseHp=G.vitality(c,people,'player').maxHp,baseMp=G.mana(c,people,'player').maxMp;
 const baseInternHp=G.vitality(c,people,internRef).maxHp,baseInternMp=G.mana(c,people,internRef).maxMp;

 // Give E302 (Tier 3 AI tool) + E306 (Tier 3 accessory) to player, upgrade to +3 and imprint M402
 const e1=give(c,'E302'),e2=give(c,'E306');
 Eq.equip(c,people,'player',e1.uid);
 Eq.equip(c,people,'player',e2.uid);
 for(const m of ['M101','M201','M301','M402']){give(c,m,2);}
 Eq.upgrade(c,people,e1.uid,'M101');Eq.upgrade(c,people,e1.uid,'M201');Eq.upgrade(c,people,e1.uid,'M301');Eq.upgrade(c,people,e1.uid,'M402');
 Eq.upgrade(c,people,e2.uid,'M101');Eq.upgrade(c,people,e2.uid,'M201');Eq.upgrade(c,people,e2.uid,'M301');

 const prof=Eq.combatProfile(c,people,'player');
 assert.equal(prof.tool.level,3);assert.equal(prof.accessory.level,3);
 assert.equal(prof.teamFocus,true);assert.ok(prof.maxHpBonus>0);assert.ok(prof.maxMpBonus>0);assert.equal(prof.startShield,9);
 assert.equal(G.vitality(c,people,'player').maxHp,baseHp+prof.maxHpBonus);
 assert.equal(G.mana(c,people,'player').maxMp,baseMp+prof.maxMpBonus);

 // Give E401 (Tier 4 tool, imprint M404) and E404 (Tier 4 accessory, imprint M403) to intern 0
 const e3=give(c,'E401'),e4=give(c,'E404');
 Eq.equip(c,people,internRef,e3.uid);
 Eq.equip(c,people,internRef,e4.uid);
 give(c,'M404',1);give(c,'M403',1);
 Eq.upgrade(c,people,e3.uid,'M404');
 Eq.upgrade(c,people,e4.uid,'M403');

 const iprof=Eq.combatProfile(c,people,internRef);
 assert.equal(iprof.turnMpBonus,1);assert.equal(iprof.xpMul,1.2);assert.equal(iprof.burnoutMod,-3);
 assert.equal(G.vitality(c,people,internRef).maxHp,baseInternHp+iprof.maxHpBonus);
 assert.equal(G.mana(c,people,internRef).maxMp,baseInternMp+iprof.maxMpBonus);

 // Start 3-person battle so M402 teamFocus triggers
 const m=G.start(c,people,{members:[internRef,'talent:'+people[1].id],opponent:'rd'});
 const pf=m.fighters.find(f=>f.ref==='player'),inf=m.fighters.find(f=>f.ref===internRef);
 assert.ok(pf.shield>=prof.startShield);
 assert.equal(pf.statuses.focus?.value,0.15);
 assert.equal(inf.statuses.focus?.value,0.15);
 assert.ok(inf.turnMpDelta>=1);
});

test('workplace mindset and spine state drive combatForm (peak/normal/fatigued) and pre-match consumables restore form',()=>{
 const {c,people}=boot(),intern=people[0],internRef='talent:'+intern.id;
 // Fatigued state
 c.spine.wellbeing=30;c.spine.pressure=78;
 Object.assign(intern.mindset,{morale:35,burnout:70});
 assert.equal(G.combatForm(c,people,'player').id,'fatigued');
 assert.equal(G.combatForm(c,people,internRef).id,'fatigued');

 // Cure player and intern using consumables
 give(c,'I404',2);give(c,'I102',2);
 Eq.use(c,people,'I404','player');
 Eq.use(c,people,'I102','player');
 c.spine.wellbeing=80;c.spine.pressure=25;
 assert.equal(G.combatForm(c,people,'player').id,'peak');

 Eq.use(c,people,'I404',internRef);
 Eq.use(c,people,'I102',internRef);
 Object.assign(intern.mindset,{morale:82,burnout:20});
 assert.equal(G.combatForm(c,people,internRef).id,'peak');

 const m=G.start(c,people,{members:[internRef],opponent:'rd'});
 const pf=m.fighters.find(f=>f.ref==='player'),inf=m.fighters.find(f=>f.ref===internRef);
 assert.equal(pf.combatForm.id,'peak');
 assert.equal(inf.combatForm.id,'peak');
 assert.ok(pf.shield>=5);
 assert.equal(inf.statuses.focus?.value,0.15);
});

test('league schedule runs every 3 workdays and post-match settlement grants prestige, scaled cash, M404 XP, burnout and workplace buffs',()=>{
 const {c,people}=boot(),intern=people[0],internRef='talent:'+intern.id;
 assert.equal(M.INTERVAL,3);
 assert.deepEqual(c.league.matchdays.days.slice(0,4),[2,5,8,11]);

 // Equip M404 tool on intern
 const e=give(c,'E401');Eq.equip(c,people,internRef,e.uid);
 give(c,'M404',1);Eq.upgrade(c,people,e.uid,'M404');

 // Setup active project task and launched product to verify workplace synergy buffs
 const task=c.project.tasks[0];task.status='进行中';task.progress=0;task.effort=50;
 c.project.latestLaunch={version:'MVP',day:1};
 ProductRevenue.release(c,c.project);

 // Play round 1 league match and win
 const p=M.peek(c);c.day=p.day;Career.clock(c).minute=M.KICKOFF;
 Object.assign(intern.mindset,{morale:60,loyalty:50,burnout:10});
 const beforePrestige=c.prestige?.score||0;
 const m=G.start(c,people,{league:true,members:[internRef]});
 m.phase='done';m.result='win';
 const receipt=G.settle(c,people);

 assert.ok(receipt.cash>=400,'league win cash includes tier and flawless bonus');
 assert.ok(receipt.prestige>=5,'league win grants prestige');
 assert.equal(c.prestige.score,beforePrestige+receipt.prestige);
 const internRow=receipt.rows.find(r=>r.ref===internRef);
 assert.equal(internRow.gearXpBonus,2,'M404 grants +20% XP bonus on 10 XP');
 assert.ok(internRow.burnoutDelta>=2,'intern gains post-match burnout');
 assert.ok(intern.mindset.burnout>10);
 assert.equal(intern.mindset.morale,66,'league win boosts participating intern morale by +6');
 assert.equal(task.progress,10,'league win advances active project task by +10');
 assert.ok(c.project.workplaceEffects?.some(ef=>ef.source==='league'),'league win attaches conversion buff to launched product');
 assert.ok(receipt.workplaceBuffs.length>=3);
});

test('department practice first win grants prestige, boosts OfficeSocial relation and accelerates pending collaboration',()=>{
 const {c,people}=boot();
 c.office??={};c.office.social??={relationships:{}};
 c.office.social.relationships['npc:rd']={affection:20,trust:45,lastGreetingDay:null,completedDays:{},history:[]};
 const task=c.project.tasks[0];
 task.collaboration={rd:{dept:'rd',status:'协调中',readyDay:c.day+3}};
 const beforePrestige=c.prestige?.score||0;

 const m=G.start(c,people,{opponent:'rd'});
 m.phase='done';m.result='win';
 const receipt=G.settle(c,people);

 assert.equal(receipt.prestige,3);
 assert.equal(c.prestige.score,beforePrestige+3);
 assert.equal(c.office.social.relationships['npc:rd'].affection,23);
 assert.equal(c.office.social.relationships['npc:rd'].trust,48);
 assert.equal(task.collaboration.rd.readyDay,c.day+2);

 // Second win against same department on next day does not grant duplicate first-win prestige
 c.day+=1;
 const m2=G.start(c,people,{opponent:'rd'});
 m2.phase='done';m2.result='win';
 const receipt2=G.settle(c,people);
 assert.equal(receipt2.prestige,0);
});
