// 周报 + 月度评选 · 引擎测试（headless）
// 覆盖：报名窗口状态机（15–20 日）、报名费经济（扣费/退回/重复拦截）、三档组别门槛、
// 三奖项评分口径（全部来自真实游玩数据）、对手分数确定性（同参数读档一致、零分保底）、
// 对手混合公式（绝对基线+自适应：经营好坏直接改变名次、组别阶梯、基线附近有输有赢）、
// 周报生成与幂等、报名开启/截止通知、月底开奖闭环（名次镜像复算、奖金入账、信任加成、
// 历史归档、跨月重置）、Career.next 集成、handleAction 分发、contestPanel 与消息页入口渲染。
// 日期锚点（start=2026-04-13 周一）：day6=4/20(周一) day14=4/30 day15=5/1(5月首日)
// day25=5/15(报名开) day28=5/20(报名止) day29=5/21 day35=5/29(月末) day36=6/1(开奖日)
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

global.window = global;
global.addEventListener = () => {};
global.document = { addEventListener() {}, getElementById: () => null, querySelector: () => null };
global.Prestige = require('../dist/prestige.js');

const Pool = require('../dist/internPool.js');
require('../dist/project.js'); require('../dist/mindset.js'); require('../dist/spine.js');
require('../dist/analytics.js'); require('../dist/calendar.js'); require('../dist/contest.js');
const Career = require('../dist/career.js'); global.Career = Career;
const Contest = global.Contest;

global.esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
global.heading = (title, sub) => `<header><h1>${title}</h1><p>${sub}</p></header>`;
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../dist/career-ui.js'), 'utf8'));

function boot() {
  const people = Pool.buildTalentPool();
  const c = Career.init(people);
  global.people = people;
  global.state = { career: c, page: 'messages' };
  return { people, c };
}

// 上线过 1 个产品（门槛最低要求），带当月（2026-05）真实游玩数据
function launchProduct(c) {
  c.product = {
    id: 'main1', name: '星火App',
    latestLaunch: { day: 14, version: 'V1.0', users: 120, activation: 55, satisfaction: 74 },
    dailyStats: [
      { day: 15, newUsers: 40, totalUsers: 160, dau: 70, satisfaction: 72 },
      { day: 20, newUsers: 30, totalUsers: 190, dau: 75, satisfaction: 76 },
      { day: 25, newUsers: 20, totalUsers: 210, dau: 80, satisfaction: 78 }
    ],
    voices: [
      { day: 15, sentiment: 'positive' },
      { day: 20, sentiment: 'positive' },
      { day: 25, sentiment: 'negative' }
    ],
    milestones: { users_100: { day: 22 } }
  };
  return c.product;
}
const addSettled = (c, day, quality, name) =>
  c.projects.push({ id: 'side' + day, kind: 'feedback', name, settled: true, finishDay: day, quality });

/* ==================== 状态机与通知 ==================== */

test('报名窗口状态机：首月观察期 → 15 日开 / 20 日关 / 21 日起待开奖', () => {
  const { people, c } = boot();
  c.day = 14;                                     // 4/30 开局月
  assert.equal(Contest.statusOf(c), 'ineligible', '开局月（4 月）为观察期');
  c.day = 15; Contest.tick(c, people);            // 触发 4→5 月迁移
  assert.equal(Contest.statusOf(c), 'preview', '5/1 起进入预告');
  c.day = 24;
  assert.equal(Contest.statusOf(c), 'preview');
  c.day = 25;                                     // 5/15
  assert.equal(Contest.statusOf(c), 'open');
  c.day = 28;                                     // 5/20
  assert.equal(Contest.statusOf(c), 'open');
  c.day = 29;                                     // 5/21
  assert.equal(Contest.statusOf(c), 'pending');
});

test('开局月跨入次月：推送评选启动通知并归档空历史（关键回归：月份迁移必须走 settle 而非静默重置）', () => {
  const { people, c } = boot();
  c.day = 14;
  assert.equal(Contest.statusOf(c), 'ineligible');
  c.day = 15;
  const lines = Contest.tick(c, people);
  assert.ok(lines.some(l => l.includes('月度产品评选') && l.includes('本月启动')), '工作日播报评选启动');
  assert.ok(c.spine.messages.some(m => m.subject.includes('月度评选启动')), '启动通知推送消息页');
  assert.equal(c.contest.history.length, 1);
  assert.equal(c.contest.history[0].month, '2026-04');
  assert.deepEqual(c.contest.history[0].awards, {});
  assert.equal(c.contest.current.month, '2026-05');
});

test('评选节点通知：15 日播报报名开启；截止后仅已报名者收到开奖预告', () => {
  const { people, c } = boot();
  c.day = 25;
  const lines = Contest.tick(c, people);
  assert.ok(lines.some(l => l.includes('报名窗口已开启')), '窗口首日播报');
  assert.ok(c.spine.messages.some(m => m.subject.includes('报名开启')));
  launchProduct(c);
  Contest.register(c, 'growth', 'rookie');
  c.day = 29;
  const lines2 = Contest.tick(c, people);
  assert.ok(lines2.some(l => l.includes('报名已截止')), '已报名者收到截止播报');
  const { people: p2, c: c2 } = boot();
  c2.day = 29;
  assert.doesNotMatch(Contest.tick(c2, p2).join('\n'), /报名已截止/, '未报名者不打扰');
});

/* ==================== 报名经济与门槛 ==================== */

