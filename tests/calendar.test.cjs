// 日程与行业活动 P1：工作日映射、预约、错过、真实活动系列与届次状态。
const test = require('node:test'), assert = require('node:assert/strict');
global.window = global;
const Pool = require('../dist/internPool.js');
require('../dist/calendar.js'); require('../dist/battle.js'); require('../dist/project.js'); require('../dist/mindset.js'); require('../dist/spine.js');
require('../dist/contest.js'); require('../dist/hackathon.js'); const Hackathon = global.Hackathon;
const Career = require('../dist/career.js'); global.Career = Career;
const Calendar = global.Calendar;

function boot(){ const people=Pool.buildTalentPool(); return { people, c:Career.init(people) }; }

test('新档建立独立日程数据，工作日映射跳过周末', () => {
  const { c }=boot();
  assert.ok(c.calendar && Array.isArray(c.calendar.items));
  assert.equal(Calendar.format(c,1).includes('2026年4月13日'), true);
  assert.equal(Calendar.format(c,5).includes('4月17日'), true);
  assert.equal(Calendar.format(c,6).includes('4月20日'), true);
});

test('同一工作日同一时段不能重叠，取消后可重新安排', () => {
  const { c }=boot();
  const item=Calendar.add(c,{kind:'research',day:1,slot:'am'});
  assert.throws(()=>Calendar.add(c,{kind:'review',day:1,slot:'am'}),/已经有安排/);
  Calendar.cancel(c,item.id);
  assert.equal(Calendar.add(c,{kind:'review',day:1,slot:'am'}).kind,'review');
});

test('结束当天后，未执行的过去日程会标记为错过', () => {
  const { people,c }=boot();
  const item=Calendar.add(c,{kind:'sync',day:1,slot:'pm'});
  Career.next(c,people);
  assert.equal(item.status,'missed');
  assert.ok(c.events[0].lines.some(x=>x.includes('日程错过')));
});

test('日程聚合主线截止日、Offer 回复与待验收提醒', () => {
  const { people,c }=boot();
  const main=c.projects.find(x=>x.kind==='main');
  const person=people[0]; person.state='已发Offer'; person.offer={replyDay:main.dueDay,salary:200};
  main.tasks[0].status='待验收';
  const list=Calendar.agenda(c,people,main.dueDay);
  assert.ok(list.some(x=>x.title==='阶段交付期限'));
  assert.ok(list.some(x=>x.title==='Offer 回复'));
  assert.ok(list.some(x=>x.title==='待验收任务'));
});

test('行业活动按重要性排序，届次未公布不复用旧日期', () => {
  const { c }=boot();
  const list=Calendar.activities(c);
  assert.deepEqual(list.slice(0,3).map(x=>x.tier),['S','S','S']);
  const dataExpo=list.find(x=>x.id==='bigdata_expo');
  assert.equal(dataExpo.status,'awaiting');
  assert.match(dataExpo.caption,/待主办方公布/);
});

test('只可在已确认届次的报名窗口报名，并随存档数据保留', () => {
  const { c }=boot();
  c.calendar.startDate='2026-06-20'; // WAIC 2026 前 28 天，报名窗口应开放
  assert.equal(Calendar.activities(c).find(x=>x.id==='waic').status,'open');
  Calendar.register(c,'waic');
  assert.ok(c.calendar.registrations.waic);
  assert.equal(Calendar.activities(c).find(x=>x.id==='waic').status,'registered');
});

test('旧档缺 calendar 字段时可幂等迁移', () => {
  const { c }=boot();
  delete c.calendar;
  Calendar.ensure(c);
  assert.equal(c.calendar.startDate,Calendar.START_DATE);
  assert.deepEqual(c.calendar.items,[]);
});

test('经 Career.load 迁移的旧档保留原有 2025 工作日日期', () => {
  const { people,c }=boot();
  const memory=new Map(), storage={setItem:(k,v)=>memory.set(k,v),getItem:k=>memory.get(k)||null};
  Career.save(storage,1,{career:c},people);
  const key=[...memory.keys()][0], raw=JSON.parse(memory.get(key));
  delete raw.state.career.calendar;
  memory.set(key,JSON.stringify(raw));
  const loaded=Career.load(storage,1);
  assert.equal(loaded.state.career.calendar.startDate,'2025-04-16');
});

