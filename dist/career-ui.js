const ACTIVE_SLOT_KEY = 'pm_active_slot';
let activeSlot = null, saveProblem = '';

function getStoredActiveSlot(){
  try{
    if(typeof localStorage === 'undefined') return null;
    const s = localStorage.getItem(ACTIVE_SLOT_KEY);
    if(s && ['1','2','3'].includes(s)) return +s;
  }catch(_){}
  return null;
}

function setStoredActiveSlot(slot){
  activeSlot = slot ? +slot : null;
  try{
    if(typeof localStorage === 'undefined') return;
    if(activeSlot) localStorage.setItem(ACTIVE_SLOT_KEY, String(activeSlot));
    else localStorage.removeItem(ACTIVE_SLOT_KEY);
  }catch(_){}
}

function restoreActiveCareerSession(){
  if(typeof localStorage === 'undefined') return false;
  try{
    let targetSlot = getStoredActiveSlot();
    if(targetSlot){
      const r = readSlot(targetSlot);
      if(!r.data || !r.data.state || !r.data.state.career){
        targetSlot = null;
      }
    }
    if(!targetSlot){
      let bestTime = 0;
      for(const s of [1, 2, 3]){
        const r = readSlot(s);
        if(r.data && r.data.state && r.data.state.career){
          const t = new Date(r.data.savedAt || 0).getTime();
          if(t > bestTime){
            bestTime = t;
            targetSlot = s;
          }
        }
      }
    }
    if(targetSlot){
      const r = readSlot(targetSlot);
      if(r.data && r.data.state && r.data.state.career){
        state = r.data.state;
        people = r.data.people;
        setStoredActiveSlot(targetSlot);
        state.page = 'office';
        delete state.fullscreenPersonId;
        if(typeof window !== 'undefined'){
          window.state = state;
          window.people = people;
        }
        return true;
      }
    }
  }catch(e){
    console.warn('Failed to restore active career session:', e);
  }
  return false;
}

function careerDate(){
  if(window.Calendar&&state.career)return Calendar.format(state.career);
  const date=new Date(2025,3,16);let days=(state.career?.day||1)-1;
  while(days>0){date.setDate(date.getDate()+1);if(date.getDay()!==0&&date.getDay()!==6)days--;}
  return date.toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric'});
}
function persistCareer(){
  if(!activeSlot||!state.career||typeof localStorage==='undefined')return;
  try{
    window.Office3DGame?.checkpoint();
    Career.save(localStorage,activeSlot,state,people);
    setStoredActiveSlot(activeSlot);
    saveProblem='';
  }
  catch(error){if(!saveProblem)toast('保存失败：浏览器存储不可用或已满。请先不要关闭页面。');saveProblem=error.message;}
}
function readSlot(slot){
  if(typeof localStorage==='undefined') return {error:'无本地存储'};
  try{return {data:Career.load(localStorage,slot)};}catch(error){return {error:error.message};}
}
function openSetupWizard(slot){
  const targetSlot = slot || [1,2,3].find(s=>{const r=readSlot(s);return !r.data&&!r.error;}) || 1;
  state.setup = state.setup || {
    companyTier: 'unicorn',
    gender: '男',
    name: state.playerName || '陈默',
    backgroundId: 'top985',
    school: '清华大学',
    major: '计算机科学与技术'
  };
  state.setup.slot = targetSlot;
  state.setup.step = 1;
  window.PlayerLooks?.ensure(state.setup);
  state.page = 'setup';
  document.getElementById('modal')?.close();
  render();
}
function createCareer(slot, setupOptions = null){
  const setup = setupOptions || state.setup || {
    companyTier: 'unicorn',
    gender: '男',
    name: state.playerName || '陈默',
    backgroundId: 'top985',
    school: '清华大学',
    major: '计算机科学与技术'
  };
  const compConfig = (window.InternPool?.COMPANY_TIERS && window.InternPool.COMPANY_TIERS[setup.companyTier]) || {
    id: 'unicorn', name: '向光科技', tierName: 'B轮明星独角兽', cash: 10000, dailyCap: 600, badge: '独角兽'
  };
  const bg = (typeof PLAYER_BACKGROUNDS !== 'undefined' && PLAYER_BACKGROUNDS[setup.backgroundId]) || {
    id: 'top985', school: '清华大学', major: '计算机科学与技术', schoolTier: 'T0', traitTitle: '技术共鸣', traitDesc: '自身硬核代码底子扎实。'
  };
  const player = {
    name: setup.name || (setup.gender === '女' ? '林舒' : '陈默'),
    gender: setup.gender || '男',
    appearanceId: window.PlayerLooks?.ensure(setup).id,
    school: setup.school || bg.school,
    major: setup.major || bg.major,
    schoolTier: bg.schoolTier,
    traitTitle: bg.traitTitle,
    traitDesc: bg.traitDesc,
    backgroundId: bg.id
  };
  people = window.InternPool.buildTalentPool(true, setup.companyTier);
  const name = player.name;
  state = JSON.parse(JSON.stringify(initialState));
  state.playerName = name;
  state.career = Career.init(people, { company: compConfig, player });
  state.career.onboarding = { version: 4, status: 'active', step: 0 };
  window.Office?.initializeSeating(state.career, people);
  state.page = 'office';
  state.lastGamePage = 'office';
  state.person = 0;
  setStoredActiveSlot(slot);
  if(typeof window !== 'undefined'){
    window.state = state;
    window.people = people;
  }
  document.getElementById('modal')?.close();
  render();
  persistCareer();
  toast(`欢迎入职${compConfig.name}，${player.name}！专属人才库已就绪。`);
}
function careerStart(){
  if(activeSlot){state.page = 'office'; render(); return;}
  const slot = [1,2,3].find(s => { const r = readSlot(s); return !r.data && !r.error; });
  if(slot) openSetupWizard(slot);
  else showCareerSaves();
}
function showCareerSaves(){
  persistCareer();
  const slotsHtml = [1,2,3].map(slot => {
    const r = readSlot(slot);
    const d = r.data;
    const isCurrent = (activeSlot === slot);
    const cName = d?.state?.career?.company?.name || '向光科技';
    const pName = d?.state?.playerName || '产品经理';
    const day = d?.state?.career?.day || 1;
    const teamCount = d?.people ? d.people.filter(p => p.state === '已入职').length : 0;
    const dateStr = d ? new Date(d.savedAt).toLocaleString() : '';

    return `<section class="save-row save-slot-card ${isCurrent ? 'is-current' : ''}">
      <div class="save-slot-left">
        <span class="save-slot-num">${String(slot).padStart(2, '0')}</span>
        <div class="save-slot-slashes">///</div>
        <span class="save-slot-label">SAVE<br>SLOT</span>
      </div>
      <div class="save-slot-main">
        <div class="save-slot-title-row">
          <strong class="save-slot-title${!d && !r.error ? ' save-title-empty' : r.error ? ' save-title-error' : ''}">${r.error ? '存档读取异常' : d ? `<span class="save-player-name">${esc(pName)}</span><span class="save-title-sep">·</span><span class="save-company-name">${esc(cName)}</span>` : '空存档位'}</strong>
          ${isCurrent ? '<span class="save-current-badge">当前存档</span>' : ''}
        </div>
        <div class="save-slot-meta">
          ${r.error ? `<div class="save-meta-item save-meta-error"><span class="save-meta-text">${esc(r.error)}</span></div>` : d ? `
            <div class="save-meta-item">
              <svg class="save-meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              <span class="save-meta-text">第 ${day} 个工作日 · ${teamCount} 位成员</span>
            </div>
            <div class="save-meta-item">
              <svg class="save-meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              <span class="save-meta-text">${esc(dateStr)}</span>
            </div>
          ` : `
            <div class="save-meta-item save-meta-empty">
              <svg class="save-meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
              <span class="save-meta-text">暂无历史进度，点击开启新档</span>
            </div>
          `}
        </div>
      </div>
      <div class="save-slot-actions">
        ${d ? `
          <button class="primary save-btn-load" data-action="career-load" data-slot="${slot}">
            <svg class="save-btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
            <span>载入</span>
            <svg class="save-arrow-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
        ` : ''}
        <button class="secondary save-btn-new" data-action="career-new" data-slot="${slot}">
          <svg class="save-btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
          <span>${d || r.error ? '覆盖新建' : '开启新档'}</span>
        </button>
      </div>
    </section>`;
  }).join('');

  const customContent = `
    <div class="save-dialog-shell">
      <div class="save-header-backdrop" aria-hidden="true"></div>
      <div class="save-dialog-inner">
        <div class="save-header-row">
          <div class="save-header-title-wrap">
            <span class="save-eyebrow"><span class="save-slash">//</span> WORKPLACE EVENT</span>
            <h2>本地存档 · 自动保存</h2>
          </div>
          <button class="modal-close-icon-btn save-modal-close" data-action="close" aria-label="关闭" title="关闭窗口">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>
        <div class="save-header-divider" aria-hidden="true">
          <div class="save-divider-notch"></div>
          <div class="save-divider-line"></div>
        </div>
        <div class="save-tip-row">
          <span class="save-tip-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
          </span>
          <p>保存在当前浏览器。刷新可载入；不同浏览器、地址或设备不共享。</p>
        </div>
        <div class="save-slots-container">
          ${slotsHtml}
          ${saveProblem ? '<p class="save-problem-warn">自动保存失败，请检查浏览器存储设置。</p>' : ''}
        </div>
        <div class="save-footer-row">
          <div class="save-footer-brand">
            <span class="save-brand-slashes">/////</span>
            <span class="save-brand-text">LOCAL SAVE DATA</span>
          </div>
          <button class="secondary save-footer-close" data-action="close">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            <span>关闭</span>
          </button>
        </div>
      </div>
    </div>
  `;

  modal('', '', '', { cls: 'save-load-dialog', customContent });
}
// 必须回复的事项保留快捷入口；普通消息由办公楼层时钟送达，不占用日结按钮。
function topbarActions(){
  const c=state.career;if(!c)return '';
  Project.ensure(c,people);
  const committed=Career.committed(people);
  const isOver=committed>c.dailyCap;
  const team=people.filter(Career.reserved).length;
  const urgent=window.Spine?Spine.pendingDecisions(c).length:0;
  const inMatch=window.Hackathon?.busy(c);
  const ops=Career.opsCost?Career.opsCost(c):0;   // P4：今日待结算运营成本（昨日 DAU 驱动）
  const action=urgent?'career-next-urgent':inMatch?'hack-open':'career-end';
  const label=urgent?'处理紧急事项':inMatch?'返回比赛':'结束当天';
  const title=urgent?`有 ${urgent} 项必须回复，点击立即处理`:inMatch?'邀请赛尚未结束，返回现场继续指挥':'结算今日薪资与运营支出并进入下个工作日';
  return `<div class="topbar-actions">
    <div class="tb-cash" title="现金余额 · 已承诺日薪 / 团队日薪基准预算${ops?` · 产品运营成本按昨日 DAU 结算`:''}">
      <svg class="tb-cash-icon revenue-coin-icon" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="9" class="coin-outer"/><circle cx="10" cy="10" r="7" class="coin-inner"/><path d="M7 6.2 L10 10.2 L13 6.2 M10 10.2 V14.5 M7.8 11.2 H12.2 M8 12.8 H12" class="coin-mark"/><circle cx="7" cy="6.2" r="1.2" class="coin-glint"/></svg>
      <strong>¥${c.cash.toLocaleString()}</strong>
      <span class="${isOver?'budget-warning':''}">已承诺日薪 <b class="${isOver?'salary-over':''}">¥${committed}</b> / ¥${c.dailyCap}${isOver?' <i class="budget-tag">超预算</i>':''} · 团队 ${team} 人${ops?` · 运营 ¥${ops.toLocaleString()}/日`:''}</span>
    </div>
    <button class="primary tb-end${urgent?' urgent':''}" data-action="${action}" title="${title}">${urgent?'<span class="tb-urgent-icon">!</span> ':''}${label} →</button>
  </div>`;
}
function openPrestigeModal(){
  const data=window.Prestige&&state.career?Prestige.summary(state.career):null;
  if(!data)return;
  const ascending=Prestige.RANKS.slice().sort((a,b)=>a.min-b.min);
  const next=data.nextRank||ascending.find(rank=>rank.min>data.score);
  /* 进度条：档 6（master，2000 分）之后改用对数刻度，否则永远看不出动了 */
  const useLog=data.score>=2000;
  const progress=next
    ?(useLog
      ?Math.max(0,Math.min(100,Math.round((Math.log10(Math.max(1,data.score))-Math.log10(Math.max(1,data.rank.min)))/(Math.log10(next.min)-Math.log10(Math.max(1,data.rank.min)))*100)))
      :Math.max(0,Math.min(100,Math.round((data.score-data.rank.min)/(next.min-data.rank.min)*100))))
    :100;
  const renderHistoryItem=item=>`<li class="prestige-history-item"><div class="prestige-amount-badge prestige-history-mark">${item.amount>=0?'+':''}${item.amount}</div><div class="prestige-item-info"><strong class="prestige-item-title">${esc(item.reason)}</strong><small class="prestige-item-meta">第 ${item.day} 个工作日${item.mult&&item.mult!==1?` · 原始 ${item.rawAmount} × ${item.mult}`:''}</small></div></li>`;
  const history=data.history.map(renderHistoryItem).join('');
  /* 下一档解锁的玩法 */
  const UNLOCK_HINTS={
    newcomer:'解锁向光奖报名资格',
    rising:'解锁猎头主动送人（每周 1 次高质量候选人）',
    star:'投资人估值 +10%，解锁「峰会演讲」行动',
    leader:'解锁「出书 / 开源」一次性大事件；媒体主动曝光',
    master:'招聘吸引力 max，可挖友商高管（薪资 ×2 起）',
    icon:'解锁「收购要约」行动，可买入其他公司',
    legend:'结局解锁：影响行业格局',
    hall_of_fame:'结局解锁：改变时代；进入传承模式',
    immortal:'名人堂榜单留名（跨存档成就）'
  };
  const nextUnlock=next?UNLOCK_HINTS[next.id]||'':'';
  modal('','','',{cls:'prestige-dialog',customContent:`<div class="prestige-sheet">
    <header class="prestige-header">
      <h2>行业声望</h2>
      <button class="prestige-close" data-action="close" aria-label="关闭">×</button>
    </header>
    <section class="prestige-hero-card prestige-hero">
      <div class="prestige-emblem-wrap prestige-emblem">
        <svg class="prestige-star-emblem" viewBox="0 0 84 84" width="84" height="84" aria-hidden="true">
          <defs>
            <radialGradient id="prestigeMedalBg" cx="36%" cy="32%" r="68%">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="42%" stop-color="#f0f6ff"/>
              <stop offset="78%" stop-color="#cfe3f7"/>
              <stop offset="100%" stop-color="#b8d7f2"/>
            </radialGradient>
            <linearGradient id="prestigeMedalRim" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95"/>
              <stop offset="50%" stop-color="#93c5fd" stop-opacity="0.6"/>
              <stop offset="100%" stop-color="#3b82f6" stop-opacity="0.35"/>
            </linearGradient>
            <filter id="prestigeStarGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="1" stdDeviation="1.5" flood-color="#1d4ed8" flood-opacity="0.4"/>
            </filter>
          </defs>
          <circle cx="42" cy="42" r="39.5" fill="url(#prestigeMedalBg)" stroke="url(#prestigeMedalRim)" stroke-width="2.5"/>
          <path d="M 42 20 Q 42 42 20 42 Q 42 42 42 64 Q 42 42 64 42 Q 42 42 42 20 Z" fill="#3b82f6" filter="url(#prestigeStarGlow)"/>
        </svg>
      </div>
      <div class="prestige-hero-content">
        <span class="prestige-hero-label">当前称号</span>
        <strong class="prestige-score-num">${data.score.toLocaleString()}</strong>
        <h3 class="prestige-rank-name">${esc(data.rank.name)}</h3>
      </div>
    </section>
    <section class="prestige-next-card prestige-next">
      <div class="prestige-next-head">
        <span class="prestige-next-target">下一称号: <b class="prestige-next-name">${next?esc(next.name):'已达最高称号'}</b></span>
        <span class="prestige-next-diff">${next?`还差 <b class="prestige-diff-val">${(next.min-data.score).toLocaleString()}</b> 分`:'已达最高称号'}</span>
      </div>
      <div class="prestige-rail-track" role="progressbar" aria-label="下一称号进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}" aria-valuetext="${data.score} 分${next?`，下一称号需要 ${next.min} 分`:''}">
        <i class="prestige-rail-fill" style="width:${progress}%"></i>
      </div>
      ${nextUnlock?`<p class="prestige-unlock-desc prestige-unlock-hint">${esc(nextUnlock)}</p>`:''}
    </section>
    <section class="prestige-ledger-section prestige-ledger">
      <div class="prestige-ledger-head">
        <h3>获得记录</h3>
        <span class="prestige-records-count">共 ${data.history.length} 条记录</span>
      </div>
      <ul class="prestige-history-list">
        ${history||'<li class="prestige-empty">完成产品上线，获得你的第一笔声望。</li>'}
      </ul>
    </section>
  </div>`});
}

