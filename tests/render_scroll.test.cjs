// render() 局部滚动保持测试（headless）
// 背景：render() 用 innerHTML 整块重建页面，会把滚动容器（左侧项目任务池 .project-sidebar、
// 收件箱列表 .ibx-rows）的 scrollTop 归零 —— 表现为「点了左侧项目卡片就被弹回列表顶部」。
// 这里用一个「重建即归零」的假 DOM 复现真实行为，直接断言 render() 的保存/恢复是否正确。
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

// ---- 假 DOM：innerHTML 一赋值就把所有容器的 scrollTop 抹成 0（模拟整块重建）----
const scrolls = Object.create(null);
const KEEPABLE = ['.project-sidebar', '.project-nav-list', '.project-main-panel', '.ibx-rows'];
const appEl = {
  _html: '',
  get innerHTML() { return this._html; },
  set innerHTML(v) { this._html = v; for (const k of KEEPABLE) scrolls[k] = 0; }
};
const scrollBox = sel => ({
  get scrollTop() { return scrolls[sel] ?? 0; },
  set scrollTop(v) { scrolls[sel] = v; }
});

global.window = global;
global.addEventListener = () => {};
global.scrollTo = () => {};
global.requestAnimationFrame = fn => fn();          // 立即执行，保证 rAF 里的二次恢复也被覆盖
global.document = {
  addEventListener() {},
  getElementById(id) { return id === 'app' ? appEl : null; },
  querySelector(sel) { return KEEPABLE.includes(sel) ? scrollBox(sel) : null; }
};

const Pool = require('../dist/internPool.js');
// 与 index.html 保持一致：项目界面中的研发评审关卡依赖 Battle 全局。
require('../dist/battle.js'); require('../dist/project.js'); require('../dist/mindset.js'); require('../dist/spine.js');
const Career = require('../dist/career.js'); global.Career = Career;
// career-ui.js 提供 careerDate/topbarActions，project-ui.js 提供 memberGrowth，都需挂在全局
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../dist/career-ui.js'), 'utf8'));
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../dist/project-ui.js'), 'utf8'));
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../dist/app.js'), 'utf8'));

function boot(page) {
  const talent = Pool.buildTalentPool();
  const c = Career.init(talent);
  c.cash = 999999;
  global.people = talent;
  global.state = { career: c, page, lastGamePage: page };
  return { talent, c };
}

test('render 后保留左侧项目任务池的滚动位置（不再弹回顶部）', () => {
  boot('projects');
  render();
  scrolls['.project-sidebar'] = 320;
  render();
  assert.equal(scrolls['.project-sidebar'], 320, '点击后 render 不应把 .project-sidebar 弹回顶部');
});

test('render 后保留收件箱列表的滚动位置', () => {
  boot('messages');
  render();
  scrolls['.ibx-rows'] = 180;
  render();
  assert.equal(scrolls['.ibx-rows'], 180, '打开消息后 render 不应把 .ibx-rows 弹回顶部');
});

test('项目右侧框内操作后保留滚动位置', () => {
  boot('projects');
  render();
  scrolls['.project-main-panel'] = 640;
  render();
  assert.equal(scrolls['.project-main-panel'], 640, '席位、验收等操作触发 render 后不应回到右侧顶部');
});

test('项目左侧列表保留独立滚动位置', () => {
  boot('projects');
  render();
  scrolls['.project-nav-list'] = 210;
  render();
  assert.equal(scrolls['.project-nav-list'], 210);
});

test('render({resetScroll:true}) 明确要求重置时，才归零', () => {
  boot('projects');
  render();
  scrolls['.project-sidebar'] = 320;
  render({ resetScroll: true });
  assert.equal(scrolls['.project-sidebar'], 0, '显式重置时允许归零（用于切换渠道/筛选）');
});

test('原本就在顶部（scrollTop=0）时不写入残留值', () => {
  boot('projects');
  render();
  assert.equal(scrolls['.project-sidebar'], 0);
  render();
  assert.equal(scrolls['.project-sidebar'], 0, '顶部时保持顶部');
});

test('源码断言：保留列表覆盖项目双栏与收件箱，且顺序为「先记录、后重建、再恢复」', () => {
  const src = fs.readFileSync(path.join(__dirname, '../dist/app.js'), 'utf8');
  assert.match(src, /KEEP_SCROLL_SELECTORS\s*=\s*\['\.project-sidebar',\s*'\.project-nav-list',\s*'\.project-main-panel',\s*'\.ibx-rows'\]/, '项目双栏与收件箱滚动容器都要覆盖');
  const iCapture = src.indexOf('keptScrolls = options.resetScroll');
  const iRender = src.indexOf("document.getElementById('app').innerHTML=`<div class=\"layout\">");
  const iRestore = src.indexOf("for (const sel of Object.keys(keptScrolls))");
  assert.ok(iCapture > 0 && iRender > 0 && iRestore > 0, '三处代码都存在');
  assert.ok(iCapture < iRender, '必须先记录滚动位置，再重建 innerHTML');
  assert.ok(iRender < iRestore, '重建之后才能恢复');
});
