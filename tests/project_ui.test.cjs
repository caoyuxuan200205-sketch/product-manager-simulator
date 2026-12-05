// 项目页席位渲染测试（headless）
// 覆盖「移出席位的 × 」出现规则：
//   进行中 / 待验收 → 出现（待验收必须能移除，否则被 activeTask 占用却走不掉 = 死结）
//   已验收          → 不出现（已交付，没有改人的意义）
// 并断言「玩家自己的席位」与「实习生席位」规则完全对称，不存在身份差异。
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

global.window = global;
global.addEventListener = () => {};
global.document = { addEventListener() {}, getElementById() { return null; }, querySelector() { return null; }, querySelectorAll() { return []; } };
// Meeting presentation needs browser APIs; keep its timer from holding the unit process open.
global.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});
global.MutationObserver=class { observe(){} disconnect(){} };
global.CareerSetup={panelFrame:()=>''};
const nativeInterval=global.setInterval;
global.setInterval=(...args)=>nativeInterval(...args).unref();
const Pool = require('../dist/internPool.js');
require('../dist/meeting-ui.js'); require('../dist/battle.js'); require('../dist/project.js'); require('../dist/mindset.js'); require('../dist/spine.js');
const Career = require('../dist/career.js'); global.Career = Career;
const Mindset = global.Mindset, Project = global.Project;

global.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
global.avatar = () => '<span class="avatar"></span>';   // app.js 顶层 const
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../dist/project-ui.js'), 'utf8'));

const SRC = fs.readFileSync(path.join(__dirname, '../dist/project-ui.js'), 'utf8');
const CSS_SRC = fs.readFileSync(path.join(__dirname, '../dist/project.css'), 'utf8');
const countRemove = html => (html.match(/class="seat-remove-btn"/g) || []).length;

function setup() {
  const talent = Pool.buildTalentPool();
  const c = Career.init(talent);
  c.cash = 999999;
  global.people = talent;
  global.state = { career: c, page: 'projects', inspectProjectKind: 'main' };
  Project.createProduct(c, talent, { name: '测试产品', category: 'work', audience: 'sales', job: 'followup', scope: 'focus' });
  const pr = c.projects.find(p => p.kind === 'main');
  return { talent, c, pr };
}


test('未立项时：项目页先展示工作台空态，由玩家主动新建项目', () => {
  const talent = Pool.buildTalentPool();
  const c = Career.init(talent);
  global.people = talent;
  global.state = { career: c, page: 'projects' };
  const html = projectsPage();
  assert.match(html, /还没有正在负责的产品/);
  assert.match(html, /data-action="project-open-product-composer"/);
  assert.ok(!html.includes('id="product-name-input"'), '类别与命名不应直接铺在项目首页');
});

