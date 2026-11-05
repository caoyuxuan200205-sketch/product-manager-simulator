(function(root){
  'use strict';
  const E=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const money=n=>`¥${Number(n).toLocaleString()}`;
  const T=()=>root.Tasks;
  const coin='<img class="task-coin" src="assets/hud-gold-coin-v1.webp" alt="" aria-hidden="true">';
  const cashDisplay=n=>`<span class="task-cash"><span>${coin}</span><b>${money(n)}</b></span>`;
  function gift(c,id,caption=''){
    const itemId=T().loot(c,id),def=itemId&&root.EquipmentCatalog?.get(itemId);
    return def?`<span class="task-loot" title="${E(def.name)} · ${caption?`${E(caption)} · `:''}${def.kind==='equipment'?'装备':'道具'}"><img src="${E(def.icon)}" alt=""><span><b>${E(def.name)}</b><small>${caption?`${E(caption)} · `:''}${def.kind==='equipment'?'装备':'道具'} ×1</small></span></span>`:'';
  }
  function rewardDisplay(c,id,pending=[]){return `<span class="task-reward-display">${pending.map(key=>gift(c,key,'待领取')).join('')}${gift(c,id)}${cashDisplay(T().reward(id))}</span>`;}
  const crest=chapter=>root.GameFeel?.crest(chapter)||'';
  // Route wheel input anywhere in the floating task window to its one scroll surface.
  document.addEventListener('wheel',e=>{
    const panel=e.target.closest?.('dialog.workspace-window[data-workspace="tasks"]');
    if(!panel||e.ctrlKey||e.metaKey||!e.deltaY)return;
    const body=panel.querySelector('.workspace-window-body');if(!body)return;
    e.preventDefault();e.stopPropagation();
    const unit=e.deltaMode===1?16:e.deltaMode===2?body.clientHeight:1;
    body.scrollTop+=e.deltaY*unit;
  },{capture:true,passive:false});
  function action(name,label,id,cls='secondary'){return `<button type="button" class="${cls}" data-task-action="${name}" data-task-id="${E(id)}">${E(label)}</button>`;}
  function status(c,id){const t=T().ensure(c);return t.claimed[id]?'已领取':t.completed[id]?'奖励待领取':'进行中';}
  function rewardButtons(c,id){const t=T().ensure(c);return t.completed[id]&&!t.claimed[id]?action('claim',T().loot(c,id)?'领取奖励':`领取 ${money(T().reward(id))}`,id,'primary'):'';}
  function progress(value,target){return `<div class="task-progress"><i style="width:${Math.min(100,Math.max(0,value/target*100))}%"></i></div>`;}
  function completedCard(title,attributes,pending,c,side=false){
    const key=attributes.match(/data-task-(?:chain|card)="([^"]+)"/)?.[1];
    const ids=side?Array.from({length:6},(_,i)=>`S-${key}-${i+1}`):[key];
    const gifts=ids.filter(id=>id&&T().ensure(c).completed[id]&&T().loot(c,id));
    const backfill=ids.filter(id=>T().backfill(c).includes(id));
    return `<article class="task-card task-done task-compact ${side?'task-side ':''}${pending.length?'task-pending':'task-claimed'}" ${attributes}><span class="task-complete-check" aria-hidden="true">✓</span><h3>${E(title)}</h3><div class="task-complete-actions"><span>${pending.length?'已完成 · 奖励待领取':backfill.length?'已完成 · 物资待补领':'已完成 · 已领取'}</span><span class="task-compact-gifts">${gifts.map(id=>gift(c,id)).join('')}</span>${pending.map(id=>rewardButtons(c,id)).join('')}${backfill.map(id=>action('backfill','补领物资',id)).join('')}</div></article>`;
  }
  function mainCard(c,spec,metric,featured=false){
    const t=T().ensure(c),done=t.completed[spec.id],tracked=t.tracked.includes(spec.id),extra=spec.id==='M09'?' · 同事推荐':spec.id==='M12'?' · 小红书招聘':spec.id==='M15'?' · 创新邀请赛':'';
    if(done)return completedCard(spec.title,`data-task-card="${spec.id}"`,t.claimed[spec.id]?[]:[spec.id],c);
    return `<article class="task-card ${done?'task-done':''} ${featured?'task-featured':''} ${t.claimed[spec.id]?'task-claimed':done?'task-pending':''}" data-task-card="${spec.id}">${crest(spec.chapter)}<div class="task-card-top"><span>主线 ${spec.id.slice(1)} · ${E(T().chapters[spec.chapter])}</span><b>${status(c,spec.id)}</b></div><h3>${E(spec.title)}</h3><p>${E(spec.description)}</p><div class="task-numbers"><strong>${Number(metric.current.toFixed(1))} <small>/ ${metric.target}</small></strong>${rewardDisplay(c,spec.id)}</div>${extra?`<small class="task-condition">${E(extra.slice(3))}</small>`:''}${progress(metric.current,metric.target)}${spec.id==='M12'?`<small class="task-condition">有效面试 ${Math.min(2,Object.keys(t.facts.interviews||{}).length)} / 2 · 正式验收 ${Math.min(3,Object.keys(t.facts.reviews||{}).length)} / 3</small>`:''}<footer>${rewardButtons(c,spec.id)}${done?`<small>第 ${done.day} 个工作日完成</small>`:action('go','前往完成',spec.id,'primary')}${!done?action('track',tracked?'取消追踪':'追踪任务',spec.id):''}</footer></article>`;
  }
  function sideCard(c,chain){
    const t=T().ensure(c),value=T().values(c)[chain.id],pending=chain.targets.map((_,i)=>`S-${chain.id}-${i+1}`).filter(id=>t.completed[id]&&!t.claimed[id]);
    const index=chain.targets.findIndex((target,i)=>!t.completed[`S-${chain.id}-${i+1}`]);
    const i=index<0?5:index,target=chain.targets[i],all=index<0;
    if(all)return completedCard(chain.title,`data-task-chain="${chain.id}"`,pending,c,true);
    return `<article class="task-card task-side ${all?'task-done':''}" data-task-chain="${chain.id}"><div class="task-card-top"><span>长期支线 · 第 ${i+1} / 6 档</span><b>${all?'全部达成':pending.length?`${pending.length} 档待领取`:'自然累计'}</b></div><h3>${E(chain.title)}</h3><p>${E(chain.note)}</p><div class="task-numbers"><strong>${value.toLocaleString()} <small>/ ${target.toLocaleString()} ${E(chain.unit)}</small></strong>${rewardDisplay(c,`S-${chain.id}-${i+1}`,pending)}</div>${progress(value,target)}<div class="task-tiers">${chain.targets.map((n,k)=>`<span class="${t.completed[`S-${chain.id}-${k+1}`]?'done':''}" title="${n}${E(chain.unit)} · ${money(T().rewards[k])}${T().loot(c,`S-${chain.id}-${k+1}`)?` · ${E(root.EquipmentCatalog?.get(T().loot(c,`S-${chain.id}-${k+1}`))?.name||'')}`:''}">${n.toLocaleString()}</span>`).join('')}</div><footer>${pending.map(id=>rewardButtons(c,id)).join('')}${!all?action('side-go',chain.page==='office'?'返回办公楼层':'前往相关玩法',chain.id):''}${!all?action('track',t.tracked.includes(chain.id)?'取消追踪':'追踪支线',chain.id):''}</footer></article>`;
  }
  function page(){
    const c=root.state?.career;if(!c)return '<section class="panel task-empty">开启生涯后，你的主线与支线会从这里开始。</section>';
    const t=T().sync(c,root.people,root.state),tab=root.state.taskTab||'main',pending=T().pending(c),backfill=T().backfill(c),amount=pending.reduce((s,id)=>s+T().reward(id),0),next=T().recommend(c),metrics=T().metrics(c);
    const chapter=Number.isInteger(root.state.taskChapter)?Math.max(0,Math.min(5,root.state.taskChapter)):next?.chapter??5;
    const filter=root.state.taskFilter||'all';
    const visible=s=>filter==='all'||filter==='pending'&&t.completed[s.id]&&!t.claimed[s.id]||filter==='completed'&&t.completed[s.id];
    let body;
    if(tab==='side'){
      const complete=chain=>chain.targets.every((_,i)=>t.completed[`S-${chain.id}-${i+1}`]);
      const chains=[...T().chains].sort((a,b)=>Number(complete(a))-Number(complete(b)));
      body=`<div class="task-grid" tabindex="0" aria-label="支线任务列表">${chains.map(chain=>sideCard(c,chain)).join('')}</div>`;
    }
    else{
      const selected=T().main.filter(s=>s.chapter===chapter);
      const rank=s=>!t.completed[s.id]?0:t.claimed[s.id]?2:1;
      const content=selected.filter(s=>!s.planned&&visible(s)).sort((a,b)=>rank(a)-rank(b));
      body=`<div class="task-main-layout"><nav class="task-chapters" aria-label="主线章节">${T().chapters.map((name,i)=>{const specs=T().main.filter(s=>s.chapter===i),n=specs.filter(s=>t.completed[s.id]).length;return `<button type="button" class="${chapter===i?'active':''} ${n===specs.length?'chapter-cleared':''}" data-task-action="chapter" data-task-id="${i}" aria-pressed="${chapter===i}">${crest(i)}<span>第 ${['一','二','三','四','五','六'][i]} 章</span><strong>${E(name)}</strong><small>${specs.every(s=>s.planned)?'后续章节筹备中':`${n} / 5 已完成`}</small></button>`;}).join('')}</nav><section class="task-chapter-body"><div class="task-chapter-heading"><h2>${E(T().chapters[chapter])}</h2><span>${selected.every(s=>s.planned)?'即将继续你的长期生涯':'探索可以提前完成，实际成果会自动记录'}</span></div><div class="task-list" tabindex="0" aria-label="当前章节任务列表">${selected.every(s=>s.planned)?`<article class="task-coming panel"><span>后续主线</span><h3>${E(T().chapters[chapter])}</h3><p>${chapter===4?'从团队培养走到导师结对、赛事协作与赛后复盘。':'从新的项目分支走到多项目管理和长期方向选择。'}这章的任务流程正在接入，暂不结算奖励。已开放的玩法和长期支线可以继续推进。</p><ol>${selected.map(s=>`<li><strong>${E(s.title)}</strong><span>${E(s.description)}</span></li>`).join('')}</ol></article>`:content.length?content.map(s=>mainCard(c,s,metrics[T().main.indexOf(s)],next?.id===s.id)).join(''):'<div class="task-empty panel">这个章节没有符合筛选的任务。</div>'}</div></section></div>`;
    }
    return `<div class="tasks-page"><header class="task-header panel"><img class="quest-key-art" src="assets/quest-journal-v1.webp" alt="" aria-hidden="true"><div><span>CAREER JOURNEY / 生涯冒险</span><h1>成长旅程</h1><p>招募伙伴，让你的第一个想法成为真正的产品。</p><div class="quest-journey" aria-label="主线已完成 ${T().main.filter(x=>t.completed[x.id]).length} / 30"><span aria-hidden="true" style="display:contents">${T().chapters.map((_,i)=>`<i class="${T().main.some(x=>x.chapter===i&&t.completed[x.id])?'visited':''}"></i>`).join('')}</span><b>${T().main.filter(x=>t.completed[x.id]).length} / 30 个目标</b></div></div><div class="task-reward-summary"><small>${pending.length} 项奖励待领取${backfill.length?` · ${backfill.length} 件历史物资待补领`:''}</small><strong class="task-summary-cash">${cashDisplay(amount)}</strong>${pending.length?action('claim','领取全部','all','primary'):'<span>完成任务后在这里领取</span>'}${backfill.length?action('backfill','补领历史物资','all'):''}</div></header><div class="task-tabs"><button class="${tab==='main'?'active':''}" data-task-action="tab" data-task-id="main">主线任务</button><button class="${tab==='side'?'active':''}" data-task-action="tab" data-task-id="side">支线任务 <small>8 条长期路线</small></button>${tab==='main'?`<label>显示 <select data-task-filter aria-label="筛选主线任务"><option value="all" ${filter==='all'?'selected':''}>全部任务</option><option value="pending" ${filter==='pending'?'selected':''}>奖励待领取</option><option value="completed" ${filter==='completed'?'selected':''}>已完成记录</option></select></label>`:''}</div>${c.spine?.stage?.status==='进行中'?`<div class="task-deadline">当前阶段：${E(c.spine.stage.name)} · 截止第 ${c.spine.stage.deadlineDay} 个工作日。探索任务没有额外期限，请优先保障阶段交付。</div>`:''}${body}</div>`;
  }
  function save(){root.persistCareer?.();}
  function rewardItems(c,ids){
    return ids.map(id=>{
      const main=T().main.find(s=>s.id===id),match=/^S-([a-z]+)-(\d)$/.exec(id),chain=match&&T().chains.find(s=>s.id===match[1]);
      const feature=({M09:['peer','同事推荐已开放'],M12:['social','小红书招聘已开放'],M15:['hackathon','创新邀请赛已开放'],M21:['mentor','导师结对已开放']})[id];
      const lootId=T().loot(c,id),loot=lootId&&root.EquipmentCatalog?.get(lootId);
      return {id,title:main?.title||chain?.title||'任务奖励',label:main?`主线 · ${T().chapters[main.chapter]}`:`长期支线 · ${chain?.targets[Number(match?.[2])-1]}${chain?.unit}`,amount:T().reward(id),side:!!chain,unlock:feature&&T().can(c,feature[0])?feature[1]:null,loot:loot?{name:loot.name,icon:loot.icon,kind:loot.kind}:null};
    });
  }
  function renderAtPosition(){
    const positions=['.workspace-window[data-workspace="tasks"] .workspace-window-body','.task-list','.task-grid','.task-chapters'].map(selector=>{const el=document.querySelector(selector);return {selector,top:el?.scrollTop||0,left:el?.scrollLeft||0};});
    root.render();
    for(const pos of positions){const el=document.querySelector(pos.selector);if(el){el.scrollTop=pos.top;el.scrollLeft=pos.left;}}
  }
  function openProjects(c){
    if(!c.products?.length){root.state.page='projects';root.render();return;}
    const content=root.Project.tree(c,root.people).map(track=>`<section class="task-project-track"><h3>${E(track.name)}</h3><p>${E(track.desc)}</p>${track.nodes.filter(node=>!node.spec.planned).map(node=>{const active=c.projects.find(pr=>pr.kind===node.id&&!pr.settled);return `<article><div><strong>${E(node.spec.name)}</strong><small>${E(active?'已接取 · 可继续推进':node.lock||`${node.spec.days} 个工作日 · 交付后结算` )}</small></div><button class="${node.lock&&!active?'secondary':'primary'}" data-task-action="branch" data-task-id="${node.id}" ${node.lock&&!active?'disabled':''}>${active?'查看项目':'接取项目'}</button></article>`;}).join('')}</section>`).join('');
    root.modal('探索专项项目',`<div class="task-project-options">${content}</div>`, '',{cls:'task-project-dialog'});
  }
  function go(c,id){
    const spec=T().main.find(s=>s.id===id);if(!spec||spec.planned)throw Error('这项任务尚未开放。');
    if(id==='M26'||id==='M27'){openProjects(c);return;}
    if(['M10','M20','M25','M28','M30'].includes(id)){
      if(id==='M25'&&!Object.keys(c.taskProgress.facts.postMatchReviews||{}).length){root.state.page=Object.keys(c.taskProgress.facts.matches||{}).length?'projects':'hackathon';root.state.hackView='details';root.state.lastGamePage=root.state.page;root.render();save();return;}
      if(id==='M28'&&c.taskProgress.improvement){
        const plan=c.taskProgress.improvement,pr=c.projects.find(x=>x.id===plan.projectId);
        if(pr){c.project=pr;root.state.inspectProjectId=pr.id;root.state.inspectProjectKind=pr.kind;root.state.page='projects';root.state.lastGamePage='projects';root.render();save();root.toast?.('推进并正式验收已选定的改进任务。');return;}
      }
      if(id==='M28'&&!(c.projects||[]).some(pr=>!pr.settled)){openProjects(c);return;}
      const msg=T().meeting(c,({M10:'sync',M20:'comparison',M25:'team',M28:'improvement',M30:'direction'})[id]);
      root.state.page='office';root.state.lastGamePage='office';root.render();root.MeetingUI?.open(msg.id);save();return;
    }
    root.state.page=spec.page;root.state.lastGamePage=spec.page;
    if(spec.page==='projects'){
      const own=(c.projects||[]).filter(pr=>pr.productId===c.product?.id);
      const pr=id==='M17'?own.findLast(pr=>pr.kind==='main'):(['M18','M19'].includes(id)?own.findLast(pr=>pr.kind==='main2'):own.findLast(pr=>!pr.settled))||(c.projects||[]).findLast(pr=>!pr.settled);
      if(pr){c.project=pr;root.state.inspectProjectId=pr.id;root.state.inspectProjectKind=pr.kind;root.state.inspectProductId=c.product?.id;}
    }
    if(id==='M24'){if(root.CombatUI){root.CombatUI.open();return;}root.state.hackView='details';}
    if(spec.page==='orgchart')root.state.companyTab='team';
    if(id==='M05'){
      const m=Object.values(c.memberMeetings||{}).find(x=>x.status!=='completed'&&root.people[x.memberId]?.state==='已入职');
      root.render();if(m)root.MemberWelcomeUI?.open(m.memberId);save();return;
    }
    if(spec.page==='interns'){root.state.channel='all';root.state.filter='全部';root.state.query='';if(id==='M03'||id==='M11'){const p=root.Career.activeCandidates(c,root.people).find(p=>!c.taskProgress.facts.interviews?.[p.id]);if(p)root.state.person=p.id;}}
    root.render();save();
  }
  function mount(){
    const c=root.state?.career;if(!c||root.OnboardingMeeting?.active())return;
    if(root.state.page==='analytics')for(const product of T().products(c))if(product.dailyStats?.length&&(product.voices?.length||product.latestLaunch?.feedback?.length))T().record(c,'analyticsRead',product.id);
    const t=T().sync(c,root.people,root.state);
    if(t.notices.length){const notices=t.notices.splice(0),unlocks=notices.filter(x=>x.startsWith('已解锁'));if(root.GameFeel)root.GameFeel.notice(notices);else root.toast?.(unlocks.length?unlocks.join(' · '):`完成 ${notices.length} 项任务，奖励可在任务页领取`);save();}
    if(root.state.page==='tasks'){
      const chapters=document.querySelector('.task-chapters'),active=chapters?.querySelector('.active');
      if(active){const box=chapters.getBoundingClientRect(),button=active.getBoundingClientRect();
        if(button.right>box.right)chapters.scrollLeft+=button.right-box.right;
        if(button.bottom>box.bottom)chapters.scrollTop+=button.bottom-box.bottom;
      }
    }
    if(root.state.page!=='office')return;
    const ids=t.tracked.length?t.tracked:[T().recommend(c)?.id].filter(Boolean),metrics=T().metrics(c),vals=T().values(c);
    const rows=ids.map(id=>{const main=T().main.find(s=>s.id===id);if(main){if(t.completed[id])return '';const m=metrics[T().main.indexOf(main)];return `<button data-task-action="open" data-task-id="${id}"><span>主线 · ${E(main.title)}</span><b>${Number(m.current.toFixed(1))}/${m.target}</b></button>`;}const side=T().chains.find(s=>s.id===id);if(!side)return '';const target=side.targets.find(n=>vals[id]<n);return target?`<button data-task-action="open" data-task-id="${id}"><span>支线 · ${E(side.title)}</span><b>${vals[id].toLocaleString()}/${target.toLocaleString()}</b></button>`:'';}).join('');
    if(rows){const node=document.createElement('details');node.className='task-office-tracker';node.open=!t.trackerCollapsed;node.innerHTML=`<summary>任务追踪 <span>查看下一步</span></summary>${rows}`;node.addEventListener('toggle',()=>{t.trackerCollapsed=!node.open;save();});document.querySelector('.main')?.append(node);}
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-task-action]');if(!b)return;e.preventDefault();const c=root.state?.career;if(!c)return;
    const a=b.dataset.taskAction,id=b.dataset.taskId;
    try{
      if(a==='claim'){
        const items=rewardItems(c,id==='all'?T().pending(c):[id]),amount=T().claim(c,id);
        save();renderAtPosition();
        if(root.RewardUI)root.RewardUI.show({amount,balance:c.cash,items});else root.toast?.(`任务奖励 ${money(amount)} 已到账`);
        return;
      }
      if(a==='backfill'){
        const ids=id==='all'?T().backfill(c):[id],items=rewardItems(c,ids).map(item=>({...item,amount:0}));
        T().claimBackfill(c,id);save();renderAtPosition();
        if(root.RewardUI)root.RewardUI.show({amount:0,balance:c.cash,items});else root.toast?.(`${ids.length} 件历史物资已入库`);
        return;
      }
      if(a==='tab')root.state.taskTab=id;
      if(a==='chapter'){root.state.taskChapter=Number(id);root.state.taskTab='main';}
      if(a==='track')T().track(c,id);
      if(a==='go'){go(c,id);return;}
      if(a==='project-options'){openProjects(c);return;}
      if(a==='branch'){
        let pr=c.projects.find(pr=>pr.kind===id&&!pr.settled);if(!pr){root.Project.start(c,root.people,id);pr=c.project;}
        c.project=pr;root.state.inspectProjectId=pr.id;root.state.inspectProjectKind=pr.kind;root.state.page='projects';root.state.lastGamePage='projects';document.getElementById('modal')?.close();save();root.render();return;
      }
      if(a==='side-go'){const chain=T().chains.find(x=>x.id===id);root.state.page=chain.page;root.state.lastGamePage=chain.page;if(chain.page==='orgchart')root.state.companyTab='team';if(chain.page==='hackathon')root.state.hackView='details';}
      if(a==='open'){root.state.page='tasks';root.state.lastGamePage='tasks';const spec=T().main.find(x=>x.id===id);root.state.taskTab=spec?'main':'side';if(spec)root.state.taskChapter=spec.chapter;}
      save();if(a==='track')renderAtPosition();else root.render();
    }catch(error){root.toast?.(error.message);}
  });
  document.addEventListener('change',e=>{if(e.target.matches?.('[data-task-filter]')){root.state.taskFilter=e.target.value;root.render();save();}});
  root.TasksUI={page,mount,go};
})(window);
