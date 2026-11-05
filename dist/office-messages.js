(function(root){

  'use strict';
  const displayRect=el=>{const r=el?.getBoundingClientRect();return root.GameDisplay?.rect(r)||r;};

  const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let owner,host,card,locator,selected=null,preview=null,until=0,key='',view={};
  const urgent=m=>m.kind==='decision'&&m.resolved===null;
  const messages=c=>c?.spine?.messages||[];
  // The archive contains delivered messages only; future arrivals stay in the queue.
  const history=c=>messages(c).filter(m=>m.read||m.officeNotice?.shown);
  const available=c=>history(c).filter(m=>!m.read||urgent(m));
  // Persist the schedule on the original message: save/load never rerolls deliveries.
  function schedule(c){
    let changed=false,tail=525;
    for(const m of messages(c))if(m.officeNotice?.day===c.day&&!urgent(m)&&m.kind!=='alert')tail=Math.max(tail,m.officeNotice.minute);
    for(const m of messages(c)){
      if(m.officeNotice||m.read)continue;
      const now=root.Career.clock(c).minute,priority=urgent(m)||m.kind==='alert'||/^回复[：:]/.test(m.subject||'');
      const minute=priority?now:Math.min(1065,Math.max(now+10+(m.id%11),tail+30+(m.id*17%31)));
      m.officeNotice={day:c.day,minute,shown:false};if(!priority)tail=minute;changed=true;
    }
    return changed;
  }
  function nextDue(c){
    const minute=root.Career.clock(c).minute,cooldown=c.office?.messageDelivery;
    if(cooldown?.day===c.day&&minute<cooldown.nextMinute)return null;
    return messages(c).filter(m=>!m.read&&!m.officeNotice?.shown&&m.officeNotice&&(m.officeNotice.day<c.day||m.officeNotice.minute<=minute))
      .sort((a,b)=>Number(urgent(b))-Number(urgent(a))||Number(b.kind==='alert')-Number(a.kind==='alert')||a.id-b.id)[0]||null;
  }
  function finish(id){
    const c=root.state?.career,s=c?.office?.messageSession;
    if(!s||(id!=null&&s.id!==Number(id)))return;
    delete c.office.messageSession;
    const clock=root.Career.clock(c);
    if(s.automatic&&s.resume&&s.day===c.day&&root.state.page==='office'&&clock.minute<root.Career.WORK_END)clock.paused=false;
    save();root.refreshOfficeClock?.();
  }
  function save(){if(!root.officePreview)root.persistCareer?.();}
  function isOpen(){return !!selected&&root.state?.page==='office'&&owner===root.state?.career;}
  function open(id,options={}){
    const c=root.state?.career,m=messages(c).find(x=>x.id===+id);if(!m)return;
    if(root.state.page!=='office'){
      root.state.page='office';root.state.lastGamePage='office';root.render();
    }
    // Switching from a previous reader or meeting must release its time hold first.
    const previous=c.office?.messageSession;
    if(previous&&previous.id!==m.id)finish(previous.id);
    c.office??={};
    if(!c.office.messageSession)c.office.messageSession={id:m.id,day:c.day,automatic:!!options.automatic,resume:!root.Career.clock(c).paused};
    if(!m.officeNotice)m.officeNotice={day:c.day,minute:root.Career.clock(c).minute,shown:true};
    m.officeNotice.shown=true;
    root.Spine.markRead(c,m.id);root.state.msgId=m.id;
    if(root.MeetingUI?.supports(m)){root.MeetingUI.open(m.id);return;}
    root.OfficeSocial?.close(false);root.OfficeDecor?.close();
    root.Office3DGame?.closeSelection();
    selected=m.id;preview=null;
    save();root.render();root.refreshOfficeClock?.();
    card?.querySelector('[data-notice="close"]')?.focus({preventScroll:true});
  }
  function restoreMeeting(c){
    const session=c?.office?.messageSession,m=messages(c).find(m=>m.id===session?.id);
    if(!m||session.day!==c.day||!root.MeetingUI?.supports(m))return false;
    if(!c.activeMeeting)c.activeMeeting={type:'message',id:m.id};
    return c.activeMeeting.type==='message'&&c.activeMeeting.id===m.id;
  }
  function close(options={}){
    // Initial title rendering closes office panels. Keep a saved conversation
    // available for resume, including legacy project-linked decision readers.
    const restoring=selected==null&&root.state?.page==='title'&&restoreMeeting(root.state.career);
    if(!options.preserveSession&&!restoring)finish(selected);selected=null;key='';paint();root.refreshOfficeClock?.();locator?.focus({preventScroll:true});
  }
  function mount(c,shell,options={}){
    view=options;
    if(owner!==c){owner=c;selected=preview=null;until=0;}host=shell.querySelector('.office-map-panel');key='';
    const session=c.office?.messageSession,m=messages(c).find(m=>m.id===session?.id);
    if(m&&!root.MeetingUI?.supports(m)&&session.day===c.day)selected=m.id;
    else if(m&&root.MeetingUI?.supports(m))restoreMeeting(c);
    else if(session&&!m)delete c.office.messageSession;
    if(!root.Spine||!c.spine)return;
    card=document.createElement('aside');card.className='desk-message';card.hidden=true;host.append(card);
    locator=document.createElement('button');locator.type='button';locator.className='desk-message-locator';locator.hidden=true;shell.querySelector('.office-toolbar').append(locator);
    locator.addEventListener('click',()=>{
      const loc=root.Office.locate(c,'player');
      if(loc){if(view.locate)view.locate();else root.OfficeUI.action('message-desk');const m=available(c)[0];if(m){preview=m.id;until=performance.now()+8000;key='';paint();}}
      else {const m=available(c)[0];if(m)open(m.id);}
    });
    card.addEventListener('click',e=>{
      const b=e.target.closest('[data-notice]');if(!b)return;e.stopPropagation();
      if(b.dataset.notice==='close')close();
      if(b.dataset.notice==='open')open(b.dataset.id);
      if(b.dataset.notice==='hide'){preview=null;until=0;key='';paint();}
      if(b.dataset.notice==='next'){const m=available(c).find(x=>x.id!==selected);if(m)open(m.id);}
      if(b.dataset.notice==='inbox'){close();root.state.page='messages';root.state.lastGamePage='messages';root.render();}
    });
    shell.addEventListener('keydown',e=>{if(e.key==='Escape'&&isOpen()){e.preventDefault();close();}});
    if(schedule(c))save();paint();
  }
  function tick(now,running){
    if(!host?.isConnected||root.state?.page!=='office')return;
    if(schedule(owner))save();
    const blocked=root.OnboardingMeeting?.active()||root.state.dayAdvance||root.state.recruitReveal||root.OfficeSocial?.isOpen?.()||root.OfficeDecor?.isOpen?.()||view.blocked?.()||document.querySelector('.office-people-panel')||document.querySelector('#modal[open],.message-window[open]');
    if(preview&&now>=until){preview=null;key='';}
    if(running&&!blocked&&!isOpen()&&!preview){
      const m=nextDue(owner);
      if(m){
        // Returning to the office must not drain an overdue queue in a popup burst.
        owner.office??={};
        owner.office.messageDelivery={day:owner.day,nextMinute:root.Career.clock(owner).minute+30};save();
        open(m.id,{automatic:true});return;
      }
    }
    paint(blocked);
  }
  function paint(blocked=false){
    if(!card?.isConnected)return;
    const pending=available(owner),m=messages(owner).find(x=>x.id===(selected||preview))||pending[0];
    const reading=isOpen();
    card.hidden=!m||(!reading&&blocked);locator.hidden=!pending.length||reading;
    locator.textContent=`✉ 工位消息 ${pending.length}`;locator.setAttribute('aria-label',`我的工位有 ${pending.length} 条消息，点击定位`);
    if(!m)return;
    const nextKey=[m.id,reading,!!preview,m.resolved,pending.length].join(':');
    if(key!==nextKey){
      key=nextKey;card.classList.toggle('expanded',reading);card.classList.toggle('compact',!reading&&!preview);
      const sender=m.callPerson?.name||root.Spine.SENDERS[m.from]?.name||'新消息';
      card.innerHTML=reading?`<header class="desk-message-head"><span>办公楼层 · 新消息</span><button type="button" data-notice="close" aria-label="关闭消息">×</button></header><div class="desk-message-reader">${root.messagesPage(m.id)}</div><footer><small>阅读期间暂停时间</small></footer>`:`<button class="desk-message-open" data-notice="open" data-id="${m.id}"><small>${urgent(m)?'待回复 · ':''}${escape(sender)} ${pending.length>1?`· ${pending.length} 条`:''}</small><strong>${escape(preview?m.subject:'查看已送达的待办')}</strong>${preview?`<span>${escape((m.text||'').slice(0,58))}</span>`:''}</button>${preview?'<button class="desk-message-hide" data-notice="hide" aria-label="收起提醒">−</button>':''}`;
      card.setAttribute('aria-label',reading?'工位消息阅读窗':'工位新消息');
      card.setAttribute('role',reading?'dialog':'status');
    }
    position(reading);
  }
  function position(reading){
    if(reading){
      const width=Math.min(560,(root.innerWidth/(root.GameDisplay?.scale||1))-32);
      card.style.position='fixed';card.style.width=width+'px';card.style.left=((root.innerWidth/(root.GameDisplay?.scale||1))-width)/2+'px';
      card.style.top=Math.max(12,((root.innerHeight/(root.GameDisplay?.scale||1))-card.offsetHeight)/2)+'px';card.classList.add('detached');return;
    }
    card.style.position='absolute';
    const seat=host.querySelector('[data-office="seat"][data-ref="player"]'),viewport=host.querySelector('.office-viewport');
    const p=displayRect(host),r=view.anchor?(root.GameDisplay?.rect(view.anchor())||view.anchor()):displayRect(seat),vr=displayRect(viewport);
    const visible=r&&r.left>=vr.left&&r.right<=vr.right&&r.top>=vr.top+70&&r.bottom<=vr.bottom-110;
    if(!visible&&!reading){card.hidden=true;return;}
    const width=Math.min(reading?460:280,p.width-24);card.style.width=width+'px';
    const x=visible?(r.left+r.right)/2-p.left:p.width/2,y=visible?r.top-p.top:p.height/2;
    const left=Math.max(12,Math.min(p.width-width-12,x-width/2));
    card.style.left=left+'px';card.style.top=Math.max(80,Math.min(p.height-card.offsetHeight-100,y-card.offsetHeight-20))+'px';
    card.style.setProperty('--desk-arrow',Math.max(18,Math.min(width-18,x-left))+'px');
    card.classList.toggle('detached',!visible||reading);
    if(visible&&!reading)locator.hidden=true;
  }
  root.OfficeMessages={mount,tick,open,close,finish,isOpen,schedule,history,available,nextDue};
})(window);