test('报名经济：新锐免费、进阶 500、卫冕 2000；重复拦截、退回返款、改组重报', () => {
  const { c } = boot();
  c.day = 25;
  launchProduct(c);
  const cash0 = c.cash;
  assert.ok(Contest.register(c, 'growth', 'rookie').ok, '新锐组免费报名');
  assert.equal(c.cash, cash0);
  assert.ok(Contest.register(c, 'growth', 'advanced').error.includes('已报名'), '同奖项重复报名被拦截');
  assert.ok(Contest.register(c, 'reputation', 'advanced').ok);
  assert.equal(c.cash, cash0 - 500, '进阶组扣 500 报名费');
  assert.ok(Contest.withdraw(c, 'reputation').ok);
  assert.equal(c.cash, cash0, '退回报名返还款项');
  assert.equal(c.contest.current.entries.reputation, undefined);
  assert.ok(Contest.withdraw(c, 'delivery').error, '未报名奖项不能退');
  assert.ok(Contest.register(c, 'reputation', 'champion').ok, '退回后可改组别重报');
  assert.equal(c.cash, cash0 - 2000, '卫冕组扣 2000 报名费');
});

test('报名门槛：无上线产品全拒；进阶需里程碑；卫冕需满意度或信任', () => {
  const { c } = boot();
  c.day = 25;
  assert.ok(Contest.register(c, 'growth', 'rookie').error.includes('上线过 1 个产品'));
  const p = launchProduct(c);
  p.milestones = {};
  assert.ok(Contest.register(c, 'growth', 'advanced').error.includes('进阶组门槛'));
  p.milestones = { users_100: { day: 22 } };
  p.dailyStats = [{ day: 25, newUsers: 5, totalUsers: 210, dau: 80, satisfaction: 60 }];
  c.spine.boss.trust = 50;
  assert.ok(Contest.register(c, 'growth', 'champion').error.includes('卫冕组门槛'));
  p.dailyStats[0].satisfaction = 75;              // 满意度达标即可
  assert.ok(Contest.register(c, 'growth', 'champion').ok);
  p.dailyStats[0].satisfaction = 60;
  c.spine.boss.trust = 65;                        // 信任达标也可
  assert.ok(Contest.register(c, 'delivery', 'champion').ok);
});

test('报名窗口外：预告期提示 15 日开启，截止后提示 20 日截止', () => {
  const { c } = boot();
  launchProduct(c);
  c.day = 24;
  assert.ok(Contest.register(c, 'growth', 'rookie').error.includes('15 日开启'));
  c.day = 29;
  assert.ok(Contest.register(c, 'growth', 'rookie').error.includes('20 日截止'));
  assert.ok(Contest.withdraw(c, 'growth').error, '截止后无法退回');
});

/* ==================== 评分与对手 ==================== */

test('三奖项评分口径全部来自真实游玩数据', () => {
  const { c } = boot();
  c.day = 25;
  launchProduct(c);
  addSettled(c, 16, 80, '反馈收集');
  addSettled(c, 22, 90, '埋点体系');
  const g = Contest.monthScore(c, 'growth');
  assert.deepEqual(g, { score: 300, detail: { monthNew: 90, endTotal: 210 } }, '增长=当月新增+月末累计');
  const rep = Contest.monthScore(c, 'reputation');
  assert.equal(rep.score, 72, '口碑=满意度60%+正面占比40%');
  assert.deepEqual(rep.detail, { avgSat: 75, posRatio: 2 / 3, voiceN: 3 });
  const del = Contest.monthScore(c, 'delivery');
  assert.deepEqual(del, { score: 325, detail: { count: 2, avgQ: 85, names: ['反馈收集', '埋点体系'] } }, '交付=结项数×120+平均质量');
  addSettled(c, 14, 95, '四月旧案');              // 上月结项不计入当月口径
  assert.equal(Contest.monthScore(c, 'delivery').score, 325);
});

test('对手生成确定性：同参数一致、零分吃保底、卫冕组强度分层', () => {
  const { c } = boot();
  const a = Contest.rivalsOf(c, '2026-05', 'growth', 'rookie', 300);
  const b = Contest.rivalsOf(c, '2026-05', 'growth', 'rookie', 300);
  assert.deepEqual(a, b, '同参数重复生成完全一致（读档结果一致）');
  assert.equal(a.length, 3);
  const strong = Contest.rivalsOf(c, '2026-05', 'growth', 'champion', 300);
  const avg = r => r.reduce((s, x) => s + x.score, 0) / r.length;
  assert.ok(avg(strong) > avg(a), '卫冕组对手强于新锐组');
  const zero = Contest.rivalsOf(c, '2026-05', 'reputation', 'rookie', 0);
  zero.forEach(x => assert.ok(x.score >= 45, '口碑奖对手保底 45 分'));
  const names = r => r.map(x => x.name).join(',');
  assert.equal(names(Contest.rivalsOf(c, '2026-05', 'growth', 'rookie', 0)), names(a), '玩家分只影响对手分值不影响名单');
});