// 时间推进不应是一次无感跳转：先结算真实数据，再把该次结算逐条回放。
// 这样动画只负责呈现，刷新或跳过动画也不会导致重复结算。
let dayAdvanceTimer=null;
function advanceLineKind(line){
  if(/薪资|余额|现金|收入/.test(line))return ['cash','资金'];
  if(/项目|任务|交付|验收|评审/.test(line))return ['project','项目'];
  if(/Offer|入职|简历|招募|候选人|议价/.test(line))return ['people','团队'];
  if(/日程|会议|访谈/.test(line))return ['calendar','日程'];
  if(/风险|逾期|离职|拒绝|失败|压力/.test(line))return ['risk','风险'];
  return ['system','系统'];
}
function dayAdvanceMarkup(flow){
  if(window.OutcomeUI)return OutcomeUI.dailyMarkup(flow);
  const total=flow.lines.length||1,shown=Math.min(flow.cursor,total),complete=flow.cursor>=total;
  const visible=flow.lines.slice(0,shown);
  return `<div class="advance-sim" role="status" aria-live="polite">
    <header class="advance-head"><div><span>WORKDAY SIMULATION</span><h2>第 ${flow.fromDay} 天 <i>→</i> 第 ${flow.toDay} 天</h2></div><div class="advance-state ${complete?'done':''}">${complete?'新一天已就绪':'正在结算'}</div></header>
    <div class="advance-track"><i style="width:${Math.round(shown/total*100)}%"></i></div>
    <p class="advance-caption">${complete?(flow.midnight?'00:00 · 昨日变化已同步。返回办公室，继续观看夜色到清晨的变化。':'今日变化已同步。返回办公楼层，来信将随工作时间送达。'):'正在同步项目推进、人员状态与经营结果…'}</p>
    <section class="advance-feed">${visible.map((line,index)=>{const [kind,label]=advanceLineKind(line);return `<article class="advance-row ${kind}" style="--step:${index}"><b>${kind==='cash'?'¥':kind==='project'?'◆':kind==='people'?'●':kind==='calendar'?'◷':kind==='risk'?'!':'·'}</b><div><small>${label}</small><p>${esc(line)}</p></div><em>✓</em></article>`;}).join('')}${!complete?'<div class="advance-pending"><i></i><span>模拟进行中…</span></div>':''}</section>
    ${flow.ended?`<div class="advance-outcome ${flow.ended==='达成'?'win':'lose'}"><strong>${flow.ended==='达成'?'阶段目标达成':'阶段目标失败'}</strong><span>${esc(flow.endedDetail||'请查看阶段结果。')}</span></div>`:''}
    <footer class="advance-actions">${complete?'<button class="primary" data-action="career-advance-continue">'+(flow.midnight?'返回办公室 · 继续夜间 →':'进入第 '+flow.toDay+' 天 →')+'</button>':'<button class="secondary" data-action="career-advance-skip">跳过动画</button>'}</footer>
  </div>`;
}
function renderDayAdvance(){
  const flow=state.dayAdvance;if(!flow)return;
  modal('','', '',{cls:'advance-dialog',customContent:dayAdvanceMarkup(flow)});
  window.OutcomeUI?.fit(document.getElementById('modal'));
  window.OutcomeUI?.animateDaily(document.getElementById('modal'),flow);
  document.getElementById('modal').oncancel=e=>{e.preventDefault();handleCareerAction(flow.cursor>=flow.lines.length?'career-advance-continue':'career-advance-skip',{});};
}
function scheduleDayAdvance(){
  clearTimeout(dayAdvanceTimer);
  const flow=state.dayAdvance;if(!flow||flow.cursor>=flow.lines.length)return;
  dayAdvanceTimer=setTimeout(()=>{
    if(!state.dayAdvance)return;
    state.dayAdvance.cursor++;
    renderDayAdvance();
    scheduleDayAdvance();
  },480);
}
window.advanceOfficeMorning=function(){
  const c=state.career;if(!c||state.dayAdvance)return;const t=Career.clock(c);
  if(t.minute<1440||t.settled)return;
  handleCareerAction('career-next',{midnight:true},null);
};
function startDayAdvance(fromDay,lines,ended,endedDetail,digest){
  clearTimeout(dayAdvanceTimer);
  state.dayAdvance={fromDay,toDay:fromDay+1,lines:lines.length?lines:['今日工作已结算。'],cursor:window.OutcomeUI?Math.max(1,lines.length):0,ended,endedDetail,digest};
  renderDayAdvance();
  scheduleDayAdvance();
}
function talentRarityAttrs(person){
  const rarity=window.InternPool?.rarityOf(person);
  return rarity?`data-rarity="${rarity.id}"`:'';
}
function talentRarityBadge(person){
  const rarity=window.InternPool?.rarityOf(person);
  return rarity?`<span class="talent-rarity-badge" data-rarity="${rarity.id}" aria-label="稀有度：${rarity.label}" title="${rarity.label} · 初始品质，培养后保留卡色">${rarity.label}</span>`:'';
}
function recruitmentCardFace(person,position){
  return `${avatar(person,'recruit-full-portrait')}<div class="recruit-card-edition"><span>TALENT / ${String(position+1).padStart(2,'0')}</span>${talentRarityBadge(person)}</div><div class="recruit-card-identity"><span class="recruit-card-specialty">${esc(person.tag)}</span><h3>${esc(person.name)}</h3><p>${esc(person.role)}</p><div class="recruit-card-rule"></div><small>${esc(person.school)}</small><span class="recruit-card-major">${esc(person.major)}</span></div>`;
}
function recruitmentSummary(candidates){
  const cards=candidates.map((person,position)=>`<article class="recruit-summary-card" ${talentRarityAttrs(person)} aria-label="${esc(person.name)}，${esc(person.role)}，${window.InternPool?.rarityOf(person)?.label||''}"><div class="recruit-flip-front">${recruitmentCardFace(person,position)}</div></article>`).join('');
  const controls=candidates.length>4?`<div class="recruit-summary-controls"><button class="secondary" data-action="career-gallery-scroll" data-direction="-1" aria-label="向左查看候选人">←</button><span>左右滑动查看更多候选人</span><button class="secondary" data-action="career-gallery-scroll" data-direction="1" aria-label="向右查看候选人">→</button></div>`:'';
  return `<section class="recruit-summary"><div class="recruit-summary-rail" tabindex="0" aria-label="本轮候选人卡册">${cards}</div>${controls}</section>`;
}
function openRecruitmentReveal(){
  const reveal=state.recruitReveal,c=state.career;
  if(!reveal||!c)return;
  const candidates=reveal.ids.map(id=>people[id]).filter(p=>p&&p.revealed&&p.state!=='已过期');
  if(!candidates.length){state.recruitReveal=null;render();return;}
  const index=Math.min(reveal.index||0,candidates.length),current=candidates[index],flipped=!!reveal.flipped;
  const done=index>=candidates.length;
  const entering=!!reveal.intro&&!done&&!flipped;
  const deck=entering?`<div class="recruit-entrance-deck" aria-hidden="true">${[-1,1,-.55].slice(0,Math.min(3,candidates.length-1)).map((side,i)=>`<div class="recruit-shuffle-card" style="--side:${side};--tilt:${side*12}deg;--layer:${i}"><span>XIANGUANG TECHNOLOGY</span><b>✦</b><small>TALENT ARCHIVE</small></div>`).join('')}</div>`:'';
  const channel=Career.CHANNELS[reveal.channel]?.name||'招聘渠道';
  const card=current?`<section class="recruit-flip-stage" ${flipped?talentRarityAttrs(current):''}><div class="recruit-card-glow"></div>${deck}${flipped?`<article class="recruit-flip-card single is-open" data-action="career-reveal-next" role="button" tabindex="0" ${talentRarityAttrs(current)} aria-label="${index===candidates.length-1?'完成本轮揭晓':'查看下一张候选人卡牌'}"><div class="recruit-flip-face recruit-flip-back"><span>向光科技</span><b>候选人档案</b></div><div class="recruit-flip-face recruit-flip-front">${recruitmentCardFace(current,index)}</div></article>`:`<div class="recruit-flip-card single is-current" data-action="career-reveal-next" role="button" tabindex="${entering?-1:0}" aria-disabled="${entering}" aria-label="翻开第 ${index+1} 张候选人简历"><div class="recruit-flip-face recruit-flip-back"><i class="recruit-card-corner tl"></i><i class="recruit-card-corner br"></i><span>XIANGUANG TECHNOLOGY</span><b>候选人档案</b><strong>人才招募 · 封存件</strong><em>✦</em><small>${entering?'档案正在归位…':`第 ${index+1} 张 · 点击卡牌翻开`}</small></div><div class="recruit-flip-face recruit-flip-front"></div></div>`}</section>`:recruitmentSummary(candidates);
  const action=done?'进入候选人档案 →':index===candidates.length-1?'完成揭晓 →':'继续下一张 →';
  const footer=done?`<span>候选人只在本轮有效。</span>`:flipped?`<span>候选人只在本轮有效 · 下一张仍然未知。</span>`:`<span>候选人只在本轮有效 · 翻开后揭晓身份与稀有度。</span>`;
  const control=entering?'<span class="recruit-card-hint" role="status">档案交错中 · 即将为你呈现</span>':flipped||done?`<button class="primary" data-action="career-reveal-next">${action}</button>`:'<span class="recruit-card-hint">点击中间卡牌翻开简历</span>';
  modal('','', '',{cls:`recruit-reveal-dialog${done?' recruit-summary-dialog':''}`,customContent:`<div class="recruit-reveal${entering?' is-entering':''}" data-round="${String(c.recruitRound||1).padStart(2,'0')}"><header><span>RECRUITMENT DROP · 第 ${c.recruitRound} 轮</span><h2>${done?'本轮候选人已全部揭晓':flipped?'候选人已揭晓':'一份封存的候选人档案'}</h2><p>${done?'接下来请尽快完成面试与 Offer 判断；开始下一轮后，未推进的人选会离场。':flipped?`点击卡牌或下方按钮，${index===candidates.length-1?'完成本轮揭晓。':'收起这份简历，迎接下一张。'}`:`${channel} 为你送来 ${candidates.length} 份候选人档案。每次只能翻开一张。`}</p></header><div class="recruit-flip-progress"><span>${done?`已翻开 ${candidates.length} / ${candidates.length}`:`第 ${index+1} 张 / 共 ${candidates.length} 张`}</span><b>${entering?'档案整理中':done?'本轮已完成':flipped?'档案已解锁':'档案封存中'}</b></div>${card}<footer>${footer}${control}</footer></div>`});
  if(entering) scheduleRecruitmentEntrance(reveal);
}
function transitionRecruitmentCard(reveal,count){
  const dialog=document.getElementById('modal');
  const root=dialog?.querySelector('.recruit-reveal');
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const advance=()=>{
    reveal.index=Math.min((reveal.index||0)+1,count);
    reveal.flipped=false;
    openRecruitmentReveal();
  };
  if(!root||reduced){advance();return;}
  reveal.transitioning=true;
  // Timed phases also complete when animation events are suppressed.
  const phase=(node,cls,ms,complete)=>{
    node.inert=true;
    node.classList.add(cls);
    let timer;
    const cleanup=()=>{clearTimeout(timer);dialog.removeEventListener('close',onClose);};
    const onClose=()=>{
      if(dialog.open&&dialog.contains(node))return;
      cleanup();
      if(state.recruitReveal===reveal)reveal.transitioning=false;
    };
    dialog.addEventListener('close',onClose);
    timer=setTimeout(()=>{
      cleanup();
      if(state.recruitReveal!==reveal)return;
      if(!dialog.open||!dialog.contains(node)){reveal.transitioning=false;return;}
      node.inert=false;
      node.classList.remove(cls);
      complete();
    },ms);
  };
  phase(root,'is-card-leaving',320,()=>{
    advance();
    const incoming=dialog.querySelector('.recruit-reveal');
    phase(incoming,'is-card-arriving',440,()=>{
      reveal.transitioning=false;
      incoming.querySelector('.recruit-flip-card, footer button')?.focus({preventScroll:true});
    });
  });
}
// Visual-only opening: never redraw candidates or advance the reveal index.
function scheduleRecruitmentEntrance(reveal){
  const dialog=document.getElementById('modal');
  const root=dialog?.querySelector('.recruit-reveal.is-entering');
  if(!root)return;
  const card=root.querySelector('.recruit-flip-card');
  let timer;
  const cleanup=()=>{
    clearTimeout(timer);
    card.removeEventListener('animationend',onEnd);
    dialog.removeEventListener('close',onClose);
  };
  const finish=()=>{
    cleanup();
    if(state.recruitReveal!==reveal)return;
    reveal.intro=false;
    // A closed or replaced modal must never be brought back by a stale timer.
    if(!dialog.open||!dialog.contains(root))return;
    root.classList.remove('is-entering');
    root.classList.add('is-ready');
    root.querySelector('.recruit-entrance-deck')?.remove();
    card.setAttribute('aria-disabled','false');
    card.tabIndex=0;
    root.querySelector('.recruit-flip-progress b').textContent='档案封存中';
    root.querySelector('.recruit-card-hint').textContent='点击中间卡牌翻开简历';
    card.querySelector('.recruit-flip-back small').textContent='第 1 张 · 点击卡牌翻开';
  };
  const onEnd=e=>{if(e.target===card&&e.animationName==='talent-deck-lead')finish();};
  const onClose=()=>{
    // close() queues its event. Day advancement reopens this same dialog before
    // that old event arrives; it must not cancel the new recruitment entrance.
    if(dialog.open&&dialog.contains(root))return;
    cleanup();
    if(state.recruitReveal===reveal)reveal.intro=false;
  };
  card.addEventListener('animationend',onEnd);
  dialog.addEventListener('close',onClose);
  timer=setTimeout(finish,2500); // Fallback for disabled/interrupted CSS animations.
}
document.addEventListener('keydown',e=>{
  const card=e.target.closest?.('.recruit-flip-card[data-action="career-reveal-next"]');
  if(card&&(e.key==='Enter'||e.key===' ')){
    e.preventDefault();
    handleCareerAction('career-reveal-next',{});
  }
});
function startRecruitmentReveal(channel,ids,returnPage='interns'){
  const c=state.career;
  state.recruitReveal={channel,ids:ids.slice(),index:0,flipped:false,intro:!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,round:c.recruitRound};
  state.page=returnPage;state.channel=channel;state.filter='全部';state.query='';
  if(returnPage==='office')render();
  openRecruitmentReveal();
}
function recruitmentChannels(){
  const c=state.career;
  const active=Career.activeCandidates(c,people),hasRecruitment=active.length>0||c.campaigns.length>0;
  const expanded=state.showRecruitChannels??!active.length;
  const waiting=c.campaigns.length?`<section class="recruit-waiting" role="status"><span class="wait-icon">${I('clock')}</span><div><strong>等待简历反馈中</strong>${c.campaigns.map(x=>`<p>${Career.CHANNELS[x.channel].name} · ${x.ids.length} 份简历处理中 · 第 ${x.due} 个工作日反馈（还需 ${Math.max(0,x.due-c.day)} 天）</p>`).join('')}<small>点击「结束当天」推进时间，简历到达后会自动出现在候选人列表。</small></div></section>`:'';
  if(!expanded)return `<div class="recruit-toolbar"><span>${c.campaigns.length?'本轮招募已发起，正在等待渠道反馈':`本轮 ${active.length} 位候选人仅今天有效；进入下一天后，未发 Offer 的人选将离场。`}</span>${button(active.length?'发起新一轮招聘':'选择招聘渠道','career-show-channels','primary recruit-cta','plus')}</div>`+waiting;
  const descriptions={
    hr:{summary:'获知度高，简历质量稳定',salary:'期望上浮约 20%',icon:'building'},
    social:{summary:'流量大，人选风格多样',salary:'期望下调约 15%',icon:'chat'},
    peer:{summary:'内部信任度高，附推荐人反馈',salary:'正常，附背景反馈',icon:'people'}
  };
  return `<section class="recruit-launch"><div class="recruit-launch-head"><div><h2>选择下一轮招募渠道</h2><p>${active.length?`发起新一轮后，当前 ${active.length} 位未进入 Offer 流程的候选人会离场。`:c.campaigns.length?'本轮简历正在送达，暂时不能开启下一轮。':'比较各渠道的人数、反馈速度与薪资倾向，再决定从哪里开始。'}</p></div>${hasRecruitment?button('收起渠道','career-hide-channels','secondary'):''}</div><div class="launch-grid">${Object.entries(Career.CHANNELS).map(([id,r])=>{
    const remaining=Career.available(c,people,id).length,ready=c.channelReady[id]||0;
    const odds=Career.recruitOdds(c,id,people);
    const rates=Object.entries(odds.weights).map(([rarity,basisPoints])=>
      `${InternPool.RARITIES[rarity].label} ${basisPoints/100}%`).join(' · ');
    const locked=window.Tasks&&!Tasks.can(c,id);
    const unavailable=locked||c.campaigns.length||ready>c.day||remaining===0;
    const reason=c.campaigns.length?'等待本轮结果':remaining===0?'暂无可招募人选':ready>c.day?`第 ${ready} 天可再招募`:'开始本轮';
    const task=c.taskProgress,details=id==='peer'?`新人谈话 ${Object.keys(task?.facts?.welcomes||{}).length?1:0}/1 · 验收 ${Math.min(1,Object.keys(task?.facts?.reviews||{}).length)}/1`:`有效面试 ${Math.min(2,Object.keys(task?.facts?.interviews||{}).length)}/2 · 验收 ${Math.min(3,Object.keys(task?.facts?.reviews||{}).length)}/3`;
    const info=descriptions[id];
    const status=locked?'待解锁':c.campaigns.length?'本轮进行中':r.delay===0?'立即反馈':`${r.delay} 天后反馈`;
    return `<article class="launch-card channel-${id} ${locked?'channel-locked':''}">
      <div class="launch-card-head"><span class="launch-card-icon">${I(info.icon)}</span><span class="launch-card-title"><h3>${esc(r.name)}</h3><small>${info.summary}</small></span><b class="launch-card-status">${status}</b></div>
      <dl class="launch-facts">
        <div><dt>招募规模</dt><dd class="scale-dd" aria-label="约 ${r.count} 人" title="约 ${r.count} 人"><span class="scale-icons" aria-hidden="true">${Array.from({length:r.count},(_,i)=>`<svg class="scale-person" viewBox="0 0 24 24" style="--i:${i}"><circle cx="12" cy="7.2" r="4.1"/><path d="M3.8 21.2c.5-5 3.6-8 8.2-8s7.7 3 8.2 8z"/></svg>`).join('')}</span><b class="scale-num">${r.count}</b></dd></div>
        <div><dt>单份简历概率</dt><dd data-recruit-odds="${id}">${rates}</dd></div>
        <div><dt>行业声望</dt><dd>${odds.prestige}${odds.prestige<100?` · 距紫卡解锁还差 ${100-odds.prestige}`:''}</dd></div>
        <div><dt>薪资倾向</dt><dd>${info.salary}</dd></div>
        <div><dt>反馈时间</dt><dd>${r.delay===0?'立即':`${r.delay} 天后`}</dd></div>
        <div><dt>冷却时间</dt><dd>${r.cooldown} 天 · 本局剩余 ${remaining} 人</dd></div>
      </dl>
      ${odds.firstWebsite?'<p class="task-condition">首轮官网固定 1 张红卡，其余简历按上方概率抽取。</p>':''}
      ${locked?`<p class="task-condition">解锁进度 · ${details}</p>`:''}
      ${locked?`<button class="secondary" data-task-action="open" data-task-id="${id==='peer'?'M09':'M12'}">查看解锁条件</button>`:`<button class="${unavailable?'secondary':'primary'}" data-action="career-recruit" data-channel-id="${id}" ${unavailable?'disabled':''}>${reason}</button>`}
    </article>`;
  }).join('')}</div></section>`;
}
function careerStatus(p){
  if(!p.offer)return '';
  const c=state.career;
  /* P4 人才市场行情：已入职成员显示动态市场价，低于行情标警示 */
  const marketNote=(p.state==='已入职'&&window.Mindset&&p.mindset)?(()=>{
    const mk=window.Mindset.marketOf(p),pay=p.offer.salary;
    const below=pay<mk*0.95;
    return `<small class="market-note ${below?'below':''}" title="市场行情随能力成长与月份自然上涨">${below?'⚠':'行情'} ¥${mk}/天${below?' · 薪资低于行情':''}</small>`;
  })():'';
  return `<div class="career-status"><strong>${esc(p.state)} · 日薪 ¥${p.offer.salary}</strong><p>${p.state==='已发Offer'?`第 ${p.offer.replyDay} 天回复`:p.state==='待入职'?`第 ${p.offer.joinDay} 天入职`:p.state==='议价中'?`希望调整至 ¥${p.offer.counter}，第 ${p.offer.expires} 天到期`:p.state==='已入职'?`第 ${p.joinedDay} 天入职`:''}${marketNote}</p>${p.state==='议价中'?`<button class="primary" data-action="career-counter" data-id="${p.id}">同意议价</button>`:''}${['已发Offer','议价中','待入职'].includes(p.state)?` <button class="secondary" data-action="career-cancel" data-id="${p.id}">撤回 Offer</button>`:''}${window.MemberWelcomeUI?.button(p)||''}</div>`;
}
function mindsetPanel(p){
  if(p.state!=='已入职'||!p.mindset)return '';
  const m=p.mindset,c=state.career;
  const moraleColor=m.morale>=60?'#52c41a':m.morale>=40?'#faad14':'#cf1322';
  const tags=[];
  if(m.flags.noticeGiven)tags.push(['已提离职','risk']);
  if(m.slacking)tags.push(['摸鱼中','warn']);
  else if(m.morale<40)tags.push(['士气低迷','warn']);
  const termEnd=(window.Mindset&&Mindset.termWorkdays)?Mindset.termWorkdays(p):null;
  if(termEnd){const left=termEnd-m.workedDays;if(left>0&&left<=5)tags.push(['实习期将尽','warn']);}
  if(window.Mindset&&Mindset.isHopper(p)&&m.workedDays>=Mindset.AUTUMN_MIN-5&&!m.flags.noticeGiven)tags.push(['秋招跑路预警','risk']);
  if(m.loyalty>=75&&m.morale>=60)tags.push(['状态稳定','good']);
  const talkedToday=m.talkDay===c.day;
  return `<div class="mindset-panel">
    <div class="mindset-gauge"><span>士气</span><div class="mindset-bar"><i style="width:${Math.round(m.morale)}%;background:${moraleColor}"></i></div><strong>${Math.round(m.morale)}</strong></div>
    <div class="mindset-gauge"><span>忠诚</span><div class="mindset-bar"><i style="width:${Math.round(m.loyalty)}%;background:#3075fa"></i></div><strong>${Math.round(m.loyalty)}</strong></div>
    ${tags.length?`<div class="mindset-tags">${tags.map(([t,k])=>`<span class="mindset-tag ${k}">${t}</span>`).join('')}</div>`:''}
    <div class="mindset-actions">
      <button class="secondary" data-action="mindset-raise" data-id="${p.id}" ${''}>加薪</button>
      <button class="soft" data-action="mindset-talk" data-id="${p.id}" ${talkedToday?'disabled':''}>${talkedToday?'今日已谈心':'谈心'}</button>
    </div>
  </div>`;
}
function messagesPage(readerId){
  const c=state.career;
  if(!c||!window.Spine)return heading('消息','开始游戏后查看上级消息。');
  Spine.ensure(c,people);
  const sp=Spine.summary(c);
  const deltaChip=(n,v,cls)=>v?`<span class="spine-delta ${v>0?'up':'down'} ${cls}">${n} ${v>0?'+':''}${v}</span>`:'';
  const senders=Spine.SENDERS||{};
  const senderOf=m=>m.callPerson||senders[m.from]||senders.boss||{name:'周砚',title:'产品总监',short:'周'};
  const av=(m,big)=>{const snd=senderOf(m),draw=typeof window!=='undefined'&&typeof window.avatar==='function'?window.avatar:null;return `<span class="ibx-av ${m.from||'boss'}${big?' lg':''}">${draw&&Number.isInteger(snd.portraitId)?draw({name:snd.name,npcId:snd.key,portraitId:snd.portraitId},'ibx-portrait'):esc(snd.short)}</span>`;};
  // 兼容旧存档：早期待验收消息没有 projectTarget，按项目名/任务名回溯匹配。
  const projectTargetOf=m=>{
    if(m.projectTarget)return m.projectTarget;
    if(!/验收|开发完成|还验不验/.test(`${m.subject||''}${m.text||''}`))return null;
    const hay=`${m.subject||''}\n${m.text||''}`;
    const projects=(c.projects||[]).filter(pr=>!pr.settled);
    for(const pr of projects){
      const task=(pr.tasks||[]).find(t=>t.status==='待验收'&&(hay.includes(t.name)||hay.includes(pr.name)));
      if(task)return {projectId:pr.id,productId:pr.productId||null,taskId:task.id};
    }
    const pr=projects.find(x=>(x.tasks||[]).some(t=>t.status==='待验收'));
    const task=pr?.tasks?.find(t=>t.status==='待验收');
    return pr&&task?{projectId:pr.id,productId:pr.productId||null,taskId:task.id}:null;
  };

  const isUrgent=m=>m.kind==='decision'&&m.resolved===null;
  const records=readerId!=null?c.spine.messages:(window.OfficeMessages?.history(c)||c.spine.messages);
  const urgentCount=records.filter(isUrgent).length;
  // 待回复事项始终置顶；同组内保持最新在上。
  const all=(records||[]).slice().sort((a,b)=>Number(isUrgent(b))-Number(isUrgent(a))||b.id-a.id);
  const arrivedUnread=all.filter(m=>!m.read).length;
  const filter=state.msgFilter||'all';
  const shown=all.filter(m=>filter==='all'?true:filter==='urgent'?isUrgent(m):filter==='unread'?!m.read:m.from===filter);
  const sel=all.find(m=>m.id===(readerId??state.msgId))||all.find(isUrgent)||all.find(m=>!m.read)||all[0];
  const filters=[['all','全部'],['urgent',`紧急${urgentCount?` ${urgentCount}`:''}`],['unread','未读'],['boss','直属上级'],['hr','HR'],['rd','研发']];

  const rows=shown.length?shown.map(m=>{
    const snd=senderOf(m);
    const urgent=isUrgent(m);
    const tag=urgent?'<b class="ibx-tag dec">必须回复</b>':m.kind==='alert'?'<b class="ibx-tag alt">预警</b>':(m.report?'<b class="ibx-tag wr">周报</b>':(m.monthlyReport?'<b class="ibx-tag mo">战报</b>':''));
    return `<button class="ibx-row${m.read?'':' unread'}${urgent?' urgent':''}${sel&&m.id===sel.id?' active':''}" data-action="msg-open" data-id="${m.id}">
      ${av(m)}
      <span class="ibx-row-main"><strong>${esc(m.subject||m.text.slice(0,20))}</strong><small>${esc(snd.name)} · 第 ${m.day} 个工作日</small></span>
      ${tag}${m.read?'':'<i class="ibx-dot"></i>'}
    </button>`;
  }).join(''):'<div class="empty">这个筛选下没有消息。</div>';

  const readPane=sel?(function(){
    const snd=senderOf(sel), decided=sel.kind==='decision'&&sel.resolved!==null;
    const projectTarget=projectTargetOf(sel);
    const projectBar=projectTarget?`<div class="ibx-project-jump"><div><b>该任务正在等待你的验收</b><span>打开对应项目与任务卡，立即进行评审。</span></div><button class="primary" data-action="message-open-project" data-project-id="${esc(projectTarget.projectId)}" data-product-id="${esc(projectTarget.productId||'')}" data-task-id="${esc(projectTarget.taskId||'')}">前往项目验收 →</button></div>`:'';
    // 向光奖来信：阅读窗格底部挂报名/查看入口，点击弹出评选弹窗
    const contestBar=(window.Contest&&/向光奖/.test(sel.subject||''))?(function(){
      if(sel.contestCeremonyMonth){
        const rec=(Contest.ensure(c).history||[]).find(h=>h.month===sel.contestCeremonyMonth);
        const seen=!!rec?.ceremonySeen;
        return `<div class="ibx-contest-bar ceremony-invite"><span class="ibx-contest-trophy">${contestIcon('trophy')}</span><div><strong>${seen?'向光奖 · 开奖礼回放':'向光奖 · 开奖礼入场函'}</strong><small>${seen?'完整排名已经解封，可随时重温揭晓时刻。':'终审结果已经封存，请进入现场逐项见证揭晓。'}</small></div><button class="primary" data-action="contest-ceremony" data-month="${esc(sel.contestCeremonyMonth)}">${seen?'重温现场':'进入开奖现场'}</button></div>`;
      }
      const st=Contest.statusOf(c);
      const hint={open:`报名窗口开放中（${Contest.ENROLL_OPEN}–${Contest.ENROLL_CLOSE} 日），截止后不可变更。`,pending:'报名已截止，月底最后一个工作日结算后开奖。',preview:`报名窗口本月 ${Contest.ENROLL_OPEN} 日开启。`,ineligible:'本月为观察期，下月起开放参评。'}[st];
      const label=st==='open'?'立即报名':'查看评选';
      return `<div class="ibx-contest-bar"><span class="ibx-contest-trophy">${contestIcon('trophy')}</span><div><strong>向光奖</strong><small>${hint}</small></div><button class="primary" data-action="contest-open">${label}</button></div>`;
    })():'';
    const urgent=isUrgent(sel);
    return `<section class="panel ibx-read${urgent?' urgent':''}">
      <header class="ibx-read-head">${av(sel,true)}<div><strong>${esc(snd.name)}</strong><small>${esc(snd.title)} · 第 ${sel.day} 个工作日${sel.kind==='alert'?' · 预警':''}${sel.kind==='decision'&&!decided?' · 待回复':''}</small></div></header>
      ${urgent?'<div class="ibx-urgent-banner"><b>紧急事项 · 必须回复</b><span>完成选择后，才能结束当天。</span></div>':''}
      <h2 class="ibx-subject">${esc(sel.subject||'（无标题）')}</h2>
      ${sel.report?weeklyCover(sel):sel.monthlyReport?monthlyCover(sel):`<div class="ibx-body">${esc(sel.text).replace(/\n/g,'<br>')}</div>`}
      ${projectBar}
      ${window.LeagueMatchdayUI?.messageBar(c,sel)||''}
      ${window.MemberWelcomeUI?.messageBar(sel)||''}
      ${window.LeadershipCallsUI?.messageBar(sel)||''}
      ${contestBar}
      ${window.MeetingUI?.supports(sel)?window.MeetingUI.messageBar(sel):sel.kind==='decision'?(decided?`<div class="spine-chosen">你回复：「${esc(sel.options[sel.resolved].label)}」<div class="spine-deltas">${deltaChip('信任',sel.result.trust,'t')}${deltaChip('压力',sel.result.pressure,'p')}${deltaChip('幸福感',sel.result.wellbeing,'w')}</div></div>`:`<div class="spine-opts">${sel.options.map((o,i)=>`<button class="spine-opt" data-action="spine-decision" data-msg-id="${sel.id}" data-opt="${i}">${esc(o.label)}</button>`).join('')}</div>`):''}
    </section>`;
  })():'<section class="panel ibx-read"><div class="empty">选择左侧的一条消息阅读。</div></section>';

  if(readerId!=null)return readPane;
  return heading('消息记录','查看办公楼层已经送达的消息、回应与会议纪要。尚未完成的沟通可返回办公楼层继续。')+'<button class="secondary" data-page="office">返回办公楼层 →</button>'+
    `<div class="ibx-layout">
      <section class="panel ibx-list">
        <div class="ibx-list-head"><strong>历史记录</strong><span class="muted${urgentCount?' urgent':''}">${urgentCount?`${urgentCount} 项必须回复`:arrivedUnread?`${arrivedUnread} 未读`:'全部已读'}</span></div>
        <div class="ibx-filters">${filters.map(([k,n])=>`<button class="${filter===k?'active':''}" data-action="msg-filter" data-msgfilter="${k}">${n}</button>`).join('')}</div>
        <div class="ibx-rows">${rows}</div>
      </section>
      ${readPane}
    </div>`;
}
function teamPage(){
  const members=people.filter(p=>p.state==='已入职'),pending=people.filter(p=>['已发Offer','议价中','待入职'].includes(p.state));
  const departed=people.filter(p=>p.state==='已离职');
  const card=p=>`<article class="team-card" ${talentRarityAttrs(p)}><div class="team-portrait-wrap" data-action="open-intern-fullscreen" data-id="${p.id}" style="cursor:pointer" title="点击打开单独全屏人员档案">${avatar(p,'team-portrait')}<span class="team-status-badge ${p.state==='已入职'?'joined':''}">${esc(p.state)}${(p.recoveringUntil||0)>=state.career.day?' · 休整':''}</span></div><div class="team-card-body"><div class="team-identity"><div><h3 style="cursor:pointer" data-action="open-intern-fullscreen" data-id="${p.id}" title="点击打开单独全屏人员档案">${esc(p.name)}</h3>${talentRarityBadge(p)}<p>${esc(p.role)} · ${p.age} 岁</p><small>${esc(p.school)} · ${esc(p.major)}</small></div></div>${careerStatus(p)}${memberGrowth(p)}${mindsetPanel(p)}</div></article>`;
  const departedCard=p=>`<article class="team-card departed" ${talentRarityAttrs(p)}><div class="team-card-body"><div class="team-identity"><h3>${esc(p.name)}</h3>${talentRarityBadge(p)}<p>${esc(p.role)}</p><small>第 ${p.leftDay||'?'} 个工作日离开</small></div><div class="career-status"><strong>已离职</strong><p>${esc(p.leaveReason||'')}</p></div></div></article>`;
  return `<div class="row between heading"><div><h1>我的团队</h1></div></div><div class="team-grid${members.length?'':' grid-empty'}">${members.length?members.map(card).join(''):'<div class="panel empty">还没有成员入职。完成面试并发出 Offer，结束当天后等待回复。</div>'}</div><h3>待回复与待入职 · ${pending.length} 人</h3><div class="team-grid${pending.length?'':' grid-empty'}">${pending.length?pending.map(card).join(''):'<div class="panel empty">暂无待处理 Offer。</div>'}</div>${departed.length?`<h3>已离职 · ${departed.length} 人</h3><div class="team-grid">${departed.map(departedCard).join('')}</div>`:''}`;
}

