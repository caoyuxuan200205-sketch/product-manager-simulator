// 项目结项入账测试（headless）
// 覆盖核心经济：结项收入是否真实计入 c.cash、金额公式、逾期折扣、
// 主线/支线一致、顶栏同步、存档往返、参与成员成长档案、以及「重复结项不能重复发钱」。
// 注意 Project.finish 的签名是 finish(c, people) —— 第二个参数是人才池，不是项目对象。
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

global.window = global;
global.addEventListener = () => {};
global.document = { addEventListener() {}, getElementById: () => null, querySelector: () => null };
const Pool = require('../dist/internPool.js');
require('../dist/project.js'); require('../dist/mindset.js'); require('../dist/spine.js');
const Career = require('../dist/career.js'); global.Career = Career;
const Project = global.Project;
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../dist/career-ui.js'), 'utf8'));

function boot(kind) {
  const people = Pool.buildTalentPool();
  const c = Career.init(people);
  global.people = people;
  global.state = { career: c, page: 'projects' };
  if (kind === 'main') {
    const pr = c.projects.find(p => p.kind === 'main');
    c.project = pr;
    return { people, c, pr };
  }
  Project.start(c, people, kind);
  const pr = c.projects.find(p => p.kind === kind);
  c.project = pr;
  return { people, c, pr };
}
const clearTasks = (pr, q) => pr.tasks.forEach(t => { t.status = '已验收'; t.finalQuality = q; t.participants = []; });

test('支线结项：收入按公式真实计入现金（base + 平均质量 × rate）', () => {
  const { people, c, pr } = boot('feedback');
  const spec = Project.catalog.feedback;          // base 800 / rate 15
  clearTasks(pr, 80);
  const before = c.cash;
  Project.finish(c, people);
  const expect = spec.base + 80 * spec.rate;      // 800 + 1200 = 2000
  assert.equal(c.cash - before, expect, `现金应增加 ¥${expect}`);
  assert.equal(pr.reward, expect, '结项档案记录同一金额');
  assert.equal(pr.quality, 80, '记录结项质量');
  assert.ok(c.events[0].lines[0].includes('到账 ¥' + expect), '工作日记录播报到账');
});

test('逾期结项：按 75% 折算后入账', () => {
  const { people, c, pr } = boot('metrics');
  const spec = Project.catalog.metrics;           // base 1400 / rate 25
  clearTasks(pr, 90);
  c.day = pr.dueDay + 1;                          // 逾期
  const before = c.cash;
  Project.finish(c, people);
  const expect = Math.round((spec.base + 90 * spec.rate) * 0.75);
  assert.equal(c.cash - before, expect, `逾期应到账 ¥${expect}（已扣 25%）`);
});

test('主线结项同样真实入账', () => {
  const { people, c, pr } = boot('main');
  const spec = Project.catalog.main;              // base 3500 / rate 60
  clearTasks(pr, 70);
  const before = c.cash;
  Project.finish(c, people);
  const expect = spec.base + 70 * spec.rate;
  assert.equal(c.cash - before, expect, `主线应到账 ¥${expect}`);
});

test('自定义产品：立项会改写主线名称与任务，结项会生成用户上线结果', () => {
  const { people, c, pr } = boot('main');
  const product = Project.createProduct(c, people, {
    name: 'FollowUp', category: 'work', audience: 'sales', job: 'followup', scope: 'focus'
  });
  assert.equal(product.name, 'FollowUp');
  assert.match(pr.name, /FollowUp.*MVP 内测/, '主线显示玩家命名的产品');
  assert.match(pr.tasks[0].name, /一线销售访谈/, '研究任务随目标用户变化');
  clearTasks(pr, 86);
  Project.finish(c, people);
  assert.equal(c.product.status, 'MVP 已上线');
  assert.equal(c.product.analyticsNewBadge, true, '上线当天立即显示数据页 NEW 徽标');
  assert.ok(pr.launch, '结项保留上线报告');
  assert.ok(pr.launch.users > 0 && pr.launch.activation > 0, '报告带真实用户与激活结果');
  assert.equal(pr.launch.feedback.length, 3, '包含三条用户反馈');
  const gated = global.Spine.chooseStageReward(c, people, 'continue');
  assert.equal(gated.requiresIteration, true, '阶段二前必须把用户反馈转化为迭代判断');
  const iteration = Project.chooseIteration(c, 'satisfaction');
  assert.equal(iteration.name, '提升结果可靠性');
  const v1 = Project.startRequired(c, people, 'main2');
  assert.match(v1.tasks.map(t => t.name).join(' '), /AI 结果可靠性优化/, '迭代选择改写 V1.0 的交付任务');
});

