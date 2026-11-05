function projectHelp(detail){
  return `<span class="project-help" tabindex="0" role="note" aria-label="说明：${esc(detail)}" title="${esc(detail)}">?<span class="project-help-text">${esc(detail)}</span></span>`;
}
function projectButton(label, action, id, disabled = false, cls = 'secondary'){
  return `<button class="${cls}" data-action="project-${action}" data-task-id="${id}" ${disabled ? 'disabled' : ''}>${label}</button>`;
}

function memberGrowth(p){
  if(p.state !== '已入职') return '';
  Project.ensure(state.career, people);
  const d = p.development, t = Project.activeTask(state.career, p.id), level=Project.levelStatus(p);
  const ca = Project.average(p.archetype.realAbilities);
  const pa = Project.average(d.caps || p.archetype.realAbilities);

  let taskHtml = '';
  if(t){
    const sc = Math.round(Project.score(p, t));
    const isLow = sc < 45;
    const isGood = sc >= 60;
    const cls = isLow ? 'warn' : isGood ? 'good' : 'mid';
    taskHtml = `<div class="growth-line"><span>📌 ${esc(t.name)} · <b class="score-${cls}">${sc}分</b>${isLow ? '<em class="reassign-hint">建议调岗</em>' : ''}</span><button class="growth-action-btn secondary" data-action="career-reassign-open" data-id="${p.id}">调岗</button></div>`;
  } else {
    taskHtml = `<div class="growth-line"><span class="growth-idle">📌 空闲待分配</span><button class="growth-action-btn primary" data-action="career-reassign-open" data-id="${p.id}">上岗</button></div>`;
  }

  let mentorHtml = '';
  if(p.mindset?.mentorId != null){
    const mentor = people[p.mindset.mentorId];
    mentorHtml = `<div class="growth-line"><span>🎓 导师：<b>${esc(mentor?.name || '已离职')}</b></span><button class="growth-action-btn soft" data-action="career-mentor-open" data-id="${p.id}" title="更换或解除导师">更换</button></div>`;
  } else {
    const menteeNames = (p.mindset?.mentees || []).map(id => people[id]?.name).filter(Boolean);
    if(menteeNames.length){
      mentorHtml = `<div class="growth-line"><span class="growth-mentoring" title="当前带教：${esc(menteeNames.join('、'))}">🎓 带教: <b>${esc(menteeNames.join('、'))}</b></span><button class="growth-action-btn soft" data-action="career-mentor-open" data-id="${p.id}">安排导师</button></div>`;
    } else {
      mentorHtml = `<div class="growth-line"><span class="growth-no-mentor">🎓 未安排导师</span><button class="growth-action-btn soft" data-action="career-mentor-open" data-id="${p.id}">+ 安排导师</button></div>`;
    }
  }

  return `<div class="growth-compact">
    <div class="growth-head-row">
      <strong>Lv.${level.level} · CA ${ca} <small>/ PA ${pa}</small></strong>
      <button class="growth-action-btn secondary" data-action="project-growth" data-id="${p.id}">培养档案</button>
    </div>
    <div class="growth-level-progress"><small>${level.capped?'能力已达潜力上限':`等级经验 ${level.xp.toFixed(1)} / ${level.threshold}`}</small><div class="project-meter"><i style="width:${level.capped?100:Math.min(100,level.xp/level.threshold*100)}%"></i></div></div>
    ${taskHtml}
    ${mentorHtml}
  </div>`;
}

function showGrowth(p){
  const c = state.career;
  Project.ensure(c, people);
  if(!p || p.state !== '已入职') throw Error('入职后查看培养档案。');
  const d = p.development, t = Project.activeTask(c, p.id), level=Project.levelStatus(p);
  modal(
    `${p.name} · 培养档案`,
    `<section class="growth-skill"><strong>Lv.${level.level} · ${level.capped?'能力已达潜力上限':`等级经验 ${level.xp.toFixed(1)} / ${level.threshold}`}</strong><div class="project-meter"><i style="width:${level.capped?100:Math.min(100,level.xp/level.threshold*100)}%"></i></div><small>指导、实践和导师带教积累等级经验，升级时按培养方向分配最多 4 点能力，不超过潜力上限。</small></section><p>CA ${Project.average(p.archetype.realAbilities)} / PA ${Project.average(d.caps)} · 初始 CA ${Project.average(d.initial)}</p>` +
    Object.entries(Project.skills).map(([k, label]) => `
      <div class="growth-skill">
        <strong>${label} ${p.archetype.realAbilities[k]} / ${d.caps[k]}</strong>
        <div class="project-meter"><i style="width:${p.archetype.realAbilities[k]}%"></i></div>
        <small>${p.archetype.realAbilities[k] === d.caps[k] ? '已达该项潜力上限' : '升级时按累计培养方向分配能力点'}</small>
      </div>
    `).join('') +
    `<p>当前任务：${t ? esc(t.name) + ' · ' + esc(t.status) : '空闲'}</p><h3>能力提升记录</h3>` +
    (d.log.length ? d.log.map(x => `<p>第 ${x.day} 天 · ${esc(x.text)}</p>`).join('') : '<p>还未获得能力加点。积累实践经验后，会在这里记录提升。</p>'),
    t?.status === '进行中'
      ? `<button class="primary" data-action="project-guide" data-id="${p.id}" ${d.guidedDay === c.day ? 'disabled' : ''}>${d.guidedDay === c.day ? '今天已指导' : '专业指导 · 30分钟'}</button>`
      : ''
  );
}

// 直属产品团队席位：跨部门专业资源在任务卡的协作面板中单独申请。
function openAssignModal(taskId, seatId){
  const c=state.career; Project.ensure(c,people);
  const t=Project.task(c,taskId);
  const members=people.filter(p=>p.state==='已入职'&&!p.orgEmployee).sort((a,b)=>Project.score(b,t)-Project.score(a,t));
  const row=(p,isPlayer=false)=>{
    const id=isPlayer?'player':p.id;
    const current=t.seats?.some(s=>s.assignee===id);
    const active=Project.activeTask(c,id);
    const disabled=current;
    const name=isPlayer?(c.player?.name||state.playerName||'你'):p.name;
    const score=isPlayer?null:Math.round(Project.score(p,t));
    const status=current?'已在本任务':active?'正在负责 '+active.name:'空闲，可安排';
    return `<article class="assign-person ${current?'is-current':''}">
      ${avatar(isPlayer?{isPlayer:true,gender:c.player?.gender||state.setup?.gender||'男'}:p,'assign-portrait')}
      <div class="assign-info"><div class="assign-name"><strong>${esc(name)}</strong><span>${isPlayer?'产品负责人':'产品团队成员'}</span></div>
      <p>${isPlayer?'亲自参与，按模拟分钟持续推进':esc(p.school)+' · '+esc(p.major)}</p>
      <div class="assign-facts">${isPlayer?'<span>独占时约 25 / 90分钟</span><span>质量 88+</span>':`<span>CA <b>${Project.average(p.archetype.realAbilities)}</b></span><span>PA ${Project.average(p.development.caps)}</span>${p.mindset?.slacking?'<span class="assign-warning">今日产出降低</span>':''}`}</div>
      <small class="assign-status ${current?'current':active?'busy':'free'}">${esc(status)}</small></div>
      <div class="assign-match">${isPlayer?'<strong>PM</strong>':`<strong>${score}<span>分</span></strong>`}<small>${isPlayer?'产品判断':'任务匹配'}</small></div>
      <button class="assign-confirm" data-action="project-assign-seat" data-task-id="${taskId}" data-seat-id="${seatId}" data-target="${id}" ${disabled?'disabled':''}>${current?'已安排':active?'并行安排':'指派'}${disabled?'':'<small>不额外扣时</small>'}</button>
    </article>`;
  };
  modal('','','',{cls:'assign-modal-dialog',customContent:`<div class="assign-shell">
    <header class="assign-header"><div><span class="assign-eyebrow">产品团队席位 ${String(seatId).padStart(2,'0')}</span><h2>${esc(t.name)}</h2><p>这里只安排你直接带领的产品团队。研发、设计、数据、测试与运营需在任务卡中另行申请协作。</p></div><button class="assign-close" data-action="close" aria-label="关闭指派窗口">×</button></header>
    <div class="assign-scroll"><div class="assign-section-title"><h3>亲自参与</h3><span>可并行，按任务数分摊速度</span></div>${row(null,true)}
    <div class="assign-section-title"><h3>产品团队 <span>${members.length}</span></h3><span>按任务匹配度排序</span></div>
    <div class="assign-list">${members.length?members.map(p=>row(p)).join(''):'<div class="assign-empty">暂无已入职的实习生，可先安排自己或前往招聘。</div>'}</div></div>
    <footer class="assign-footer"><span>安排新任务保留原任务，并行任务共享该成员的工作时间。</span><button class="secondary" data-action="close">取消</button></footer></div>`});
}

