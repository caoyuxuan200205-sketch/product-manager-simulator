const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function boot(){
  const ctx={console};ctx.window=ctx;vm.createContext(ctx);
  for(const file of ['career.js','orgchart.js','office.js','office-social.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',file),'utf8'),ctx);
  const people=Array.from({length:3},(_,id)=>({id,name:'同事'+id,portraitId:id,state:id===0?'已入职':'待面试',role:'产品实习生',skills:[],channel:'hr'}));
  const c=ctx.Career.init(people,{company:{id:'bigtech',name:'测试公司'}});
  ctx.Office.ensure(c,people);c.spine={boss:{trust:62},pressure:30};
  const scene={floor:1,phase:'working',paused:false,error:null};
  return {ctx,S:ctx.OfficeSocial,c,people,scene};
}
test('问候以我为主体，每日同人仅一次收益，行动力和工作信任不变',()=>{
  const {S,c,people,scene}=boot(),before=JSON.stringify({ap:c.ap,cash:c.cash,spine:c.spine});
  assert.equal(S.greet(c,people,'npc:boss',scene,scene).delta,1);
  assert.equal(S.greet(c,people,'npc:boss',scene,scene).changed,false);
  const r=S.relationship(c,'npc:boss');assert.equal(r.affection,21);assert.equal(r.trust,62);
  assert.equal(r.history.length,1);assert.equal(r.history[0].actor,'player');assert.equal(r.history[0].target,'npc:boss');
  assert.equal(JSON.stringify({ap:c.ap,cash:c.cash,spine:c.spine}),before);
  c.day++;assert.equal(S.greet(c,people,'npc:boss',scene,scene).delta,1);
  assert.equal(S.relationship(c,'npc:boss').affection,22);
});
test('人物关系隔离，旧档默认值不写入存档，上级信任实时复用',()=>{
  const {S,c,people,scene}=boot();delete c.office;
  assert.equal(S.relationship(c,'npc:hr').affection,20);assert.equal(c.office,undefined);
  S.greet(c,people,'npc:hr',scene,scene);
  assert.equal(S.relationship(c,'npc:boss').affection,20);
  S.greet(c,people,'npc:boss',scene,scene);c.spine.boss.trust=78;
  assert.equal(S.relationship(c,'npc:boss').trust,78);
});
test('跨楼层、暂停、会议、离场和失效目标不产生收益或记录',()=>{
  const {S,c,people,scene}=boot();
  for(const target of [undefined,{...scene,floor:2},{...scene,paused:true},{...scene,phase:'meeting'},{...scene,phase:'leaving'},{...scene,error:'寻路失败'}]){
    assert.throws(()=>S.greet(c,people,'npc:boss',scene,target));
  }
  assert.throws(()=>S.greet(c,people,'player',scene,scene));
  assert.throws(()=>S.greet(c,people,'talent:2',scene,scene));
  people[0].state='已离职';assert.throws(()=>S.greet(c,people,'talent:0',scene,scene));
  assert.equal(c.office.social,undefined);assert.equal(c.ap,6);
});
test('真实存档保存读取后保留好感度、每日限制和互动记录',()=>{
  const {ctx,S,c,people,scene}=boot();S.greet(c,people,'npc:hr',scene,scene);
  const values=new Map(),storage={setItem:(k,v)=>values.set(k,v),getItem:k=>values.get(k)};
  ctx.Career.save(storage,1,{career:c},people);
  const restored=ctx.Career.load(storage,1);
  assert.equal(S.relationship(restored.state.career,'npc:hr').affection,21);
  assert.equal(S.greet(restored.state.career,restored.people,'npc:hr',scene,scene).changed,false);
  assert.equal(S.relationship(restored.state.career,'npc:hr').history.length,1);
});
test('好感度封顶，历史记录有上限',()=>{
  const {S,c,people,scene}=boot();
  for(let day=1;day<=90;day++){c.day=day;S.greet(c,people,'npc:hr',scene,scene);}
  const r=S.relationship(c,'npc:hr');assert.equal(r.affection,100);assert.equal(r.history.length,20);assert.equal(r.history[0].day,90);
});
test('点击同事打开玩家互动菜单，不向同事下发移动指令',()=>{
  const {ctx,c,people}=boot(),shown=[],selected=[];
  ctx.state={career:c};ctx.people=people;ctx.document={querySelector:()=>null};
  ctx.OfficeActor={cancelFollow:()=>{},select:ref=>selected.push(ref),action:()=>assert.fail('不应控制同事移动')};
  ctx.OfficeSocial.quick=ref=>shown.push(ref);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/office-ui.js'),'utf8'),ctx);
  ctx.OfficeUI.action('actor-select',{ref:'npc:boss'});
  assert.deepEqual(selected,['npc:boss']);
  assert.deepEqual(shown,['npc:boss']);
});
test('轻社交免费、专业请教自然计时，聊天换话题不能绕过每日限制',()=>{
  const {S,c,people}=boot();
  const chat=S.complete(c,people,'npc:boss','chat','recent');assert.equal(chat.delta,3);assert.equal(chat.spent,0);assert.equal(c.ap,6);
  assert.equal(c.spine.pressure,29);assert.equal(c.spine.boss.trust,62);
  const before=JSON.stringify(c);assert.throws(()=>S.complete(c,people,'npc:boss','chat','care'),/今天/);assert.equal(JSON.stringify(c),before);
  const advice=S.complete(c,people,'npc:boss','advice','professional');assert.ok(advice.advice);assert.equal(c.ap,6);
  const drink=S.complete(c,people,'npc:boss','drink','break');assert.equal(drink.pressureDelta,-3);assert.equal(drink.spent,0);assert.equal(c.ap,6);
  assert.equal(S.relationship(c,'npc:boss').history.length,3);
});
test('深度互动不再受旧行动力限制，参数失效时不写入，不写关系；跨日重新开放',()=>{
  const {S,c,people,scene}=boot();c.ap=0;const before=JSON.stringify(c);
  assert.equal(S.deepReason(c,people,'npc:hr','advice',scene,scene),'');
  S.complete(c,people,'npc:hr','advice','professional');assert.equal(c.ap,0);
  c.ap=6;assert.throws(()=>S.complete(c,people,'npc:hr','chat','missing'));
  S.complete(c,people,'npc:hr','chat','care');assert.match(S.deepReason(c,people,'npc:hr','chat',scene,scene),/今天/);
  c.day++;assert.equal(S.deepReason(c,people,'npc:hr','chat',scene,scene),'');
  S.complete(c,people,'npc:hr','chat','recent');assert.equal(c.ap,6);
});
test('请教按岗位返回建议，存档保存建议和深度互动的每日限制',()=>{
  const {ctx,S,c,people}=boot();const r=S.complete(c,people,'npc:legal','advice','professional');
  assert.match(r.advice,/数据来源/);
  const values=new Map(),storage={setItem:(k,v)=>values.set(k,v),getItem:k=>values.get(k)};
  ctx.Career.save(storage,1,{career:c},people);const restored=ctx.Career.load(storage,1);
  assert.equal(S.relationship(restored.state.career,'npc:legal').history[0].reply,r.advice);
  assert.throws(()=>S.complete(restored.state.career,restored.people,'npc:legal','advice','career'),/今天/);
});
test('实习生和同事使用不同菜单，不能绕过身份、好感度和互动意愿限制',()=>{
  const {ctx,S,c,people}=boot(),intern=ctx.Office.roster(c,people).find(m=>m.ref==='talent:0'),boss=ctx.Office.roster(c,people).find(m=>m.ref==='npc:boss');
  assert.ok(S.kindsFor(intern).includes('guide'));assert.ok(!S.kindsFor(intern).includes('advice'));
  assert.ok(S.kindsFor(boss).includes('advice'));assert.ok(!S.kindsFor(boss).includes('kiss'));
  assert.match(S.topicsFor(c,people,'talent:0','chat')[0].label,/实习/);
  assert.throws(()=>S.complete(c,people,'npc:boss','kiss','invite'),/实习生/);
  assert.throws(()=>S.complete(c,people,'talent:0','holdHands','invite'),/45/);
  c.office.social={version:1,relationships:{'talent:0':{affection:90}}};
  people[0].socialPreferences={kiss:false};assert.throws(()=>S.complete(c,people,'talent:0','kiss','invite'),/不愿意/);
  assert.equal(c.ap,6);assert.equal(S.relationship(c,'talent:0').history.length,0);
  const result=S.complete(c,people,'talent:0','hug','invite');assert.equal(result.delta,4);assert.equal(result.emote,'hug');
  assert.throws(()=>S.complete(c,people,'talent:0','hug','invite'),/今天/);
});
test('办公室指导复用成长曲线，与项目指导共用每日次数且不消耗旧行动力',()=>{
  const {ctx,S,c,people}=boot();
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/project.js'),'utf8'),ctx);
  const p=people[0];p.archetype={realAbilities:{product:50,ai:50,data:50,execution:50}};
  p.development={initial:{...p.archetype.realAbilities},caps:{product:90,ai:90,data:90,execution:90},xp:{product:3,ai:0,data:0,execution:0},log:[],guidedDay:0};
  c.projects=[{settled:false,tasks:[{owner:0,status:'进行中',guidance:0,weights:{product:1}}]}];
  const outcome=S.complete(c,people,'talent:0','guide','product');
  assert.equal(c.ap,6);assert.equal(p.archetype.realAbilities.product,50);assert.equal(outcome.growth.experience,8);
  assert.equal(outcome.growth.changes.length,0);assert.equal(p.development.levelXp,11);assert.equal(p.development.level,1);assert.equal(p.development.guidedDay,c.day);
  assert.throws(()=>ctx.Project.guide(c,people,0),/今天/);assert.equal(c.ap,6);
  c.day++;ctx.Project.guide(c,people,0);assert.equal(c.ap,6);
  assert.throws(()=>S.complete(c,people,'talent:0','guide','ai'),/今天/);assert.equal(c.ap,6);
  c.day++;p.development.caps.product=p.archetype.realAbilities.product;
  assert.throws(()=>S.complete(c,people,'talent:0','guide','product'),/上限/);assert.equal(c.ap,6);
});

test('零行动力也能完成聊天和喝水，每人每类每日仅一次，存档继续限制收益',()=>{
 const {S,c,people}=boot();c.ap=0;
 for(const [kind,topic] of [['chat','care'],['drink','break']]){
  const out=S.complete(c,people,'npc:hr',kind,topic);assert.equal(out.spent,0);assert.equal(c.ap,0);
  const restored=JSON.parse(JSON.stringify(c));assert.throws(()=>S.complete(restored,people,'npc:hr',kind,topic),/今天/);
 }
 c.day++;assert.equal(S.complete(c,people,'npc:hr','chat','recent').spent,0);
});