function openMentorModal(menteeId){
  const c = state.career;
  if(!c) return;
  Mindset.ensure(c, people);
  const mentee = people[menteeId];
  if(!mentee) return;
  const menteeCa = Project.average(mentee.archetype.realAbilities);
  const currentMentor = mentee.mindset?.mentorId != null ? people[mentee.mindset.mentorId] : null;

  const teammates = people.filter(p => p.state === '已入职' && p.id !== mentee.id)
    .sort((a,b) => Project.average(b.archetype.realAbilities) - Project.average(a.archetype.realAbilities));

  const rows = teammates.map(t => {
    const tCa = Project.average(t.archetype.realAbilities);
    const tPa = Project.average(t.development?.caps || t.archetype.realAbilities);
    const mentees = (t.mindset?.mentees || []).filter(id => people[id]?.state === '已入职');
    const isFull = mentees.length >= 2 && !mentees.includes(mentee.id);
    const isLower = tCa < menteeCa;
    const isCurrent = currentMentor && currentMentor.id === t.id;
    const disabled = isCurrent || isFull || isLower;

    const abilities = t.archetype?.realAbilities || {};
    let topSkill = 'product', topScore = -1;
    for(const [sk, sc] of Object.entries(abilities)){
      if(sc > topScore){ topScore = sc; topSkill = sk; }
    }
    const skillName = Project.skills?.[topSkill] || topSkill;

    return `<article class="team-modal-row ${isCurrent ? 'is-current' : ''}">
      ${avatar(t, 'team-modal-av')}
      <div class="tmr-info">
        <div class="tmr-name"><strong>${esc(t.name)}</strong><span>${esc(t.role)}</span></div>
        <small>${esc(t.school)} · ${esc(t.major)}</small>
        <div class="tmr-facts">
          <span>CA <b>${tCa}</b></span>
          <span>PA ${tPa}</span>
          <span class="tmr-specialty">专长: ${skillName} <b>${topScore}</b></span>
          ${mentees.length ? `<span class="tmr-mentees">在带: ${mentees.map(id => people[id]?.name).filter(Boolean).join('、')}</span>` : ''}
        </div>
      </div>
      <div class="tmr-action">
        ${isCurrent ? '<span class="tmr-badge current">当前导师</span>' :
          isLower ? '<span class="tmr-badge warn" title="导师综合能力需不低于学员">能力未达标</span>' :
          isFull ? '<span class="tmr-badge muted">带教名额已满</span>' :
          `<button class="primary btn-sm" data-action="career-mentor-confirm" data-mentee-id="${mentee.id}" data-mentor-id="${t.id}" ${disabled ? 'disabled' : ''}>${'安排导师'}</button>`}
      </div>
    </article>`;
  }).join('');

  modal('','','',{cls:'team-mentor-dialog',customContent:`<div class="team-modal-shell">
    <header class="team-modal-header">
      <div>
        <span class="tm-eyebrow">MENTORSHIP · 师徒传帮带</span>
        <h2>为 ${esc(mentee.name)} 安排导师导师</h2>
        <p>当前 CA <b>${menteeCa}</b> · 结对期间学员获得 <b>+50% 实践经验加速</b>与每日导师言传身教，导师获得忠诚度与责任感提升。</p>
      </div>
      <button class="tm-close" data-action="close" aria-label="关闭">×</button>
    </header>
    ${currentMentor ? `
      <div class="tm-current-box">
        <div>
          <span>当前带教导师</span>
          <strong>${esc(currentMentor.name)}</strong>
          <small>CA ${Project.average(currentMentor.archetype.realAbilities)} · ${esc(currentMentor.role)}</small>
        </div>
        <button class="danger-soft btn-sm" data-action="career-mentor-remove" data-id="${mentee.id}">解除导师关系</button>
      </div>
    ` : ''}
    <div class="team-modal-title"><h3>可结对的资深队友 <span>${teammates.length}</span></h3><span>按综合能力 CA 排序</span></div>
    <div class="team-modal-scroll">
      ${teammates.length ? rows : '<div class="team-modal-empty">团队中暂无其他在职成员。</div>'}
    </div>
  </div>`});
}