test('对手混合公式：经营好坏直接改变名次（P0 修复回归——旧等比公式的排名与表现无关）', () => {
  const { c } = boot();
  const rankAt = (score, tier, month = '2026-05') => {
    const rv = Contest.rivalsOf(c, month, 'growth', tier, score);
    return [{ score, you: true }, ...rv.map(x => ({ score: x.score }))].sort((a, b) => b.score - a.score).findIndex(x => x.you) + 1;
  };
  // 1. 名次随玩家分单调不劣化，且大幅提升经营带来严格改善（旧公式下 rank 完全不变）
  let rank = rankAt(200, 'advanced');
  for (const s of [300, 450, 600, 900, 1200]) {
    const r2 = rankAt(s, 'advanced');
    assert.ok(r2 <= rank, `分数 ${s} 名次不劣化（${r2} ≤ ${rank}）`);
    rank = r2;
  }
  assert.ok(rankAt(1200, 'advanced') < rankAt(200, 'advanced'), '大幅提升经营 → 名次严格改善');
  // 2. 对手只吃玩家分数的一半（自适应系数 0.5×mult < 1）：玩家 +400 分，对手均分远低于同幅增长
  const avg = r => r.reduce((s, x) => s + x.score, 0) / r.length;
  const gain = avg(Contest.rivalsOf(c, '2026-05', 'growth', 'rookie', 400)) - avg(Contest.rivalsOf(c, '2026-05', 'growth', 'rookie', 0));
  assert.ok(gain > 100 && gain < 400 * 0.75, `对手均分半幅增长（+${gain.toFixed(0)}），经营提升有真实优势`);
  // 3. 基线语义（growth 基线 800）：半基线全输、1.5 基线稳进前三、基线附近有输有赢（扫 24 个月种子）
  const B = 800, pad = n => String(n).padStart(2, '0');
  const months = Array.from({ length: 24 }, (_, i) => `${2025 + Math.floor(i / 12)}-${pad(i % 12 + 1)}`);
  const winRate = (tier, score) => months.filter(m => rankAt(score, tier, m) <= 3).length / months.length;
  assert.equal(winRate('advanced', B * 0.5), 0, '半基线经营：进阶组全输（绝对基线挡住躺平/弱经营）');
  assert.equal(winRate('advanced', B * 1.5), 1, '1.5 基线经营：进阶组稳进前三（强经营必被奖励）');
  const mid = winRate('advanced', B);
  assert.ok(mid > 0 && mid < 1, `基线经营胜率 ${mid * 100}% 处于中间地带（非确定性，种子与努力共同决定）`);
  // 4. 组别阶梯仍成立：同分下新锐更易、卫冕更难
  assert.ok(winRate('rookie', B) >= mid, '同分数下新锐组更易拿奖');
  assert.ok(winRate('champion', B) < mid, '同分数下卫冕组更难拿奖');
});

/* ==================== 周报 ==================== */

test('周报：首个完整周后的周一生成并推送，同日幂等不重复', () => {
  const { people, c } = boot();
  launchProduct(c);
  for (let d = 1; d <= 5; d++) c.product.dailyStats.unshift({ day: d, newUsers: 12, totalUsers: d * 12, dau: 20, satisfaction: 70 });
  c.product.dailyStats.sort((a, b) => a.day - b.day); // 口径假设日统计按天升序（与真实 Analytics 一致）
  c.day = 6;                                      // 4/20 周一
  const lines = Contest.tick(c, people);
  assert.ok(lines.some(l => l.includes('周报已生成')), '周一播报周报');
  const msg = c.spine.messages.find(m => m.subject.includes('周报 · 4月13日'));
  assert.ok(msg, '周报推送消息页');
  assert.match(msg.text, /【产品数据】/);
  assert.match(msg.text, /新增用户 60（上周无对比数据）/);
  assert.match(msg.text, /累计用户 60/);
  assert.match(msg.text, /【上级视角】\n信任 \d+ → \d+/);
  assert.equal(Contest.tick(c, people).length, 0, '同日重复 tick 幂等');
  assert.equal(c.spine.messages.filter(m => m.subject.startsWith('周报 ·')).length, 1);
  c.day = 11;                                     // 4/27 周一，第二期带环比
  const lines2 = Contest.tick(c, people);
  assert.ok(lines2.some(l => l.includes('周报已生成')));
  const msg2 = c.spine.messages.find(m => m.subject.includes('周报 · 4月20日'));
  assert.ok(msg2, '第二期周报');
  assert.match(msg2.text, /新增用户 0（上周 60，↓100%）/, '本周无数据与上周对比');
});

test('周报卡片：消息带结构化 report，阅读窗格显示封面，弹窗渲染完整卡片', () => {
  const { people, c } = boot();
  launchProduct(c);
  for (let d = 1; d <= 5; d++) c.product.dailyStats.unshift({ day: d, newUsers: 12, totalUsers: d * 12, dau: 20, satisfaction: 70 });
  c.product.dailyStats.sort((a, b) => a.day - b.day);
  c.day = 6;                                      // 4/20 周一
  Contest.tick(c, people);
  const msg = c.spine.messages.find(m => m.subject.startsWith('周报 ·'));
  assert.ok(msg.report, '周报消息携带结构化 report');
  assert.equal(msg.report.label, '4月13日–4月17日');
  assert.equal(msg.report.product.newUsers, 60);
  assert.equal(msg.report.product.total, 60);
  assert.equal(msg.report.daily.length, 5);
  assert.equal(msg.report.daily[0].wd, '周一');
  assert.equal(typeof msg.report.boss.from, 'number');
  assert.equal(msg.report.boss.to, Math.round(c.spine.boss.trust));
  assert.ok(Array.isArray(msg.report.focus));
  // 阅读窗格：封面卡 + 展开入口，不再渲染纯文本正文
  global.state = { career: c, page: 'messages', msgFilter: 'all', msgId: msg.id };
  const html = messagesPage();
  assert.match(html, /ibx-weekly-cover/, '阅读窗格为封面卡');
  assert.match(html, /data-action="weekly-open" data-id="\d+"/, '封面含展开按钮');
  assert.doesNotMatch(html, /【产品数据】/, '不再直接展示纯文本正文');
  assert.match(html, /<b class="ibx-tag wr">周报<\/b>/, '列表行有周报徽章');
  // 弹窗：完整卡片结构
  const calls = [];
  global.modal = (title, body, actions, opts) => calls.push({ title, body, actions, opts });
  openWeeklyModal(msg.id);
  const call = calls.at(-1);
  assert.equal(call.opts.cls, 'weekly-dialog');
  assert.match(call.title, /周报 · 4月13日–4月17日/);
  assert.match(call.body, /WEEKLY REPORT · 向光科技/);
  assert.match(call.body, /新增用户/);
  assert.match(call.body, /每日新增用户/);
  assert.match(call.body, /上级视角/);
  assert.match(call.body, /本周关注/);
  assert.match(call.body, /week(?:ly)?-bars|weekly-bars/, '柱状图渲染');
  delete global.modal;
  // 非周报消息不弹卡片
  openWeeklyModal(-1);
  assert.equal(calls.length, 1, '无效消息不弹窗');
});

