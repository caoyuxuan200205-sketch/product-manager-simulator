// 「开始面试」按钮状态测试（headless）
// 覆盖：候选人处于 已发Offer/议价中/待入职/已入职/已拒绝/已撤回 等状态时，
// 面板要给出「为什么不能面试」的具体原因，按钮变成禁用的状态标签，而不是点完只弹一句
// 笼统的「当前状态不能开始面试。」。
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

global.window = global;
global.addEventListener = () => {};
global.requestAnimationFrame = fn => fn();
global.scrollTo = () => {};
const scrolls = Object.create(null);
const KEEPABLE = ['.project-sidebar', '.ibx-rows'];
const appEl = { _html: '', get innerHTML() { return this._html; }, set innerHTML(v) { this._html = v; } };
global.document = {
  addEventListener() {}, getElementById: id => (id === 'app' ? appEl : null),
  querySelector: sel => (KEEPABLE.includes(sel) ? { get scrollTop() { return scrolls[sel] ?? 0; }, set scrollTop(v) { scrolls[sel] = v; } } : null)
};

const Pool = require('../dist/internPool.js');
require('../dist/project.js'); require('../dist/mindset.js'); require('../dist/spine.js');
const Career = require('../dist/career.js'); global.Career = Career;
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../dist/career-ui.js'), 'utf8'));
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../dist/project-ui.js'), 'utf8'));
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../dist/app.js'), 'utf8'));

const APP_SRC = fs.readFileSync(path.join(__dirname, '../dist/app.js'), 'utf8');

function person(state, revealed = true) {
  return { id: 7, name: '林一', revealed, state, intro: '我是林一。', chats: [] };
}

test('canInterview：只有 待面试/已面试/人才池 这三种状态可面试', () => {
  for (const s of ['待面试', '已面试', '人才池']) assert.equal(canInterview(person(s)), true, s + ' 可面试');
  for (const s of ['已发Offer', '议价中', '待入职', '已入职', '已拒绝', '已撤回']) assert.equal(canInterview(person(s)), false, s + ' 不可面试');
  assert.equal(canInterview(person('待面试', false)), false, '未推荐（revealed=false）不可面试');
});

test('interviewBlockReason：每种状态都给具体原因，不再是笼统一句话', () => {
  const expect = {
    '已发Offer': /等 TA 工作日回复|撤回/,
    '议价中': /议价|接受|撤回/,
    '待入职': /入职/,
    '已入职': /团队成员|团队页/,
    '已拒绝': /拒绝/,
    '已撤回': /撤回/
  };
  for (const [state, re] of Object.entries(expect)) {
    const msg = interviewBlockReason(person(state));
    assert.match(msg, re, state + ' 的原因应具体：' + msg);
  }
  assert.match(interviewBlockReason(person('待面试', false)), /还没通过渠道推荐/, '未推荐时提示先去招募');
});

test('interviewPanel：不可面试时按钮变成禁用的状态标签，副标题写明原因', () => {
  const p = person('已发Offer');
  state.career = { day: 1, ap: 6, cash: 10000, company: { name: '向光科技' } };
  const html = interviewPanel(p);
  assert.match(html, /<button class="soft" disabled title="[^"]*">等待回复<\/button>/, '按钮变成禁用的「等待回复」');
  assert.ok(!/data-action="start"/.test(html), '不再渲染可点击的开始面试按钮');
  assert.match(html, /已发出 Offer/, '副标题给出原因');
});

test('interviewPanel：可面试时正常渲染「开始面试」按钮', () => {
  const html = interviewPanel(person('待面试'));
  assert.match(html, /data-action="start"/, '渲染开始面试');
  assert.match(html, /面试对话已就绪/, '副标题为就绪提示');
});

test('源码断言：笼统提示已移除，改走 interviewBlockReason', () => {
  assert.ok(!APP_SRC.includes('当前状态不能开始面试。'), '不再出现笼统提示');
  assert.ok(!APP_SRC.includes('Offer 已发出，请等待候选人回复。'), '删掉了永远走不到的旧分支');
  assert.match(APP_SRC, /if\(!canInterview\(p\)\)\{toast\(interviewBlockReason\(p\)\);return;\}/, 'start 走具体原因');
});
