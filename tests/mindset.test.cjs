// 「人的下游」M1 端到端模拟测试（headless，不依赖 DOM）
// 覆盖：入职锚定、士气/忠诚漂移、摸鱼、实习期到期、镀金党秋招违约、离职结算与任务释放、加薪/谈心干预、存档迁移、next 集成。
const test = require('node:test'), assert = require('node:assert/strict');
global.window = global;
const Pool = require('../dist/internPool.js');
require('../dist/project.js');            // 挂 global.Project
require('../dist/mindset.js');            // 挂 global.Mindset
const Career = require('../dist/career.js');
global.Career = Career;                    // career.js 在 node 下只 module.exports，手动补 root.Career
const Mindset = global.Mindset, Project = global.Project;

function setup() { const people = Pool.buildTalentPool(); const c = Career.init(people); c.cash = 999999; return { people, c }; }
// 走完整流程让成员入职：Offer 薪资必须 ≥ 期望才会被直接接受（低于期望会计价/拒绝）
function join(c, people, p) {
  const salary = Math.min(600, Mindset.expectedSalary(p) + 20);
  p.revealed = true; p.state = '已面试'; p.offerRoll = 0.05;
  Career.send(c, people, p, salary);
  Career.next(c, people);            // → 待入职
  Career.next(c, people);            // → 已入职（触发 onJoin）
  assert.equal(p.state, '已入职', '成员应已入职');
  return p;
}
const byArch = (people, id) => people.find(p => p.archetypeId === id);

test('入职锚定：onJoin 写入合法区间，薪资匹配度影响起点士气', () => {
  const { people, c } = setup();
  const p = byArch(people, 'sincere_beginner');
  p.state = '已入职';
  const exp = Mindset.expectedSalary(p);
  p.offer = { salary: Math.round(exp * 1.15) }; Mindset.onJoin(c, p);
  const hi = p.mindset.morale;
  assert.ok(hi >= 20 && hi <= 95, 'morale 在 [20,95]');
  assert.ok(p.mindset.loyalty >= 10 && p.mindset.loyalty <= 90, 'loyalty 在 [10,90]');
  assert.equal(p.mindset.workedDays, 0);
  assert.equal(p.mindset.flags.noticeGiven, false);
  p.offer = { salary: Math.round(exp * 0.8) }; Mindset.onJoin(c, p);
  assert.ok(p.mindset.morale < hi, '压价入职起点士气更低');
});

test('完整流程入职后 mindset 就绪', () => {
  const { people, c } = setup();
  const p = join(c, people, byArch(people, 'hidden_genius'));
  assert.ok(p.mindset && typeof p.mindset.morale === 'number');
  assert.equal(p.mindset.workedDays, 0);
});

test('士气向稳定性基线漂移，workedDays 递增', () => {
  const { people, c } = setup();
  const p = join(c, people, byArch(people, 'hidden_genius')); // stability 90
  p.archetype.stability = 90;                      // 消除 randomInt(-6, 6) 浮动
  p.offer = { salary: Mindset.expectedSalary(p) }; // 平价薪资，隔离薪资溢价影响
  p.mindset.morale = 90;
  const before = p.mindset.morale;
  const lines = Mindset.tick(c, people);
  assert.ok(Array.isArray(lines));
  assert.equal(p.mindset.workedDays, 1);
  assert.ok(p.mindset.morale <= before + 0.001, '不会无因由超过基线上涨');
});

test('摸鱼：低士气成员当日 slacking=true（隔离随机漂移，重钉士气）', () => {
  const { people, c } = setup();
  const p = join(c, people, byArch(people, 'overachiever'));
  p.archetype.stability = 95;        // 基线高 → 抑制离职判定，专注摸鱼
  p.mindset.loyalty = 99;
  let slacked = false;
  for (let i = 0; i < 6 && !slacked; i++) { p.mindset.morale = 0; Mindset.tick(c, people); slacked = p.mindset.slacking; c.day++; }
  assert.ok(slacked, '极低士气下应触发摸鱼');
});

test('实习期到期：有限月数 term 到期进入挽留窗口并播报', () => {
  const { people, c } = setup();
  const p = join(c, people, byArch(people, 'sincere_beginner'));
  p.term = '2 个月'; p.mindset.loyalty = 99; p.mindset.morale = 80;
  assert.equal(Mindset.termWorkdays(p), 42);
  p.mindset.workedDays = 42;
  const lines = Mindset.tick(c, people);
  assert.ok(p.mindset.flags.noticeGiven, '到期进入挽留窗口');
  assert.ok(lines.some(l => l.includes('实习期')), '播报含“实习期”');
  let resolved = false;
  for (let i = 0; i < 5 && !resolved; i++) { c.day++; Mindset.tick(c, people); if (p.state === '已离职' || !p.mindset.flags.noticeGiven) resolved = true; }
  assert.ok(resolved, '窗口结束必有去留结果');
});

