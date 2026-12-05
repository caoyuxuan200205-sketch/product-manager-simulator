const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function boot(){
  const ctx={console};ctx.window=ctx;vm.createContext(ctx);
  for(const f of ['internPool.js','hackathon.js','orgchart.js','office.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',f),'utf8'),ctx);
  const people=Array.from({length:45},(_,id)=>({id,name:'同事'+id,portraitId:id,state:id<3?'已入职':'待面试',role:'AI 产品实习生',major:'计算机科学',skills:[],archetypeId:'sincere_beginner',archetype:{realAbilities:{product:50,ai:50,data:50,execution:50}}}));
  const c={day:1,ap:6,cash:9999,dailyCap:900,player:{name:'陈默'},company:{id:'bigtech'},order:people.map(p=>p.id),campaigns:[],activeRecruitIds:[]};
  return {O:ctx.Office,c,people};
}
test('工位成员复用玩家、已入职实习生和公司同事，排除候选人',()=>{
  const {O,c,people}=boot(),{members}=O.ensure(c,people);
  assert.equal(O.DESKS.length*O.OFFICE_FLOORS.length,84);
  assert.deepEqual(Array.from(O.FLOORS),[1,2,3,4,5]);
  assert.deepEqual(Array.from(O.OFFICE_FLOORS),[3,4,5]);
  assert.ok(members.some(m=>m.ref==='player'));
  assert.ok(members.some(m=>m.kind==='intern'));
  assert.ok(members.some(m=>m.kind==='colleague'));
  assert.ok(members.some(m=>m.ref==='npc:executive'&&m.name==='沈悦'));
  assert.ok(members.some(m=>m.ref==='npc:boss'&&m.name==='周砚'));
  for(const [ref,name] of [['npc:creative','陆清和'],['npc:dawn','孟修远'],['npc:ceo','程川'],['npc:entertainment','贺川'],['npc:aiDirector','叶青岚'],['npc:hr','林悦'],['npc:rd','秦锋']])assert.ok(members.some(m=>m.ref===ref&&m.name===name));
  for(const [ref,name] of [['npc:growth','许知行'],['npc:legal','任静'],['npc:cloudProduct','杜景峰']])assert.ok(members.some(m=>m.ref===ref&&m.name===name));
  for(const [ref,name] of [['npc:cloud','梁叙'],['npc:industry','韩知微']])assert.ok(members.some(m=>m.ref===ref&&m.name===name));
  assert.equal(members.length,new Set(members.map(m=>m.ref)).size);
  const candidate=people.find(p=>p.state==='待面试'&&!p.orgEmployee);
  assert.ok(!members.some(m=>m.ref==='talent:'+candidate.id));
});
test('跨楼层移动保留唯一位置且不会修改任务席位',()=>{
  const {O,c,people}=boot();c.project={tasks:[{seats:[{assignee:'player'}]}]};
  O.assign(c,people,3,'A01','player');O.assign(c,people,5,'G04','player');
  assert.equal(O.locate(c,'player'),'5:G04');assert.equal(Object.keys(c.office.assignments).length,1);
  assert.equal(c.project.tasks[0].seats[0].assignee,'player');assert.equal(c.ap,6);
});
test('不能覆盖已占用工位，也不能将候选人安排入座',()=>{
  const {O,c,people}=boot();O.assign(c,people,3,'A01','player');
  assert.throws(()=>O.assign(c,people,3,'A01','talent:0'),/已有人/);
  assert.equal(O.locate(c,'player'),'3:A01');
  assert.throws(()=>O.assign(c,people,3,'A02','missing'),/不在公司/);
  assert.throws(()=>O.assign(c,people,2,'A01','player'),/有效工位/);
});
test('自动安排只使用本层空位，后续成员可在另一层安排',()=>{
  const {O,c,people}=boot();O.assign(c,people,3,'G04','player');
  const n=O.autoArrange(c,people,3);assert.ok(n<=27);assert.equal(O.locate(c,'player'),'3:G04');
  const remainder=O.autoArrange(c,people,4);assert.ok(remainder>0);
  const values=Object.values(c.office.assignments);assert.equal(values.length,new Set(values).size);
});
test('存档往返保留位置，离职后释放工位，损坏与重复位置会清理',()=>{
  const {O,c,people}=boot();O.assign(c,people,3,'A01','talent:0');O.assign(c,people,4,'B03','player');
  const restored=JSON.parse(JSON.stringify(c));O.ensure(restored,people);assert.equal(O.locate(restored,'player'),'4:B03');
  people[0].state='已离职';O.ensure(restored,people);assert.equal(O.locate(restored,'talent:0'),null);
  restored.office.assignments['4:Z99']='player';restored.office.assignments['5:A01']='player';O.ensure(restored,people);
  assert.equal(Object.values(restored.office.assignments).filter(x=>x==='player').length,1);
  assert.equal(restored.office.assignments['4:Z99'],undefined);
  O.unassign(restored,people,4,'B03');assert.equal(O.locate(restored,'player'),null);
});
test('旧版 1–3F 工位一次性迁至 3–5F，装修和关系数据保留',()=>{
  const {O,c,people}=boot();c.office={version:1,assignments:{'1:A01':'player','2:B03':'talent:0','3:G04':'talent:1'},decor:{workspaceCarpet:'warm-greige'},social:{relationships:{keep:true}}};
  O.ensure(c,people);
  assert.equal(c.office.version,2);assert.equal(O.locate(c,'player'),'3:A01');
  assert.equal(O.locate(c,'talent:0'),'4:B03');assert.equal(O.locate(c,'talent:1'),'5:G04');
  assert.equal(c.office.decor.workspaceCarpet,'warm-greige');assert.equal(c.office.social.relationships.keep,true);
  O.ensure(c,people);assert.equal(O.locate(c,'player'),'3:A01');
});

