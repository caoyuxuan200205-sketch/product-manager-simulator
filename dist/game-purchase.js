/* Purchase entry and contact channels. Any non-empty activation input grants local access. */
(function(root){
  'use strict';
  const key='pm-game-access-v1';
  let unlocked=false,showPurchase=new URL(location.href).searchParams.get('purchase')==='1';
  try{unlocked=localStorage.getItem(key)==='unlocked';}catch{}
  let pending=null,stage='purchase',tab='purchase',enteredCode='',paymentMethod='wechat',checkoutPrice='19.90',completion='activate';
  let fitObserver=null,fitFrame=0;
  const offerKey='pm-game-offer-ends-at-v1',offerDuration=10*60*1000;
  let offerEndsAt=0,offerTimer=0;
  function offerRemaining(){
    if(!offerEndsAt){
      const maximum=Date.now()+offerDuration;
      try{const saved=Number(localStorage.getItem(offerKey));if(Number.isFinite(saved)&&saved>0)offerEndsAt=Math.min(saved,maximum);}catch{}
      if(!offerEndsAt)offerEndsAt=maximum;
      try{localStorage.setItem(offerKey,String(offerEndsAt));}catch{}
    }
    return Math.max(0,offerEndsAt-Date.now());
  }
  function offerMarkup(){
    return `<aside class="purchase-discount purchase-offer-deadline" aria-label="限时优惠倒计时"><div class="purchase-deadline-banner"><b data-offer-banner>限时 1 折</b><span data-offer-discount>90% OFF</span></div><div class="purchase-deadline-clock"><span class="purchase-countdown-caption" data-offer-caption>距恢复原价</span><div class="purchase-countdown" role="timer" aria-live="off">${['分','秒','百分秒'].map((unit,index)=>`<span class="purchase-countdown-part"><strong data-countdown-value="${index}">00</strong><small>${unit}</small></span>`).join('')}</div></div></aside>`;
  }
  function updateOffer(force=false){
    const dialog=document.getElementById('modal');
    if(!dialog?.open||!dialog.classList.contains('purchase-dialog'))return;
    const remaining=offerRemaining(),expired=remaining===0,centiseconds=Math.ceil(remaining/10);
    const values=[Math.floor(centiseconds/6000),Math.floor(centiseconds%6000/100),centiseconds%100];
    for(const cell of dialog.querySelectorAll('[data-countdown-value]')){
      const value=String(values[Number(cell.dataset.countdownValue)]).padStart(2,'0');
      if(cell.textContent!==value)cell.textContent=value;
    }
    const timer=dialog.querySelector('.purchase-countdown');
    if(timer&&timer.dataset.remaining!==String(Math.ceil(remaining/1000))){
      timer.dataset.remaining=String(Math.ceil(remaining/1000));
      timer.setAttribute('aria-label',values[0]+'分'+values[1]+'秒');
    }
    const offerState=expired?'expired':'active';
    if(!force&&dialog.dataset.offerState===offerState)return;
    const current=dialog.querySelector('[data-offer-price]'),original=dialog.querySelector('.purchase-original');
    if(current)current.textContent=expired?'199.00':'19.90';
    if(original)original.hidden=expired;
    const saving=dialog.querySelector('.purchase-saving');if(saving)saving.textContent=expired?'优惠已结束，现已恢复原价':'立省 ¥179.10';
    const banner=dialog.querySelector('[data-offer-banner]');if(banner)banner.textContent=expired?'恢复原价':'限时 1 折';
    const discount=dialog.querySelector('[data-offer-discount]');if(discount)discount.textContent=expired?'¥199.00':'90% OFF';
    const caption=dialog.querySelector('[data-offer-caption]');if(caption)caption.textContent=expired?'优惠已结束':'距恢复原价';
    for(const label of dialog.querySelectorAll('[data-offer-buy-label]'))label.textContent='立即购买 · ¥'+(expired?'199.00':'19.90');
    dialog.dataset.offerState=offerState;
    if(expired){clearInterval(offerTimer);offerTimer=0;}
  }
  function watchOffer(){
    clearInterval(offerTimer);offerTimer=0;
    if(stage!=='purchase')return;
    updateOffer(true);if(offerRemaining()>0)offerTimer=setInterval(updateOffer,20);
  }
  function fitPurchase(){
    const dialog=document.getElementById('modal');
    if(!dialog?.open||!dialog.classList.contains('purchase-dialog'))return;
    dialog.style.setProperty('--purchase-fit','1');
    const bounds=dialog.getBoundingClientRect(),viewport=root.visualViewport;
    const width=Math.min(innerWidth,viewport?.width||innerWidth)-28;
    const height=Math.min(innerHeight,viewport?.height||innerHeight)-32;
    const scale=Math.max(.1,Math.min(1,width/bounds.width,height/bounds.height));
    dialog.style.setProperty('--purchase-fit',String(scale));
  }
  function scheduleFit(){cancelAnimationFrame(fitFrame);fitFrame=requestAnimationFrame(fitPurchase);}
  root.addEventListener('resize',scheduleFit);
  root.visualViewport?.addEventListener('resize',scheduleFit);
  const ticket='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 7V5h6v2M4 8h16v12H4V8Zm0 5h16M10 12v3h4v-3" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  const cart='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 4h2l2.5 11h11l2-8H6M9 20h.01M17 20h.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const keyIcon='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" stroke="currentColor" stroke-width="1.6"/><path d="M8 10v4m-2-2h4m5 0h3m-1.5-1.5L18 12l-1.5 1.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const check='<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 12 4 4 8-8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  document.fonts?.load('500 14px "PM UI Sans"').catch(()=>{});
  const needsPurchase=()=>!unlocked||showPurchase;
  function render(focus=false){
    const title=stage==='success'?(completion==='purchase'?'购买成功':'激活成功'):stage==='checkout'?'确认购买':stage==='get-code'?'获取激活码':'解锁完整游戏';
    let body='',actions='';
    if(stage==='success'){
      body=`<div class="purchase-success"><div class="purchase-success-icon">${check}</div><span class="purchase-badge">完整版已解锁</span><h3>你的下一段职场故事，即将开始。</h3><p>已解锁完整游戏内容，准备好遇见你的团队了吗？</p></div><div class="purchase-entitlement"><span>燃烧吧！产品经理</span><strong>完整游戏 · ${completion==='purchase'?'已购买':'已激活'}</strong><small>下次可在当前浏览器直接继续游戏</small></div>`;
      actions='<button class="secondary" type="button" data-purchase="back">返回购买页</button><button class="primary" type="button" data-purchase="enter">开始游戏</button>';
    }else if(stage==='checkout'){
      body=`<div class="purchase-checkout-order"><div><span class="purchase-badge">完整版游戏</span><h3>燃烧吧！产品经理</h3><p>一次购买，解锁完整职场旅程。</p></div><strong data-checkout-price>¥${checkoutPrice}</strong></div><p class="purchase-payment-label">选择支付方式</p><div class="purchase-payment-methods" role="group" aria-label="支付方式"><button type="button" data-purchase="wechat" aria-label="微信支付" aria-pressed="${paymentMethod==='wechat'}"><span class="purchase-payment-icon wechat" aria-hidden="true">微</span><span>微信支付</span><i>${check}</i></button><button type="button" data-purchase="alipay" aria-label="支付宝" aria-pressed="${paymentMethod==='alipay'}"><span class="purchase-payment-icon alipay" aria-hidden="true">支</span><span>支付宝</span><i>${check}</i></button></div><p class="purchase-checkout-caption">购买完成后即可进入游戏，继续你的职场故事。</p>`;
      actions='<button class="secondary" type="button" data-purchase="back">返回</button><button class="primary" type="button" data-purchase="confirm">确认购买</button>';
    }else if(stage==='get-code'){
      body=`<div class="purchase-contact-intro"><span class="purchase-badge">小红书 · 专属客服</span><p>选择下方任一方式扫码联系，咨询购买并获取游戏激活码。</p></div>${root.TitleScreen.contactChannels(true)}<p class="purchase-contact-note">手机端可长按二维码保存后识别。</p>`;
      actions='<button class="secondary" type="button" data-purchase="contact-back">返回</button><button class="primary" type="button" data-purchase="have-code" aria-label="我已有激活码">我已有激活码</button>';
    }else{
      body=`<div class="purchase-offer"><div class="purchase-cover"><img class="purchase-cover-scene" src="assets/career-observatory-v1.webp" alt=""><span class="purchase-cover-edition"><span aria-hidden="true">♛</span> 完整版</span><img class="purchase-cover-logo" src="assets/title-logo-v1.webp" alt="燃烧吧！产品经理" width="480" height="240"></div><div class="purchase-offer-copy"><div class="purchase-edition-line"><span class="purchase-badge">完整版游戏</span><span>职场故事 · 团队经营 · 自由成长</span></div><div class="purchase-price-row"><div class="purchase-price-stack"><div class="purchase-price"><span>¥</span><strong data-offer-price>19.90</strong></div><div class="purchase-original"><span>原价</span><del>¥199.00</del></div></div></div><div class="purchase-saving">立省 ¥179.10</div><p>一次解锁，开启你的职场旅程。</p></div>${offerMarkup()}</div><div class="purchase-tabs" role="group" aria-label="选择购买或激活"><button type="button" data-purchase="purchase-tab" aria-pressed="${tab==='purchase'}">${cart}购买游戏</button><button type="button" data-purchase="activate-tab" aria-pressed="${tab==='activate'}">${keyIcon}已有激活码</button></div>${tab==='purchase'?`<div class="purchase-discover"><ul class="purchase-benefits"><li><i class="purchase-benefit-icon">${ticket}</i><span><strong>你的办公室</strong><small>走进办公室，体验属于你的职场故事</small></span></li><li><i class="purchase-benefit-icon"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-5 8v-2a5 5 0 0 1 10 0v2M16 5a3 3 0 0 1 0 6m1 2a4 4 0 0 1 4 4v2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></i><span><strong>你的团队与产品</strong><small>招募培养、经营交付，与伙伴携手出战</small></span></li><li><i class="purchase-benefit-icon"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 4h12l3 3v13H4V4h1Zm3 0v6h8V4M8 20v-6h8v6M13 6h1" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg></i><span><strong>随时继续旅程</strong><small>本地存档，保留你的每一次选择</small></span></li></ul><div class="purchase-preview-collage" aria-hidden="true"><figure class="purchase-preview-main"><img src="assets/title-real-cast-v1.webp" alt=""><figcaption>OFFICE LIFE</figcaption></figure><figure class="purchase-preview-side"><img src="assets/title-real-cast-v2.webp" alt=""><figcaption>YOUR TEAM</figcaption></figure><figure class="purchase-preview-bottom"><img src="assets/title-real-cast-v3.webp" alt=""><figcaption>YOUR NEXT CHAPTER</figcaption></figure></div></div>`:`<form id="purchase-activation" class="purchase-activation" novalidate><label for="purchase-code">输入你的激活码</label><input id="purchase-code" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="请输入激活码" aria-describedby="purchase-code-hint purchase-code-error"><div id="purchase-code-hint" class="purchase-code-help"><span>还没有激活码？</span><button type="button" data-purchase="get-code">获取激活码 <span aria-hidden="true">↗</span></button></div><p id="purchase-code-error" class="purchase-code-error" role="status" aria-live="polite"></p></form>`}`;
      actions=`<button class="secondary" type="button" data-action="close">暂不购买</button>${tab==='purchase'?`<button class="primary" type="button" data-purchase="buy">${cart}<span data-offer-buy-label>立即购买 · ¥19.90</span></button>`:'<button class="primary" type="submit" form="purchase-activation">激活并解锁</button>'}`;
    }
    root.modal('','','',{cls:'purchase-dialog',customContent:`<div class="modal-default-inner"><div class="modal-header-row"><div class="purchase-heading"><span class="event-eyebrow">YOUR NEXT CHAPTER</span><h2 id="purchase-title" tabindex="-1">${title}</h2><p class="purchase-heading-subtitle">${stage==='purchase'?'一次解锁，开启你的职场旅程，体验完整的故事与内容。':stage==='get-code'?'扫码联系小红书或客服，开启你的职场旅程。':stage==='checkout'?'选择支付方式，开启你的完整职场旅程。':'准备就绪，欢迎开启你的职场新篇章。'}</p></div><button class="modal-close-icon-btn" type="button" data-action="close" aria-label="关闭购买窗口" title="关闭窗口">✕</button></div><div class="modal-body-content">${body}</div><p class="purchase-access-note"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z" stroke="currentColor" stroke-width="1.6"/><path d="m8 12 3 3 5-6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>一次解锁 · 完整内容 · 本地存档</p><div class="actions">${actions}</div></div>`});
    const dialog=document.getElementById('modal');dialog.dataset.purchaseStage=stage;dialog.dataset.purchaseTab=tab;dialog.setAttribute('aria-labelledby','purchase-title');
    fitObserver?.disconnect();
    if(root.ResizeObserver){fitObserver=new ResizeObserver(scheduleFit);fitObserver.observe(dialog.querySelector('.modal-default-inner'));}
    const input=dialog.querySelector('#purchase-code');if(input)input.value=enteredCode;
    watchOffer();
    fitPurchase();scheduleFit();
    if(focus)dialog.querySelector('#purchase-title').focus({preventScroll:true});
  }
  function run(action){
    if(!needsPurchase()){action();return;}
    if(pending)return;
    pending=action;stage='purchase';tab='purchase';enteredCode='';paymentMethod='wechat';completion='activate';render(true);
    document.getElementById('modal').addEventListener('close',()=>{
      pending=null;
      const dialog=document.getElementById('modal');delete dialog.dataset.purchaseStage;delete dialog.dataset.purchaseTab;
      fitObserver?.disconnect();cancelAnimationFrame(fitFrame);dialog.style.removeProperty('--purchase-fit');
      clearInterval(offerTimer);offerTimer=0;delete dialog.dataset.offerState;
      // The shared dialog is reused for other game windows.
      if(dialog.getAttribute('aria-labelledby')==='purchase-title')dialog.removeAttribute('aria-labelledby');
    },{once:true});
  }
  function enter(){
    if(!pending)return;
    const action=pending;
    unlocked=true;
    try{localStorage.setItem(key,'unlocked');}catch{}
    if(showPurchase){const url=new URL(location.href);url.searchParams.delete('purchase');try{history.replaceState(history.state,'',url);}catch{}showPurchase=false;}
    // Native close events are queued. Clear the pending callback before continuing.
    pending=null;document.getElementById('modal').close();action();
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('#modal.purchase-dialog [data-purchase]');if(!button)return;
    const action=button.dataset.purchase;
    if(action==='enter'){enter();return;}
    const dialog=document.getElementById('modal');
    if(action==='wechat'||action==='alipay'){
      paymentMethod=action;
      for(const item of dialog.querySelectorAll('.purchase-payment-methods button'))item.setAttribute('aria-pressed',String(item.dataset.purchase===paymentMethod));
      return;
    }
    if(action==='buy'){checkoutPrice=offerRemaining()===0?'199.00':'19.90';stage='checkout';completion='purchase';}
    else if(action==='confirm'&&stage==='checkout'){completion='purchase';stage='success';}
    else if(action==='get-code'){stage='get-code';}
    else if(action==='contact-back'){stage='purchase';tab='activate';}
    else if(action==='have-code'){stage='purchase';tab='activate';}
    else if(action==='back'){stage='purchase';tab='purchase';}
    else if(action==='purchase-tab'||action==='activate-tab'){
      tab=action==='purchase-tab'?'purchase':'activate';render();dialog.querySelector(`[data-purchase="${action}"]`).focus({preventScroll:true});return;
    }
    render(true);
    if(action==='have-code')dialog.querySelector('#purchase-code')?.focus({preventScroll:true});
  });
  document.addEventListener('input',event=>{if(event.target.id==='purchase-code'&&event.target.closest('#modal.purchase-dialog')){enteredCode=event.target.value;event.target.removeAttribute('aria-invalid');document.getElementById('purchase-code-error').textContent='';}});
  document.addEventListener('submit',event=>{
    if(event.target.id!=='purchase-activation')return;
    event.preventDefault();const dialog=document.getElementById('modal'),input=dialog.querySelector('input');if(!input||!pending)return;
    if(!input.value.trim()){input.setAttribute('aria-invalid','true');dialog.querySelector('#purchase-code-error').textContent='请输入激活码。';input.focus();return;}
    completion='activate';stage='success';render(true);
  });
  root.GamePurchase={run,needsPurchase};
})(window);
