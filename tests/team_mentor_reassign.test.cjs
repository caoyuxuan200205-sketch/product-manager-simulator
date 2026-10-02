const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

global.window = global;
global.addEventListener = () => {};
global.document = { addEventListener() {}, getElementById() { return null; } };

const Pool = require('../dist/internPool.js');
require('../dist/project.js');
require('../dist/mindset.js');
require('../dist/spine.js');
const Career = require('../dist/career.js');
global.Career = Career;
const Mindset = global.Mindset;
const Project = global.Project;

global.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
global.heading = (t, s) => `<h1>${t}</h1><p>${s}</p>`;
global.avatar = () => '<span class="avatar"></span>';
global.I = () => '';
global.toast = () => {};
global.modal = (t, b, f, opts) => { global._lastModal = { t, b, f, opts }; };

vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../dist/project-ui.js'), 'utf8'));
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../dist/career-ui.js'), 'utf8'));

function setupTeam() {
  const people = Pool.buildTalentPool();
  const c = Career.init(people);
  c.cash = 999999;
  c.ap = 6;
  global.people = people;
  global.state = { career: c };

  // 找两个测试成员：一个高能力、一个低能力
  const members = people.filter(p => p.state === '待面试');
  members.sort((a, b) => Project.average(b.archetype.realAbilities) - Project.average(a.archetype.realAbilities));

  const senior = members[0]; // 高 CA
  const junior = members[members.length - 1]; // 低 CA

  senior.revealed = true; senior.state = '已入职'; senior.joinedDay = 1;
  junior.revealed = true; junior.state = '已入职'; junior.joinedDay = 1;
  Mindset.onJoin(c, senior);
  Mindset.onJoin(c, junior);
  Project.ensure(c, people);

  return { c, people, senior, junior };
}

test('导师系统：成功结对与数值收益', () => {
  const { c, people, senior, junior } = setupTeam();
  const initialAp = c.ap;
  const seniorLoyalty = senior.mindset.loyalty;
  const juniorMorale = junior.mindset.morale;

  const result = Mindset.assignMentor(c, people, junior.id, senior.id);
  assert.match(result, /已为.*安排导师/);
  assert.equal(junior.mindset.mentorId, senior.id, '学员正确记录导师 ID');
  assert.ok(senior.mindset.mentees.includes(junior.id), '导师列表中包含该学员');
  assert.equal(c.ap, initialAp - 1, '消耗 1 点行动力');
  assert.ok(junior.mindset.morale > juniorMorale, '学员士气获得提升');
  assert.ok(senior.mindset.loyalty > seniorLoyalty, '导师忠诚度获得提升');
});

test('导师系统：非法指派约束（自身/能力不足/循环结对/带教满额）', () => {
  const { c, people, senior, junior } = setupTeam();

  // 1. 不能指定自己
  assert.throws(() => Mindset.assignMentor(c, people, senior.id, senior.id), /不能指定自己/);

  // 2. 综合能力未及学员不能当导师
  assert.throws(() => Mindset.assignMentor(c, people, senior.id, junior.id), /综合能力未及学员/);

  // 结对 junior -> senior
  Mindset.assignMentor(c, people, junior.id, senior.id);

  // 3. 不能互为导师
  assert.throws(() => Mindset.assignMentor(c, people, senior.id, junior.id), /不能互为导师|综合能力未及/);

  // 4. 满额约束（最多 2 人）
  const otherJunior = people.find(p => p.state === '待面试' && p.id !== senior.id && p.id !== junior.id);
  otherJunior.revealed = true; otherJunior.state = '已入职'; Mindset.onJoin(c, otherJunior);
  Mindset.assignMentor(c, people, otherJunior.id, senior.id);

  const thirdJunior = people.find(p => p.state === '待面试' && p.id !== senior.id && p.id !== junior.id && p.id !== otherJunior.id);
  thirdJunior.revealed = true; thirdJunior.state = '已入职'; Mindset.onJoin(c, thirdJunior);
  assert.throws(() => Mindset.assignMentor(c, people, thirdJunior.id, senior.id), /已带教 2 位学员/);
});

test('导师系统：解除导师与离职清理', () => {
  const { c, people, senior, junior } = setupTeam();
  Mindset.assignMentor(c, people, junior.id, senior.id);

  // 解除
  Mindset.removeMentor(c, people, junior.id);
  assert.equal(junior.mindset.mentorId, null, '导师已清空');
  assert.ok(!senior.mindset.mentees.includes(junior.id), '导师学员列表已移除');

  // 重新结对后导师离职
  Mindset.assignMentor(c, people, junior.id, senior.id);
  Mindset.leave(c, senior, '离职测试');
  assert.equal(junior.mindset.mentorId, null, '导师离职后学员关系自动解除');
});

