(function(root){
  'use strict';
  const W=root.MemberWelcome,E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const control=(action,text,id,cls='')=>`<button type="button" class="${cls}" data-welcome="${action}" data-member="${id}">${text}</button>`;
  const current=()=>root.state?.career;
  let focusBefore=null;
  function button(p){
    const c=current();if(!c||!W.eligible(p))return '';
    const m=W.invite(c,p);
    return control('open',m.status==='completed'?'查看入职谈话纪要':m.stage?'继续入职会议 →':'参加新人入职会议 →',p.id,'secondary wm-team-entry');
  }
  function messageMember(msg){
    if(msg.memberMeetingId!=null)return (root.people||[]).find(p=>p.id===msg.memberMeetingId);
    if(!/^新人入职 · /.test(msg.subject||''))return null;
    return (root.people||[]).find(p=>msg.subject===`新人入职 · ${p.name}（${p.role||'实习生'}）`);
  }
  function messageBar(msg){
    const p=messageMember(msg);if(!p)return '';
    if(!W.eligible(p))return '<div class="ibx-project-jump"><div><b>新人入职会议</b><span>成员已不在岗，无法继续本次谈话。</span></div></div>';
    return `<div class="ibx-project-jump wm-message-entry"><div><b>与 ${E(p.name)} 的入职谈话</b><span>欢迎、成长与工作预期，沟通会影响新人的实际状态。</span></div>${button(p)}</div>`;
  }
  function effects(result){return `<div class="wm-effects" role="status">${W.describe(result).map(text=>`<span>${E(text)}</span>`).join('')}</div>`;}
  function summary(m){
    return `<div class="wm-summary"><div class="wm-summary-title"><span>MEETING NOTES</span><h3>你们的第一次工作约定</h3><p>以下变化已写入成员状态，之后会影响日常表现与成长。</p></div>${m.results.map((r,i)=>`<article><small>0${i+1} · ${W.rounds[i].title}</small><strong>${E(r.label)}</strong><p>${E(r.reply)}</p>${effects(r)}</article>`).join('')}</div>`;
  }
  function markup(c,p,m){
    const name=E(p.name),stage=m.stage,round=W.rounds[stage-1],result=m.results[stage-1];
    const line=stage===0?`你好，我是${p.name}，${p.school||''}${p.major?' · '+p.major:''}。今天正式加入团队，很高兴认识你。虽然还有些紧张，但我想尽快把工作做好。`:stage===4?'谢谢今天的交流。我记下了我们聊的成长方向和工作方式，接下来一起把产品做好吧。':round.line(p);
    const status=stage===0?'带着一点紧张，等你开始第一次交流':stage===4?'收好会议笔记，准备开始新工作':result?'认真听完你的回应，点头记下约定':'把笔记本摊开，等待你的建议';
    const topic=stage===0?'第一次见面':stage===4?'会议纪要':round.title;
    let conversation='';
    if(stage===4)conversation=summary(m);
    else{
      conversation=root.MeetingUI.dialogue(p,line,stage===0?{namespace:'welcome',action:'next',attributes:{'data-member':p.id},label:'点击继续 ▶'}:'');
      if(round){
        if(result)conversation+=`<div class="wm-your-reply"><small>你的回应</small><p>${E(result.label)}</p></div><div class="wm-response"><b>${name}：</b><p>${E(result.reply)}</p>${effects(result)}${control('next',stage===3?'完成谈话，查看纪要 →':'继续聊聊 →',p.id,'wm-primary')}</div>`;
        else conversation+=`<div class="wm-question"><small>你会怎么回应？</small><div class="wm-options">${round.options.map((o,i)=>`<button type="button" data-welcome="choose" data-member="${p.id}" data-option="${i}"><span>${String.fromCharCode(65+i)}</span><strong>${E(o.label)}</strong><em>${E(o.tag)}</em></button>`).join('')}</div></div>`;
      }
    }
    return root.MeetingUI.shell({person:p,role:p.role||'产品实习生',eyebrow:'WELCOME MEETING · 新人入职会议',badge:`第 ${m.joinedDay} 个工作日入职`,stats:[{label:'士气',value:Math.round(p.mindset?.morale||0)},{label:'忠诚',value:Math.round(p.mindset?.loyalty||0)}],status,caption:'YOUR NEW TEAMMATE',detail:`${p.school||''} · ${p.major||''}`,topic,progress:`第 ${stage+1} / 5 幕`,content:conversation,close:control('leave','×',p.id,'wm-close'),sceneAction:stage===0?control('next','跳过开场 »',p.id,'wm-text-button'):'',notice:stage===4?'会议已完成 · 属性变化已保存':'',footer:control('leave',stage===4?'返回工作台 →':'稍后再聊 · 返回工作台',p.id,stage===4?'wm-primary':'wm-secondary')});
  }
  function open(id){
    const c=current(),p=(root.people||[]).find(p=>p.id===Number(id));
    if(!c||!W.eligible(p)){root.toast?.('成员当前无法参加新人入职会议。');return;}
    const m=W.invite(c,p);m.autoSeen=true;
    c.activeWelcomeMember=p.id;
    if(root.state.page!=='office'){root.state.page='office';root.state.lastGamePage='office';root.render();}
    root.Mindset.ensure(c,root.people);
    const invite=c.spine?.messages.find(msg=>msg.memberMeetingId===p.id||messageMember(msg)?.id===p.id);
    if(invite)root.Spine.markRead(c,invite.id);
    root.OfficeMessages?.close();
    root.modal('','','',{cls:'welcome-dialog classic-meeting',customContent:root.MeetingUI.decorate(markup(c,p,m),'welcome',p.id)});
    document.querySelectorAll('#modal .wm-footer [data-welcome="leave"]').forEach(button=>button.remove());
    if(m.stage<4){
      const response=m.results[m.stage-1];
      root.MeetingUI.streamMeeting(c,`welcome:${p.id}:${m.stage}:${response?'response':'line'}`,response?'.wm-response > p':'.wm-dialogue-bubble > p');
    }
    if(m.stage===4)root.MeetingUI.ending({record:m,person:p,kind:'intern',key:`welcome:${p.id}`,close:leave});
    root.persistCareer?.();
  }
  function leave(){
    const c=current();if(c)delete c.activeWelcomeMember;
    const el=document.getElementById('modal');el?.close();
    root.render();root.persistCareer?.();
    (focusBefore?.isConnected?focusBefore:document.querySelector('.sidebar nav [data-page="orgchart"]'))?.focus();
  }
  function mount(){
    const c=current(),dialog=document.getElementById('modal');
    if(dialog&&!dialog.dataset.welcomeBound){
      dialog.dataset.welcomeBound='1';
      dialog.addEventListener('cancel',e=>{if(dialog.classList.contains('welcome-dialog')){e.preventDefault();leave();}});
    }
    if(!c||root.OnboardingMeeting?.active()||root.state.page==='title'||root.state.page==='setup'||root.state.fullscreenPersonId!=null||dialog?.open||root.state.dayAdvance||root.state.recruitReveal)return;
    W.ensure(c,root.people);
    if(c.activeWelcomeMember!=null){
      const p=(root.people||[]).find(p=>p.id===c.activeWelcomeMember);
      if(W.eligible(p)){open(p.id);return;}
      delete c.activeWelcomeMember;
    }
    const pending=(root.people||[]).find(p=>W.eligible(p)&&!c.memberMeetings[p.id].autoSeen&&c.memberMeetings[p.id].status!=='completed');
    if(pending){focusBefore=document.activeElement;open(pending.id);}
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-welcome]');if(!b||b.disabled)return;
    e.preventDefault();e.stopPropagation();
    const c=current(),id=Number(b.dataset.member),a=b.dataset.welcome;
    try{
      if(a==='open'){focusBefore=document.activeElement;open(id);}
      else if(a==='leave')leave();
      else if(c?.activeWelcomeMember===id){
        if(a==='next')W.next(c,root.people,id);
        if(a==='choose')W.choose(c,root.people,id,Number(b.dataset.option));
        root.persistCareer?.();open(id);
        requestAnimationFrame(()=>document.querySelector('.wm-response, .wm-summary')?.scrollIntoView({block:'nearest'}));
      }
    }catch(error){root.toast?.(error.message);}
  });
  root.MemberWelcomeUI={button,messageBar,mount,open};
})(window);
