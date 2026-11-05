(function(root){

  'use strict';
  const displayRect=el=>{const r=el?.getBoundingClientRect();return root.GameDisplay?.rect(r)||r;};

  const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const labels={product:'产品',ai:'AI',data:'数据',execution:'执行'};
  const num=v=>Number(v||0).toLocaleString('zh-CN',{maximumFractionDigits:1});
  const signed=v=>(v>0?'+':'')+num(v);
  const launched=c=>[...(c.products||[]),c.product].filter((p,i,list)=>p?.latestLaunch&&list.findIndex(x=>x===p||(p.id!=null&&p.id===x?.id))===i);
  const users=c=>Object.fromEntries(launched(c).map(p=>[p.id,p.dailyStats?.at(-1)?.totalUsers??p.latestLaunch?.users??0]));
  function dailyBaseline(c){return {day:c.day,cash:c.cash,users:users(c)};}
  const dailyMoney=v=>v<0?`−¥${num(-v)}`:v>0?`+¥${num(v)}`:'¥0';
  const dailyUsers=v=>v<0?`−${num(-v)}`:v>0?`+${num(v)}`:'0';
  function snapshot(c,people){
    return {cash:c.cash,prestige:c.prestige?.score||0,members:Object.fromEntries(people.filter(p=>p.state==='已入职').map(p=>[p.id,{name:p.name,skills:{...p.archetype?.realAbilities},...root.Project.growthSnapshot(p)}])),tasks:(c.projects||[]).flatMap(p=>(p.tasks||[]).map(t=>({id:p.id+':'+t.id,status:t.status,progress:t.progress||0}))),users:users(c)};
  }
  function growth(before,after){
    return Object.entries(after.members).flatMap(([id,p])=>Object.entries(p.skills).filter(([k,v])=>before.members[id]&&v>before.members[id].skills[k]).map(([k,v])=>({name:p.name,skill:labels[k]||k,before:before.members[id].skills[k],after:v})));
  }
  function next(c){return root.Tasks?.recommend(c)?.description||'回到办公室，安排下一项工作。';}
  function growthMarkup(data){
    if(!data.experience?.length)return data.changes.length?data.changes.map(x=>`<p><b>${E(x.name)}</b> · ${E(x.skill)} <strong>${num(x.before)} → ${num(x.after)}</strong></p>`).join(''):`<p>${data.people?'参与成员已积累实践经验，继续交付可提升能力。':'这次交付已记入项目进度。'}</p>`;
    return data.experience.map(r=>r.type==='attribute'?`<article class="outcome-experience"><p><b>${E(r.name)}</b> · ${E(r.label)} <strong>${num(r.before)} → ${num(r.after)}</strong></p><small>升级获得能力 +${r.after-r.before}</small></article>`:`<article class="outcome-experience"><p><b>${E(r.name)}</b> · ${E(r.label)} <strong>${r.after>r.before?`${r.level?'Lv.':''}${num(r.before)} → ${r.level?'Lv.':''}${num(r.after)}`:`经验 +${num(r.experience)}`}</strong></p><small>${r.after>=r.cap?'已达成长上限':`下一级经验 ${num(r.xp)} / ${r.threshold}`}${r.after>r.before?' · 本次经验 +'+num(r.experience):''}</small>${r.after<r.cap?`<div class="guidance-xp-track"><i style="width:${Math.min(100,100*r.xp/r.threshold)}%"></i></div>`:''}</article>`).join('');
  }
  function delivery(c,people,before,task){
    const after=snapshot(c,people),pr=c.project,q=task?task.finalQuality:pr.quality;
    const changes=growth(before,after),tasks=task?[task]:pr.tasks;
    const experience=people.flatMap(p=>before.members[p.id]?((root.BenefitFeedback?.growthRows(p,{...before.members[p.id],abilities:before.members[p.id].skills})||[]).map(r=>({...r,name:p.name}))):[]);
    const guided=tasks.filter(t=>t.guidance>0).length;
    const coordinated=tasks.reduce((n,t)=>n+Object.values(t.collaboration||{}).filter(x=>x.status==='已确认').length,0);
    const reasons=[];
    if(guided)reasons.push(`${guided} 项任务积累了指导或返工改进，帮助提升交付质量。`);
    if(coordinated)reasons.push(`${coordinated} 项跨部门协作已确认，为交付提供支持。`);
    if(!reasons.length)reasons.push('这份成果来自已完成的任务产出与正式验收。');
    const peers=task?(c.projects||[]).flatMap(p=>p.tasks||[]).filter(t=>t!==task&&t.status==='已验收').map(t=>t.finalQuality):(c.projectHistory||[]).filter(p=>p.id!==pr.id).map(p=>p.quality);
    const best=peers.filter(Number.isFinite);const record=best.length&&q>Math.max(...best)?`刷新${task?'任务':'项目'}最佳 · +${q-Math.max(...best)} 分`:best.length?'每一份交付，都在积累经验':'你的第一份'+(task?'任务交付':'项目成果');
    return {q,name:task?.name||pr.name,finished:!task,grade:q>=85?'A':q>=70?'B':'C',title:q>=85?'这次交付，很漂亮！':'又一份成果，完成了！',record,cash:after.cash-before.cash,prestige:after.prestige-before.prestige,changes,experience,reasons,next:next(c),people:new Set(tasks.flatMap(t=>t.participants||[]).filter(id=>id!=='player'&&people[id]?.development)).size};
  }
  function show(data,continueFlow){
    root.modal('','','',{cls:'outcome-dialog',customContent:`<section class="outcome-shell"><header class="outcome-header"><div><small>DELIVERY COMPLETE / 交付成果</small><h2>${E(data.title)}</h2><p>${E(data.name)} · ${data.finished?'项目结项':'验收通过'}</p></div><span class="outcome-seal">${E(data.grade)}</span></header><div class="outcome-scroll"><div class="outcome-score"><strong>${num(data.q)}<small>分</small></strong><span>交付质量<b>${E(data.record)}</b></span><i>✦</i></div><div class="outcome-gains"><article><small>实际到账</small><b>${signed(data.cash)}<em> 元</em></b></article><article><small>行业声望</small><b>${signed(data.prestige)}</b></article><article><small>积累实践经验</small><b>${data.people}<em> 位成员</em></b></article></div><h3>这份成果如何发生</h3><ul class="outcome-reasons">${data.reasons.map(s=>`<li>${E(s)}</li>`).join('')}</ul><div class="outcome-growth"><span class="outcome-growth-icon">↗</span><div><small>团队成长</small>${growthMarkup(data)}</div></div><div class="outcome-next"><small>下一步期待</small><p>${E(data.next)}</p></div></div><footer class="outcome-footer"><span>成果已保存</span><button class="primary outcome-continue" autofocus>收下成果，继续 →</button></footer></section>`});
    root.SFX?.play(data.grade==='A'?'win-bell':'accept');
    const el=document.getElementById('modal');let done=false;
    const finish=()=>{if(done)return;done=true;el.oncancel=null;el.close();continueFlow?.();};
    el.querySelector('.outcome-continue').onclick=finish;el.oncancel=e=>{e.preventDefault();finish();};
    fit(el);
  }
  function daily(c,people,before,lines,opening){
    const after=snapshot(c,people),start=opening?.day===c.day-1?opening:before;
    const userChange=Object.entries(after.users).reduce((n,[id,v])=>n+v-(start?.users?.[id]||0),0);
    return {cash:after.cash-(start?.cash??after.cash),users:userChange,products:launched(c).length,risks:lines.filter(x=>/风险|逾期|离职|失败|余额不足|资金不足/.test(x))};
  }
  function rememberDaily(c,record){
    if(!record.digest)return;
    const copy=JSON.parse(JSON.stringify(record));
    c.dailyOutcomes=[...(c.dailyOutcomes||[]).filter(r=>r.fromDay!==copy.fromDay),copy]
      .sort((a,b)=>a.fromDay-b.fromDay).slice(-3);
  }
  function dailyIcon(kind){
    const people='<g fill="#6393bd"><circle cx="60" cy="29" r="15"/><circle cx="29" cy="36" r="11"/><circle cx="91" cy="36" r="11"/><path d="M37 76V64a23 23 0 0 1 46 0v12ZM13 73V60a16 16 0 0 1 22-15l7 5a27 27 0 0 0-9 23ZM87 73a27 27 0 0 0-9-23l7-5a16 16 0 0 1 22 15v13Z"/></g>';
    const product='<rect x="17" y="14" width="72" height="65" rx="6" fill="#57899a"/><path d="M24 35h58v36H24Z" fill="#e6efec"/><g fill="#f4f7f2"><circle cx="29" cy="24" r="3"/><circle cx="40" cy="24" r="3"/><circle cx="51" cy="24" r="3"/></g><path d="m69 65 20-23 22 23H98v25H80V65Z" fill="#70a998" stroke="#f3f6ee" stroke-width="4" stroke-linejoin="round"/>';
    const coin=(x,y,n)=>Array.from({length:n},(_,i)=>{const cy=y-i*10;return `<path d="M${x-20} ${cy}v9a20 8 0 0 0 40 0v-9" fill="url(#daily-coin-side)" stroke="#cf9137" stroke-width="1.2"/><path d="M${x-12} ${cy+5}v8m9-6v8m9-8v8m9-11v8" stroke="#fff0b2" opacity=".6"/><ellipse cx="${x}" cy="${cy}" rx="20" ry="8" fill="#ffdb82" stroke="#e4a547" stroke-width="2"/><ellipse cx="${x}" cy="${cy}" rx="15" ry="5.5" fill="none" stroke="#fff0b8"/><text x="${x}" y="${cy+4}" text-anchor="middle" fill="#fff4c4" font-size="17" font-weight="bold">✦</text>`;}).join('');
    const coins=`<defs><linearGradient id="daily-coin-side"><stop stop-color="#e7a43e"/><stop offset=".45" stop-color="#ffd57d"/><stop offset="1" stop-color="#bf7c26"/></linearGradient></defs>${coin(59,55,4)}${coin(28,71,2)}${coin(83,77,1)}<path d="m110 32 4 10 9 4-9 4-4 10-4-10-9-4 9-4Z" fill="#efd38f"/>`;
    return `<svg class="daily-art" viewBox="0 0 128 96" aria-hidden="true">${kind==='cash'?coins:kind==='users'?people:product}</svg>`;
  }
  function dailyFrame(){return `<svg class="daily-paper-frame" viewBox="0 0 1000 640" preserveAspectRatio="none" aria-hidden="true"><path d="M33 3H966Q983 3 983 19L997 32V610Q997 630 978 630L964 637H29Q9 637 9 621L3 609V36Q3 19 20 19Z" fill="none" stroke="#70909a" stroke-width="3"/><path d="M35 12H963Q975 12 975 25L988 38V605Q988 621 971 621L959 628H34Q19 628 19 613L12 604V40Q12 28 27 28Z" fill="none" stroke="#aebfc0" stroke-width="1.5"/><path d="M18 84V42l22-20h116M982 547v56l-23 17H841M816 15h64l10 7h41" fill="none" stroke="#c9c8aa" stroke-width="2" opacity=".7"/></svg>`;}
  function dailyMarkup(flow){
    const history=root.state?.career?.dailyOutcomes||[];
    const record=history.find(r=>r.fromDay===flow.historyDay)||flow;
    const d=record.digest||{cash:0,users:0,products:0,risks:[]};
    const records=[...history.filter(r=>r.fromDay!==flow.fromDay),flow].sort((a,b)=>a.fromDay-b.fromDay).slice(-3);
    const days=records.map(r=>({day:r.fromDay,available:true}));
    while(days.length<3)days.push({day:(days.at(-1)?.day||0)+1,available:false});
    return `<section class="outcome-shell daily-outcome">${dailyFrame()}<header class="outcome-header"><div><small>DAY ${String(record.fromDay).padStart(2,'0')} / <b>日结</b></small><h2>第 <em>${record.fromDay}</em> 天结算</h2></div><span class="outcome-seal" aria-hidden="true">✦</span></header><div class="outcome-scroll"><div class="daily-highlights" role="group" aria-label="第 ${record.fromDay} 天经营数据">${[
      ['cash','今日金钱变化',dailyMoney(d.cash||0),'',d.cash],
      ['users','今日产品用户数变化',dailyUsers(d.users||0),'人',d.users],
      ['products','已上线产品数',num(d.products||0),'款',0]
    ].map(([kind,label,value,unit,delta])=>`<article class="daily-metric ${kind} ${delta<0?'is-negative':''}">${dailyIcon(kind)}<span class="daily-chart" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="daily-metric-label">${label}</span><strong aria-label="${value}${unit}"><span class="daily-count" data-number-kind="${kind}" data-number-value="${Number(d[kind])||0}" aria-hidden="true"><span class="daily-number-layout">${value}</span><span class="daily-number-value">${value}</span></span>${unit?`<em aria-hidden="true">${unit}</em>`:''}</strong></article>`).join('')}</div><div class="daily-rule" aria-hidden="true"><i></i>✦<i></i></div><details class="outcome-ledger"><summary>查看详细数据</summary><div>${record.ended?`<p class="outcome-risk">${record.ended==='达成'?'阶段目标达成':'阶段目标失败'} · ${E(record.endedDetail)}</p>`:''}${(record.lines||[]).map(l=>`<p>${E(l)}</p>`).join('')}</div></details></div><footer class="outcome-footer"><nav class="daily-history" aria-label="最近三天日结记录">${days.map(r=>`<button type="button" data-action="career-advance-history" data-report-day="${r.day}" ${r.available?'':'disabled'} aria-label="第 ${r.day} 天${r.available?'结算':'尚未结算'}" aria-pressed="${r.day===record.fromDay}" class="${r.day===record.fromDay?'is-current':''}"><i aria-hidden="true"></i><span>第 ${r.day} 天</span></button>`).join('')}</nav><button class="primary outcome-framed-button" data-action="career-advance-continue">${root.CareerSetup?.primaryFrame()||''}<span>${flow.midnight?'返回办公室':'迎接第 '+flow.toDay+' 天'} →</span></button></footer></section>`;
  }
  let dailyAnimationFrame=0;
  const dailyReveals=new WeakMap();
  function animateDaily(el,flow){
    root.cancelAnimationFrame?.(dailyAnimationFrame);
    const shell=el?.querySelector('.daily-outcome');if(!shell)return;
    const day=flow.historyDay||flow.fromDay,previous=dailyReveals.get(flow);
    if(root.matchMedia?.('(prefers-reduced-motion: reduce)').matches||previous?.day===day&&previous.complete)return;
    const replay=!!previous&&previous.day!==day,duration=replay?760:1180;
    const reveal={day,complete:false};dailyReveals.set(flow,reveal);
    shell.dataset.revealing='true';
    const enter=(node,delay,distance=10)=>node?.animate?.([
      {opacity:0,transform:`translateY(${distance}px)`},
      {opacity:1,transform:'translateY(0)'}
    ],{duration:replay?300:600,delay,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'});
    enter(shell.querySelector('.outcome-header'),0,6);
    shell.querySelectorAll('.daily-metric').forEach((node,i)=>enter(node,80+i*90,14));
    enter(shell.querySelector('.daily-rule'),260,0);
    enter(shell.querySelector('.outcome-ledger'),320,5);
    enter(shell.querySelector('.outcome-footer'),380,0);
    const counters=[...shell.querySelectorAll('.daily-count')].map((node,i)=>({
      node:node.querySelector('.daily-number-value'),target:Number(node.dataset.numberValue)||0,
      format:node.dataset.numberKind==='cash'?dailyMoney:node.dataset.numberKind==='users'?dailyUsers:num,
      delay:150+i*90
    }));
    for(const item of counters)item.node.textContent=item.format(0);
    const start=root.performance.now();
    const tick=now=>{
      if(!el.open||!shell.isConnected)return;
      let complete=true;
      for(const item of counters){
        const progress=Math.max(0,Math.min(1,(now-start-item.delay)/duration));
        const eased=1-Math.pow(1-progress,4);
        const value=progress===1?item.target:Math.trunc(item.target*eased);
        item.node.textContent=item.format(value);
        if(progress<1)complete=false;
      }
      if(complete){delete shell.dataset.revealing;reveal.complete=true;}
      else dailyAnimationFrame=root.requestAnimationFrame(tick);
    };
    dailyAnimationFrame=root.requestAnimationFrame(tick);
  }
  function fit(el){
    if(!el?.open||!el.matches('.outcome-dialog,.advance-dialog'))return;
    const hud=displayRect(document.querySelector('.topbar'));
    let top=Math.max(12,(hud?.bottom||0)+10),bottom=(root.innerHeight/(root.GameDisplay?.scale||1))-12;
    for(const selector of ['.office-map-footer','.office-life']){
      const r=displayRect(document.querySelector(selector));if(r&&r.height&&r.top>top)bottom=Math.min(bottom,r.top-10);
    }
    el.style.setProperty('--outcome-top',top+'px');el.style.setProperty('--outcome-height',Math.max(120,bottom-top)+'px');
    if(el.matches('.advance-dialog')){
      const sidebar=displayRect(document.querySelector('.sidebar'));
      const officeLeft=sidebar?.right||0;
      const centerX=(root.innerWidth/(root.GameDisplay?.scale||1))-officeLeft>=el.offsetWidth+24?(officeLeft+(root.innerWidth/(root.GameDisplay?.scale||1)))/2:(root.innerWidth/(root.GameDisplay?.scale||1))/2;
      el.style.setProperty('--outcome-center-x',centerX+'px');
      el.style.setProperty('--outcome-center-y',((top+bottom)/2)+'px');
    }
  }
  let resizeFitToken=0;
  root.addEventListener?.('resize',()=>{
    const token=++resizeFitToken,el=document.getElementById('modal');
    const until=(root.performance?.now?.()||Date.now())+500;
    const follow=()=>{
      if(token!==resizeFitToken||!el?.open)return;
      fit(el);
      if((root.performance?.now?.()||Date.now())<until)root.requestAnimationFrame?.(follow);
    };
    follow();
  });
  root.OutcomeUI={snapshot,growth,delivery,show,dailyBaseline,daily,rememberDaily,dailyMarkup,animateDaily,fit};
})(window);
