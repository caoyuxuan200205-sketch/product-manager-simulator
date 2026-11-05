/* Non-blocking, disposable views of saved BenefitFeedback receipts. */
(function(root){

  'use strict';
  const displayRect=el=>{const r=el?.getBoundingClientRect();return root.GameDisplay?.rect(r)||r;};

  const B=root.BenefitFeedback,E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num=n=>Number(n).toLocaleString('zh-CN',{maximumFractionDigits:2}),signed=n=>(n>0?'+':'')+num(n);
  let owner=null,frameId=0,timer=0,last=0;const views=new Map();
  const current=()=>root.state?.career;
  function sourceMarkup(list,base){
    const items=B.sources(list);if(!items.length)return '';
    const description=(base!=null?'基础经验 '+base+'；':'')+items.map(s=>s.name+(s.value!=null?' +'+s.value+(s.unit||''):'')).join('；');
    return `<div class="benefit-source-strip" title="${E(description)}" aria-label="${E(description)}">${base!=null?`<span>基础 ${base}</span>`:''}${items.slice(0,4).map(s=>`<span class="${s.ended?'is-ended':''}">${s.icon?`<img src="${E(s.icon)}" alt="${E(s.name)}${s.ended?'（已结束）':''}">`:'<i aria-hidden="true">✦</i><b>导师</b>'}${s.ended?'<b>×</b>':s.value!=null?`<b>+${num(s.value)}</b>`:''}</span>`).join('')}</div>`;
  }
  function mounted(){
    const c=current();if(owner===c)return;
    for(const v of views.values())v.el.remove();views.clear();owner=c;last=0;
    if(c?.benefitFeedback){const s=B.ensure(c);s.queue.unshift(...(s.presenting||[]));s.presenting=[];}
  }
  function context(receipt){
    const state=root.state;
    if(!state||['title','setup'].includes(state.page)||document.hidden||state.dayAdvance||state.recruitReveal||state.fullscreenPersonId!=null||root.OnboardingMeeting?.active())return null;
    if(root.GuidanceFeedback?.active()||current()?.workActivities?.history?.some(r=>['pending','dialogue'].includes(r.guidanceFeedback)))return null;
    if(document.querySelector('dialog[open]:not(.message-window):not(.workspace-window)'))return null;
    const explicit=['instant','equipment'].includes(receipt.category),profile=document.querySelector(`.equipment-profile[data-benefit-ref="${receipt.ref}"]`);
    if(root.EquipmentUI?.isOpen()&&!profile)return null;
    if((state.page!=='office'||state.messageWindowOpen||root.OfficeSocial?.isOpen?.())&&!explicit)return null;
    if(profile)return {kind:'profile',box:displayRect(profile.querySelector('.equipment-person')),bottom:displayRect(profile).bottom};
    const panel=document.querySelector('.workspace-window[open],.message-window[open]');
    if(panel)return explicit?{kind:'panel',box:displayRect(panel)}:null;
    const actor=document.querySelector(`.office-player-hit[data-ref="${receipt.ref}"]:not([hidden])`);
    if(actor){const box=displayRect(actor),work=displayRect(document.querySelector(`.work-progress-stack[data-actor="${receipt.ref}"]`));return {kind:'actor',box,work};}
    return {kind:'corner',box:displayRect(document.querySelector('#office-viewport'))};
  }
  function markup(receipt,plans){
    const P=root.GuidanceFeedback.presentation;
    return `<small class="benefit-caption">${E(receipt.name)} · ${E(receipt.reason)}</small>`+receipt.rows.map(row=>{
      if(row.type==='growth')return P.markup([plans.find(p=>p.skill.key===row.key)]);
      if(row.type==='attribute')return `<div class="guidance-xp-card benefit-value-card is-settled" data-benefit-key="${E(row.key)}">${P.frame}<span class="guidance-xp-label">${E(row.label)}</span><span></span><strong class="guidance-xp-gain">${row.before} → ${row.after}</strong></div>`;
      return `<div class="guidance-xp-card benefit-value-card ${row.good===false?'benefit-negative':''}" data-benefit-key="${E(row.key)}">${P.frame}<span class="guidance-xp-label">${E(row.label)}</span>${row.type==='metric'?`<div class="work-progress-track guidance-reward-track" role="progressbar" aria-label="${E(row.label)}${row.effective?'有效值':''}" aria-valuemin="0" aria-valuemax="100"><i></i></div>`:'<span></span>'}<strong class="guidance-xp-gain">${E(row.type==='metric'?signed(row.delta):row.value)}</strong></div>`;
    }).join('')+sourceMarkup(receipt.sources);
  }
  function start(receipt){
    const s=B.ensure(owner),extra=receipt.rows.splice(4);
    if(extra.length)s.queue.unshift({...receipt,id:++s.seq,rows:extra});
    const el=document.createElement('aside');el.className='benefit-feedback';el.dataset.benefitRef=receipt.ref;el.dataset.receiptId=receipt.id;el.setAttribute('aria-label',receipt.name+' · '+receipt.reason);
    const plans=receipt.rows.filter(r=>r.type==='growth').map(root.GuidanceFeedback.presentation.plan);
    el.innerHTML=markup(receipt,plans);document.body.append(el);
    const v={receipt,el,plans,time:0,duration:Math.max(3000,...plans.map(p=>p.end+1000))};views.set(receipt.id,v);
    (s.presenting??=[]).push(receipt);root.persistCareer?.();return v;
  }
  function paint(v,reduced){
    const t=reduced?Infinity:v.time;root.GuidanceFeedback.presentation.paint(t,v.plans,v.el);
    for(const r of v.receipt.rows)if(r.type==='metric'){
      const card=v.el.querySelector(`[data-benefit-key="${r.key}"]`),track=card.querySelector('[role="progressbar"]'),settled=t>=1450;
      const progress=Math.min(1,Math.max(0,(t-180)/1000)),value=r.before+(r.after-r.before)*(1-Math.pow(1-progress,2));
      track.querySelector('i').style.width=Math.max(0,Math.min(100,value))+'%';track.setAttribute('aria-valuenow',num(value));
      track.setAttribute('aria-valuetext',`${r.label}${r.effective?'有效值':''} ${num(r.before)} → ${num(r.after)}`);
      card.classList.toggle('is-settled',settled);const gain=card.querySelector('strong'),text=settled?num(r.after):signed(r.delta);if(gain.textContent!==text)gain.textContent=text;
    }
  }
  function position(v,ctx,placed){
    const el=v.el;el.hidden=false;const width=el.offsetWidth,height=el.offsetHeight,box=ctx.box;
    let x=box?box.left+box.width/2:(root.innerWidth/(root.GameDisplay?.scale||1))-width/2-24,y=box?box.top-height-14:160;
    if(ctx.kind==='actor'&&ctx.work)y=Math.min(y,ctx.work.top-height-8);
    if(ctx.kind==='profile')y=Math.max(box.bottom+10,ctx.bottom-height-12);
    if(ctx.kind==='panel'){x=box.right-width/2-24;y=box.top+84;}
    if(ctx.kind==='corner'){x=(root.innerWidth/(root.GameDisplay?.scale||1))-width/2-28;y=Math.max(160,(box?.top||0)+90);}
    x=Math.max(12,Math.min((root.innerWidth/(root.GameDisplay?.scale||1))-width-12,x-width/2));
    const top=(displayRect(document.querySelector('.topbar'))?.bottom||0)+12,bottom=displayRect(document.querySelector('.office-time'))?.top||(root.innerHeight/(root.GameDisplay?.scale||1))-12;
    y=Math.max(top,Math.min(bottom-height-12,y));
    for(const other of placed)if(x<other.x+other.width+8&&x+width>other.x-8&&y<other.y+other.height+8&&y+height>other.y-8){const above=other.y-height-8,below=other.y+other.height+8;if(above>=top)y=above;else if(below+height<bottom-12)y=below;else x=Math.max(12,other.x-width-8);}
    y=Math.max(top,y);el.style.left=x+'px';el.style.top=y+'px';placed.push({x,y,width,height});
  }
  function tick(now){
    frameId=0;mounted();const c=current();if(!c)return;
    const s=c.benefitFeedback;if(!s)return;
    const dt=last?Math.max(0,Math.min(100,now-last)):0;last=now;
    s.queue=s.queue.filter(r=>r.day>=c.day-1&&(root.people||[]).some(p=>'talent:'+p.id===r.ref&&p.state==='已入职'));
    const placed=[];for(const [id,v] of views){
      const ctx=context(v.receipt);if(!ctx){v.el.hidden=true;continue;}
      v.time+=dt;paint(v,root.matchMedia('(prefers-reduced-motion: reduce)').matches);position(v,ctx,placed);
      if(v.time>=v.duration){v.el.remove();views.delete(id);s.presenting=s.presenting.filter(r=>r.id!==id);root.persistCareer?.();}
    }
    if(views.size<2){const ready=s.queue.map((r,index)=>({r,index,priority:r.rows.some(x=>x.type==='growth'&&x.after>x.before)?3:['instant','equipment'].includes(r.category)?2:1})).filter(({r})=>!Array.from(views.values()).some(v=>v.receipt.ref===r.ref)&&context(r)).sort((a,b)=>b.priority-a.priority||a.index-b.index);if(ready.length){const v=start(s.queue.splice(ready[0].index,1)[0]);paint(v,root.matchMedia('(prefers-reduced-motion: reduce)').matches);position(v,context(v.receipt),placed);}}
    if(views.size)frameId=root.requestAnimationFrame(tick);
    else if(s.queue.length&&!['title','setup'].includes(root.state.page))timer=root.setTimeout(wake,250);
  }
  function wake(){if(timer){root.clearTimeout(timer);timer=0;}if(!root.document||frameId)return;frameId=root.requestAnimationFrame(tick);}
  function mount(){mounted();if(views.size)for(const v of views.values())if(!context(v.receipt))v.el.hidden=true;if(current()?.benefitFeedback?.queue.length)wake();}
  // A deferred queue only needs a fresh check after a reading surface closes.
  document.addEventListener('close',wake,true);document.addEventListener('visibilitychange',wake);
  root.BenefitFeedbackUI={wake,mount,sourceMarkup};
})(window);
