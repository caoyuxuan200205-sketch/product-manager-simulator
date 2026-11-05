/* Only loaded by the isolated test page; never relaxes production roster rules. */
(function(root){
 'use strict';
 const clone=x=>JSON.parse(JSON.stringify(x)),keys=['product','ai','data','execution'];
 function catalog(c,people){
  const C=root.CombatCatalog,S=root.CombatSchools,G=root.CareerCombat;
  const entry=(ref,p,group,base,abilities)=>({ref,name:p.name||'你',group,person:p,profile:base.id,school:S.schools[c.combat.schools?.[ref]]?.id||(ref==='player'?'nayina':S.assigned(ref,p)),abilities:clone(abilities)});
  const result=[entry('player',c.player,'玩家',C.profiles.player,c.player.archetype.realAbilities)];
  for(const p of people)result.push(entry('talent:'+p.id,p,'实习生',G.profile('talent:'+p.id,p),p.archetype.realAbilities));
  for(const [id,p]of Object.entries(root.OrgChart.NPCS)){
   const profile=C.profiles['npc:'+id],primary=C.skills[profile.skills[4]].stat;
   result.push(entry('npc:'+id,p,'固定同事',profile,c.combat.npcAbilities['npc:'+id]||{product:72,ai:72,data:72,execution:76,...(keys.includes(primary)?{[primary]:82}:{})}));
  }
  const league=root.League.ensure(c),profiles=new Map();
  for(const club of root.League.CLUBS)for(let round=1;round<=4;round++)for(const f of G.leagueLineup(c,club.id,round))profiles.set(f.ref,f.profile);
  for(const p of league.players)result.push(entry('league:'+p.id,p,'联赛成员',C.profiles[profiles.get('league:'+p.id)],p.abilities));
  return result;
 }
 function draft(c,people){
  const rows=catalog(c,people),current=c.labRoster??={version:1,level:1,ally:[{ref:'player'},null,null],enemy:[{ref:'npc:rd'},null,null]};
  if(current.version!==1)throw Error('测试阵容版本不支持，请重置场景。');
  return {current,rows};
 }
 function pool(row,slot){return root.CombatSchools.profile(root.CombatCatalog.profiles[row.profile],root.CombatSchools.schools[slot.school||row.school]);}
 function fighter(row,slot,side,index,level){
  const p=row.person,profile=pool(row,slot),skills=slot.skills||profile.initial;
  if(skills.length!==4||new Set(skills).size!==4||!skills.includes('strike')||skills.some(id=>!profile.skills.includes(id)))throw Error(row.name+' 请选择四个不重复的本系或通用技能，并保留「在吗？」。');
  const f={ref:'lab:'+side+':'+index,sourceRef:row.ref,name:row.name,portraitId:p.portraitId,appearanceId:p.appearanceId,gender:p.gender,constitution:p.constitution,profile:profile.id,school:profile.school,role:profile.role,abilities:clone(row.abilities),level,skills:[...skills]};
  // Derive personal vitality with the original identity, even in mirror matches.
  f.health=root.CombatHealth.calculate({...f,ref:row.ref});f.maxHp=f.health.maxHp;f.mana=root.CombatMana.calculate({...f,ref:row.ref});f.maxMp=f.mana.maxMp;return f;
 }
 function start(c,people){
  const G=root.CareerCombat,h=G.ensure(c);if(h.active?.phase==='live'&&h.active.kind!=='sandbox')throw Error('请先结束当前联赛或部门比赛，再开始自由测试。');
  const {current,rows}=draft(c,people),level=Number(current.level);if(!Number.isInteger(level)||level<1||level>50)throw Error('测试等级应为 1—50 的整数。');
  const map=new Map(rows.map(r=>[r.ref,r]));
  const team=side=>{const slots=current[side];if(!Array.isArray(slots)||slots.length>3)throw Error('双方各选择 1—3 人。');const chosen=slots.flatMap((slot,i)=>{if(!slot?.ref)return [];const row=map.get(slot.ref);if(!row)throw Error('人物不存在，请重新选择。');if(slot.school&&!root.CombatSchools.schools[slot.school])throw Error('系别无效。');return [fighter(row,slot,side,i,level)];});if(!chosen.length)throw Error('双方各至少选择一人。');return chosen;};
  const allies=team('ally'),enemies=team('enemy'),seq=(c.labBattleSeq||0)+1;
  const m=root.CombatEngine.create(allies,enemies,{id:'lab_battle_'+seq,kind:'sandbox',name:'自由对战测试',day:c.day,decisiveVersion:1,damageVersion:1});
  c.labBattleSeq=seq;h.active=m;h.tutorial={version:1,status:'skipped'};root.Career.clockPause(c);return m;
 }
 function settle(c){const m=root.CareerCombat.active(c);if(!m||m.kind!=='sandbox'||m.phase!=='done')return null;if(!m.settled){m.receipt={id:m.id,cash:0,xp:0,rows:[]};m.settled=true;}return m.receipt;}
 let installed=false;
 function install(){
  if(installed)return;installed=true;const G=root.CareerCombat,original={act:G.act,settle:G.settle,abandon:G.abandon,member:G.member};
  G.member=(c,people,ref)=>ref.startsWith('lab:')?G.active(c)?.fighters.find(f=>f.ref===ref)||null:original.member(c,people,ref);
  G.act=(c,people,id,ref)=>{const m=G.active(c);if(m?.kind!=='sandbox')return original.act(c,people,id,ref);const log=root.CombatEngine.act(m,id,ref);if(m.phase==='done')settle(c);return log;};
  G.settle=(c,people)=>G.active(c)?.kind==='sandbox'?settle(c):original.settle(c,people);
  G.abandon=(c,people)=>{const m=G.active(c);if(m?.kind!=='sandbox')return original.abandon(c,people);m.phase='abandoned';m.result=null;};
  if(root.OfficeCharacters){const resolve=root.OfficeCharacters.resolve;root.OfficeCharacters.resolve=m=>resolve({...m,ref:m.person?.sourceRef||m.ref});}
 }
 const api={catalog,draft,pool,start,settle,install};root.CombatLabRoster=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