/* ==================== 月底开奖闭环 ==================== */

test('月底开奖：名次镜像复算、奖金入账、信任加成、历史归档、跨月重置、同日幂等', () => {
  const { people, c } = boot();
  c.day = 14; Contest.tick(c, people);            // 4 月观察期建档
  c.day = 15; Contest.tick(c, people);            // 迁移到 5 月（启动通知）
  launchProduct(c);
  addSettled(c, 16, 80, '反馈收集');
  addSettled(c, 22, 90, '埋点体系');
  c.day = 25;
  assert.ok(Contest.register(c, 'growth', 'rookie').ok);
  assert.ok(Contest.register(c, 'delivery', 'advanced').ok);
  c.cash -= 500;                                  // 对齐镜像基线（进阶报名费已扣）
  c.day = 36;                                     // 6/1 开奖日
  const cashBefore = c.cash, trustBefore = Math.round(c.spine.boss.trust);
  const lines = Contest.tick(c, people);
  assert.ok(lines.some(l => l.includes('2026年5月') && l.includes('入场函')), '工作日播报开奖礼邀请但不剧透');
  const invite=c.spine.messages.find(m => m.subject.includes('向光奖 · 2026年5月 开奖礼入场函'));
  assert.ok(invite, '开奖礼入场函推送消息页');
  assert.equal(invite.contestCeremonyMonth,'2026-05','邮件关联对应届次');
  assert.doesNotMatch(invite.text,/第 \d+ 名|终审得分|奖金 ¥/,'邮件正文不提前剧透名次、分数或奖金');
  global.state.msgId=invite.id;
  const inviteHtml=messagesPage();
  assert.match(inviteHtml,/data-action="contest-ceremony" data-month="2026-05"/,'入场函提供进入开奖现场按钮');
  assert.match(inviteHtml,/进入开奖现场/);
  const rec = c.contest.history[c.contest.history.length - 1];
  assert.equal(rec.month, '2026-05');
  assert.equal(rec.ceremonySeen,false,'开奖礼结束前历史结果保持封存');
  // 镜像复算：用同一套公开原语独立推名次与奖金，与实际结算一致。
  // 声望联动后 rivalsOf 是「声望快照」的纯函数：镜像必须传 result 存的报名锁定档，
  // 否则结算沉淀的声望（fromContest）会让复算对手分漂移。
  const mirror = (awardId, tier) => {
    const res = rec.awards[awardId];
    const ps = Contest.scoreOf(c, awardId, '2026-05', 35);
    const rv = Contest.rivalsOf(c, '2026-05', awardId, tier, ps.score, res.prestigeAtSettle);
    const rank = [{ score: ps.score, you: true }, ...rv.map(x => ({ score: x.score }))].sort((a, b) => b.score - a.score).findIndex(x => x.you) + 1;
    const pm = Contest.prestigeModOf(res.prestigeAtSettle);
    const prize = rank <= 3 ? Math.round(Contest.TIERS[tier].prizes[rank - 1] * (1 + pm.prizeBonus)) : 0;
    return { rank, prize, player: ps.score, rivalScores: rv.map(x => x.score) };
  };
  const mg = mirror('growth', 'rookie'), md = mirror('delivery', 'advanced');
  assert.equal(rec.awards.growth.rank, mg.rank, '增长奖名次与镜像一致');
  assert.equal(rec.awards.growth.prize, mg.prize);
  assert.equal(rec.awards.growth.score, mg.player, '玩家分=真实数据口径');
  assert.deepEqual(rec.awards.growth.rivals.map(r => r.score), mg.rivalScores, '对手分=确定性种子');
  assert.equal(rec.awards.delivery.rank, md.rank);
  assert.equal(rec.awards.delivery.prize, md.prize);
  assert.equal(c.cash - cashBefore, mg.prize + md.prize, '奖金真实入账（报名费不退，跨月不静默清档）');
  const bonus = (t, r) => t === 'champion' ? (r === 1 ? 8 : r <= 3 ? 3 : 0) : t === 'advanced' ? (r === 1 ? 4 : 0) : 0;
  assert.equal(Math.round(c.spine.boss.trust), Math.min(100, trustBefore + bonus('rookie', mg.rank) + bonus('advanced', md.rank)), '信任加成按组别名次');
  const prestigeGain=[mg.rank,md.rank].filter(rank=>rank<=3).reduce((sum,rank)=>sum+Prestige.CONTEST_POINTS[rank],0);
  assert.equal(c.prestige.score,30+prestigeGain,'进入前三的评选结果同步沉淀行业声望（30=unicorn 出身初始分 + 名次分）');
  assert.equal(c.contest.current.month, '2026-06', '当前月重置');
  assert.equal(Object.keys(c.contest.current.entries).length, 0, '报名清空');
  const cash2 = c.cash;
  const prestige2=c.prestige.score;
  assert.equal(Contest.tick(c, people).length, 0, '同日重复 tick 不重复结算');
  assert.equal(c.cash, cash2, '奖金不重复入账');
  assert.equal(c.prestige.score,prestige2,'同日重复开奖不重复增加声望');
});

