(function(root){
  'use strict';
  const R=root.ProductRevenue,E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money=v=>Math.floor(v).toLocaleString('zh-CN');
  let pop=null,target=null,expires=0,turn=0;
  function ticker(c){
    const s=R.summary(c);if(!s.count)return '';
    return `<span class="revenue-ticker" title="今日预计收入 ¥${money(s.expected)}；09:00—18:00 分批到账，日结补齐。付费转化率按日活用户加权 ${s.conversion.toFixed(1)}%。"><i>✦</i><span>产品今日到账 <b data-revenue-paid>+¥${money(s.paid)}</b></span></span>`;
  }
  function panel(c,products){
    const s=R.summary(c,products);
    const icon=body=>`<i class="revenue-metric-icon" aria-hidden="true"><svg viewBox="0 0 32 32">${body}</svg></i>`;
    const coin=icon('<ellipse cx="16" cy="7" rx="10" ry="4"/><path d="M6 7v7c0 5 20 5 20 0V7M6 14v7c0 5 20 5 20 0v-7M6 21v4c0 5 20 5 20 0v-4"/>');
    const growth=icon('<path d="M4 18 13 10l6 4L28 4m-8 0h8v8M6 24v5m8-10v10m8-9v9"/>');
    const wallet=icon('<path d="M5 9V6l18-3v6M5 9h22v19H5a3 3 0 0 1-3-3V12a3 3 0 0 1 3-3Zm22 7h-8v7h8M22 19h1"/>');
    return `<section class="revenue-panel panel"><div>${coin}<small>付费转化率</small><strong>${s.conversion.toFixed(1)}<em>%</em></strong><span>${products.length>1?'按各产品 DAU 加权':'当日活跃用户中的付费比例'}</span></div><div>${growth}<small>今日预计收入</small><strong>¥${money(s.expected)}</strong><span>日活 × 转化率 × ¥20；上线当日按时段折算</span></div><div>${wallet}<small>今日已到账</small><strong>¥${money(s.paid)}</strong><span>累计营收 ¥${money(s.total)} · 日结不重复发放</span></div><p>提升交付质量与满意度可提高转化率；正式上线解锁更强变现。收入在 09:00—18:00 随游戏时间到账，暂停不推进，手动日结补齐；旧存档从当前时刻开始经营。</p></section>`;
  }
  function clear(){pop?.remove();pop=null;target=null;}
  function receive(c,receipts){
    if(root.officePreview||root.state?.career!==c)return;
    const amount=receipts.reduce((n,r)=>n+r.amount,0);
    const balance=document.querySelector('.tb-cash>strong');if(balance)balance.textContent='¥'+money(c.cash);
    root.GameFeel?.syncCash(c);
    const value=document.querySelector('[data-revenue-paid]');if(value)value.textContent='+¥'+money(R.summary(c).paid);
    root.persistCareer?.();
    if(root.state.page!=='office'||document.hidden)return;
    clear();
    const COIN='<svg class="revenue-coin-icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="9" class="coin-outer"/><circle cx="10" cy="10" r="7" class="coin-inner"/><path d="M7 6.2 L10 10.2 L13 6.2 M10 10.2 V14.5 M7.8 11.2 H12.2 M8 12.8 H12" class="coin-mark"/><circle cx="7" cy="6.2" r="1.2" class="coin-glint"/></svg>';
    pop=document.createElement('span');pop.className='revenue-pop'+(amount>=100?' revenue-big':'');
    pop.innerHTML=`${COIN}<span>+${money(amount)}</span>`;pop.title=receipts.map(r=>`${r.name} +¥${money(r.amount)}`).join(' · ');
    pop.dataset.amount=amount;pop.setAttribute('aria-hidden','true');
    const hits=document.querySelector('#office-actor-hits');
    const isPublicFloor=!!document.querySelector('.office-page.public-floor');
    if(hits&&!isPublicFloor){
      pop.style.left='20.1%';
      pop.style.top='60.5%';
      hits.append(pop);
    }else{
      const ticker=document.querySelector('.revenue-ticker');
      if(!ticker){clear();return;}
      pop.classList.add('revenue-fallback');
      ticker.append(pop);
    }
    expires=performance.now()+2200;
  }
  function frame(now){
    if(!pop)return;
    const isPublicFloor=!!document.querySelector('.office-page.public-floor');
    if(now>=expires||!pop.isConnected||root.state?.page!=='office'||document.hidden||(pop.parentElement?.id==='office-actor-hits'&&isPublicFloor)){
      clear();
    }
  }
  root.addEventListener('pagehide',clear);
  root.RevenueUI={ticker,panel,receive,frame,clear};
})(window);
