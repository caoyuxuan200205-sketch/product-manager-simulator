// 团队页渲染冒烟测试（headless）
// 覆盖：空态卡片网格必须铺满整行（与下方「工作日记录」面板同宽）——靠 .grid-empty 收敛为单列；
// 有人时网格恢复多列；CSS 里确实存在 .team-grid.grid-empty 规则。
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

global.window = global;
global.addEventListener = () => {};
global.document = { addEventListener() {}, getElementById() { return null; } };
const Pool = require('../dist/internPool.js');
require('../dist/project.js'); require('../dist/mindset.js'); require('../dist/spine.js');
const Career = require('../dist/career.js'); global.Career = Career;
const Mindset = global.Mindset;

global.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
global.heading = (t, s) => `<h1>${t}</h1><p>${s}</p>`;
global.avatar = () => '<span class="avatar"></span>';       // app.js 顶层 const，需 shim
global.memberGrowth = () => '';                            // project-ui.js，本次不关心
global.I = () => '';
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../dist/career-ui.js'), 'utf8'));

const CSS = fs.readFileSync(path.join(__dirname, '../dist/career.css'), 'utf8');
const count = (html, needle) => html.split(needle).length - 1;

function boot() {
  const people = Pool.buildTalentPool();
  const c = Career.init(people);
  c.cash = 999999;
  global.people = people;
  global.state = { career: c };
  return { people, c };
}

test('团队页空态：两个卡片网格都收敛为单列（与工作日记录同宽）', () => {
  boot();
  const html = teamPage();
  assert.equal(count(html, 'class="team-grid grid-empty"'), 2, '已入职与待回复两个空网格都带 grid-empty');
  assert.equal(count(html, 'class="team-grid"'), 0, '空态下不存在不带修饰类的 team-grid');
  assert.match(html, /还没有成员入职/, '保留空态文案');
  assert.match(html, /暂无待处理 Offer/, '保留空态文案');
});

test('团队页空态宽度：grid-empty 规则存在且为单列', () => {
  assert.match(CSS, /\.team-grid\.grid-empty\{grid-template-columns:1fr\}/, '空网格收敛为 1fr 单列');
  assert.match(CSS, /\.team-grid\{display:grid;grid-template-columns:repeat\(auto-fill,minmax\(220px,260px\)\)/, '正常网格仍为多列自适应');
  assert.match(CSS, /\.team-grid>\.empty\{grid-column:1\/-1\}/, '空态面板跨满所有列');
});

test('团队页有人时：网格恢复多列（不带 grid-empty）', () => {
  const { people, c } = boot();
  const p = people.find(x => x.archetypeId === 'sincere_beginner');
  p.revealed = true; p.state = '已面试'; p.offerRoll = 0.05;
  Career.send(c, people, p, Math.min(600, Mindset.expectedSalary(p) + 20));
  Career.next(c, people); Career.next(c, people);
  assert.equal(p.state, '已入职');
  const html = teamPage();
  assert.equal(count(html, 'team-grid grid-empty'), 1, '只剩「待回复与待入职」仍为空');
  assert.match(html, /class="team-grid"/, '「已入职」网格恢复为默认多列');
  assert.match(html, /team-card/, '渲染成员卡');
});
