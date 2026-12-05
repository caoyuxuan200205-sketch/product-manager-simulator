/* 冒烟测试：初始工作信任值（docs/social-relationship-algorithm-design.md §3.0） */
'use strict';
const members=[
  {ref:'npc:same',kind:'colleague',name:'同组同事',person:{attributes:{work:{'沟通影响':70}}}},
  {ref:'npc:cross',kind:'colleague',name:'跨部门同事',person:{attributes:{work:{'沟通影响':30}}}},
  {ref:'npc:lead',kind:'colleague',name:'链上负责人',person:{attributes:{work:{'沟通影响':50}}}},
  {ref:'talent:1',kind:'intern',name:'带教实习生',person:{attributes:{work:{'沟通影响':70}}}},
  {ref:'npc:saved',kind:'colleague',name:'有存档同事',person:{attributes:{work:{}}}},
];
const nodes=[
  {ref:'npc:lead',kind:'unit',unitId:'line-assistant',onPlayerPath:true},
  {ref:'npc:same',kind:'person',unitId:'team-incubator',onPlayerPath:true},
  {ref:'npc:cross',kind:'person',unitId:'team-platform',onPlayerPath:false},
  {ref:'talent:1',kind:'person',unitId:'team-incubator',onPlayerPath:true},
  {ref:'npc:saved',kind:'person',unitId:'team-incubator',onPlayerPath:true},
];
globalThis.Office={roster:()=>members};
globalThis.OrgChart={nodes:()=>nodes,playerUnitId:()=>'team-incubator'};
globalThis.people=[];
const c={day:5,office:{social:{relationships:{'npc:saved':{affection:20,trust:66,completedDays:{},history:[]}}}},spine:{boss:{trust:60}}};
require('../dist/office-social.js');
const S=globalThis.OfficeSocial;
const cases=[['npc:same','同组同事(沟通70)'],['npc:cross','跨部门(沟通30)'],['npc:lead','链上负责人(沟通50)'],['talent:1','带教实习生(沟通70)'],['npc:saved','已有存档trust=66'],['npc:boss','上级(同步spine)']];
let pass=true;
for(const [ref,label] of cases){
  const r=S.relationship(c,ref);
  console.log(`${label}: trust=${r.trust}`);
}
const t1=S.relationship(c,'npc:same').trust,t2=S.relationship(c,'npc:same').trust;
if(t1!==t2){console.error('✗ 确定性失败：同一 ref 两次读取结果不同');pass=false;}else console.log('✓ 确定性：两次读取一致');
const all=members.map(m=>S.relationship(c,m.ref).trust);
if(all.some(t=>t<0||t>100)){console.error('✗ 越界');pass=false;}else console.log('✓ 全部在 0-100 内');
const saved=S.relationship(c,'npc:saved').trust;
if(saved!==66){console.error('✗ 存档值被覆盖');pass=false;}else console.log('✓ 已有存档 trust=66 未被覆盖');
const boss=S.relationship(c,'npc:boss').trust;
if(boss!==60){console.error('✗ 上级信任未同步 spine');pass=false;}else console.log('✓ 上级信任=60（与 spine 同步）');
console.log(pass?'ALL PASS':'FAILED');
process.exit(pass?0:1);
