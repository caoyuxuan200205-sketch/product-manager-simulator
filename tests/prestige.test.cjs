/* 行业声望系统 v0.7.1 单元测试
 * 覆盖 10 档映射、origin 注入、公司乘数、老存档迁移、多版本递减、爆款加成。
 */
const test=require('node:test'),assert=require('node:assert/strict');
global.window=global;global.addEventListener=()=>{};
global.document={addEventListener(){},getElementById(){return null;},querySelector(){return null;}};
const Prestige=require('../dist/prestige.js');global.Prestige=Prestige;
const Pool=require('../dist/internPool.js');global.InternPool=Pool;

/* ===== 常量校验 ===== */
test('RANKS 为 10 档指数级且门槛单调',()=>{
  const ranks=Prestige.RANKS;
  assert.equal(ranks.length,10,'应为 10 档');
  // 由高到低排列：min 递减
  for(let i=0;i<ranks.length-1;i++){
    assert.ok(ranks[i].min>ranks[i+1].min,`档 ${i} (${ranks[i].min}) 应 > 档 ${i+1} (${ranks[i+1].min})`);
  }
  // 阶梯比 ≈ 2.5–3（允许少量上浮到 3.5，因为从 nobody→newcomer 的 0→30 是特例）
  const lows=ranks.slice().reverse().map(r=>r.min);
  for(let i=2;i<lows.length;i++){
    const ratio=lows[i]/lows[i-1];
    assert.ok(ratio>=2.2&&ratio<=3.5,`档 ${i}/${i-1} 比 ${ratio.toFixed(2)} 偏离 2.5–3.5`);
  }
  // 末档是 immortal = 80000，初始化档是 nobody = 0
  assert.equal(ranks[0].id,'immortal');
  assert.equal(ranks[ranks.length-1].id,'nobody');
});

test('API 常量与现行配置一致',()=>{
  assert.equal(Prestige.MAX,Infinity,'MAX 改为 Infinity');
  assert.deepEqual(Prestige.MILESTONE_POINTS,{1:1,2:2,3:4,4:8,5:15,6:25});
  assert.deepEqual(Prestige.CONTEST_POINTS,{1:15,2:10,3:6});
  assert.deepEqual(Prestige.HACKATHON_POINTS,{1:5,2:3,3:2});
  assert.deepEqual(Prestige.VERSION_DECAY,[1.0,0.6,0.4,0.25]);
  assert.equal(Prestige.LEGACY_SCALE,3);
});

/* ===== 10 档映射：每个门槛两侧各验证一次 ===== */
test('rankOf 覆盖全档 10 个门槛',()=>{
  const checks=[
    [0,'nobody'],[29,'nobody'],[30,'newcomer'],[99,'newcomer'],
    [100,'rising'],[299,'rising'],[300,'star'],[799,'star'],
    [800,'leader'],[1999,'leader'],[2000,'master'],[4999,'master'],
    [5000,'icon'],[11999,'icon'],[12000,'legend'],[29999,'legend'],
    [30000,'hall_of_fame'],[79999,'hall_of_fame'],[80000,'immortal'],
    [150000,'immortal']
  ];
  for(const [score,id] of checks){
    assert.equal(Prestige.rankOf(score).id,id,`score=${score} → ${id}`);
  }
});

/* ===== 无上限 & 大数缩写 ===== */
test('score 无上限且 peak / lifetime 同步增长',()=>{
  const c={day:1};
  Prestige.add(c,{id:'a',amount:5000,reason:'破千',source:'contest'});
  assert.equal(c.prestige.score,5000);
  assert.equal(c.prestige.peak,5000);
  assert.equal(c.prestige.lifetime,5000);
  Prestige.add(c,{id:'b',amount:100000,reason:'进阶',source:'contest'});
  assert.equal(c.prestige.score,105000,'无上限累积');
  assert.equal(c.prestige.peak,105000);
  assert.equal(c.prestige.lifetime,105000);
});

test('formatShort 大数缩写',()=>{
  assert.equal(Prestige.formatShort(0),'0');
  assert.equal(Prestige.formatShort(999),'999');
  assert.equal(Prestige.formatShort(1234),'1.2k');
  assert.equal(Prestige.formatShort(12500),'13k');
  assert.equal(Prestige.formatShort(1234567),'1.2M');
});