test('镀金党秋招违约：达阈值后跑路，占用任务被释放', () => {
  const { people, c } = setup();
  const p = join(c, people, byArch(people, 'gold_plated_hopper')); // stability 30
  Project.ensure(c, people); Project.assign(c, people, 'research', p.id);
  const task = c.project.tasks.find(t => t.id === 'research');
  assert.equal(task.owner, p.id);
  p.mindset.workedDays = Mindset.AUTUMN_MIN + 8;
  p.mindset.loyalty = 5; p.mindset.morale = 20;
  let noticed = false;
  for (let i = 0; i < 10 && p.state !== '已离职'; i++) { c.day++; const l = Mindset.tick(c, people); if (p.mindset.flags.noticeGiven) noticed = true; }
  assert.ok(noticed, '应触发离职挽留窗口');
  assert.equal(p.state, '已离职', '低忠诚镀金党最终跑路');
  assert.equal(task.owner, null, '离职后任务 owner 被释放');
  assert.ok(p.leaveReason && p.leaveReason.length, '记录离职原因');
});

test('谈心/加薪干预：提升士气忠诚，加薪改日薪并扣除现金', () => {
  const { people, c } = setup();
  const p = join(c, people, byArch(people, 'rebel_geek'));
  p.mindset.morale = 30; p.mindset.loyalty = 30; c.ap = 6;
  const m0 = p.mindset.morale;
  const talkLine = Mindset.talk(c, p);
  assert.ok(p.mindset.morale > m0, '谈心提升士气');
  assert.match(talkLine, /士气 \d+ → \d+/, '反馈显示 clamp 后实际变化值');
  assert.throws(() => Mindset.talk(c, p), /谈过心/, '同日重复谈心被拦截');

  const cash0 = c.cash, sal0 = p.offer.salary;
  const raiseLine = Mindset.raise(c, p, sal0 + 50);
  assert.equal(p.offer.salary, sal0 + 50, '日薪上调');
  assert.equal(c.cash, cash0 - 100, '一次性补发 (50×2) 扣现金');
  assert.match(raiseLine, /士气/, '加薪反馈含士气变化');
  assert.throws(() => Mindset.raise(c, p, sal0), /需为/, '新日薪须高于当前');
  c.ap = 0; const cash1=c.cash;Mindset.raise(c,p,p.offer.salary+10);assert.equal(c.cash,cash1-20,'当前玩法不消耗行动力，仍扣除实际补发费用');
});

test('存档迁移：缺 mindset 的旧档成员被 ensure 补齐并随存档往返', () => {
  const { people, c } = setup();
  const p = join(c, people, byArch(people, 'hidden_genius'));
  const morale0 = p.mindset.morale;
  delete p.mindset;
  Mindset.ensure(c, people);
  assert.ok(p.mindset && typeof p.mindset.morale === 'number', 'ensure 补齐 mindset');

  const mem = new Map(), storage = { setItem: (k, v) => mem.set(k, v), getItem: k => mem.get(k) || null };
  const state = { career: c, playerName: '测试', chats: {}, notes: {}, ratings: {} };
  Career.save(storage, 1, state, people);
  const copy = Career.load(storage, 1);
  assert.ok(copy.people[p.id].mindset, 'mindset 随存档保存并载入');
  assert.equal(copy.people[p.id].mindset.morale, morale0);
});

test('Career.next 集成：完整链路不报错，离职者不再计薪', () => {
  const { people, c } = setup();
  const a = join(c, people, byArch(people, 'sincere_beginner'));
  const wage = a.offer.salary;
  const cash0 = c.cash;
  Career.next(c, people);
  assert.equal(c.cash, cash0 - wage, '按已入职成员计薪');
  a.state = '已离职';
  const cash1 = c.cash;
  Career.next(c, people);
  assert.equal(c.cash, cash1, '离职者不再计薪');
});

/* ==================== P4：经济循环中期通胀对冲 ==================== */

