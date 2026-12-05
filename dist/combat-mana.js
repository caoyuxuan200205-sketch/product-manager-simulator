/* Independent combat resource; office energy and career AP are never touched. */
(function(root){
 'use strict';
 const C=root.CombatCatalog||(typeof require==='function'?require('./combat-catalog.js'):null);
 const VERSION=1,RULES={version:1,turnPercent:.05,turnMin:4,turnMax:8,basicBonus:6};
 const hash=s=>{let n=2166136261;for(const c of s){n^=c.charCodeAt(0);n=Math.imul(n,16777619)>>>0;}return n;};
 function calculate(f){
  const profile=f.profile||'',npc=profile.startsWith('npc:')?profile.slice(4):null;
  const type=profile==='player'||f.ref==='player'?'player':profile.startsWith('archetype:')?profile.slice(10):f.archetypeId||f.archetype?.id||'unknown';
  const spec=C.mana.npcMana[npc]||C.mana.vitality[type]||[90,4],level=f.level??f.development?.level??1;
  if(!Number.isInteger(level)||level<1||level>1000)throw Error('蓝量等级数据无效。');
  const personal=npc||type==='player'?0:hash('mana:'+(f.portraitId!=null?'portrait:'+f.portraitId:f.ref||'unknown'))%9-4;
  return {version:VERSION,type:npc?'npc:'+npc:type,base:spec[0],perLevel:spec[1],personal,level,maxMp:Math.min(240,spec[0]+personal+(level-1)*spec[1])};
 }
 const uses=m=>m.manaVersion===VERSION;
 const regen=(m,f)=>{const base=Math.max(m.manaRules.turnMin,Math.min(m.manaRules.turnMax,Math.round(f.maxMp*m.manaRules.turnPercent))),delta=Number.isFinite(f.turnMpDelta)?f.turnMpDelta:0;return Math.max(Math.max(1,m.manaRules.turnMin-1),Math.min(m.manaRules.turnMax+2,base+delta));};
 const api={VERSION,RULES,calculate,uses,regen};root.CombatMana=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