test('声望联动（P1）：报名锁定档位 → 对手更强 × 奖金上浮，结算快照保持镜像纯度', () => {
  const { people, c } = boot();
  c.day = 15; Contest.tick(c, people);            // → 5 月
  Prestige.ensure(c).score = 290;                 // 行业新星（rising 档：对手 ×1.08 / 奖金 ×1.10，v0.7 门槛 100–300）
  launchProduct(c);
  c.product.dailyStats = [                        // 高经营数据，锁定 rank 1 以隔离奖金断言
    { day: 15, newUsers: 400, totalUsers: 500, dau: 300, satisfaction: 75 },
    { day: 20, newUsers: 400, totalUsers: 900, dau: 400, satisfaction: 75 },
    { day: 25, newUsers: 400, totalUsers: 1300, dau: 500, satisfaction: 75 }
  ];
  c.day = 25;
  assert.ok(Contest.register(c, 'growth', 'rookie').ok);
  assert.equal(Contest.ensure(c).current.entries.growth.prestigeAtEnroll, 290, '报名时锁定声望档（所见即所得）');
  // 档位强度：rising(100) 对手均分 ≈ newcomer(30) 的 1.08 倍（v0.7 十档门槛）
  const avg = r => r.reduce((s, x) => s + x.score, 0) / r.length;
  const a30 = avg(Contest.rivalsOf(c, '2026-05', 'growth', 'rookie', 0, 30));
  const a100 = avg(Contest.rivalsOf(c, '2026-05', 'growth', 'rookie', 0, 100));
  assert.ok(Math.abs(a100 / a30 - 1.08) < 0.02, `rising 档对手 +8%（实测 ×${(a100 / a30).toFixed(3)}）`);
  assert.ok(avg(Contest.rivalsOf(c, '2026-05', 'growth', 'rookie', 0, 800)) > a100, '翘楚档对手强于新星档');
  // UI：面板 hero 声望条 + 确认页联动说明
  global.state = { career: c };
  const panel = contestPanel();
  assert.match(panel, /contest-prestige/, '面板渲染声望联动条');
  assert.match(panel, /行业声望/);
  assert.match(panel, /对手阵容 <b>\+8%<\/b>/, '对手强度 +8%');
  assert.match(panel, /获奖奖金 <b>\+10%<\/b>/, '奖金上浮 +10%');
  const calls = [];
  global.modal = (title, body, actions, opts) => calls.push({ title, body, actions, opts });
  openContestConfirm('growth', 'rookie');
  const cc = calls.at(-1);
  assert.match(cc.body, /行业声望 <b>290 · 行业新星<\/b>/, '确认页显示声望与档位');
  assert.match(cc.body, /冠军实得 ¥880/, '确认页展示上浮后冠军奖金 800×1.1');
  assert.match(cc.body, /报名时锁定/, '确认页说明档位锁定规则');
  delete global.modal;
  // 结算：对手用锁定档强度、奖金按档位上浮
  c.day = 36;
  const before = c.cash;
  Contest.tick(c, people);
  const rec = c.contest.history[c.contest.history.length - 1];
  const r = rec.awards.growth;
  assert.equal(r.rank, 1, '高经营分稳赢（2500 vs ~1307–1350）');
  assert.equal(r.prestigeAtSettle, 290, '结算使用报名锁定档而非结算时刻声望');
  assert.equal(r.prestigeRank, '行业新星');
  assert.equal(r.prestigeBonusPct, 10);
  assert.equal(r.prize, 880, '奖金按档位上浮：800 × 1.1');
  assert.equal(c.cash - before, 880, '上浮后奖金真实入账');
  // 快照纯度：结算沉淀声望 15（290 → 305 跨档到 star），不传快照的复算对手分漂移 → 快照必要
  assert.equal(Prestige.summary(c).score, 305, 'rank 1 沉淀 +15 声望（290 → 305 跨档到 star）');
  const rvLock = Contest.rivalsOf(c, '2026-05', 'growth', 'rookie', 2500, 290).map(x => x.score);
  assert.deepEqual(rvLock, r.rivals.map(x => x.score), '锁定档复算 = 实际结算对手分');
  const rvNow = Contest.rivalsOf(c, '2026-05', 'growth', 'rookie', 2500).map(x => x.score);
  assert.ok(JSON.stringify(rvNow) !== JSON.stringify(rvLock), '结算后声望跨档，无快照复算会漂移（证明镜像必须传快照）');
  // 名利双收闭环：上月赢下的声望，下月报名即转化为更高对手强度与奖金上浮
  const mod = Contest.prestigeModOf(305);
  assert.equal(mod.id, 'star', '305 分落入明星产品人档');
  assert.equal(mod.rivalMult, 1.16);
  assert.equal(mod.prizeBonus, 0.20);
});

test('当月零数据必输：绝对基线 + 保底分让空奖无从白拿', () => {
  const { people, c } = boot();
  c.day = 15; Contest.tick(c, people);
  const p = launchProduct(c);
  p.dailyStats = []; p.voices = [];               // 上线过但当月零数据
  c.day = 25;
  assert.ok(Contest.register(c, 'growth', 'rookie').ok);
  c.day = 36;
  const before = c.cash;
  const lines = Contest.tick(c, people);
  const rec = c.contest.history[c.contest.history.length - 1];
  assert.equal(rec.awards.growth.score, 0);
  assert.equal(rec.awards.growth.rank, 4, '绝对基线主导对手分（≈255–345），玩家零数据第 4');
  rec.awards.growth.rivals.forEach(r => assert.ok(r.score >= 250, '对手分由基线锚定，远高于 60 保底'));
  assert.equal(rec.awards.growth.prize, 0);
  assert.equal(c.cash, before, '零分拿不到奖金');
  assert.ok(lines.some(l => l.includes('入场函')));
});

/* ==================== 集成与 UI ==================== */

test('Career.next 集成：跨到周一自动出周报，Contest 状态随每日结算建档', () => {
  const { people, c } = boot();
  for (let i = 0; i < 5; i++) Career.next(c, people);
  assert.equal(c.day, 6);
  assert.ok(c.contest, 'Contest 状态建档');
  assert.ok(c.events[0].lines.some(l => l.includes('周报已生成')), '事件流包含周报播报');
  assert.ok(c.spine.messages.some(m => m.subject.startsWith('周报 ·')), '周报推送消息页');
});