test('各公司开局同事全部入座，团队区八个空位可选且预留状态可存档',()=>{
  for(const tier of ['startup','unicorn','bigtech']){
    const {O,c,people}=boot();c.company.id=tier;
    assert.equal(O.initializeSeating(c,people),true);
    const colleagues=O.roster(c,people).filter(m=>m.kind==='colleague');
    assert.ok(colleagues.length>0);
    assert.ok(colleagues.every(m=>O.locate(c,m.ref)),tier+' every colleague seated');
    assert.equal(O.locate(c,'player'),null);
    assert.equal(O.seatChoices(c).length,8);
    assert.ok(c.office.seating.reserved.every(k=>!c.office.assignments[k]));
    const fixed=JSON.parse(JSON.stringify(c.office.assignments));
    assert.equal(O.initializeSeating(c,people),false);
    assert.deepEqual(JSON.parse(JSON.stringify(c.office.assignments)),fixed);
    const restored=JSON.parse(JSON.stringify(c));O.ensure(restored,people);
    assert.equal(O.seatChoices(restored).length,8);
    assert.deepEqual(restored.office.seating.reserved,Array.from(c.office.seating.reserved));
  }
});

test('选座和新人就近入座不移动同事、不扣资源，自动安排不占用团队预留位',()=>{
  const {O,c,people}=boot();people.forEach(p=>{p.state='待面试';});
  O.initializeSeating(c,people);
  const fixed={...c.office.assignments},empty=c.office.seating.reserved.slice();
  O.choosePlayerSeat(c,people,'3:F04');
  assert.equal(O.locate(c,'player'),'3:F04');
  assert.equal(empty.filter(k=>!c.office.assignments[k]).length,7);
  assert.throws(()=>O.choosePlayerSeat(c,people,'4:A01'),/预留/);
  O.autoArrange(c,people,3);
  assert.equal(empty.filter(k=>!c.office.assignments[k]).length,7);
  const candidates=people.filter(p=>!p.orgEmployee).slice(0,8);
  for(let i=0;i<candidates.length;i++){
    const p=candidates[i];p.state='已入职';
    const seat=O.seatNewMember(c,people,p);
    assert.ok(seat);if(i<7)assert.ok(empty.includes(seat));
    assert.equal(O.seatNewMember(c,people,p),seat);
  }
  for(const [seat,ref] of Object.entries(fixed))assert.equal(c.office.assignments[seat],ref);
  assert.equal(c.ap,6);assert.equal(c.cash,9999);assert.equal(c.day,1);
  assert.equal(Object.values(c.office.assignments).length,new Set(Object.values(c.office.assignments)).size);
  const restored=JSON.parse(JSON.stringify(c));O.ensure(restored,people);
  assert.equal(O.locate(restored,'player'),'3:F04');
  assert.equal(O.locate(restored,'talent:'+candidates[0].id),O.locate(c,'talent:'+candidates[0].id));
});

test('已有自定义工位的旧存档不被开局安排覆盖',()=>{
  const {O,c,people}=boot();O.assign(c,people,5,'G04','player');
  const before=JSON.stringify(c.office);
  assert.equal(O.initializeSeating(c,people),false);
  assert.equal(JSON.stringify(c.office),before);
});
