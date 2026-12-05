const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
const Pool=require('../dist/internPool.js');
require('../dist/project.js');require('../dist/mindset.js');
const W=require('../dist/member-welcome.js');require('../dist/spine.js');
const Career=require('../dist/career.js');global.Career=Career;
function boot(){const people=Pool.buildTalentPool(),c=Career.init(people);c.cash=999999;return {c,people};}
function join(c,people,index=0){const p=people.filter(p=>!p.orgEmployee)[index];p.revealed=true;p.state='已面试';p.offerRoll=.05;Career.send(c,people,p,Career.expected(p));Career.next(c,people);Career.next(c,people);return p;}

test('实际入职生成独立会议与消息入口，重复通知和迁移不重复创建',()=>{
 const {c,people}=boot(),p=join(c,people),m=c.memberMeetings[p.id];
 assert.equal(m.stage,0);assert.equal(m.status,'pending');assert.equal(m.joinedDay,p.joinedDay);
 assert.equal(c.spine.messages.find(x=>x.memberMeetingId===p.id).id,m.messageId);
 const count=c.spine.messages.filter(x=>x.memberMeetingId===p.id).length;
 Spine.onMemberJoined(c,p,people);W.ensure(c,people);assert.equal(c.memberMeetings[p.id],m);
 assert.equal(c.spine.messages.filter(x=>x.memberMeetingId===p.id).length,count);
});
test('不同回应影响真实心态和成长，反馈遵循边界且不扣行动力',()=>{
 const {c,people}=boot(),p=join(c,people),ap=c.ap,cash=c.cash,minute=Career.clock(c).minute;
 const before=p.mindset.morale;W.next(c,people,p.id);
 const first=W.choose(c,people,p.id,0);assert.equal(p.mindset.morale,before+8);assert.equal(first.delta.morale,8);
 assert.throws(()=>W.choose(c,people,p.id,1),/已经结算/);
 W.next(c,people,p.id);const skillBefore=p.archetype.realAbilities.product;
 const growth=W.choose(c,people,p.id,0).growth;assert.equal(growth.experience,16);assert.equal(p.archetype.realAbilities.product,skillBefore);assert.equal(p.development.levelXp,16);assert.equal(growth.levelAfter,growth.levelBefore);
 W.next(c,people,p.id);const final=W.choose(c,people,p.id,0);assert.equal(final.delta.burnout,0,'零疲劳不能再减少');
 W.next(c,people,p.id);assert.equal(c.memberMeetings[p.id].status,'completed');assert.equal(c.memberMeetings[p.id].results.length,3);
 assert.throws(()=>W.choose(c,people,p.id,0),/没有待回复/);
 assert.equal(c.ap,ap);assert.equal(c.cash,cash);assert.equal(Career.clock(c).minute,minute);
});
test('压力式欢迎有明确代价；经验进入等级进度且不能突破潜力',()=>{
 const {c,people}=boot(),p=join(c,people);p.development.caps.execution=p.archetype.realAbilities.execution+10;W.next(c,people,p.id);
 const r=W.choose(c,people,p.id,2);assert.equal(r.delta.morale,-4);assert.equal(r.delta.burnout,6);assert.equal(r.growth.experience,12);
 W.next(c,people,p.id);p.archetype.realAbilities.ai=p.development.caps.ai;
 const result=W.choose(c,people,p.id,1);assert.equal(result.growth.experience,0);assert.equal(result.growth.after,p.development.caps.ai);
 assert.match(W.describe(result).join(''),/已达成长上限/);
});
test('存档恢复保留已结算回复，多人独立，离职与未入职成员不能领取',()=>{
 const {c,people}=boot(),p=join(c,people);W.next(c,people,p.id);W.choose(c,people,p.id,1);
 const data={};const storage={setItem:(k,v)=>data[k]=v,getItem:k=>data[k]||null};Career.save(storage,1,{career:c},people);
 const loaded=Career.load(storage,1),lc=loaded.state.career,lp=loaded.people.find(x=>x.id===p.id),snapshot=JSON.stringify(lp);
 W.ensure(lc,loaded.people);assert.throws(()=>W.choose(lc,loaded.people,p.id,2),/已经结算/);assert.equal(JSON.stringify(lp),snapshot);
 const second=loaded.people.find(x=>x.id!==p.id&&!x.orgEmployee);second.state='已入职';second.joinedDay=lc.day;second.offer={salary:200};Mindset.onJoin(lc,second);W.ensure(lc,loaded.people);
 assert.equal(lc.memberMeetings[second.id].stage,0);assert.equal(lc.memberMeetings[p.id].stage,1);
 lp.state='已离职';assert.throws(()=>W.next(lc,loaded.people,p.id),/无法参加/);
 second.orgEmployee={};assert.equal(W.eligible(second),false);
});
test('非法回复和未选择直接继续均不产生收益',()=>{
 const {c,people}=boot(),p=join(c,people);assert.throws(()=>W.choose(c,people,p.id,0),/没有待回复/);
 W.next(c,people,p.id);const before=JSON.stringify(p);assert.throws(()=>W.next(c,people,p.id),/先选择/);assert.throws(()=>W.choose(c,people,p.id,99),/有效回复/);assert.equal(JSON.stringify(p),before);
});
