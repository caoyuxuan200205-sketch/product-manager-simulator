const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function boot(tier='unicorn'){
  const ctx={console};ctx.window=ctx;vm.createContext(ctx);
  for(const f of ['internPool.js','hackathon.js','orgchart.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',f),'utf8'),ctx);
  const people=Array.from({length:30},(_,id)=>({id,name:'人才'+id,portraitId:id,state:id===0?'已入职':'待面试',role:id%3?'AI 产品实习生':'数据分析实习生',major:id%2?'计算机科学':'交互设计',skills:[],channel:['hr','social','peer'][id%3],archetypeId:'sincere_beginner',archetype:{realAbilities:{product:40+id,ai:45+id,data:43+id,execution:42+id}}}));
  const c={day:18,ap:5,cash:9999,dailyCap:900,player:{name:'陈默',rank:'资深产品经理'},company:{id:tier,name:'测试公司'},spine:{boss:{name:'周砚',title:'产品总监',trust:83}},order:people.map(p=>p.id),campaigns:[],activeRecruitIds:[]};
  return {ctx,c,people,O:ctx.OrgChart};
}
test('P0.5 初始化幂等，保留职业状态并通过组织校验',()=>{
  const {O,c,people}=boot(),protectedState=JSON.stringify({player:c.player,spine:c.spine,cash:c.cash,ap:c.ap,dailyCap:c.dailyCap,states:people.map(p=>p.state)});
  O.ensure(c,people);const stored=JSON.stringify(c.org),teams=JSON.stringify(c.hackathon.teams);for(let i=0;i<4;i++)O.nodes(c,people);
  assert.equal(JSON.stringify(c.org),stored);assert.equal(JSON.stringify(c.hackathon.teams),teams);assert.equal(people.length,30);assert.equal(JSON.stringify({player:c.player,spine:c.spine,cash:c.cash,ap:c.ap,dailyCap:c.dailyCap,states:people.map(p=>p.state)}),protectedState);assert.equal(c.org.version,2);assert.equal(c.org.profiles.player.gradeId,'senior');assert.equal(O.validate(c).length,0);
});
test('三类公司模板按公司、事业群、产品线或部门、团队分层',()=>{
  for(const tier of ['startup','unicorn','bigtech']){const {O,c,people}=boot(tier),nodes=O.nodes(c,people),units=Object.values(c.org.units);assert.equal(nodes.filter(n=>!n.parentId).length,1);assert.equal(nodes.find(n=>n.id==='player').formalParentId,'unit:team-incubator');assert.equal(nodes.find(n=>n.id==='unit:team-incubator').person.name,c.spine.boss.name);assert.equal(units.filter(u=>u.type==='company').length,1);assert.equal(units.some(u=>u.type==='businessGroup'),tier!=='startup');assert.equal(units.some(u=>u.type==='team'),true);assert.equal(O.validate(c).length,0);}
});
test('15 名赛事成员成为内部员工，复用人才身份且八类岗位均有体现',()=>{
  const {O,c,people}=boot(),nodes=O.nodes(c,people),refs=nodes.map(n=>n.ref),families=new Set();assert.equal(new Set(refs).size,refs.length);
  for(const t of c.hackathon.teams){assert.equal(t.orgUnitId,c.org.teamMap[t.id]);for(const id of t.memberIds){const p=people[id],n=nodes.find(n=>n.ref==='talent:'+id);assert.equal(p.employmentKind,'internal');assert.equal(p.orgEmployee.unitId,t.orgUnitId);assert.equal(n.unitId,t.orgUnitId);families.add(p.orgEmployee.jobFamilyId);}}
  assert.equal(people.filter(p=>p.employmentKind==='internal').length,15);assert.deepEqual([...families].sort(),Object.keys(O.JOB_FAMILIES).sort());const mentor=nodes.find(n=>n.ref==='talent:0');assert.equal(mentor.parentId,'player');assert.equal(mentor.formalParentId,'unit:team-incubator');assert.equal(mentor.mentored,true);const free=people.find(p=>p.state==='待面试'&&!p.orgEmployee);assert.ok(!refs.includes('talent:'+free.id));
});
test('入离职同步节点，团队岗位覆盖只提示缺口',()=>{
  const {O,c,people}=boot();O.ensure(c,people);const p=people.find(p=>!p.orgEmployee&&p.id!==0);p.state='待入职';assert.ok(!O.nodes(c,people).some(n=>n.ref==='talent:'+p.id));p.state='已入职';assert.ok(O.nodes(c,people).some(n=>n.ref==='talent:'+p.id));p.state='已离职';assert.ok(!O.nodes(c,people).some(n=>n.ref==='talent:'+p.id));assert.ok(c.org.profiles['talent:'+p.id]);const cover=O.coverage(c,people,c.org.playerUnitId);assert.equal(cover.rows.length,8);assert.ok(cover.rows.some(r=>r.missing));assert.equal(O.validate(c).length,0);
});
test('人才能力和玩家职称直接反映，不维护第二套成长数值',()=>{
  const {O,c,people}=boot();O.ensure(c,people);c.player.rank='高级产品经理';people[0].archetype.realAbilities.ai=99;const n=O.nodes(c,people);assert.equal(n.find(x=>x.id==='player').title,'高级产品经理');assert.equal(c.org.profiles.player.gradeId,'advanced');assert.equal(n.find(x=>x.ref==='talent:0').person.archetype.realAbilities.ai,99);
});
test('树形布局不重叠，折叠组织单元隐藏后代，带教线单独标识',()=>{
  const {O,c,people}=boot(),nodes=O.nodes(c,people),g=O.layout(nodes,[]);assert.equal(g.nodes.length,nodes.length);for(const a of g.nodes)for(const b of g.nodes)if(a.id!==b.id&&a.y===b.y)assert.ok(Math.abs(a.x-b.x)>=244);assert.ok(g.edges.some(e=>e.to==='member-0'&&e.dashed));const closed=O.layout(nodes,['unit:team-incubator']);assert.ok(closed.nodes.some(n=>n.id==='unit:team-incubator'));assert.ok(!closed.nodes.some(n=>n.id==='player'||n.id==='member-0'));
});
test('存档往返稳定，非法组织环可被捕获',()=>{
  const {O,c,people}=boot();O.ensure(c,people);const copy=JSON.parse(JSON.stringify(c));O.ensure(copy,people);assert.equal(JSON.stringify(copy.org),JSON.stringify(c.org));copy.org.units.company.parentId='team-incubator';assert.ok(O.validate(copy).some(e=>e.includes('成环')));
});
function uiBoot(){
  const x=boot(),elements={},make=()=>({style:{},innerHTML:'',textContent:'',value:'',clientWidth:900,clientHeight:620,events:{},addEventListener(k,fn){this.events[k]=fn;},classList:{add(){},remove(){}},setPointerCapture(){},hasPointerCapture(){return false;},getBoundingClientRect(){return {left:0,top:0};}});for(const id of ['org-viewport','org-canvas','org-zoom','org-search','org-search-results'])elements[id]=make();const shell=make();shell.querySelector=s=>elements[s.slice(1)];x.ctx.document={getElementById:id=>elements[id]||null,querySelector:s=>s==='.org-page'?shell:null};x.ctx.state={page:'orgchart',career:x.c};x.ctx.people=x.people;x.ctx.teamPage=()=>'<div class="team-test">团队管理内容</div>';x.ctx.persistCareer=()=>{};vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/orgchart-ui.js'),'utf8'),x.ctx);let html='';x.ctx.render=()=>{html=x.ctx.OrgChartUI.page();x.ctx.OrgChartUI.mount();};x.ctx.render();return {...x,elements,shell,UI:x.ctx.OrgChartUI,html:()=>html};
}
test('组织页提供汇报链、全公司、节点详情与岗位构成',()=>{
  const x=uiBoot();assert.match(x.html(),/>公司介绍</);assert.match(x.html(),/>组织架构</);assert.match(x.html(),/org-connectors/);assert.match(x.html(),/is-player is-selected/);assert.match(x.html(),/正式汇报/);assert.match(x.html(),/项目带教/);assert.match(x.elements['org-canvas'].style.transform,/translate/);x.UI.action('scope',{scope:'all'});assert.match(x.html(),/技术平台中心/);x.UI.action('select',{id:'unit:team-incubator'});assert.match(x.html(),/83 \/ 100/);assert.match(x.html(),/岗位构成/);assert.match(x.html(),/前端\/客户端/);
});
test('公司二级页签往返不重置组织图视角',()=>{
  const x=uiBoot();x.UI.action('select',{id:'unit:team-incubator'});const camera=x.elements['org-canvas'].style.transform;x.UI.action('company-tab',{tab:'intro'});assert.match(x.html(),/公司介绍正在建设中/);assert.doesNotMatch(x.html(),/org-connectors/);x.UI.action('company-tab',{tab:'org'});assert.match(x.html(),/org-connectors/);assert.match(x.html(),/周砚/);assert.equal(x.elements['org-canvas'].style.transform,camera);
});
test('收起分支内员工可搜索定位，信息转义且缩放有界',()=>{
  const x=uiBoot(),id=x.c.hackathon.teams[0].memberIds[0];x.people[id].name='<script>危险</script>';x.ctx.render();const input=x.elements['org-search'];input.value='危险';input.events.input();assert.match(x.elements['org-search-results'].innerHTML,/&lt;script&gt;/);assert.doesNotMatch(x.elements['org-search-results'].innerHTML,/<script>/);x.UI.action('search-result',{id:'member-'+id});assert.match(x.html(),new RegExp('data-node="member-'+id+'"'));const camera=x.elements['org-canvas'].style.transform;x.UI.action('select',{id:'unit:center-tech'});assert.equal(x.elements['org-canvas'].style.transform,camera);for(let i=0;i<100;i++)x.UI.action('zoom-in');assert.equal(x.elements['org-zoom'].textContent,'180%');for(let i=0;i<100;i++)x.UI.action('zoom-out');assert.equal(x.elements['org-zoom'].textContent,'32%');
});
test('内部员工的人才与队伍跳转仍指向原系统，切档重置选中人物',()=>{
  const x=uiBoot(),id=x.c.hackathon.teams[0].memberIds[0];x.UI.action('team',{team:'platform'});assert.equal(x.ctx.state.page,'hackathon');assert.equal(x.ctx.state.hackView,'squad');x.UI.action('talent',{person:String(id)});assert.equal(x.ctx.state.page,'catalog');assert.equal(x.ctx.state.catalogPersonId,id);x.ctx.state.career=boot('startup').c;x.ctx.state.page='orgchart';x.ctx.render();assert.match(x.html(),/is-player is-selected/);
});
test('画布支持指针拖动与键盘缩放，不依赖动画回调解锁',()=>{
  const x=uiBoot(),el=x.elements['org-viewport'],before=x.elements['org-canvas'].style.transform;el.events.pointerdown({button:0,pointerId:1,clientX:0,clientY:0,target:{closest:()=>null}});el.events.pointermove({pointerId:1,clientX:50,clientY:30});assert.notEqual(x.elements['org-canvas'].style.transform,before);el.events.pointerup({pointerId:1});const z=x.elements['org-zoom'].textContent;el.events.keydown({target:el,key:'+',preventDefault(){}});assert.notEqual(x.elements['org-zoom'].textContent,z);
});
test('脚本顺序和入口完整，工作台已移除并含 P0.5 样式',()=>{
  const read=f=>fs.readFileSync(path.join(__dirname,'../dist',f),'utf8'),index=read('index.html'),app=read('app.js'),css=read('orgchart.css');assert.ok(index.indexOf('orgchart.js?')<index.indexOf('orgchart-ui.js?'));assert.ok(index.indexOf('orgchart-ui.js?')<index.indexOf('app.js?'));assert.match(app,/\['orgchart','building','公司'\]/);assert.doesNotMatch(app,/\['dashboard','grid','工作台'\]/);assert.match(app,/OrgChart\?\.ensure/);assert.match(css,/type-businessGroup/);assert.match(css,/org-family-grid/);
});