/* ===== 公司乘数应用 ===== */
test('add 应用公司乘数，origin 事件除外',()=>{
  /* startup ×1.5 */
  const startup={day:1,company:{id:'startup'},companyTier:'startup'};
  Prestige.add(startup,{id:'launch:1',amount:10,reason:'冠军',source:'contest'});
  assert.equal(startup.prestige.score,15,'startup 加分 ×1.5');
  assert.equal(startup.prestige.history[0].rawAmount,10);
  assert.equal(startup.prestige.history[0].mult,1.5);

  /* unicorn ×1.0 */
  const unicorn={day:1,company:{id:'unicorn'},companyTier:'unicorn'};
  Prestige.add(unicorn,{id:'launch:2',amount:10,reason:'冠军',source:'contest'});
  assert.equal(unicorn.prestige.score,10);

  /* bigtech ×0.7 */
  const bigtech={day:1,company:{id:'bigtech'},companyTier:'bigtech'};
  Prestige.add(bigtech,{id:'launch:3',amount:10,reason:'冠军',source:'contest'});
  assert.equal(bigtech.prestige.score,7,'bigtech 加分 ×0.7 = 7（10×0.7）');

  /* origin 事件无论公司乘数都是 1.0 */
  Prestige.injectOrigin(bigtech,'bigtech');
  assert.equal(bigtech.prestige.score,87,'origin 80 + 大厂冠军 7');

  /* 不传 companyTier 也不会崩 */
  const bare={day:1};
  const r=Prestige.add(bare,{id:'x',amount:10,reason:'默认',source:'contest'});
  assert.equal(bare.prestige.score,10,'默认公司乘数兜底 1.0');
  assert.equal(r.record.mult,1.0);
});

/* ===== origin 注入 ===== */
test('injectOrigin 三条公司路线初始声望',()=>{
  const startup={day:1,company:{id:'startup',name:'无界AI实验室',tierName:'种子轮初创'},companyTier:'startup'};
  const r1=Prestige.injectOrigin(startup);
  assert.equal(startup.prestige.score,0,'startup 初始 0');
  assert.equal(r1.record.source,'origin');
  assert.equal(startup.prestige.awarded['origin:startup'],true);

  const unicorn={day:1,company:{id:'unicorn',name:'云渊智能',tierName:'C 轮明星独角兽'},companyTier:'unicorn'};
  Prestige.injectOrigin(unicorn);
  assert.equal(unicorn.prestige.score,30);

  const bigtech={day:1,company:{id:'bigtech',name:'星云互娱',tierName:'大厂核心'},companyTier:'bigtech'};
  Prestige.injectOrigin(bigtech);
  assert.equal(bigtech.prestige.score,80,'bigtech 初始 80');
});

test('injectOrigin 幂等（同 id 重复注入不加分）',()=>{
  const c={day:1,company:{id:'unicorn'},companyTier:'unicorn'};
  Prestige.injectOrigin(c);
  const score1=c.prestige.score;
  const r2=Prestige.injectOrigin(c);
  assert.equal(r2.applied,false);
  assert.equal(c.prestige.score,score1);
});

/* ===== 老存档迁移 ===== */
test('legacyMigrated ×3 放大后再触发 injectOrigin 跳过',()=>{
  /* 模拟老存档：score=80，有 5 条履历，legacyMigrated 未设 */
  const c={day:60,prestige:{score:80,history:[
    {id:'launch:a',amount:4,before:76,after:80,day:12,source:'project',reason:'A上线'},
    {id:'launch:b',amount:5,before:71,after:76,day:8,source:'project',reason:'B上线'},
    {id:'milestone:c',amount:6,before:65,after:71,day:5,source:'analytics',reason:'里程碑'},
    {id:'milestone:d',amount:6,before:59,after:65,day:3,source:'analytics',reason:'里程碑'},
    {id:'contest:e',amount:10,before:49,after:59,day:1,source:'contest',reason:'冠军'}
  ],awarded:{},launchCount:{}}};
  const p=Prestige.ensure(c);
  assert.equal(p.score,240,'×3 放大');
  assert.equal(p.legacyMigrated,true);
  assert.match(p.legacyNote,/声望系统 v0\.7 重构/);
  /* 履历里的 amount/before/after 也被放大 */
  assert.equal(c.prestige.history[0].amount,12);
  assert.equal(c.prestige.history[0].after,240);
  /* 此时再 injectOrigin 不再叠加 */
  const r=Prestige.injectOrigin(c,'unicorn');
  assert.equal(r.applied,false);
  assert.equal(c.prestige.score,240);
});

test('新存档（score=0 无 history）不触发迁移',()=>{
  const c={day:1};
  Prestige.ensure(c);
  assert.equal(!c.prestige.legacyMigrated,true,'新号不标 legacyMigrated');
});