function battleDeltaText(total){
  const items=[];
  if(total.effort)items.push(`后续工作量 ${total.effort>0?'+':''}${total.effort}`);
  if(total.quality)items.push(`质量修正 ${total.quality>0?'+':''}${total.quality}`);
  if(total.trust)items.push(`上级信任 ${total.trust>0?'+':''}${total.trust}`);
  if(total.pressure)items.push(`压力 ${total.pressure>0?'+':''}${total.pressure}`);
  if(total.relation)items.push(`研发协作 ${total.relation>0?'+':''}${total.relation}`);
  if(total.morale)items.push(`参会成员士气 ${total.morale>0?'+':''}${total.morale}`);
  return items.join(' · ')||'未产生额外修正';
}

function battleGateCard(c,pr){
  if(pr.kind!=='main')return '';
  const b=Battle.ensure(c,pr),ready=Battle.prereqsDone(pr);
  if(b.status==='已解决')return `<section class="battle-gate is-done">
    <div class="battle-gate-icon">✓</div><div class="battle-gate-copy"><span>研发评审已通过</span><strong>方案已与研发对齐，可以进入需求文档与原型</strong><small>${esc(battleDeltaText(b.total))}</small></div>
    <button class="secondary" data-meeting="open-battle" data-project-id="${esc(pr.id)}">查看评审纪要 →</button><div class="battle-gate-score"><b>${b.results.length?Math.round(b.results.reduce((s,x)=>s+x.score,0)/b.results.length):'—'}</b><small>评审表现 · 研发关系 ${Math.round(c.spine?.rdRelation??60)}</small></div>
  </section>`;
  if(!ready)return `<section class="battle-gate is-locked">
    <div class="battle-gate-icon">◇</div><div class="battle-gate-copy"><span>阶段节点 · 研发评审</span><strong>完成调研与竞品分析后解锁</strong><small>与研发对齐方案，再进入原型设计。</small></div>
  </section>`;
  const round=Battle.current(c,pr);
  return `<section class="battle-gate is-ready">
    <div class="battle-gate-icon">⚔</div><div class="battle-gate-copy"><span>主线关卡 · ${esc(round.step)}</span><strong>${b.status==='进行中'?'评审仍在继续':'研发负责人发起方案评审'}</strong><small>${esc(round.title)}尚未解决，需求文档与原型暂时锁定。</small></div>
    <button class="primary battle-enter" data-action="project-open-battle">${b.status==='进行中'?'继续评审':'进入会议'} →</button>
  </section>`;
}

function openBattleModal(){
  const c=state.career;Project.ensure(c,people);
  const pr=Project.findProject(c,'main',c.product?.id);
  MeetingUI.openBattle(pr.id);
}

function openBattleReadyModal(pr){
  const battle=Battle.ensure(state.career,pr);
  if(!battle||battle.status==='已解决')return;
  battle.invited=true;
  MeetingUI.openBattle(pr.id,'invite');
}

function openStageReview(){
  const c=state.career;Spine.ensure(c,people);
  const review=c.spine?.stage?.review;
  if(!review?.pending)throw Error('当前没有待处理的阶段结算。');
  const labels={quality:'主线质量',time:'交付时效',trust:'上级信任',rd:'研发协作',team:'团队稳定',growth:'人才成长'};
  const caps={quality:25,time:20,trust:15,rd:10,team:15,growth:15};
  const remaining=Math.max(0,review.rewardSlots-review.chosen.length);
  const launch=c.product?.latestLaunch,needsIteration=c.spine.stage.index===1&&launch&&!c.product?.iteration;
  modal('','','',{cls:'stage-review-dialog',customContent:`<div class="stage-review-shell grade-${review.grade}">
    <header class="stage-review-head"><div><span>PERFORMANCE REVIEW · 上线复盘</span><h2>${esc(review.projectName||c.spine.stage.name)}</h2><p>先确认本阶段成绩，再单独制定改进路线与领取奖励</p></div><div class="stage-review-head-actions"><div class="stage-grade"><b>${review.grade}</b><small>${review.score} 分</small></div><button class="assign-close" data-action="close" aria-label="关闭结算">×</button></div></header>
    <div class="stage-review-body"><div class="stage-score-grid">${Object.entries(review.breakdown).map(([k,v])=>`<div><span>${labels[k]}</span><strong>${v}</strong><small>/ ${caps[k]}</small></div>`).join('')}</div>
    <div class="stage-review-summary"><span>交付质量 <b>${review.quality??'—'}</b></span><span>延期 <b>${review.late||0} 天</b></span><span>在职 <b>${review.retained??people.filter(p=>p.state==='已入职').length} 人</b></span><span>团队成长 <b>+${review.growth||0} CA</b></span>${review.rank?`<span>当前职级 <b>${esc(review.rank)}</b></span>`:''}</div>
    <div class="stage-bonus"><strong>评级奖励</strong><span>${review.recoveryPassed?'整改验收通过 · 不追加奖金':review.grade==='S'?'奖金 ¥3,000 · 信任 +6 · 任选两项资源':review.grade==='A'?'奖金 ¥1,800 · 信任 +3 · 任选一项资源':review.grade==='B'?'奖金 ¥800 · 正常进入下一阶段':'无奖金 · 必须完成整改项目'}</span></div>
    <div class="stage-review-next"><div><span>NEXT · 独立决策环节</span><strong>${needsIteration?'制定 V1.0 改进路线':'领取阶段奖励'}</strong><small>${needsIteration?'把上线反馈转化成下一阶段唯一主线，选择后不可更改。':remaining?`本次还可领取 ${remaining} 项长期资源。`:'确认本阶段结果并进入下一阶段。'}</small></div><button class="primary" data-action="project-stage-next">继续处理 →</button></div>
    <p class="stage-review-note">关闭窗口后，可从项目页的阶段结算提示重新打开。</p></div></div>`});
}

function openStageIteration(){
  const c=state.career,review=c.spine?.stage?.review,launch=c.product?.latestLaunch;
  if(!review?.pending)throw Error('当前没有待处理的阶段结算。');
  if(!launch||c.product?.iteration){openStageRewards();return;}
  const cards=Object.entries(Project.ITERATION_OPTIONS).map(([id,x])=>`<button data-action="project-iteration-select" data-iteration="${id}"><strong>${esc(x.name)}</strong><small>${esc(x.desc)}</small><span>确定为 V1.0 唯一主线 →</span></button>`).join('');
  modal('','','',{cls:'stage-review-dialog stage-decision-dialog',customContent:`<div class="stage-review-shell stage-decision-shell"><header class="stage-review-head"><div><span>PRODUCT DECISION · 独立决策</span><h2>选择下一阶段改进路线</h2><p>来自首轮用户反馈的产品判断，只能选择一个方向</p></div><button class="assign-close" data-action="close" aria-label="关闭">×</button></header><div class="stage-review-body"><section class="iteration-review standalone"><header><span>V1.0 IMPROVEMENT ROUTE</span><h3>${esc(launch.diagnosis.title)}</h3><p>${esc(launch.diagnosis.detail)} 你的选择将直接改写正式版的交付任务与指标目标。</p></header><div>${cards}</div></section><p class="stage-review-note">路线确认后不可更改；完成选择后将单独进入奖励领取窗口。</p></div></div>`});
}

function openStageRewards(){
  const c=state.career,review=c.spine?.stage?.review;
  if(!review?.pending)throw Error('当前没有待处理的阶段结算。');
  const remaining=Math.max(0,review.rewardSlots-review.chosen.length);
  const nextLabel=review.recoveryPassed?(review.recoveryStage===1?'通过整改 · 进入第二阶段':'通过整改 · 完成当前版本'):c.spine.stage.index===2?'完成当前版本':review.grade==='C'?'进入 5 天整改期':'确认并进入第二阶段';
  const rewardArea=remaining?`<div class="stage-reward-grid standalone">${Object.entries(Spine.STAGE_REWARDS).map(([id,x])=>`<button class="stage-reward ${review.chosen.includes(id)?'chosen':''}" data-action="project-stage-reward" data-reward="${id}" ${review.chosen.includes(id)?'disabled':''}><strong>${esc(x.name)}</strong><small>${esc(x.desc)}</small><span>${review.chosen.includes(id)?'已领取':'领取此项 →'}</span></button>`).join('')}</div>`:`<button class="primary stage-continue" data-action="project-stage-reward" data-reward="continue">${nextLabel} →</button>`;
  const chosen=c.product?.iteration?`<section class="iteration-chosen"><span>已确定的 V1.0 改进主线</span><strong>${esc(c.product.iteration.name)}</strong><small>${esc(c.product.iteration.desc)}</small></section>`:'';
  modal('','','',{cls:'stage-review-dialog stage-reward-dialog',customContent:`<div class="stage-review-shell stage-reward-shell grade-${review.grade}"><header class="stage-review-head"><div><span>LONG-TERM REWARD · 独立奖励</span><h2>${remaining?`领取 ${remaining} 项阶段资源`:'确认阶段推进'}</h2><p>奖励永久写入当前存档，并影响后续团队经营</p></div><div class="stage-review-head-actions"><div class="stage-grade"><b>${review.grade}</b><small>${review.score} 分</small></div><button class="assign-close" data-action="close" aria-label="关闭">×</button></div></header><div class="stage-review-body">${chosen}${rewardArea}<p class="stage-review-note">${remaining?'请完成本次资源领取，避免错过上线成果带来的长期收益。':'资源领取已完成，确认后进入下一阶段。'}</p></div></div>`});
}

