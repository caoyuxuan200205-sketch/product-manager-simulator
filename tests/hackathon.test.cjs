const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;
global.Prestige=require('../dist/prestige.js');
const H=require('../dist/hackathon.js');
const team=()=>Array.from({length:4},(_,id)=>({id,name:['林舟','许宁','沈景年','江月'][id],portraitId:id,state:'已入职',archetype:{realAbilities:{product:65+id*4,ai:85-id*8,data:60+id*8,execution:70+id*3}}}));
const boot=()=>({c:{day:1,ap:6,cash:1000,player:{name:'陈默'},company:{name:'向光科技'}},people:team()});
test('五岗适配取四项真实基础能力加权，玩家与人物档案数值一致',()=>{
  const {c,people}=boot();c.player.traitTitle='技术共鸣';
  people[0].realAbilities={product:81,ai:92,data:74,execution:68};
  const roster=H.roster(c,people),player=roster[0],member=roster.find(p=>p.id==='0');
  assert.deepEqual(player.abilities,{product:76,ai:84,data:75,execution:78});
  assert.deepEqual(member.abilities,people[0].realAbilities);
  assert.equal(H.ability(member,'pitch'),81*.55+68*.45);
  assert.equal(H.ability(member,'product'),81*.7+68*.3);
  assert.equal(H.ability(member,'research'),81*.55+74*.45);
  assert.equal(H.ability(member,'intel'),74*.7+81*.3);
  assert.equal(H.ability(member,'dev'),92*.75+68*.25);
});
function input(c,people,overrides={}){return {...H.draft(c,people),...overrides};}
function run(c,choice='listen'){while(H.active(c).phase==='live'){const m=H.active(c);if(m.pending)H.decide(c,m.pending.options.some(o=>o.id===choice)?choice:m.pending.options[0].id);else H.step(c);}H.pitch(c,'honest');return H.active(c);}
test('报名校验先于扣费：不足行动力、离职成员、冷却与重复报名',()=>{
  const {c,people}=boot();const d=input(c,people);c.ap=1;assert.throws(()=>H.start(c,people,d),/行动力/);assert.equal(c.ap,1);c.ap=6;
  const invalid=structuredClone(d);invalid.assignments.dev='999';assert.throws(()=>H.start(c,people,invalid),/不在职/);assert.equal(c.ap,6);
  H.start(c,people,d);assert.equal(c.ap,4);assert.throws(()=>H.start(c,people,d),/当前邀请赛/);H.abandon(c);assert.throws(()=>H.start(c,people,d),/第 6/);c.day=6;H.start(c,people,d);assert.equal(H.active(c).edition,2);
});
test('旧存档惰性初始化不改变原有项目或资金',()=>{const {c}=boot();c.projects=[{id:'old'}];H.ensure(c);H.ensure(c);assert.equal(c.cash,1000);assert.deepEqual(c.projects,[{id:'old'}]);assert.equal(c.hackathon.history.length,0);});
test('五岗兼任分摊产出，疲劳降低岗位有效能力',()=>{const {c,people}=boot();const m=H.start(c,people);const p=m.team[0];m.assignments=Object.fromEntries(Object.keys(H.ROLES).map(k=>[k,p.id]));const shared=H.rolePower(m,'dev');const other=m.team.find(x=>x.id!==p.id);for(const k of ['product','research','intel','pitch'])m.assignments[k]=other.id;const solo=H.rolePower(m,'dev');assert.ok(solo>shared*1.5);p.fatigue=70;assert.ok(H.rolePower(m,'dev')<solo);});
test('第 12/24/36 小时强制决策暂停，不能跳过或重复领取决策收益',()=>{const {c,people}=boot();H.start(c,people);for(const hour of [12,24,36]){while(H.active(c).hour<hour)H.step(c);const m=H.active(c);assert.ok(m.pending);assert.equal(H.step(c),false);assert.equal(m.hour,hour);H.decide(c,m.pending.options[0].id);assert.throws(()=>H.decide(c,'listen'),/没有/);}assert.equal(H.active(c).decisions.length,3);});
test('读档后继续模拟，与不中断的战术与结果一致',()=>{const {c,people}=boot();H.start(c,people);for(let i=0;i<9;i++)H.step(c);const loaded=JSON.parse(JSON.stringify(c));run(c);run(loaded);assert.deepEqual(H.active(c).result,H.active(loaded).result);assert.deepEqual(H.active(c).decisions,H.active(loaded).decisions);});
test('对手独立于玩家能力，打法与决策能改变自己的成绩',()=>{const a=boot(),b=boot();H.start(a.c,a.people,input(a.c,a.people,{tactic:'validate'}));H.start(b.c,b.people,input(b.c,b.people,{tactic:'moonshot',pace:'sprint',scope:'bold'}));assert.deepEqual(H.active(a.c).rivals,H.active(b.c).rivals);run(a.c);run(b.c,'vision');assert.notDeepEqual(H.active(a.c).result.scores,H.active(b.c).result.scores);assert.notEqual(H.active(a.c).result.score,H.active(b.c).result.score);});
test('换岗只允许已锁定成员，恢复节奏确实消除疲劳',()=>{const {c,people}=boot();H.start(c,people);H.configure(c,'pace','sprint');for(let i=0;i<6;i++)H.step(c);const m=H.active(c),before=m.team[0].fatigue;H.configure(c,'pace','recover');H.step(c);assert.ok(m.team[0].fatigue<before);assert.throws(()=>H.assign(c,'dev','outsider'),/已报名/);H.assign(c,'dev',m.team[0].id);assert.equal(m.assignments.dev,m.team[0].id);});
test('未完成或不可靠的产品被封顶，现场演示不能凭空获得好成绩',()=>{const {c,people}=boot();const m=H.start(c,people);m.phase='pitch';m.work=10;m.stats.pitch=100;H.pitch(c,'demo');assert.equal(m.stats.pitch,90);assert.ok(m.result.score<=49);assert.equal(m.result.cap,49);});
test('倒序揭晓全部完成才发奖，重复结算和读档不会重复入账',()=>{const {c,people}=boot();H.start(c,people);const m=run(c);for(let i=0;i<3;i++)H.reveal(c);assert.equal(c.cash,1000);assert.equal(H.busy(c),true);H.reveal(c);assert.equal(c.cash,1000+m.result.prize);assert.equal(H.busy(c),false);assert.equal(c.hackathon.history.length,1);const loaded=JSON.parse(JSON.stringify(c));H.finish(loaded);assert.equal(loaded.cash,c.cash);assert.equal(loaded.prestige.score,c.prestige.score);assert.throws(()=>H.reveal(loaded),/没有/);});
test('作品立项保留名称、垂类和决策，重复立项与未完成主线被阻止',()=>{const {c,people}=boot();H.start(c,people,input(c,people,{name:'拾光'}));run(c);for(let i=0;i<4;i++)H.reveal(c);const loaded=JSON.parse(JSON.stringify(c)),m=H.active(loaded),oldProject=global.Project;
  try{global.Project={canCreateProduct:()=>false};assert.throws(()=>H.convert(loaded,people,m.id),/当前产品/);assert.equal(m.productId,undefined);
    global.Project={canCreateProduct:()=>true,createProduct:(career,members,data)=>({id:'real-project',...data})};const product=H.convert(loaded,people,m.id);assert.equal(product.name,'拾光');assert.equal(product.topic,'museum_guide');assert.equal(product.hackathonOrigin.decisions.length,4);assert.equal(H.active(loaded).productId,product.id);assert.throws(()=>H.convert(loaded,people,m.id),/已经立项/);
  }finally{global.Project=oldProject;}
});
test('退赛不发奖，允许恢复日常并保留冷却',()=>{const {c,people}=boot();H.start(c,people);H.abandon(c);assert.equal(c.cash,1000);assert.equal(H.busy(c),false);assert.equal(c.hackathon.nextDay,6);assert.equal(c.hackathon.history.length,0);});
test('真实 Career/Project 集成：比赛阻止跨日，比赛作品进入现有需求评审主线',()=>{
  const Pool=require('../dist/internPool.js');require('../dist/project.js');require('../dist/mindset.js');require('../dist/spine.js');require('../dist/calendar.js');const Career=require('../dist/career.js');global.Career=Career;
  const people=Pool.buildTalentPool(),c=Career.init(people);H.invite(c);H.invite(c);assert.equal(c.spine.messages.filter(m=>m.hackathon).length,1);H.start(c,people);assert.throws(()=>Career.next(c,people),/邀请赛/);const m=H.active(c);run(c);for(let i=0;i<4;i++)H.reveal(c);
  assert.ok(m.result.scores.delivery>=50);const product=H.convert(c,people,m.id);assert.equal(c.product.id,product.id);assert.equal(product.status,'需求评审中');assert.ok(c.projects.some(p=>p.productId===product.id));assert.equal(product.hackathonOrigin.id,m.id);
});

