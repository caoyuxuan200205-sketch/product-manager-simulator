// 「脊柱」S1 端到端模拟测试（headless）
// 覆盖：init/ensure、每日 tick 压力与预警、离职上报、decision 盲选回复、按期达成、逾期/不达标失败、trust 崩盘、严重逾期、存档迁移、next 集成。
const test = require('node:test'), assert = require('node:assert/strict');
global.window = global;
const Pool = require('../dist/internPool.js');
require('../dist/project.js'); require('../dist/mindset.js'); require('../dist/spine.js');
const Career = require('../dist/career.js'); global.Career = Career;
const Spine = global.Spine, Mindset = global.Mindset, Project = global.Project;

function setup() { const people = Pool.buildTalentPool(); const c = Career.init(people); c.cash = 999999; return { people, c }; }
function join(c, people, p) {
  const sal = Math.min(600, Mindset.expectedSalary(p) + 20);
  p.revealed = true; p.state = '已面试'; p.offerRoll = 0.05;
  Career.send(c, people, p, sal); Career.next(c, people); Career.next(c, people);
  assert.equal(p.state, '已入职'); return p;
}
const byArch = (people, id) => people.find(p => p.archetypeId === id);
const mainOf = c => c.projects.find(p => p.kind === 'main');

test('init 建立 spine：阶段一 + 上级 + trust 60 + deadline=主线 dueDay', () => {
  const { c } = setup();
  assert.ok(c.spine && c.spine.boss);
  assert.equal(c.spine.boss.trust, 60);
  assert.equal(c.spine.stage.index, 1);
  assert.equal(c.spine.stage.status, '进行中');
  assert.equal(c.spine.stage.deadlineDay, mainOf(c).dueDay);
  assert.equal(c.spine.pressure, 20);
});

test('每日 tick：deadline 临近生成预警并推高压力', () => {
  const { people, c } = setup();
  c.day = c.spine.stage.deadlineDay - 1;   // 还剩 1 天
  const p0 = c.spine.pressure;
  Spine.tick(c, people);
  assert.ok(c.spine.messages.some(m => m.kind === 'alert'), '生成 deadline 预警');
  assert.ok(c.spine.pressure > p0, '临近 deadline 压力上升');
});

test('离职上报：trust 下降 + 生成待回复 decision', () => {
  const { people, c } = setup();
  const p = join(c, people, byArch(people, 'sincere_beginner'));
  const t0 = c.spine.boss.trust;
  const lines = Spine.onMemberLeft(c, p);
  assert.ok(c.spine.boss.trust < t0, 'trust 下降');
  assert.ok(c.spine.messages.some(m => m.kind === 'decision' && m.resolved === null), '生成 decision');
  assert.ok(Array.isArray(lines) && lines.length, '返回播报 lines');
});

test('decision 盲选回复：应用影响、记录实际变化、推送上级回复、防重复', () => {
  const { people, c } = setup();
  const p = join(c, people, byArch(people, 'sincere_beginner'));
  Spine.onMemberLeft(c, p);
  const msg = c.spine.messages.find(m => m.kind === 'decision' && m.resolved === null);
  const t0 = c.spine.boss.trust;
  Spine.resolveDecision(c, msg.id, 0);            // 如实复盘 trust+4
  assert.equal(msg.resolved, 0);
  assert.ok(msg.result && typeof msg.result.trust === 'number', '记录 clamp 后实际变化');
  assert.ok(c.spine.boss.trust > t0, 'trust 上升');
  assert.ok(c.spine.messages.some(m => m.kind === 'broadcast' && /风险同步|抓手/.test(m.text)), '推送上级回复气泡');
  assert.throws(() => Spine.resolveDecision(c, msg.id, 1), /没有待回复/, '重复回复被拦截');
});

test('主线按期高质量交付 → 进入绩效结算，并可推进下一阶段', () => {
  const { people, c } = setup();
  join(c, people, byArch(people, 'hidden_genius'));   // retained=1
  c.day = c.spine.stage.deadlineDay;                  // 按期
  Spine.onMainFinished(c, people, { kind: 'main', quality: 80, finishDay: c.day });
  assert.equal(c.spine.ended, null, '结项后先等待玩家查看绩效结算');
  assert.equal(c.spine.stage.status, '待结算');
  assert.ok(c.spine.stage.review?.pending, '生成阶段绩效单');
  assert.ok(c.spine.messages.some(m => m.subject.includes('阶段绩效结算')), '上级发送结算通知');
  const result = Spine.chooseStageReward(c, people, 'continue');
  assert.equal(result.next, 'stage2');
  assert.equal(c.spine.stage.index, 2, '确认结算后才进入第二阶段');
});

test('主线逾期交付 → C 级结算并进入整改期', () => {
  const { people, c } = setup();
  join(c, people, byArch(people, 'hidden_genius'));
  c.day = c.spine.stage.deadlineDay + 3;
  Spine.onMainFinished(c, people, { kind: 'main', quality: 80, finishDay: c.day });
  assert.equal(c.spine.ended, null);
  assert.equal(c.spine.stage.review?.grade, 'C');
  const result = Spine.chooseStageReward(c, people, 'continue');
  assert.equal(result.next, 'recovery');
  assert.equal(c.spine.stage.objective.mainProjectKind, 'main_recovery');
});

