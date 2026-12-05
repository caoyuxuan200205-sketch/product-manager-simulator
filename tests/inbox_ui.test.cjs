// 收件箱 UI 渲染冒烟测试（headless，无浏览器）
// 用 vm 在全局作用域加载 career-ui.js，直接断言 messagesPage() 产出的 HTML。
// 覆盖：收件箱双栏结构、消息行、发件人头像类、入职消息可见、筛选过滤、decision 选项、阅读面板切换。
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

global.window = global;
global.addEventListener = () => {};
global.document = { addEventListener() {}, getElementById() { return null; } };
const Pool = require('../dist/internPool.js');
require('../dist/office-messages.js'); require('../dist/meeting-ui.js'); require('../dist/project.js'); require('../dist/mindset.js'); require('../dist/spine.js');
const Career = require('../dist/career.js'); global.Career = Career;

global.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
global.heading = (t, s) => `<h1>${t}</h1><p>${s}</p>`;
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../dist/career-ui.js'), 'utf8'));

function boot() {
  const people = Pool.buildTalentPool();
  const c = Career.init(people);
  c.cash = 999999;
  for(const m of c.spine.messages)m.officeNotice={day:c.day,minute:540,shown:true};
  global.people = people;
  global.state = { career: c };
  return { people, c };
}
const count = (html, needle) => html.split(needle).length - 1;

test('收件箱：双栏结构 + 消息行 + 未读点', () => {
  const { c } = boot();
  const html = messagesPage();
  assert.match(html, /class="ibx-layout"/, '左列表右阅读的双栏容器');
  assert.match(html, /class="panel ibx-list"/, '左侧列表面板');
  assert.match(html, /class="ibx-rows"/, '消息行容器');
  assert.match(html, /class="panel ibx-read"/, '右侧阅读面板');
  assert.equal(count(html, 'data-action="msg-open"'), c.spine.messages.length, '每条消息一行');
  assert.ok(count(html, 'class="ibx-dot"') === c.spine.messages.length, '未读消息带蓝点');
});

test('收件箱：显示发件人身份与标题（HR + 上级）', () => {
  const html = messagesPage();
  assert.match(html, /ibx-av hr/, 'HR 头像类');
  assert.match(html, /ibx-av boss/, '上级头像类');
  assert.match(html, /入职会议邀请/, 'HR 会议邀请进列表');
  assert.match(html, /目标对齐/, '上级消息标题进列表');
  assert.match(html, /林悦/, 'HR 姓名');
  assert.match(html, /周砚/, '上级姓名');
});

test('收件箱：默认选中最新一条并在阅读面板展示标题与正文', () => {
  const { c } = boot();
  const latest = c.spine.messages[c.spine.messages.length - 1];
  const html = messagesPage();
  assert.match(html, /class="ibx-subject"/, '阅读面板有标题');
  assert.ok(html.includes(esc(latest.subject)), '默认阅读最新消息的标题');
  assert.match(html, /class="ibx-body"/, '阅读面板有正文容器');
});

test('收件箱：筛选 = 未读 / HR 生效', () => {
  const { c } = boot();
  global.state.msgFilter = 'hr';
  const hrOnly = messagesPage();
  assert.equal(count(hrOnly, 'data-action="msg-open"'), c.spine.messages.filter(m => m.from === 'hr').length, 'HR 筛选只显示 HR 消息');
  global.state.msgFilter = 'unread';
  const unreadOnly = messagesPage();
  assert.equal(count(unreadOnly, 'data-action="msg-open"'), c.spine.messages.filter(m => !m.read).length, '未读筛选只显示未读');
  global.state.msgFilter = 'all';
});

test('历史消息：decision 留下继续沟通入口，不直接结算选项', () => {
  const { people, c } = boot();
  const p = people.find(x => x.archetypeId === 'sincere_beginner');
  p.revealed = true; p.state = '已面试'; p.offerRoll = 0.05;
  Career.send(c, people, p, Math.min(600, Mindset.expectedSalary(p) + 20));
  Career.next(c, people); Career.next(c, people);
  assert.equal(p.state, '已入职');
  Spine.onMemberLeft(c, p);
  const msg = c.spine.messages.find(m => m.kind === 'decision' && m.resolved === null);
  msg.officeNotice={day:c.day,minute:540,shown:true};
  global.state.msgId = msg.id;
  const html = messagesPage();
  assert.match(html, /data-meeting="open"/, '历史记录提供回到现场继续沟通的入口');
  assert.equal(count(html, 'data-action="spine-decision"'), 0, '历史记录不直接结算事件');
  assert.match(html, /class="ibx-tag dec">必须回复/, '列表出现红色「必须回复」标签');
  assert.match(html, /class="ibx-row[^"']* urgent/, '待回复消息行使用紧急样式');
  assert.match(html, /class="panel ibx-read urgent"/, '阅读面板使用紧急样式');
  assert.match(html, /紧急事项 · 必须回复/, '阅读面板明确提示当天必须处理');
  assert.match(html, /data-msgfilter="urgent"/, '提供紧急事项筛选');
});

test('收件箱：待验收消息提供项目直达按钮，旧存档消息也能回溯匹配', () => {
  const { c } = boot();
  const pr=c.projects.find(p=>p.kind==='main'),task=pr.tasks[0];
  task.status='待验收';
  Spine.onTaskReview(c,pr,task);
  const msg=c.spine.messages.at(-1);msg.officeNotice={day:c.day,minute:540,shown:true};global.state.msgId=msg.id;
  let html=messagesPage();
  assert.match(html,/class="ibx-project-jump"/);
  assert.match(html,/data-action="message-open-project"/);
  assert.ok(html.includes(`data-project-id="${pr.id}"`),'携带项目 ID');
  assert.ok(html.includes(`data-task-id="${task.id}"`),'携带任务 ID');
  assert.match(html,/前往项目验收/);
  delete msg.projectTarget;
  html=messagesPage();
  assert.match(html,/data-action="message-open-project"/,'旧消息缺少定位字段时仍按正文回溯对应待验收任务');
});


test('历史消息不暴露未送达的内容，点击记录不自动进入事件弹窗', () => {
 const { c }=boot();
 const id=++c.spine.msgSeq;
 c.spine.messages.push({id,day:c.day,from:'boss',kind:'decision',read:false,resolved:null,subject:'尚未送达',text:'未来的选择',options:[{label:'确认'}],officeNotice:{day:c.day,minute:900,shown:false}});
 global.state.msgId=id;
 assert.equal(messagesPage().includes('尚未送达'),false);
 c.spine.messages.at(-1).officeNotice.shown=true;
 assert.match(messagesPage(),/尚未送达/);
 let modalCalls=0;global.modal=()=>modalCalls++;global.persistCareer=()=>{};global.render=()=>{};
 handleCareerAction('msg-open',{id},null);
 assert.equal(modalCalls,0);
 assert.equal(c.spine.messages.at(-1).resolved,null);
});