/* ==================== P2：事件池 · 对手情报 · 赛后休整 ==================== */

test('决策事件池（P2）：同参数读档一致，跨届不再复刻同三道题',()=>{
  const seq=(c,people)=>{
    H.start(c,people);const m=H.active(c),t=[];
    for(const hour of [12,24,36]){while(m.hour<hour)H.step(c);t.push(m.pending.title);H.decide(c,m.pending.options[0].id);}
    return t;
  };
  const a=boot(),b=boot();
  assert.deepEqual(seq(a.c,a.people),seq(b.c,b.people),'同届同命题 → 事件序列完全一致（确定性）');
  // 6 届跨命题抽样：12h 事件至少出现 2 种（命题随届数轮换，事件按种子抽卡）
  const {c,people}=boot();c.ap=40;
  const titles=new Set();
  for(let e=1;e<=6;e++){
    H.start(c,people,input(c,people,e%2?{scope:'balance'}:{}));
    const m=H.active(c);
    while(m.hour<12)H.step(c);
    titles.add(m.pending.title);
    H.decide(c,m.pending.options[0].id);
    run(c);for(let i=0;i<4;i++)H.reveal(c);
    c.day+=5;
  }
  assert.ok(titles.size>=2,`6 届 12h 事件出现 ${titles.size} 种（池化生效）`);
  assert.ok(H.EVENTS.length>=12,'事件池规模 ≥12');
});

