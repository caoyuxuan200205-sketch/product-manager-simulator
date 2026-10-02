/**
 * tests/analytics.test.cjs
 * 数据运营面板引擎测试
 */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const Pool = require('../dist/internPool.js');
const Career = require('../dist/career.js');

// 加载模块
const src = p => fs.readFileSync(path.join(__dirname, '..', 'dist', p), 'utf8');
const vm = require('vm');
const ctx = { globalThis: {}, module: {}, console };
ctx.window = ctx.globalThis;
ctx.globalThis.Prestige = require('../dist/prestige.js');
vm.runInNewContext(src('analytics.js'), ctx);
const Analytics = ctx.globalThis.Analytics;

function makeLaunch(overrides = {}) {
  return {
    day: 10, version: 'MVP 内测', users: 260,
    activation: 70, retention: 45, satisfaction: 75,
    ...overrides
  };
}

function makeCareer(overrides = {}) {
  return {
    day: 12,
    product: {
      name: '测试助手',
      latestLaunch: makeLaunch(),
      category: { id: 'efficiency' },
      audience: { id: 'young', name: '年轻职场人' },
      job: { id: 'knowledge', name: '找对信息' },
      ...overrides
    }
  };
}

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log(`  ✅ ${name}`); }
  catch (e) { failed++; console.log(`  ❌ ${name}: ${e.message}`); }
}

console.log('analytics.test.cjs');

// 1. ensure 幂等初始化
test('ensure 幂等初始化：新档补齐字段', () => {
  const c = makeCareer();
  Analytics.ensure(c);
  assert.ok(Array.isArray(c.product.dailyStats));
  assert.ok(typeof c.product.milestones === 'object');
  assert.ok(Array.isArray(c.product.voices));
  assert.ok(Array.isArray(c.product.voiceEvents));
  // 重复调用不报错
  Analytics.ensure(c);
  assert.ok(true);
});

// 2. tick 每日推数
test('tick 每日推数：调用一次后 dailyStats 增一条', () => {
  const c = makeCareer();
  Analytics.ensure(c);
  const before = c.product.dailyStats.length;
  const lines = Analytics.tick(c);
  assert.strictEqual(c.product.dailyStats.length, before + 1);
  const latest = c.product.dailyStats[c.product.dailyStats.length - 1];
  assert.strictEqual(latest.day, 12);
  assert.ok(latest.newUsers > 0);
  assert.ok(latest.totalUsers > 260);
  assert.ok(lines.length > 0); // 至少有简报
});

// 3. tick 幂等
test('tick 幂等：同一天重复调用不重复推数', () => {
  const c = makeCareer();
  Analytics.ensure(c);
  Analytics.tick(c);
  const count1 = c.product.dailyStats.length;
  Analytics.tick(c);
  assert.strictEqual(c.product.dailyStats.length, count1);
});

// 4. 高质量产品日增更高
test('高 activation/satisfaction 产品日增 > 低质量产品', () => {
  const cHigh = makeCareer();
  cHigh.product.latestLaunch = makeLaunch({ activation: 90, satisfaction: 90 });
  Analytics.ensure(cHigh);
  Analytics.tick(cHigh);

  const cLow = makeCareer();
  cLow.product.latestLaunch = makeLaunch({ activation: 30, satisfaction: 30 });
  Analytics.ensure(cLow);
  Analytics.tick(cLow);

  assert.ok(cHigh.product.dailyStats[0].newUsers > cLow.product.dailyStats[0].newUsers,
    `high=${cHigh.product.dailyStats[0].newUsers} should > low=${cLow.product.dailyStats[0].newUsers}`);
});

// 5. DAU 与 retention 正相关
test('高 retention 产品 DAU 比例更高', () => {
  const cHigh = makeCareer();
  cHigh.product.latestLaunch = makeLaunch({ retention: 80 });
  Analytics.ensure(cHigh);
  Analytics.tick(cHigh);

  const cLow = makeCareer();
  cLow.product.latestLaunch = makeLaunch({ retention: 20 });
  Analytics.ensure(cLow);
  Analytics.tick(cLow);

  const ratioHigh = cHigh.product.dailyStats[0].dau / cHigh.product.dailyStats[0].totalUsers;
  const ratioLow = cLow.product.dailyStats[0].dau / cLow.product.dailyStats[0].totalUsers;
  assert.ok(ratioHigh > ratioLow, `high ratio=${ratioHigh} should > low ratio=${ratioLow}`);
});