/* ===== fromLaunch 多版本递减 ===== */
test('fromLaunch 同产品多版本递减 + 爆款加成',()=>{
  const c={day:30};
  const product={id:'app',name:'小红书新增'};
  /* v1 sat=75 base=2+3=5 ×1.0=5 */
  assert.equal(Prestige.fromLaunch(c,product,{day:30,version:'v1.0',satisfaction:75},{id:'pj-1'}).amount,5);
  /* v2 sat=85 base=2+4=6 ×0.6=4 */
  assert.equal(Prestige.fromLaunch(c,product,{day:31,version:'v2.0',satisfaction:85},{id:'pj-2'}).amount,4);
  /* v3 sat=80 base=2+4=6 ×0.4=2 */
  assert.equal(Prestige.fromLaunch(c,product,{day:32,version:'v3.0',satisfaction:80},{id:'pj-3'}).amount,2);
  /* v4 sat=80 ×0.25=2 */
  assert.equal(Prestige.fromLaunch(c,product,{day:33,version:'v4.0',satisfaction:80},{id:'pj-4'}).amount,2);
  /* v4 sat=95 base=2+4=6 ×0.25=2 + 爆款 +10 = 12 */
  assert.equal(Prestige.fromLaunch(c,product,{day:34,version:'v4.1',satisfaction:95},{id:'pj-5'}).amount,12);
  /* v4 sat=90 +5 = 2+5=7 */
  assert.equal(Prestige.fromLaunch(c,product,{day:35,version:'v4.2',satisfaction:90},{id:'pj-6'}).amount,7);
});

test('fromLaunch sat<40 不加分',()=>{
  const c={day:1};
  const r=Prestige.fromLaunch(c,{id:'x',name:'失败品'},{day:1,satisfaction:30},{id:'pj'});
  assert.equal(r.applied,false);
  assert.equal(r.reason,'low-satisfaction');
});

/* ===== 里程碑 tier 5/6 加分 ===== */
test('MILESTONE_POINTS tier 5/6 用新值',()=>{
  const c={day:1};
  assert.equal(Prestige.fromMilestone(c,{id:'p',name:'P'},{id:'users_50000',tier:5,label:'5万',day:1}).amount,15);
  assert.equal(Prestige.fromMilestone(c,{id:'p',name:'P'},{id:'users_200000',tier:6,label:'20万',day:1}).amount,25);
  assert.equal(Prestige.fromMilestone(c,{id:'p',name:'P'},{id:'users_10000',tier:4,label:'1万',day:1}).amount,8);
});

/* ===== contest 分数档 15/10/6 ===== */
test('CONTEST_POINTS 15/10/6',()=>{
  const c={day:1};
  /* 同一 (month, awardId, tier) 只计一次最佳名次（玩家同月不能兼冠亚） */
  assert.equal(Prestige.fromContest(c,{awardId:'growth',awardName:'晨曦奖',tier:'pro',tierName:'进阶组',rank:1},'2026-05').amount,15);
  /* 同月同 tier 不同名次被幂等拦截 */
  const r2=Prestige.fromContest(c,{awardId:'growth',tier:'pro',rank:2},'2026-05');
  assert.equal(r2.applied,false);
  /* 不同 tier 允许多次加分 */
  assert.equal(Prestige.fromContest(c,{awardId:'growth',tier:'rookie',rank:3},'2026-05').amount,6);
  /* 4 名外不入档 */
  const r4=Prestige.fromContest(c,{awardId:'growth',tier:'pro',rank:4},'2026-05');
  assert.equal(r4.applied,false);
  assert.equal(r4.reason,'unranked');
});

/* ===== 历史幂等 ===== */
test('同一 id 不重复加分（防刷）',()=>{
  const c={day:1};
  const e={id:'contest:2026-05:growth:pro',amount:15,source:'contest'};
  assert.equal(Prestige.add(c,e).amount,15);
  assert.equal(Prestige.add(c,e).applied,false);
  assert.equal(c.prestige.score,15);
});

/* ===== summary 字段 ===== */
test('summary 暴露 company / progress / nextRank',()=>{
  const c={day:1,company:{id:'bigtech',name:'星云互娱',tierName:'大厂核心'},companyTier:'bigtech'};
  /* 50 × 0.7 = 35（bigtech 加分），injectOrigin +80 */
  Prestige.add(c,{id:'a',amount:50,reason:'add',source:'contest'});
  Prestige.injectOrigin(c);
  const s=Prestige.summary(c);
  assert.equal(s.score,35+80);
  assert.equal(s.rank.id,'rising','115 在 100–300 段 → rising');
  assert.equal(s.nextRank.id,'star');
  assert.equal(s.progress>0&&s.progress<100,true);
  assert.equal(s.company.id,'bigtech');
  assert.equal(s.company.mult,0.7);
  assert.equal(s.recentDelta,35+80);
});
