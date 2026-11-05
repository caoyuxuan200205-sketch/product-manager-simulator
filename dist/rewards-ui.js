(function(root){
  'use strict';
  const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const money=v=>`¥${Number(v).toLocaleString()}`;
  const reduced=()=>root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current=null;

  const ICONS={
    pin:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z"/><circle cx="12" cy="11" r="2.4"/></svg>`,
    doc:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7.5h2v2H9zM13 8.5h2M9 12.5h6M9 16h4.5"/></svg>`,
    bulb:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 17h6m-5 3h4M12 2.5v1.5m6.7 1.3-1.1 1.1M21.5 11h-1.5M4 11H2.5M5.4 4.9l1.1 1.1"/><path d="M9.2 14.6A5 5 0 1 1 14.8 14.6c-.5.4-.8 1-.8 1.7v.7H10v-.7c0-.7-.3-1.3-.8-1.7Z"/></svg>`,
    team:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="2.5"/><path d="M7.5 18.5c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5"/><circle cx="5.5" cy="10" r="1.8"/><path d="M2.5 18.5c0-1.8 1.5-3.3 3.5-3.3"/><circle cx="18.5" cy="10" r="1.8"/><path d="M21.5 18.5c0-1.8-1.5-3.3-3.5-3.3"/></svg>`,
    trophy:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2m12 6h2a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2"/><path d="M6 3h12v7a6 6 0 0 1-12 0V3Zm3 14v3m6-3v3M7 20h10"/></svg>`,
    rocket:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 16.5c-1.5 1.5-1.5 3.5-1.5 3.5s2 0 3.5-1.5l2-2-4-4-2 2M15 5s2-2 4.5-2c.5 2.5-1.5 4.5-1.5 4.5l-6 6-4-4 7-7Z"/><circle cx="14.5" cy="9.5" r="1"/></svg>`,
    trend:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 17 6-6 4 4 8-8m-5 0h5v5"/></svg>`
  };

  function getIcon(item){
    const text=(item.title||'')+' '+(item.label||'')+' '+(item.id||'');
    if(/位置|工位|M01\b/.test(text))return ICONS.pin;
    if(/名单|候选|简历|验收|做完|M02\b|M03\b|reviews/.test(text))return ICONS.doc;
    if(/问题|想法|明确|方向|重点|方案|策略|M06\b|M17\b|M28\b|M30\b/.test(text))return ICONS.bulb;
    if(/专业力量|借到|团队|队友|合适的人|帮助|合作|协作|结对|导师|M04\b|M05\b|M07\b|M08\b|M13\b|M21\b|M22\b|guidance|companionship/.test(text))return ICONS.team;
    if(/邀请赛|比赛|赛场|创新|M15\b|M24\b|matches/.test(text))return ICONS.trophy;
    if(/上线|第一版|MVP|用户|产品|M14\b|M16\b|M18\b|M19\b|users/.test(text))return ICONS.rocket;
    if(/支线|累计|日子|连续|增长|days|hires|projects/.test(text))return ICONS.trend;
    return item.side?ICONS.trend:ICONS.doc;
  }

  function frameSvg(){
    return `<svg class="reward-frame" viewBox="0 0 820 1024" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="rf-cyan" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#56c2ff"/>
          <stop offset="50%" stop-color="#2482ea"/>
          <stop offset="100%" stop-color="#3faaff"/>
        </linearGradient>
      </defs>
      <!-- Outer chamfered border -->
      <path d="M 38 2 H 782 L 818 38 V 986 L 782 1022 H 38 L 2 986 V 38 Z" fill="none" stroke="url(#rf-cyan)" stroke-width="2"/>
      <path d="M 40 6 H 780 L 814 40 V 984 L 780 1018 H 40 L 6 984 V 40 Z" fill="none" stroke="#7ad0ff" stroke-width="1" opacity="0.65"/>
      <!-- Inner corner brackets with chamfers -->
      <path d="M 10 74 V 42 L 42 10 H 74" fill="none" stroke="#c2ebff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 22 74 V 47 L 47 22 H 74" fill="none" stroke="#48b2ff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 74 6 H 140" fill="none" stroke="#48b2ff" stroke-width="2"/>
      <path d="M 6 74 V 140" fill="none" stroke="#48b2ff" stroke-width="2"/>

      <path d="M 746 10 H 778 L 810 42 V 74" fill="none" stroke="#c2ebff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 746 22 H 773 L 798 47 V 74" fill="none" stroke="#48b2ff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 680 6 H 746" fill="none" stroke="#48b2ff" stroke-width="2"/>
      <path d="M 814 74 V 140" fill="none" stroke="#48b2ff" stroke-width="2"/>

      <path d="M 10 950 V 982 L 42 1014 H 74" fill="none" stroke="#c2ebff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 22 950 V 977 L 47 1002 H 74" fill="none" stroke="#48b2ff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 6 884 V 950" fill="none" stroke="#48b2ff" stroke-width="2"/>
      <path d="M 74 1018 H 140" fill="none" stroke="#48b2ff" stroke-width="2"/>

      <path d="M 746 1014 H 778 L 810 982 V 950" fill="none" stroke="#c2ebff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 746 1002 H 773 L 798 977 V 950" fill="none" stroke="#48b2ff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 814 884 V 950" fill="none" stroke="#48b2ff" stroke-width="2"/>
      <path d="M 680 1018 H 746" fill="none" stroke="#48b2ff" stroke-width="2"/>

      <!-- Top and bottom notch accents -->
      <path d="M 190 6 L 205 14 H 615 L 630 6" fill="none" stroke="#3da0f5" stroke-width="1.5" opacity="0.6"/>
      <path d="M 190 1018 L 205 1010 H 615 L 630 1018" fill="none" stroke="#3da0f5" stroke-width="1.5" opacity="0.6"/>
      <line x1="380" y1="1022" x2="440" y2="1022" stroke="#f2d288" stroke-width="3" stroke-linecap="round"/>
    </svg>`;
  }

  // This presentation receives a saved receipt; it never changes rewards or cash.
  function show({amount,balance,items}){
    if(current)current.close();
    const materialOnly=amount===0&&items.some(item=>item.loot);
    const dialog=document.createElement('dialog');dialog.className=`reward-dialog${items.length===1?' reward-single':''}${materialOnly?' reward-material-only':''}`;
    dialog.setAttribute('aria-labelledby','reward-title');dialog.setAttribute('aria-describedby','reward-description');
    const particles=Array.from({length:18},(_,i)=>{const a=i*Math.PI*2/18,r=85+(i%4)*20;return `<i style="--dx:${Math.round(Math.cos(a)*r)}px;--dy:${Math.round(Math.sin(a)*r)}px;--delay:${(i%5)*.04}s;--turn:${i*29}deg"></i>`;}).join('');
    dialog.innerHTML=`<div class="reward-card">
      ${frameSvg()}
      <button type="button" class="reward-close" data-reward-close aria-label="关闭奖励展示"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
      <header class="reward-hero">
        <div class="reward-eyebrow">
          <div class="reward-eyebrow-main"><span>CAREER REWARDS</span><span class="reward-eyebrow-slashes" aria-hidden="true"><i></i><i></i><span class="reward-eyebrow-line"></span></span></div>
          <small>每一步，都有回响</small>
        </div>
        <div class="reward-art" aria-hidden="true">
          <div class="reward-rays"></div><div class="reward-orbit"></div><div class="reward-burst">${particles}</div>
          <div class="reward-coin coin-left"><span>¥</span></div><div class="reward-coin coin-right"><span>¥</span></div><div class="reward-coin coin-center"><span>¥</span></div>
          <span class="reward-spark spark-one">✦</span><span class="reward-spark spark-two">✧</span><span class="reward-spark spark-three">✦</span>
        </div>
        <h2 id="reward-title">奖励已领取</h2>
        <p id="reward-description">${items.length} 项成果，一份属于你的收获</p>
        <div class="reward-total">
          <small>${materialOnly?'历史物资补发':'资金奖励'}</small>
          <div class="reward-total-row">
            <span>${materialOnly?'✦':'¥'}</span><strong data-reward-amount aria-label="${materialOnly?`补发 ${items.filter(item=>item.loot).length} 件物资`:`奖励 ${money(amount)}`}">${materialOnly?`${items.filter(item=>item.loot).length} 件`:amount.toLocaleString()}</strong>
            ${materialOnly?'':`<svg class="reward-trend" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 17 6-6 4 4 8-8m-5 0h5v5"/></svg>`}
          </div>
        </div>
      </header>
      <section class="reward-receipt">
        <div class="reward-list-heading"><span>本次收获 <small>${items.length} 项任务</small></span><b>已入账 <span>✓</span></b></div>
        <div class="reward-list" tabindex="0" aria-label="已领取任务与奖励">
          ${items.map((item,i)=>`<article style="--row-delay:${.35+Math.min(i,6)*.05}s">
            <span class="reward-row-check" aria-hidden="true"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="m4 12 5 5L20 6"/></svg></span>
            <span class="reward-row-icon" aria-hidden="true">${getIcon(item)}</span>
            <div><strong>${esc(item.title)}</strong><small>${esc(item.label)}</small>${item.unlock?`<em>${esc(item.unlock)}</em>`:''}</div>
            ${item.loot?`<span class="reward-loot"><img src="${esc(item.loot.icon)}" alt=""><span><b>${esc(item.loot.name)} ×1</b><small>${item.loot.kind==='equipment'?'已入公司装备库存':'已入公司道具背包'}</small></span></span>`:''}
            ${item.amount?`<b class="reward-cash"><img src="assets/hud-gold-coin-v1.webp" alt="" aria-hidden="true">+${money(item.amount)}</b>`:''}
          </article>`).join('')}
        </div>
        <div class="reward-scroll-hint" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></div>
      </section>
      <footer class="reward-footer">
        <div class="reward-balance"><small>当前资金</small><b>${money(balance)} <i>›</i></b></div>
        <button type="button" class="reward-continue" data-reward-close autofocus><span>继续旅程</span><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-7-7 7 7-7 7"/></svg></button>
      </footer>
    </div>`;
    let frame=0,origin;const target=dialog.querySelector('[data-reward-amount]'),returnFocus=document.querySelector('.tasks-page .task-tabs .active');
    function close(){origin=target.getBoundingClientRect();dialog.close();}
    dialog.addEventListener('cancel',()=>{origin=target.getBoundingClientRect();});
    dialog.querySelectorAll('[data-reward-close]').forEach(b=>b.addEventListener('click',close));
    dialog.addEventListener('keydown',e=>{
      if(e.key!=='Tab')return;
      const stops=[...dialog.querySelectorAll('button:not([disabled]),[tabindex="0"]')],first=stops[0],last=stops.at(-1);
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    });
    dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const box=dialog.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)close();});
    dialog.addEventListener('close',()=>{
      cancelAnimationFrame(frame);const box=origin;dialog.remove();if(current===dialog)current=null;
      returnFocus?.focus({preventScroll:true});if(!materialOnly)flyToBalance(box);
    },{once:true});
    document.body.append(dialog);current=dialog;dialog.showModal();
    root.SFX?.play('success');
    if(!reduced()&&!materialOnly){
      const start=performance.now();target.textContent='0';
      const tick=now=>{const progress=Math.max(0,Math.min(1,(now-start-200)/850));target.textContent=Math.round(amount*(1-Math.pow(1-progress,3))).toLocaleString();if(progress<1&&dialog.open)frame=requestAnimationFrame(tick);};
      frame=requestAnimationFrame(tick);
    }
    return dialog;
  }
  function flyToBalance(origin){
    if(reduced())return;
    root.SFX?.play('sparkle');
    origin=root.GameDisplay?.rect(origin)||origin;
    const target=document.querySelector('.tb-cash'),raw=target?.getBoundingClientRect(),box=root.GameDisplay?.rect(raw)||raw;
    if(!box||!box.width||!box.height||!origin?.width)return;
    const layer=document.createElement('div');layer.className='reward-flight';layer.setAttribute('aria-hidden','true');document.body.append(layer);
    const x=origin.left+origin.width/2,y=origin.top+origin.height/2,dx=box.left+box.width/2-x,dy=box.top+box.height/2-y;
    for(let i=0;i<8;i++){
      const coin=document.createElement('i');coin.textContent='¥';coin.style.left=`${x}px`;coin.style.top=`${y}px`;layer.append(coin);
      coin.animate([{transform:'translate(-50%,-50%) scale(.45)',opacity:0},{transform:`translate(calc(-50% + ${(i-3.5)*15}px),calc(-50% - ${35+i%3*14}px)) scale(1)`,opacity:1,offset:.25},{transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.25)`,opacity:0}],{duration:620,delay:i*35,easing:'cubic-bezier(.25,.65,.45,1)',fill:'forwards'});
    }
    const pulse=setTimeout(()=>{if(target.isConnected)target.animate([{filter:'brightness(1)',transform:'scale(1)'},{filter:'brightness(1.9)',transform:'scale(1.08)'},{filter:'brightness(1)',transform:'scale(1)'}],{duration:400});},650);
    const cleanup=setTimeout(()=>{layer.remove();root.removeEventListener('pagehide',onHide);},1000);
    function onHide(){clearTimeout(pulse);clearTimeout(cleanup);layer.remove();}
    root.addEventListener('pagehide',onHide,{once:true});
  }
  root.RewardUI={show};
})(window);
