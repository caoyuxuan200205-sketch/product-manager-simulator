const test = require('node:test');
const assert = require('node:assert/strict');

global.window = global;
const Pool = require('../dist/internPool.js');
require('../dist/project.js');
require('../dist/mindset.js');
const Career = require('../dist/career.js');
global.Career = Career;

const Project = global.Project;
const Mindset = global.Mindset;

function setup() {
  const people = Pool.buildTalentPool();
  const c = Career.init(people);
  c.cash = 999999;
  c.ap = 6;
  return { people, c };
}

function hireOne(c, people) {
  const p = people.find(x => x.archetypeId === 'hidden_genius');
  p.state = '已入职';
  p.offer = { salary: 150 };
  Mindset.onJoin(c, p);
  return p;
}

test('每个任务拥有 3 个席位，初始仅解锁第 1 席位', () => {
  const { people, c } = setup();
  Project.ensure(c, people);
  const t = c.project.tasks[0];
  assert.ok(Array.isArray(t.seats), 't.seats 应该存在');
  assert.equal(t.seats.length, 3, '应有 3 个席位');
  assert.equal(t.seats[0].unlocked, true, '席位 1 初始已解锁');
  assert.equal(t.seats[1].unlocked, false, '席位 2 初始锁定');
  assert.equal(t.seats[2].unlocked, false, '席位 3 初始锁定');
});

test('支持指派 PM 自己入座，并可消耗行动力解锁第 2 席位', () => {
  const { people, c } = setup();
  Project.ensure(c, people);
  const t = c.project.tasks[0];

  // 指派 PM 自己入座席位 1
  Project.assignSeat(c, people, t.id, 1, 'player');
  assert.equal(t.seats[0].assignee, 'player');
  assert.equal(t.status, '进行中');

  // 解锁席位 2
  const prevAp = c.ap;
  Project.unlockSeat(c, t.id, 2);
  assert.equal(t.seats[1].unlocked, true, '席位 2 应已解锁');
  assert.equal(c.ap, prevAp - 1, '解锁席位消耗 1 点行动力');

  // 解除席位 1 指派
  Project.unassignSeat(c, people, t.id, 1);
  assert.equal(t.seats[0].assignee, null, '席位 1 应该已清空');
});

test('多任务并行：PM 坐镇任务一，实习生坐镇任务二，每轮两任务同时推进', () => {
  const { people, c } = setup();
  Project.ensure(c, people);
  const p = hireOne(c, people);

  const t1 = c.project.tasks.find(x => x.id === 'research'); // 任务一
  const t2 = c.project.tasks.find(x => x.id === 'analysis'); // 任务二 (无前置依赖，可并行)

  // PM 指派到任务一
  Project.assignSeat(c, people, t1.id, 1, 'player');

  // 实习生指派到任务二
  Project.assignSeat(c, people, t2.id, 1, p.id);

  assert.equal(t1.status, '进行中');
  assert.equal(t2.status, '进行中');

  const p1Before = t1.progress;
  const p2Before = t2.progress;

  // 结算一轮
  const lines = Project.tick(c, people);

  assert.ok(t1.progress > p1Before, '任务一应推进进度');
  assert.ok(t2.progress > p2Before, '任务二应推进进度');
  assert.ok(lines.some(l => l.includes('你（PM 亲自推进）')), '应播报 PM 推进日志');
  assert.ok(lines.some(l => l.includes(p.name)), '应播报实习生推进日志');
});
