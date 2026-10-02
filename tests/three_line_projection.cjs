/* 三路线推演冒烟 · 行业声望系统 v0.7
 * 验证 startup / unicorn / bigtech 三种公司路线在 1/3/5/10/20 年的累计声望
 * 与策划 §4.7.4 的"开局 → 持平 → 反超 → 碾压"走势吻合。
 *
 * 口径：每年一笔 rawAmount=100 的加成事件（与策划 §4.7.4 的"假设每年基础加分 100"对齐）。
 * 用法：node tests/three_line_projection.cjs
 */
'use strict';
const P=require('../dist/prestige.js');
const Pool=require('../dist/internPool.js');global.InternPool=Pool;

const TIERS=['startup','unicorn','bigtech'];
const YEARS=[1,3,5,10,20];
const ANNUAL_BASE=100;  // rawAmount per year, 与策划对齐

function simulate(tierId){
  const c={day:1,company:{id:tierId,name:Pool.COMPANY_TIERS[tierId].name,tierName:Pool.COMPANY_TIERS[tierId].tierName},companyTier:tierId};
  P.injectOrigin(c);
  const checkpoints={open:c.prestige.score};
  const maxYear=Math.max(...YEARS);
  for(let year=1;year<=maxYear;year++){
    c.day=year*250;
    /* 每年 1 笔 100 rawAmount：用大数小步数避免日级别粒度的幂等噪声 */
    P.add(c,{
      id:`sim:${tierId}:${year}`,
      amount:ANNUAL_BASE,
      reason:`Y${year} 业务沉淀`,
      source:'project'
    });
    if(YEARS.includes(year))checkpoints[`y${year}`]=c.prestige.score;
  }
  return checkpoints;
}

console.log('==== 三路线累计声望推演（基线：每年 100 rawAmount）====');
const header=['公司','开局',...YEARS.map(y=>`${y}年`),'10年倍数'];
console.log(header.join(' | '));
const ref=[];
for(const tier of TIERS){
  const r=simulate(tier);
  ref.push(r);
  const row=[`${tier}（${Pool.COMPANY_TIERS[tier].prestigeLabel}）`,String(r.open)];
  for(const y of YEARS)row.push(String(r[`y${y}`]));
  row.push((r.y10/Math.max(1,r.open)).toFixed(1)+'×');
  console.log(row.join(' | '));
}

console.log('\n==== 相对差异（startup − bigtech）====');
const my=ref[0],uc=ref[1],bt=ref[2];
const diff=(a,b)=>`${a-b>=0?'+':''}${a-b}（${a-b>=0?'startup':'bigtech'} 领先）`;
console.log(`开局 ${my.open} vs ${bt.open} → ${diff(my.open,bt.open)}`);
for(const y of YEARS)console.log(`${y}年 ${my[`y${y}`]} vs ${bt[`y${y}`]} → ${diff(my[`y${y}`],bt[`y${y}`])}`);

console.log('\n==== 关键节点校验（策划 §4.7.4） ====');
const checks=[
  {label:`开局 bigtech 领先 startup ≥ 50 分`,pass:bt.open-my.open>=50},
  {label:`1 年 三方收敛到相近（差 ≤30 分）`,pass:Math.abs(my.y1-uc.y1)<=30&&Math.abs(my.y1-bt.y1)<=30&&Math.abs(uc.y1-bt.y1)<=30},
  {label:`3 年 startup 反超 bigtech ≥ 100 分`,pass:my.y3-bt.y3>=100},
  {label:`5 年 startup ≥ bigtech × 1.5`,pass:my.y5>=bt.y5*1.5},
  {label:`10 年 startup ≥ bigtech × 1.9`,pass:my.y10>=bt.y10*1.9},
  {label:`20 年 startup ≥ bigtech × 2.0`,pass:my.y20>=bt.y20*2.0}
];
let allPass=true;
for(const c of checks){
  console.log(`${c.pass?'✓':'✗'} ${c.label}`);
  if(!c.pass)allPass=false;
}
if(!allPass){console.error('\n三路线走势与策划 §4.7.4 不符！');process.exit(1);}
console.log('\n✓ 三路线推演通过（与策划 §4.7.4 表对得上）');