function openReassignModal(personId){
  const c = state.career;
  if(!c) return;
  Project.ensure(c, people);
  const p = people[personId];
  if(!p) return;
  const ca = Project.average(p.archetype.realAbilities);
  const curTask = Project.activeTask(c, p.id);
  const curScore = curTask ? Math.round(Project.score(p, curTask)) : null;

  const activeProjects = (c.projects || []).filter(pr => !pr.settled);
  const allTasks = [];
  for(const pr of activeProjects){
    for(const t of (pr.tasks || [])){
      if(['待验收','已验收'].includes(t.status)) continue;
      if(!Project.unlocked(c, t)) continue;
      allTasks.push({ project: pr, task: t });
    }
  }

  const rows = allTasks.map(({ project, task: t }) => {
    Project.ensureTaskSeats(t);
    const isCurrent = curTask && curTask.id === t.id;
    const score = Math.round(Project.score(p, t));
    const scoreClass = score >= 65 ? 'good' : score >= 50 ? 'mid' : 'warn';
    const scoreText = score >= 65 ? '高度契合' : score >= 50 ? '较为匹配' : '匹配偏低';

    const hasOpenSeat = t.seats.some(s => s.unlocked && s.assignee === null);
    const hasLockedSeat = t.seats.some(s => !s.unlocked);

    let actionBtn = '';
    if(isCurrent){
      actionBtn = '<span class="tmr-badge current">当前负责</span>';
    } else if(hasOpenSeat){
      actionBtn = `<button class="primary btn-sm" data-action="career-reassign-confirm" data-id="${p.id}" data-task-id="${t.id}" ${''}>${'调入此任务'}</button>`;
    } else if(hasLockedSeat){
      actionBtn = `<button class="secondary btn-sm" data-action="career-reassign-unlock" data-id="${p.id}" data-task-id="${t.id}" ${''}>${'解锁并调入'}</button>`;
    } else {
      actionBtn = '<span class="tmr-badge muted">席位已满</span>';
    }

    return `<article class="team-modal-row ${isCurrent ? 'is-current' : ''}">
      <div class="tmr-info">
        <div class="tmr-name"><strong>${esc(t.name)}</strong><span class="tmr-proj-tag">${esc(project.name)}</span></div>
        <div class="tmr-facts">
          <span class="tmr-score ${scoreClass}">${scoreText} <b>${score}分</b></span>
          <span>进度 ${Math.round(t.progress / t.effort * 100)}%</span>
          <span>席位 ${t.seats.filter(s => s.assignee !== null).length}/${t.seats.length}</span>
        </div>
      </div>
      <div class="tmr-action">
        ${actionBtn}
      </div>
    </article>`;
  }).join('');

  modal('','','',{cls:'team-reassign-dialog',customContent:`<div class="team-modal-shell">
    <header class="team-modal-header">
      <div>
        <span class="tm-eyebrow">REASSIGNMENT · 团队调岗</span>
        <h2>${esc(p.name)} · 调岗与任务分配</h2>
        <p>${esc(p.role)} · CA <b>${ca}</b> · 直接调整成员当前负责的项目任务</p>
      </div>
      <button class="tm-close" data-action="close" aria-label="关闭">×</button>
    </header>
    <div class="tm-current-box">
      <div>
        <span>当前在岗状态</span>
        <strong>${curTask ? esc(curTask.name) : '空闲待命'}</strong>
        <small>${curTask ? `当前任务匹配度 <b>${curScore}分</b>${curScore < 45 ? ' · ⚠ 匹配度偏低，建议调岗' : ''}` : '尚未指派至任何项目任务，可立即安排'}</small>
      </div>
      ${curTask ? `<button class="danger-soft btn-sm" data-action="career-reassign-unassign" data-id="${p.id}">转为空闲（下岗）</button>` : ''}
    </div>
    <div class="team-modal-title"><h3>可调入的项目任务 <span>${allTasks.length}</span></h3><span>显示正在进行中及已解锁的任务</span></div>
    <div class="team-modal-scroll">
      ${allTasks.length ? rows : '<div class="team-modal-empty">当前没有正在推进中的项目任务，请先前往「项目」页立项。</div>'}
    </div>
  </div>`});
}