test('日程页展示工作周、时间段与按重要性排序的行业雷达', () => {
  const { people,c }=boot();
  global.people=people; global.state={career:c,calendarDay:c.day};
  const html=global.calendarPage();
  assert.match(html,/日程与机会/);
  assert.match(html,/安排工作时段/);
  assert.match(html,/INDUSTRY RADAR/);
  assert.ok(html.indexOf('世界人工智能大会') < html.indexOf('中国国际大数据产业博览会'));
});

/* ==================== P3：关键系统时间节点 ==================== */

test('P3 向光奖节奏：4月只预告，5月启动/15开/20截/月末结算，跨月开奖', () => {
  const { people,c }=boot();
  const titles=n=>Calendar.agenda(c,people,n).map(x=>x.title);
  // 4 月（首月，第 1–14 个工作日）只发预告消息，日程上不应出现任何向光奖节点
  for(let n=1;n<=14;n++)assert.ok(!titles(n).some(t=>t.startsWith('向光奖')),`4月第${n}个工作日不应有向光奖节点`);
  assert.ok(titles(15).includes('向光奖启动'),'5月1日（跨月首个工作日）→ 启动');
  assert.ok(titles(25).includes('向光奖报名开启'),'5月15日 → 报名开启');
  assert.ok(titles(28).includes('向光奖报名截止'),'5月20日 → 报名截止');
  assert.ok(titles(35).includes('向光奖月末结算'),'5月29日（月末最后工作日）→ 结算');
  assert.ok(titles(36).includes('向光奖开奖'),'6月1日（跨月首个工作日）→ 开奖');
  // 报名窗口中段（5月18–19 日）与截止后（21 日）不逐日刷屏
  for(const n of [26,27,29])assert.ok(!titles(n).some(t=>t.startsWith('向光奖')),`第${n}天不应有向光奖节点`);
  // 节点是纯展示：聚合不迁移存档状态（hackathon 惰性字段不被创建）
  assert.equal(c.hackathon,undefined);
});

test('P3 周一夜报：首个完整周（第 6 个工作日）起每周一出现', () => {
  const { people,c }=boot();
  const has=n=>Calendar.agenda(c,people,n).some(x=>x.title==='周报生成');
  assert.equal(has(1),false,'第 1 个工作日虽是周一，但不足一个完整周');
  assert.equal(has(6),true,'4月20日（首个完整周一）→ 周报');
  assert.equal(has(11),true,'4月27日 → 周报');
  assert.equal(has(7),false,'周二无周报节点');
  assert.equal(has(36),true,'6月1日周一 → 周报与开奖同日并存');
});

test('P3 邀请赛节点：开放日报新一届，比赛日提示主日程冻结', () => {
  const { people,c }=boot();
  c.ap=6;
  const titles=n=>Calendar.agenda(c,people,n).map(x=>x.title);
  assert.ok(titles(1).some(t=>t.includes('第 1 届开放')),'新档第 1 个工作日 → 第 1 届开放');
  assert.equal(titles(2).some(t=>t.includes('邀请赛')),false,'非开放日无节点');
  Hackathon.start(c,people);
  const m=Hackathon.active(c);
  assert.ok(titles(m.day).includes('部门创新邀请赛 · 比赛日'),'比赛当天 → 比赛日节点');
  assert.equal(titles(Hackathon.ensure(c).nextDay).some(t=>t.includes('开放')),false,'比赛进行中不预告下一届开放');
});

test('P3 系统节点落入日程页：周视图计数与当日提醒均可见', () => {
  const { people,c }=boot();
  c.day=25; // 5月15日：向光奖报名开启 + 周五
  global.people=people; global.state={career:c,calendarDay:25};
  const html=global.calendarPage();
  assert.match(html,/向光奖报名开启/);
  assert.match(html,/报名窗口 15–20 日/);
  // 周视图当天计数把系统节点计入
  const dayBtn=html.match(/data-action="calendar-select-day" data-day="25".*?<\/button>/s)?.[0]||'';
  assert.match(dayBtn,/项/);
});
