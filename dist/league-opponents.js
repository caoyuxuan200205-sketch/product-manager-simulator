/* Deterministic club identities, rotation and bounded progression. No player scaling. */
(function(root){
 'use strict';
 const C=root.CombatCatalog||(typeof require==='function'?require('./combat-catalog.js'):null);
 const Health=root.CombatHealth||(typeof require==='function'?require('./combat-health.js'):null),Mana=root.CombatMana||(typeof require==='function'?require('./combat-mana.js'):null);
 const VERSION=1,clone=x=>JSON.parse(JSON.stringify(x));
 const P={support:'packaging_master',carry:'hidden_genius',burst:'overachiever',finish:'gold_plated_hopper',counter:'rebel_geek',grow:'sincere_beginner'};
 const CLUBS={
  tencent:{name:'生态协防',style:'protect',profiles:['support','carry','grow'],brief:'以护盾和强化保护输出，利用协同拉长优势。'},
  alibaba:{name:'平台攻坚',style:'control',profiles:['counter','burst','support'],brief:'先处理护盾与强化，再用爆发打开缺口。'},
  bytedance:{name:'高速实验',style:'burst',profiles:['burst','finish','support'],brief:'偏重前期伤害与低血线收割，自保能力相对有限。'},
  meituan:{name:'高频消耗',style:'attrition',profiles:['support','carry','grow'],brief:'以中毒和削弱持续施压，争取后续行动收益。'},
  jd:{name:'供应链铁壁',style:'protect',profiles:['carry','counter','grow'],brief:'用厚实血线与护盾承接压力，再稳定反击。'},
  kuaishou:{name:'共创续航',style:'sustain',profiles:['grow','burst','support'],brief:'通过恢复和吸血延长战线，保护队友继续输出。'},
  baidu:{name:'知识破局',style:'control',profiles:['counter','carry','support'],brief:'重视破盾与蓄力攻击，针对强化型阵容。'},
  huawei:{name:'工程反制',style:'control',profiles:['counter','carry','grow'],brief:'以破盾、驱散和反制应对对手的防守体系。'},
  netease:{name:'创意长线',style:'sustain',profiles:['grow','carry','support'],brief:'重视局内成长与恢复，拖入后程更有威胁。'},
  bilibili:{name:'热度冲锋',style:'burst',profiles:['burst','support','finish'],brief:'爆发与削弱配合，尽快压低敌方血线。'},
  xiaomi:{name:'效率突击',style:'burst',profiles:['finish','counter','burst'],brief:'利用穿透与收割招式，追求高效击倒。'},
  xiaohongshu:{name:'趋势施压',style:'attrition',profiles:['support','finish','grow'],brief:'以削弱、持续伤害和灵活自保制造压力。'},
  didi:{name:'调度守护',style:'protect',profiles:['carry','grow','counter'],brief:'保持成员存活，通过支援争取反击窗口。'},
  pinduoduo:{name:'增长抢攻',style:'burst',profiles:['burst','finish','counter'],brief:'以生命代价换取火力，优先争取快速减员。'},
  trip:{name:'旅程续航',style:'sustain',profiles:['grow','support','carry'],brief:'侧重恢复、护盾与后程成长，避免过早减员。'}
 };
 const PHASES=['开局磨合','战术成型','体系展开','争位冲刺','收官全力'];
 const hash=s=>{let n=2166136261;for(const ch of s)n=Math.imul(n^ch.charCodeAt(0),16777619);return n>>>0;};
 function context(c,clubId,round){
  const league=root.League.ensure(c),tactic=CLUBS[clubId];if(!tactic)throw Error('这家公司没有联赛对手档案。');
  const r=Math.max(1,Math.min(30,Number(round)||league.currentRound+1)),phase=Math.floor((r-1)/6),season=league.season;
  const growth=Math.min(11,phase+(season-1)*2),level=1+growth,unlocks=Math.min(4,phase+season-1);
  return {version:VERSION,clubId,season,round:r,phase:PHASES[phase],level,growth,unlocks,tactic:clone(tactic)};
 }
 function archetype(p,index,tactic){
  if(index===0)return P[tactic.profiles[0]];
  if(index===1)return P[tactic.profiles[1]];
  if(index===2)return P.grow;
  if(index===3)return P[tactic.profiles[2]];
  return [P.carry,P.finish,P.counter,P.support][index-4]||P.support;
 }
 function skillScore(id,style){
  const s=C.skills[id],has=type=>s.effects.some(e=>e.type===type),status=key=>s.effects.some(e=>e.status===key);
  let score=0;for(const e of s.effects)if(e.type==='damage')score+=(e.power||0)*(e.hits||1)*8;
  if(has('heal')||status('regen'))score+=style==='sustain'?14:5;
  if(has('shield'))score+=style==='protect'?13:5;
  if(status('focus')||status('charge'))score+=style==='protect'?10:5;
  if(has('dispel')||has('break-shield')||status('counter'))score+=style==='control'?13:4;
  if(status('poison')||status('burn')||status('weak')||status('exposed'))score+=style==='attrition'?15:6;
  if(style==='burst'&&(has('damage')||has('lifesteal')))score+=8;
  return score;
 }
 function loadout(pool,ctx,ref,canEquipSharedHeal){
  const remaining=pool.school?['burst',pool.skills[6],'heal',pool.skills[7]]:pool.skills.filter(id=>!pool.initial.includes(id)).sort((a,b)=>Number(['burst','heal'].includes(a))-Number(['burst','heal'].includes(b)));
  const advanced=remaining.slice(0,ctx.unlocks),learned=[...pool.initial,...advanced];if(!advanced.length)return {skills:[...pool.initial],learned};
  const ranked=learned.filter(id=>id!=='strike').sort((a,b)=>skillScore(b,ctx.tactic.style)-skillScore(a,ctx.tactic.style)||pool.skills.indexOf(a)-pool.skills.indexOf(b));
  const selected=[],add=id=>{if(id&&!selected.includes(id))selected.push(id);};
  add(ranked.find(id=>C.skills[id].effects.some(e=>e.type==='damage')));
  add(ranked.find(id=>!['enemy','highest-enemy','all-enemies'].includes(C.skills[id].target)));
  // A trained extra move gets a real slot, with deterministic tactical rotation.
  add(advanced[(Math.floor((ctx.round-1)/2)+hash(ref))%advanced.length]);
  for(const id of ranked)if(selected.length<3)add(id);
  const equipped=selected.slice(0,3);
  const healSlot=equipped.indexOf('heal');
  if(!canEquipSharedHeal&&healSlot>=0){
   // Keep the rest of the kit intact and replace a second heal with utility first.
   const available=ranked.filter(id=>!equipped.includes(id));
   equipped[healSlot]=available.find(id=>!C.skills[id].effects.some(e=>e.type==='damage'))||available[0];
  }
  return {skills:['strike',...equipped],learned};
 }
 function fighter(p,index,ctx,canEquipSharedHeal){
  const base=C.profiles['archetype:'+archetype(p,index,ctx.tactic)],ref='league:'+p.id,S=root.CombatSchools;
  const pool=ctx.schoolVersion===1&&S?S.profile(base,S.schools[S.assigned(ref,p)]):base,kit=loadout(pool,ctx,ref,canEquipSharedHeal);
  const abilities=Object.fromEntries(Object.entries(p.abilities).map(([k,v])=>[k,Math.min(100,Math.max(v,Math.min(v+ctx.growth,p.potential??99)))]));
  const f={ref,name:p.name,portraitId:p.portraitId,gender:p.gender,role:pool.school?pool.role:p.roleLabel,profile:pool.id,...(pool.school?{school:pool.school}:{}),constitution:p.constitution,abilities,skills:kit.skills,level:ctx.level,aiStyle:ctx.tactic.style,leagueTraining:{version:VERSION,season:ctx.season,round:ctx.round,learned:kit.learned}};
  f.health=Health.calculate(f);f.maxHp=f.health.maxHp;f.mana=Mana.calculate(f);f.maxMp=f.mana.maxMp;return f;
 }
 function scouting(c,clubId,round){
  const ctx=context(c,clubId,round),squad=root.League.squad(c,clubId).sort((a,b)=>Number(a.id.split('_').pop())-Number(b.id.split('_').pop())||a.id.localeCompare(b.id));if(squad.length<8)throw Error('联赛对手名单不完整。');
  if(c.combat?.schoolVersion===1||c.combat?.schoolOpponentsVersion===1)ctx.schoolVersion=1;
  // The captain anchors the identity; the other seven all enter the rotation.
  // Early season-one pairs start with the young star and a rotation player.
  const ring=[2,7,4,5,3,6,1],offset=((ctx.round-1)*2+(ctx.season-1)*3)%ring.length,slots=[0,ring[offset],ring[(offset+1)%ring.length]];
  // Assign the shared heal to one starter. Personal and school skills keep their slots.
  const medic=slots.reduce((best,index)=>squad[index].abilities.execution>squad[best].abilities.execution?index:best);
  return {...ctx,slots,rotation:'核心领衔 · 双人轮换',fighters:slots.map(index=>fighter(squad[index],index,ctx,index===medic))};
 }
 const lineup=(c,clubId,round)=>scouting(c,clubId,round).fighters;
 const api={VERSION,CLUBS,PHASES,scouting,lineup};root.LeagueOpponents=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