test('P4 市场行情：入职锚定，满月重估上涨且封顶 600，能力成长加速行情', () => {
  const { people, c } = setup();
  const p = join(c, people, byArch(people, 'hidden_genius'));
  const anchor = p.mindset.market;
  assert.equal(anchor, Mindset.expectedSalary(p), '入职时锚定 = 期望薪资');
  assert.equal(p.mindset.abilityAtHire > 0, true, '记录入职时能力均值');

  // 未满一个月：行情不动
  c.day += 20; Mindset.tick(c, people);
  assert.equal(p.mindset.market, anchor, '不足 21 个工作日不重估');

  // 满一个月：自然通胀 3% 起步
  c.day += 1;
  const lines = Mindset.tick(c, people);
  assert.ok(p.mindset.market > anchor, `满月重估上涨：${anchor} → ${p.mindset.market}`);
  assert.ok(lines.some(l => l.includes('市场行情上涨')), '播报行情上涨');
  assert.ok(p.mindset.market <= 600, '行情封顶 600');

  // 能力成长传导：能力大涨后下一轮重估涨幅更大
  const prev = p.mindset.market;
  p.mindset.marketDay = c.day - 21;              // 强制下一轮可重估（注意 0 会被 || 短路）
  for (const k of ['product', 'ai', 'data', 'execution']) p.archetype.realAbilities[k] = (p.archetype.realAbilities[k] || 0) + 30;
  c.day += 21; Mindset.tick(c, people);
  const natural = prev * 1.03;
  assert.ok(p.mindset.market > Math.round(natural), `成长联动行情 > 自然通胀（${p.mindset.market} > ${Math.round(natural)}）`);
});

test('P4 行情驱动士气：薪资低于上涨后的行情 → 士气流失并触发提薪申请', () => {
  const { people, c } = setup();
  const p = join(c, people, byArch(people, 'sincere_beginner'));
  p.archetype.stability = 90;                    // 隔离稳定性漂移
  p.mindset.morale = 70; p.mindset.loyalty = 80;
  p.mindset.market = Math.min(600, p.offer.salary + 80);  // 行情显著高于薪资
  p.mindset.marketDay = c.day;                   // 本月内不再重估，隔离变量
  const before = p.mindset.morale;
  Mindset.tick(c, people);
  assert.ok(p.mindset.morale < before, '低于行情 → 士气流失');

  // 长期低于行情 + 士气低 → 提薪申请（B4 判定切换到动态行情）
  require('../dist/spine.js');
  c.day += 10;                                   // 满足距上次调薪 ≥10 天
  p.mindset.morale = 35; p.mindset.lastRaiseDay = c.day - 10; p.mindset._raiseRequested = undefined;
  Mindset.tick(c, people);
  assert.equal(p.mindset._raiseRequested, true, '按动态行情触发提薪申请');
});

test('P4 运营成本：按昨日 DAU 结算，多产品去重、上限 350，随工资一并扣除', () => {
  const { people, c } = setup();
  const p = join(c, people, byArch(people, 'sincere_beginner'));
  const wage = p.offer.salary, cash0 = c.cash;
  // 未上线产品：零运营成本
  assert.equal(Career.opsCost(c), 0, '无上线产品 → ops=0');

  // 上线产品：昨日 DAU 200 → 运营 100；同对象在 products 与 product 双引用不双计
  const base = { audience: { name: '学生' }, job: { name: '查资料' }, topic: { name: '论文' } };
  c.product = { id: 'p1', ...base, latestLaunch: { users: 100 }, dailyStats: [{ day: c.day - 1, dau: 200 }] };
  c.products = [c.product, { id: 'p2', ...base, latestLaunch: { users: 50 }, dailyStats: [{ day: c.day - 1, dau: 700 }] }];
  assert.equal(Career.opsCost(c), 100 + 350, 'DAU 200→100 + DAU 700→封顶 350，双引用去重');

  // 今日记录不计（结算昨天的用量：从后往前取最后一条昨日及以前的记录）
  c.products[1].dailyStats.push({ day: c.day, dau: 9999 });
  assert.equal(Career.opsCost(c), 100 + 350, '当日新增记录不计入今日结算');

  const cash1 = c.cash;
  const lines = Career.next(c, people);
  assert.equal(c.cash, cash1 - wage - 450, 'next 扣除 薪资+运营');
  assert.ok(lines.some(l => l.includes('运营 ¥450')), '播报含运营支出明细');
});

test('P4 通胀对冲总账：动态行情下 6 个月工资支出显著高于静态期望', () => {
  const { people, c } = setup();
  const p = join(c, people, byArch(people, 'hidden_genius'));
  const pay = p.offer.salary;
  // 动态行情：每 21 天重估，6 个月（126 工作日）
  for (let d = 0; d < 126; d++) { c.day++; Mindset.tick(c, people); p.mindset.morale = Math.max(p.mindset.morale, 60); }
  const market6m = p.mindset.market;
  // 静态对照组：期望薪资永不重估
  assert.ok(market6m > Mindset.expectedSalary(p), `行情随时间上涨（${Mindset.expectedSalary(p)} → ${market6m}），压薪的月度士气代价持续存在`);
  assert.ok(market6m <= 600, '封顶可控，不破坏后期预算');
});