test('导师系统：每日带教技能点传授与加速', () => {
  const { c, people, senior, junior } = setupTeam();
  Mindset.assignMentor(c, people, junior.id, senior.id);

  // 模拟每日 tick
  const initialXpTotal = Object.values(junior.development.xp).reduce((a, b) => a + b, 0);
  Mindset.tick(c, people);
  const afterXpTotal = Object.values(junior.development.xp).reduce((a, b) => a + b, 0);
  assert.ok(afterXpTotal >= initialXpTotal + 0.5, '学员在每日 tick 中获得导师言传身教技能经验');
});

test('调岗系统：从空闲上岗到任务指派', () => {
  const { c, people, junior } = setupTeam();
  // 建立一个产品和项目
  c.products = [{ id: 'p1', name: 'AI产品', status: '进行中' }];
  c.product = c.products[0];
  const pr = {
    id: 'proj1', name: 'MVP项目', productId: 'p1', kind: 'mvp', settled: false,
    tasks: [{
      id: 'task_1', name: '核心功能开发', track: 'product', effort: 100, progress: 0, status: '未开始',
      weights: { product: 0.5, execution: 0.5 },
      seats: [
        { id: 1, unlocked: true, assignee: null },
        { id: 2, unlocked: false, assignee: null },
        { id: 3, unlocked: false, assignee: null }
      ],
      participants: []
    }]
  };
  c.projects = [pr];

  const initialAp = c.ap;
  // 调岗指派
  const res = Project.reassign(c, people, junior.id, 'task_1');
  assert.match(res, /已成功将.*调岗至/);
  assert.equal(pr.tasks[0].seats[0].assignee, junior.id, '成功安排进任务席位');
  assert.equal(pr.tasks[0].status, '进行中', '任务状态转为进行中');
  assert.equal(c.ap, initialAp - 1, '消耗 1 点行动力');

  // 下岗移出
  const unres = Project.unassign(c, people, junior.id);
  assert.match(unres, /转为空闲/);
  assert.equal(pr.tasks[0].seats[0].assignee, null, '席位被清空');
});

test('调岗系统：跨任务无缝平移（自动释放旧任务席位）', () => {
  const { c, people, junior } = setupTeam();
  const pr = {
    id: 'proj1', name: '测试项目', productId: 'p1', kind: 'mvp', settled: false,
    tasks: [
      {
        id: 't1', name: '任务A', track: 'product', effort: 100, progress: 0, status: '进行中',
        weights: { product: 1 },
        seats: [
          { id: 1, unlocked: true, assignee: junior.id },
          { id: 2, unlocked: false, assignee: null },
          { id: 3, unlocked: false, assignee: null }
        ],
        participants: [junior.id]
      },
      {
        id: 't2', name: '任务B', track: 'execution', effort: 100, progress: 0, status: '未开始',
        weights: { execution: 1 },
        seats: [
          { id: 1, unlocked: true, assignee: null },
          { id: 2, unlocked: false, assignee: null },
          { id: 3, unlocked: false, assignee: null }
        ],
        participants: []
      }
    ]
  };
  c.projects = [pr];

  // 从任务 A 调动至任务 B
  Project.reassign(c, people, junior.id, 't2');
  assert.equal(pr.tasks[0].seats[0].assignee, null, '旧任务席位已自动清空');
  assert.equal(pr.tasks[1].seats[0].assignee, junior.id, '新任务席位已占有');
  assert.equal(pr.tasks[1].status, '进行中', '新任务进入进行中');
});

test('UI 表现：memberGrowth 展示任务匹配度、建议调岗及导师操作', () => {
  const { c, people, senior, junior } = setupTeam();
  // 1. 空闲态
  const idleHtml = memberGrowth(junior);
  assert.match(idleHtml, /空闲待分配/, '空闲态文案');
  assert.match(idleHtml, /data-action="career-reassign-open"/, '上岗按钮');
  assert.match(idleHtml, /data-action="career-mentor-open"/, '安排导师按钮');

  // 2. 匹配度偏低时展示「建议调岗」
  const pr = {
    id: 'proj1', name: '测试项目', productId: 'p1', kind: 'mvp', settled: false,
    tasks: [{
      id: 't_hard', name: '超难算法任务', track: 'ai', effort: 100, progress: 0, status: '进行中',
      weights: { ai: 1.0 }, // 假设 junior 的 ai 极低
      seats: [
        { id: 1, unlocked: true, assignee: junior.id },
        { id: 2, unlocked: false, assignee: null },
        { id: 3, unlocked: false, assignee: null }
      ],
      participants: [junior.id]
    }]
  };
  c.projects = [pr];
  junior.archetype.realAbilities.ai = 10; // 极低能力以触发 < 45 分

  const busyHtml = memberGrowth(junior);
  assert.match(busyHtml, /建议调岗/, '匹配偏低时醒目展示建议调岗提示');
  assert.match(busyHtml, /调岗/, '展示调岗按钮');

  // 3. 安排导师后展示导师姓名
  Mindset.assignMentor(c, people, junior.id, senior.id);
  const mentorHtml = memberGrowth(junior);
  assert.match(mentorHtml, new RegExp(`导师：.*${senior.name}`), '卡片显示当前导师');
  assert.match(mentorHtml, /更换/, '卡片显示更换/管理导师按钮');
});
