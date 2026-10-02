const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function boot(){
  const ctx={console};ctx.window=ctx;ctx.Career={spend(c,n){if(c.ap<n)throw Error('行动力不足');c.ap-=n;}};vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/project.js'),'utf8'),ctx);
  const roles=['产品经理','数据分析实习生','产品运营实习生','AI 体验设计实习生','全栈/产品实习生','后端产品实习生','AI 安全与评测实习生','AI 推理引擎实习生'];
  const people=roles.map((role,id)=>({id,name:'成员'+id,role,state:'已入职',skills:[],major:'计算机',archetype:{realAbilities:{product:75,ai:75,data:75,execution:75}}}));
  const c={day:1,ap:20,cash:10000,player:{name:'经理'},company:{id:'unicorn'},events:[],projects:[],products:[]};ctx.people=people;ctx.Project.ensure(c,people);return {ctx,P:ctx.Project,c,people};
}
test('不同项目任务读取不同关键岗位，八类岗位可从现有人才档案识别',()=>{
  const {P,people}=boot();assert.deepEqual([...P.staffingRequirements({id:'research'})],['product','data','operations']);assert.deepEqual([...P.staffingRequirements({id:'acceptance'})],['qa','frontend','backend']);assert.deepEqual(people.map(P.jobFamilyOf),['product','data','operations','design','frontend','backend','qa','algorithm']);
});
test('直属产品团队只负责推进，不能靠席位冒充数据和运营协作',()=>{
  const {P,c,people}=boot(),t=c.projects[0].tasks[0];t.status='进行中';t.seats.forEach(s=>s.unlocked=true);t.seats[0].assignee='player';t.seats[1].assignee=1;t.seats[2].assignee=2;
  const mix=P.staffing(c,people,t);assert.deepEqual([...mix.matched],['product']);assert.deepEqual([...mix.missing],['data','operations']);
});
test('跨部门申请按上级信任进入排期，也可升级协调提前到位',()=>{
  const {P,c,people}=boot(),t=c.projects[0].tasks[0];c.spine={boss:{trust:60}};t.seats[0].assignee='player';
  const before=P.staffing(c,people,t);assert.equal(before.ratio,1/3);assert.match(P.requestCollaboration(c,t,'data'),/预计第 2 个工作日到位/);assert.equal(P.collaborationRows(c,t).find(x=>x.id==='data').status,'协调中');
  assert.match(P.escalateCollaboration(c,t,'data'),/已确认加入/);const after=P.staffing(c,people,t);assert.ok(after.speedMul>before.speedMul);assert.ok(after.qualityDelta>before.qualityDelta);
  c.spine.boss.trust=80;P.requestCollaboration(c,t,'operations');assert.equal(P.staffing(c,people,t).ratio,1);
});
function finishWithFamilies(sparse=false){
  const x=boot(),{P,c,people}=x;P.createProduct(c,people,{name:'星图',category:'work',topic:'sales_followup',audience:'sales',job:'followup',scope:'focus'});const pr=c.project;c.day=5;
  pr.tasks.forEach(t=>{const required=P.staffingRequirements(t);t.status='已验收';t.finalQuality=80;t.progress=t.effort;t.contributed=t.effort;t.qualityTotal=t.effort*80;t.participants=['player'];t.staffingSnapshot=sparse?{ratio:1/required.length,matched:['product']}:{ratio:1,matched:required};});
  P.finish(c,people);return pr;
}
test('跨部门协作在结项时沉淀组织复盘，并改变上线增长与口碑数据',()=>{
  const full=finishWithFamilies(false),sparse=finishWithFamilies(true);assert.equal(full.staffingSummary.label,'跨部门协作成熟');assert.ok(full.staffingSummary.ratio>sparse.staffingSummary.ratio);assert.ok(full.launch.organizationImpact);assert.ok(full.launch.users>sparse.launch.users);assert.ok(full.launch.activation>sparse.launch.activation);assert.ok(full.launch.satisfaction>sparse.launch.satisfaction);
});
test('项目 UI 分开呈现直属产品团队和跨部门协作申请',()=>{
  const ui=fs.readFileSync(path.join(__dirname,'../dist/project-ui.js'),'utf8'),css=fs.readFileSync(path.join(__dirname,'../dist/project.css'),'utf8');assert.match(ui,/直属产品团队/);assert.match(ui,/申请协作/);assert.match(ui,/升级协调/);assert.match(ui,/COLLABORATION REVIEW/);assert.match(ui,/organizationImpact/);assert.match(css,/\.ptc-collab-row/);assert.match(css,/\.project-staffing-review/);
});
