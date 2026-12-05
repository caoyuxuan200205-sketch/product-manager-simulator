const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function boot(){
 const ctx={console,Math:Object.assign(Object.create(Math),{random:()=>0.5})};ctx.window=ctx;vm.createContext(ctx);
 for(const f of ['internPool.js','tasks.js','equipment-catalog.js','equipment-system.js','battle.js','project.js','mindset.js','member-welcome.js','spine.js','analytics.js','hackathon.js','career.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',f),'utf8'),ctx);
 const people=ctx.InternPool.buildTalentPool(),c=ctx.Career.init(people);c.cash=1000000;
 const state={career:c,finished:{},ratings:{},chats:{}};ctx.state=state;ctx.people=people;
 return {ctx,people,c,state,T:ctx.Tasks,P:ctx.Project,C:ctx.Career,S:ctx.Spine};
}
function interview(x,p){x.state.finished[p.id]=true;x.state.ratings[p.id]={0:4,1:4,2:4,3:4};x.state.chats[p.id]=['项目经历','实习时间','研发冲突'].map(text=>({mine:true,text}));x.T.sync(x.c,x.people,x.state);}
function join(x,p){p.revealed=true;p.state='已面试';p.offerRoll=0;interview(x,p);x.c.ap=6;x.C.send(x.c,x.people,p,600);x.C.next(x.c,x.people);x.C.next(x.c,x.people);assert.equal(p.state,'已入职');}
function deliver(x,pr){x.c.project=pr;for(const task of pr.tasks){
 if(pr.kind==='main'&&task.id==='prototype'&&!x.ctx.Battle.resolved(x.c,pr)){x.c.ap=6;x.ctx.Battle.resolve(x.c,x.people,'scope','');x.ctx.Battle.resolve(x.c,x.people,'milestone','');}
 task.progress=task.effort;task.contributed=task.effort;task.qualityTotal=90*task.effort;task.status='待验收';x.c.ap=6;x.P.review(x.c,x.people,task.id);
}x.P.finish(x.c,x.people);}
function settle(x){const r=x.c.spine.stage.review;if(x.c.spine.stage.index===1)x.P.chooseIteration(x.c,'retention');while(r.pending){const id=r.rewardSlots>r.chosen.length?['budget','energy','delivery'].find(id=>!r.chosen.includes(id)):'continue';x.S.chooseStageReward(x.c,x.people,id);}x.T.sync(x.c,x.people,x.state);}
test('新生涯锁定渠道与玩法，非法招募不消耗精力、不使当前候选人离场',()=>{
 const x=boot();assert.equal(x.T.can(x.c,'hr'),true);assert.equal(x.T.can(x.c,'peer'),false);assert.equal(x.T.can(x.c,'social'),false);assert.equal(x.T.can(x.c,'hackathon'),false);
 x.C.recruit(x.c,x.people,'hr');const ids=JSON.stringify(x.c.activeRecruitIds),ap=x.c.ap;
 assert.throws(()=>x.C.recruit(x.c,x.people,'peer'),/尚未解锁/);assert.equal(x.c.ap,ap);assert.equal(JSON.stringify(x.c.activeRecruitIds),ids);
 assert.throws(()=>x.ctx.Hackathon.start(x.c,x.people),/尚未解锁/);assert.equal(x.c.ap,ap);
});
test('有效面试按不同人选累计，重复问题、未结束与缺评价都不能解锁',()=>{
 const x=boot(),p=x.people[0];x.state.chats[p.id]=Array(3).fill({mine:true,text:'同一问题'});x.state.finished[p.id]=true;x.state.ratings[p.id]={0:4,1:4,2:4,3:4};x.T.sync(x.c,x.people,x.state);assert.equal(Object.keys(x.c.taskProgress.facts.interviews||{}).length,0);
 interview(x,p);interview(x,p);assert.equal(Object.keys(x.c.taskProgress.facts.interviews).length,1);interview(x,x.people[1]);
 x.c.projects[0].tasks.slice(0,3).forEach(t=>t.status='已验收');x.T.sync(x.c,x.people,x.state);assert.equal(x.T.can(x.c,'social'),true);assert.equal(x.T.can(x.c,'peer'),false);
 x.c.memberMeetings={0:{status:'completed',joinedDay:1}};x.T.sync(x.c,x.people,x.state);assert.equal(x.T.can(x.c,'peer'),true);
});
test('奖励只发一次，领取全部原子校验，序列化恢复不再次发放',()=>{
 const x=boot();x.c.office={assignments:{'3:C01':'player'}};x.T.sync(x.c,x.people,x.state);const before=x.c.cash;
 assert.equal(x.T.claim(x.c,'M01'),60);assert.equal(x.c.cash,before+60);assert.throws(()=>x.T.claim(x.c,'M01'),/已经领取/);
 const saved=JSON.parse(JSON.stringify(x.c));x.T.sync(saved,x.people,x.state);assert.throws(()=>x.T.claim(saved,'M01'));assert.equal(saved.cash,x.c.cash);
 assert.throws(()=>x.T.claim(x.c,'M30'),/尚未完成/);assert.equal(x.c.cash,before+60);
});
test('任务物品完成时锁定段位，领取全部同步入库且不改变商城库存',()=>{
 const x=boot(),t=x.T.ensure(x.c),shop=x.ctx.EquipmentSystem.ensure(x.c).shop;
 t.completed.M05={day:x.c.day,lootId:x.T.loot(x.c,'M05')};
 t.completed.M06={day:x.c.day,lootId:x.T.loot(x.c,'M06')};
 t.completed.M22={day:x.c.day,lootId:x.T.loot(x.c,'M22')};
 assert.equal(t.completed.M22.lootId,'I104');
 x.c.product={latestLaunch:{version:'MVP'}};
 assert.equal(x.T.loot(x.c,'M22'),'I104');
 const before=x.c.cash,amount=x.T.claim(x.c,'all'),inv=x.ctx.EquipmentSystem.ensure(x.c);
 assert.equal(x.c.cash,before+amount);
 assert.equal(inv.itemStacks.I102,1);assert.equal(inv.itemStacks.I104,1);
 assert.equal(inv.equipmentInstances.filter(e=>e.definitionId==='E101').length,1);
 assert.equal(inv.equipmentInstances.find(e=>e.definitionId==='E101').ownerRef,null);
 assert.equal(inv.shop,shop);
 const saved=JSON.parse(JSON.stringify(x.c));x.T.ensure(saved);
 assert.equal(x.T.backfill(saved).length,0);assert.throws(()=>x.T.claim(saved,'M06'),/已经领取/);
});
test('旧档已领任务只补物品，重复补领与刷新不发现金',()=>{
 const x=boot(),t=x.T.ensure(x.c),before=x.c.cash;
 t.completed.M06={day:3};t.claimed.M06=true;delete t.lootVersion;
 assert.deepEqual(Array.from(x.T.backfill(x.c)),['M06']);
 assert.equal(x.T.loot(x.c,'M06'),'E101');
 assert.deepEqual(Array.from(x.T.claimBackfill(x.c)),['M06']);
 assert.equal(x.c.cash,before);assert.equal(x.ctx.EquipmentSystem.ensure(x.c).equipmentInstances.length,1);
 assert.equal(x.T.backfill(x.c).length,0);assert.throws(()=>x.T.claimBackfill(x.c),/没有待补发/);
 const saved=JSON.parse(JSON.stringify(x.c));assert.equal(x.T.backfill(saved).length,0);
 assert.equal(saved.equipmentSystem.equipmentInstances.length,1);
});
test('改进会议拒绝已验收目标，刷新工作列表，全部完成后归档并允许新项目继续',()=>{
 const x=boot();x.c.product={id:'feedback-product',name:'反馈产品',status:'已正式上线',voices:[{text:'需要更清楚的使用指引'}]};
 x.c.products=[x.c.product];x.c.projects=[{id:'work',name:'改进项目',tasks:[{id:'a',name:'用户研究',status:'进行中'},{id:'b',name:'需求设计',status:'进行中'}]}];
 const msg=x.T.meeting(x.c,'improvement'),trust=x.c.spine.boss.trust;x.c.projects[0].tasks[0].status='已验收';
 assert.throws(()=>x.S.resolveDecision(x.c,msg.id,0),/已经完成/);assert.equal(msg.resolved,null);assert.equal(x.c.spine.boss.trust,trust);assert.equal(x.c.taskProgress.improvement,undefined);
 assert.equal(msg.options.length,1);assert.equal(msg.options[0].target.taskId,'b');
 x.c.projects[0].tasks[1].status='已验收';assert.throws(()=>x.T.meeting(x.c,'improvement'),/接取/);assert.equal(msg.kind,'note');assert.equal(x.S.pendingDecisions(x.c).some(m=>m.id===msg.id),false);
 x.c.projects.push({id:'new-work',name:'新项目',tasks:[{id:'c',name:'体验改进',status:'进行中'}]});
 const next=x.T.meeting(x.c,'improvement');assert.notEqual(next.id,msg.id);x.S.resolveDecision(x.c,next.id,0);assert.equal(x.c.taskProgress.improvement.taskId,'c');assert.equal(x.c.taskProgress.completed.M28,undefined);
 x.c.projects[1].tasks[0].status='已验收';x.T.reviewed(x.c,x.people,x.c.projects[1],x.c.projects[1].tasks[0]);assert.ok(x.c.taskProgress.completed.M28);
});
test('旧存档保留权限，日结接着累计，不用公司同事冒充团队与招聘数',()=>{
 const x=boot();delete x.c.taskProgress;x.c.day=37;x.T.sync(x.c,x.people,x.state,false);assert.equal(x.T.can(x.c,'social'),true);assert.equal(x.T.values(x.c).days,36);
 x.T.record(x.c,'days',37);x.c.day=38;x.T.sync(x.c,x.people,x.state,false);assert.equal(x.T.values(x.c).days,37);
 x.T.record(x.c,'days',37);assert.equal(x.T.values(x.c).days,37);assert.equal(x.T.metrics(x.c)[20].ready,false);
 const employee=x.people[0];employee.orgEmployee={title:'研发'};employee.state='已入职';employee.joinedDay=1;employee.offer={salary:200};x.T.sync(x.c,x.people,x.state);assert.equal(x.T.values(x.c).hires,0);
});
test('累计用户不相加每日或不同产品记录，长期档位与历史事实不随离职或项目替换倒退',()=>{
 const x=boot();x.c.products=[{id:'a',dailyStats:[{totalUsers:500},{totalUsers:800}]},{id:'b',dailyStats:[{totalUsers:700}]}];x.T.sync(x.c,x.people,x.state);assert.equal(x.T.values(x.c).users,800);
 x.c.products=[];x.T.sync(x.c,x.people,x.state);assert.equal(x.T.values(x.c).users,800);assert.ok(x.c.taskProgress.completed['S-users-1']);assert.equal(x.c.taskProgress.completed['S-users-2'],undefined);
 x.c.projects=[{id:'a',settled:true,tasks:[]},{id:'b',settled:true,tasks:[]}];x.T.sync(x.c,x.people,x.state);x.c.projects=[{id:'b',settled:true,tasks:[]}];x.T.sync(x.c,x.people,x.state);assert.equal(x.T.values(x.c).projects,2);
});
test('六章30个主线全部可达：真实招聘、指导、两版交付、比赛、专项、多项目与工作复盘',()=>{
 const x=boot();x.c.office={assignments:{'3:C01':'player'}};x.C.recruit(x.c,x.people,'hr');
 const [p,q]=x.C.activeCandidates(x.c,x.people);p.term=q.term='6个月';join(x,p);join(x,q);p.mindset.loyalty=q.mindset.loyalty=100;p.mindset.morale=q.mindset.morale=100;
 x.ctx.MemberWelcome.next(x.c,x.people,p.id);for(let i=0;i<3;i++){x.ctx.MemberWelcome.choose(x.c,x.people,p.id,0);x.ctx.MemberWelcome.next(x.c,x.people,p.id);}
 x.P.createProduct(x.c,x.people,{name:'长期产品',category:'work',topic:'sales_followup',audience:'sales',job:'followup',scope:'focus'});
 const mvp=x.c.project;x.c.ap=6;x.P.assign(x.c,x.people,mvp.tasks[0].id,p.id);x.c.ap=6;x.P.guide(x.c,x.people,p.id);
 x.c.spine.boss.trust=80;for(const row of x.P.collaborationRows(x.c,mvp.tasks[0])){x.c.ap=6;x.P.requestCollaboration(x.c,mvp.tasks[0],row.id);}
 let msg=x.T.meeting(x.c,'sync');x.S.resolveDecision(x.c,msg.id,0);deliver(x,mvp);settle(x);
 x.ctx.Analytics.ensure(x.c);x.T.record(x.c,'analyticsRead',x.c.product.id);
 const formal=x.c.project;deliver(x,formal);settle(x);msg=x.T.meeting(x.c,'comparison');x.S.resolveDecision(x.c,msg.id,0);
 x.c.ap=6;const mentor=x.P.average(p.archetype.realAbilities)>=x.P.average(q.archetype.realAbilities)?p:q,mentee=mentor===p?q:p;x.ctx.Mindset.assignMentor(x.c,x.people,mentee.id,mentor.id);
 // Growth from actual coaching across days, independent of the potential values of random talents.
 p.archetype.realAbilities.data=Math.min(p.archetype.realAbilities.data,p.development.caps.data-25);x.c.taskProgress.baselines[p.id]=Object.values(p.archetype.realAbilities).reduce((s,v)=>s+v,0)/4;
 x.C.next(x.c,x.people);
 const status=x.P.levelStatus(p),coachingDays=Math.ceil(Array.from({length:5},(_,i)=>x.P.levelThreshold(status.level+i)).reduce((n,v)=>n+v,0)/8)+2;
 for(let i=0;i<coachingDays;i++){x.c.ap=6;x.ctx.Mindset.talk(x.c,p);x.ctx.Mindset.talk(x.c,q);x.P.coach(x.c,x.people,p.id,'data');x.C.next(x.c,x.people);if(x.T.metrics(x.c)[22].ready)break;}
 assert.equal(x.T.metrics(x.c)[22].ready,true);
 x.c.ap=6;const H=x.ctx.Hackathon;H.start(x.c,x.people);while(H.active(x.c).phase==='live'){const m=H.active(x.c);if(m.pending)H.decide(x.c,m.pending.options[0].id);else H.step(x.c);}H.pitch(x.c,'honest');for(let i=0;i<4;i++)H.reveal(x.c,x.people);
 const specs=Object.entries(x.P.catalog).filter(([kind,spec])=>!spec.required&&!spec.planned&&!x.P.lockReason(x.c,x.people,kind));assert.ok(specs.length>=2);
 x.P.start(x.c,x.people,specs[0][0]);const a=x.c.project;x.P.start(x.c,x.people,specs[1][0]);const b=x.c.project;
 for(const pr of [a,b]){x.c.project=pr;const task=pr.tasks[0];task.status='待验收';task.contributed=task.effort;task.qualityTotal=90*task.effort;x.c.ap=6;x.P.review(x.c,x.people,task.id);}
 msg=x.T.meeting(x.c,'team');x.S.resolveDecision(x.c,msg.id,0);
 msg=x.T.meeting(x.c,'improvement');x.S.resolveDecision(x.c,msg.id,0);const plan=x.c.taskProgress.improvement,pr=x.c.projects.find(p=>p.id===plan.projectId);deliver(x,pr);
 x.T.sync(x.c,x.people,x.state);msg=x.T.meeting(x.c,'direction');x.S.resolveDecision(x.c,msg.id,1);x.T.sync(x.c,x.people,x.state);
 const missing=x.T.main.filter(m=>!x.c.taskProgress.completed[m.id]).map(m=>m.id);assert.deepEqual([...missing],[]);assert.equal(x.c.taskProgress.focus,'guidance');assert.equal(x.T.main.length,30);
 assert.equal(x.c.taskProgress.completed.M06.lootId,'E101');
 assert.equal(x.c.taskProgress.completed.M15.lootId,'E201');
 assert.equal(x.c.taskProgress.completed.M19.lootId,'E303');
 const before=x.c.cash,amount=x.T.claim(x.c,'all');assert.equal(x.c.cash,before+amount);assert.ok(amount>=4500);assert.throws(()=>x.T.claim(x.c,'all'));
 const gear=x.ctx.EquipmentSystem.ensure(x.c).equipmentInstances.map(e=>e.definitionId);
 for(const id of ['E101','E201','E303','E206'])assert.ok(gear.includes(id),`${id} 应随真实任务完成入库`);
});