function analyticsPage(){
  const c=state.career;
  if(!c)return `<div class="analytics-page"><section class="analytics-toolbar panel"><div class="at-title"><h2>数据</h2><span>开始游戏后查看产品运营数据。</span></div></section></div>`;
  const launched=[...(c.products||[]),c.product].filter((p,i,a)=>p?.latestLaunch&&a.findIndex(x=>x===p||x?.id===p.id)===i);
  if(!launched.length){
    return `<div class="analytics-page"><section class="analytics-toolbar panel"><div class="at-title"><h2>数据</h2><span>产品上线后，这里将实时展示用户增长与运营数据。</span></div></section>`+
      `<div class="analytics-empty panel"><span>PRODUCT ANALYTICS</span><h2>📊 产品还没有上线</h2><p>完成主线项目的全部验收并结项后，产品将正式上线，<br>这里会实时展示用户数据。每一天都能看到新增用户数、日活和用户的声音。</p><button class="primary" data-page="projects">前往项目页 →</button></div></div>`;
  }
  const activeProduct=c.product;
  try{for(const p of launched){c.product=p;window.Analytics?.ensure(c);}}finally{c.product=activeProduct;}
  const requested=state.analyticsProductId||'all';
  const selected=launched.find(p=>p.id===requested);
  const scopeProducts=selected?[selected]:launched;
  if(requested!=='all'&&!selected)state.analyticsProductId='all';
  const isAll=!selected;
  const snapshot=product=>{
    const launch=product.latestLaunch,stats=product.dailyStats||[],last=stats.at(-1);
    const latest=last&&last.day>=launch.day?last:null,prev=latest&&stats.length>1?stats.at(-2):null;
    const total=Math.max(latest?.totalUsers||0,last?.totalUsers||0,launch.users||0);
    return {product,launch,stats,latest,prev,total,dau:latest?.dau??Math.ceil(total*launch.retention/100*.6),newUsers:latest?.newUsers||0,retention:latest?.retention7d??launch.retention,satisfaction:latest?.satisfaction??launch.satisfaction};
  };
  const snaps=scopeProducts.map(snapshot),weight=snaps.reduce((n,s)=>n+s.total,0)||1;
  const total=snaps.reduce((n,s)=>n+s.total,0),dau=snaps.reduce((n,s)=>n+s.dau,0),newU=snaps.reduce((n,s)=>n+s.newUsers,0);
  const ret=Math.round(snaps.reduce((n,s)=>n+s.retention*s.total,0)/weight);
  const sat=Math.round(snaps.reduce((n,s)=>n+s.satisfaction*s.total,0)/weight);
  const dauPrev=snaps.reduce((n,s)=>n+(s.prev?.dau??s.dau),0);
  const dauDiff=dau-dauPrev;
  const dauPct=dauPrev?Math.round(Math.abs(dauDiff)/dauPrev*100):0;
  const previousNew=snaps.reduce((n,s)=>n+(s.prev?.newUsers||0),0);
  const prevTotal=snaps.reduce((n,s)=>n+(s.prev?.totalUsers??s.total),0);
  const totalDiff=total-prevTotal;
  const metricIcon=(kind)=>{
    const paths={user:'<circle cx="16" cy="10" r="5"/><path d="M6 28v-4a10 10 0 0 1 20 0v4Z"/>',bars:'<path d="M5 19h4v10H5zM14 12h4v17h-4zM23 4h4v25h-4z"/>',growth:'<circle cx="12" cy="10" r="5"/><path d="M3 28v-4a9 9 0 0 1 18 0v4ZM25 13v12m-6-6h12"/>',pie:'<path d="M17 2v13h13A13 13 0 0 0 17 2ZM12 6a12 12 0 1 0 14 14H12Z"/>'};
    return `<svg viewBox="0 0 32 32" aria-hidden="true">${paths[kind]}</svg>`;
  };
  const kpiCard=(label,value,sub,cls,icon)=>`<div class="analytics-kpi-card panel metric-${icon}"><i class="metric-icon">${metricIcon(icon)}</i><div class="analytics-kpi-top"><span class="kpi-label">${label}</span></div><div class="kpi-value">${value}</div><div class="kpi-delta ${cls}">${sub}</div>${icon==='pie'?`<div class="retention-ring" style="--retention:${Math.max(0,Math.min(100,ret))}%" aria-hidden="true"></div>`:''}</div>`;
  const retColor=ret>=40?'up':ret>=25?'':'down';
  const kpis=`<div class="analytics-kpi">${
    kpiCard('累计注册用户',total.toLocaleString(),totalDiff>0?`较昨日 +${totalDiff.toLocaleString()}`:totalDiff<0?`较昨日 -${Math.abs(totalDiff).toLocaleString()}`:'与昨日持平',totalDiff>0?'up':totalDiff<0?'down':'','user')+
    kpiCard('日活用户 DAU',dau.toLocaleString(),dauDiff>0?`较昨日 ↑${dauPct}%`:dauDiff<0?`较昨日 ↓${dauPct}%`:'较昨日持平',dauDiff>0?'up':dauDiff<0?'down':'','bars')+
    kpiCard('今日新增',`+${newU}`,newU>previousNew?'增长加速':newU<previousNew?'较昨日放缓':'趋势稳定',newU>previousNew?'up':newU<previousNew?'down':'','growth')+
    kpiCard('7 日留存',ret+'%',`满意度 ${sat} / 100`,retColor,'pie')
  }</div>`;
  const days=[...new Set(scopeProducts.flatMap(p=>[p.latestLaunch.day,...(p.dailyStats||[]).map(x=>x.day)]))].sort((a,b)=>a-b).slice(-14);
  const chartDays=days.map(day=>{
    let row={day,totalUsers:0,dau:0,newUsers:0};
    for(const p of scopeProducts){
      const launch=p.latestLaunch;if(day<launch.day)continue;
      const history=(p.dailyStats||[]).filter(x=>x.day<=day),last=history.at(-1);
      row.totalUsers+=last?.totalUsers??launch.users??0;
      row.dau+=last?.dau??Math.ceil((launch.users||0)*launch.retention/100*.6);
      if(last?.day===day)row.newUsers+=last.newUsers||0;
    }
    return row;
  });
  let chartSvg='';
  if(chartDays.length>=2){
    const W=800,H=220,L=48,R=78,T=22,B=34;
    // Both series share one count axis; never independently normalize DAU.
    const peak=Math.max(1,...chartDays.flatMap(d=>[d.totalUsers,d.dau]));
    const magnitude=10**Math.floor(Math.log10(peak));
    const step=Math.ceil(peak/4/magnitude*10)/10*magnitude;
    const ceiling=step*4,plotW=W-L-R,base=H-B;
    const x=i=>L+i*plotW/(chartDays.length-1),y=v=>base-v/ceiling*(base-T);
    const points=key=>chartDays.map((d,i)=>`${x(i)},${y(d[key])}`).join(' ');
    const grid=Array.from({length:5},(_,i)=>{const v=step*i;return `<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="#245375" stroke-dasharray="3 3"/><text x="${L-12}" y="${y(v)+4}" text-anchor="end" fill="#b0cbe7" font-size="11">${Math.round(v).toLocaleString()}</text>`}).join('');
    const labels=chartDays.map((d,i)=>i%Math.ceil(chartDays.length/7)===0||i===chartDays.length-1?`<line x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${base}" stroke="#204664" stroke-dasharray="3 3"/><text x="${x(i)}" y="${H-9}" text-anchor="middle" fill="#b0cbe7" font-size="11">第${d.day}天</text>`:'').join('');
    const lines=[['totalUsers','#4987ff'],['dau','#64ed79']].map(([key,color])=>`<polyline points="${points(key)}" fill="none" stroke="${color}" stroke-width="2.5" ${key==='dau'?'stroke-dasharray="7 4"':''}/>${chartDays.map((d,i)=>`<circle cx="${x(i)}" cy="${y(d[key])}" r="${i===chartDays.length-1?4.5:3}" fill="${i===chartDays.length-1?'#e8f7ff':color}" stroke="${color}" stroke-width="2">${key==='dau'?`<title>第 ${d.day} 天·DAU ${d[key]}</title>`:`<title>第 ${d.day} 天·累计用户 ${d[key]}</title>`}</circle>`).join('')}<text x="${W-R+12}" y="${y(chartDays.at(-1)[key])+4}" fill="${color}" font-size="14" font-weight="700">${chartDays.at(-1)[key].toLocaleString()}</text>`).join('');
    chartSvg=`<section class="analytics-chart-wrap panel"><header><div><span>GROWTH TREND</span><h3>${isAll?'全产品增长趋势':esc(selected.name)+' · 增长趋势'}</h3></div><div class="chart-legend"><span class="legend-total">● 累计用户</span><span class="legend-dau">━ ● DAU</span></div></header><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="最近 ${chartDays.length} 个工作日的累计用户和日活趋势，共用用户数刻度"><defs><linearGradient id="analytics-area" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1879dd" stop-opacity=".35"/><stop offset="1" stop-color="#1879dd" stop-opacity=".02"/></linearGradient></defs><text x="8" y="12" fill="#b0cbe7" font-size="10">用户数</text>${grid}${labels}<polygon points="${L},${base} ${points('totalUsers')} ${W-R},${base}" fill="url(#analytics-area)"/><path d="M${L} ${T}V${base}H${W-R}" fill="none" stroke="#6390ac"/>${lines}</svg></section>`;
  }else{
    chartSvg='<section class="analytics-chart-wrap panel"><header><div><span>GROWTH TREND</span><h3>增长趋势</h3></div></header><div class="empty">数据不足两天，趋势图将在明天生成。</div></section>';
  }
  const allMs=window.Analytics?.MILESTONES||[];
  const streak={id:'streak_3',label:'连续 3 天 DAU 增长',tier:2};
  const mlList=isAll?scopeProducts.flatMap(p=>Object.entries(p.milestones||{}).map(([id,done])=>({product:p,done,spec:[...allMs,streak].find(m=>m.id===id)}))).sort((a,b)=>b.done.day-a.done.day).slice(0,8).map(x=>`<span class="analytics-milestone done">✅ <b>${esc(x.product.name)}</b> · ${esc(x.spec?.label||'增长里程碑')}（第 ${x.done.day} 天）</span>`).join('')||'<div class="empty">所有产品都还在向第一个增长里程碑前进。</div>':[...allMs,streak].map(m=>{const done=selected.milestones?.[m.id];return `<span class="analytics-milestone ${done?'done':'pending'}">${done?'✅':'🔲'} ${m.label}${done?`（第 ${done.day} 天）`:''}</span>`;}).join('');
  const sentimentEmoji={positive:'😊',neutral:'😐',negative:'😟'};
  const voices=scopeProducts.flatMap(p=>(p.voices||[]).map(v=>({...v,productName:p.name}))).sort((a,b)=>b.day-a.day).slice(0,12);
  const voiceList=voices.length?voices.map(v=>
    `<div class="analytics-voice ${v.sentiment}${v.isEvent?' event':''}"><span class="voice-emoji">${v.isEvent?(v.sentiment==='positive'?'🔥':'⚠️'):sentimentEmoji[v.sentiment]||'💬'}</span><span class="voice-text">${isAll?`<b>${esc(v.productName)}</b>`:''}"${esc(v.text)}"</span><span class="voice-day">第${v.day}天</span></div>`
  ).join(''):'<div class="empty">用户声音将在产品上线次日开始汇入。</div>';
  const allVoices=scopeProducts.flatMap(p=>(p.voices||[]));
  const brief=isAll?(()=>{
    const top=[...snaps].sort((a,b)=>b.newUsers-a.newUsers)[0]||snaps[0];
    const pos=allVoices.filter(v=>v.sentiment==='positive').length,neg=allVoices.filter(v=>v.sentiment==='negative').length;
    const mood=neg>pos?'负面反馈占上风，建议优先查看右下用户声音':pos>neg?'整体口碑偏正面':'正负面持平';
    return `今日新增最多的是「${top.product.name}」（+${top.newUsers.toLocaleString()}）。累计收到用户声音 ${allVoices.length} 条（正面 ${pos} · 负面 ${neg}），${mood}。`;
  })():(selected.latestBrief?.text||`${selected.name} 已上线，当前累计用户 ${total.toLocaleString()}，DAU ${dau.toLocaleString()}。`);
  const scopeTabs=`<div class="analytics-scope-tabs"><button class="${isAll?'active':''}" data-action="analytics-scope" data-analytics-product-id="all">全部产品 <b>${launched.length}</b></button>${launched.map(p=>{const s=snapshot(p);return `<button class="${selected?.id===p.id?'active':''}" data-action="analytics-scope" data-analytics-product-id="${p.id}"><strong>${esc(p.name)}</strong><small>${s.total.toLocaleString()} 用户 · DAU ${s.dau.toLocaleString()}</small></button>`;}).join('')}</div>`;
  const toolbarMeta=isAll?`全部产品数据总览 · ${launched.length} 个已上线`:`${esc(selected.name)} · ${esc(selected.latestLaunch.version)} · 第 ${Math.max(0,c.day-selected.latestLaunch.day)} 个运营日`;
  return `<div class="analytics-page">
      <section class="analytics-toolbar panel"><div class="at-title"><h2>数据</h2><span>${toolbarMeta}</span></div>${scopeTabs}</section>
      ${window.RevenueUI?.panel(c,scopeProducts)||''}
      ${kpis}
      <div class="analytics-primary-grid">${chartSvg}<section class="analytics-brief panel"><span>DAILY BRIEF</span><h3>今日经营简报</h3><p>${esc(brief)}</p></section></div>
      <details class="analytics-more"><summary>增长里程碑与用户声音 <span>展开查看</span></summary><div class="analytics-secondary-grid"><section class="analytics-milestones panel"><h3>🏆 增长里程碑</h3><div class="analytics-milestone-grid">${mlList}</div></section><section class="analytics-voices panel"><h3>💬 用户的声音</h3><div class="analytics-voice-list">${voiceList}</div></section></div></details>
    </div>`;
}
/* ==================== 向光奖（弹窗版） ==================== */
/* 细线 SVG 图标集：替代 emoji，统一 1.7px 描边的高级质感 */
const CONTEST_ICONS={
  sunrise:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4.5V7M5.6 8.6l1.8 1.8M18.4 8.6l-1.8 1.8"/><path d="M7 17.5a5 5 0 0 1 10 0"/><path d="M3.5 20.5h17"/></svg>',
  echo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10.2" cy="12" r="1.4" fill="currentColor" stroke="none"/><path d="M13.8 8.6a4.8 4.8 0 0 1 0 6.8"/><path d="M16.9 5.4a9.3 9.3 0 0 1 0 13.2"/></svg>',
  bolt:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2.5 4.8 13.6h5.9l-.2 7.9 8.2-11.1h-5.9l.2-7.9Z"/></svg>',
  trophy:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10v5a5 5 0 0 1-10 0V4ZM7 5.5H4.5v.5a3 3 0 0 0 3 3M17 5.5h2.5v.5a3 3 0 0 1-3 3M12 14v3.5M8.5 21h7M10 17.5h4"/></svg>',
  star:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3.1l2.7 5.7 6.1.8-4.5 4.3 1.1 6.1L12 17.2 6.6 20l1.1-6.1-4.5-4.3 6.1-.8L12 3.1Z"/></svg>'
};
const contestIcon=n=>CONTEST_ICONS[n]||CONTEST_ICONS.trophy;
const tierStars=n=>`<span class="tier-stars" aria-hidden="true">${CONTEST_ICONS.star.repeat(n)}</span>`;
/* ==================== 周报卡片（弹窗版） ==================== */
/* 与向光奖同一视觉体系：1.7px 细线 SVG，墨白暖调，拒绝 emoji */
const WEEKLY_ICONS={
  trend:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 17.5l5.5-5.5 3.5 3.5 7-7.5"/><path d="M14.5 8h5.5v5.5"/></svg>',
  users:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8.3" r="3.2"/><path d="M3.3 19.5a5.7 5.7 0 0 1 11.4 0"/><path d="M15.4 5.5a3.2 3.2 0 0 1 0 5.7M17.9 14.2a5.7 5.7 0 0 1 3 5.3"/></svg>',
  pulse:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12.5h3.8l2.3-6.8 4.3 12.6 2.3-6.8H21"/></svg>',
  smile:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M8.4 14.3a5.2 5.2 0 0 0 7.2 0"/><path d="M9.2 9.6h.01M14.8 9.6h.01"/></svg>',
  flag:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 21V3.8"/><path d="M6 4.6c3.6-1.7 6.2 1.7 12.5 0v8.2c-6.3 1.7-8.9-1.7-12.5 0"/></svg>',
  doc:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3.5h6.5L18 8v12.5H7V3.5Z"/><path d="M13.5 3.5V8H18"/><path d="M9.8 12.5h4.4M9.8 16h4.4"/></svg>',
  arrowR:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M14.5 6.5 20 12l-5.5 5.5"/></svg>'
};
const weeklyCaret=d=>d>0?'<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 1.6 9.2 8.4H.8Z" fill="currentColor"/></svg>':'<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 8.4.8 1.6h8.4Z" fill="currentColor"/></svg>';
/* 阅读窗格里的周报封面：点开即弹出完整卡片 */
function weeklyCover(m){
  const r=m.report||{},p=r.product,b=r.boss||{};
  const bits=[];
  if(p)bits.push(`新增用户 ${Number(p.newUsers||0).toLocaleString('zh-CN')}`);
  if(p&&p.sat!=null)bits.push(`满意度 ${p.sat}`);
  bits.push(`信任 ${b.delta>0?'+':''}${b.delta??0}`);
  return `<div class="ibx-weekly-cover"><span class="iwc-icon">${WEEKLY_ICONS.doc}</span><div class="iwc-main"><span>WEEKLY REPORT</span><strong>${esc(r.label||'')}</strong><small>${esc(bits.join(' · '))}</small></div><button class="primary" data-action="weekly-open" data-id="${m.id}">展开周报</button></div>`;
}
function weeklyReportCard(m){
  const r=m.report||{},p=r.product,d=r.delivery||{},t=r.team||{},b=r.boss||{};
  const num=n=>Number(n||0).toLocaleString('zh-CN');
  const snd=m.callPerson||(Spine.SENDERS||{})[m.from]||{name:'周砚',title:'产品总监'};
  const wowChip=pp=>{
    if(!pp.prevNew)return '<em class="wk-chip flat">上周无对比</em>';
    const dir=pp.newUsers>pp.prevNew?1:pp.newUsers<pp.prevNew?-1:0;
    if(!dir)return '<em class="wk-chip flat">与上周持平</em>';
    const pct=Math.round(Math.abs(pp.newUsers-pp.prevNew)/Math.max(1,pp.prevNew)*100);
    return `<em class="wk-chip ${dir>0?'up':'down'}">${weeklyCaret(dir)}${pct}%</em>`;
  };
  const kpi=(label,value,sub,icon)=>`<div class="wkpi"><div class="wkpi-top"><label>${label}</label><i>${icon}</i></div><strong>${value}</strong><div class="wkpi-sub">${sub}</div></div>`;
  const kpiStrip=p
    ?`<div class="weekly-kpis">${
      kpi('新增用户',num(p.newUsers),wowChip(p),WEEKLY_ICONS.trend)+
      kpi('累计用户',num(p.total),'全产品合计',WEEKLY_ICONS.users)+
      kpi('周均 DAU',num(p.dau),`峰值 ${num(p.dauPeak)}`,WEEKLY_ICONS.pulse)+
      kpi('平均满意度',p.sat??'--',p.sat!=null?'满分 100':'暂无评分',WEEKLY_ICONS.smile)
    }</div>`
    :`<section class="weekly-panel"><p class="wk-note">本周还没有产品上线，数据从上线次日开始积累。</p></section>`;
  let bars='';
  if(p&&(r.daily||[]).length){
    const days=r.daily,max=Math.max(...days.map(x=>x.newUsers),1);
    bars=`<section class="weekly-panel"><header><span>DAILY NEW USERS</span><h3>每日新增用户</h3></header><div class="weekly-bars">${days.map(x=>{
      const h=x.newUsers?Math.max(7,Math.round(x.newUsers/max*100)):2;
      return `<div class="wb-col" title="${esc(x.label)} · 新增 ${num(x.newUsers)} · DAU ${num(x.dau)}"><b>${num(x.newUsers)}</b><i class="wb-bar${x.newUsers===max&&x.newUsers>0?' top':''}" style="height:${h}%"></i><small>${esc(x.wd||'')}</small></div>`;
    }).join('')}</div></section>`;
  }
  const duo=`<div class="weekly-duo"><section class="weekly-panel"><header><span>DELIVERY</span><h3>项目交付</h3></header>${d.count?`<div class="wk-big"><strong>${d.count}</strong><span>个结项 · 平均质量 ${d.avgQ}</span></div><div class="wk-chips">${(d.names||[]).map(n=>`<em>${esc(n)}</em>`).join('')}</div>`:'<p class="wk-note">本周没有项目结项。</p>'}</section><section class="weekly-panel"><header><span>TEAM</span><h3>团队状态</h3></header>${t.members?`<div class="wk-big"><strong>${t.members}</strong><span>人在岗${t.morale<45?' · 士气偏低，注意干预':''}</span></div><div class="wk-morale"><label>平均士气</label><div class="wk-morale-track"><i style="width:${Math.max(0,Math.min(100,t.morale||0))}%"></i></div><b>${t.morale}</b></div>`:'<p class="wk-note">团队暂无在岗成员。</p>'}${(t.departed||[]).length?`<p class="wk-depart">本周离职：${t.departed.map(esc).join('、')}</p>`:''}</section></div>`;
  const boss=`<section class="weekly-panel"><header><span>FROM YOUR LEAD</span><h3>上级视角</h3></header><div class="wk-trust"><div class="wk-trust-nums"><label>上级信任</label><div><b>${b.from??'--'}</b>${WEEKLY_ICONS.arrowR}<b>${b.to??'--'}</b><em class="wk-chip ${b.delta>0?'up':b.delta<0?'down':'flat'}">${b.delta>0?'+':''}${b.delta??0}</em></div></div><blockquote>${esc(b.comment||'')}</blockquote></div></section>`;
  const focus=`<section class="weekly-panel"><header><span>FOCUS THIS WEEK</span><h3>本周关注</h3></header><ul class="wk-focus">${(r.focus&&r.focus.length?r.focus:['暂无硬性期限，适合安排深度工作。']).map(x=>`<li>${WEEKLY_ICONS.flag}<span>${esc(x)}</span></li>`).join('')}</ul></section>`;
  return `<div class="weekly-card"><header class="weekly-hero"><span>WEEKLY REPORT · 向光科技</span><h2>${esc(r.label||'')}</h2><p>${esc(snd.title)} ${esc(snd.name)} 签发 · 第 ${m.day} 个工作日送达</p></header>${kpiStrip}${bars}${duo}${boss}${focus}<footer class="weekly-foot">PRODUCT WEEKLY · 数据自动汇总，每周一推送</footer></div>`;
}
function openWeeklyModal(id){
  const c=state.career;
  if(!c)return;
  const m=(c.spine?.messages||[]).find(x=>x.id===id);
  if(!m||!m.report)return;
  modal(`周报 · ${m.report.label||''}`,weeklyReportCard(m),'',{cls:'weekly-dialog'});
}
/* ==================== 月度战报卡片（P5：与周报同规格的弹窗版） ==================== */
function monthlyCover(m){
  const r=m.monthlyReport||{},p=r.product,b=r.trust||{};
  const bits=[];
  if(p)bits.push(`当月新增 ${Number(p.newUsers||0).toLocaleString('zh-CN')}`);
  if(p&&p.sat!=null)bits.push(`满意度 ${p.sat}`);
  bits.push(`信任 ${b.to}`);
  return `<div class="ibx-weekly-cover"><span class="iwc-icon">${WEEKLY_ICONS.doc}</span><div class="iwc-main"><span>MONTHLY REPORT</span><strong>${esc(r.label||'')}</strong><small>${esc(bits.join(' · '))}</small></div><button class="primary" data-action="monthly-open" data-id="${m.id}">展开战报</button></div>`;
}
function monthlyReportCard(m){
  const r=m.monthlyReport||{},p=r.product,d=r.delivery||{},b=r.trust||{},aw=r.awards||{};
  const num=n=>Number(n||0).toLocaleString('zh-CN');
  const snd=m.callPerson||(Spine.SENDERS||{})[m.from]||{name:'人事部',title:'组织与人才'};
  const momChip=pp=>{
    if(!pp.prevNew)return '<em class="wk-chip flat">上月无对比</em>';
    const dir=pp.newUsers>pp.prevNew?1:pp.newUsers<pp.prevNew?-1:0;
    if(!dir)return '<em class="wk-chip flat">与上月持平</em>';
    const pct=Math.round(Math.abs(pp.newUsers-pp.prevNew)/Math.max(1,pp.prevNew)*100);
    return `<em class="wk-chip ${dir>0?'up':'down'}">${weeklyCaret(dir)}${pct}%</em>`;
  };
  const kpi=(label,value,sub,icon)=>`<div class="wkpi"><div class="wkpi-top"><label>${label}</label><i>${icon}</i></div><strong>${value}</strong><div class="wkpi-sub">${sub}</div></div>`;
  const kpiStrip=p
    ?`<div class="weekly-kpis">${
      kpi('当月新增',num(p.newUsers),momChip(p),WEEKLY_ICONS.trend)+
      kpi('月末累计用户',num(p.total),'全产品合计',WEEKLY_ICONS.users)+
      kpi('月均 DAU',num(p.dau),'日均口径',WEEKLY_ICONS.pulse)+
      kpi('平均满意度',p.sat??'--',p.sat!=null?'满分 100':'暂无评分',WEEKLY_ICONS.smile)
    }</div>`
    :`<section class="weekly-panel"><p class="wk-note">当月还没有产品上线，暂无运营数据。</p></section>`;
  let bars='';
  if(p&&(r.product.daily||[]).length){
    const days=r.product.daily,max=Math.max(...days.map(x=>x.newUsers),1);
    bars=`<section class="weekly-panel"><header><span>DAILY NEW USERS</span><h3>月内每日新增</h3></header><div class="weekly-bars monthly">${days.map(x=>{
      const h=x.newUsers?Math.max(7,Math.round(x.newUsers/max*100)):2;
      return `<div class="wb-col" title="${esc(x.label)} · 新增 ${num(x.newUsers)} · DAU ${num(x.dau)}"><b>${num(x.newUsers)}</b><i class="wb-bar${x.newUsers===max&&x.newUsers>0?' top':''}" style="height:${h}%"></i><small>${esc(x.label||'')}</small></div>`;
    }).join('')}</div></section>`;
  }
  const delta=(b.to??0)-(b.from??0);
  const duo=`<div class="weekly-duo"><section class="weekly-panel"><header><span>DELIVERY</span><h3>本月交付</h3></header>${d.count?`<div class="wk-big"><strong>${d.count}</strong><span>个项目结项</span></div>`:'<p class="wk-note">本月没有项目结项。</p>'}<div class="wk-trust"><div class="wk-trust-nums"><label>上级信任</label><div>${b.hasPrev?`<b>${b.from}</b>${WEEKLY_ICONS.arrowR}`:''}<b>${b.to??'--'}</b><em class="wk-chip ${delta>0?'up':delta<0?'down':'flat'}">${delta>0?'+':''}${delta}</em></div></div></div></section><section class="weekly-panel"><header><span>XIANGGUANG AWARD</span><h3>向光奖参评</h3></header>${aw.entered?`<div class="wk-big"><strong>已参评</strong><span>终审已封存 · 名次与奖金开奖揭晓</span></div><p class="wk-note">完整结果请从本消息底部的「进入开奖现场」查看。</p>`:`<div class="wk-big"><strong>未参评</strong><span>本月没有报名</span></div>${aw.nextWindow?`<p class="wk-note">下次报名窗口：${esc(aw.nextWindow)}。</p>`:''}`}</section></div>`;
  return `<div class="weekly-card"><header class="weekly-hero"><span>MONTHLY REPORT · 向光科技</span><h2>${esc(r.label||'')}</h2><p>${esc(snd.title)} ${esc(snd.name)} 签发 · 第 ${m.day} 个工作日送达 · 月末结算自动生成</p></header>${kpiStrip}${bars}${duo}<footer class="weekly-foot">PRODUCT MONTHLY · 月末最后一个工作日结算推送，下一届 15 日起开放报名</footer></div>`;
}
function openMonthlyModal(id){
  const c=state.career;
  if(!c)return;
  const m=(c.spine?.messages||[]).find(x=>x.id===id);
  if(!m||!m.monthlyReport)return;
  modal(`月度战报 · ${m.monthlyReport.label||''}`,monthlyReportCard(m),'',{cls:'weekly-dialog'});
}
function contestPanel(){
  const c=state.career;
  if(!c||!window.Contest)return '<div class="empty">开始游戏后即可参与「向光奖」月度评选。</div>';
  const Contest=window.Contest;
  const ct=Contest.ensure(c);
  const cur=ct.current;
  const status=Contest.statusOf(c);
  const now=Contest.dateOf(c,c.day||1);
  const dom=now.getDate();
  const AWARDS=Contest.AWARDS,TIERS=Contest.TIERS;

  const statusInfo={
    ineligible:{cls:'off',text:'首届评选自下月启动，本月为观察期。先把产品推上线。'},
    preview:{cls:'wait',text:`报名窗口本月 ${Contest.ENROLL_OPEN} 日开启（今天 ${dom} 日）。`},
    open:{cls:'open',text:`报名窗口开放中：${Contest.ENROLL_OPEN}–${Contest.ENROLL_CLOSE} 日，逾期不候。`},
    pending:{cls:'wait',text:'报名已截止。本月最后一个工作日结算后开奖。'}
  }[status];

  const step=(done,day,label)=>`<span class="${done?'done':''}"><i></i><div><b>${day}</b><small>${label}</small></div></span>`;
  /* 声望联动条：名利双收循环（对手更强 × 奖金上浮），报名时锁定本届档位 */
  const pres=Contest.currentPrestige?Contest.currentPrestige(c):0;
  const pm=Contest.prestigeModOf?Contest.prestigeModOf(pres):{rankLabel:'初露锋芒',rivalMult:1,prizeBonus:0};
  const presRow=`<div class="contest-prestige"><span class="cp-icon">${contestIcon('star')}</span><div class="cp-main"><label>行业声望</label><b>${pres}<em> · ${esc(pm.rankLabel)}</em></b></div><small>对手阵容${pm.rivalMult>1?` <b>+${Math.round((pm.rivalMult-1)*100)}%</b>`:' 基准'} · 获奖奖金${pm.prizeBonus>0?` <b>+${Math.round(pm.prizeBonus*100)}%</b>`:' 基准'}<i>报名时锁定本届档位</i></small></div>`;
  const hero=`<section class="panel contest-hero"><div class="contest-hero-main"><span>XIANGGUANG AWARD</span><h2>${Contest.monthLabel(cur.month)} · 向光奖</h2><p>${statusInfo.text}</p>${presRow}<div class="contest-timeline">${step(dom>=1,'1 日','上月战报')}<em class="${dom>=1?'done':''}"></em>${step(dom>=Contest.ENROLL_OPEN,`${Contest.ENROLL_OPEN}–${Contest.ENROLL_CLOSE} 日`,'报名窗口')}<em class="${dom>Contest.ENROLL_CLOSE?'done':''}"></em>${step(status==='pending','月底','结算开奖')}</div></div><div class="contest-status-chip ${statusInfo.cls}"><i></i>${{ineligible:'未开放',preview:'预告中',open:'报名中',pending:'待开奖'}[status]}</div></section>`;

  const liveOf=id=>{
    const r=Contest.monthScore(c,id);
    const d=r.detail||{};
    const line=id==='growth'?`当月新增 ${d.monthNew||0} · 月末累计 ${d.endTotal||0}`
      :id==='reputation'?`平均满意度 ${d.avgSat||0} · 正面声音占比 ${Math.round((d.posRatio||0)*100)}%`
      :`当月结项 ${d.count||0} 个 · 平均质量 ${d.avgQ||0}`;
    return {score:r.score,line};
  };

  const awardCard=id=>{
    const a=AWARDS[id],entry=cur.entries[id],live=liveOf(id);
    const tierRow=t=>{
      const gate=Contest.gateOf(c,t.id);
      const joined=entry?.tier===t.id;
      const blocked=status!=='open'||!!entry||(status==='open'&&!joined&&gate);
      const reason=status!=='open'?(status==='pending'?'报名已截止':status==='preview'?'窗口未开启':'本月未开放'):entry?'该奖项已报名（先退回再改组别）':gate;
      const btn=joined
        ?`<button class="secondary" data-action="contest-withdraw" data-award="${id}">退回报名</button>`
        :`<button class="primary" data-action="contest-confirm" data-award="${id}" data-tier="${t.id}" ${blocked?'disabled':''} title="${esc(blocked?reason:'确认报名')}">报名</button>`;
      return `<div class="tier-row ${joined?'joined':''}"><div class="tier-info"><strong>${tierStars(t.stars.length)}${t.name}</strong><small>${t.fee?`报名费 ¥${t.fee.toLocaleString()}`:'免费报名'} · 冠军奖金 ¥${t.prizes[0].toLocaleString()}（2/3 名 50%/25%）</small>${gate&&!joined&&status==='open'?`<em>${esc(gate)}</em>`:''}</div>${btn}</div>`;
    };
    const rivals=entry?Contest.previewRivals(c,id,entry.tier):null;
    return `<article class="contest-award panel ${entry?'joined':''}">
      <header><span class="award-icon ${a.icon}">${contestIcon(a.icon)}</span><div><h3>${esc(a.name)}</h3><small>${esc(a.tag)} · ${esc(a.metric)}</small></div>${entry?`<b class="award-badge">${TIERS[entry.tier].name} · 已报名</b>`:''}</header>
      <div class="contest-live"><label>本月当前成绩</label><strong>${live.score.toLocaleString()}<span>分</span></strong><small>${esc(live.line)}</small></div>
      <div class="contest-tiers">${Object.values(TIERS).map(tierRow).join('')}</div>
      ${rivals?`<div class="contest-rivals"><label>同组对手（本届分数开奖揭晓）</label>${rivals.map(r=>`<div><strong>${esc(r.name)}</strong><small>${esc(r.company)} · ${esc(r.title)}</small><em>${esc(r.past)}</em></div>`).join('')}</div>`:`<p class="contest-rival-hint">${status==='open'?'对手名单报名后可见。':'对手名单报名后可见，本届分数开奖揭晓。'}</p>`}
    </article>`;
  };

  const historyRows=ct.history.slice().reverse().slice(0,8).map(h=>{
    const awards=Object.values(h.awards||{});
    if(!awards.length)return `<div class="contest-history-row"><strong>${Contest.monthLabel(h.month)}</strong><span>当月未报名参评</span></div>`;
    if(h.ceremonySeen===false)return `<div class="contest-history-row sealed"><strong>${Contest.monthLabel(h.month)}</strong><span>${contestIcon('trophy')} 开奖结果封存中</span><button class="secondary" data-action="contest-ceremony" data-month="${esc(h.month)}">进入开奖现场</button></div>`;
    return `<div class="contest-history-row"><strong>${Contest.monthLabel(h.month)}</strong>${awards.map(x=>`<span class="${x.rank===1?'gold':''}"><i class="hist-ico ${AWARDS[x.awardId]?.icon||''}">${contestIcon(AWARDS[x.awardId]?.icon)}</i>${AWARDS[x.awardId]?.name||''} · ${TIERS[x.tier]?.name||''} 第 ${x.rank} 名 · ${x.score} 分${x.prize?` · ¥${x.prize.toLocaleString()}`:''}<em>对手 ${x.rivals.map(r=>r.score).join(' / ')}</em></span>`).join('')}</div>`;
  }).join('');

  return `<div class="contest-page contest-in-modal">${hero}
      <div class="contest-grid">${Object.keys(AWARDS).map(awardCard).join('')}</div>
      <section class="panel contest-history"><header><div><span>HALL OF RECORDS</span><h3>历届记录</h3></div><small>最多保留 24 届</small></header>${historyRows||'<div class="empty">还没有开奖记录。报名一次向光奖，留下你的名字。</div>'}</section>
    </div>`;
}
/* 报名弹窗：从消息页的向光奖来信进入，报名/退回后原地刷新 */
function openContestModal(){
  if(!state.career||!window.Contest)return;
  modal('向光奖 · 月度评选',contestPanel(),'',{cls:'contest-dialog'});
}
/* 报名二次确认：奖项/组别/费用/当前成绩一览，确认后才真正扣费报名 */
function openContestConfirm(awardId,tierId){
  const c=state.career,Contest=window.Contest;
  if(!c||!Contest)return;
  const a=Contest.AWARDS[awardId],t=Contest.TIERS[tierId];
  if(!a||!t)return;
  const live=Contest.monthScore(c,awardId);
  const pres=Contest.currentPrestige?Contest.currentPrestige(c):0;
  const pm=Contest.prestigeModOf?Contest.prestigeModOf(pres):{rankLabel:'初露锋芒',rivalMult:1,prizeBonus:0};
  const bonus=pm.prizeBonus>0?`获奖奖金 <b>+${Math.round(pm.prizeBonus*100)}%</b>（冠军实得 ¥${Math.round(t.prizes[0]*(1+pm.prizeBonus)).toLocaleString()}）`:'获奖奖金基准（暂无声望加成）';
  const body=`<div class="contest-confirm">
    <div class="contest-confirm-award"><span class="award-icon ${a.icon}">${contestIcon(a.icon)}</span><div><h3>${esc(a.name)} · ${t.stars} ${esc(t.name)}</h3><small>${esc(a.tag)} · 评分口径：${esc(a.metric)}</small></div></div>
    <ul class="contest-confirm-rules">
      <li>报名费 <b>${t.fee?`¥${t.fee.toLocaleString()}`:'免费'}</b>${t.fee?`（当前现金 ¥${(c.cash||0).toLocaleString()}，报名时扣除）`:''}</li>
      <li>本月当前成绩 <b>${live.score} 分</b>，截止前仍会继续累积</li>
      <li>行业声望 <b>${pres} · ${esc(pm.rankLabel)}</b>：对手阵容${pm.rivalMult>1?`<b> +${Math.round((pm.rivalMult-1)*100)}%</b>`:'基准'}，${bonus}<br><small>声望档位在本次报名时锁定：本届对手强度与奖金上浮以此为准，月中再涨声望只影响下届。</small></li>
      <li>同组对手 3 名，报名后可见名单；对手分数开奖时揭晓</li>
      <li>冠军奖金 <b>¥${t.prizes[0].toLocaleString()}</b>（2/3 名各 50%/25%，均按声望档位上浮）</li>
      <li>${Contest.ENROLL_CLOSE} 日截止前可退回报名，全额返还报名费</li>
    </ul></div>`;
  modal(`确认报名「${a.name} · ${t.name}」？`,body,
    `<button class="primary" data-action="contest-register" data-award="${awardId}" data-tier="${tierId}">确认报名</button><button class="secondary" data-action="contest-back">再想想</button>`,
    {cls:'contest-dialog contest-confirm-dialog'});
}