test('handleAction：contest-* 动作生效，其余动作原样放过', () => {
  const { c } = boot();
  c.day = 25;
  launchProduct(c);
  global.state = { career: c };
  assert.equal(Contest.handleAction('career-next', {}), false, '非评选动作返回 false');
  assert.equal(Contest.handleAction('contest-register', { award: 'growth', tier: 'advanced' }), true);
  assert.equal(c.contest.current.entries.growth.tier, 'advanced');
  assert.equal(c.cash, 10000 - 500);
  const cash = c.cash;
  assert.equal(Contest.handleAction('contest-register', { award: 'growth', tier: 'rookie' }), true, '失败路径不抛异常');
  assert.equal(c.cash, cash, '重复报名不重复扣费');
  assert.equal(Contest.handleAction('contest-withdraw', { award: 'growth' }), true);
  assert.equal(c.cash, 10000, '退回返款');
});

test('contestPanel 渲染：三张奖项卡、组别按钮、报名态对手名单与开奖历史', () => {
  const { people, c } = boot();
  c.day = 25;
  launchProduct(c);
  const html = contestPanel();
  assert.match(html, /向光奖/);
  assert.match(html, /晨曦奖/);
  assert.match(html, /回声奖/);
  assert.match(html, /破晓奖/);
  assert.equal((html.match(/class="contest-award panel/g) || []).length, 3, '三张奖项卡');
  assert.match(html, /data-action="contest-confirm" data-award="growth" data-tier="rookie"/);
  assert.match(html, /data-tier="champion"/);
  assert.match(html, /class="contest-live"/, '本月当前成绩实时反馈');
  Contest.register(c, 'growth', 'rookie');
  const html2 = contestPanel();
  assert.match(html2, /data-action="contest-withdraw"/);
  assert.match(html2, /已报名/);
  assert.match(html2, /class="contest-rivals"/, '报名后展示同组对手名单');
  c.day = 36;
  Contest.tick(c, people);
  const html3 = contestPanel();
  assert.match(html3, /contest-history-row/);
  assert.match(html3, /开奖结果封存中/, '未参加开奖礼前历史记录不剧透名次');
  assert.doesNotMatch(html3, /第 \d+ 名/, '封存状态不展示名次');
  c.contest.history[c.contest.history.length-1].ceremonySeen=true;
  assert.match(contestPanel(), /第 \d+ 名/, '开奖礼完成后历史记录展示名次');
});

test('沉浸式开奖礼：邮件入场 → 提名 → 单项密封 → 动画揭晓 → 颁奖总结', () => {
  const { c } = boot();
  global.avatar=(p,cls='')=>`<span class="avatar ${cls}">${p.name||'人物'}</span>`;
  const rec={month:'2026-05',ceremonySeen:false,awards:{
    growth:{awardId:'growth',tier:'rookie',rank:1,score:580,prize:800,rivals:[{name:'李隽',company:'极芯智能',score:520},{name:'王芳',company:'蓝鲸电商',score:480},{name:'赵磊',company:'云杉数据',score:450}]},
    reputation:{awardId:'reputation',tier:'advanced',rank:3,score:82,prize:400,rivals:[{name:'李隽',company:'极芯智能',score:90},{name:'王芳',company:'蓝鲸电商',score:85},{name:'赵磊',company:'云杉数据',score:70}]}
  }};
  Contest.ensure(c).history.push(rec);
  let html=contestCeremonyMarkup(rec,{phase:'arrival',awardIndex:0,revealed:false});
  assert.match(html,/开奖礼入场函|灯光亮起/);assert.match(html,/品牌与评审负责人/);assert.match(html,/data-action="contest-ceremony-next"/);
  html=contestCeremonyMarkup(rec,{phase:'nominations',awardIndex:0,revealed:false});
  assert.equal((html.match(/<article style="--i:/g)||[]).length,2,'展示两项提名但不展示结果');
  assert.doesNotMatch(html,/第 1 名|580 分/);
  html=contestCeremonyMarkup(rec,{phase:'reveal',awardIndex:0,revealed:false});
  assert.match(html,/is-sealed/);assert.match(html,/终审信封尚未开启/);assert.doesNotMatch(html,/580 分/);
  html=contestCeremonyMarkup(rec,{phase:'reveal',awardIndex:0,revealed:true});
  assert.match(html,/is-revealed/);assert.match(html,/本届冠军/);assert.match(html,/580<small>分<\/small>/);assert.match(html,/¥800/);
  assert.match(html,/class="is-player"/,'玩家所在排名行有专属高亮');assert.match(html,/<small>你<\/small>/,'榜单明确标记玩家本人');
  html=contestCeremonyMarkup(rec,{phase:'finale',awardIndex:1,revealed:true});
  assert.match(html,/CEREMONY COMPLETE/);assert.match(html,/第 1 名/);assert.match(html,/第 3 名/);assert.match(html,/奖金 ¥1,200 已入账/);
  delete global.avatar;
});

test('开奖礼人物立绘保持原始比例：固定 2:3 取景且内部图层不再继承 150% 高度', () => {
  const css=fs.readFileSync(path.join(__dirname,'../dist/career.css'),'utf8');
  assert.match(css,/\.ceremony-dialogue \.ceremony-portrait\{[^}]*aspect-ratio:2\/3/,'立绘容器固定 2:3 比例');
  assert.match(css,/\.ceremony-dialogue \.ceremony-portrait \.portrait-art\{[^}]*height:100%/,'内部图片层与容器等高');
  assert.doesNotMatch(css,/\.ceremony-dialogue \.ceremony-portrait \.portrait-art\{[^}]*height:150%/,'不再纵向拉伸图片层');
});

test('开奖礼排名榜使用大字号主体信息，并为移动端保留紧凑样式', () => {
  const css=fs.readFileSync(path.join(__dirname,'../dist/career.css'),'utf8');
  assert.match(css,/\.ceremony-scoreboard span\{[^}]*font-size:18px/,'姓名使用 18px 主体字号');
  assert.match(css,/\.ceremony-scoreboard em\{[^}]*font-size:20px/,'分数使用 20px 强调字号');
  assert.match(css,/\.ceremony-scoreboard b\{[^}]*font-size:27px/,'名次使用 27px 展示字号');
  assert.match(css,/\.ceremony-scoreboard>div\.is-player\{/,'玩家行有独立高亮样式');
  assert.match(css,/@media\(max-width:760px\)\{\.ceremony-scoreboard>div/,'小屏幕有紧凑适配');
});

test('消息页入口：向光奖来信阅读窗格出现报名入口条，普通消息不出现', () => {
  const { people, c } = boot();
  global.state = { career: c, page: 'messages', msgFilter: 'all' };
  c.day = 25;
  Contest.tick(c, people);                        // 推送「向光奖 · 报名开启」
  const contestMsg = c.spine.messages.find(m => m.subject.includes('向光奖'));
  assert.ok(contestMsg, '报名开启通知存在');
  global.state.msgId = contestMsg.id;
  const html = messagesPage();
  assert.match(html, /data-action="contest-open"/, '向光奖来信显示报名入口');
  assert.match(html, /立即报名/, '窗口开放中按钮文案为立即报名');
  const normalMsg = c.spine.messages.find(m => !m.subject.includes('向光奖'));
  if (normalMsg) {
    global.state.msgId = normalMsg.id;
    assert.doesNotMatch(messagesPage(), /data-action="contest-open"/, '普通消息不显示入口');
  }
  c.day = 29;                                     // 截止后入口仍在，文案变化
  global.state.msgId = contestMsg.id;
  const html2 = messagesPage();
  assert.match(html2, /data-action="contest-open"/);
  assert.match(html2, /查看评选/);
});

test('报名二次确认：面板按钮先进确认页，确认后才扣费报名，再想想返回面板', () => {
  const { people, c } = boot();
  c.day = 25;
  launchProduct(c);
  const calls = [];
  global.modal = (title, body, actions, opts) => calls.push({ title, body, actions, opts });   // 拦截弹窗
  // 面板上的「报名」按钮不直接报名，而是打开确认页
  assert.match(contestPanel(), /data-action="contest-confirm"/);
  assert.doesNotMatch(contestPanel(), /class="primary" data-action="contest-register"/, '面板无直接报名按钮');
  // contest-confirm / contest-back 由 UI 层处理，Contest.handleAction 不吞
  assert.equal(Contest.handleAction('contest-confirm', { award: 'growth', tier: 'rookie' }), false);
  assert.equal(Contest.handleAction('contest-open', {}), false);
  openContestConfirm('growth', 'advanced');
  const confirmCall = calls[calls.length - 1];
  assert.match(confirmCall.title, /确认报名「晨曦奖 · 进阶组」/);
  assert.match(confirmCall.body, /报名费 <b>¥500<\/b>/);
  assert.match(confirmCall.actions, /data-action="contest-register" data-award="growth" data-tier="advanced"/, '确认页含真正报名按钮');
  assert.match(confirmCall.actions, /data-action="contest-back"/);
  // 确认前未扣费未报名
  const cashBefore = c.cash;
  assert.ok(!Contest.ensure(c).current.entries.growth);
  // 确认报名后：扣费 + 报名成功 + 弹窗原地刷新回面板
  Contest.handleAction('contest-register', { award: 'growth', tier: 'advanced' });
  assert.equal(c.cash, cashBefore - 500);
  assert.equal(Contest.ensure(c).current.entries.growth.tier, 'advanced');
  const refreshCall = calls[calls.length - 1];
  assert.match(refreshCall.body, /退回报名/, '报名成功后弹窗刷新为已报名态');
  delete global.modal;
});

/* ==================== P5：月度战报卡片（与周报同规格） ==================== */

test('P5 月度战报：未报名月推送结构化 monthlyReport，含每日序列与参评状态', () => {
  const { people, c } = boot();
  c.day = 14; Contest.tick(c, people);            // 4 月观察期
  c.day = 15; Contest.tick(c, people);            // → 5 月
  launchProduct(c);                               // 5 月真实数据（day 15/20/25，新增 40+30+20）
  addSettled(c, 16, 80, '反馈收集');
  addSettled(c, 22, 90, '埋点体系');
  // 不报名 → 月末结算推送纯「月度战报」
  c.day = 36; Contest.tick(c, people);            // 6/1 结算 5 月
  const msg = c.spine.messages.find(m => m.subject === '向光奖 · 2026年5月 月度战报');
  assert.ok(msg, '月度战报消息送达消息页');
  assert.ok(msg.monthlyReport, '战报消息携带结构化 monthlyReport');
  const r = msg.monthlyReport;
  assert.equal(r.label, '2026年5月 月度战报');
  assert.equal(r.month, '2026-05');
  assert.equal(r.product.newUsers, 90, '当月新增 = 40+30+20');
  assert.equal(r.product.total, 210, '月末累计 = 最后一条 totalUsers');
  assert.equal(r.product.daily.length, 3, '月内每日序列（有数据的天）');
  assert.equal(r.product.daily[0].wd, '周五', '序列带周几标签（day15=5/15 周五）');
  assert.equal(r.delivery.count, 2, '本月结项 2 个');
  assert.equal(r.trust.to, Math.round(c.spine.boss.trust));
  assert.equal(r.trust.hasPrev, false, '首份战报无上月环比');
  assert.equal(r.awards.entered, false, '本月未参评');
  assert.ok(r.awards.nextWindow, '提示下次报名窗口');
  // 存档环比数据沉淀
  assert.equal(Contest.ensure(c).summaries.length, 1);
  assert.equal(Contest.ensure(c).summaries[0].newUsers, 90);
});

test('P5 战报卡片：阅读窗格封面 + 弹窗渲染完整卡片（同周报规格）', () => {
  const { people, c } = boot();
  c.day = 14; Contest.tick(c, people);
  c.day = 15; Contest.tick(c, people);
  launchProduct(c);
  c.day = 36; Contest.tick(c, people);
  const msg = c.spine.messages.find(m => m.subject === '向光奖 · 2026年5月 月度战报');
  // 阅读窗格：封面卡 + 展开入口，不再渲染纯文本正文
  global.state = { career: c, page: 'messages', msgFilter: 'all', msgId: msg.id };
  const html = messagesPage();
  assert.match(html, /ibx-weekly-cover/, '阅读窗格为封面卡');
  assert.match(html, /MONTHLY REPORT/, '封面标注 MONTHLY REPORT');
  assert.match(html, /data-action="monthly-open" data-id="\d+"/, '封面含展开战报按钮');
  assert.doesNotMatch(html, /【2026年5月 战报】/, '不再直接展示纯文本正文');
  assert.match(html, /<b class="ibx-tag mo">战报<\/b>/, '列表行有战报徽章');
  // 弹窗：完整卡片结构（复用周报 weekly-dialog 规格）
  const calls = [];
  global.modal = (title, body, actions, opts) => calls.push({ title, body, actions, opts });
  openMonthlyModal(msg.id);
  const call = calls.at(-1);
  assert.equal(call.opts.cls, 'weekly-dialog', '与周报共用同一弹窗规格');
  assert.match(call.title, /月度战报 · 2026年5月/);
  assert.match(call.body, /MONTHLY REPORT · 向光科技/);
  assert.match(call.body, /当月新增/);
  assert.match(call.body, /月内每日新增/);
  assert.match(call.body, /monthly/, '柱状图使用月度列布局');
  assert.match(call.body, /本月交付/);
  assert.match(call.body, /向光奖参评/);
  assert.match(call.body, /未参评/, '未报名月的参评面板');
  assert.match(call.body, /下次报名窗口：15–20 日/);
  delete global.modal;
  // 非战报消息不弹卡片
  openMonthlyModal(-1);
  assert.equal(calls.length, 1, '无效消息不弹窗');
});

test('P5 入场函也带战报数据：报名月经营总览可见，开奖入口不被破坏', () => {
  const { people, c } = boot();
  c.day = 14; Contest.tick(c, people);
  c.day = 15; Contest.tick(c, people);
  launchProduct(c);
  c.day = 25;
  assert.ok(Contest.register(c, 'growth', 'rookie').ok);
  c.day = 36; Contest.tick(c, people);
  const invite = c.spine.messages.find(m => m.subject.includes('向光奖 · 2026年5月 开奖礼入场函'));
  assert.ok(invite, '入场函推送');
  assert.ok(invite.monthlyReport, '入场函同样携带月度战报数据');
  assert.equal(invite.monthlyReport.product.newUsers, 90);
  assert.equal(invite.monthlyReport.awards.entered, true, '已参评态');
  assert.equal(invite.contestCeremonyMonth, '2026-05', '开奖礼关联不被破坏');
  const calls = [];
  global.modal = (title, body, actions, opts) => calls.push({ title, body, actions, opts });
  openMonthlyModal(invite.id);
  assert.match(calls.at(-1).body, /已参评/, '参评面板显示已参评');
  assert.match(calls.at(-1).body, /名次与奖金开奖揭晓/, '不剧透结果');
  delete global.modal;
});

test('P5 月度环比：第二份战报带上月对比，环比 chip 与信任 from→to 生效', () => {
  const { people, c } = boot();
  c.day = 14; Contest.tick(c, people);
  c.day = 15; Contest.tick(c, people);
  launchProduct(c);                               // 5 月新增 90
  c.day = 36; Contest.tick(c, people);            // 6/1 → 第一份战报
  // 6 月新数据（day 36=6/1，day 40=6/5）
  c.product.dailyStats.push({ day: 40, newUsers: 45, totalUsers: 255, dau: 95, satisfaction: 80 });
  c.spine.boss.trust = 72;                        // 6 月信任变化
  c.day = 58; Contest.tick(c, people);            // 7/1 → 第二份战报（结算 6 月，day57=6/30）
  const msg = c.spine.messages.find(m => m.subject === '向光奖 · 2026年6月 月度战报');
  assert.ok(msg, '6 月战报送达');
  const r = msg.monthlyReport;
  assert.equal(r.product.newUsers, 45, '当月新增只计 6 月数据');
  assert.equal(r.product.prevNew, 90, '环比基线 = 上月新增');
  assert.equal(r.trust.hasPrev, true, '有上月信任基线');
  assert.equal(r.trust.from, Math.round(c.contest.summaries[0].trust), '信任 from = 上月存档值');
  assert.equal(r.trust.to, 72);
  assert.equal(Contest.ensure(c).summaries.length, 2, '两月存档沉淀');
  // 环比 chip：45 vs 90 → 下降 50%
  const calls = [];
  global.modal = (title, body, actions, opts) => calls.push({ title, body, actions, opts });
  openMonthlyModal(msg.id);
  assert.match(calls.at(-1).body, /50%/, '环比 chip 渲染降幅');
  assert.match(calls.at(-1).body, /<b>72<\/b>/, '信任显示当前值');
  delete global.modal;
});