function openPendingStageStep(){
  const c=state.career,review=c.spine?.stage?.review;
  if(!review?.summarySeen){openStageReview();return;}
  const needsIteration=c.spine.stage.index===1&&c.product?.latestLaunch&&!c.product?.iteration;
  if(needsIteration)openStageIteration();else openStageRewards();
}

function handleProjectAction(a, d){
  if(!a.startsWith('project-')) return false;
  try{
    const c = state.career;
    if(!c) throw Error('请先开始游戏。');
    Project.ensure(c, people);

    if(a === 'project-open-product-composer'){
      openProductComposer(c);return true;
    }
    if(a === 'project-new-locked'){
      toast('当前 MVP 项目已经结项，但产品还需完成阶段复盘与 V1.0 正式上线，之后即可新建产品项目。');return true;
    }
    if(a === 'project-product-select'){
      const options=Project.PRODUCT_CHOICES?.[d.productField];
      if(!Array.isArray(options)||!options.some(x=>x.id===d.productValue))throw Error('无效的产品配置。');
      const draft=state.productDraft||{};
      draft[d.productField]=d.productValue;state.productDraft=draft;
      openProductComposer(c);return true;
    }
    if(a === 'project-product-create'){
      const draft={...(state.productDraft||{})};
      draft.name=document.getElementById('product-name-input')?.value||draft.name;
      const product=Project.createProduct(c,people,draft);
      state.productDraft=null;state.projectPoolFilter='active';state.inspectProductId=product.id;state.inspectProjectKind='main';state.inspectProjectId=c.project?.id;
      document.getElementById('modal')?.close();persistCareer();render();toast(`「${product.name}」已立项：下一步是用需求评审守住 MVP 范围。`);return true;
    }
    if(a === 'project-iteration-select'){
      const iteration=Project.chooseIteration(c,d.iteration);
      persistCareer();openStageRewards();toast(`已确定 V1.0 主线：${iteration.name}。接下来领取阶段奖励。`);return true;
    }
    if(a === 'project-launch-close'){
      const report=c.product?.latestLaunch;if(report)report.seen=true;
      state.launchReveal=null;
      document.getElementById('modal')?.close();render();persistCareer();
      if(c.spine?.stage?.review?.pending)openStageReview();
      return true;
    }
    if(a === 'project-launch-skip'){
      const report=c.product?.latestLaunch;
      if(!report) throw Error('暂时没有可揭晓的上线数据。');
      const reveal=getLaunchReveal(report,c.product);
      reveal.step=5;reveal.done=true;reveal.token++;
      openProductLaunch(report,c.product);
      return true;
    }

    if(a === 'project-growth'){
      showGrowth(people[+d.id]);
      return true;
    }
    if(a === 'project-pool-filter'){
      state.projectPoolFilter = d.poolfilter;
      render();
      return true;
    }
    if(a === 'project-inspect'){
      const selected = c.projects.find(p => p.id === d.projectId)
        ||Project.findProject(c,d.kind,state.inspectProductId||c.product?.id);
      state.inspectProjectKind = selected?.kind||d.kind;
      state.inspectProjectId = selected?.id||null;
      if(selected) c.project = selected;
      const projectPanel=document.querySelector('.project-main-panel');
      if(projectPanel)projectPanel.scrollTop=0;
      render();
      return true;
    }
    if(a === 'project-product-inspect'){
      const product=(c.products||[]).find(p=>p.id===d.productId);
      if(!product)throw Error('产品项目不存在。');
      state.inspectProductId=product.id;
      const owned=Project.projectsForProduct(c,product.id);
      const selected=owned.filter(p=>!p.settled).at(-1)||owned.at(-1);
      if(selected){c.project=selected;state.inspectProjectId=selected.id;state.inspectProjectKind=selected.kind;}
      const projectPanel=document.querySelector('.project-main-panel');
      if(projectPanel)projectPanel.scrollTop=0;
      render();return true;
    }
    if(a === 'project-open-assign-modal'){
      openAssignModal(d.taskId, d.seatId);
      return true;
    }
    if(a === 'project-open-battle'){
      openBattleModal();
      return true;
    }
    if(a === 'project-battle-resolve'){
      const helperId=document.getElementById('battle-helper')?.value||'';
      Battle.resolve(c,people,d.strategy,helperId);
      persistCareer();
      MeetingUI.openBattle(Project.findProject(c,'main',c.product?.id).id,'result');
      return true;
    }
    if(a === 'project-stage-review'){
      openPendingStageStep();
      return true;
    }
    if(a === 'project-stage-next'){
      c.spine.stage.review.summarySeen=true;persistCareer();
      const needsIteration=c.spine.stage.index===1&&c.product?.latestLaunch&&!c.product?.iteration;
      if(needsIteration)openStageIteration();else openStageRewards();
      return true;
    }
    if(a === 'project-stage-reward'){
      const outcome=Spine.chooseStageReward(c,people,d.reward);
      state.inspectProjectKind=c.project?.kind||'main';
      persistCareer();
      render();
      if(!outcome.done){
        if(outcome.requiresIteration)openStageIteration();else openStageRewards();
        toast(outcome.requiresIteration?'请先选择 V1.0 的改进主线。':`资源已领取，还可选择 ${outcome.remaining} 项。`);
      }else{
        toast(outcome.next==='recovery'?'已进入 5 天整改期。':outcome.next==='stage2'?'第二阶段主线已经启动。':'当前版本主线已完成。');
      }
      return true;
    }
    if(a === 'project-assign-seat'){
      Project.assignSeat(c, people, d.taskId, d.seatId, d.target);
      document.getElementById('modal')?.close();
      render();
      persistCareer();
      toast(d.target === 'player' ? '你已亲自入座该席位，每天将全力推进！' : '成员已成功指派至席位！');
      return true;
    }
    if(a === 'project-unassign-seat'){
      Project.unassignSeat(c, people, d.taskId, d.seatId);
      render();
      persistCareer();
      toast('已解除该席位人员指派。');
      return true;
    }
    if(a === 'project-unlock-seat'){
      Project.unlockSeat(c, d.taskId, d.seatId);
      render();
      persistCareer();
      toast('已消耗 不额外扣时解锁产品团队席位！');
      return true;
    }
    if(a === 'project-request-collab'){
      const task=Project.task(c,d.taskId),message=Project.requestCollaboration(c,task,d.family);
      render();persistCareer();toast(message);
      return true;
    }
    if(a === 'project-escalate-collab'){
      const task=Project.task(c,d.taskId),message=Project.escalateCollaboration(c,task,d.family);
      render();persistCareer();toast(message);
      return true;
    }

    let message = '已更新项目安排。',battleJustReady=null,deliveryResult=null;
    if(a === 'project-start'){
      Project.start(c, people, d.taskId);
      state.inspectProjectKind = d.taskId;
      state.inspectProjectId=c.project.id;
      message = `成功接取支线「${Project.catalog[d.taskId]?.name || ''}」！请在右侧安排席位。`;
    }else if(a === 'project-select'){
      const selected = c.projects.find(p=>p.id===d.projectId)||Project.findProject(c,d.taskId,c.product?.id);
      if(!selected) throw Error('项目尚未接取。');
      c.project = selected;
      state.inspectProjectKind = d.taskId;
      state.inspectProjectId = selected.id;
    }else if(a === 'project-self'){
      Project.self(c, d.taskId);
      message = '已安排亲自写方案，随工作时间完成后获得产出。';
    }else if(a === 'project-guide'){
      Project.guide(c, people, +d.id);
      message = '已安排专业指导，完成后结算成长。';
    }else if(a === 'project-check'){
      WorkActivities.start(c,'check',{taskId:d.taskId,projectId:c.project.id,title:'深入检查 · '+Project.task(c,d.taskId).name});message='已安排深入检查，完成后可查看质量。';
    }else if(a === 'project-review'){
      const before=window.OutcomeUI?.snapshot(c,people);
      message = Project.review(c, people, d.taskId);
      const reviewed=Project.task(c,d.taskId);
      if(before&&reviewed.status==='已验收')deliveryResult=OutcomeUI.delivery(c,people,before,reviewed);
      const pr=c.project,battle=pr?.kind==='main'?Battle.ensure(c,pr):null;
      if(battle&&Battle.ready(c,pr)&&!battle.invited)battleJustReady=pr;
    }else if(a === 'project-finish'){
      const before=window.OutcomeUI?.snapshot(c,people);
      message = Project.finish(c, people);
      if(before)deliveryResult=OutcomeUI.delivery(c,people,before,null);
      if(deliveryResult){
        document.getElementById('modal')?.close();render();persistCareer();
        const project=c.project,product=(c.products||[]).find(p=>p.id===project.productId)||c.product;
        OutcomeUI.show(deliveryResult,()=>{
          if(project.launch)startProductLaunchReveal(project.launch,product);
          else if(c.spine?.stage?.review?.pending)openStageReview();
        });return true;
      }
      if(c.project?.launch){
        document.getElementById('modal')?.close();render();persistCareer();
        startProductLaunchReveal(c.project.launch,c.product);toast(message);return true;
      }
      if(c.spine?.stage?.review?.pending){
        document.getElementById('modal')?.close();
        render();
        persistCareer();
        openStageReview();
        toast(message);
        return true;
      }
    }

    document.getElementById('modal')?.close();
    render();
    persistCareer();
    if(deliveryResult){OutcomeUI.show(deliveryResult,()=>{if(battleJustReady){openBattleReadyModal(battleJustReady);persistCareer();}});return true;}
    toast(message);
    if(battleJustReady){openBattleReadyModal(battleJustReady);persistCareer();}
  }catch(error){
    toast(error.message);
  }
  return true;
}

