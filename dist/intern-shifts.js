/* Interns decide once per workday. Rendering never rolls a new decision. */
(function(root){
  'use strict';
  const END=1080,MAX=1170,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const stat=(v,f=50)=>Number.isFinite(v)?clamp(v,0,100):f;
  function ensure(c){
    if(c.internShifts?.day!==c.day)c.internShifts={day:c.day,records:{}};
    return c.internShifts;
  }
  function roll(c,id,key){
    let h=root.Career.shift(c).seed>>>0;
    for(const ch of `${c.day}/${id}/${key}`)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;
    h=Math.imul(h^(h>>>16),2246822507)>>>0;
    return ((h^(h>>>13))>>>0)/4294967296;
  }
  function jobs(c,p){return (root.WorkActivities?.sync(c,root.people)||[]).filter(a=>!a.paused&&a.actors.includes('talent:'+p.id));}
  function chance(c,p,rows,playerWorking){
    const m=p.mindset||{},a=p.archetype||{},streak=p.internOvertime?.day===c.day-1?p.internOvertime.streak:0;
    if(!rows.length||stat(m.burnout,0)>=80||stat(m.morale)<=20||streak>=3)return 0;
    let nearFinish=false,urgent=false;
    for(const row of rows){
      const {pr,t}=root.WorkActivities.findTask(c,row);
      // Estimate solo remaining time from the same ability-based base rate as project work.
      const abilities=a.realAbilities||{},weights=t?.weights||{};
      const total=Object.values(weights).reduce((s,v)=>s+v,0);
      const ability=total?Object.entries(weights).reduce((s,[k,v])=>s+stat(abilities[k])*v,0)/total:50;
      const remaining=t?(t.effort-t.progress)/((14+ability*.18)/180)*(rows.length):row.duration-row.elapsed;
      if(remaining>0&&remaining<=30)nearFinish=true;
      if(pr?.dueDay>=c.day&&pr.dueDay<=c.day+1)urgent=true;
    }
    const motive=Math.min(20,(nearFinish?15:0)+(urgent?10:0));
    return clamp(20+.30*(stat(a.ambition)-50)+.15*(stat(m.morale)-50)+.10*(stat(m.loyalty)-50)-.45*stat(m.burnout,0)-8*streak+motive+(playerWorking?5:0)+(root.EquipmentSystem?.overtimeBonus(c,p,urgent)||0),5,80);
  }
  function decide(c,p,minute,playerWorking){
    const s=ensure(c);if(s.records[p.id])return s.records[p.id];
    const rows=jobs(c,p),probability=chance(c,p,rows,playerWorking),itemFatigue=probability>0?(root.EquipmentSystem?.commitOvertime(c,p)||0):0,stay=roll(c,p.id,'stay')*100<probability;
    const fatigue=stat(p.mindset?.burnout,0),stress=stat(p.archetype?.stress),u=roll(c,p.id,'duration');
    const duration=fatigue>=40?30:u<(stress>=70?.4:.5)?30:u<(stress>=70?.75:.85)?60:90;
    // Old evening saves begin here, never award elapsed overtime retroactively.
    const start=Math.max(END,minute),until=stay?Math.min(MAX,start+duration):start;
    const last=c.equipmentSystem?.lastOvertime,itemSource=last?.ref==='talent:'+p.id&&last.day===c.day?last.source:null;
    return s.records[p.id]={id:p.id,name:p.name,start,until,probability,itemFatigue,itemSource,jobIds:rows.map(a=>a.id),minutes:0,notified:false,left:false,reason:stay?'今晚把手头的工作再推进一点。':'今天先下班了，明天继续。'};
  }
  function update(c,people,minute,playerWorking=true){
    if(minute<END||c.officeClock?.settled)return;
    for(const p of people)if(p.state==='已入职'&&!p.orgEmployee){
      const r=decide(c,p,minute,playerWorking);if(r.left)continue;
      const remaining=jobs(c,p).some(a=>r.jobIds.includes(a.id));
      if(minute>=r.until||!remaining||stat(p.mindset?.burnout,0)>=80){
        r.until=Math.min(r.until,minute);r.left=true;
        r.reason=!remaining?'手头的工作已经收尾或暂时无法推进，我先下班了。':stat(p.mindset?.burnout,0)>=80?'今天有点累，我先回去休息了。':r.minutes>0?'今天就做到这里，我先下班了。':'今天先下班了，明天继续。';
      }
    }
  }
  function departure(c,ref){return c.internShifts?.day===c.day?c.internShifts.records[ref.slice(7)]?.until??END:END;}
  function available(c,ref,minute){return minute<END||minute<departure(c,ref);}
  function accrue(c,people,from,to){
    const s=ensure(c);
    for(const p of people){const r=s.records[p.id];if(!r||r.left)continue;
      const minutes=Math.max(0,Math.min(to,r.until)-Math.max(from,r.start));if(!minutes)continue;
      const first=!r.minutes;r.minutes+=minutes;p.mindset??={morale:50,loyalty:50,burnout:0};
      const reduction=root.EquipmentSystem?.fatigue(c,p,r.itemFatigue)||0;
      if(first&&reduction<0){const sources=(root.EquipmentSystem?.equipped(c,'talent:'+p.id)||[]).map(e=>root.EquipmentCatalog?.get(e.definitionId)).filter(d=>d?.effects.some(e=>e.type==='fatigue')).map(d=>root.BenefitFeedback?.source(d));if(r.itemSource)sources.push(r.itemSource);root.BenefitFeedback?.emit(c,p,[{type:'text',key:'overtime',label:'自主加班',value:Math.round(r.until-r.start)+'分钟'},{type:'text',key:'fatigue',label:'疲惫减免',value:Math.abs(reduction)+'/30分'}],'加班装备生效',sources,'effect');}
      p.mindset.burnout=clamp(stat(p.mindset.burnout,0)+minutes/30*(8-.04*stat(p.archetype?.stress)+(root.EquipmentSystem?.fatigue(c,p,r.itemFatigue)||0)),0,100);
    }
  }
  function settle(c,people){
    for(const p of people)if(p.state==='已入职'&&!p.orgEmployee){
      const old=p.internOvertime;if(old?.day===c.day)continue;
      const r=c.internShifts?.day===c.day?c.internShifts.records[p.id]:null;
      p.internOvertime={day:c.day,streak:r?.minutes>0?(old?.day===c.day-1?old.streak:0)+1:0};
      if(!r?.minutes&&p.mindset){const before={...p.mindset};p.mindset.burnout=Math.max(0,stat(p.mindset.burnout,0)-12);root.BenefitFeedback?.mindset(c,p,before,'休息恢复',[],'daily');}
    }
  }
  const escape=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  let presenting=false;
  function notify(){
    if(presenting)return;
    const c=root.state?.career,dialog=root.document?.getElementById('modal');
    if(!c||!dialog||dialog.open||root.state.dayAdvance||root.state.page!=='office'||c.officeClock?.settled)return;
    if(c.internShifts?.day!==c.day)return;
    const r=Object.values(c.internShifts.records).find(r=>r.left&&!r.notified);if(!r)return;
    presenting=true;
    try{root.modal('','','',{cls:'intern-leave-dialog',customContent:`<div class="modal-default-inner"><div class="modal-header-row"><div><span class="event-eyebrow">下班告知</span><h2>${escape(r.name)}下班了</h2></div></div><div class="modal-body-content"><p>“${escape(r.reason)}”</p><p>未完成的任务已保留进度，下一工作日继续。</p></div><div class="actions"><button class="primary" data-intern-leave-ok>好的</button></div></div>`});
    }finally{presenting=false;}
    dialog.oncancel=e=>e.preventDefault();
    dialog.querySelector('[data-intern-leave-ok]').onclick=e=>{e.stopPropagation();r.notified=true;root.persistCareer?.();dialog.oncancel=null;dialog.close();};
    root.persistCareer?.();
  }
  root.InternShifts={ensure,chance,decide,update,departure,available,accrue,settle,notify};
})(typeof window!=='undefined'?window:globalThis);