/* ==================== 向光奖 · 沉浸式开奖礼 ==================== */
function contestCeremonyRanking(c,r){
  return [{name:c.player?.name||'你',company:c.company?.name||'向光科技',score:r.score,you:true},...(r.rivals||[])]
    .sort((a,b)=>b.score-a.score);
}
function ceremonyPortrait(person,cls=''){
  return avatar(person,`ceremony-portrait ${cls}`);
}
function ceremonyDialogue(person,role,text,side='host'){
  return `<div class="ceremony-dialogue ${side}">${ceremonyPortrait(person,side)}<div><span>${esc(role)}</span><strong>${esc(person.name)}</strong><p>“${esc(text)}”</p></div></div>`;
}
function contestCeremonyMarkup(rec,scene){
  const c=state.career,Contest=window.Contest,awards=Object.values(rec.awards||{});
  const host={id:18,portraitId:18,name:'顾澜'},player={isPlayer:true,name:c.player?.name||'你',gender:c.player?.gender||'男'};
  const teammate=(people||[]).find(p=>p.state==='已入职')||player;
  const shell=(eyebrow,title,body,foot='')=>`<div class="ceremony-shell phase-${scene.phase}"><button class="ceremony-close" data-action="close" aria-label="关闭">×</button><div class="ceremony-ambient"><i></i><i></i><i></i></div><header><span>${eyebrow}</span><h2>${title}</h2><small>${Contest.monthLabel(rec.month)} · XIANGGUANG AWARD</small></header><main>${body}</main>${foot}</div>`;
  if(scene.phase==='arrival'){
    const body=`<section class="ceremony-arrival"><div class="ceremony-door"><span>XIANGGUANG</span><b>AWARDS NIGHT</b><em>终审结果 · 密封入场</em></div>${ceremonyDialogue(host,'品牌与评审负责人','终审信封已经送到台上。今晚，数据会说话，但作品先被认真看见。')}</section>`;
    return shell('ADMIT ONE · 开奖礼入场函','灯光亮起，结果仍未拆封',body,`<footer><span>建议开启声音与全屏体验</span><button data-action="contest-ceremony-next">持函入场 <b>→</b></button></footer>`);
  }
  if(scene.phase==='nominations'){
    const cards=awards.map((r,i)=>{const a=Contest.AWARDS[r.awardId],t=Contest.TIERS[r.tier];return `<article style="--i:${i}"><i>${contestIcon(a.icon)}</i><span>NOMINATED</span><h3>${esc(a.name)}</h3><p>${esc(t.name)} · ${esc(a.tag)}</p></article>`;}).join('');
    const body=`${ceremonyDialogue(teammate,teammate===player?'内心独白':'项目团队',teammate===player?'走到这里，至少说明这个月的判断经得起被审视。':'别先算名次。我们做过的每次取舍，都已经写进这份提名。','team')}<section class="ceremony-nominations">${cards}</section>`;
    return shell('OFFICIAL NOMINATIONS','入围名单 · 全部确认',body,`<footer><span>${awards.length} 项提名等待揭晓</span><button data-action="contest-ceremony-next">开始逐项揭晓 <b>→</b></button></footer>`);
  }
  if(scene.phase==='reveal'){
    const r=awards[scene.awardIndex],a=Contest.AWARDS[r.awardId],t=Contest.TIERS[r.tier],ranking=contestCeremonyRanking(c,r);
    const masked=ranking.map((x,i)=>`<div class="${x.you?'is-player':''}" style="--i:${i}"><b>${i+1}</b><span>${scene.revealed?`${esc(x.name)}${x.you?'<small>你</small>':''}`:'提名者 '+String(i+1).padStart(2,'0')}</span><em>${scene.revealed?`${Number(x.score).toLocaleString()}<small>分</small>`:'— — —'}</em></div>`).join('');
    const verdict=r.rank===1?'本届冠军':r.rank<=3?`最终第 ${r.rank} 名`:'遗憾止步奖台之外';
    const resultDetail=r.prize?` · 奖金 <b>¥${r.prize.toLocaleString()}</b>`:' · 本项暂无奖金';
    const revealBlock=scene.revealed
      ?`<div class="ceremony-verdict rank-${r.rank}"><span>${r.rank===1?'WINNER':r.rank<=3?'PODIUM':'FINAL RESULT'}</span><h2>${esc(verdict)}</h2><p>你的终审得分 <b>${r.score}</b>${resultDetail}</p></div>`
      :`<div class="ceremony-seal"><i>${contestIcon('star')}</i><span>终审信封尚未开启</span></div>`;
    const body=`<section class="ceremony-stage ${scene.revealed?'is-revealed':'is-sealed'}"><div class="ceremony-award-mark">${contestIcon(a.icon)}<span>${esc(a.name)}</span><small>${esc(t.name)} · ${scene.awardIndex+1} / ${awards.length}</small></div><div class="ceremony-scoreboard">${masked}</div>${revealBlock}</section>`;
    const action=scene.revealed?`<button data-action="contest-ceremony-next">${scene.awardIndex<awards.length-1?'继续下一奖项':'查看颁奖总结'} <b>→</b></button>`:`<button class="reveal-trigger" data-action="contest-ceremony-reveal">揭晓「${esc(a.name)}」</button>`;
    return shell('AND THE RESULT GOES TO…',scene.revealed?`${a.name} · 结果揭晓`:`${a.name} · 即将揭晓`,body,`<footer><span>${scene.revealed?'本项结果已载入荣誉档案':'点击后开启终审信封'}</span>${action}</footer>`);
  }
  const totalPrize=awards.reduce((s,r)=>s+(r.prize||0),0),best=Math.min(...awards.map(r=>r.rank));
  const summary=awards.map(r=>{const a=Contest.AWARDS[r.awardId];return `<div><i>${contestIcon(a.icon)}</i><span>${esc(a.name)}</span><b>第 ${r.rank} 名</b><em>${r.score} 分</em></div>`;}).join('');
  const body=`<section class="ceremony-finale"><div class="ceremony-laurel">${contestIcon('trophy')}</div><span>CEREMONY COMPLETE</span><h2>${best===1?'你的名字，留在了这个月的最高处':best<=3?'作品已经站上领奖台':'这次没有奖杯，但结果会成为下一轮判断'}</h2><div class="ceremony-summary">${summary}</div>${ceremonyDialogue(host,'品牌与评审负责人',best===1?'奖杯属于结果，也属于所有把模糊问题做成真实产品的人。':'真正的评选不是句号。带着评审结果回去，把下一版做得更难被忽视。')}</section>`;
  return shell('HONOUR RECORDED','本届向光奖 · 揭晓完毕',body,`<footer><span>${totalPrize?`奖金 ¥${totalPrize.toLocaleString()} 已入账 · 荣誉记录已解封`:'完整评审结果已写入荣誉记录'}</span><button data-action="contest-ceremony-finish">返回消息页 <b>→</b></button></footer>`);
}
function openContestCeremony(month,restart=false){
  const c=state.career,rec=window.Contest?.ensure(c).history.find(h=>h.month===month&&Object.keys(h.awards||{}).length);
  if(!rec){toast('没有找到这届评选的开奖档案。');return;}
  if(restart||!state.contestCeremony||state.contestCeremony.month!==month)state.contestCeremony={month,phase:'arrival',awardIndex:0,revealed:false};
  modal('','','',{cls:'contest-ceremony-dialog',customContent:contestCeremonyMarkup(rec,state.contestCeremony)});
}
function handleCareerAction(a,d,p){
  const names=['analytics-scope','prestige-open','career-show-channels','career-hide-channels','career-recruit','career-reveal-next','career-gallery-scroll','view-saves','load-save','new-save','reset-pool','quick-toggle-state','career-load','career-new','career-overwrite','career-next-urgent','career-next-message','career-end','career-next','career-advance-history','career-advance-skip','career-advance-continue','offer','confirm-offer','career-counter','career-cancel','career-profile','plan','schedule','save-note','mindset-raise','confirm-raise','mindset-talk','career-mentor-open','career-mentor-confirm','career-mentor-remove','career-reassign-open','career-reassign-confirm','career-reassign-unlock','career-reassign-unassign','spine-decision','msg-open','msg-filter','message-open-project','weekly-open','contest-open','contest-confirm','contest-back','contest-ceremony','contest-ceremony-next','contest-ceremony-reveal','contest-ceremony-finish'];
  if(!names.includes(a))return false;
  if(['career-load','career-new','career-overwrite'].includes(a)&&window.GamePurchase?.needsPurchase()){
    window.GamePurchase.run(()=>handleCareerAction(a,d,p));return true;
  }
  try{
    if(a==='view-saves'){showCareerSaves();return true;}
    if(a==='career-new'){
      const slot=+d.slot;if(![1,2,3].includes(slot))return true;
      const r=readSlot(slot);
      if(r.data||r.error)modal('覆盖存档',`<p>新建游戏将替换存档 ${slot} 的全部进度。</p>`,`<button class="primary" data-action="career-overwrite" data-slot="${slot}">确认并定制新背景</button>`);
      else openSetupWizard(slot);return true;
    }
    if(a==='career-overwrite'){if([1,2,3].includes(+d.slot))openSetupWizard(+d.slot);return true;}
    if(a==='career-load'){
      persistCareer();const r=readSlot(+d.slot);if(r.error)throw Error(r.error);if(!r.data)throw Error('存档不存在。');
      state=r.data.state;people=r.data.people;
      setStoredActiveSlot(+d.slot);
      state.page='office';
      if(typeof window !== 'undefined'){
        window.state = state;
        window.people = people;
      }
      document.getElementById('modal').close();render();toast('已恢复存档与面试记录。');return true;
    }
    if(['load-save','new-save','reset-pool','quick-toggle-state'].includes(a)){showCareerSaves();return true;}
    const c=state.career;if(!c)throw Error('请先开始游戏。');
    if(a==='prestige-open'){openPrestigeModal();return true;}
    if(a==='prestige-filter'){
      const list=document.querySelector('.prestige-history-list');
      if(!list)return true;
      const filter=String(d.filter||'all');
      list.dataset.filter=filter;
      list.querySelectorAll('[data-action="prestige-filter"]').forEach(btn=>{
        btn.classList.toggle('active',btn.dataset.filter===filter);
      });
      list.querySelectorAll('li[data-source]').forEach(li=>{
        const match=filter==='all'||li.dataset.source===filter;
        li.style.display=match?'':'none';
      });
      /* origin 永远置顶显示，无视筛选——它是身世纪念 */
      list.querySelectorAll('li[data-source="origin"]').forEach(li=>{li.style.display='';});
      return true;
    }
    if(a==='analytics-scope'){state.analyticsProductId=d.analyticsProductId||'all';render();return true;}
    if(a==='career-show-channels'||a==='career-hide-channels'){state.showRecruitChannels=a==='career-show-channels';render();return true;}
    if(a==='career-recruit'){
      const line=Career.recruit(c,people,d.channelId);state.channel=d.channelId;state.filter='全部';state.query='';
      state.showRecruitChannels=false;
      const delivered=Career.activeCandidates(c,people);
      if(delivered.length&&window.OnboardingMeeting?.active()&&window.OnboardingMeeting.current()?.recruit==='channel'){
        c.onboarding.recruitment.round=c.recruitRound;c.onboarding.recruitment.status='recruiting';
        state.person=delivered[0].id;render();startRecruitmentReveal(d.channelId,delivered.map(p=>p.id));window.OnboardingMeeting.mount();
      }
      else if(delivered.length){state.person=delivered[0].id;startRecruitmentReveal(d.channelId,delivered.map(p=>p.id));}
      else render();
      toast(line);return true;
    }
    if(a==='career-reveal-next'){
      const reveal=state.recruitReveal;
      if(!reveal||reveal.intro||reveal.transitioning)return true;
      const count=reveal.ids.filter(id=>people[id]?.revealed&&people[id].state!=='已过期').length;
      if((reveal.index||0)>=count){
        state.recruitReveal=null;
        document.getElementById('modal')?.close();render();return true;
      }
      if(!reveal.flipped){reveal.flipped=true;openRecruitmentReveal();return true;}
      transitionRecruitmentCard(reveal,count);return true;
    }
    if(a==='career-gallery-scroll'){
      const rail=document.querySelector('.recruit-summary-rail');
      if(rail)rail.scrollBy({left:(d.direction==='-1'?-1:1)*rail.clientWidth*.82,behavior:'smooth'});
      return true;
    }
    if(a==='career-next-urgent'||a==='career-next-message'){
      Spine.ensure(c,people);
      const urgent=Spine.pendingDecisions(c).sort((x,y)=>x.id-y.id)[0];
      const target=a==='career-next-urgent'?urgent:(urgent||(c.spine.messages||[]).filter(m=>!m.read).sort((x,y)=>x.id-y.id)[0]);
      if(!target){render();return true;}
      if(window.OfficeMessages){OfficeMessages.open(target.id);return true;}
      state.page='messages';state.lastGamePage='messages';state.msgFilter='all';state.msgId=target.id;
      Spine.markRead(c,target.id);persistCareer();render();
      requestAnimationFrame(()=>{
        const list=document.querySelector('.ibx-rows');
        const active=list?.querySelector('.ibx-row.active');
        if(!list||!active)return;
        const lr=list.getBoundingClientRect(),ar=active.getBoundingClientRect();
        if(ar.bottom>lr.bottom)list.scrollTop+=ar.bottom-lr.bottom+8;
        else if(ar.top<lr.top)list.scrollTop-=lr.top-ar.top+8;
      });
      return true;
    }
    if(a==='career-end'){
      const urgent=Spine.pendingDecisions(c);
      if(urgent.length){handleCareerAction('career-next-urgent',{},null);toast(`还有 ${urgent.length} 项紧急事项必须回复。`);return true;}
      modal('结束当天',`<p>确认提前结束今天？未使用的工作时间将跳过，不补算项目产出。未完成活动保存进度，次日继续；结算今天薪资并处理招聘回复。</p>`,button('确认进入下一天','career-next','primary'));return true;
    }
    if(a==='career-advance-history'){
      if(state.dayAdvance&&(c.dailyOutcomes||[]).some(r=>r.fromDay===+d.reportDay)){state.dayAdvance.historyDay=+d.reportDay;renderDayAdvance();document.querySelector(`[data-action="career-advance-history"][data-report-day="${+d.reportDay}"]`)?.focus({preventScroll:true});}
      return true;
    }
    if(a==='career-advance-skip'){
      if(!state.dayAdvance)return true;
      clearTimeout(dayAdvanceTimer);state.dayAdvance.cursor=state.dayAdvance.lines.length;
      renderDayAdvance();return true;
    }
    if(a==='career-advance-continue'){
      if(!state.dayAdvance)return true;
      const natural=state.dayAdvance.natural;clearTimeout(dayAdvanceTimer);state.dayAdvance=null;
      if(natural)Career.clock(c).paused=false;
      document.getElementById('modal').close();
      state.page='office';state.lastGamePage='office';
      const incoming=state.pendingRecruitReveal;state.pendingRecruitReveal=null;
      if(incoming){startRecruitmentReveal(incoming.channel,incoming.ids,'office');return true;}
      render();return true;
    }
    if(a==='career-next'){
      const urgent=Spine.pendingDecisions(c);
      if(urgent.length){document.getElementById('modal')?.close();handleCareerAction('career-next-urgent',{},null);toast(`还有 ${urgent.length} 项紧急事项必须回复。`);return true;}
      const fromDay=c.day,midnight=!!d.midnight,speed=Career.clock(c).speed;
      const waitingIds=new Set(c.campaigns.flatMap(batch=>batch.ids));
      const before=window.OutcomeUI?.snapshot(c,people);
      const opening=c.dailyBaseline;
      const lines=Career.next(c,people);
      const digest=window.OutcomeUI?.daily(c,people,before,lines,opening);
      c.dailyBaseline=window.OutcomeUI?.dailyBaseline(c);
      if(midnight)c.officeClock={minute:1440,speed,paused:true,settled:true};
      for(const person of people)if(state.started[person.id]){state.started[person.id]=false;state.finished[person.id]=true;if(person.state==='待面试'||person.state==='人才池')person.state='已面试';}
      const ended=c.spine&&c.spine.justEnded;
      const endedDetail=ended?c.spine.endedDetail:'';
      window.OutcomeUI?.rememberDaily(c,{fromDay,toDay:c.day,digest,lines,ended,endedDetail});
      if(ended)c.spine.justEnded=null;
      const delivered=Career.activeCandidates(c,people).filter(person=>waitingIds.has(person.id)&&person.revealed);
      if(delivered.length)state.pendingRecruitReveal={channel:delivered[0].channel,ids:delivered.map(person=>person.id)};
      persistCareer();
      document.getElementById('modal').close();
      startDayAdvance(fromDay,lines,ended,endedDetail,digest);
      if(midnight){state.dayAdvance.natural=true;state.dayAdvance.midnight=true;renderDayAdvance();}
      return true;
    }
    if(a==='career-profile'){state.person=+d.id;state.page='interns';state.tab='面试记录';state.channel='all';state.filter='全部';state.query='';render();return true;}
    if(a==='career-counter'){Career.acceptCounter(c,people,people[+d.id]);render();toast('已同意议价，明天入职。');return true;}
    if(a==='career-cancel'){Career.cancel(people[+d.id]);render();toast('Offer 已撤回。');return true;}
    if(a==='mindset-talk'){const line=Mindset.talk(c,people[+d.id]);render();toast(line);return true;}
    if(a==='career-mentor-open'){openMentorModal(+d.id);return true;}
    if(a==='career-mentor-confirm'){
      const line=Mindset.assignMentor(c,people,+d.menteeId,+d.mentorId);
      document.getElementById('modal')?.close();
      persistCareer();render();toast(line);return true;
    }
    if(a==='career-mentor-remove'){
      const line=Mindset.removeMentor(c,people,+d.id);
      document.getElementById('modal')?.close();
      persistCareer();render();toast(line);return true;
    }
    if(a==='career-reassign-open'){openReassignModal(+d.id);return true;}
    if(a==='career-reassign-confirm'||a==='career-reassign-unlock'){
      const line=Project.reassign(c,people,+d.id,d.taskId);
      document.getElementById('modal')?.close();
      persistCareer();render();toast(line);return true;
    }
    if(a==='career-reassign-unassign'){
      const line=Project.unassign(c,people,+d.id);
      document.getElementById('modal')?.close();
      persistCareer();render();toast(line);return true;
    }
    if(a==='spine-decision'){
      const lines=Spine.resolveDecision(c,+d.msgId,+d.opt);
      state.msgId=+d.msgId;
      persistCareer();render();toast(lines[lines.length-1]||'已回复上级。');return true;
    }
    if(a==='msg-open'){
      state.msgId=+d.id;state.msgFilter=state.msgFilter||'all';
      Spine.markRead(c,+d.id);
      persistCareer();render();
      const opened=(c.spine.messages||[]).find(m=>m.id===+d.id);
      // History selection only changes the record being read; event handling uses explicit entries.
      return true;
    }
    if(a==='weekly-open'){
      Spine.markRead(c,+d.id);persistCareer();render();
      openWeeklyModal(+d.id);return true;
    }
    if(a==='monthly-open'){
      Spine.markRead(c,+d.id);persistCareer();render();
      openMonthlyModal(+d.id);return true;
    }
    if(a==='msg-filter'){
      state.msgFilter=d.msgfilter||'all';
      render();return true;
    }
    if(a==='message-open-project'){
      const project=(c.projects||[]).find(pr=>String(pr.id)===String(d.projectId));
      if(!project)throw Error('对应项目已不存在，可能已在其他存档中结项。');
      c.project=project;state.page='projects';state.lastGamePage='projects';state.projectPoolFilter=project.settled?'settled':'active';
      state.inspectProductId=d.productId||project.productId||c.product?.id;state.inspectProjectId=project.id;state.inspectProjectKind=project.kind;
      state.focusProjectTaskId=d.taskId||null;
      const domId=d.taskId?`project-task-${encodeURIComponent(project.id)}-${encodeURIComponent(d.taskId)}`:null;
      render();state.focusProjectTaskId=null;persistCareer();
      requestAnimationFrame(()=>document.getElementById(domId)?.scrollIntoView({behavior:'smooth',block:'center'}));
      return true;
    }
    if(a==='contest-open'){openContestModal();return true;}
    if(a==='contest-ceremony'){openContestCeremony(d.month,true);return true;}
    if(a==='contest-ceremony-reveal'){
      if(state.contestCeremony){state.contestCeremony.revealed=true;openContestCeremony(state.contestCeremony.month);}
      return true;
    }
    if(a==='contest-ceremony-next'){
      const scene=state.contestCeremony;if(!scene)return true;
      const rec=window.Contest.ensure(c).history.find(h=>h.month===scene.month),count=Object.keys(rec?.awards||{}).length;
      if(scene.phase==='arrival')scene.phase='nominations';
      else if(scene.phase==='nominations'){scene.phase='reveal';scene.awardIndex=0;scene.revealed=false;}
      else if(scene.phase==='reveal'&&scene.revealed){if(scene.awardIndex<count-1){scene.awardIndex++;scene.revealed=false;}else{scene.phase='finale';rec.ceremonySeen=true;persistCareer();}}
      openContestCeremony(scene.month);return true;
    }
    if(a==='contest-ceremony-finish'){state.contestCeremony=null;document.getElementById('modal')?.close();render();return true;}
    if(a==='contest-confirm'){openContestConfirm(d.award,d.tier);return true;}
    if(a==='contest-back'){openContestModal();return true;}
    if(a==='mindset-raise'){
      const member=people[+d.id];if(!member||member.state!=='已入职')throw Error('只能给已入职成员加薪。');
      const cur=member.offer?.salary||0;
      modal(`给 ${member.name} 加薪`,`<p>当前日薪 ¥${cur}。加薪可显著提升士气与忠诚、降低离职风险；一次性补发按（新日薪 − 当前日薪）× 2 计入现金，新日薪计入团队预算与每日结算。</p><label>新日薪（元 / 天）<input id="raise-salary" type="number" min="${cur+10}" max="600" step="1" value="${Math.min(600,cur+30)}"></label><p class="muted">余额 ¥${c.cash.toLocaleString()} · 不额外扣时间。</p>`,button('确认加薪','confirm-raise','primary')+`<input type="hidden" id="raise-id" value="${member.id}">`);return true;
    }
    if(a==='confirm-raise'){
      const id=Number(document.getElementById('raise-id')?.value);
      const line=Mindset.raise(c,people[id],Number(document.getElementById('raise-salary')?.value));
      document.getElementById('modal').close();render();toast(line);return true;
    }
    if(a==='offer'){
      if(!state.finished[p.id]||!p.revealed||!['已面试','人才池'].includes(p.state))throw Error('请先完成面试；已有 Offer 请到团队页面处理。');
      const guided=Career.onboardingOffer(c,people,p);
      modal(`向 ${p.name} 发出 Offer`,`<p>期望日薪：${esc(p.salary)}。${guided?'首次招聘由林悦协助，请按期望日薪或更高薪资发出 Offer，确认后当天入职；以后的 Offer 明天回复，接受后再隔一个工作日入职。':'明天回复，接受后再隔一个工作日入职。'}</p><label>提供日薪（元 / 天）<input id="offer-salary" type="number" min="${guided?Career.expected(p):100}" max="600" step="1" value="${Career.expected(p)}"></label><p>不额外扣时间，招聘名额不限。团队日薪基准预算 ¥${c.dailyCap}（允许超出，超出后顶栏红字预警）。入职当天先计入团队日薪，结束当天再结算工资。</p>`,button('确认发出','confirm-offer','primary'));return true;
    }
    if(a==='confirm-offer'){
      if(!state.finished[p.id])throw Error('请先完成面试。');
      Career.send(c,people,p,Number(document.getElementById('offer-salary')?.value));state.started[p.id]=false;document.getElementById('modal').close();render();toast(p.state==='已入职'?`${p.name} 已确认入职，并安排在你的附近。`:'Offer 已发出，明天查看回复。');return true;
    }
    if(a==='save-note'){
      const targetPerson = people.find(x=>x.id===state.person) || people[state.person] || p;
      if(!targetPerson)throw Error('请先选择候选人。');
      state.notes=state.notes||{};state.ratings=state.ratings||{};
      // 主动读取最新输入，避免中文输入法未触发完整 input、粘贴或自动填充导致内容未同步
      const noteEl=document.getElementById('note');
      if(noteEl)state.notes[targetPerson.id]=noteEl.value;
      targetPerson.notes=state.notes[targetPerson.id];
      targetPerson.ratings={...(state.ratings[targetPerson.id]||{})};
      persistCareer();
      // 按钮即时反馈：临时切换为成功态，2 秒后恢复默认文案
      const btn=document.querySelector('[data-action="save-note"]');
      if(btn){
        btn.innerHTML='✓ 评价已保存';
        btn.classList.add('saved');
        clearTimeout(handleCareerAction._saveNoteTimer);
        handleCareerAction._saveNoteTimer=setTimeout(()=>{
          const b=document.querySelector('[data-action="save-note"]');
          if(b){b.innerHTML='保存评价';b.classList.remove('saved');}
        },2000);
      }
      toast(saveProblem?'保存失败，请检查浏览器存储。':'评价已保存至本地存档。');
      return true;
    }
    if(a==='schedule'){modal('面试安排',`<p>第 ${c.day} 个工作日 · 时间制</p><p>每次面试需 30 分钟专注时间，并行工作会分摊速度；完成后自由追问，阅读和决策不额外扣时。</p>`);return true;}
    if(a==='plan'){modal('本轮招聘计划',`<p>AI 知识助手 · 招募准备</p><p>招聘名额不限，当前资金 ¥${c.cash.toLocaleString()}，团队每日预算基准 ¥${c.dailyCap}（允许超支，超支后顶栏红字预警提醒）。</p><p>新生涯从公司官网招聘开始：1 点立即收 4 份简历，薪资上浮约 20%。完成新人谈话与首次验收后开放同事推荐；累计两次有效面试与三次正式验收后开放小红书招聘。有效面试需要结束谈话、提出至少三个不同问题，并填写四项评价；进度可在「任务」查看。</p><p>解锁后，同事推荐 2 点等 1 天收 2 份简历，薪资正常并附背景反馈；小红书 3 点等 2 天收 6 份，薪资下调约 15%。各渠道有独立冷却。先完成面试，再发出 Offer。</p><p>入职后的工作日结算薪资；在「项目」分工、指导和正式验收，积累交付与成员成长。旧存档保留原有渠道权限。</p>`);return true;}
  }catch(error){toast(error.message);}
  return true;
}
document.addEventListener('click',()=>queueMicrotask(persistCareer));
let saveTimer;
document.addEventListener('input',()=>{clearTimeout(saveTimer);saveTimer=setTimeout(persistCareer,300);});
window.addEventListener('pagehide',persistCareer);

