/* Saved presentation receipts. Rewards are always calculated by their owning
 * systems; reading or dismissing a receipt never awards anything. */
(function(root){
  'use strict';
  const keys=['product','ai','data','execution'],threshold=v=>8+Math.floor(v/20),round=v=>Math.round(v*10000)/10000;
  function ensure(c){
    const s=c.benefitFeedback??={version:1,seq:0,queue:[],work:{},effects:{}};
    return s;
  }
  function capture(p){return {...(p?.development?root.Project.growthSnapshot(p):{abilities:{...p?.archetype?.realAbilities},xp:{}}),mindset:{...p?.mindset}};}
  function source(def,extra={}){return def?{id:def.id||def.name,name:def.name,icon:def.icon||null,...extra}:null;}
  function sources(list){return [...new Map((list||[]).filter(Boolean).map(x=>[x.id||x.name,x])).values()];}
  function combine(rows,incoming){
    for(const row of incoming){
      const old=rows.find(x=>x.key===row.key&&x.type===row.type);
      if(!old){rows.push({...row});continue;}
      if(row.type==='growth'){old.experience=round(old.experience+row.experience);Object.assign(old,{after:row.after,xp:row.xp,threshold:row.threshold,cap:row.cap});}
      else if(row.type==='attribute')old.after=row.after;
      else if(row.type==='metric'){old.after=row.after;old.delta=round(old.after-old.before);old.good=old.key==='burnout'?old.delta<0:old.delta>0;}
      else Object.assign(old,row);
    }
    return rows.filter(x=>x.type!=='metric'||Math.abs(x.delta)>.00001);
  }
  function emit(c,p,rows,reason,list=[],category='instant'){
    if(!c||p?.state!=='已入职'||!rows.length)return null;
    const s=ensure(c),ref='talent:'+p.id;
    let receipt=s.queue.find(r=>r.ref===ref&&r.category===category&&r.day===c.day);
    if(receipt){receipt.rows=combine(receipt.rows,rows);receipt.sources=sources([...receipt.sources,...list]);receipt.reason=reason;if(!receipt.rows.length)s.queue=s.queue.filter(r=>r!==receipt);}
    else{s.queue.push(receipt={id:++s.seq,ref,name:p.name,day:c.day,category,reason,rows:rows.map(r=>({...r})),sources:sources(list)});}
    // Pending work is aggregated; old, unseen receipts cannot grow a save forever.
    if(s.queue.length>32)s.queue.splice(0,s.queue.length-32);
    root.BenefitFeedbackUI?.wake();return receipt;
  }
  function growthRows(p,before){
    if(p.development?.version>=2&&Number.isFinite(before.level))return root.Project.levelRows(p,before);
    return keys.flatMap(id=>{
      const from=before.abilities[id],to=p.archetype?.realAbilities?.[id],xp=p.development?.xp?.[id];
      if(!Number.isFinite(from)||!Number.isFinite(to)||!Number.isFinite(xp))return [];
      let earned=xp-(before.xp[id]||0);for(let v=from;v<to;v++)earned+=threshold(v);
      earned=round(Math.max(0,earned));
      return earned||to>from?[{type:'growth',key:id,id,label:root.Project?.skills?.[id]||id,before:from,after:to,experience:earned,xp,threshold:threshold(to),cap:p.development.caps[id]}]:[];
    });
  }
  function growth(c,p,before,reason,options={}){
    if(!c||!before)return;
    const rows=growthRows(p,before);if(!rows.length)return;
    if(options.mode==='delivery'||options.mode==='guidance'||options.mode==='welcome')return rows;
    if(options.mode==='work'){
      const s=ensure(c),ref='talent:'+p.id;
      let b=s.work[ref];if(!b||b.day!==c.day)b=s.work[ref]={day:c.day,minutes:0,rows:[],sources:[]};
      b.minutes+=options.minutes||0;b.rows=combine(b.rows,rows);b.sources=sources([...b.sources,...(options.sources||[])]);
      if(b.minutes>=30||b.rows.some(r=>r.after>r.before)){
        emit(c,p,b.rows,'工作成长',b.sources,'work');s.work[ref]={day:c.day,minutes:0,rows:[],sources:[]};
      }
    }else emit(c,p,rows,reason,options.sources||[],options.mode==='daily'?'daily':'instant');
    return rows;
  }
  function mindset(c,p,before,reason,list=[],category='instant'){
    if(!before)return;
    const m=before.mindset||before;
    const rows=[['morale','士气'],['loyalty','忠诚'],['burnout','疲惫']].flatMap(([key,label])=>{
      const from=m[key],to=p.mindset?.[key];if(!Number.isFinite(from)||!Number.isFinite(to)||Math.abs(to-from)<.00001)return [];
      return [{type:'metric',key,label,before:from,after:to,delta:round(to-from),good:key==='burnout'?to<from:to>from}];
    });
    return emit(c,p,rows,reason,list,category);
  }
  function flushWork(c,people,onlyRef){const s=c.benefitFeedback;if(!s)return;for(const [ref,b] of Object.entries(s.work)){if(onlyRef&&ref!==onlyRef)continue;const p=people.find(p=>'talent:'+p.id===ref);if(b.rows.length)emit(c,p,b.rows,'工作成长',b.sources,'work');delete s.work[ref];}}
  function rollDay(c){
    const s=c.benefitFeedback;if(!s)return;const merged=[];
    for(const r of s.queue){if(r.category==='daily'&&r.day===c.day-1)r.day=c.day;const old=r.category==='daily'&&merged.find(x=>x.category==='daily'&&x.ref===r.ref&&x.day===r.day);if(old){old.rows=combine(old.rows,r.rows);old.sources=sources([...old.sources,...r.sources]);}else merged.push(r);}
    s.queue=merged;
  }
  function loadoutSnapshot(c,p){return p?{...Object.fromEntries(keys.map(k=>[k,root.EquipmentSystem.effectiveStat(c,p,k)])),overtime:Math.min(12,root.EquipmentSystem.bonus(c,p,'overtime')),guidance:Math.min(4,root.EquipmentSystem.bonus(c,p,'guidance'))}:null;}
  function loadout(c,p,before,def,reason,value){
    if(!p||!before)return;
    const after=loadoutSnapshot(c,p),rows=keys.filter(k=>after[k]!==before[k]).map(k=>({type:'metric',key:k,label:root.Project.skills[k],before:before[k],after:after[k],delta:after[k]-before[k],good:after[k]>before[k],effective:true}));
    for(const [key,label,unit] of [['overtime','加班倾向','点'],['guidance','指导经验','']])if(after[key]!==before[key])rows.push({type:'text',key,label,value:after[key]?'+'+after[key]+unit:'已解除'});
    emit(c,p,rows.length?rows:[{type:'text',key:'equipment',label:reason,value}],reason,[source(def)],'equipment');
  }
  function workEffects(c,p,values,list){
    const s=ensure(c),ref='talent:'+p.id,previous=s.effects[ref],active=sources(list),signature=JSON.stringify([values,active.map(x=>x.id).sort()]);
    if(previous?.day===c.day&&previous.signature===signature)return;
    s.effects[ref]={day:c.day,signature,values:{...values},sources:active};
    const rows=[['speed','效率','%'],['quality','质量',''],['xp','经验加成','%']].flatMap(([key,label,unit])=>{
      if(values[key]>0)return [{type:'text',key,label,value:'+'+round(values[key])+unit}];
      return previous?.day===c.day&&previous.values[key]>0?[{type:'text',key,label,value:'已结束'}]:[];
    });
    const removed=previous?.day===c.day?previous.sources.filter(old=>!active.some(x=>x.id===old.id)).map(old=>({...old,ended:true})):[];
    if(rows.length)emit(c,p,rows,removed.length?removed[0].name+'结束':active.length?'效果生效':'效果结束',removed.length?[...active,...removed]:active.length?active:previous?.sources||[],'effect');
  }
  root.BenefitFeedback={ensure,capture,source,sources,combine,emit,growthRows,growth,mindset,loadoutSnapshot,loadout,workEffects,flushWork,rollDay};
})(typeof window!=='undefined'?window:globalThis);