function productDraft(c){
  const d=state.productDraft||{};
  const choices=Project.PRODUCT_CHOICES;
  const category=d.category||choices.categories[0].id;
  const topics=choices.topics?.[category]||[];
  return {
    name:d.name||'',
    category,
    topic:topics.some(x=>x.id===d.topic)?d.topic:topics[0]?.id||'',
    audience:d.audience||choices.audiences[0].id,
    job:d.job||choices.jobs[0].id,
    scope:d.scope||choices.scopes[0].id
  };
}
function productComposerPage(c){
  const choices=Project.PRODUCT_CHOICES,d=productDraft(c),selected=(list,id)=>list.find(x=>x.id===id)||list[0];
  state.productDraft=d;
  const field=(key,title,sub,list,renderCard=x=>`<strong>${esc(x.name)}</strong><small>${esc(x.desc||x.need||x.value||x.risk||'')}</small>`)=>`<section class="product-compose-section"><header><span>${key==='category'?'01':key==='audience'?'02':key==='job'?'03':'04'}</span><div><h2>${title}</h2><p>${sub}</p></div></header><div class="product-choice-grid">${list.map(x=>`<button class="product-choice ${d[key]===x.id?'selected':''}" data-action="project-product-select" data-product-field="${key}" data-product-value="${x.id}">${renderCard(x)}${d[key]===x.id?'<i>✓</i>':''}</button>`).join('')}</div></section>`;
  const category=selected(choices.categories,d.category),audience=selected(choices.audiences,d.audience),job=selected(choices.jobs,d.job),scope=selected(choices.scopes,d.scope);
  return `<div class="product-composer-page"><div class="product-compose-hero"><span>YOUR FIRST PRODUCT</span><h1>定义你要上线的产品</h1><p>公司需要一个能被真实用户使用的 AI 产品。先定义问题与 MVP，再让需求评审、团队交付和用户反馈为你的判断负责。</p></div><div class="product-compose-layout"><div>${field('category','选择产品方向','方向决定增长逻辑与上线规模。',choices.categories)}${field('audience','明确第一批用户','不要服务所有人，先找到最愿意留下的那群人。',choices.audiences)}${field('job','锁定核心任务','用户愿意打开产品，是为了完成一件具体的事。',choices.jobs)}${field('scope','决定 MVP 范围','范围决定交付速度、体验稳定性和后续口碑。',choices.scopes)}</div><aside class="product-brief panel"><span>PRODUCT BRIEF</span><label for="product-name-input">产品名称</label><input id="product-name-input" maxlength="18" value="${esc(d.name)}" placeholder="例如：FollowUp"><div class="product-brief-name">${esc(d.name||'未命名产品')}</div><dl><div><dt>赛道</dt><dd>${esc(category.name)}</dd></div><div><dt>用户</dt><dd>${esc(audience.name)}</dd></div><div><dt>核心任务</dt><dd>${esc(job.name)}</dd></div><div><dt>MVP</dt><dd>${esc(scope.name)}</dd></div></dl><p>为 <b>${esc(audience.name)}</b> 提供一个围绕<b>${esc(job.name)}</b>的 ${esc(category.name)}，先以「${esc(scope.name)}」上线验证价值。</p><button class="primary" data-action="project-product-create">确认立项，进入需求评审 →</button><small>立项后将进入现有项目看板；你的选择会影响上线指标与用户反馈。</small></aside></div></div>`;
}
function productSelectComposer(c){
  const choices=Project.PRODUCT_CHOICES,d=productDraft(c),pick=(list,id)=>list.find(x=>x.id===id)||list[0];
  state.productDraft=d;
  const category=pick(choices.categories,d.category),topic=pick(choices.topics[d.category]||[],d.topic),audience=pick(choices.audiences,d.audience),job=pick(choices.jobs,d.job),scope=pick(choices.scopes,d.scope);
  const select=(label,field,list,value,help='')=>`<label class="product-select-field"><span>${label}</span><select data-product-field="${field}">${list.map(x=>`<option value="${x.id}" ${x.id===value?'selected':''}>${esc(x.name)}</option>`).join('')}</select>${help?`<small>${esc(help)}</small>`:''}</label>`;
  const first=!(c.products||[]).length;
  return `<div class="product-select-composer"><div class="product-select-intro"><span>${first?'YOUR FIRST PRODUCT':'NEW PRODUCT'}</span><h1>${first?'从一个具体产品开始':'创建下一个产品项目'}</h1><p>先确定赛道与具体选题，再定义第一批用户、核心任务和 MVP 范围。</p></div><div class="product-select-layout"><section class="product-select-form"><div class="product-select-grid">${select('一级方向','category',choices.categories,d.category,category.desc)}${select('具体选题','topic',choices.topics[d.category]||[],d.topic,topic?.desc||'请先选择产品方向')}${select('第一批用户','audience',choices.audiences,d.audience,audience.need)}${select('核心任务','job',choices.jobs,d.job,job.value)}${select('MVP 范围','scope',choices.scopes,d.scope,scope.risk)}</div></section><aside class="product-brief panel"><span>PRODUCT BRIEF</span><label for="product-name-input">产品名称</label><input id="product-name-input" maxlength="18" value="${esc(d.name)}" placeholder="例如：展语、剧场、星途"><div class="product-brief-name">${esc(d.name||topic?.name||'未命名产品')}</div><dl><div><dt>方向</dt><dd>${esc(category.name)}</dd></div><div><dt>选题</dt><dd>${esc(topic?.name||'—')}</dd></div><div><dt>用户</dt><dd>${esc(audience.name)}</dd></div><div><dt>核心任务</dt><dd>${esc(job.name)}</dd></div><div><dt>MVP</dt><dd>${esc(scope.name)}</dd></div></dl><p>为 <b>${esc(audience.name)}</b> 做一款「<b>${esc(topic?.name||'产品')}</b>」，先以「${esc(scope.name)}」验证 <b>${esc(job.name)}</b> 的真实价值。</p><button class="primary" data-action="project-product-create">确认立项，进入需求评审 →</button></aside></div></div>`;
}
function updateProductDraft(field,value){
  const draft=productDraft(state.career);
  if(field==='category'){
    draft.category=value;
    draft.topic=(Project.PRODUCT_CHOICES.topics?.[value]||[])[0]?.id||'';
  }else draft[field]=value;
  state.productDraft=draft;
  openProductComposer(state.career);
}
if(typeof window!=='undefined')window.ProductComposer={updateProductDraft};
function productWorkspaceEmpty(){
  return `<div class="product-workspace-empty panel"><span>PRODUCT PORTFOLIO</span><h1>还没有正在负责的产品</h1><p>从一个明确的用户问题开始，主动创建产品项目；定义它的方向、用户、核心任务和 MVP，再进入需求评审。</p><button class="primary" data-action="project-open-product-composer">＋ 新建产品项目</button><small>首个项目将作为你的阶段主线，完成后可继续根据用户反馈推进 V1.0。</small></div>`;
}
function openProductComposer(c){
  modal('','', '',{cls:'product-create-dialog',customContent:`<div class="product-create-shell"><header><div><span>NEW PRODUCT PROJECT</span><h2>创建产品项目</h2><p>定义第一版要为谁解决什么问题；之后可在需求评审中继续收敛范围。</p></div><button class="assign-close" data-action="close" aria-label="关闭创建项目">×</button></header>${productSelectComposer(c)}</div>`});
}
function launchRevealKey(report,product){return [product?.name,report.day,report.version,report.users,report.satisfaction].join('|');}
function getLaunchReveal(report,product){
  const key=launchRevealKey(report,product),current=state.launchReveal;
  if(!current||current.key!==key)state.launchReveal={key,step:0,done:false,token:(current?.token||0)+1};
  return state.launchReveal;
}
function startProductLaunchReveal(report,product){
  const reveal=getLaunchReveal(report,product);
  reveal.step=0;reveal.done=false;reveal.token++;
  openProductLaunch(report,product);
  const token=reveal.token;
  const values=[report.users,report.activation,report.retention,report.satisfaction];
  const valid=()=>state.launchReveal===reveal&&reveal.token===token&&!reveal.done&&document.getElementById('modal')?.open&&document.querySelector('.product-launch');
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const advance=()=>{
    if(!valid())return;
    const index=reveal.step;
    if(index>=4){reveal.step=5;reveal.done=true;openProductLaunch(report,product);return;}
    const card=document.querySelector(`[data-launch-metric="${index}"]`);
    const number=card?.querySelector('[data-launch-number]');
    if(!card||!number)return;
    card.classList.remove('is-pending');card.classList.add('is-counting');
    const target=Math.max(0,Math.round(Number(values[index])||0));
    const visual=document.querySelector(`[data-launch-visual="${index}"]`);
    const status=document.querySelector('.launch-status');
    if(status)status.innerHTML=`<i></i>正在揭晓 ${index+1} / 4`;
    let started;
    const frame=now=>{
      if(!valid())return;
      started??=now;
      const progress=reduced?1:Math.min(1,(now-started)/1450);
      const amount=Math.floor(target*(1-Math.pow(1-progress,3)));
      number.textContent=amount.toLocaleString();
      if(visual){
        visual.style.setProperty('--launch-rate',`${Math.max(0,Math.min(100,amount))}%`);
        visual.classList.add('has-data');
        visual.querySelector('[data-launch-chart-value]').textContent=`${amount}%`;
      }
      if(progress<1){requestAnimationFrame(frame);return;}
      number.textContent=target.toLocaleString();
      card.classList.remove('is-counting');card.classList.add('is-revealed');
      reveal.step=index+1;
      const track=document.querySelector('.launch-reveal-track i');
      if(track)track.style.width=`${reveal.step*25}%`;
      setTimeout(advance,reduced?100:480);
    };
    requestAnimationFrame(frame);
  };
  setTimeout(advance,reduced?100:650);
}
function openProductLaunch(report,product){
  const reveal=getLaunchReveal(report,product),complete=reveal.done||reveal.step>=5;
  const metrics=[['首周试用者',report.users,' 人'],['激活率',report.activation,'%'],['7 日留存',report.retention,'%'],['满意度',report.satisfaction,' / 100']];
  const icons=['<circle cx="12" cy="8" r="4"/><path d="M4 22v-3a8 8 0 0 1 16 0v3Z"/>','<path d="m5 3 14 10-7 1-3 7Z"/><path d="m14 15 5 6"/>','<path d="M13 2v9h9A9 9 0 0 0 13 2Z"/><path d="M9 5a9 9 0 1 0 10 10H9Z"/>','<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>'];
  const hints=['首周体验样本','完成首次关键体验','一周后仍在使用','用户体验评分'];
  const metric=([label,value,unit],index)=>`<div data-launch-metric="${index}" class="launch-metric launch-kpi-${index} ${reveal.step>index?'is-revealed':'is-pending'}"><i class="launch-kpi-icon" aria-hidden="true"><svg viewBox="0 0 24 24">${icons[index]}</svg></i><span>${label}</span><strong class="launch-number"><b data-launch-number>${reveal.step>index?Number(value).toLocaleString():'0'}</b><small>${unit}</small></strong><strong class="launch-metric-wait">数据回流中</strong><small class="launch-kpi-hint">${hints[index]}</small></div>`;
  const diagnosis=complete&&report.diagnosis?`<section class="launch-diagnosis"><span>下一步优先处理</span><strong>${esc(report.diagnosis.title)}</strong><p>${esc(report.diagnosis.detail)}</p></section>`:'';
  const orgImpact=complete&&report.organizationImpact?`<section class="launch-org-impact"><div><span>TEAM IMPACT</span><strong>${esc(report.organizationImpact.label)}</strong></div><div><b>${report.organizationImpact.valueDelta>=0?'+':''}${report.organizationImpact.valueDelta}<small>用户价值</small></b><b>${report.organizationImpact.reliabilityDelta>=0?'+':''}${report.organizationImpact.reliabilityDelta}<small>可靠性</small></b><b>${report.organizationImpact.growthDelta>=0?'+':''}${report.organizationImpact.growthDelta}<small>增长势能</small></b></div></section>`:'';
  const paid=window.ProductRevenue?.quote(product,state.career.day);
  const commerce=complete&&paid?`<section class="launch-diagnosis"><span>商业化已开启</span><strong>付费转化率 ${paid.conversion.toFixed(1)}% · 平均付费 ¥20</strong><p>活跃用户越多、产品质量与满意度越高，持续收入越多。回到办公室，看团队头顶的真实到账。</p></section>`:'';
  const progress=complete?'全部数据已揭晓':'上线成功 · 等待数据揭晓';
  const feedback=complete?`<section class="launch-feedback"><h3>来自用户的声音 <small>${report.feedback.length} 条反馈</small></h3><div class="launch-voices">${report.feedback.map((x,i)=>`<article><b><i aria-hidden="true">0${i+1}</i>${['用户评价','使用反馈','边界提醒'][i]||'用户反馈'}</b><p>“${esc(x)}”</p></article>`).join('')}</div></section>`:'';
  const bars=[{index:1,name:'首次价值',label:'激活率',note:'完成首次关键体验的用户比例',value:report.activation},{index:2,name:'持续使用',label:'7 日留存',note:'一周后仍在使用的用户比例',value:report.retention}];
  const chart=`<section class="launch-performance launch-data-panel"><header><h3>首周用户表现</h3><span>激活与留存 · 独立指标</span></header><div class="launch-chart">${bars.map(x=>{const shown=reveal.step>x.index;return `<div class="launch-chart-row ${shown?'has-data':''}" data-launch-visual="${x.index}" style="--launch-rate:${shown?Math.max(0,Math.min(100,x.value)):0}%"><div class="launch-chart-label"><span>${x.name}<small>${x.label}</small></span><b data-launch-chart-value>${shown?x.value+'%':'等待揭晓'}</b></div><div class="launch-chart-track"><i></i></div><p>${x.note}</p></div>`}).join('')}<div class="launch-chart-scale" aria-hidden="true"><span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span></div></div><p class="launch-chart-note">两项指标均以 0—100% 展示；分别反映首次体验与持续使用。</p></section>`;
  const brief=complete?`<div class="launch-brief-summary"><span>首周触达</span><p><b>${Number(report.users).toLocaleString()}</b> 位试用者已体验产品，<br>用户满意度 <strong>${report.satisfaction}</strong> / 100。</p></div>${diagnosis}`:`<div class="launch-feedback-pending"><div class="launch-signal" aria-hidden="true">${'<i></i>'.repeat(9)}</div><h4>正在形成第一份答卷</h4><p>指标将逐项揭晓。全部回流后，在这里查看结果与下一步方向。</p></div>`;
  const supporting=complete?`<details class="launch-more"><summary><span>用户声音 <b>${report.feedback.length}</b> <i>·</i> 协作贡献 <i>·</i> 商业化</span><small><span class="launch-expand-label">展开详情</span><span class="launch-collapse-label">收起详情</span></small></summary><div class="launch-supporting">${feedback}<div class="launch-support-grid">${orgImpact}${commerce}</div></div></details>`:'';
  const footer=complete?`<span>${report.satisfaction>=75?'用户愿意留下，是你做对产品取舍的证据。':'上线不是终点；把反馈转成下一轮更好的判断。'}</span><button class="primary" data-action="project-launch-close">查看项目复盘 →</button>`:`<span>${progress}</span><button class="secondary launch-skip" data-action="project-launch-skip">跳过揭晓</button>`;
  const frame=`<svg class="launch-report-frame" viewBox="0 0 1200 800" preserveAspectRatio="none" aria-hidden="true"><path d="M28 2H1172L1198 28V772L1172 798H28L2 772V28Z"/><path d="M34 10H1166L1190 34V766L1166 790H34L10 766V34Z"/><path class="launch-frame-light" d="M12 70V36L38 12H180M1020 12H1162L1188 36V70M12 730V764L38 788H140M1060 788H1162L1188 764V730"/></svg>`;
  modal('','', '',{cls:'product-launch-dialog',customContent:`${frame}<div class="product-launch launch-report ${complete?'launch-complete':'launch-revealing'}"><header class="launch-report-head"><h2>产品上线 <span>PRODUCT LAUNCH</span></h2><div class="launch-status" role="status" aria-live="polite"><i></i>${progress}</div></header><div class="launch-report-scroll" tabindex="0" role="region" aria-label="上线数据与用户反馈"><div class="launch-scope launch-data-panel"><div><h3>${esc(product.name)}</h3><span>${esc(report.version)}</span></div><small>第 ${report.day} 个工作日 <i>·</i> 上线首周报告</small></div><div class="launch-reveal-track"><i style="width:${complete?100:Math.min(100,reveal.step*25)}%"></i></div><section class="launch-metrics" aria-label="上线核心指标">${metrics.map(metric).join('')}</section><div class="launch-primary-grid">${chart}<aside class="launch-brief launch-data-panel"><h3>上线简报</h3>${brief}<span class="launch-brief-watermark" aria-hidden="true">LAUNCH BRIEF</span></aside></div>${supporting}</div><footer>${footer}</footer></div>`});
}