test('对手进度情报（P2）：确定性、推进单调、42h 冻结、不剧透终审',()=>{
  const {c,people}=boot();
  H.start(c,people);
  const m=H.active(c);
  const drive=until=>{while(m.phase==='live'&&m.hour<until){if(m.pending)H.decide(c,m.pending.options[0].id);else H.step(c);}};
  drive(18);
  const early=H.intel(m);
  assert.deepEqual(H.intel(m),early,'同刻情报确定性（读档一致）');
  assert.equal(early.rivals.length,3);
  drive(42);
  const late=H.intel(m);
  assert.ok(late.rivals.every((r,i)=>r.est>=early.rivals[i].est-5),'推进中对手预估不大幅回落');
  assert.ok(late.rivals.every((r,i)=>r.est>early.rivals[i].est-5)&&late.mine>0,'情报含你的当前综合分');
  // 场边日志已带预估分
  assert.ok(m.logs.some(l=>/预估 \d+ 分居首/.test(l.text)),'6 小时情报日志带预估分');
  drive(48);
  const frozen=H.intel(m);
  assert.deepEqual(frozen.rivals.map(r=>r.est),late.rivals.map(r=>r.est),'42h 后情报冻结快照');
  H.pitch(c,'honest');
  const total=H.active(c).result.rows.filter(x=>!x.you);
  assert.ok(frozen.rivals.reduce((s,r)=>s+r.est,0)<total.reduce((s,x)=>s+x.score,0),'预估总和低于终审总和（保留模糊区间，不剧透名次）');
});

test('赛后休整（P2）：疲劳定天数、项目产能七成、谈心提前唤醒、到期自然恢复',()=>{
  require('../dist/project.js');require('../dist/mindset.js');require('../dist/spine.js');require('../dist/calendar.js');
  global.Career=require('../dist/career.js');
  const Pool=require('../dist/internPool.js'),Mindset=global.Mindset,Project=global.Project;
  const people=Pool.buildTalentPool(),c=global.Career.init(people);
  c.ap=20;
  const hired=people.filter(p=>p.channel==='peer').slice(0,2);
  for(const p of hired){p.state='已入职';p.offer={salary:150};Mindset.onJoin(c,p);}
  H.start(c,people);
  H.configure(c,'pace','sprint');                  // 全程冲刺 → 高疲劳
  const m=run(c);
  for(let i=0;i<4;i++)H.reveal(c,people);          // 结算时传入 people → 挂休整
  const members=m.team.filter(p=>!p.isPlayer);
  assert.ok(members.length>0,'有参赛队员');
  for(const mem of members){
    const p=people.find(x=>String(x.id)===String(mem.id));
    const days=mem.fatigue>50?2:1;
    assert.equal(p.recoveringUntil,c.day+days,`${p.name} 疲劳 ${Math.round(mem.fatigue)} → 休整 ${days} 天`);
  }
  // 归档消息带休整提示
  assert.ok(c.spine.messages.some(x=>/赛后休整/.test(x.text)),'荣誉归档消息列出休整名单');
  // 项目产能 ×0.7（用第一位休整成员坐席验证）
  const p=people.find(x=>String(x.id)===String(members[0].id));
  Project.ensure(c,people);
  const t=c.project.tasks.find(x=>['未开始','进行中'].includes(x.status));
  Project.assignSeat(c,people,t.id,1,p.id);
  const ability=Object.entries(t.weights).reduce((s,[k,w])=>s+(p.archetype.realAbilities[k]||0)*w,0);
  const before=t.progress,room=t.effort-t.progress;
  const lines=Project.tick(c,people);
  const expected=Math.min(room,(14+ability*0.18)*0.7*Project.staffing(c,people,t).speedMul);
  assert.ok(Math.abs(t.progress-before-expected)<0.51,`休整产能七成：推进 ${Math.round(t.progress-before)} ≈ 期望 ${expected.toFixed(1)}`);
  assert.ok(lines.some(l=>l.includes('赛后休整')),'日志标注休整状态');
  // 谈心提前唤醒
  const text=Mindset.talk(c,p);
  assert.match(text,/满状态归队/);
  assert.equal(p.recoveringUntil,undefined,'谈心后休整清除');
  const after=Project.tick(c,people);
  assert.ok(after.every(l=>!l.includes('赛后休整')),'唤醒后不再标注休整');
  // 到期自然恢复
  const q=people.find(x=>String(x.id)===String((members[1]||members[0]).id));
  if(q&&q.recoveringUntil){c.day+=q.recoveringUntil;const done=Project.tick(c,people);assert.ok(done.every(l=>!l.includes('赛后休整')),'休整到期自然恢复');}
});
