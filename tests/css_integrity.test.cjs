// CSS 完整性测试（headless）
// 为什么需要：CSS 少一个 } 不会报错，但会让「该规则之后的所有规则」静默失效。
// project.css 曾因 .ptc-owner-wrap{ 未闭合，连累后面 1000+ 行（含右侧项目面板全部 .puh-* / .ptc-seats-*）全部不生效，
// 表现是「界面很丑」，排查成本极高。这里用括号配平 + 关键选择器存在性把它挡住。
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');

const DIST = path.join(__dirname, '../dist');
const CSS_FILES = fs.readdirSync(DIST).filter(f => f.endsWith('.css'));
const read = f => fs.readFileSync(path.join(DIST, f), 'utf8');

test('所有 CSS 文件大括号配平（少一个 } 会静默废掉后续全部规则）', () => {
  assert.ok(CSS_FILES.length >= 5, '至少能扫到 5 个样式文件');
  for (const f of CSS_FILES) {
    const src = read(f).replace(/\/\*[\s\S]*?\*\//g, '');   // 去掉注释再数
    let depth = 0, firstBad = -1;
    for (let i = 0; i < src.length; i++) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}') { depth--; if (depth < 0 && firstBad < 0) firstBad = i; }
    }
    assert.equal(depth, 0, `${f} 大括号不配平：结束时 depth=${depth}（多余 ${depth} 个 {）`);
    assert.equal(firstBad, -1, `${f} 出现多余的 }`);
  }
});

// 逐字符扫描：合法 CSS 里「选择器块」的祖先必须全是 at-rule（@media/@keyframes…）。
// 若某选择器的祖先里出现了普通规则块（false），说明前面漏了 }。
function nestingErrors(file) {
  const src = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
  const stack = [];
  const errors = [];
  let buf = '', line = 1;
  for (const ch of src) {
    if (ch === '\n') line++;
    if (ch === '{') {
      const header = buf.trim();
      const isAtRule = header.startsWith('@');
      if (!isAtRule && stack.includes(false)) errors.push({ line, header });
      stack.push(isAtRule);
      buf = '';
    } else if (ch === '}') {
      stack.pop();
      buf = '';
    } else buf += ch;
  }
  return errors;
}

test('规则内部不应再出现选择器（未闭合规则的典型症状）', () => {
  for (const f of CSS_FILES) {
    const errs = nestingErrors(f);
    assert.equal(errs.length, 0,
      `${f} 有 ${errs.length} 处疑似漏了 }：` + errs.slice(0, 3).map(e => `第 ${e.line} 行「${e.header}」`).join('；'));
  }
});

test('项目页右侧面板的关键选择器确实存在（防止「写了但没生效」）', () => {
  const p = read('project.css');
  const required = [
    '.puh-specs-grid',      // 4 项规格网格（曾整段失效）
    '.puh-spec-item',
    '.puh-tasks-box',
    '.puh-task-row',
    '.puh-launch-btn',
    '.ptc-seats-container', // 三席位协同区（曾整段失效）
    '.ptc-seat-box',
    '.ptc-actions',
    '.project-unstarted-hero',
    '.project-main-panel',
    '.project-nav-card'
  ];
  for (const sel of required) {
    const re = new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*\\{');
    assert.match(p, re, `project.css 缺少 ${sel} 规则`);
  }
});

test('项目页用到的项目相关 class 都能在样式里找到规则（防止「只写了标记没样式」）', () => {
  const js = fs.readFileSync(path.join(DIST, 'project-ui.js'), 'utf8');
  const allCss = CSS_FILES.map(read).join('\n');
  const classes = new Set();
  for (const m of js.matchAll(/class="([^"$]*)"/g)) {
    for (const cls of m[1].split(/\s+/)) {
      if (/^(puh|ptc|pnc|pdh|psh|puh|proj|project)-[a-z0-9-]+$/.test(cls)) classes.add(cls);
    }
  }
  assert.ok(classes.size >= 25, `至少应扫到 25 个项目相关 class，实际 ${classes.size}`);
  const missing = [...classes].filter(cls => !new RegExp('\\.' + cls.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\w-])').test(allCss));
  assert.equal(missing.length, 0, '以下 class 在任意 CSS 中都没有规则（说明样式丢失或漏写）：' + missing.join(', '));
});
