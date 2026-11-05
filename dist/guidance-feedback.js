/* Guidance rewards are settled by WorkActivities. This adapter only presents
 * their saved result: office growth bubble, then the shared character dialogue. */
(function(root){

  'use strict';
  const displayRect=el=>{const r=el?.getBoundingClientRect();return root.GameDisplay?.rect(r)||r;};

  const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const number=n=>Number(n).toLocaleString('zh-CN',{maximumFractionDigits:2});
  const current=()=>root.state?.career;
  let session=null;
  function available(){
    return root.state?.page==='office'&&!document.hidden&&!root.state.messageWindowOpen&&!root.state.dayAdvance&&!root.state.recruitReveal&&root.state.fullscreenPersonId==null&&!root.OnboardingMeeting?.active()&&!document.querySelector('dialog[open],#onboarding-meeting,.office-people-panel')&&!root.OfficeSocial?.isOpen?.()&&!root.OfficeDecor?.isOpen?.();
  }
  function growthRows(record){
    const rows=record.growth.skills;
    if(record.growth.level){
      const s=record.growth.level;
      return `<div class="guidance-skill ${s.after>s.before?'is-level-up':''}"><div><span>等级经验</span><strong>+${number(s.experience)}</strong></div><p>${s.after>s.before?`升级！Lv.${s.before} → Lv.${s.after}`:`Lv.${s.after} · 继续积累经验后升级`}</p><p>${s.after>=s.cap?'能力已达潜力上限':`下一级经验 ${number(s.xp)} / ${s.threshold}`}</p>${s.after<s.cap?`<div class="guidance-xp-track"><i style="width:${Math.min(100,100*s.xp/s.threshold)}%"></i></div>`:''}</div>`+rows.map(r=>`<div class="guidance-skill is-level-up"><div><span>${E(r.label)}</span><strong>${r.before} → ${r.after}</strong></div><p>升级获得能力 +${r.after-r.before}</p></div>`).join('');
    }
    if(!rows.length)return '<p class="guidance-at-cap">本次指导已完成 · 当前能力已达成长上限</p>';
    return rows.map(s=>`<div class="guidance-skill ${s.after>s.before?'is-level-up':''}"><div><span>${E(s.label)}</span><strong>${s.after>s.before?`${s.before} <i>→</i> ${s.after}`:`经验 +${number(s.experience)}`}</strong></div><p>${s.after>s.before?`经验 +${number(s.experience)} · `:''}${s.after>=s.cap?'已达当前成长上限':`下一级经验 ${number(s.xp)} / ${s.threshold}`}</p>${s.after<s.cap?`<div class="guidance-xp-track"><i style="width:${Math.min(100,100*s.xp/s.threshold)}%"></i></div>`:''}</div>`).join('');
  }
  const xpThreshold=(level,skill)=>skill?.level?root.Project.levelThreshold(level):8+Math.floor(level/20);
  // Replay only the saved reward. Cross a level by filling the old bar, holding
  // its flash briefly, then continuing with the retained XP in the new bar.
  function progressPlan(skill,index){
    let beforeXp=skill.xp-skill.experience;
    for(let level=skill.before;level<skill.after;level++)beforeXp+=xpThreshold(level,skill);
    beforeXp=Math.max(0,beforeXp);
    const stages=[];let time=220+index*100,xp=beforeXp,level=skill.before,remaining=skill.experience;
    while(remaining>1e-7&&level<skill.cap){
      const max=xpThreshold(level,skill),amount=Math.min(remaining,max-xp),duration=Math.max(180,1500*amount/skill.experience);
      stages.push({start:time,end:time+duration,from:xp,to:xp+amount,max,level});time+=duration;xp+=amount;remaining-=amount;
      if(xp>=max-1e-7){
        stages.push({start:time,end:time+180,from:max,to:max,max,level:level+1,flash:true});time+=180;level++;xp=0;
      }
    }
    return {skill,stages,beforeXp,end:time};
  }
  const progressFrame='<svg class="work-progress-frame" viewBox="0 0 184 36" preserveAspectRatio="none" aria-hidden="true"><path class="frame-glow" d="M8.5 .75H175.5L183.25 8.5V27.5L175.5 35.25H8.5L.75 27.5V8.5Z"/><path class="frame-main" d="M8.5 .75H175.5L183.25 8.5V27.5L175.5 35.25H8.5L.75 27.5V8.5Z"/><path class="frame-inner" d="M9 2.4H175L181.6 9V27L175 33.6H9L2.4 27V9Z"/></svg>';
  function progressMarkup(plans){
    if(!plans.length)return `<div class="guidance-xp-card guidance-xp-capped">${progressFrame}<span>当前能力已达成长上限</span></div>`;
    return plans.map(({skill:s})=>`<div class="guidance-xp-card" data-skill="${E(s.id)}">${progressFrame}<span class="guidance-xp-label">${E(s.label)}</span><div class="work-progress-track guidance-reward-track" role="progressbar" aria-label="${E(s.label)}经验积累" aria-valuemin="0"><i></i></div><strong class="guidance-xp-gain">+${number(s.experience)}</strong></div>`).join('');
  }
  function animateProgress(time,plans=session.plans,host=session.bubble){
    for(const plan of plans){
      const {skill:s,stages}=plan,card=host.querySelector(`[data-skill="${s.id}"]`),track=card?.querySelector('.guidance-reward-track');
      if(!track)continue;
      const settled=time>=plan.end;
      let value=plan.beforeXp,max=xpThreshold(s.before,s),level=s.before,flash=false;
      if(settled){level=s.after;max=s.threshold;value=s.after>=s.cap?max:s.xp;}
      else{
        const stage=stages.find(stage=>time<stage.end);
        if(stage){
          level=stage.level;max=stage.max;flash=!!stage.flash;
          const t=Math.max(0,Math.min(1,(time-stage.start)/(stage.end-stage.start))),eased=1-Math.pow(1-t,2);
          value=stage.from+(stage.to-stage.from)*eased;
        }
      }
      const gained=level-s.before;
      card.classList.toggle('is-level-up',gained>0);card.classList.toggle('is-flashing',flash);
      card.classList.toggle('is-settled',settled);
      const gain=card.querySelector('.guidance-xp-gain'),text=settled?(s.level?`Lv.${s.after}`:number(s.after)):`+${number(s.experience)}`;
      if(gain.textContent!==text)gain.textContent=text;
      gain.setAttribute('aria-label',settled?(s.level?`当前等级 Lv.${s.after}`:`${s.label}当前数值 ${s.after}`):`本次等级经验增加 ${number(s.experience)}`);
      track.querySelector('i').style.width=Math.min(100,100*value/max)+'%';
      track.setAttribute('aria-valuemax',String(max));track.setAttribute('aria-valuenow',number(value));
      track.setAttribute('aria-valuetext',`${s.label} ${level}，经验 ${number(value)} / ${max}，本次经验 +${number(s.experience)}`);
    }
  }
  function lineFor(record){
    const focus=record.growth.skills.map(s=>s.label).join('和')||root.Project.skills[record.focus]||'工作方法';
    const concrete={product:'先弄清楚用户要解决什么，再决定做什么功能',ai:'先把场景和评估标准想清楚，再选 AI 方案',data:'先确认指标口径，再用数据验证判断',execution:'把目标拆成可以检查的小步骤，一步步推进'}[record.focus]||'把问题拆清楚，再结合实际工作反复练习';
    const upgraded=record.growth.skills.some(s=>s.after>s.before);
    return `谢谢你专门花时间指导我！${upgraded?`这次在${focus}上更有把握了。`:'刚才卡住的地方，现在有思路了。'}\n我记住了：${concrete}。接下来我会在任务里试试，遇到问题再来请教你。`;
  }
  function showDialogue(){
    if(!session||!available())return;
    const {career,record,person}=session;
    session.bubble?.remove();session.bubble=null;session.phase='dialogue';record.guidanceFeedback='dialogue';
    const content=root.MeetingUI.shell({person,role:person.role||'产品实习生',eyebrow:'MENTORING · 一对一指导',badge:`第 ${record.completedDay} 天`,stats:[],status:'整理好笔记，想对你说声谢谢',caption:'GROWING TOGETHER',detail:[person.school,person.major].filter(Boolean).join(' · '),topic:'谢谢你的指导',progress:'指导已完成',close:'<button type="button" class="wm-close" data-guidance="close" aria-label="结束指导对话">×</button>',content:root.MeetingUI.dialogue(person,lineFor(record))+`<section class="guidance-result" aria-label="本次指导成长"><h3>本次成长</h3>${growthRows(record)}</section>`,notice:'成长已保存',footer:'<button type="button" class="wm-primary" data-guidance="close">好，继续加油 →</button>'});
    root.modal('','','',{cls:'guidance-dialog classic-meeting',customContent:root.MeetingUI.decorate(content,'guidance')});
    const dialog=document.getElementById('modal');dialog.dataset.guidanceActivity=record.id;dialog.setAttribute('aria-label',`${person.name}的指导反馈`);
    root.MeetingUI.streamMeeting(career,`guidance:${record.id}`);
    root.persistCareer?.();
  }
  function close(){
    if(!session)return;
    const {record,career,focusBefore}=session;
    record.guidanceFeedback='done';session.bubble?.remove();session=null;
    const dialog=document.getElementById('modal');
    if(dialog?.classList.contains('guidance-dialog')){dialog.close();delete dialog.dataset.guidanceActivity;}
    if(current()===career){root.persistCareer?.();root.render?.();root.resumeAfterReading?.();}
    if(focusBefore?.isConnected)focusBefore.focus();
  }
  function mount(){
    if(session&&session.career!==current()){session.bubble?.remove();session=null;}
    if(session?.phase==='bubble'&&!available()&&session.bubble)session.bubble.hidden=true;
    const dialog=document.getElementById('modal');
    if(dialog&&!dialog.dataset.guidanceBound){
      dialog.dataset.guidanceBound='1';
      dialog.addEventListener('cancel',e=>{if(dialog.classList.contains('guidance-dialog')){e.preventDefault();close();}});
      dialog.addEventListener('close',()=>{if(session?.phase==='dialogue'&&!dialog.open)close();});
    }
  }
  function frame(now){
    const c=current();if(!c)return;
    mount();
    if(session&&session.career!==c){session.bubble?.remove();session=null;}
    if(!session){
      if(!available())return;
      // Old saves have no feedback flag and must never replay historical rewards.
      const record=[...(c.workActivities?.history||[])].reverse().find(r=>Array.isArray(r.growth?.skills)&&['pending','dialogue'].includes(r.guidanceFeedback)&&!r.cancelled);
      if(!record)return;
      const person=(root.people||[]).find(p=>p.id===record.personId);
      if(person?.state!=='已入职'){record.guidanceFeedback='done';root.persistCareer?.();return;}
      const plans=(record.growth.level?[record.growth.level]:record.growth.skills).map(progressPlan);
      session={career:c,record,person,plans,phase:'bubble',visibleMs:0,last:now,focusBefore:document.activeElement,started:now};
      root.pauseForReading?.();
      root.OfficeActor?.select('talent:'+person.id);
      if(record.guidanceFeedback==='dialogue'){showDialogue();return;}
    }
    if(session.phase==='dialogue')return;
    const elapsed=Math.max(0,Math.min(100,now-session.last));session.last=now;
    if(!available()){if(session.bubble)session.bubble.hidden=true;return;}
    const target=document.querySelector(`.office-player-hit[data-ref="talent:${session.person.id}"]:not([hidden])`);
    // Give camera following a moment to reveal the member's current floor.
    if(!target&&now-session.started<2000)return;
    if(!session.bubble){
      const bubble=document.createElement('div');bubble.className='guidance-growth-bubble';bubble.setAttribute('aria-label',`${session.person.name}的指导成长`);
      bubble.innerHTML=progressMarkup(session.plans)+(root.BenefitFeedbackUI?.sourceMarkup(session.record.growth.sources,session.record.growth.base)||'');
      document.body.appendChild(bubble);session.bubble=bubble;
    }
    const bubble=session.bubble;bubble.hidden=false;
    const box=displayRect(target),view=displayRect(document.querySelector('#office-viewport')),header=displayRect(document.querySelector('.topbar'));
    const width=bubble.offsetWidth,height=bubble.offsetHeight;
    const work=displayRect(document.querySelector(`.work-progress-stack[data-actor="talent:${session.person.id}"]`));
    const x=box?box.left+box.width/2:(view?view.left+view.width/2:(root.innerWidth/(root.GameDisplay?.scale||1))/2),y=box?Math.min(box.top-18,work?work.top-8:Infinity):(view?view.top+view.height*.45:(root.innerHeight/(root.GameDisplay?.scale||1))*.45);
    const bottom=displayRect(document.querySelector('.office-time'))?.top||(root.innerHeight/(root.GameDisplay?.scale||1))-28;
    bubble.style.left=Math.max(12,Math.min((root.innerWidth/(root.GameDisplay?.scale||1))-width-12,x-width/2))+'px';
    bubble.style.top=Math.max((header?.bottom||0)+12,Math.min(bottom-height-12,y-height))+'px';
    session.visibleMs+=elapsed;
    const reduced=root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    animateProgress(reduced?Infinity:session.visibleMs);
    if(session.visibleMs>=(reduced?1800:Math.max(2700,...session.plans.map(p=>p.end+1100))))showDialogue();
  }
  document.addEventListener('click',e=>{if(e.target.closest('[data-guidance="close"]')){e.preventDefault();e.stopPropagation();close();}});
  root.GuidanceFeedback={frame,mount,close,active:()=>!!session,presentation:{plan:progressPlan,markup:progressMarkup,paint:animateProgress,frame:progressFrame}};
})(window);