// 6. 里程碑触发
test('里程碑触发：totalUsers >= 100 时标记 users_100', () => {
  const c = makeCareer();
  c.product.latestLaunch = makeLaunch({ users: 95, activation: 90, satisfaction: 90 });
  c.day = 11;
  Analytics.ensure(c);
  Analytics.tick(c);
  // 95 + 新增应该超过 100
  assert.ok(c.product.dailyStats[0].totalUsers >= 100, `total=${c.product.dailyStats[0].totalUsers}`);
  assert.ok(c.product.milestones.users_100, 'users_100 milestone should be set');
  assert.strictEqual(c.product.milestones.users_100.day, 11);
  assert.ok(c.prestige.score > 0, '真实里程碑同步增加行业声望');
  assert.ok(c.prestige.history.some(x => x.id.includes('users_100')), '声望流水记录对应里程碑');
});

// 7. 里程碑不重复触发
test('里程碑不重复触发：连续 tick 只标记一次', () => {
  const c = makeCareer();
  c.product.latestLaunch = makeLaunch({ users: 95, activation: 90, satisfaction: 90 });
  c.day = 11;
  Analytics.ensure(c);
  Analytics.tick(c);
  const ms1 = { ...c.product.milestones.users_100 };
  c.day = 12;
  Analytics.tick(c);
  assert.strictEqual(c.product.milestones.users_100.day, ms1.day);
  assert.strictEqual(c.product.milestones.users_100.value, ms1.value);
});

// 8. 用户声音生成
test('tick 后 voices 数组增加 1-2 条', () => {
  const c = makeCareer();
  Analytics.ensure(c);
  Analytics.tick(c);
  assert.ok(c.product.voices.length >= 1, `voices=${c.product.voices.length}`);
  assert.ok(c.product.voices.length <= 2);
  assert.ok(c.product.voices[0].text.length > 0);
  assert.ok(['positive', 'neutral', 'negative'].includes(c.product.voices[0].sentiment));
});

// 9. 声音情感分布：高满意度正向居多（统计 30 天）
test('高满意度产品正向评价占比更高', () => {
  const c = makeCareer();
  c.product.latestLaunch = makeLaunch({ satisfaction: 85 });
  Analytics.ensure(c);
  for (let d = 11; d <= 40; d++) {
    c.day = d;
    Analytics.tick(c);
  }
  const positive = c.product.voices.filter(v => v.sentiment === 'positive' && !v.isEvent).length;
  const total = c.product.voices.filter(v => !v.isEvent).length;
  assert.ok(positive / total > 0.4, `positive ratio=${(positive/total).toFixed(2)} should > 0.4`);
});

// 10. Backfill：旧档补算
test('backfill：旧档 latestLaunch 存在但 dailyStats 为空时补算', () => {
  const c = makeCareer();
  c.day = 20; // 上线于第 10 天，当前第 20 天，应补算 9 天
  Analytics.ensure(c);
  // ensure 会自动 backfill
  assert.strictEqual(c.product.dailyStats.length, 9, `backfilled ${c.product.dailyStats.length} days`);
  assert.ok(c.product.voices.length >= 9, '补算应同时生成历史用户声音');
  assert.ok(c.product.milestones.users_100, '补算应在真实达成日标记里程碑');
  // 数据应递增
  for (let i = 1; i < c.product.dailyStats.length; i++) {
    assert.ok(c.product.dailyStats[i].totalUsers >= c.product.dailyStats[i - 1].totalUsers);
  }
});

// 11. seededRandom 确定性
test('seededRandom 同一 seed 返回相同值', () => {
  const a = Analytics.seededRandom(42);
  const b = Analytics.seededRandom(42);
  assert.strictEqual(a, b);
  const c = Analytics.seededRandom(43);
  assert.notStrictEqual(a, c);
});

// 12. 无 latestLaunch 时 tick 返回空
test('无 latestLaunch 时 tick 返回空数组', () => {
  const c = { day: 5, product: { name: '未上线' } };
  const lines = Analytics.tick(c);
  assert.ok(Array.isArray(lines));
  assert.strictEqual(lines.length, 0);
});

test('多个已上线产品每日同时推数，并保持当前产品引用不变', () => {
  const first=makeCareer().product;
  first.id='p1';first.name='产品一';
  const second=makeCareer().product;
  second.id='p2';second.name='产品二';
  const c={day:12,products:[first,second],product:second};
  Analytics.tick(c);
  assert.ok(first.dailyStats.length>0,'旧产品继续产生运营数据');
  assert.ok(second.dailyStats.length>0,'当前产品产生运营数据');
  assert.strictEqual(c.product,second,'结算后恢复当前产品');
});