test('消息跳转目标：对应任务卡具备稳定锚点与一次性聚焦样式', () => {
  const { c, pr }=setup();
  const task=pr.tasks[0];task.status='待验收';
  global.state.inspectProductId=pr.productId;global.state.inspectProjectId=pr.id;global.state.focusProjectTaskId=task.id;
  const html=projectsPage();
  assert.ok(html.includes(`id="project-task-${encodeURIComponent(pr.id)}-${encodeURIComponent(task.id)}"`),'任务卡生成稳定定位锚点');
  assert.match(html,/project-task-card[^"']*is-review[^"']*message-target-focus/,'目标任务获得聚焦动效类');
});

test('上线后阶段流程拆成三个独立弹窗：绩效复盘 → 改进路线 → 奖励领取', () => {
  const { c }=setup();
  c.product.latestLaunch={diagnosis:{title:'首次价值路径偏长',detail:'用户完成关键任务前流失较多。'}};
  c.spine.stage.index=1;
  c.spine.stage.review={pending:true,grade:'A',score:82,rewardSlots:1,chosen:[],projectName:'测试产品 MVP',quality:84,late:0,retained:1,growth:6,breakdown:{quality:21,time:18,trust:12,rd:8,team:12,growth:11}};
  const calls=[];global.modal=(title,body,actions,opts)=>calls.push({title,body,actions,opts});
  openStageReview();
  let call=calls.at(-1);
  assert.match(call.opts.customContent,/PERFORMANCE REVIEW/,'第一窗只呈现阶段成绩');
  assert.match(call.opts.customContent,/data-action="project-stage-next"/,'复盘确认后进入独立环节');
  assert.doesNotMatch(call.opts.customContent,/data-action="project-iteration-select"|class="stage-reward /,'第一窗不混入路线和资源选项');
  openStageIteration();call=calls.at(-1);
  assert.ok(call.opts.cls.includes('stage-decision-dialog'),'第二窗是独立改进路线弹窗');
  assert.match(call.opts.customContent,/选择下一阶段改进路线/);
  assert.equal((call.opts.customContent.match(/data-action="project-iteration-select"/g)||[]).length,3,'三条改进路线集中展示');
  c.product.iteration={name:'缩短首次价值路径',desc:'让用户更快完成第一次关键任务。'};
  openStageRewards();call=calls.at(-1);
  assert.ok(call.opts.cls.includes('stage-reward-dialog'),'第三窗是独立奖励弹窗');
  assert.equal((call.opts.customContent.match(/data-action="project-stage-reward"/g)||[]).length,3,'长期资源只在奖励窗展示');
  assert.match(call.opts.customContent,/已确定的 V1.0 改进主线/,'奖励窗保留刚才的路线决策上下文');
  delete global.modal;
});

test('新建项目弹窗：用下拉框选择一级方向与随之变化的二级选题', () => {
  const talent = Pool.buildTalentPool();
  const c = Career.init(talent);
  global.people = talent;
  global.state = { career: c, page: 'projects', productDraft: { category: 'guide', topic: 'museum_guide' } };
  const html = productSelectComposer(c);
  assert.match(html, /<select data-product-field="category">/, '一级方向应为下拉菜单');
  assert.match(html, /<select data-product-field="topic">/, '具体选题应为下拉菜单');
  assert.match(html, /AI 智慧讲解/);
  assert.match(html, /博物馆 AI 智慧讲解/);
  assert.ok(!html.includes('销售跟进智能体'), '二级菜单只显示当前一级方向的选题');
});

test('切换一级方向后：自动重置为该方向的首个具体选题', () => {
  const talent = Pool.buildTalentPool();
  const c = Career.init(talent);
  let modalMarkup = '';
  global.modal = (...args) => { modalMarkup = args[3].customContent; };
  global.people = talent;
  global.state = { career: c, page: 'projects', productDraft: { category: 'work', topic: 'sales_followup' } };
  updateProductDraft('category', 'game');
  assert.equal(global.state.productDraft.category, 'game');
  assert.equal(global.state.productDraft.topic, 'npc_companion');
  assert.match(modalMarkup, /AI NPC 与剧情伙伴/, '重新打开的弹窗应换成新方向对应的二级选题');
});

test('上线报告：数据先分项揭晓，完成后才展示用户反馈与复盘入口', () => {
  const report = {
    version: 'MVP 内测', day: 7, users: 546, activation: 58, retention: 45, satisfaction: 60,
    feedback: ['核心场景有价值。', '希望更贴近工作方式。', '补齐边界后愿意推荐。'],
    diagnosis: { title: '7 日留存偏低', detail: '用户还没有形成高频使用闭环。' }
  };
  const product = { name: '新图' };
  let modalMarkup = '';
  global.modal = (...args) => { modalMarkup = args[3].customContent; };
  global.state = { career: {}, page: 'projects' };
  openProductLaunch(report, product);
  assert.match(modalMarkup, /数据回流中/, '首帧不直接给出结果');
  assert.match(modalMarkup, /跳过揭晓/, '玩家可以自行跳过动画');
  assert.ok(!modalMarkup.includes('核心场景有价值'), '反馈在数据阶段保持隐藏');
  const reveal = getLaunchReveal(report, product);
  reveal.step = 5; reveal.done = true;
  openProductLaunch(report, product);
  assert.match(modalMarkup, /546/, '揭晓后显示真实指标');
  assert.match(modalMarkup, /核心场景有价值/, '全部数据揭晓后展示用户反馈');
  assert.match(modalMarkup, /查看项目复盘/, '全部数据揭晓后才提供复盘入口');
});

test('项目列表以用户创建的产品为单元，不再展示旧 catalog 任务池', () => {
  const { c } = setup();
  const html = projectsPage();
  assert.match(html, /我的产品/);
  assert.match(html, />测试产品</);
  assert.match(html, /aria-label="项目阶段"[\s\S]*?MVP 内测/,'右侧阶段条展示当前产品的阶段');
  assert.ok(!html.includes('AI 知识助手 V0.1'),'右侧不得残留旧固定主线标题');
  assert.equal((html.match(/class="project-nav-card/g)||[]).length,1,'一个用户产品只渲染一张一级项目卡');
  assert.ok(!html.includes('用户反馈专项'),'不再把预置支线当作未接取项目展示');
  assert.ok(!html.includes('运营数据诊断'),'不再混入旧项目池');
  assert.ok(c.product.id&&c.projects.find(p=>p.kind==='main').productId===c.product.id,'项目阶段归属到用户产品 ID');
});

test('旧存档的固定主线名会迁移为用户项目名', () => {
  const { talent, c } = setup();
  const main=c.projects.find(p=>p.kind==='main');
  main.name='AI 知识助手 V0.1 内测';
  Project.ensure(c,talent);
  assert.equal(main.name,'测试产品 · MVP 内测');
});

test('桌面端项目页固定在视口内，左右面板独立滚动', () => {
  assert.match(CSS_SRC,/\.project-page-wrap\{[\s\S]*?height:calc\(100vh - 96px\);[\s\S]*?overflow:hidden;/);
  assert.match(CSS_SRC,/\.project-nav-list\{[\s\S]*?overflow-y:auto;/);
  assert.match(CSS_SRC,/\.project-main-panel\{[\s\S]*?height:100%;[\s\S]*?overflow-y:auto;/);
  assert.match(CSS_SRC,/@media\(max-width:1080px\)\{[\s\S]*?\.project-page-wrap\{height:auto;/,'小屏恢复自然流，避免双层滚动');
});

test('MVP 与 V1.0 作为同一产品项目的内部阶段展示', () => {
  const { talent, c } = setup();
  const main=c.projects.find(p=>p.kind==='main');
  main.settled=true;main.quality=82;main.reward=8000;main.finishDay=c.day;
  c.product.iteration={id:'retention',...Project.ITERATION_OPTIONS.retention};
  const v1=Project.startRequired(c,talent,'main2');
  global.state.inspectProjectKind='main2';
  const html=projectsPage();
  assert.match(html,/class="product-phase-nav"/);
  assert.match(html,/✓ MVP 内测/);
  assert.match(html,/V1\.0 正式上线/);
  assert.equal((html.match(/class="project-nav-card/g)||[]).length,1,'版本阶段不应拆成多张一级项目卡');
  assert.equal(v1.productId,c.product.id);
});

test('第二项前置任务验收通过后立即弹出需求评审入口', () => {
  const { talent, c, pr } = setup();
  let modalMarkup='';
  global.modal=(...args)=>{modalMarkup=args[3]?.customContent||'';};
  global.persistCareer=()=>{};global.render=()=>{};global.toast=()=>{};
  for(const t of pr.tasks.slice(0,2)){
    t.progress=t.effort;t.contributed=t.effort;t.qualityTotal=t.effort*85;t.status='待验收';
  }
  handleProjectAction('project-review',{taskId:pr.tasks[0].id});
  assert.equal(modalMarkup,'','只完成第一项时不弹评审');
  handleProjectAction('project-review',{taskId:pr.tasks[1].id});
  assert.match(modalMarkup,/REQUIREMENT REVIEW · 研发需求评审/);
  assert.match(modalMarkup,/wm-portrait/,'入口使用共用人物会议界面');
  assert.match(modalMarkup,/data-meeting="battle-next"/,'弹窗可直接进入评审');
  assert.equal(pr.battle.invited,true,'同一阶段只自动提示一次');
});

test('首个产品正式上线后可创建第二个产品，旧项目保留且不会串线', () => {
  const { talent, c } = setup();
  const firstProduct=c.product,firstMain=Project.findProject(c,'main',firstProduct.id);
  firstMain.settled=true;firstMain.quality=82;firstMain.reward=8000;firstMain.finishDay=c.day;
  const firstV1=Project.startRequired(c,talent,'main2');
  firstV1.settled=true;firstV1.quality=90;firstV1.reward=9000;firstV1.finishDay=c.day;
  firstProduct.status='已正式上线';c.spine.stage.review=null;

  assert.equal(Project.canCreateProduct(c),true);
  let html=projectsPage();
  assert.match(html,/＋ 新建产品项目/,'结项页显示新建入口');

  const second=Project.createProduct(c,talent,{name:'第二产品',category:'guide',topic:'museum_guide',audience:'student',job:'learn',scope:'focus'});
  const secondMain=Project.findProject(c,'main',second.id);
  assert.notEqual(secondMain.id,firstMain.id,'第二个产品拥有独立项目实例');
  assert.equal(firstMain.productId,firstProduct.id,'旧项目归属保持不变');
  assert.equal(secondMain.productId,second.id);
  assert.equal(c.projects.filter(p=>p.kind==='main').length,2,'两套 MVP 同时留在存档');
  assert.equal(c.spine.stage.productId,second.id,'阶段目标切换到新产品');
  assert.equal(c.spine.ended,null,'旧阶段结局不会冻结新项目');

  global.state.projectPoolFilter='active';global.state.inspectProductId=second.id;
  html=projectsPage();
  assert.match(html,/>第二产品</);
  global.state.projectPoolFilter='settled';global.state.inspectProductId=firstProduct.id;
  html=projectsPage();
  assert.match(html,/>测试产品</,'已完成产品仍可回看');
  assert.equal(c.product.id,second.id,'回看旧项目不会改变正在运营的数据归属');
  assert.equal(Project.canCreateProduct(c),false,'仍有进行中的产品时不能从旧归档重复立项');
});

test('旧档 MVP 已结项但缺少阶段复盘时自动修复，不再显示成普通进行中', () => {
  const { c, pr }=setup();
  pr.tasks.forEach(t=>{t.status='已验收';t.finalQuality=86;});
  pr.settled=true;pr.quality=86;pr.reward=6675;pr.finishDay=c.day;
  c.product.status='MVP 已上线';
  c.product.latestLaunch={version:'MVP 内测',diagnosis:{title:'稳定性待加强',detail:'补齐异常场景。'}};
  c.spine.stage.index=1;c.spine.stage.productId=c.product.id;c.spine.stage.status='已交付';
  delete c.spine.stage.review;
  global.state.inspectProductId=c.product.id;global.state.inspectProjectId=pr.id;global.state.projectPoolFilter='active';

  const html=projectsPage();
  assert.equal(c.spine.stage.review?.pending,true,'旧档自动补回阶段绩效单');
  assert.match(html,/待阶段结算/,'产品卡不再把 100% 的阶段写成普通进行中');
  assert.match(html,/MVP 内测已完成/,'进度条明确表示完成的是 MVP 阶段');
  assert.match(html,/data-action="project-stage-review"/,'结项复盘页提供可见的下一步入口');
  assert.match(html,/data-action="project-new-locked"[\s\S]*?完成当前产品 V1\.0 后解锁/,'新建入口保留并说明解锁条件');
});

test('项目推进页压缩为阶段概览与当前任务操作', () => {
  const { c, pr }=setup();
  const html=projectsPage();
  assert.match(html,/class="project-main-panel compact-project-panel panel"/);
  assert.match(html,/class="product-phase-nav"/);
  assert.match(html,/class="project-sidebar-column"[\s\S]*?class="project-quick-actions"/);
  assert.match(html,/任务 <span>0\//);
  assert.ok(!html.includes('流水线多任务并行说明'),'删除重复的底部说明');
  assert.ok(!html.includes('能力侧重：'),'任务名称旁不再堆叠能力说明');
  assert.ok(!html.includes('结项收入'),'概览不重复展示结算文案');
  const actionable=pr.tasks.filter(t=>Project.unlocked(c,t)).length;
  assert.equal((html.match(/class="ptc-staffing/g)||[]).length,actionable,'只有当前可操作任务展开协作区');
});

test('整改 100% 的旧档恢复阶段结算按钮，不再卡在复盘页', () => {
  const { talent, c }=setup();
  const teammate=talent.find(p=>!p.orgEmployee);
  teammate.state='已入职';teammate.revealed=true;Mindset.onJoin(c,teammate);
  const recovery=Project.startRequired(c,talent,'main_recovery');
  c.spine.stage={index:1,name:'阶段一 · 绩效整改',productId:c.product.id,status:'失败',startDay:c.day,deadlineDay:recovery.dueDay,memberBaseline:{},objective:{mainProjectKind:'main_recovery',minQuality:60,minRetained:1}};
  recovery.settled=true;recovery.quality=89;recovery.finishDay=recovery.dueDay;recovery.reward=745;
  c.spine.ended='失败';delete c.spine.stage.review;
  global.state.inspectProductId=c.product.id;global.state.inspectProjectId=recovery.id;global.state.inspectProjectKind='main_recovery';

  const html=projectsPage();
  assert.equal(c.spine.stage.review?.recoveryPassed,true);
  assert.match(html,/MVP 整改已完成，确认结算后继续/);
  assert.match(html,/data-action="project-stage-review"/);
  assert.match(html,/阶段绩效待结算/);
});

test('进行中 + 玩家自己在席位 → 渲染 × （与实习生一致）', () => {
  const { talent, c, pr } = setup();
  Project.assignSeat(c, talent, pr.tasks[0].id, 1, 'player');
  const html = projectsPage();
  assert.match(html, /ptc-seat-box assigned is-player/, '玩家席位已渲染');
  assert.equal(countRemove(html), 1, '玩家席位有 ×');
  assert.match(html, /data-action="project-unassign-seat"/, '× 绑定了移出席位动作');
});

test('进行中 + 实习生在席位 → 渲染 ×（规则与玩家对称）', () => {
  const { talent, c, pr } = setup();
  const intern = talent.find(p => p.archetypeId === 'sincere_beginner');
  intern.revealed = true; intern.state = '已入职'; intern.offer = { salary: 200 };
  Mindset.onJoin(c, intern);
  Project.assignSeat(c, talent, pr.tasks[0].id, 1, intern.id);
  const html = projectsPage();
  assert.match(html, /ptc-seat-box assigned is-intern/, '实习生席位已渲染');
  assert.equal(countRemove(html), 1, '实习生席位有 ×');
});

test('待验收 → 仍然渲染 ×（否则被占用却走不掉，形成死结）', () => {
  const { talent, c, pr } = setup();
  const t = pr.tasks[0];
  Project.assignSeat(c, talent, t.id, 1, 'player');
  t.status = '待验收';
  const html = projectsPage();
  assert.equal(countRemove(html), 1, '待验收时也能移出席位');
  // 与 activeTask 的口径对齐：待验收算占用
  const occupied = talent.length > 0 && Project.activeTask(c, 'player');
  assert.ok(occupied, '待验收任务确实占用玩家（activeTask 认它）');
});

test('已验收 → 不渲染 ×（已交付，无改人意义）', () => {
  const { talent, c, pr } = setup();
  const t = pr.tasks[0];
  Project.assignSeat(c, talent, t.id, 1, 'player');
  t.status = '已验收';
  const html = projectsPage();
  assert.equal(countRemove(html), 0, '已验收任务不提供移除入口');
  assert.match(html, /ptc-seat-box assigned is-player/, '但玩家席位本身仍然显示');
});

test('源码断言：玩家与实习生两个分支共用同一个 removable 判定', () => {
  assert.match(SRC, /const removable = unlocked && t\.status !== '已验收';/, '定义了 removable');
  const removableUses = (SRC.match(/\$\{removable \?/g) || []).length;
  assert.equal(removableUses, 2, '两个席位分支都用 removable（玩家 + 实习生），不得只改一边');
  assert.ok(!/\$\{running \?\s*`\s*<button class="seat-remove-btn"/.test(SRC), '不再用 running 控制 × （那会导致待验收死结）');
});