// Message history is a modal workspace over the current office floor.
window.mountMessageWindow=function(){
  if(!state.messageWindowOpen||!state.career)return;
  const dialog=document.createElement('dialog');dialog.className='message-window';
  dialog.setAttribute('aria-label','消息记录');
  dialog.innerHTML='<svg class="message-frame" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true"><path d="M2 28L26 2H222L234 8H716L736 28H920L944 8H976L998 30V474L976 498H24L2 476Z"/><path class="message-trace" d="M8 48V28L30 8H80M920 8H974L992 28V60M992 440V472L972 492H930M70 492H28L8 472V446M280 8L294 18H378L392 8M720 78H842L878 40H942"/></svg><button type="button" class="message-window-close" aria-label="关闭消息记录">×</button>'+messagesPage();
  document.body.append(dialog);
  dialog.querySelector('[data-page="office"]')?.remove();
  const close=()=>{state.messageWindowOpen=false;dialog.close();dialog.remove();document.querySelector('.sidebar [data-page="messages"]')?.classList.remove('active');document.querySelector('.sidebar [data-page="office"]')?.classList.add('active');document.querySelector('[data-page="messages"]')?.focus();window.resumeAfterReading?.();window.syncWindowInert?.();};
  dialog.querySelector('.message-window-close').onclick=close;
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  dialog.addEventListener('click',e=>{if(e.target.closest('[data-page="office"]')){e.preventDefault();e.stopPropagation();close();}});
  dialog.show();window.syncWindowInert?.();
};