// 13. 存档往返
test('存档往返不丢失数据、里程碑和用户声音', () => {
  const people = Pool.buildTalentPool();
  const c = Career.init(people);
  c.day = 12;
  c.product = makeCareer().product;
  Analytics.ensure(c);
  Analytics.tick(c);
  const memory = new Map();
  const storage = { setItem:(k,v)=>memory.set(k,v), getItem:k=>memory.get(k)||null };
  Career.save(storage,1,{career:c},people);
  const restored = Career.load(storage,1).state.career;
  assert.strictEqual(restored.product.dailyStats.length, c.product.dailyStats.length);
  assert.strictEqual(restored.product.voices.length, c.product.voices.length);
  assert.strictEqual(restored.product.milestones.users_100.day, c.product.milestones.users_100.day);
  assert.strictEqual(restored.product.latestBrief.text, c.product.latestBrief.text);
});

// 14. V1.0 再次上线必须提升用户基数
test('V1.0 上线后以新版本用户基数继续增长', () => {
  const c = makeCareer({
    dailyStats:[{day:19,daysSinceLaunch:9,newUsers:10,totalUsers:420,dau:120,retention7d:45,satisfaction:75}],
    milestones:{},voices:[],voiceEvents:[]
  });
  c.day = 21;
  c.product.latestLaunch = makeLaunch({day:20,version:'V1.0 正式上线',users:1400});
  Analytics.tick(c);
  const latest = c.product.dailyStats[c.product.dailyStats.length - 1];
  assert.ok(latest.totalUsers > 1400, `total=${latest.totalUsers} should exceed V1 launch base`);
  assert.strictEqual(latest.version, 'V1.0 正式上线');
});

// 15. 事件在生成后影响接下来两个工作日，第三天恢复
test('爆款好评的增长加成持续后续 2 天', () => {
  const seedStat={day:11,daysSinceLaunch:1,newUsers:12,totalUsers:300,dau:90,retention7d:45,satisfaction:75};
  const withEvent=makeCareer({dailyStats:[{...seedStat}],milestones:{},voices:[],voiceEvents:[{type:'viral',startDay:11}]});
  const control=makeCareer({dailyStats:[{...seedStat}],milestones:{},voices:[],voiceEvents:[]});
  for(const day of [12,13,14]){
    withEvent.day=day;control.day=day;
    Analytics.tick(withEvent);Analytics.tick(control);
  }
  const eventRows=withEvent.product.dailyStats.slice(-3);
  const controlRows=control.product.dailyStats.slice(-3);
  assert.ok(eventRows[0].newUsers > controlRows[0].newUsers);
  assert.ok(eventRows[1].newUsers > controlRows[1].newUsers);
  assert.strictEqual(eventRows[2].newUsers,controlRows[2].newUsers);
});

// 16. 评价带上目标受众标签，并能使用品类语料
test('用户声音保留受众语境', () => {
  const c = makeCareer();
  Analytics.ensure(c);
  Analytics.tick(c);
  assert.ok(c.product.voices.some(v => v.audience === '职场用户'));
});

// 17. 图表交互与路由接线静态契约
test('数据页包含双折线悬停提示、路由和 NEW 徽标逻辑', () => {
  const ui = src('career-ui.js');
  const app = src('app.js');
  assert.match(ui, /<title>第 \$\{d\.day\} 天·累计用户/);
  assert.match(ui, /<title>第 \$\{d\.day\} 天·DAU/);
  assert.match(app, /state\.page==='analytics'\?analyticsPage\(\)/);
  assert.match(app, /analyticsNewBadge=false/);
  assert.match(app, /id==='calendar' \|\| id==='analytics'/, '数据页在未上线时也应可点击');
  assert.doesNotMatch(app, /\(id==='analytics' && hasLaunch\)/, '不应再用上线状态禁用数据导航');
  assert.match(ui,/全部产品数据总览/,'默认提供所有项目汇总视图');
  assert.match(ui,/data-analytics-product-id="all"/,'提供总览筛选入口');
  assert.match(ui,/data-analytics-product-id="\$\{p\.id\}"/,'提供单项目筛选入口');
  assert.match(ui,/analytics-scope-tabs[\s\S]{0,600}?<small>\$\{s\.total\.toLocaleString\(\)/,'总览在范围页签内直接给出单产品用户与 DAU');
  assert.doesNotMatch(ui,/analytics-product-grid/,'下钻卡片已合并进页签，不再单独占屏');
});

console.log(`\n${passed} passed, ${failed} failed, ${passed + failed} total`);
if (failed) process.exit(1);
