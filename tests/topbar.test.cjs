// 顶部栏状态区测试（headless）
// 覆盖：原「状态条 careerBar」迁入顶部栏右上角 —— 资金/在编概况 + 存档·团队与回复·结束当天按钮；
// 以及 main 区不再渲染独立状态条（源码级断言，防回归）。
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

global.window = global;
global.addEventListener = () => {};
global.document = { addEventListener() {}, getElementById() { return null; } };
const Pool = require('../dist/internPool.js');
require('../dist/project.js'); require('../dist/mindset.js'); require('../dist/spine.js');
const Career = require('../dist/career.js'); global.Career = Career;

global.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
global.heading = (t, s) => `<h1>${t}</h1><p>${s}</p>`;
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../dist/career-ui.js'), 'utf8'));

const APP_SRC = fs.readFileSync(path.join(__dirname, '../dist/app.js'), 'utf8');
const VISUAL_SRC = fs.readFileSync(path.join(__dirname, '../dist/visual-v2.css'), 'utf8');

function boot() {
  const people = Pool.buildTalentPool();
  const c = Career.init(people);
  c.cash = 16000;
  global.people = people;
  global.state = { career: c };
  return { people, c };
}

test('顶部栏状态区：现金 + 已承诺日薪 / 预算 · 团队人数', () => {
  const { people, c } = boot();
  const html = topbarActions();
  assert.match(html, /class="topbar-actions"/, '顶部栏状态容器');
  assert.match(html, /class="tb-cash"/, '资金区块');
  assert.ok(html.includes('¥16,000'), '显示现金余额');
  assert.match(html, /已承诺日薪/, '显示已承诺日薪');
  assert.ok(html.includes(`/ ¥${c.dailyCap}`), '显示日薪基准预算');
  assert.ok(html.includes(`团队 ${people.filter(Career.reserved).length} 人`), '显示团队人数');
});

test('顶部栏状态区：有未读消息时先引导阅读，清空后恢复结束当天', () => {
  const { c } = boot();
  const unreadHtml = topbarActions();
  assert.match(unreadHtml, /data-action="career-next-message"/, '有未读时优先阅读下一条');
  assert.ok(unreadHtml.includes('下一条 →'), '按钮文案说明下一步');
  Spine.markRead(c);
  const html = topbarActions();
  assert.match(html, /data-action="career-end"/, '保留结束当天入口');
  assert.match(html, /class="primary"[^>]*data-action="career-end"|data-action="career-end"[^>]*>结束当天/, '结束当天为主按钮');
  assert.ok(html.includes('结束当天 →'), '按钮文案');
  assert.equal(c.ap, 6, '渲染不消耗行动力');
});

test('顶部栏状态区：待回复决策变为红色紧急入口，已读后仍保留，回复后解除', () => {
  const { c } = boot();
  Spine.markRead(c);
  const msg = Spine.pushMsg(c, {
    from: 'boss', subject: '线上事故处置', text: '需要你立即拍板。',
    options: [{ label: '启动回滚', pressure: -1, reply: '先回滚。' }]
  });
  let html = topbarActions();
  assert.match(html, /class="primary tb-end urgent"/, '顶部按钮进入红色紧急状态');
  assert.match(html, /data-action="career-next-urgent"/, '点击跳转紧急事项');
  assert.match(html, /处理紧急事项/, '使用明确的处理文案');
  assert.match(html, /class="tb-urgent-icon">!/, '显示红色紧急图标');
  Spine.markRead(c, msg.id);
  html = topbarActions();
  assert.match(html, /career-next-urgent/, '只阅读未回复时仍保留入口');
  Spine.resolveDecision(c, msg.id, 0);
  html = topbarActions();
  assert.doesNotMatch(html, /career-next-urgent/, '回复后解除紧急入口');
});

