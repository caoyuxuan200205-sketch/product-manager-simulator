// 「收件箱」测试（headless）
// 覆盖：入职 HR/上级消息、发件人与标题字段、onboard 幂等、单条已读、decision 标题、tick 生成消息的发件人、旧档缺字段兜底。
const test = require('node:test'), assert = require('node:assert/strict');
global.window = global;
const Pool = require('../dist/internPool.js');
require('../dist/project.js'); require('../dist/mindset.js'); require('../dist/spine.js');
const Career = require('../dist/career.js'); global.Career = Career;
const Spine = global.Spine, Mindset = global.Mindset;

function setup() { const people = Pool.buildTalentPool(); const c = Career.init(people); c.cash = 999999; return { people, c }; }
const byArch = (people, id) => people.find(p => p.archetypeId === id);
function join(c, people, p) {
  const sal = Math.min(600, Mindset.expectedSalary(p) + 20);
  p.revealed = true; p.state = '已面试'; p.offerRoll = 0.05;
  Career.send(c, people, p, sal); Career.next(c, people); Career.next(c, people);
  assert.equal(p.state, '已入职'); return p;
}

test('入职当天：收件箱自动收到 HR 会议邀请 + 上级目标对齐', () => {
  const { c } = setup();
  const msgs = c.spine.messages;
  assert.ok(msgs.length >= 2, '至少 2 封入职消息');
  const hr = msgs.find(m => m.from === 'hr');
  assert.ok(hr, '存在 HR 消息');
  assert.match(hr.subject, /入职|欢迎/, 'HR 消息有标题');
  assert.match(hr.text, /HRBP|人事/, 'HR 正文含身份说明');
  assert.match(hr.subject, /入职会议邀请/, '入职指引改为会议邀请');
  assert.match(hr.text, /参加入职会议/, '提示参会入口');
  const boss = msgs.find(m => m.from === 'boss');
  assert.ok(boss && /目标/.test(boss.subject), '上级消息有目标标题');
  assert.ok(msgs.every(m => m.read === false), '入职消息默认未读');
});

test('onboard 幂等：重复 ensure 不重复推送入职消息', () => {
  const { people, c } = setup();
  const n = c.spine.messages.length;
  Spine.ensure(c, people); Spine.ensure(c, people); Spine.onboard(c);
  assert.equal(c.spine.messages.length, n, '消息数量不变');
  assert.equal(c.spine.onboarded, true);
});

test('所有消息都带 from 与 subject 字段', () => {
  const { people, c } = setup();
  const p = join(c, people, byArch(people, 'sincere_beginner'));
  Spine.onMemberLeft(c, p);
  c.day = c.spine.stage.deadlineDay - 1;
  Spine.tick(c, people);
  for (const m of c.spine.messages) {
    assert.ok(typeof m.from === 'string' && Spine.SENDERS[m.from], `消息 ${m.id} 发件人合法：${m.from}`);
    assert.ok(typeof m.subject === 'string' && m.subject.length > 0, `消息 ${m.id} 有标题`);
  }
});

test('markRead：传 id 只标该条，不传则全部已读', () => {
  const { c } = setup();
  const total = c.spine.messages.length;
  Spine.markRead(c, c.spine.messages[0].id);
  assert.equal(Spine.unread(c), total - 1, '只标记一条已读');
  Spine.markRead(c);
  assert.equal(Spine.unread(c), 0, '全部已读');
});

test('紧急事项：已读不等于已处理，只有回复后才从待办中移除', () => {
  const { c } = setup();
  const msg = Spine.pushMsg(c, {
    from: 'boss', subject: '请确认处理方案', text: '今天需要你的明确答复。',
    options: [{ label: '确认推进', trust: 1, reply: '收到。' }]
  });
  assert.equal(Spine.pendingDecisions(c).length, 1, '未回复 decision 计为紧急事项');
  Spine.markRead(c, msg.id);
  assert.equal(Spine.pendingDecisions(c).length, 1, '点开阅读后仍保持紧急');
  assert.equal(Spine.summary(c).urgent, 1, '摘要暴露紧急数量');
  Spine.resolveDecision(c, msg.id, 0);
  assert.equal(Spine.pendingDecisions(c).length, 0, '做出回复后解除紧急');
});

test('decision 消息带标题与选项，回复后生成上级回信（带 subject）', () => {
  const { people, c } = setup();
  const p = join(c, people, byArch(people, 'sincere_beginner'));
  Spine.onMemberLeft(c, p);
  const msg = c.spine.messages.find(m => m.kind === 'decision' && m.resolved === null);
  assert.ok(msg.subject && /离职/.test(msg.subject), 'decision 有业务标题');
  const before = c.spine.messages.length;
  Spine.resolveDecision(c, msg.id, 0);
  assert.equal(c.spine.messages.length, before + 1, '推送一条上级回信');
  const reply = c.spine.messages[c.spine.messages.length - 1];
  assert.equal(reply.from, 'boss');
  assert.match(reply.subject, /^回复：/, '回信标题以「回复：」开头');
});

test('旧档消息缺 from/subject 时 UI 兜底不崩（senderOf 回退上级）', () => {
  const { people, c } = setup();
  c.spine.messages.push({ id: ++c.spine.msgSeq, day: 1, kind: 'broadcast', text: '旧格式消息', read: false });
  const legacy = c.spine.messages[c.spine.messages.length - 1];
  assert.equal(Spine.senderOf(legacy).key, 'boss', '缺 from 回退为上级');
  assert.ok(!legacy.subject, '旧消息无标题（UI 用正文截断兜底）');
  Spine.markRead(c, legacy.id);
  assert.equal(legacy.read, true, '旧消息也能正常标记已读');
});

test('存档往返：from/subject/onboarded 随 career 保存并恢复', () => {
  const { people, c } = setup();
  const mem = new Map(), storage = { setItem: (k, v) => mem.set(k, v), getItem: k => mem.get(k) || null };
  Career.save(storage, 1, { career: c, playerName: '测试', chats: {}, notes: {}, ratings: {} }, people);
  const copy = Career.load(storage, 1);
  const s = copy.state.career.spine;
  assert.equal(s.onboarded, true, 'onboarded 标志持久化');
  assert.ok(s.messages.every(m => m.from && m.subject), '消息字段随存档往返');
  assert.equal(s.messages.length, c.spine.messages.length, 'restore 后不重复推送入职消息');
});
