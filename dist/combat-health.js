/* Combat vitality is derived, never rolled per match or awarded by an animation. */
(function(root){
 'use strict';
 const VERSION=1;
 const TYPES={
  player:{name:'队长体质',base:120,perLevel:6},
  packaging_master:{name:'轻装策应',base:104,perLevel:4},
  hidden_genius:{name:'沉稳耐久',base:118,perLevel:5},
  overachiever:{name:'脆皮爆发',base:92,perLevel:4},
  gold_plated_hopper:{name:'灵活自保',base:110,perLevel:5},
  rebel_geek:{name:'硬核反制',base:106,perLevel:5},
  sincere_beginner:{name:'成长耐久',base:112,perLevel:7},
  unknown:{name:'标准体质',base:110,perLevel:5}
 };
 // Explicit design values for all 28 fixed colleagues; no scaling to player power.
 const NPCS={
  ceo:[132,6,'资源统筹'],executive:[126,6,'全局保护'],boss:[118,5,'强势压制'],rd:[108,5,'技术火力'],hr:[112,5,'恢复支援'],growth:[104,4,'分析轻装'],
  creative:[106,4,'创意轻装'],enterprise:[140,7,'稳健交付'],content:[110,5,'热度输出'],entertainment:[128,6,'舞台耐久'],social:[116,5,'协同支援'],cloud:[148,7,'基础设施'],
  aiDirector:[108,5,'模型火力'],assistant:[118,6,'应急补位'],creator:[106,5,'创作轻装'],service:[126,6,'安定支援'],collaboration:[132,6,'团队保护'],customer:[128,6,'修复耐久'],
  platform:[140,7,'工程堡垒'],dawn:[144,7,'重装推进'],aurora:[108,5,'轻快突击'],video:[104,4,'敏捷补刀'],industry:[134,6,'方案承压'],terminal:[138,6,'终端耐久'],
  corp:[136,7,'组织后盾'],cloudProduct:[150,7,'云端壁垒'],socialProduct:[110,5,'灵活协作'],legal:[130,6,'稳固反制']
 };
 function hash(text){let n=2166136261;for(const ch of String(text)){n=Math.imul(n^ch.charCodeAt(0),16777619)>>>0;}return n;}
 function calculate(f){
  const profile=f.profile||'',npcKey=profile.startsWith('npc:')?profile.slice(4):null;
  const type=profile==='player'||f.ref==='player'?'player':profile.startsWith('archetype:')?profile.slice(10):f.archetypeId||f.archetype?.id||'unknown';
  const npc=NPCS[npcKey],spec=npc?{base:npc[0],perLevel:npc[1],name:npc[2]}:TYPES[type]||TYPES.unknown;
  const input=f.level??f.development?.level??1;
  if(!Number.isInteger(input)||input<1||input>1000)throw Error('战斗等级数据无效。');
  // Portrait identity remains stable if a recruit changes name or save-array slot.
  const personal=npc||type==='player'?0:hash('vitality:'+(f.portraitId!=null?'portrait:'+f.portraitId:f.ref||'unknown'))%13-6;
  const constitution=f.constitution||'',constitutionBonus=npc||type==='player'?0:constitution.includes('铁人')?12:constitution.includes('体能充沛')?6:constitution.includes('脆皮')?-6:0;
  const levelBonus=(input-1)*spec.perLevel;
  return {version:VERSION,type:npc?'npc:'+npcKey:type,name:spec.name,base:spec.base,personal,constitutionBonus,level:input,perLevel:spec.perLevel,levelBonus,maxHp:spec.base+personal+constitutionBonus+levelBonus};
 }
 const api={VERSION,TYPES,NPCS,calculate};root.CombatHealth=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