function projectsPage(){
  const c = state.career;
  Project.ensure(c, people);
  // 进入项目页时同步修复旧档中“已完成 MVP、却没有阶段复盘”的中间态。
  window.Spine?.ensure(c,people);
  const products=(c.products||[]).filter(p=>p?.name);
  if(!products.length)return productWorkspaceEmpty();
  const units=products.map(product=>{
    const projects=Project.projectsForProduct(c,product.id);
    const current=projects.filter(p=>!p.settled).at(-1)||projects.at(-1)||null;
    return {product,projects,current,settled:Project.productSettled(c,product)};
  });
  let poolFilter=state.projectPoolFilter||'active';
  const settledCount=units.filter(x=>x.settled).length,activeCount=units.length-settledCount;
  if(poolFilter==='active'&&!activeCount&&settledCount){poolFilter='settled';state.projectPoolFilter='settled';}
  const filteredUnits=units.filter(x=>poolFilter==='settled'?x.settled:!x.settled);
  let unit=units.find(x=>x.product.id===(state.inspectProductId||c.product?.id));
  if(filteredUnits.length&&!filteredUnits.includes(unit))unit=filteredUnits[0];
  unit??=units.at(-1);
  const product=unit.product;state.inspectProductId=product.id;
  const productProjects=unit.projects;
  const activeProductProjects=productProjects.filter(p=>!p.settled);
  const defaultProject=activeProductProjects.at(-1)||productProjects.at(-1);
  let curProj=productProjects.find(p=>p.id===state.inspectProjectId)
    ||productProjects.find(p=>p.kind===state.inspectProjectKind)||defaultProject;
  const selectedSide=(c.projects||[]).find(p=>p.id===state.inspectProjectId&&!Project.catalog[p.kind]?.required);
  if(selectedSide)curProj=selectedSide;
  let viewKind=curProj?.kind||'main';
  if(curProj){
    c.project = curProj;
    state.inspectProjectKind=viewKind;state.inspectProjectId=curProj.id;
  }
  let curSpec = Project.catalog[viewKind] || Project.catalog.main;
  const members = people.filter(p => p.state === '已入职');

  const unitSettled=unit.settled;
  const unitSpec={...curSpec,userCreated:true,name:product.name,description:`${product.category.name} · ${product.topic?.name||product.job.name} · 面向${product.audience.name}`};
  const phaseLabels={main:'MVP 内测',main2:'V1.0 正式上线',main_recovery:'MVP 整改',main2_recovery:'V1.0 整改'};

  const filterTab = (key, label, count) => `
    <button class="pool-filter-tab ${poolFilter === key ? 'active' : ''}" data-action="project-pool-filter" data-poolfilter="${key}">
      <span>${label}</span><em>${count}</em>
    </button>
  `;

  const quickActionsHtml=`    <div class="project-quick-actions">

      <div class="row">
        ${Project.canCreateProduct(c)
          ?'<button class="primary" data-action="project-open-product-composer">＋ 新建产品项目</button>'
          :'<button class="secondary project-new-locked" data-action="project-new-locked" title="完成当前产品 V1.0 正式上线后解锁"><span>＋ 新建产品项目</span><small>完成当前产品 V1.0 后解锁</small></button>'}
        <button class="secondary" data-page="orgchart" data-company-tab="team">查看团队成员</button>
        ${window.TasksUI?'<button class="secondary" data-task-action="project-options">探索专项项目</button>':''}
      </div>
    </div>`;

  // ===== 左侧：项目池与接取切换列表 =====
  const sidebarHtml = `
  <aside class="project-sidebar panel">
    <div class="panelhead row between">
      <div>
        <h3 class="ps-title">
          <span>我的产品</span>${projectHelp('MVP、正式上线与整改属于同一产品；在右侧切换阶段。')}
          <span class="ps-count">${filteredUnits.length} 个</span>
        </h3>
      </div>
      <span class="ps-ap-tag">◷ 工作时间制</span>
    </div>

    <div class="pool-filter-bar" role="tablist">
      ${filterTab('active', '待推进', activeCount)}
      ${filterTab('settled', '已完成', settledCount)}
    </div>

    <div class="project-nav-list">
      ${filteredUnits.length === 0 ? `
        <div class="pool-empty">
          <span>${poolFilter === 'settled' ? '📋 暂无已结项项目' : '🎯 暂无可推进的项目'}</span>
          <small>${poolFilter === 'settled' ? '产品完成正式上线后会归档在此' : '当前没有需要推进的产品项目'}</small>
        </div>
      ` : filteredUnits.map(item => {
        const pr=item.current,cardProduct=item.product,spec={...Project.catalog[pr?.kind||'main'],name:cardProduct.name,description:`${cardProduct.category.name} · ${cardProduct.topic?.name||cardProduct.job.name} · 面向${cardProduct.audience.name}`};
        const phaseSpec = Project.catalog[pr?.kind||'main'] || spec;
        const isSelected = !selectedSide&&cardProduct.id===product.id;
        const acceptedCount = pr ? pr.tasks.filter(t => t.status === '已验收').length : 0;
        const totalCount = pr?.tasks.length||0;
        const progressPercent = pr ? Math.round((acceptedCount / totalCount) * 100) : 0;

        let statusTag = '';
        if (item.settled) {
          statusTag = `<span class="proj-badge settled">已完成 · ${pr.quality}分</span>`;
        } else if (pr?.settled) {
          const pendingReview=c.spine?.stage?.review?.pending;
          statusTag = `<span class="proj-badge lifecycle">${pendingReview?'待阶段结算':'待推进 V1.0'}</span>`;
        } else if (pr) {
          const isOverdue = c.day > pr.dueDay;
          statusTag = `<span class="proj-badge ${isOverdue&&!pr.settled ? 'risk' : 'in-progress'}">${isOverdue&&!pr.settled ? '已逾期' : esc(cardProduct.status||'进行中')}</span>`;
        } else {
          statusTag = `<span class="proj-badge unaccepted">未接取</span>`;
        }

        return `
        <article class="project-nav-card ${isSelected?'active':''} is-main ${item.settled ? 'is-settled' : ''}" data-action="project-product-inspect" data-product-id="${cardProduct.id}">
          <div class="pnc-head row between">
            ${statusTag}
          </div>

          <h4 class="pnc-name">${esc(spec.name)}</h4>
          <p class="pnc-desc">${esc(cardProduct.topic?.name||cardProduct.category.name)}</p>


          ${pr ? `
            <div class="pnc-progress-box">
              <div class="row between" style="font-size:11px;color:#5a7391;margin-bottom:3px">
                <span>${pr.settled?`${esc(phaseLabels[pr.kind]||'当前阶段')}已完成`:`验收进度 ${acceptedCount}/${totalCount}`}</span>
                <strong>${progressPercent}%</strong>
              </div>
              <div class="project-meter"><i style="width:${progressPercent}%"></i></div>
            </div>
          ` : `
            <div class="pnc-unaccepted-hint">接取后立项计时 · 逾期收益减 ${Math.round((spec.latePenalty ?? .25) * 100)}%</div>
          `}

          <div class="pnc-foot row between">
            ${pr ? (
              isSelected
                ? `<span class="pnc-active-indicator">● 正在查看</span>`
                : `<button class="pnc-action-btn" data-action="project-product-inspect" data-product-id="${cardProduct.id}">切换查看 →</button>`
            ) : (
              isSelected
                ? ''
                : `<button class="pnc-action-btn" data-action="project-product-inspect" data-product-id="${cardProduct.id}">查看项目</button>`
            )}
          </div>
        </article>
        `;
      }).join('')}
      ${(c.projects||[]).filter(p=>!Project.catalog[p.kind]?.required).map(pr=>`<article class="project-nav-card ${curProj?.id===pr.id?'active':''}"><h4>${esc(pr.name)}</h4><small>${pr.settled?'已结项':'专项项目 · 待推进'}</small><button class="secondary" data-action="project-inspect" data-project-id="${pr.id}" data-kind="${pr.kind}">查看项目 →</button></article>`).join('')}
    </div>

  </aside>
  `;

  const phaseNavHtml=!selectedSide&&productProjects.length?`<nav class="product-phase-nav" aria-label="项目阶段">
    <span class="phase-heading">◇ 项目阶段</span>
    ${productProjects.map(pr=>`<button class="${pr.id===curProj?.id?'active':''} ${pr.settled?'phase-complete':''}" data-action="project-inspect" data-project-id="${pr.id}" data-kind="${pr.kind}" aria-label="${pr.settled?'✓ ':''}${esc(phaseLabels[pr.kind]||pr.name)}"><i aria-hidden="true">${pr.settled?'✓':pr.id===curProj?.id?'●':'○'}</i>${esc(phaseLabels[pr.kind]||pr.name)}</button>`).join('')}
  </nav>`:'';

  // ===== 右侧：项目进度与任务看板 =====
  let rightPanelHtml = '';

  if (curProj && !curProj.settled) {
    // 场景 1：进行中的项目看板
    const acceptedCount = curProj.tasks.filter(t => t.status === '已验收').length;
    const totalCount = curProj.tasks.length;
    const canFinish = (acceptedCount === totalCount);

    rightPanelHtml = `
    <main class="project-main-panel compact-project-panel panel">
      ${phaseNavHtml}

      <div class="project-tasks-header row between"><h3><i aria-hidden="true">▤</i> 任务 <span>${acceptedCount}/${totalCount}</span></h3><div class="row"><small>安排成员后，随工作时钟推进 · 多任务分摊速度</small>${canFinish?projectButton('结项复盘', 'finish', '', false, 'primary compact-finish-btn'):''}</div></div>

      <!-- 任务卡片网格 -->
      <div class="project-tasks-grid compact-task-grid">
        ${curProj.tasks.map((t, idx) => {
          const unlocked = Project.unlocked(c, t);
          const battleBlocked = curProj.kind==='main'&&t.id==='prototype'&&Battle.prereqsDone(curProj)&&!Battle.resolved(c,curProj);
          const running = unlocked && !['待验收', '已验收'].includes(t.status);
          // 移除席位的入口：已交付（已验收）不再提供；未开始/进行中/待验收都可以移除。
          // 为什么「待验收」也要能移除：Project.activeTask 把「进行中 + 待验收」都算作占用，
          // 若此时藏掉叉号，人会既走不掉又接不了新任务，形成死结。
          const removable = unlocked && t.status !== '已验收';
          const taskProgress = Math.round((t.progress / t.effort) * 100);
          const seats = t.seats || [
            { id: 1, unlocked: true, assignee: t.owner ?? null },
            { id: 2, unlocked: false, assignee: null },
            { id: 3, unlocked: false, assignee: null }
          ];
          const assignedCount = seats.filter(s => s.unlocked && s.assignee !== null).length;
          const unlockedCount = seats.filter(s => s.unlocked).length;
          const staffing = Project.staffing(c, people, t);
          const collaborationRows=Project.collaborationRows(c,t);
          const collaborationPanel=!unlocked
            ?''
            :`<section class="ptc-staffing ${staffing.ratio>=.99?'complete':staffing.ratio>=.34?'partial':'risk'}">
                <header class="ptc-collab-head"><strong>跨部门协作</strong><small>${staffing.label}</small></header>
                <div class="ptc-collab-list">
                  ${collaborationRows.length?collaborationRows.map(row=>{
                    const confirmed=row.status==='已确认',pending=row.status==='协调中',frozen=['待验收','已验收'].includes(t.status);
                    const action=confirmed?'':pending
                      ?`<button data-action="project-escalate-collab" data-task-id="${t.id}" data-family="${row.id}" ${frozen||''}>升级协调</button>`
                      :`<button data-action="project-request-collab" data-task-id="${t.id}" data-family="${row.id}" ${frozen||''}>申请</button>`;
                    const status=confirmed?'已确认':pending?`第 ${row.readyDay} 日到位`:'待申请';
                    return `<div class="ptc-collab-row ${confirmed?'confirmed':pending?'pending':'unrequested'}"><i>${confirmed?'✓':pending?'…':'○'}</i><span><strong>${esc(row.label)}</strong></span><b>${status}</b>${action}</div>`;
                  }).join(''):'<div class="ptc-collab-empty">本阶段由产品团队独立完成</div>'}
                </div>
              </section>`;

          // 寻找该任务中被安排的一位实习生（用于指导）
          const firstInternId = seats.find(s => s.unlocked && s.assignee !== null && s.assignee !== 'player')?.assignee;
          const guideIntern = firstInternId ? people[firstInternId] : null;

          let taskPill = '';
          if (t.status === '已验收') {
            taskPill = `<span class="task-pill green">✓ 已验收 · 质量 ${t.finalQuality}分</span>`;
          } else if (t.status === '待验收') {
            taskPill = `<span class="task-pill amber">⚡ 待你评审验收</span>`;
          } else if (t.status === '进行中') {
            taskPill = `<span class="task-pill blue">推进中 ${taskProgress}%</span>`;
          } else if (!unlocked) {
            taskPill = `<span class="task-pill locked">🔒 ${battleBlocked?'等待研发评审':'需前置任务验收'}</span>`;
          } else {
            taskPill = `<span class="task-pill gray">未开始</span>`;
          }

          return `
          <article id="project-task-${encodeURIComponent(curProj.id)}-${encodeURIComponent(t.id)}" class="project-task-card compact-task-card ${t.status === '已验收' ? 'is-done' : t.status === '待验收' ? 'is-review' : !unlocked ? 'is-locked' : ''}${state.focusProjectTaskId===t.id?' message-target-focus':''}">
            <div class="ptc-head row between">
              <div class="ptc-name-wrap">
                <span class="ptc-seq">0${idx + 1}</span>
                <h4>${esc(t.name)}</h4>
              </div>
              ${taskPill}
            </div>

            ${!unlocked ? '' : `
            ${collaborationPanel}

            <!-- 直属产品团队推进区 -->
            <div class="ptc-seats-container">
              <div class="ptc-seats-header row between">
                <span class="ptc-seats-title"><i aria-hidden="true">♙</i> 执行成员 <b>${assignedCount}/${unlockedCount}</b></span>
                ${running&&seats.some(s=>s.unlocked&&s.assignee===null)?`<button class="project-add-member" data-action="project-open-assign-modal" data-task-id="${t.id}" data-seat-id="${seats.find(s=>s.unlocked&&s.assignee===null).id}">＋ 添加成员</button>`:''}
              </div>

              <div class="ptc-seats-grid">
                ${seats.map(seat => {
                  if (!seat.unlocked) {
                    // 未解锁席位
                    return `
                    <div class="ptc-seat-box locked ${!unlocked ? 'disabled' : ''}" ${unlocked?`data-action="project-unlock-seat" data-task-id="${t.id}" data-seat-id="${seat.id}"`:''} title="${unlocked?'点击消耗 不额外扣时解锁产品团队席位':'任务尚未解锁'}">
                      <span class="seat-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><rect x="5.5" y="10" width="13" height="10" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v2.5"/></svg></span>
                      <span class="seat-name">席位 0${seat.id}</span>
                      <small class="seat-hint">解锁更多成员位</small>
                    </div>
                    `;
                  }

                  if (seat.assignee === null) {
                    // 已解锁但为空
                    return `
                    <div class="ptc-seat-box empty ${!unlocked || ['待验收','已验收'].includes(t.status) ? 'disabled' : ''}" ${unlocked&&!['待验收','已验收'].includes(t.status)?`data-action="project-open-assign-modal" data-task-id="${t.id}" data-seat-id="${seat.id}"`:''} title="${unlocked?'点击安排成员（包括自己）推进该任务':'任务尚未解锁'}">
                      <span class="seat-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14"/></svg></span>
                      <span class="seat-name">席位 0${seat.id}</span>
                      <small class="seat-hint">安排成员</small>
                    </div>
                    `;
                  }

                  // 席位已安排：PM 自己
                  if (seat.assignee === 'player') {
                    return `
                    <div class="ptc-seat-box assigned is-player">
                      <div class="seat-avatar-box">
                        ${avatar({ isPlayer: true, gender: c.player?.gender || state.setup?.gender || '男' }, 'seat-avatar')}
                        <span class="seat-tag pm">PM自己</span>
                      </div>
                      <div class="seat-detail">
                        <strong>${esc(c.player?.name || state.playerName || '你')}</strong>
                        <small>PM</small>
                      </div>
                      ${removable ? `
                        <button class="seat-remove-btn" data-action="project-unassign-seat" data-task-id="${t.id}" data-seat-id="${seat.id}" title="移出席位">×</button>
                      ` : ''}
                    </div>
                    `;
                  }

                  // 席位已安排：实习生成员
                  const p = people[seat.assignee];
                  const matchScore = p ? Math.round(Project.score(p, t)) : 0;
                  const isSlacking = p?.mindset?.slacking;

                  return `
                  <div class="ptc-seat-box assigned is-intern">
                    <div class="seat-avatar-box">
                      ${p ? avatar(p, 'seat-avatar') : ''}
                      ${isSlacking ? `<span class="seat-slack-icon" title="今日摸鱼中">💤</span>` : `<span class="seat-tag intern">实习生</span>`}
                    </div>
                    <div class="seat-detail">
                      <strong>${esc(p?.name || '实习生')}</strong>
                      <small>匹配 ${matchScore}</small>
                    </div>
                    ${removable ? `
                      <button class="seat-remove-btn" data-action="project-unassign-seat" data-task-id="${t.id}" data-seat-id="${seat.id}" title="移出席位">×</button>
                    ` : ''}
                  </div>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- 工作量进度条 -->
            <div class="ptc-meter-wrap">
              <div class="row between" style="font-size:11px;color:#607c9b;margin-bottom:4px">
                <span>交付进度 ${Number(Number(t.progress).toFixed(1))}/${t.effort}</span>
                <strong>${taskProgress}%</strong>
              </div>
              <div class="project-meter"><i style="width:${taskProgress}%"></i></div>
            </div>

            <!-- 操作按钮工具栏 -->
            <div class="ptc-actions">
              ${running ? projectButton(t.reviews?'亲自返工 · 90分钟':'亲自写方案 · 90分钟', 'self', t.id, false, 'secondary') : ''}
              ${guideIntern && t.status === '进行中' ? `
                <button class="secondary" data-action="project-guide" data-id="${guideIntern.id}" ${guideIntern.development?.guidedDay === c.day ? 'disabled' : ''}>
                  ${guideIntern.development?.guidedDay === c.day ? '今日已指导' : '指导实习生'}
                </button>
              ` : ''}
              ${t.status === '待验收' ? projectButton('深入检查 · 30分钟','check',t.id,false,'secondary') : ''}
              ${t.inspection?`<small>检查质量：${t.inspection.quality} 分</small>`:''}
              ${t.status === '待验收' ? projectButton('确认验收 · 免费', 'review', t.id, false, 'primary') : ''}
            </div>
            `}
          </article>
          ${idx===1?battleGateCard(c,curProj):''}
          `;
        }).join('')}
      </div>

    </main>
    `;
  } else if (!curProj) {
    // 场景 2：未接取的支线立项筹划预览
    rightPanelHtml = `
    <main class="project-main-panel panel">
      <div class="project-unstarted-hero">
        <div class="puh-badge-row">
          <span class="proj-type-tag side">可选支线项目</span>
          <span class="proj-badge unaccepted">尚未立项接取</span>
        </div>
        <h2 class="puh-title">${esc(curSpec.name)}</h2>
        <p class="puh-desc">${esc(curSpec.description)}</p>

        <div class="puh-specs-grid">
          <div class="puh-spec-item">
            <label>研发工期</label>
            <strong>${curSpec.days} 个工作日</strong>
            <small>接取后立项起算</small>
          </div>
          <div class="puh-spec-item">
            <label>任务体量</label>
            <strong>${curSpec.tasks.length} 项交付任务</strong>
            <small>支持 3 席位协同</small>
          </div>
          <div class="puh-spec-item">
            <label>预期收益</label>
            <strong>¥${curSpec.base.toLocaleString()} + 质量奖</strong>
            <small>每分质量奖金 ¥${curSpec.rate}</small>
          </div>
          <div class="puh-spec-item">
            <label>逾期风险</label>
            <strong>扣减 ${Math.round((curSpec.latePenalty ?? .25) * 100)}% 收益</strong>
            <small>建议团队余力充足时接取</small>
          </div>
        </div>

        <div class="puh-tasks-box">
          <div class="row between" style="margin-bottom:10px">
            <h3 style="margin:0;font-size:15px;color:#1a3454">流水线任务预演</h3>
            <span style="font-size:11px;color:#6782a1">接取后可立即安排人员进驻席位</span>
          </div>
          <div class="puh-tasks-list">
            ${curSpec.tasks.map((t, idx) => `
              <div class="puh-task-row">
                <span class="puh-seq">0${idx + 1}</span>
                <div class="puh-task-info">
                  <strong>${esc(t.name)}</strong>
                  <small>工作量：${t.effort} 点 · 侧重：${Object.entries(t.weights).map(([k, w]) => Project.skills[k] + ' ' + Math.round(w * 100) + '%').join(' / ')}</small>
                </div>
                ${t.deps.length ? `<span class="puh-dep-pill">需前置交付</span>` : `<span class="puh-dep-pill ok">开局可排期</span>`}
              </div>
            `).join('')}
          </div>
        </div>

        <div class="puh-launch-bar">
          <button class="primary puh-launch-btn" data-action="project-start" data-task-id="${viewKind}">
            🚀 立即接取「${esc(curSpec.name)}」并启动排期
          </button>
          <p class="puh-launch-hint">接取后将自动加入项目列表，与主线并行推进，共享成员工作时间。</p>
        </div>
      </div>
    </main>
    `;
  } else {
    // 场景 3：已完成结项复盘档案
    const stage=c.spine?.stage,stageReview=stage?.review;
    const stageProductId=stage?.productId||c.product?.id;
    const canContinueLifecycle=curSpec.required&&!unitSettled&&curProj?.settled&&stageReview?.pending&&stageProductId===product.id;
    const nextStepLabel=!stageReview?.summarySeen?'查看阶段复盘':!product.iteration?'选择 V1.0 改进路线':Math.max(0,(stageReview?.rewardSlots||0)-(stageReview?.chosen||[]).length)?'领取阶段奖励':'启动 V1.0 正式版';
    const finishedPhase=phaseLabels[curProj.kind]||'当前阶段';
    const lifecycleNext=canContinueLifecycle?`<section class="project-lifecycle-next"><div><span>NEXT STEP · 产品仍待推进</span><strong>${esc(finishedPhase)}已完成，确认结算后继续</strong><p>${curSpec.recovery?'整改已经通过，确认结果后会自动创建 V1.0 正式上线项目。':'当前的 100% 只是本阶段验收进度，完成复盘后继续产品生命周期。'}</p></div><button class="primary" data-action="project-stage-review">${nextStepLabel} →</button></section>`:'';
    rightPanelHtml = `
    <main class="project-main-panel panel">
      ${phaseNavHtml}
      <div class="project-settled-hero">
        <div class="psh-head">
          <span class="proj-badge settled">🎉 项目已圆满结项</span>
          <h2 class="psh-title">${esc(curProj.name)} · 结项复盘</h2>
          <p class="psh-desc">于第 ${curProj.finishDay} 个工作日结项交付 · 交付质量 <b>${curProj.quality}</b> 分 · 获得项目报酬 <b>¥${curProj.reward.toLocaleString()}</b></p>
        </div>

        ${lifecycleNext}

        ${curProj.launch?`<section class="product-outcome-card"><header><div><span>LAUNCH RESULT</span><h3>${esc(product.name)} · ${esc(curProj.launch.version)}</h3></div><b>${curProj.launch.satisfaction}<small>满意度</small></b></header><div class="product-outcome-metrics"><span>首周试用者 <b>${curProj.launch.users}</b></span><span>激活率 <b>${curProj.launch.activation}%</b></span><span>7 日留存 <b>${curProj.launch.retention}%</b></span></div><p>“${esc(curProj.launch.feedback[0])}”</p></section>`:''}
        ${curProj.staffingSummary?`<section class="project-staffing-review"><div><span>COLLABORATION REVIEW</span><h3>${esc(curProj.staffingSummary.label)}</h3><p>各阶段协作平均就绪度 ${curProj.staffingSummary.ratio}%。${curProj.staffingSummary.missing.length?`本项目未曾调动：${curProj.staffingSummary.missing.map(id=>esc(Project.JOB_FAMILIES[id])).join('、')}。`:'产品、技术与业务协作完整。'}</p></div><div><b>${curProj.staffingSummary.valueDelta>=0?'+':''}${curProj.staffingSummary.valueDelta}<small>用户价值</small></b><b>${curProj.staffingSummary.reliabilityDelta>=0?'+':''}${curProj.staffingSummary.reliabilityDelta}<small>可靠性</small></b><b>${curProj.staffingSummary.growthDelta>=0?'+':''}${curProj.staffingSummary.growthDelta}<small>增长势能</small></b></div></section>`:''}
        <div class="psh-growth-card">
          <h3 style="margin:0 0 12px;font-size:15px;color:#1a3454">参与成员能力成长档案</h3>
          ${(curProj.growth||[]).length ? `
            <div class="psh-growth-grid">
              ${(curProj.growth||[]).map(g => `
                <div class="psh-growth-item">
                  <strong>${esc(g.name)}</strong>
                  <span>综合能力 CA：${g.before} → <b style="color:#2b7c4a">${g.after}</b> (+${g.after - g.before})</span>
                </div>
              `).join('')}
            </div>
          ` : `
            <p style="font-size:12px;color:#6782a1">本项目由你独立推进交付，无实习生获得实战经验。</p>
          `}
        </div>

        <div class="psh-tips">
          <p>${unitSettled?'已结项产品将长期保留复盘记录。你可以在左侧随时回看。':'本阶段已经结项，但产品生命周期尚未完成；请先完成上方的阶段结算并推进 V1.0。'}</p>
        </div>
      </div>
    </main>
    `;
  }

  const stageReview=c.spine?.stage?.review;
  const stageReviewBanner=stageReview?.pending?`<section class="stage-review-banner">
    <div><span>阶段绩效待结算</span><strong>${esc(stageReview.projectName||c.spine.stage.name)} · ${stageReview.grade} 级 / ${stageReview.score} 分</strong><small>完成复盘并领取资源后，才能进入下一阶段。</small></div>
    <button class="primary" data-action="project-stage-review">查看绩效结算 →</button>
  </section>`:'';

  return `
  <div class="project-page-wrap">


    ${stageReviewBanner}
    <div class="project-workspace">
      <div class="project-sidebar-column">${quickActionsHtml}${sidebarHtml}</div>
      ${rightPanelHtml}
    </div>
  </div>
  `;
}