window.mountWorkspaceWindow=function(){
  const names={calendar:'日程安排',projects:'项目管理',hackathon:'赛事中心',tactics:'战术安排',interns:'实习生招聘',catalog:'实习生图鉴',orgchart:'公司',tasks:'任务',analytics:'数据分析'};
  if(!state.career||!names[state.page])return false;
  const main=document.querySelector('#app .main');if(!main)return false;
  const dialog=document.createElement('dialog');dialog.className='message-window workspace-window';dialog.dataset.workspace=state.page;dialog.setAttribute('aria-label',names[state.page]);
  dialog.innerHTML='<svg class="message-frame" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-hidden="true"><path d="M2 28L26 2H222L234 8H716L736 28H920L944 8H976L998 30V474L976 498H24L2 476Z"/><path class="message-trace" d="M8 48V28L30 8H80M920 8H974L992 28V60M992 440V472L972 492H930M70 492H28L8 472V446"/></svg><header class="workspace-window-head"><h1>'+names[state.page]+'</h1><button type="button" class="message-window-close" aria-label="关闭'+names[state.page]+'">×</button></header><div class="workspace-window-body"></div>';
  const body=dialog.querySelector('.workspace-window-body');while(main.firstChild)body.append(main.firstChild);
  main.innerHTML=window.OfficeUI.page();document.body.append(dialog);
  const close=()=>{if(state.page==='orgchart'&&dialog.querySelector('.org-chart-panel.is-fullscreen'))window.OrgChartUI?.action('fullscreen',{value:false});state.page='office';state.lastGamePage='office';dialog.close();render();};
  dialog.querySelector('.message-window-close').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();if(state.page==='orgchart'&&dialog.querySelector('.org-chart-panel.is-fullscreen')){window.OrgChartUI?.action('fullscreen',{value:false});return;}close();});
  dialog.show();return true;
};
// A shade click is retargeted to body. Require the press to start there as well,
// so dragging from a window into the shade cannot dismiss it accidentally.
let workspaceShadePressed=false;
document.addEventListener('pointerdown',e=>{workspaceShadePressed=e.button===0&&e.target===document.body;},true);
document.addEventListener('pointercancel',()=>{workspaceShadePressed=false;},true);
document.addEventListener('click',e=>{
  const pressed=workspaceShadePressed;workspaceShadePressed=false;
  if(!pressed||e.target!==document.body||document.getElementById('onboarding-meeting'))return;
  const win=[...document.querySelectorAll('body>dialog.message-window[open]')].at(-1);
  if(!win)return;
  e.preventDefault();e.stopPropagation();
  win.querySelector('.message-window-close')?.click();
},true);
window.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||e.defaultPrevented||window.OnboardingMeeting?.active()||document.querySelector('#modal[open],dialog.meeting-dialog[open],dialog.welcome-dialog[open]'))return;
  const win=document.querySelector('dialog.workspace-window[open],dialog.message-window[open]');
  if(win){e.preventDefault();win.dispatchEvent(new Event('cancel',{cancelable:true}));}
});