test('交付但在职不足 minRetained → C 级结算并进入整改期（M1 离职接进后果）', () => {
  const { people, c } = setup();                 // 无人入职 retained=0
  c.day = 5;
  Spine.onMainFinished(c, people, { kind: 'main', quality: 80, finishDay: 5 });
  assert.equal(c.spine.stage.review?.grade, 'C');
  Spine.chooseStageReward(c, people, 'continue');
  assert.equal(c.spine.stage.objective.mainProjectKind, 'main_recovery');
});

test('旧档整改已结项但残留失败标记时恢复结算入口并可进入 V1.0', () => {
  const { people, c } = setup();
  join(c, people, byArch(people, 'hidden_genius'));
  const recovery=Project.startRequired(c,people,'main_recovery');
  c.spine.stage={index:1,name:'阶段一 · 绩效整改',productId:c.product?.id||recovery.productId,status:'失败',startDay:c.day,deadlineDay:recovery.dueDay,memberBaseline:{},objective:{mainProjectKind:'main_recovery',minQuality:60,minRetained:1}};
  recovery.settled=true;recovery.quality=89;recovery.finishDay=recovery.dueDay;recovery.reward=745;
  c.spine.ended='失败';c.spine.endedDetail='旧版本残留';

  Spine.ensure(c,people);
  assert.equal(c.spine.ended,null,'已通过的整改交付覆盖旧失败断点');
  assert.equal(c.spine.stage.status,'待结算');
  assert.equal(c.spine.stage.review?.pending,true);
  assert.equal(c.spine.stage.review?.recoveryPassed,true);
  const result=Spine.chooseStageReward(c,people,'continue');
  assert.equal(result.next,'stage2');
  assert.equal(c.spine.stage.objective.mainProjectKind,'main2');
});

test('trust 崩盘（≤15）→ tick 判负', () => {
  const { people, c } = setup();
  c.spine.boss.trust = 15;
  Spine.tick(c, people);
  assert.equal(c.spine.ended, '失败');
});

test('严重逾期（>deadline+5）仍未结项 → tick 判负', () => {
  const { people, c } = setup();
  c.day = c.spine.stage.deadlineDay + 6;
  Spine.tick(c, people);
  assert.equal(c.spine.ended, '失败');
  assert.ok(c.spine.messages.some(m => m.text.includes('盘子')), '上级放弃播报');
});

test('存档迁移：旧档无 spine 被 ensure 补齐并随存档往返', () => {
  const { people, c } = setup();
  join(c, people, byArch(people, 'hidden_genius'));
  delete c.spine;
  Spine.ensure(c, people);
  assert.ok(c.spine && c.spine.boss.trust >= 0, 'ensure 补齐 spine');
  const mem = new Map(), storage = { setItem: (k, v) => mem.set(k, v), getItem: k => mem.get(k) || null };
  Career.save(storage, 1, { career: c, playerName: '测试', chats: {}, notes: {}, ratings: {} }, people);
  const copy = Career.load(storage, 1);
  assert.ok(copy.state.career.spine, 'spine 随存档载入');
});

test('Career.next 集成：连续结算 spine.tick 并入每日 lines 不报错', () => {
  const { people, c } = setup();
  join(c, people, byArch(people, 'sincere_beginner'));
  for (let i = 0; i < 6; i++) Career.next(c, people);
  assert.ok(typeof c.spine.pressure === 'number' && c.spine.pressure >= 0 && c.spine.pressure <= 100);
  assert.ok(Array.isArray(c.spine.messages));
  assert.ok(c.spine.stage.deadlineDay === mainOf(c).dueDay);
});

test('数据面板联动：里程碑、下滑异常、差评风暴和爆款好评均能触发上级反馈', () => {
  const { c } = setup();
  c.product = { name: '测试助手' };
  const startCount = c.spine.messages.length;
  const startTrust = c.spine.boss.trust;

  Spine.onMilestone(c, { label: '累计用户突破 500', tier: 2, value: 500 });
  assert.ok(c.spine.messages.some(m => m.subject.includes('累计用户突破 500')));
  assert.ok(c.spine.boss.trust > startTrust);

  Spine.onDataAnomaly(c, 'dau_decline', 'DAU 连续 3 天下滑');
  assert.ok(c.spine.messages.some(m => m.kind === 'decision' && m.subject.includes('日活连续下滑')));

  Spine.onDataAnomaly(c, 'backlash', '社交媒体出现负面讨论');
  assert.ok(c.spine.messages.some(m => m.kind === 'alert' && m.subject === '用户负面舆情预警'));

  Spine.onViralEvent(c);
  assert.ok(c.spine.messages.some(m => m.subject.includes('被用户自发安利了')));
  assert.ok(c.spine.messages.length >= startCount + 4);
});
