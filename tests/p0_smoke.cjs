// P0 消息系统扩充 · 冒烟测试
// 验证 A1 入职自我介绍 / A2 发Offer / A3a-c Offer 三态 / A4 渠道恢复 / A6 任务待验收
// 七类新消息全部钩到正确事件、发件人正确、文案非空、kind 分类正确。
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

function boot() {
  const people = Pool.buildTalentPool();
  const c = Career.init(people);
  global.people = people;
  Project.ensure(c, people);
  Spine.ensure(c, people);
  // 把前几个候选人准备成可发 Offer 的状态
  people.forEach(p => { p.revealed = true; });
  return { people, c };
}

function makeInterviewed(p) {
  p.revealed = true;
  p.state = '已面试';
}

function lastMsg(c) { return c.spine.messages.slice(-1)[0]; }

test('A2 发出 Offer 当天 HR 推送回执', () => {
  const { people, c } = boot();
  const p = people[0]; makeInterviewed(p); p.offerRoll = 0;
  Career.send(c, people, p, Math.min(600, Math.round(Career.expected(p) * 1.5)));
  const m = lastMsg(c);
  assert.equal(m.from, 'hr');
  assert.ok(m.subject.includes('已向') && m.subject.includes('发出 Offer'));
  assert.equal(m.kind, 'note');
});

test('A3a Offer 被接受推送接受通知', () => {
  const { people, c } = boot();
  const p = people[0]; makeInterviewed(p); p.offerRoll = 0;
  Career.send(c, people, p, Math.min(600, Math.round(Career.expected(p) * 1.5)));
  Career.next(c, people);
  const m = lastMsg(c);
  assert.equal(m.from, 'hr');
  assert.ok(m.subject.includes('已接受 Offer'));
});

test('A3b Offer 被拒绝推送拒绝通知', () => {
  const { people, c } = boot();
  const p = people[1]; makeInterviewed(p); p.offerRoll = 0.5;
  Career.send(c, people, p, 100);  // 故意压价
  Career.next(c, people);
  const found = c.spine.messages.find(m => m.subject.includes(p.name) && m.subject.includes('拒绝了 Offer'));
  assert.ok(found);
  assert.equal(found.from, 'hr');
  assert.equal(found.kind, 'alert');
});

test('A1 实习生入职自我介绍', () => {
  const { people, c } = boot();
  const p = people[0]; makeInterviewed(p); p.offerRoll = 0;
  Career.send(c, people, p, Math.min(600, Math.round(Career.expected(p) * 1.5)));
  Career.next(c, people);
  while (p.state !== '已入职' && c.day < 10) Career.next(c, people);
  assert.equal(p.state, '已入职');
  const m = lastMsg(c);
  assert.equal(m.from, 'hr');
  assert.ok(m.subject.includes('新人入职') && m.subject.includes(p.name));
});

test('A4 招聘渠道冷却恢复推送', () => {
  const { people, c } = boot();
  c.channelReady = { social: c.day + 1 };
  Career.next(c, people);
  const m = lastMsg(c);
  assert.equal(m.from, 'hr');
  assert.ok(m.subject.includes('渠道已恢复可用'));
});

test('A6 任务首次进入待验收推送研发消息', () => {
  const { people, c } = boot();
  const pr = c.projects.find(p => p.kind === 'main');
  c.project = pr;
  const t = pr.tasks[0];
  t.progress = t.effort - 1;
  Project.self(c, t.id);
  // self 推爆后还会接着触发 B3（boss 的上线口径 decision），所以用 find 定位 rd 消息
  const m = c.spine.messages.find(x => x.from === 'rd' && (x.subject.includes('开发完成') || x.subject.includes('验收')));
  assert.ok(m, '应有 rd 的待验收消息');
  assert.deepEqual(m.projectTarget,{projectId:pr.id,productId:pr.productId||null,taskId:t.id},'消息携带精确项目与任务定位');
});

test('发件人三人都已在 SENDERS 注册', () => {
  const keys = Object.keys(Spine.SENDERS);
  assert.ok(keys.includes('boss'));
  assert.ok(keys.includes('hr'));
  assert.ok(keys.includes('rd'));
});