test('自定义产品：一级方向必须落到具体二级选题，并影响调研任务', () => {
  const { people, c, pr } = boot('main');
  const product = Project.createProduct(c, people, {
    name: '展语', category: 'guide', topic: 'museum_guide', audience: 'visitor', job: 'guide', scope: 'focus'
  });
  assert.equal(product.category.name, 'AI 智慧讲解');
  assert.equal(product.topic.name, '博物馆 AI 智慧讲解');
  assert.match(pr.tasks[0].name, /博物馆 AI 智慧讲解/, '调研任务应使用具体选题，而不只显示抽象方向');
});

test('结项后顶栏现金同步显示新总额', () => {
  const { people, c } = boot('automation');
  clearTasks(c.project, 60);
  Project.finish(c, people);
  const bar = topbarActions();
  assert.ok(bar.includes('¥' + c.cash.toLocaleString()), '顶栏显示结项后的现金');
});

test('结项金额随存档往返，不会丢也不会重复加', () => {
  const { people, c } = boot('feedback');
  clearTasks(c.project, 80);
  Project.finish(c, people);
  const settled = c.cash;
  const mem = new Map(), storage = { setItem: (k, v) => mem.set(k, v), getItem: k => mem.get(k) || null };
  Career.save(storage, 1, { career: c, playerName: '测试', chats: {}, notes: {}, ratings: {} }, people);
  const copy = Career.load(storage, 1);
  assert.equal(copy.state.career.cash, settled, '读档后余额不变');
});

test('结项会为参与成员记下能力成长档案（pr.growth）', () => {
  const { people, c, pr } = boot('feedback');
  const p = people.find(x => x.archetypeId === 'sincere_beginner');
  p.revealed = true; p.state = '已入职'; p.offer = { salary: 200 };
  global.Mindset.onJoin(c, p);
  clearTasks(pr, 80);
  pr.tasks[0].participants = [p.id];              // 让这位成员参与过第一个任务
  pr.baseline[p.id] = Project.average(p.archetype.realAbilities);  // 正常由 assignSeat 锚定，这里手工补
  Project.finish(c, people);
  assert.equal(pr.growth.length, 1, '参与成员进成长档案');
  assert.equal(pr.growth[0].name, p.name);
  assert.equal(typeof pr.growth[0].before, 'number', '锚定了复盘前的能力');
  assert.ok(pr.growth[0].after >= pr.growth[0].before, '复盘后能力不低于复盘前');
});

test('重复结项被拦截，且不会二次发钱', () => {
  const { people, c } = boot('feedback');
  clearTasks(c.project, 80);
  Project.finish(c, people);
  const after = c.cash;
  assert.throws(() => Project.finish(c, people), /全部任务验收后才能结项/, '已结项的项目不能再结');
  assert.equal(c.cash, after, '现金不再增加（防重复发钱）');
});

test('未全部验收时不能结项，现金不变', () => {
  const { people, c } = boot('feedback');
  c.project.tasks[0].status = '已验收'; c.project.tasks[0].finalQuality = 80;
  c.project.tasks[1].status = '进行中';
  const before = c.cash;
  assert.throws(() => Project.finish(c, people), /全部任务验收后才能结项/);
  assert.equal(c.cash, before, '拦截时现金不变');
});
