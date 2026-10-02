// P1 消息系统扩充 · 冒烟测试
// 验证 A5 接项目PRD质疑 / A7 待验收逾期催办 / A8 摸鱼通报 / A9 高质量正反馈
// B3 主线首次待验收上线口径 / B4 涨薪申请 / B5 首支线技术债 / B6 团队满3人定位
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

global.window = global;
global.addEventListener = () => {};
global.document = { addEventListener() {}, getElementById: () => null, querySelector: () => null };

const Pool = require('../dist/internPool.js');
require('../dist/project.js'); require('../dist/mindset.js'); require('../dist/spine.js');
const Career = require('../dist/career.js'); global.Career = Career;
const Project = global.Project;
const Spine = global.Spine;
const Mindset = global.Mindset;

function boot() {
  const people = Pool.buildTalentPool();
  const c = Career.init(people);
  global.people = people;
  people.forEach(p => { p.revealed = true; });
  Project.ensure(c, people);
  Spine.ensure(c, people);
  Mindset.ensure(c, people);
  return { people, c };
}

function makeInterviewed(p) { p.revealed = true; p.state = '已面试'; }

function lastMsg(c) { return c.spine.messages.slice(-1)[0]; }
function findMsg(c, substr) { return c.spine.messages.find(m => m.subject.includes(substr)); }

// 让某个候选人快速入职的辅助（按期望薪资上浮 50% 发 Offer，确保被接受）
function hire(c, people, idx, salary) {
  const p = people[idx]; makeInterviewed(p); p.offerRoll = 0;
  const s = salary || Math.min(600, Math.round(Career.expected(p) * 1.5));
  Career.send(c, people, p, s);
  Career.next(c, people); // 接受
  while (p.state !== '已入职' && c.day < 15) Career.next(c, people);
}

test('A5 接取项目后研发发 PRD 质疑', () => {
  const { people, c } = boot();
  Project.start(c, people, 'feedback');
  const m = c.spine.messages.find(x => x.from === 'rd' && x.subject.includes('需求评审') && x.subject.includes('PRD'));
  assert.ok(m, '应有一条 from=rd 的 PRD 评审消息');
});

test('A7 待验收逾期 2 天催办', () => {
  const { people, c } = boot();
  const pr = c.projects.find(p => p.kind === 'main');
  c.project = pr;
  const t = pr.tasks[0];
  // 推爆让任务进入待验收
  t.progress = t.effort - 1;
  Project.self(c, t.id);
  // 记录的 _readySinceDay 应该是当天
  const readyDay = t._readySinceDay;
  assert.ok(readyDay != null);
  // tick 在 c.day++ 之前执行：第3次结算的 tick 里 c.day - readyDay === 2
  Career.next(c, people);
  Career.next(c, people);
  Career.next(c, people);
  const m = c.spine.messages.find(x => x.from === 'rd' && x.subject.includes('压了两天'));
  assert.ok(m, '逾期 2 天应有一条催办消息');
});

test('A8 成员首次摸鱼通报（研发发的）', () => {
  const { people, c } = boot();
  hire(c, people, 0); // 按期望上浮入职
  const p = people[0];
  // 压低薪资 + 强制低士气跑足够多天（摸鱼概率触发，士气20 → 50%/天）
  if (p.offer) p.offer.salary = 100;
  for (let i = 0; i < 20 && !findMsg(c, '产出有点飘'); i++) {
    if (p.mindset) p.mindset.morale = 20;
    Mindset.tick(c, people);
  }
  const m = findMsg(c, '产出有点飘');
  assert.ok(m, '首次摸鱼应有研发通报');
  assert.equal(m.from, 'rd');
});

test('A9 主线质量≥85 上级正反馈', () => {
  const { people, c } = boot();
  const pr = c.projects.find(p => p.kind === 'main');
  c.project = pr;
  // 全部任务验收
  pr.tasks.forEach(t => { t.status = '已验收'; t.finalQuality = 90; });
  Project.finish(c, people);
  const m = c.spine.messages.find(x => x.from === 'boss' && x.subject.includes('颗粒度不错'));
  assert.ok(m, '质量 85+ 应有上级正反馈');
});

test('B3 主线首次待验收 → 上级问上线口径（decision）', () => {
  const { people, c } = boot();
  const pr = c.projects.find(p => p.kind === 'main');
  c.project = pr;
  const t = pr.tasks[0];
  t.progress = t.effort - 1;
  Project.self(c, t.id);
  const m = c.spine.messages.find(x => x.kind === 'decision' && x.subject.includes('上线口径'));
  assert.ok(m, '主线首次待验收应有上线口径 decision');
});

test('B4 涨薪申请自动触发', () => {
  const { people, c } = boot();
  hire(c, people, 1); // 按期望上浮入职
  const p = people[1];
  if (p.offer) p.offer.salary = 100; // 压低薪资触发低士气
  if (p.mindset) {
    p.mindset.morale = 30;
    p.mindset.lastRaiseDay = c.day - 11;
  }
  Mindset.tick(c, people);
  const m = c.spine.messages.find(x => x.kind === 'decision' && x.subject.includes('调薪申请'));
  assert.ok(m, '薪资偏低+士气低应触发涨薪 decision');
});

test('B5 首支线完成 → 技术债优先级 decision', () => {
  const { people, c } = boot();
  // 接一个支线并完成
  Project.start(c, people, 'feedback');
  const pr = c.projects.find(p => p.kind === 'feedback');
  c.project = pr;
  pr.tasks.forEach(t => { t.status = '已验收'; t.finalQuality = 75; });
  Project.finish(c, people);
  const m = c.spine.messages.find(x => x.kind === 'decision' && x.subject.includes('技术债'));
  assert.ok(m, '首个支线完成应有技术债 decision');
});

test('B6 团队满 3 人 → 团队定位 decision', () => {
  const { people, c } = boot();
  hire(c, people, 0);
  hire(c, people, 1);
  hire(c, people, 2); // 第三人入职触发
  const cnt = people.filter(p => p.state === '已入职').length;
  assert.ok(cnt >= 3);
  const m = c.spine.messages.find(x => x.kind === 'decision' && x.subject.includes('team') && x.subject.includes('定位'));
  assert.ok(m, '团队满 3 人应有定位 decision');
});
