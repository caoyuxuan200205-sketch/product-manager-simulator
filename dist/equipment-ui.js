/* Equipment, item and weekly shop presentation for the formal 2.5D office. */
(function(root){
  'use strict';
  const E=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const icons={
    tool:'<path d="M5 20h14M8 20V7a4 4 0 0 1 8 0v13M8 10h8M10 4h4"/>',
    accessory:'<path d="M5 4h14v12H9l-4 4V4ZM8 8h8M8 12h5"/>',
    bag:'<path d="M4 8h16v12H4zM8 8V6a4 4 0 0 1 8 0v2M4 13h16"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'};
  const icon=key=>`<svg viewBox="0 0 24 24" aria-hidden="true">${icons[key]}</svg>`;
  let host,owner,active=null,layer=null,lastShopKey='',lastCheckAt=0;
  const shopGuide=[
    {label:'01 / 03 · 开放时间',title:'欢迎来到本周补给',body:'每周三 12:00，限时商城会自动送来一组随机货品；18:00 下架。每周的商品、价格和库存会写入存档，刷新也不会重抽。',note:'关闭商城后，本周就不能再进来。下周会有新货架。'},
    {label:'02 / 03 · 浏览货架',title:'先看类型，再看价格与库存',body:'装备能给实习生带来持续加成；道具在使用时发挥作用；强化道具能升级已有装备。每件商品还标出了段位、效果、价格和本周剩余数量。',note:'随着产品和团队的发展，后续货架会出现更高段位的商品。'},
    {label:'03 / 03 · 购买之后',title:'按自己的需要决定要不要买',body:'买下的装备与道具会进入公司库存。之后点击实习生，在「装备与道具」里为他装备或使用；强化装备还需支付对应服务费。',note:'现在可以只看看，不买也能继续游戏。'}
  ];
  const person=ref=>root.Office?.roster(owner,root.people||[]).find(m=>m.ref===ref&&(m.kind==='intern'||m.ref==='player'));
  const iconArt=definition=>`<img class="equipment-item-art" src="${E(definition.icon)}" alt="">`;
  const S=()=>root.EquipmentSystem;
  const stat=(label,value,extra=0)=>{
    const n=Number(value),shown=Number.isFinite(n)?Math.max(0,Math.min(100,Math.round(n))):null;
    return `<div class="equipment-stat"><span>${label}</span><b>${shown??'—'}${extra?` <small>+${extra}</small>`:''}</b><i><em style="width:${Math.min(100,(shown??0)+extra)}%"></em></i></div>`;
  };
  function profile(member){
    const abilities=member.person?.archetype?.realAbilities||{},extra=S()?.stats(owner,member.person)||{};
    const portrait=root.avatar?root.avatar({...member.person,isPlayer:member.ref==='player'},'equipment-avatar'):`<span class="equipment-avatar-fallback">${E(member.name.slice(-2))}</span>`;
    const seat=root.Office.locate(owner,member.ref);
    return `<aside class="equipment-profile" data-benefit-ref="${E(member.ref)}"><div class="equipment-person">${portrait}<div><h2>${E(member.name)}</h2><p>${E(member.role)}${seat?' · '+E(seat.replace(':','F / ')):''}</p><span>${member.ref==='player'?'产品负责人':'实习生'}</span></div></div><div class="equipment-divider"></div><h3>基础能力 <small>青色为装备加成</small></h3>${stat('产品',abilities.product,extra.product)}${stat('AI',abilities.ai,extra.ai)}${stat('数据',abilities.data,extra.data)}${stat('执行',abilities.execution,extra.execution)}<div class="equipment-divider"></div><p class="equipment-profile-note">装备提高工作与赛事中的有效能力；基础能力通过实践与指导永久成长。</p></aside>`;
  }
  const gearName=entry=>root.EquipmentCatalog.get(entry.definitionId);
  function slot(label,key,entry){const def=entry&&gearName(entry);return `<div class="equipment-slot">${def?`<div class="equipment-slot-icon">${iconArt(def)}</div><div class="equipment-slot-copy"><small>${label} · ${['','入门','成长','专业','旗舰'][def.tier]} · +${entry.level}</small><strong>${E(def.name)}</strong><p>${E(def.description)}</p><button type="button" data-equipment="unequip" data-equipment-slot="${key}">卸下</button></div>`:`<div class="equipment-slot-icon">${icon(key)}</div><div><small>${label}</small><strong>空置栏位</strong><p>从下方库存选择装备</p></div>`}</div>`;}
  function gearInventory(member){const state=S().ensure(owner),entries=state.equipmentInstances;
    if(!entries.length)return `<div class="equipment-empty equipment-empty-small">${icon('bag')}<strong>还没有装备</strong><p>每周三的限时商城会带来新的工作工具和随身配件。</p></div>`;
    return `<div class="equipment-inventory-list">${entries.map(entry=>{const def=gearName(entry),mine=entry.ownerRef===member.ref;return `<article class="equipment-owned-card" data-equipment-card>${iconArt(def)}<div><strong>${E(def.name)} <small>+${entry.level}</small></strong><p>${E(def.description)}</p><small>${entry.ownerRef?mine?'当前已装备':`由 ${E(person(entry.ownerRef)?.name||'其他成员')} 使用`:'公司库存'}</small><div class="equipment-card-actions">${mine?'':`<button type="button" data-equipment="equip" data-equipment-uid="${entry.uid}" ${entry.ownerRef?'disabled':''}>装备</button>`}${root.EquipmentCatalog.items.filter(item=>item.mode==='upgrade'&&S().available(owner,item.id)>0).map(item=>`<button type="button" data-equipment="upgrade" data-equipment-uid="${entry.uid}" data-equipment-id="${item.id}" title="${E(item.description)}">${E(item.name)}</button>`).join('')}</div>${S().available(owner,'M401')>0?`<label class="equipment-focus-label">刻印方向 <select data-equipment-focus><option value="product">产品</option><option value="ai">AI</option><option value="data">数据</option><option value="execution">执行</option></select></label>`:''}</div></article>`;}).join('')}</div>`;
  }
  function overview(member){const equipped=S().equipped(owner,member.ref),tool=equipped.find(x=>gearName(x)?.slot==='tool'),accessory=equipped.find(x=>gearName(x)?.slot==='accessory'),state=S().ensure(owner);
    return `<div class="equipment-overview">${profile(member)}<section class="equipment-section"><div class="equipment-section-title"><h3>装备栏</h3><small>${equipped.length} / 2 个栏位</small></div>${slot('工作工具','tool',tool)}${slot('随身配件','accessory',accessory)}<p class="equipment-hint">换装后仅影响之后的工作；18:00 加班决定不会重抽。</p></section><section class="equipment-section equipment-bag-preview"><div class="equipment-section-title"><h3>公司装备库存</h3><small>${state.equipmentInstances.length} 件</small></div>${gearInventory(member)}</section></div>`;}
  function targetOptions(def,member){const projects=(owner.projects||[]).filter(pr=>!pr.settled),tasks=projects.flatMap(pr=>(pr.tasks||[]).filter(t=>t.status==='进行中').map(t=>({pr,t})));
    return `${def.focus?`<label>培养方向 <select data-equipment-focus>${[['product','产品'],['ai','AI'],['data','数据'],['execution','执行']].map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select></label>`:''}${def.taskTarget?`<label>目标任务 <select data-equipment-task>${tasks.map(({pr,t})=>`<option value="${E(pr.id)}|${E(t.id)}">${E(pr.name)} · ${E(t.name)}</option>`).join('')}</select></label>`:''}${def.projectTarget?`<label>目标项目 <select data-equipment-project>${projects.map(pr=>`<option value="${E(pr.id)}">${E(pr.name)}</option>`).join('')}</select></label>`:''}${def.teamTargets?`<label>参与成员 <select data-equipment-target multiple size="3">${root.Office.roster(owner,root.people).filter(p=>p.kind==='intern').map(p=>`<option value="${E(p.ref)}" ${p.ref===member.ref?'selected':''}>${E(p.name)}</option>`).join('')}</select></label>`:''}`;
  }
  function bag(member){const state=S().ensure(owner),owned=root.EquipmentCatalog.items.filter(item=>(state.itemStacks[item.id]||0)>0),count=owned.reduce((n,item)=>n+(state.itemStacks[item.id]||0),0);
    return `<div class="equipment-bag-view">${profile(member)}<section class="equipment-section equipment-bag-full"><div class="equipment-section-title"><h3>道具背包</h3><small>${count} 件物品</small></div>${owned.length?`<div class="equipment-item-list">${owned.map(def=>`<article class="equipment-owned-card" data-equipment-card>${iconArt(def)}<div><strong>${E(def.name)} <small>×${state.itemStacks[def.id]}</small></strong><p>${E(def.description)}</p><small>可用 ${S().available(owner,def.id)} 件 · ${['','入门','成长','专业','旗舰'][def.tier]}段位</small>${def.mode==='upgrade'?`<p>在「装备栏」选择要强化的装备。</p>`:`<div class="equipment-item-controls">${targetOptions(def,member)}<button type="button" data-equipment="use" data-equipment-id="${def.id}" ${S().available(owner,def.id)<1?'disabled':''}>${def.mode==='pending'?'为此人准备':'给此人使用'}</button></div>`}</div></article>`).join('')}</div>`:`<div class="equipment-empty">${icon('bag')}<strong>还没有道具</strong><p>每周三 12:00–18:00，限时商城会带来当周商品。</p></div>`}<div class="equipment-hint">预备道具在首次有效触发时才消耗；未触发且过期会返还背包。</div></section></div>`;}
  function shopWindow(c){
    const date=root.Calendar?.dateForDay?.(c,c.day),minute=root.Career?.clock?.(c).minute||0;
    const current=date?.getDay()===3&&minute>=720&&minute<1080;
    const label=current?'本周三 12:00 · 营业至 18:00':'每周三 12:00–18:00 开放';
    const offers=current?S().weeklyOffers(c):[],reserve=S().reserve(c,root.people||[]);
    const cards=offers.map(offer=>{
      const def=root.EquipmentCatalog.get(offer.id),blocked=offer.stock<1||c.cash-offer.price<reserve;
      const type=def.kind==='equipment'?'装备':def.mode==='upgrade'?'强化道具':'道具';
      return `<article class="equipment-shop-card">
        <div class="equipment-shop-art">${iconArt(def)}</div>
        <div class="equipment-shop-copy"><h3>${E(def.name)}</h3><span class="equipment-rank">${['','入门','成长','专业','旗舰'][def.tier]} · ${type}</span><p>${E(def.description)}</p></div>
        <small class="equipment-shop-stock">本周剩余 ${offer.stock} 件</small>
        <strong class="equipment-shop-price">¥${offer.price.toLocaleString('zh-CN')}</strong>
        <button type="button" data-equipment="buy" data-equipment-id="${def.id}" ${blocked?'disabled':''}>${offer.stock<1?'已售罄':blocked?'余额不足':'购买'}</button>
      </article>`;
    }).join('');
    return `<header class="equipment-head"><div><span class="equipment-eyebrow">WEEKLY POP-UP / 本周补给</span><h1 id="equipment-title">限时商城</h1><p>随机货架每周更新；本周商品在 18:00 下架。</p></div><button type="button" data-equipment="close" class="equipment-close" aria-label="关闭限时商城">×</button></header>
      <div class="equipment-tabs"><span class="equipment-tab is-active">本周货架</span><small>${label}</small></div>
      <main class="equipment-content equipment-shop-body"><div class="equipment-shop-notice">${icon('clock')}<div><strong>${current?'本周精选已送达':'商城尚未营业'}</strong><p>商品、价格和库存已写入存档；刷新不会重抽。</p></div></div>${offers.length?`<div class="equipment-shop-grid">${cards}</div>`:`<div class="equipment-empty">${icon('bag')}<strong>商品筹备中</strong><p>当周暂无可购买的商品。</p></div>`}</main>
      <footer class="equipment-footer"><button type="button" data-equipment="close" class="equipment-primary">返回办公楼层</button></footer>`;
  }
  function tutorial(){
    if(active?.kind!=='shop'||active.tutorialStep==null)return '';
    const step=shopGuide[active.tutorialStep],speaker={name:'林悦',title:'HRBP · 本周补给说明',portraitId:110};
    return `<div class="equipment-shop-guide"><section class="om-card equipment-shop-guide-card" role="dialog" aria-modal="true" aria-labelledby="equipment-guide-title" aria-describedby="equipment-guide-copy" tabindex="-1"><div class="om-frame" aria-hidden="true">${root.CareerSetup?.panelFrame('shop-guide-frame',440)||''}</div><header><span><i></i> 本周补给说明中</span><button type="button" data-equipment="tutorial-skip" aria-label="跳过商城说明">跳过引导 ×</button></header><div class="om-speaker">${root.avatar(speaker,'om-avatar')}<div><b>${speaker.name}</b><small>${speaker.title}</small></div><span>${active.tutorialStep+1} / ${shopGuide.length}</span></div><div class="om-step-label">${E(step.label)}</div><div class="om-star" aria-hidden="true">${root.CareerSetup?.compass('shop-guide-star')||''}</div><h2 id="equipment-guide-title">${E(step.title)}</h2><div id="equipment-guide-copy" class="om-copy"><p>${E(step.body)}</p><div class="om-hint">${E(step.note)}</div></div><footer><div class="om-progress" aria-label="第 ${active.tutorialStep+1} 步，共 ${shopGuide.length} 步">${shopGuide.map((_,i)=>`<i class="${i===active.tutorialStep?'current':i<active.tutorialStep?'done':''}"></i>`).join('')}</div><div>${active.tutorialStep?'<button type="button" data-equipment="tutorial-prev" class="om-prev">上一步</button>':''}<button type="button" data-equipment="tutorial-next" class="om-next">${root.CareerSetup?.primaryFrame()||''}${active.tutorialStep===shopGuide.length-1?'开始浏览':'下一步'} <span>→</span></button></div></footer></section></div>`;
  }
  function confirmation(){if(!active?.confirm)return '';const choice=active.confirm;
    if(choice.kind==='leave-shop')return `<div class="equipment-confirm-backdrop"><section class="equipment-confirm" role="alertdialog" aria-modal="true" aria-label="确认结束本周商城"><span class="equipment-eyebrow">本周补给</span><h2>确定结束本周商城？</h2><p>关闭后本周无法再次进入，未购买的商品将无法再购买。</p><small>已购买的装备和道具仍保留在公司库存与背包中。</small><div><button type="button" data-equipment="cancel-confirm">继续逛逛</button><button type="button" data-equipment="confirm-leave-shop" class="equipment-primary">结束本周商城</button></div></section></div>`;
    const def=root.EquipmentCatalog.get(choice.itemId);
    const gear=choice.kind==='upgrade'?S().instance(owner,choice.uid):null,gearDef=gear&&root.EquipmentCatalog.get(gear.definitionId);
    const title=choice.kind==='upgrade'?`强化 ${gearDef?.name||'装备'}`:`给 ${person(active.ref)?.name||'实习生'}使用 ${def?.name||'道具'}`;
    const detail=choice.kind==='upgrade'?`${gearDef?.name||''} 当前 +${gear?.level||0}${def?.level?` → +${def.level}`:' · 更换刻印'}；消耗 ${def?.name||''} ×1，另付服务费 ¥${def?.fee||0}。`:def?.description||'';
    return `<div class="equipment-confirm-backdrop"><section class="equipment-confirm" role="alertdialog" aria-label="确认操作"><span class="equipment-eyebrow">确认操作</span><h2>${E(title)}</h2><p>${E(detail)}</p><small>${choice.kind==='upgrade'?'强化必定成功，原刻印被覆盖后不返还。':'预备道具在条件满足时消耗；未触发且过期会返还。'}</small><div><button type="button" data-equipment="cancel-confirm">再想想</button><button type="button" data-equipment="confirm-${choice.kind}" class="equipment-primary">确认${choice.kind==='upgrade'?'强化':'使用'}</button></div></section></div>`;
  }
  function render(){
    if(!active||!host?.isConnected)return;
    const member=active.kind==='intern'?person(active.ref):null;
    if(active.kind==='intern'&&!member){close(false);return;}
    if(!layer?.isConnected){layer=root.document.createElement('div');layer.className='equipment-overlay';host.append(layer);layer.addEventListener('click',event=>{
      if(event.target===layer){requestClose();return;}
      const button=event.target.closest('[data-equipment]');if(!button)return;
      const command=button.dataset.equipment;
      if(active?.tutorialStep!=null){
        if(command==='tutorial-next'){if(active.tutorialStep<shopGuide.length-1){active.tutorialStep++;render();}else dismissTutorial();}
        else if(command==='tutorial-prev'){active.tutorialStep=Math.max(0,active.tutorialStep-1);render();}
        else if(command==='tutorial-skip')dismissTutorial();
        return;
      }
      if(command==='close'){requestClose();return;}
      if(command==='cancel-confirm'){active.confirm=null;render();return;}
      if(command==='confirm-leave-shop'){close();return;}
      if(command==='tab'){active.tab=button.dataset.equipmentTab;render();return;}
      try{
        if(command==='buy'){
          const result=S().buy(owner,root.people,button.dataset.equipmentId);
          root.toast?.(`已购买 ${result.definition.name}，花费 ¥${result.price}。`);
        }else if(command==='equip'){S().equip(owner,root.people,active.ref,button.dataset.equipmentUid);root.toast?.('装备已更换。');}
        else if(command==='unequip'){S().unequip(owner,active.ref,button.dataset.equipmentSlot);root.toast?.('装备已卸下。');}
        else if(command==='upgrade'){
          const focus=button.closest('[data-equipment-card]')?.querySelector('[data-equipment-focus]')?.value;
          active.confirm={kind:'upgrade',uid:button.dataset.equipmentUid,itemId:button.dataset.equipmentId,focus};render();return;
        }else if(command==='confirm-upgrade'){
          const choice=active.confirm,entry=S().upgrade(owner,root.people,choice.uid,choice.itemId,choice.focus,active.ref);active.confirm=null;
          root.toast?.(`${root.EquipmentCatalog.get(entry.definitionId)?.name} 强化完成。`);
        }else if(command==='use'){
          const card=button.closest('[data-equipment-card]'),taskValue=card.querySelector('[data-equipment-task]')?.value||'',parts=taskValue.split('|');
          const options={focus:card.querySelector('[data-equipment-focus]')?.value,projectId:card.querySelector('[data-equipment-project]')?.value||parts[0],taskId:parts[1],targets:[...(card.querySelector('[data-equipment-target]')?.selectedOptions||[])].map(x=>x.value)};
          active.confirm={kind:'use',itemId:button.dataset.equipmentId,options};render();return;
        }else if(command==='confirm-use'){
          const choice=active.confirm,result=S().use(owner,root.people,choice.itemId,active.ref,choice.options);active.confirm=null;
          root.toast?.(result.armed?`${result.definition.name} 已为 ${result.person.name} 准备好。`:`${result.definition.name} 已用于 ${result.person.name}。`);
        }else return;
        render();
      }catch(error){root.toast?.(error.message);}
    });}
    const inv=S().ensure(owner),bagCount=Object.values(inv.itemStacks).reduce((n,x)=>n+x,0);
    layer.classList.toggle('is-shop',active.kind==='shop');
    layer.innerHTML=`<section class="equipment-window" role="dialog" aria-modal="true" aria-labelledby="equipment-title">${active.kind==='shop'?shopWindow(owner):`<header class="equipment-head"><div><span class="equipment-eyebrow">INTERN / LOADOUT</span><h1 id="equipment-title">${E(member.name)}的装备与道具</h1><p>装备、强化与使用道具</p></div><button type="button" data-equipment="close" class="equipment-close" aria-label="关闭装备与道具">×</button></header><nav class="equipment-tabs" aria-label="装备与道具分类"><button type="button" data-equipment="tab" data-equipment-tab="equipment" class="equipment-tab ${active.tab==='equipment'?'is-active':''}" aria-current="${active.tab==='equipment'?'page':'false'}">装备栏</button><button type="button" data-equipment="tab" data-equipment-tab="items" class="equipment-tab ${active.tab==='items'?'is-active':''}" aria-current="${active.tab==='items'?'page':'false'}">道具背包</button><small>当前对象：${E(member.name)}</small></nav><main class="equipment-content">${active.tab==='items'?bag(member):overview(member)}</main><footer class="equipment-footer"><div><strong>${active.tab==='items'?`背包物品：${bagCount} 件`:`公司装备：${inv.equipmentInstances.length} 件`}</strong><small>${active.tab==='items'?'预备道具在条件满足时消耗。':'装备和强化信息会随存档保存。'}</small></div><button type="button" data-equipment="tab" data-equipment-tab="${active.tab==='items'?'equipment':'items'}" class="equipment-primary">${active.tab==='items'?'返回装备栏':'查看道具背包'}　→</button></footer>`}${confirmation()}</section>${tutorial()}`;
    if(active.tutorialStep!=null){const window=layer.querySelector('.equipment-window');window.inert=true;window.setAttribute('aria-hidden','true');}
    layer.querySelector(active.tutorialStep!=null?'.equipment-shop-guide [data-equipment="tutorial-next"]':active.confirm?'.equipment-confirm .equipment-primary':'.equipment-close')?.focus({preventScroll:true});
  }
  function dismissTutorial(){
    if(active?.tutorialStep==null)return;
    active.tutorialStep=null;
    owner.equipmentShopUi={...owner.equipmentShopUi,tutorialSeen:true};
    root.persistCareer?.();render();
  }
  function requestClose(){if(!active)return;if(active.tutorialStep!=null){dismissTutorial();return;}if(active.kind==='shop'){active.confirm={kind:'leave-shop'};render();}else close();}
  function close(restoreFocus=true){
    const ref=active?.ref;
    if(active?.kind==='shop'){
      owner.equipmentShopUi={...owner.equipmentShopUi,lastClosed:S().shopKey(owner)};
      root.persistCareer?.();
      if(active.resumeClock){root.Career.clock(owner).paused=false;root.refreshOfficeClock?.();}
    }
    active=null;layer?.remove();layer=null;
    if(restoreFocus&&ref){const hit=[...(host?.querySelectorAll('[data-office="actor-select"]')||[])].find(el=>el.dataset.ref===ref);hit?.focus({preventScroll:true});}
  }
  function open(ref){if(!host?.isConnected||!person(ref))return false;root.OfficeSocial?.close(false);active={kind:'intern',ref,tab:'equipment'};render();return true;}
  function openShop(){if(!host?.isConnected||owner.equipmentShopUi?.lastClosed===S().shopKey(owner))return false;root.OfficeSocial?.close(false);const clock=root.Career.clock(owner),resumeClock=!clock.paused;clock.paused=true;root.refreshOfficeClock?.();active={kind:'shop',resumeClock,tutorialStep:S().shopOpen(owner)&&!owner.equipmentShopUi?.tutorialSeen?0:null};render();return true;}
  function mount(c,shell){if(owner!==c){lastShopKey='';active=null;}owner=c;host=shell;layer=null;lastCheckAt=0;if(active)render();}
  function frame(now){
    if(!host?.isConnected||!owner)return;
    if(now-lastCheckAt<1000)return;lastCheckAt=now;
    const date=root.Calendar?.dateForDay?.(owner,owner.day),minute=root.Career?.clock?.(owner).minute;
    const inWindow=date?.getDay()===3&&minute>=720&&minute<1080;
    if(!inWindow||active||root.document.getElementById('modal')?.open||root.OfficeMessages?.isOpen?.())return;
    const key=[date.getFullYear(),date.getMonth()+1,date.getDate()].join('-');
    if(lastShopKey===key||owner.equipmentShopUi?.lastOpened===key||owner.equipmentShopUi?.lastClosed===key)return;
    if(!root.EquipmentCatalog?.weeklyOffers?.(owner)?.length)return;
    lastShopKey=key;owner.equipmentShopUi={...owner.equipmentShopUi,lastOpened:key};root.persistCareer?.();openShop();
  }
  root.document?.addEventListener?.('keydown',event=>{
    if(!active)return;
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();if(active.tutorialStep!=null)dismissTutorial();else if(active.confirm){active.confirm=null;render();}else requestClose();}
    if(event.key==='Tab'&&layer){
      const scope=active.tutorialStep!=null?layer.querySelector('.equipment-shop-guide-card'):active.confirm?layer.querySelector('.equipment-confirm'):layer;
      const nodes=[...scope.querySelectorAll('button:not(:disabled)')],first=nodes[0],last=nodes.at(-1);
      if(event.shiftKey&&root.document.activeElement===first){event.preventDefault();last?.focus();}
      else if(!event.shiftKey&&root.document.activeElement===last){event.preventDefault();first?.focus();}
    }
  },true);
  root.EquipmentUI={mount,open,openShop,close,frame,isOpen:()=>!!active};
})(typeof window!=='undefined'?window:globalThis);