test('结束当天：源码包含双重紧急拦截，不能通过旧弹窗绕过回复', () => {
  const src = fs.readFileSync(path.join(__dirname, '../dist/career-ui.js'), 'utf8');
  assert.match(src, /if\(a==='career-end'\)\{\s*const urgent=Spine\.pendingDecisions\(c\)/, '打开结束弹窗前拦截');
  assert.match(src, /if\(a==='career-next'\)\{\s*const urgent=Spine\.pendingDecisions\(c\)/, '确认进入下一天时再次拦截');
});

test('顶部栏状态区：只保留结束当天，不再放存档 / 团队按钮', () => {
  const html = topbarActions();
  assert.ok(!html.includes('view-saves'), '不渲染存档按钮');
  assert.ok(!html.includes('data-page="team"'), '不渲染团队与回复按钮');
  assert.ok(!html.includes('团队与回复'), '无团队与回复文案');
  assert.equal((html.match(/<button/g) || []).length, 1, '右上角只有一个按钮');
});

test('顶部栏状态区：超预算时红字预警与标签', () => {
  const { people, c } = boot();
  const p = people[0];
  p.state = '已发Offer'; p.offer = { salary: 500 };   // 制造已承诺日薪 500
  c.dailyCap = 100;                                   // 基准预算 100 → 超预算
  const html = topbarActions();
  assert.match(html, /budget-warning/, '超预算类名');
  assert.match(html, /class="budget-tag">超预算/, '超预算标签');
  assert.match(html, /salary-over/, '超出的日薪数字标红');
});

test('结束当天：模拟推进层逐条展示结算，并提供跳过与进入新一天操作', () => {
  const running = dayAdvanceMarkup({
    fromDay: 3, toDay: 4, cursor: 1,
    lines: ['上一工作日薪资支出 ¥240，余额 ¥9760。', 'HR 招募反馈：收到 4 份新简历。']
  });
  assert.match(running, /第 3 天[\s\S]*第 4 天/, '展示推进前后的工作日');
  assert.match(running, /正在结算/, '结算未完成时显示模拟状态');
  assert.match(running, /data-action="career-advance-skip"/, '可跳过逐条动画');
  assert.match(running, /资金/, '根据结算内容标注资金类别');
  const complete = dayAdvanceMarkup({fromDay: 3,toDay: 4,cursor:2,lines:['项目推进。','Offer 已接受。']});
  assert.match(complete, /新一天已就绪/, '结算完成后切换为完成状态');
  assert.match(complete, /data-action="career-advance-continue"/, '完成后可进入新一天');
});

test('侧栏顶部：品牌区已移除，改为工作日/日期块；顶部栏不再显示时间', () => {
  assert.ok(!/class="brand row"/.test(APP_SRC), '侧栏品牌区（燃烧吧！产品经理）已移除');
  assert.ok(!/brandtext/.test(APP_SRC), '不再渲染品牌文字块');
  assert.match(APP_SRC, /class="sidebar-day"/, '侧栏顶部改为工作日块');
  assert.match(APP_SRC, /<div class="sidebar-day"><div class="clock">/, '工作日块复用 clock 字号');
  const worldtime = APP_SRC.match(/<div class="row worldtime">([\s\S]*?)<\/div>/)[1];
  assert.ok(!/class="clock"/.test(worldtime), '顶部栏 worldtime 内不再有日期大字');
  assert.ok(!/距阶段期限/.test(worldtime), '顶部栏 worldtime 内不再有阶段期限');
  assert.match(worldtime, /class="sun"/, '顶部栏保留办公室氛围（太阳）');
  assert.match(VISUAL_SRC, /\.sidebar-day\{/, '侧栏工作日块有样式定义');
  assert.match(VISUAL_SRC, /@media\(max-width:800px\)\{[^]*?\.sidebar-day\{padding:0 0 10px/, '窄屏有降级（隐藏日期）');
});

test('侧栏宽度自洽：layout 左内距 = sidebar 宽度 = topbar 负左移', () => {
  const layout = VISUAL_SRC.match(/\.layout\{padding-left:(\d+)px\}/)[1];
  const sidebar = VISUAL_SRC.match(/\.sidebar\{width:(\d+)px;top:76px/)[1];
  const topbar = VISUAL_SRC.match(/\.topbar\{height:76px;margin-left:-(\d+)px/)[1];
  assert.equal(layout, sidebar, '侧栏占位与侧栏宽度必须一致');
  assert.equal(topbar, sidebar, '顶栏负左移量必须等于侧栏宽度');
  assert.ok(Number(sidebar) >= 176, `侧栏至少 176px 才能让「实习生招聘」单行显示，当前 ${sidebar}px`);
  const wide = VISUAL_SRC.match(/@media\(min-width:1600px\)\{\.layout\{padding-left:(\d+)px\}\.sidebar\{width:(\d+)px\}\.topbar\{margin-left:-(\d+)px\}/);
  assert.ok(wide, '存在 ≥1600px 的侧栏断点');
  assert.equal(wide[1], wide[2], '宽屏断点内 layout 与 sidebar 一致');
  assert.equal(wide[3], wide[2], '宽屏断点内 topbar 负左移一致');
});

test('源码断言：独立状态条已移除，改由顶部栏渲染', () => {
  assert.ok(!/careerBar\s*\(/.test(APP_SRC), 'app.js 不再调用 careerBar()');
  assert.match(APP_SRC, /\$\{topbarActions\(\)\}/, 'app.js 在顶部栏插入 topbarActions()');
  assert.ok(!/class="career-bar"/.test(APP_SRC), '不再渲染 .career-bar 区块');
});
