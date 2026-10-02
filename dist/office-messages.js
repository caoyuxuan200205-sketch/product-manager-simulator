(function(root){
  'use strict';
  const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let owner,host,card,locator,selected=null,preview=null,until=0,key='';
  const urgent=m=>m.kind==='decision'&&m.resolved===null;
  const messages=c=>c?.spine?.messages||[];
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
  function available(c){return messages(c).filter(m=>!m.read&&(m.officeNotice?.shown||urgent(m)));}
  function save(){if(!root.officePreview)root.persistCareer?.();}
  function isOpen(){return !!selected&&root.state?.page==='office'&&owner===root.state?.career;}
  function open(id){
    const m=messages(owner).find(x=>x.id===+id);if(!m)return;
    root.OfficeSocial?.close(false);root.OfficeDecor?.close();
    selected=m.id;preview=null;root.Spine.markRead(owner,m.id);
    if(m.officeNotice)m.officeNotice.shown=true;
    save();root.render();root.refreshOfficeClock?.();
    card?.querySelector('[data-notice="close"]')?.focus({preventScroll:true});
  }
  function close(){selected=null;key='';paint();root.refreshOfficeClock?.();locator?.focus({preventScroll:true});}
  function mount(c,shell){
    if(owner!==c){owner=c;selected=preview=null;until=0;}host=shell.querySelector('.office-map-panel');key='';
    if(!root.Spine||!c.spine)return;
    card=document.createElement('aside');card.className='desk-message';card.hidden=true;host.append(card);
    locator=document.createElement('button');locator.type='button';locator.className='desk-message-locator';locator.hidden=true;shell.querySelector('.office-toolbar').append(locator);
    locator.addEventListener('click',()=>{
      const loc=root.Office.locate(c,'player');
      if(loc){root.OfficeUI.action('message-desk');const m=available(c)[0];if(m){preview=m.id;until=performance.now()+8000;key='';paint();}}
      else {const m=available(c)[0];if(m)open(m.id);}
    });
    card.addEventListener('click',e=>{
      const b=e.target.closest('[data-notice]');if(!b)return;e.stopPropagation();
      if(b.dataset.notice==='close')close();
      if(b.dataset.notice==='open')open(b.dataset.id);
      if(b.dataset.notice==='hide'){preview=null;until=0;key='';paint();}
      if(b.dataset.notice==='next'){const m=available(c).find(x=>x.id!==selected);if(m)open(m.id);}
      if(b.dataset.notice==='inbox'){selected=null;root.state.page='messages';root.state.lastGamePage='messages';root.render();}
    });
    shell.addEventListener('keydown',e=>{if(e.key==='Escape'&&isOpen()){e.preventDefault();close();}});
    if(schedule(c))save();paint();
  }
  function tick(now,running){
    if(!host?.isConnected||root.state?.page!=='office')return;
    if(schedule(owner))save();
    const blocked=root.OfficeSocial?.isOpen?.()||root.OfficeDecor?.isOpen?.()||document.querySelector('.office-people-panel')||document.querySelector('#modal')?.open;
    if(preview&&now>=until){preview=null;key='';}
    if(running&&!blocked&&!isOpen()&&!preview){
      const due=messages(owner).filter(m=>!m.read&&!m.officeNotice?.shown&&m.officeNotice&&(m.officeNotice.day<owner.day||m.officeNotice.minute<=root.Career.clock(owner).minute));
      due.sort((a,b)=>Number(urgent(b))-Number(urgent(a))||a.id-b.id);
      const cooldown=owner.office.messageDelivery;
      const m=due.find(m=>urgent(m)||m.kind==='alert'||/^回复[：:]/.test(m.subject||'')||!cooldown||cooldown.day!==owner.day||root.Career.clock(owner).minute>=cooldown.nextMinute);
      if(m){
        m.officeNotice.shown=true;preview=m.id;until=now+8000;
        // Returning to the office must not drain an overdue queue in a popup burst.
        owner.office.messageDelivery={day:owner.day,nextMinute:root.Career.clock(owner).minute+30};save();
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
      const sender=root.Spine.SENDERS[m.from]?.name||'新消息';
      card.innerHTML=reading?`<header class="desk-message-head"><span>我的工位 · 消息</span><button type="button" data-notice="close" aria-label="关闭消息">×</button></header><div class="desk-message-reader">${root.messagesPage(m.id)}</div><footer><small>阅读中 · 游戏时间暂缓</small><button data-notice="next" ${pending.some(x=>x.id!==m.id)?'':'disabled'}>下一条</button><button data-notice="inbox">全部消息</button></footer>`:`<button class="desk-message-open" data-notice="open" data-id="${m.id}"><small>${urgent(m)?'待回复 · ':''}${escape(sender)} ${pending.length>1?`· ${pending.length} 条`:''}</small><strong>${escape(preview?m.subject:'你有新的工位消息')}</strong>${preview?`<span>${escape((m.text||'').slice(0,58))}</span>`:''}</button>${preview?'<button class="desk-message-hide" data-notice="hide" aria-label="收起提醒">−</button>':''}`;
      card.setAttribute('aria-label',reading?'工位消息阅读窗':'工位新消息');
    }
    position(reading);
  }
  function position(reading){
    const seat=host.querySelector('[data-office="seat"][data-ref="player"]'),viewport=host.querySelector('.office-viewport');
    const p=host.getBoundingClientRect(),r=seat?.getBoundingClientRect(),vr=viewport.getBoundingClientRect();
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
  root.OfficeMessages={mount,tick,open,close,isOpen,schedule};
})(window);
