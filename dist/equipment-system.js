/* Persistent inventory, weekly shop, loadouts and item effects. */
(function(root){
  'use strict';
  const C=root.EquipmentCatalog,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const keys=['product','ai','data','execution'];
  const levelMul=[1,1.2,1.35,1.5];
  const validPerson=(people,ref)=>/^talent:\d+$/.test(ref||'')&&people?.[Number(ref.slice(7))]?.state==='已入职'&&!people[Number(ref.slice(7))].orgEmployee?people[Number(ref.slice(7))]:null;
  const validActor=(c,people,ref)=>ref==='player'?c?.player||null:validPerson(people,ref);
  function actorRef(c,p){
    if(typeof p==='string')return p;
    if(!p)return null;
    if(p===c?.player||p.isPlayer||p.archetype?.id==='player')return 'player';
    return p.id!=null?'talent:'+p.id:null;
  }
  const time=c=>root.Career?.clock(c).minute??540;
  function ensure(c){
    if(!c)return null;
    const s=c.equipmentSystem??={schema:1,nextInstanceId:1,equipmentInstances:[],itemStacks:{},loadouts:{},pendingEffects:[],dailyUse:{},weeklyUse:{},workedMinutes:{},resilience:{},shop:null};
    s.equipmentInstances??=[];s.itemStacks??={};s.loadouts??={};s.pendingEffects??=[];s.dailyUse??={};s.weeklyUse??={};s.workedMinutes??={};s.resilience??={};s.nextInstanceId??=1;
    return s;
  }
  function tier(c){
    const formal=(c.projects||[]).some(pr=>pr.kind==='main2'&&pr.settled)||(c.products||[]).some(p=>p.latestLaunch?.version==='V1.0 正式上线');
    if(formal){
      const advanced=Object.keys(c.tracks?.done||{}).filter(id=>(C.get(id)?.tier||root.Project?.catalog?.[id]?.tier||0)>=2).length;
      const launches=[...(c.products||[]),c.product].filter((p,i,a)=>p?.latestLaunch?.version==='V1.0 正式上线'&&a.findIndex(q=>q?.id===p.id)===i).length;
      return advanced>=3||launches>=2?4:3;
    }
    return c.product?.latestLaunch||c.products?.some(p=>p.latestLaunch)?2:1;
  }
  function shopKey(c){const d=root.Calendar?.dateForDay(c,c.day);return d?[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-'):String(c.day);}
  function shopOpen(c){const d=root.Calendar?.dateForDay(c,c.day),m=time(c);return d?.getDay()===3&&m>=720&&m<1080&&!c.officeClock?.settled;}
  function random(seed){let x=seed>>>0;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
  function hash(str){let h=2166136261;for(const ch of str)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;return h;}
  function weeklyOffers(c){
    if(!shopOpen(c))return [];
    const s=ensure(c),key=shopKey(c);
    if(s.shop?.weekKey===key)return s.shop.offers;
    const rank=tier(c),rng=random(hash(`${c.calendar?.startDate||''}/${key}/${c.company?.id||''}/${c.day}`)),pool=C.all.filter(x=>x.tier<=rank),used=new Set();
    const pick=filter=>{
      const rows=pool.filter(x=>!used.has(x.id)&&filter(x));if(!rows.length)return null;
      const weights=rows.map(x=>x.tier===rank?4.5:x.tier===rank-1?3.5:2),total=weights.reduce((a,b)=>a+b,0);let roll=rng()*total;
      for(let i=0;i<rows.length;i++)if((roll-=weights[i])<=0){used.add(rows[i].id);return rows[i];}
      used.add(rows.at(-1).id);return rows.at(-1);
    };
    const chosen=[pick(x=>x.kind==='item'&&x.mode!=='upgrade'&&x.tier<=Math.min(rank,2)),pick(x=>x.kind==='equipment'),pick(x=>x.mode==='upgrade'),pick(()=>true)].filter(Boolean);
    while(chosen.length<4){const next=pick(()=>true);if(!next)break;chosen.push(next);}
    const offers=chosen.map(x=>({id:x.id,price:Math.max(10,Math.round(x.price*(.92+rng()*.16)/10)*10),stock:x.kind==='equipment'||x.mode==='upgrade'?1:2}));
    s.shop={weekKey:key,tierSnapshot:rank,offers,seen:false};root.persistCareer?.();return offers;
  }
  function reserve(c,people){const wage=(people||[]).filter(p=>p.state==='已入职').reduce((n,p)=>n+(p.offer?.salary||0),0);return wage+(root.Career?.opsCost?.(c)||0);}
  function available(c,id){const s=ensure(c);return Math.max(0,(s.itemStacks[id]||0)-s.pendingEffects.filter(p=>p.itemId===id&&!p.consumed).length);}
  function buy(c,people,id){
    if(!shopOpen(c))throw Error('限时商城已结束营业。');
    const s=ensure(c),offer=weeklyOffers(c).find(x=>x.id===id),def=C.get(id);
    if(!def||!offer||offer.stock<=0)throw Error('这件商品本周已经售罄。');
    if(c.cash-offer.price<reserve(c,people))throw Error('购买后不足以预留下一工作日的薪资和运营成本。');
    c.cash-=offer.price;offer.stock--;
    if(def.kind==='equipment')s.equipmentInstances.push({uid:s.nextInstanceId++,definitionId:id,level:0,imprintId:null,imprintFocus:null,ownerRef:null});
    else s.itemStacks[id]=(s.itemStacks[id]||0)+1;
    root.persistCareer?.();return {definition:def,price:offer.price};
  }
  function instance(c,uid){return ensure(c).equipmentInstances.find(x=>x.uid===Number(uid))||null;}
  function equipped(c,ref){const s=ensure(c),l=s.loadouts[ref]||{};return [l.toolUid,l.accessoryUid].map(uid=>uid?instance(c,uid):null).filter(Boolean);}
  function equip(c,people,ref,uid){
    const person=validActor(c,people,ref);
    if(!person)throw Error('请选择已入职的直属实习生。');
    const s=ensure(c),entry=instance(c,uid),def=C.get(entry?.definitionId);
    if(!entry||!def||def.kind!=='equipment')throw Error('装备不存在。');
    if(entry.ownerRef&&entry.ownerRef!==ref)throw Error('这件装备正在由其他实习生使用。');
    const loadout=s.loadouts[ref]??={toolUid:null,accessoryUid:null},field=def.slot==='tool'?'toolUid':'accessoryUid';
    if(loadout[field]===entry.uid)return entry;
    const before=ref==='player'?null:root.BenefitFeedback?.loadoutSnapshot(c,person);
    const old=instance(c,loadout[field]);if(old)old.ownerRef=null;
    loadout[field]=entry.uid;entry.ownerRef=ref;if(ref!=='player')root.BenefitFeedback?.loadout(c,person,before,def,'装备生效','已装备');root.persistCareer?.();return entry;
  }
  function unequip(c,ref,slot){const s=ensure(c),l=s.loadouts[ref],field=slot==='tool'?'toolUid':slot==='accessory'?'accessoryUid':null;if(!field||!l?.[field])return false;const old=instance(c,l[field]),p=ref==='player'?null:validPerson(root.people,ref),before=p?root.BenefitFeedback?.loadoutSnapshot(c,p):null;if(old)old.ownerRef=null;l[field]=null;if(p)root.BenefitFeedback?.loadout(c,p,before,C.get(old?.definitionId),'装备卸下','已卸下');root.persistCareer?.();return true;}
  function upgrade(c,people,uid,itemId,focus,feedbackRef){
    const s=ensure(c),entry=instance(c,uid),def=C.get(entry?.definitionId),material=C.get(itemId);
    if(!entry||!def||def.kind!=='equipment'||material?.mode!=='upgrade'||available(c,itemId)<1)throw Error('强化材料或装备不可用。');
    if(material.level){const max=Math.min(3,def.tier);if(material.level!==entry.level+1||material.level>max)throw Error('这件装备不符合当前校准等级。');}
    else if(material.imprint){if(material.slot&&material.slot!==def.slot)throw Error('刻印与装备栏位不匹配。');if(material.imprint==='ability'&&!keys.includes(focus))throw Error('请选择有效的能力方向。');}
    else throw Error('无效的强化材料。');
    if(c.cash-material.fee<reserve(c,people))throw Error('强化后不足以预留下一工作日支出。');
    const targetRef=entry.ownerRef||feedbackRef,person=targetRef==='player'?null:validPerson(people,targetRef),before=person?root.BenefitFeedback?.loadoutSnapshot(c,person):null;
    s.itemStacks[itemId]--;c.cash-=material.fee;
    if(material.level)entry.level=material.level;else {entry.imprintId=itemId;entry.imprintFocus=material.imprint==='ability'?focus:null;}
    if(person)root.BenefitFeedback?.loadout(c,person,before,def,material.level?'装备强化':'刻印生效',material.level?'+'+entry.level:'已刻印');
    root.persistCareer?.();return entry;
  }
  function rounded(value,level){return Math.round(value*(levelMul[level]||1));}
  function stats(c,p){const ref=actorRef(c,p),out={product:0,ai:0,data:0,execution:0};if(!c||!ref)return out;
    for(const entry of equipped(c,ref)){const def=C.get(entry.definitionId);if(!def)continue;for(const k of keys)out[k]+=rounded(def.stats[k]||0,entry.level);if(entry.imprintId==='M401'&&keys.includes(entry.imprintFocus))out[entry.imprintFocus]+=2;}
    for(const k of keys)out[k]=Math.min(12,out[k]);return out;
  }
  function effectiveStat(c,p,k){const base=p?.archetype?.realAbilities?.[k]??p?.realAbilities?.[k]??0;return clamp(base+(stats(c,p)[k]||0),0,100);}
  function combatProfile(c,people,ref){
    const actor=validActor(c,people,ref),empty={stats:{product:0,ai:0,data:0,execution:0},effectiveAbilities:null,tool:null,accessory:null,maxHpBonus:0,maxMpBonus:0,startShield:0,teamFocus:false,turnMpBonus:0,xpMul:1,burnoutMod:0};
    if(!c||!actor)return empty;
    const base=actor.archetype?.realAbilities||actor.realAbilities||{product:76,ai:actor.traitTitle==='技术共鸣'?84:74,data:75,execution:78};
    const gearStats=stats(c,ref),effectiveAbilities=Object.fromEntries(keys.map(k=>[k,clamp((base[k]||0)+(gearStats[k]||0),0,100)]));
    const items=equipped(c,ref),slotSummary=entry=>{if(!entry)return null;const d=C.get(entry.definitionId);return d?{uid:entry.uid,id:d.id,name:d.name,slot:d.slot,tier:d.tier,level:entry.level,imprintId:entry.imprintId||null,imprintFocus:entry.imprintFocus||null,icon:d.icon}:null;};
    const toolEntry=items.find(e=>C.get(e.definitionId)?.slot==='tool')||null,accEntry=items.find(e=>C.get(e.definitionId)?.slot==='accessory')||null;
    const tool=slotSummary(toolEntry),accessory=slotSummary(accEntry);
    const maxMpBonus=tool?rounded([0,2,4,6,8][tool.tier]||0,tool.level):0;
    const maxHpBonus=accessory?rounded([0,4,8,12,16][accessory.tier]||0,accessory.level):0;
    const startShield=accessory?([0,4,6,9,12][accessory.tier]||0):0;
    const teamFocus=items.some(e=>e.imprintId==='M402');
    const turnMpBonus=items.some(e=>e.imprintId==='M403')?1:0;
    const xpMul=items.some(e=>e.imprintId==='M404')?1.2:1;
    const hasFatigueGear=items.some(e=>e.imprintId==='M403'||(C.get(e.definitionId)?.effects||[]).some(ef=>ef.type==='fatigue'&&ef.value<0));
    const hasResilience=ensure(c).resilience?.[ref]?.untilDay>=c.day;
    const burnoutMod=(hasFatigueGear?-3:0)+(hasResilience?-1:0);
    return {stats:gearStats,effectiveAbilities,tool,accessory,maxHpBonus,maxMpBonus,startShield,teamFocus,turnMpBonus,xpMul,burnoutMod};
  }
  function match(effect,t,team=false,worked=0,urgent=false){
    if(effect.when==='primary')return (t?.weights?.[effect.skill]||0)>=.5;
    if(effect.when==='related')return effect.skill.some(k=>(t?.weights?.[k]||0)>=.4);
    if(effect.when==='team')return team;
    if(effect.when==='first90')return worked<90;
    if(effect.when==='first120')return worked<120;
    if(effect.when==='urgent')return urgent;
    return true;
  }
  function bonus(c,p,type,t=null,options={}){const ref=actorRef(c,p);if(!c||!ref)return 0;let n=0;for(const entry of equipped(c,ref)){
    const def=C.get(entry.definitionId);for(const e of def?.effects||[])if(e.type===type&&match(e,t,options.team,options.worked,options.urgent))n+=e.value>0?rounded(e.value,entry.level):e.value;
    if(entry.imprintId==='M402'&&type==='quality'&&options.team)n++;
    if(entry.imprintId==='M403'&&type==='overtime')n+=2;
    if(entry.imprintId==='M403'&&type==='fatigue')n-=1;
    if(entry.imprintId==='M404'&&type==='xp')n+=3;
  }return n;}
  function dayUse(s,c){if(s.dailyUse.day!==c.day)s.dailyUse={day:c.day,byRef:{}};return s.dailyUse.byRef;}
  function weekKey(c){const d=root.Calendar?.dateForDay(c,c.day);if(!d)return String(Math.floor((c.day-1)/5));d.setDate(d.getDate()-((d.getDay()+6)%7));return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');}
  function weekUse(s,c){const key=weekKey(c);if(s.weeklyUse.weekKey!==key)s.weeklyUse={weekKey:key,byRef:{}};return s.weeklyUse.byRef;}
  function changeMindset(p,def,c,reason,list,category='instant'){p.mindset??={morale:50,loyalty:50,burnout:0};let changed=false;const before={...p.mindset};
    for(const [source,target] of [['burnout','burnout'],['morale','morale'],['loyalty','loyalty']])if(def[source]){const old=p.mindset[target]??(target==='burnout'?0:50);p.mindset[target]=clamp(old+def[source],0,100);if(p.mindset[target]!==old)changed=true;}
    if(c&&changed)root.BenefitFeedback?.mindset(c,p,before,reason||def.name||'状态变化',list||[root.BenefitFeedback.source(def)],category);
    return changed;
  }
  function changePlayerMindset(c,def){
    if(!c?.spine)return false;let changed=false;
    if(def.burnout){const old=c.spine.pressure??20;c.spine.pressure=clamp(old+def.burnout,0,100);if(c.spine.pressure!==old)changed=true;}
    if(def.morale){const old=c.spine.wellbeing??70;c.spine.wellbeing=clamp(old+def.morale,0,100);if(c.spine.wellbeing!==old)changed=true;}
    return changed;
  }
  function use(c,people,id,ref,opts={}){
    const s=ensure(c),def=C.get(id),p=validActor(c,people,ref);
    if(!p||def?.kind!=='item'||def.mode==='upgrade'||available(c,id)<1)throw Error('道具或使用对象不可用。');
    const daily=dayUse(s,c),used=daily[ref]??={};
    if(ref==='player'){
      if(def.mode!=='instant'||!['recovery','morale','resilience'].includes(def.family))throw Error('该道具仅适用于直属实习生。');
      if(used[def.family])throw Error('今天已经使用过同类状态补给。');
      if(def.id==='I404'){
        if(s.resilience[ref]?.untilDay>=c.day)throw Error('韧性周计划仍在生效。');
        changePlayerMindset(c,def);s.resilience[ref]={untilDay:c.day+2};
      }else if(!changePlayerMindset(c,def))throw Error('目标当前状态已满，无需使用。');
      used[def.family]=true;s.itemStacks[id]--;root.persistCareer?.();return {definition:def,person:p,armed:false};
    }
    if(def.mode==='instant'){
      if(['recovery','morale'].includes(def.family)&&used[def.family])throw Error('这位实习生今天已经使用过同类道具。');
      if(def.family==='training'){
        const weekly=weekUse(s,c),record=weekly[ref]??={};
        if(record.training)throw Error('这位实习生本周已经参加过训练。');
        const amount=def.xpFlat||def.xpAll*4;if((used.instantXp||0)+amount>24)throw Error('今天的即时训练经验已经达到上限。');
        if(def.focus&&!keys.includes(opts.focus))throw Error('请选择培养方向。');
        const weights=def.focus?{[opts.focus]:1}:Object.fromEntries(keys.map(k=>[k,1]));
        const possible=Object.keys(weights).some(k=>p.archetype?.realAbilities?.[k]<p.development?.caps?.[k]);
        if(!possible)throw Error('所选能力已达到当前成长上限。');
        root.Project?.grow?.(p,weights,def.focus?def.xpFlat:def.xpAll,c.day,def.name,{career:c,mode:'instant',sources:[root.BenefitFeedback?.source(def)]});
        used.instantXp=(used.instantXp||0)+amount;record.training=true;
      }else if(def.id==='I404'){
        if(s.resilience[ref]?.untilDay>=c.day)throw Error('韧性周计划仍在生效。');
        changeMindset(p,def,c);s.resilience[ref]={untilDay:c.day+2};
      }else if(!changeMindset(p,def,c))throw Error('目标当前状态已满，无需使用。');
      if(['recovery','morale'].includes(def.family))used[def.family]=true;
      s.itemStacks[id]--;root.persistCareer?.();return {definition:def,person:p,armed:false};
    }
    if(s.pendingEffects.filter(e=>e.targetRef===ref).length>=2)throw Error('这位实习生最多同时准备两种道具。');
    if(s.pendingEffects.some(e=>e.targetRef===ref&&e.family===def.family))throw Error('已有同类道具等待触发。');
    if(def.sameDay&&time(c)>=1080)throw Error('晚间营养包必须在 18:00 前使用。');
    if(def.taskTarget){const project=(c.projects||[]).find(pr=>String(pr.id)===String(opts.projectId));const task=project?.tasks?.find(t=>t.id===opts.taskId&&t.status==='进行中');if(!task)throw Error('请选择进行中的任务。');}
    if(def.projectTarget){const project=(c.projects||[]).find(pr=>String(pr.id)===String(opts.projectId)&&!pr.settled);if(!project)throw Error('请选择未结项的项目。');}
    const armed={uid:s.nextInstanceId++,itemId:id,family:def.family,targetRef:ref,taskId:def.taskTarget?opts.taskId:null,projectId:def.taskTarget||def.projectTarget?opts.projectId:null,targets:def.teamTargets?(opts.targets||[]).filter(x=>validPerson(people,x)).slice(0,3):null,armedDay:c.day,expiresDay:def.projectTarget?null:def.sameDay?c.day:c.day+2,remainingWorkMinutes:def.workMinutes||0,consumed:false};
    if(def.teamTargets&&(!armed.targets?.length||armed.targets.length>3))throw Error('请选择一至三位有效参与者。');
    s.pendingEffects.push(armed);root.persistCareer?.();return {definition:def,person:p,armed:true};
  }
  function consume(s,e){if(e.consumed)return;const count=s.itemStacks[e.itemId]||0;if(count<=0)throw Error('预备道具库存不一致。');s.itemStacks[e.itemId]=count-1;e.consumed=true;}
  function guidanceBonus(c,p){const s=ensure(c),ref='talent:'+p.id,gear=clamp(bonus(c,p,'guidance'),0,4),entry=s.pendingEffects.find(e=>e.targetRef===ref&&e.family==='guidance');let extra=0,remaining=gear;const sources=[];
    for(const item of equipped(c,ref)){const def=C.get(item.definitionId),value=Math.min(remaining,(def?.effects||[]).filter(e=>e.type==='guidance'&&match(e,null)).reduce((n,e)=>n+rounded(e.value,item.level),0));if(value>0){sources.push({id:def.id,name:def.name,icon:def.icon,value,unit:'经验'});remaining-=value;}}
    if(entry){const def=C.get(entry.itemId);extra=def?.guidance||0;if(extra)sources.push({id:def.id,name:def.name,icon:def.icon,value:Math.min(6,extra),unit:'经验'});consume(s,entry);s.pendingEffects=s.pendingEffects.filter(e=>e!==entry);root.persistCareer?.();}
    s.lastGuidance={ref,day:c.day,base:8,sources};
    return gear+Math.min(6,extra);
  }
  function taskTeam(t){return (t?.seats||[]).filter(seat=>seat.assignee!==null&&seat.assignee!==undefined).length>=2;}
  function workBonus(c,p,t,minutes,projectId){const s=ensure(c),ref='talent:'+p.id;if(s.workedMinutes.day!==c.day)s.workedMinutes={day:c.day,byRef:{}};
    const worked=s.workedMinutes.byRef[ref]||0,team=taskTeam(t),options={team,worked,projectId};
    let speed=clamp(bonus(c,p,'speed',t,options),0,15),quality=clamp(bonus(c,p,'quality',t,options),0,6),xp=clamp(bonus(c,p,'xp',t,options),0,25);
    const sources=equipped(c,ref).flatMap(entry=>{const def=C.get(entry.definitionId);return (def?.effects||[]).some(e=>['speed','quality','xp'].includes(e.type)&&match(e,t,team,worked))||entry.imprintId==='M402'&&team||entry.imprintId==='M404'?[{id:def.id,name:def.name,icon:def.icon}]:[];});
    let itemSpeed=0,itemQuality=0,itemXp=0;
    for(const pending of [...s.pendingEffects]){
      if(pending.targetRef!==ref||pending.remainingWorkMinutes<=0)continue;
      const def=C.get(pending.itemId);if(!def||pending.taskId&&(pending.taskId!==t.id||String(pending.projectId)!==String(options.projectId))||def.team&&!team)continue;
      if(def.skills&&!def.skills.some(k=>(t.weights?.[k]||0)>=(def.id==='I105'?.5:.4)))continue;
      consume(s,pending);
      sources.push({id:def.id,name:def.name,icon:def.icon});
      const share=Math.min(minutes,pending.remainingWorkMinutes)/Math.max(.001,minutes);
      itemSpeed+=((def.speed||0)*share);itemQuality+=((def.quality||0)*share);itemXp+=((def.xp||0)*share);
      pending.remainingWorkMinutes-=minutes;
      if(pending.remainingWorkMinutes<=0){if(def.finishBurnout)changeMindset(p,{burnout:def.finishBurnout},c,def.name+'结束',[root.BenefitFeedback?.source(def)]);s.pendingEffects=s.pendingEffects.filter(e=>e!==pending);}
    }
    s.workedMinutes.byRef[ref]=worked+minutes;
    const result={speed:Math.min(22,speed+Math.min(10,itemSpeed)),quality:Math.min(8,quality+itemQuality),xp:xp+itemXp};root.BenefitFeedback?.workEffects(c,p,result,sources);
    return {...result,sources};
  }
  function overtimeBonus(c,p,urgent=false){const ref='talent:'+p.id,s=ensure(c);return Math.min(18,Math.min(12,bonus(c,p,'overtime',null,{urgent}))+Math.min(6,s.pendingEffects.find(e=>e.targetRef===ref&&e.itemId==='I204')?6:0));}
  function commitOvertime(c,p){const s=ensure(c),ref='talent:'+p.id,entry=s.pendingEffects.find(e=>e.targetRef===ref&&e.itemId==='I204');let itemFatigue=0;
    if(entry){const def=C.get(entry.itemId);s.lastOvertime={ref,day:c.day,source:{id:def.id,name:def.name,icon:def.icon}};consume(s,entry);s.pendingEffects=s.pendingEffects.filter(e=>e!==entry);itemFatigue=def?.fatigue||0;root.persistCareer?.();}
    return itemFatigue;
  }
  function fatigue(c,p,itemFatigue=0){const ref='talent:'+p.id,s=ensure(c);return Math.max(-4,Math.max(-3,bonus(c,p,'fatigue'))+itemFatigue+(s.resilience[ref]?.untilDay>=c.day?-1:0));}
  function onProjectFinish(c,pr,people){const s=ensure(c);for(const entry of [...s.pendingEffects]){
    if(entry.projectId!==pr.id)continue;const def=C.get(entry.itemId);if(!def||!def.projectTarget)continue;
    const refs=def.teamTargets?entry.targets:[entry.targetRef];const participants=new Set((pr.tasks||[]).flatMap(t=>t.participants||[]).map(id=>'talent:'+id));
    const actual=refs.filter(ref=>participants.has(ref)&&validPerson(people,ref));if(!actual.length)continue;
    consume(s,entry);for(const ref of actual)root.Project?.grow?.(validPerson(people,ref),{product:.25,ai:.25,data:.25,execution:.25},def.xpFlat,c.day,def.name);
    s.pendingEffects=s.pendingEffects.filter(e=>e!==entry);
  }}
  function onNewDay(c,people){const s=ensure(c),previous=c.day-1,records=c.internShifts?.day===previous?c.internShifts.records:{};
    for(const entry of [...s.pendingEffects]){
      const p=validPerson(people,entry.targetRef),def=C.get(entry.itemId);
      if(def?.id==='I305'&&p&&records[p.id]?.minutes>=30){consume(s,entry);changeMindset(p,def,c,'次日恢复',[root.BenefitFeedback?.source(def)],'daily');s.pendingEffects=s.pendingEffects.filter(e=>e!==entry);continue;}
      if(entry.expiresDay!==null&&entry.expiresDay< c.day){if(entry.consumed&&def?.finishBurnout&&p)changeMindset(p,{burnout:def.finishBurnout},c,def.name+'结束',[root.BenefitFeedback?.source(def)]);s.pendingEffects=s.pendingEffects.filter(e=>e!==entry);}
    }
    if(s.workedMinutes.day===previous)for(const p of people||[]){const ref='talent:'+p.id;if(!validPerson(people,ref)||!s.workedMinutes.byRef[ref])continue;const morale=clamp(bonus(c,p,'morningMorale'),0,3);if(morale)changeMindset(p,{morale},c,'次日士气恢复',equipped(c,ref).map(e=>C.get(e.definitionId)).filter(d=>d.effects.some(e=>e.type==='morningMorale')).map(d=>root.BenefitFeedback?.source(d)),'daily');}
    s.workedMinutes={day:c.day,byRef:{}};s.dailyUse={day:c.day,byRef:{}};
  }
  const api={ensure,tier,shopOpen,shopKey,weeklyOffers,reserve,available,buy,instance,equipped,equip,unequip,upgrade,stats,effectiveStat,combatProfile,bonus,use,guidanceBonus,workBonus,overtimeBonus,commitOvertime,fatigue,onProjectFinish,onNewDay,validPerson,validActor};
  root.EquipmentSystem=api;
  if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