test('团队整合进公司页签，组织图入口直接打开团队且保留图视角',()=>{
  const x=uiBoot(),camera=x.elements['org-canvas'].style.transform;
  assert.match(x.html(),/>团队</);
  x.UI.action('company-tab',{tab:'team'});
  assert.equal(x.ctx.state.page,'orgchart');assert.equal(x.ctx.state.companyTab,'team');
  assert.match(x.html(),/company-team-page/);assert.match(x.html(),/团队管理内容/);
  assert.doesNotMatch(x.html(),/org-connectors/);
  x.UI.action('company-tab',{tab:'org'});assert.equal(x.elements['org-canvas'].style.transform,camera);
  x.UI.action('members');assert.equal(x.ctx.state.page,'orgchart');assert.equal(x.ctx.state.companyTab,'team');assert.match(x.html(),/company-team-page/);
});

test('组织架构画布支持一键全屏与退出全屏',()=>{
  const x=uiBoot();
  assert.match(x.html(),/data-org="fullscreen"/);
  assert.doesNotMatch(x.html(),/is-fullscreen/);
  x.elements['org-viewport'].clientWidth=1600;
  x.elements['org-viewport'].clientHeight=900;
  x.UI.action('fullscreen');
  assert.match(x.html(),/org-chart-panel is-fullscreen/);
  assert.match(x.html(),/退出全屏/);
  x.shell.events.keydown({key:'Escape',preventDefault(){},stopPropagation(){}});
  assert.doesNotMatch(x.html(),/org-chart-panel is-fullscreen/);
});

