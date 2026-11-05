const icons={home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',chat:'M21 11a8 8 0 0 1-8 8H7l-4 3V11a9 9 0 0 1 18 0ZM7 10h10M7 14h6',calendar:'M4 5h16v16H4zM8 2v6M16 2v6M4 10h16M8 14h2M14 14h2M8 17h2',project:'M3 6h7l2 3h9v12H3zM3 6V3h7l2 3h8v3',tasks:'M9 3h6v3H9zM9 4H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2M8.5 12.5l2.5 2.5 4.5-4.5',people:'M16 21v-3a5 5 0 0 0-10 0v3M11 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8M19 10a3 3 0 0 0 0-6M19 14a4 4 0 0 1 3 4v3',cap:'m2 8 10-5 10 5-10 5L2 8Zm4 3v6c4 3 8 3 12 0v-6M22 8v8',chart:'M4 21V11h4v10M10 21V7h4v14M16 21V3h4v18',building:'M4 21V3h12v18M16 10h5v11M8 7h4M8 11h4M8 15h4M8 21v-3h4v3',settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',sun:'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 1v2M12 21v2M1 12h2M21 12h2M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2',search:'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14M15 15l6 6',arrow:'m9 5 7 7-7 7',plus:'M12 4v16M4 12h16',file:'M5 2h10l4 4v16H5zM14 2v5h5M8 12h8M8 16h8',link:'m9 15 6-6M8 16l-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0M16 8l1-1a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0',send:'m3 3 19 9-19 9 4-9-4-9Zm4 9h15',check:'m4 12 5 5L20 6',clock:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M12 6v6l4 2',bell:'M5 17h14l-2-3V9a5 5 0 0 0-10 0v5l-2 3ZM10 21h4',brief:'M3 7h18v14H3zM8 7V3h8v4M3 12h18M10 12v3h4v-3',tactics:'M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.5 2.5M16.5 16.5l2.5 2.5M5 19l2.5-2.5M16.5 7.5l2.5-2.5M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8',trophy:'M7 4h10v5a5 5 0 0 1-10 0V4ZM7 5H4v1a3 3 0 0 0 3 4M17 5h3v1a3 3 0 0 1-3 4M12 14v4M8 21h8M10 18h4',music:'M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',volume:'M11 5L6 9H2v6h4l5 4V5Zm4.5 3.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14'};
const I=(n)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[n]||icons.grid}"/></svg>`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

var people = (window.InternPool && window.InternPool.buildTalentPool) ? window.InternPool.buildTalentPool() : [
  {id:0,portraitId:0,name:'林子涵',school:'清华大学',major:'计算机科学与技术',age:22,role:'AI 产品实习生',channel:'hr',tag:'AI 产品',skills:['Python','用户研究','Prompt 设计'],term:'6 个月及以上',salary:'220–260 元 / 天',exp:'1 段实习',state:'待面试',intro:'希望把对 AI 的好奇，变成真正有人使用的产品。',highlights:['参与校园 AI 问答助手，负责需求调研与对话流程设计。','熟悉 Python、SQL，能够独立完成基础数据分析。'],hr:'清华背景，表达极佳。建议核实秋招时间分配。',discoveries:[]}
];
if(typeof window !== 'undefined') window.people = people;
const labels={hr:'HR 推荐',social:'小红书直招',peer:'同事推荐'};
const PLAYER_BACKGROUNDS = {
  top985: {
    id: 'top985',
    name: '顶级985 · CS/理工科班',
    school: '清华大学',
    major: '计算机科学与技术',
    schoolTier: 'T0',
    traitTitle: '技术共鸣',
    traitDesc: '自身硬核代码底子扎实。研发评审说话更有分量，招募T0名校候选人时具备同门光环。',
    badge: '985科班'
  },
  key211: {
    id: 'key211',
    name: '重点211 · 交互/新媒体',
    school: '同济大学',
    major: '设计创意学院 · 交互设计',
    schoolTier: 'T1',
    traitTitle: '敏捷推进',
    traitDesc: '原型与体验感知极佳，执行推进力强，项目实践经验更高。',
    badge: '211名校'
  },
  overseas: {
    id: 'overseas',
    name: '海外QS名校 · AI/HCI',
    school: '卡耐基梅隆大学',
    major: '人工智能与人机交互',
    schoolTier: 'T0',
    traitTitle: '前沿人脉',
    traitDesc: '自带前沿学术视野与海外人脉，同事推荐渠道冷却减少1天。',
    badge: '海外名校'
  },
  cross_grassroots: {
    id: 'cross_grassroots',
    name: '双非跨界逆袭 · 实战老手',
    school: '深圳大学',
    major: '工业设计（自学AI产品）',
    schoolTier: 'T2',
    traitTitle: '地表最强Mentor',
    traitDesc: '从一线摸爬滚打，极懂实习生心声，谈心挽留与忠诚成长效果显著。',
    badge: '跨界逆袭'
  }
};
const navs=[['office','grid','办公楼层'],['messages','chat','消息'],['calendar','calendar','日程'],['projects','project','项目'],['hackathon','brief','赛事'],['interns','cap','实习生招聘'],['orgchart','building','公司'],['tasks','tasks','任务'],['analytics','chart','数据'],['title','home','开始主页']];
var state={
  page:'title',lastGamePage:'projects',playerName:'陈默',person:0,channel:'all',filter:'全部',catalogArchFilter:'all',catalogChannelFilter:'all',query:'',tab:'对话',contact:0,day:2,period:'本周',done:{},chats:{},notes:{},ratings:{},started:{},finished:{},messages:{},tasks:[{name:'梳理知识库问答的核心场景',owner:'你',type:'需求分析',stage:0},{name:'完成首轮用户访谈',owner:'你',type:'用户研究',stage:1},{name:'AI 助手首页交互方案',owner:'陈可 · 设计',type:'交互设计',stage:1},{name:'知识库检索效果评估',owner:'周予 · 研发',type:'技术验证',stage:2}],drafts:{},
  setup:{
    slot:null,
    companyTier:'unicorn',
    gender:'男',
    name:'陈默',
    backgroundId:'top985',
    school:'清华大学',
    major:'计算机科学与技术'
  }
};
if(typeof window !== 'undefined') window.state = state;

const initialState=JSON.parse(JSON.stringify(state));

const toast=(msg,type)=>{
  let el=document.getElementById('toast');
  if(!el){
    // 若 #toast 曾随 modal dialog 被一并移除，则在 body 中重建，保证后续提示可用
    el=document.createElement('div');
    el.id='toast';
    el.setAttribute('role','status');
    document.body.appendChild(el);
  }
  // showModal() 会把 dialog 提升到 Top Layer，body 里的 #toast 无论 z-index 多大都会被遮住；
  // 因此若存在打开中的模态 dialog，就把 #toast 移入其中，确保提示浮在弹窗最上层可见。
  const openDialog=document.querySelector('dialog[open]:not(.workspace-window):not(.message-window)');
  const host=openDialog||document.body;
  if(el.parentElement!==host)host.appendChild(el);
  el.textContent=msg;
  el.classList.add('show');
  if(type==='error'||type==='err'||/失败|非法|打回|不能|错误|超限/.test(msg))window.SFX?.play('error');
  else if(type==='warn'||type==='warning'||/超预算|风险|预警|警告|必须/.test(msg))window.SFX?.play('warning');
  else window.SFX?.play('pop');
  clearTimeout(toast._timer);
  toast._timer=setTimeout(()=>{
    el.classList.remove('show');
    // 隐藏后归还 body，避免 dialog 关闭/移除时把 toast 一起销毁
    if(el.parentElement!==document.body)document.body.appendChild(el);
  },2500);
};

// Reading surfaces pause a running workday and return it to its previous state
// when the last surface closes. A pause the player made stays paused.
let resumeClockAfterReading=false;
let readingPausedDay=null;
function pauseForReading(){
  if(!state.career)return;
  if(window.Career?.clockPause(state.career)){
    resumeClockAfterReading=true;
    readingPausedDay=state.career.day;
    window.refreshOfficeClock?.();
    window.persistCareer?.();
  }
}
function resumeAfterReading(){
  if(!resumeClockAfterReading||!state.career||state.page!=='office'||state.messageWindowOpen||document.querySelector('dialog[open]')||window.GuidanceFeedback?.active())return;
  resumeClockAfterReading=false;
  if(state.career.day!==readingPausedDay)return;
  const clock=window.Career.clock(state.career);
  if(clock.paused&&!(!clock.settled&&clock.minute>=1440))clock.paused=false;
  window.refreshOfficeClock?.();
  window.persistCareer?.();
}
document.addEventListener('close',()=>queueMicrotask(resumeAfterReading),true);
window.resumeAfterReading=resumeAfterReading;
window.pauseForReading=pauseForReading;

const modal=(title,body,actions='',opts={})=>{
  const el=document.getElementById('modal');
  if(!el)return;
  pauseForReading();
  el.oncancel=null;
  el.className = (opts.cls || '')+' event-surface';
  if(opts.customContent){
    el.innerHTML = opts.customContent;
  } else {
    el.innerHTML=`
      <div class="modal-default-inner">
        <div class="modal-header-row">
          <div><span class="event-eyebrow">WORKPLACE EVENT</span><h2>${title}</h2></div>
          <button class="modal-close-icon-btn" data-action="close" aria-label="关闭" title="关闭窗口">✕</button>
        </div>
        <div class="modal-body-content">${body}</div>
        <div class="actions">${actions}<button class="secondary" data-action="close">关闭</button></div>
      </div>
    `;
  }
  if(typeof el.showModal==='function'&&!el.open){
    el.showModal();
    window.SFX?.play('tap');
  }
};
window.toast=toast;window.modal=modal;   // 显式暴露：const 声明不挂 window，跨模块 root.toast?.() 依赖此赋值

const avatar=(p,cls='')=>{
  let portId;
  let isPl = false;
  if(p && Number.isInteger(p.portraitId) && !p.isPlayer){
    portId = p.portraitId;
  } else if(!p || !Number.isInteger(p.id) || p.isPlayer){
    isPl = true;
    const gender = p?.gender || state.career?.player?.gender || state.setup?.gender || '男';
    const appearanceId=p&&Object.prototype.hasOwnProperty.call(p,'appearanceId')?p.appearanceId:state.career?.player?.appearanceId;
    const look=window.PlayerLooks?.get(appearanceId,gender);
    if(look)return `<span class="avatar portrait player-avatar ${cls}" data-appearance-id="${look.id}" role="img" aria-label="${esc(p?.name||state.career?.player?.name||'你')}的立绘"><span class="portrait-art"><img class="player-look-sheet" src="${look.src}" alt="" draggable="false" style="left:-${look.left}%;transform:translateY(-${look.top}%)"></span></span>`;
    portId = gender === '女' ? 30 : 32;
  } else {
    portId = p.portraitId !== undefined ? p.portraitId : (p.id % window.InternPool.PORTRAIT_GENDERS.length);
  }
  const sheetIdx = Math.floor(portId / 6);
  const sheetNumber = (window.InternPool?.PORTRAIT_SHEETS && window.InternPool.PORTRAIT_SHEETS[sheetIdx]) || 1;
  const isFile = typeof location !== 'undefined' && location.protocol === 'file:';
  const vQ = isFile ? '' : '?v=0.8.6';
  const sheet = sheetNumber === 1 ? `assets/portraits.webp${vQ}` : `assets/portraits_${sheetNumber}.webp${vQ}`;
  const localId = portId % 6;
  const px = (localId % 3) * 50;
  const py = localId < 3 ? 0 : 100;
  const label = isPl ? (p?.name || state.career?.player?.name || '你') : (p?.name || '');
  return `<span class="avatar portrait ${isPl ? 'player-avatar ' : ''}${cls}" role="img" aria-label="${esc(label)}的立绘"><span class="portrait-art" style="background-image:url('${sheet}');--px:${px}%;--py:${py}%"></span></span>`;
};
if(typeof window !== 'undefined') window.avatar = avatar;
const pill=(text,cls='')=>`<span class="pill ${cls}">${esc(text)}</span>`;
const button=(text,action,cls='secondary',icon='')=>`<button class="${cls}" data-action="${action}">${icon?I(icon):''}${text}</button>`;

function titlePage(){
  return window.TitleScreen.render({
    hasSave: Boolean(state.career && typeof activeSlot !== 'undefined' && activeSlot),
    name: state.career?.player?.name || state.playerName || '陈默',
    day: state.career?.day || 1,
    gender: state.career?.player?.gender || '男'
  });
}
function setupWizardPage(){
  return window.CareerSetup.render(state.setup, Object.values(window.InternPool.COMPANY_TIERS), Object.values(PLAYER_BACKGROUNDS));
}
function startGame(){if(window.GamePurchase)window.GamePurchase.run(careerStart);else careerStart();}

function refreshOfficeClock(){
  window.InternShifts?.notify();
  const c=state.career,bar=document.querySelector('.office-time');
  if(!c||!bar)return;
  const t=Career.clock(c),time=bar.querySelector('#office-clock-label'),pause=bar.querySelector('#office-clock-pause'),speed=bar.querySelector('#office-clock-speed');
  if(time)time.textContent=Career.clockLabel(c);
  const phase=Career.clockPhase(c),night=t.minute>=Career.LIGHTS_OUT,atMorning=!t.settled&&t.minute>=1440;
  const sky=document.querySelector('.topbar .sun');
  if(sky){sky.dataset.dayHtml??=sky.innerHTML;const skyPhase=phase==='day'?'day':phase==='evening'?'evening':phase==='dawn'||phase==='morning'?'dawn':'night';if(sky.dataset.phase!==skyPhase){sky.dataset.phase=skyPhase;sky.innerHTML=skyPhase==='day'?sky.dataset.dayHtml:`<span aria-hidden="true" style="font-size:32px;line-height:1">${skyPhase==='night'?'☾':skyPhase==='evening'?'◐':'☀'}</span><small>${skyPhase==='night'?'深夜':skyPhase==='evening'?'夜幕':'清晨'}</small>`;sky.title=skyPhase==='day'?'办公室氛围':'办公室时间 · '+({night:'深夜',evening:'晚间',dawn:'清晨'})[skyPhase];}}
  if(pause){pause.textContent=atMorning?'午夜结算':t.paused?'▶':'Ⅱ';pause.setAttribute('aria-label',atMorning?'处理待办并开始新一天':t.paused?'继续时间':'暂停时间');pause.setAttribute('aria-pressed',String(t.paused));pause.disabled=false;}
  if(speed){speed.textContent=`${t.speed*(night?Career.NIGHT_SPEED:1)}×`;speed.setAttribute('aria-label',`当前 ${t.speed*(night?Career.NIGHT_SPEED:1)} 倍速，点击切换`);}
  const fill=bar.querySelector('#office-clock-fill'),progress=Math.max(0,Math.min(100,(t.minute-Career.WORK_START)/(Career.NEXT_MORNING-Career.WORK_START)*100));
  if(fill)fill.style.width=`${progress}%`;
  const status=bar.querySelector('#office-clock-status');
  const interaction=window.Office3DGame?.current?window.Office3DGame.interaction():window.OfficeActor?.interaction();
  if(status)status.textContent=atMorning?'午夜待结算':t.paused?'已暂停':window.OfficeMessages?.isOpen?.()||window.Office3DGame?.editing()||(interaction?.state==='talking'&&window.OfficeSocial?.KINDS[interaction.kind]?.cost>0)||!interaction&&(window.Office3DGame?.isOpen()||window.OfficeSocial?.isOpen?.()||window.OfficeDecor?.isOpen?.()||document.querySelector('.office-people-panel'))?'阅读中':({day:'办公时间',evening:'晚间办公 · 陆续下班',night:'办公室熄灯 · 夜间快进',dawn:'天色渐亮 · 等待早晨'})[phase];
  const dayLabel=bar.querySelector('.office-clock-day');if(dayLabel)dayLabel.textContent=`${t.minute>=1440?'AFTER MIDNIGHT':'WORKDAY'} / 第 ${c.day+(!t.settled&&t.minute>=1440?1:0)} 天`;
  const office=document.querySelector('.office-page');
  if(office){
    office.dataset.timePhase=phase;
    const brightness=phase==='night'?.18:phase==='dawn'?.18+.82*(t.minute-1800)/180:phase==='evening'?1-.42*(t.minute-Career.WORK_END)/(Career.LIGHTS_OUT-Career.WORK_END):1;
    office.style.setProperty('--office-brightness',brightness.toFixed(3));
    for(const marker of office.querySelectorAll('.office-seat[data-ref]'))marker.classList.toggle('shift-away',!!marker.dataset.ref&&t.minute>=Career.departure(c,marker.dataset.ref));
    let note=office.querySelector('.office-night-note');if(!note){note=document.createElement('div');note.className='office-night-note';note.setAttribute('role','status');office.append(note);}
    const members=Office.roster(c,people).filter(m=>m.ref!=='player'&&Office.locate(c,m.ref));
    const remaining=members.filter(m=>Career.departure(c,m.ref)>t.minute).length;
    note.hidden=phase==='day';
    if(phase==='evening'){const interns=Object.values(c.internShifts?.day===c.day?c.internShifts.records:{}).filter(r=>!r.left&&r.until>t.minute).length;note.innerHTML=`<span title="实习生自主决定下班时间，未完成任务保留进度">${interns} 位实习生自愿加班 · ${remaining} 位同事留守 · 你可加班至 22:45</span><button type="button" data-action="career-end">下班</button>`;}
    else{note.textContent=phase==='night'?(t.paused?'夜深了，办公室已经熄灯。点击播放继续夜间。':'夜深了，办公室已经熄灯。时间正在加速流逝……'):phase==='dawn'?'天色渐亮，新的一天即将开始。':'00:00 · 处理昨日待办，完成每日结算';}
    // Overtime spotlight: focus the player and dim the rest of the floor.
    let spot=office.querySelector('.office-spotlight');if(!spot){spot=document.createElement('div');spot.className='office-spotlight';spot.setAttribute('aria-hidden','true');office.append(spot);}
    spot.hidden=phase!=='evening';
    if(phase==='evening'){const hit=office.querySelector('.office-player-hit:not([hidden])');if(hit){const op=office.getBoundingClientRect(),hr=hit.getBoundingClientRect();spot.style.setProperty('--sx',((hr.left+hr.width/2-op.left)/op.width*100)+'%');spot.style.setProperty('--sy',((hr.top+hr.height/2-op.top)/op.height*100)+'%');}}
  }
  bar.classList.toggle('is-paused',t.paused);
}
window.refreshOfficeClock=refreshOfficeClock;
function mountOfficeClock(){
  const footer=document.querySelector('.office-map-footer'),c=state.career;
  if(!footer||!c)return;
  footer.querySelector('.office-legend')?.remove();
  const bar=document.createElement('div');bar.className='office-time';
  bar.innerHTML=`<div class="office-clock-face"><span class="office-clock-day">WORKDAY / 第 ${c.day} 天</span><strong id="office-clock-label"></strong><small id="office-clock-status" role="status"></small></div><div class="office-clock-actions"><button type="button" id="office-clock-pause" data-action="office-time-pause"></button><button type="button" id="office-clock-speed" data-action="office-time-speed"></button></div><div class="office-clock-progress" aria-label="完整一天 09:00 至次日 09:00"><div class="office-clock-marks"><span>09:00</span><span>18:00</span><span>23:00</span><span>次日 09:00</span></div><div class="office-clock-rail"><i id="office-clock-fill"></i></div></div>`;
  footer.prepend(bar);
  refreshOfficeClock();
}

window.syncWindowInert=function(){const app=document.getElementById('app');if(app)app.inert=!!document.querySelector('dialog.message-window[open]')&&!window.OnboardingMeeting?.active();};
function syncWindowInert(){window.syncWindowInert();}
function render(options = {}){
  window.GuidanceFeedback?.mount();
  window.BenefitFeedbackUI?.mount();
  window.OfficeUI?.rememberViewport();
  window.OnboardingMeeting?.prepare();
  if(state.page==='messages'){state.messageWindowOpen=true;state.page='office';window.OfficeActor?.cancelFollow();}
  if(state.page!=='office')state.messageWindowOpen=false;
  document.querySelector('.message-window')?.remove();
  document.querySelector('.workspace-window')?.remove();
  if(state.career){
    window.Tasks?.sync(state.career,people,state);
    if(state.page==='analytics')for(const product of window.Tasks?.products(state.career)||[])if(product.dailyStats?.length&&(product.voices?.length||product.latestLaunch?.feedback?.length))window.Tasks.record(state.career,'analyticsRead',product.id);
  }
  if(state.page==='team'){state.page='orgchart';state.companyTab='team';state.lastGamePage='orgchart';}
  if(state.page==='office')window.Office3DGame?.park();else window.Office3DGame?.stop();
  if(state.page!=='office'||state.messageWindowOpen){pauseForReading();}
  if(state.page!=='office'){window.OfficeMessages?.close();window.OfficeActor?.stop();window.OfficeDecor?.unmount();}
  if(state.page!=='hackathon'&&state.page!=='tactics')window.HackathonUI?.stop();
  if(state.page!=='combat')window.CombatUI?.stop();
  if(state.career&&state.page!=='title'&&state.page!=='setup')window.Hackathon?.invite(state.career);
  if(state.career&&state.page!=='title'&&state.page!=='setup')window.OrgChart?.ensure(state.career,people);
  state.page = state.page || 'title';
  window.BGM?.sync(state.page);
  window.TitleScreen?.stopCarousel();
  if(state.page === 'title'){
    document.getElementById('app').innerHTML = titlePage();
    window.TitleScreen?.startCarousel();
    return;
  }
  if(state.page === 'setup'){
    document.getElementById('app').innerHTML = setupWizardPage();
    return;
  }
  if(state.fullscreenPersonId != null || (state.page === 'hackathon' && state.hackView === 'league-person')){
    if(state.fullscreenPersonId != null && !state.leaguePersonId){
      state.leaguePersonId = String(state.fullscreenPersonId).startsWith('talent_') || String(state.fullscreenPersonId).startsWith('lp_') ? state.fullscreenPersonId : `talent_${state.fullscreenPersonId}`;
    }
    document.getElementById('app').innerHTML = window.LeagueUI?.page(state.career, 'league-person') || '';
    return;
  }

  const cl = document.getElementById('candidate-list');
  const savedCandidateScroll = options.resetScroll ? 0 : (cl ? cl.scrollTop : (state.candidateScrollTop || 0));

  // 局部滚动容器：innerHTML 整块重建会把 scrollTop 归零（例如点左侧项目卡片后又被弹回列表顶部）。
  // 这里在重建前记下位置，重建后连同下一帧各恢复一次（等布局稳定）。
  const KEEP_SCROLL_SELECTORS = ['.project-sidebar', '.project-nav-list', '.project-main-panel', '.ibx-rows'];
  const keptScrolls = options.resetScroll ? {} : KEEP_SCROLL_SELECTORS.reduce((acc, sel) => {
    const el = document.querySelector(sel);
    if (el && el.scrollTop > 0) acc[sel] = el.scrollTop;
    return acc;
  }, {});

  const pProfile = state.career?.player || {
    name: state.playerName || '陈默',
    gender: state.setup?.gender || '男',
    school: '清华大学',
    major: '计算机科学与技术',
    traitTitle: '技术共鸣'
  };
  const cProfile = state.career?.company || {
    id: 'unicorn',
    name: '向光科技',
    tierName: 'B轮明星独角兽'
  };
  const sp = (window.Spine && state.career) ? window.Spine.summary(state.career) : null;
  const prestige = (window.Prestige && state.career) ? window.Prestige.summary(state.career) : null;
  const prestigeChip=prestige?`<button class="player-prestige-chip prestige-${prestige.rank.id}" data-action="prestige-open" style="--prestige-progress:${prestige.progress}%" title="${esc(prestige.rank.name)} · ${prestige.score.toLocaleString()} 分${prestige.company?.label?` · ${esc(prestige.company.name)}（${esc(prestige.company.label)}）加分 ×${prestige.company.mult}`:''}"><i>✦</i><span>${esc(prestige.rank.name)}</span><b>${window.Prestige.formatShort(prestige.score)}</b>${prestige.recentDelta?`<em>${prestige.recentDelta>0?'+':''}${window.Prestige.formatShort(prestige.recentDelta)}</em>`:''}</button>`:'';
  const spUnread = state.career&&window.OfficeMessages?OfficeMessages.history(state.career).filter(m=>!m.read).length:sp?sp.unread:0;
  const spMetrics = sp ? [['信任', Math.round(sp.trust), '★'], ['压力', Math.round(sp.pressure), '!'], ['幸福感', Math.round(sp.wellbeing), '♥']] : [];

  document.getElementById('app').innerHTML=`<div class="layout" ${window.SidebarUI?.attributes()||''}><aside class="sidebar">${window.SidebarUI?.button()||''}<div class="sidebar-day"><div class="clock">第 ${state.career?.day||1} 天 <span>工作日</span></div><div class="date">${careerDate()}${sp&&sp.stage?` · ${sp.stage.status==='进行中'?`距阶段期限 ${Math.max(0,sp.stage.deadlineDay-(state.career?.day||1))} 天`:`阶段${sp.stage.status}`}`:''}</div></div><div class="navlabel">工作空间</div><nav>${navs.map(([id,icon,name])=>{
    const hasLaunch = !!(state.career?.product?.latestLaunch);
    const isOpen = id==='tasks' || id==='title' || id==='interns' || id==='catalog' || id==='team' || id==='projects' || id==='messages' || id==='calendar' || id==='analytics' || id==='hackathon' || id==='orgchart' || id==='office' || id==='tactics';
    const isActive = (state.messageWindowOpen?id==='messages':id===state.page)||(id==='hackathon'&&['tactics','combat'].includes(state.page))||(id==='interns'&&state.page==='catalog');
    const badge = id==='tasks'&&state.career&&window.Tasks?.pending(state.career).length?`<b class="nav-badge">${Tasks.pending(state.career).length}</b>`:(id==='messages' && spUnread) ? `<b class="nav-badge">${spUnread}</b>` : (id==='analytics' && hasLaunch && [...(state.career?.products||[]),state.career?.product].some(p=>p?.analyticsNewBadge)) ? '<b class="nav-badge new">NEW</b>' : '';
    return `<button title="${name}${isOpen?'':' · 暂未开放'}" class="nav ${isActive?'active':''} ${isOpen?'':'reserved'}" ${isOpen?`data-page="${id}"`:'disabled aria-disabled="true"'}>${I(icon)}<span>${name}</span>${badge}${isActive?'<i class="nav-light"></i>':''}</button>`;
  }).join('')}</nav><div class="navbottom"><div class="city-peek"><span>SHENZHEN</span><strong>深圳 · 南山</strong></div></div></aside><header class="topbar"><div class="row player">${avatar({name: pProfile.name, isPlayer: true, gender: pProfile.gender},'you')}<div><strong>${esc(pProfile.name)} <span class="player-trait-tag">${esc(pProfile.traitTitle || '能力特质')}</span>${pProfile.rank?` <span class="player-trait-tag">${esc(pProfile.rank)}</span>`:''} ${prestigeChip}${sp?` <span class="player-trait-tag spine-chip ${sp.ended?(sp.ended==='达成'?'spine-win':'spine-lose'):''}" title="${esc(sp.boss.title)} ${esc(sp.boss.name)}">${esc(sp.mood)}</span>`:''}</strong><div class="date">${esc(cProfile.name)} · ${esc(pProfile.school)}</div></div></div><div class="row worldtime"><div class="hud-date"><strong>${careerDate()}</strong><small>工作日 · 办公室</small></div><span class="sun" title="办公室氛围（随压力变化）">${I('sun')}<small>${sp?sp.atmosphere:'晴'}</small></span></div><div class="metrics">${spMetrics.map(([n,v,g],i)=>`<div class="metric"><span class="metric-symbol m${i+1}">${g}</span><div><label>${n}</label><strong>${v}<span class="metric-denom">/100</span></strong><div class="bar"><i style="width:${v}%"></i></div></div></div>`).join('')}</div>${topbarActions()}<button type="button" class="tb-music-toggle" data-action="toggle-music" data-music-toggle data-label-on="音乐" data-label-off="静音" aria-pressed="${!window.BGM?.muted}" data-muted="${window.BGM?.muted?'1':'0'}" aria-label="${window.BGM?.muted?'开启背景音乐':'关闭背景音乐'}" title="${window.BGM?.muted?'开启背景音乐':'关闭背景音乐'}">${I('music')}<span>${window.BGM?.muted?'静音':'音乐'}</span></button><button type="button" class="tb-sfx-toggle" data-action="toggle-sfx" data-sfx-toggle data-label-on="音效" data-label-off="静音" aria-pressed="${!window.SFX?.muted}" data-muted="${window.SFX?.muted?'1':'0'}" aria-label="${window.SFX?.muted?'开启音效':'关闭音效'}" title="${window.SFX?.muted?'开启音效':'关闭音效'}">${I('volume')}<span>${window.SFX?.muted?'静音':'音效'}</span></button></header><main class="main">${(state.page==='title'?titlePage():state.page==='catalog'?catalogPage():state.page==='projects'?projectsPage():state.page==='messages'?messagesPage():state.page==='calendar'?calendarPage():state.page==='combat'?window.CombatUI.page():state.page==='hackathon'?window.HackathonUI.page():state.page==='tactics'?(window.HackathonUI?.tacticsPage?.()||tacticsPage()):state.page==='orgchart'?window.OrgChartUI.page():state.page==='office'?window.OfficeUI.page():state.page==='tasks'?window.TasksUI.page():state.page==='analytics'?analyticsPage():recruitment())}</main></div>`;

  const workspaceOpen=window.mountWorkspaceWindow?.();
  if(state.page==='orgchart')window.OrgChartUI?.mount();
  if(state.page==='office'||workspaceOpen)window.OfficeUI?.mount();
  if(state.page==='office'||workspaceOpen)mountOfficeClock();
  if(state.page==='office'||workspaceOpen)window.OfficeUI?.mountFolding();
  window.TasksUI?.mount();
  window.OnboardingMeeting?.mount();
  window.MeetingUI?.mount();
  window.MemberWelcomeUI?.mount();
  window.LeadershipCallsUI?.mount();
  window.GameFeel?.mount();
  window.CombatUI?.mount();
  window.LeagueMatchdayUI?.mount();
  window.mountMessageWindow?.();
  syncWindowInert();
  resumeAfterReading();
  const newCl = document.getElementById('candidate-list');
  if (newCl && savedCandidateScroll > 0) {
    newCl.scrollTop = savedCandidateScroll;
    requestAnimationFrame(() => {
      if (newCl) newCl.scrollTop = savedCandidateScroll;
    });
  }

  for (const sel of Object.keys(keptScrolls)) {
    const value = keptScrolls[sel];
    const el = document.querySelector(sel);
    if (el) el.scrollTop = value;
    requestAnimationFrame(() => {
      const node = document.querySelector(sel);
      if (node) node.scrollTop = value;
    });
  }
}

function catalogPage(){
  const recruitablePeople = people.filter(p => !p.orgEmployee);
  const total = recruitablePeople.length;
  const hrCnt = recruitablePeople.filter(p => p.channel === 'hr').length;
  const socialCnt = recruitablePeople.filter(p => p.channel === 'social').length;
  const peerCnt = recruitablePeople.filter(p => p.channel === 'peer').length;
  const offerCnt = recruitablePeople.filter(p => p.state === '已发Offer').length;
  const interviewedCnt = recruitablePeople.filter(p => p.state === '已面试').length;
  const pendingCnt = recruitablePeople.filter(p => p.state === '待面试').length;

  const archCategories = [
    { id: 'all', name: '全部原型' },
    { id: 'packaging_master', name: '包装大师' },
    { id: 'hidden_genius', name: '扫地僧/宝藏' },
    { id: 'overachiever', name: '高能卷王' },
    { id: 'gold_plated_hopper', name: '大厂镀金' },
    { id: 'rebel_geek', name: '刺头技术狂' },
    { id: 'sincere_beginner', name: '真诚高潜' }
  ];

  const channelCategories = [
    { id: 'all', name: '全部渠道' },
    { id: 'hr', name: 'HR 推荐' },
    { id: 'social', name: '小红书直招' },
    { id: 'peer', name: '同事推荐' }
  ];

  const currentArchFilter = state.catalogArchFilter || 'all';
  const currentChannelFilter = state.catalogChannelFilter || 'all';

  const filtered = people.filter(p => {
    if(state.catalogPersonId!=null)return p.id===Number(state.catalogPersonId);
    if(p.orgEmployee)return false;
    if (currentArchFilter !== 'all' && p.archetypeId !== currentArchFilter) return false;
    if (currentChannelFilter !== 'all' && p.channel !== currentChannelFilter) return false;
    return true;
  });

  return heading(
    '实习生人才图鉴 · 开发者监视器',
    `全量人才库架构接入监视器 · 实时查看 ${total} 位候选人三层身份解耦属性、真实能力、隐藏心智与离职暗坑`,
    button('前往招聘工作台', 'go-interns', 'primary', 'cap') + button('管理存档', 'reset-pool', 'secondary', 'clock')
  ) + `
  <div class="catalog-stats">
    <div class="catalog-stat-card">
      <div class="brandmark" style="width:36px;height:36px;font-size:16px">${I('people')}</div>
      <div>
        <strong>${total} 位全量接入</strong>
        <div><span>${total} 位程序化随机候选人 · ${window.InternPool.PORTRAIT_SHEETS.length} 套人物图集（含组织角色）</span></div>
      </div>
    </div>
    <div class="catalog-stat-card">
      <div class="brandmark" style="width:36px;height:36px;font-size:16px;background:#52c41a">${I('brief')}</div>
      <div>
        <strong>3 大招募渠道</strong>
        <div><span>HR官网(${hrCnt}) · 小红书(${socialCnt}) · 内推(${peerCnt})</span></div>
      </div>
    </div>
    <div class="catalog-stat-card">
      <div class="brandmark" style="width:36px;height:36px;font-size:16px;background:#722ed1">${I('project')}</div>
      <div>
        <strong>6 维职场性格原型</strong>
        <div><span>解耦真实能力与心智偏好</span></div>
      </div>
    </div>
    <div class="catalog-stat-card">
      <div class="brandmark" style="width:36px;height:36px;font-size:16px;background:#fa8c16">${I('check')}</div>
      <div>
        <strong>${offerCnt} Offer / ${interviewedCnt} 已面</strong>
        <div><span>待面试 ${pendingCnt} 人 · 支持直接开启测试</span></div>
      </div>
    </div>
  </div>

  <div class="catalog-filters">
    <span style="font-size:12px;font-weight:600;color:#506a88;margin-right:4px">原型过滤：</span>
    ${archCategories.map(a => `<button data-arch-filter="${a.id}" class="${currentArchFilter === a.id ? 'active' : ''}">${a.name}${a.id === 'all' ? ` (${total})` : ` (${recruitablePeople.filter(x => x.archetypeId === a.id).length})`}</button>`).join('')}
  </div>
  <div class="catalog-filters" style="margin-top:-10px">
    <span style="font-size:12px;font-weight:600;color:#506a88;margin-right:4px">渠道过滤：</span>
    ${channelCategories.map(c => `<button data-catalog-channel="${c.id}" class="${currentChannelFilter === c.id ? 'active' : ''}">${c.name}${c.id === 'all' ? ` (${total})` : ` (${recruitablePeople.filter(x => x.channel === c.id).length})`}</button>`).join('')}
    <span class="muted" style="margin-left:auto;font-size:11px">当前显示 ${filtered.length} / ${total} 位可招聘候选人</span>
  </div>

  ${state.catalogPersonId!=null?`<p>已定位${people[state.catalogPersonId]?.orgEmployee?'公司内部员工':'人才'}：${esc(people[state.catalogPersonId]?.name||'')} <button data-action="catalog-clear-focus">返回可招聘人才</button></p>`:''}
  <div class="catalog-grid">
    ${filtered.map(p => {
      const arch = p.archetype || (window.InternPool?.ARCHETYPES && window.InternPool.ARCHETYPES[p.archetypeId]) || {
        name: '常规型',
        badge: '常规',
        color: '#2f54eb',
        bg: '#f0f5ff',
        desc: '未指定原型',
        honesty: 80,
        ambition: 70,
        stress: 70,
        stability: 70,
        realAbilities: { product: 50, ai: 50, data: 50, execution: 50 },
        exaggerationRate: 0
      };
      const ab = arch.realAbilities || { product: 50, ai: 50, data: 50, execution: 50 };
      return `
      <div class="catalog-card" ${talentRarityAttrs(p)}>
        <div class="catalog-card-head">
          <div class="catalog-portrait-wrap" data-action="open-intern-fullscreen" data-id="${p.id}" title="点击查看【${esc(p.name)}】的单独全屏档案" style="cursor:pointer">
            ${avatar(p)}
          </div>
          <div style="flex:1;min-width:0">
            <div class="catalog-name">
              <span class="catalog-name-link" data-action="open-intern-fullscreen" data-id="${p.id}" title="点击查看【${esc(p.name)}】的单独全屏档案" style="cursor:pointer">${esc(p.name)}</span>
              ${talentRarityBadge(p)}<span class="catalog-archetype" style="background:${arch.bg};color:${arch.color}">${arch.badge} · ${arch.name}</span>
              <span style="margin-left:auto">${pill(p.orgEmployee?'公司内部员工':p.state, p.orgEmployee?'blue':p.state === '已发Offer' ? 'purple' : p.state === '已面试' ? 'green' : 'gray')}</span>
            </div>
            <div class="catalog-meta">
              ${p.gender} · ${p.age} 岁 · ${pill(p.schoolTier || 'T1', 'purple')} <strong>${p.school}</strong> · ${p.major}
            </div>
            <div style="margin-top:6px;display:flex;gap:5px;flex-wrap:wrap">
              ${pill(p.orgEmployee?.title||p.role, 'blue')}
              ${pill(labels[p.channel] || p.channel)}
              ${pill(p.tag)}
            </div>
          </div>
        </div>

        <!-- Layer 1 & 2: 简历与自述表象 -->
        <div class="catalog-subbox">
          <div class="catalog-layer-label">${I('file')} 简历表象 (Layer 1 & 2) · 自述经历与诉求</div>
          <div style="color:#203754;font-weight:500;margin-bottom:5px">“${p.intro}”</div>
          <div style="font-size:11px;color:#6b829e">
            <span>期望薪资：<strong style="color:#203754">${p.salary}</strong></span> · 
            <span>可实习：<strong style="color:#203754">${p.term}</strong></span> · 
            <span>经历：${p.exp}</span>
          </div>
          <div style="margin-top:7px;display:flex;gap:4px;flex-wrap:wrap">
            ${p.skills.map(s => `<span class="pill" style="font-size:10px;padding:2px 6px">${esc(s)}</span>`).join('')}
          </div>
        </div>

        <!-- Layer 3: 真实能力数值内核 -->
        <div class="catalog-subbox" style="background:#fff;border-color:#d0dfef">
          <div class="catalog-layer-label" style="color:#3075fa">${I('chart')} 真实能力数值 (Layer 3 内核) · 实测客观值</div>
          <div class="ability-bar-row">
            <span style="width:75px">产品思维</span>
            <div class="ability-bar-bg"><div class="ability-bar-fill" style="width:${ab.product}%;background:#3075fa"></div></div>
            <strong style="width:48px;text-align:right">${ab.product} <small class="muted">/100</small></strong>
          </div>
          <div class="ability-bar-row">
            <span style="width:75px">AI/技术硬核</span>
            <div class="ability-bar-bg"><div class="ability-bar-fill" style="width:${ab.ai}%;background:#722ed1"></div></div>
            <strong style="width:48px;text-align:right">${ab.ai} <small class="muted">/100</small></strong>
          </div>
          <div class="ability-bar-row">
            <span style="width:75px">数据敏锐</span>
            <div class="ability-bar-bg"><div class="ability-bar-fill" style="width:${ab.data}%;background:#13c2c2"></div></div>
            <strong style="width:48px;text-align:right">${ab.data} <small class="muted">/100</small></strong>
          </div>
          <div class="ability-bar-row">
            <span style="width:75px">推进执行</span>
            <div class="ability-bar-bg"><div class="ability-bar-fill" style="width:${ab.execution}%;background:#52c41a"></div></div>
            <strong style="width:48px;text-align:right">${ab.execution} <small class="muted">/100</small></strong>
          </div>
        </div>

        <!-- Layer 3: 隐藏心智模型 -->
        <div class="catalog-subbox">
          <div class="catalog-layer-label" style="color:#722ed1">${I('people')} 隐藏心智模型 · 职场底层动机</div>
          <div class="mindset-grid">
            <div>诚实度：<strong style="color:${arch.honesty < 60 ? '#cf1322' : '#203754'}">${arch.honesty}%</strong></div>
            <div>野心欲望：<strong>${arch.ambition}%</strong></div>
            <div>抗压阈值：<strong style="color:${arch.stress < 50 ? '#fa8c16' : '#203754'}">${arch.stress}%</strong></div>
            <div>留存稳定性：<strong style="color:${arch.stability < 50 ? '#cf1322' : '#52c41a'}">${arch.stability}%</strong></div>
          </div>
          <div style="font-size:11px;color:#7e93af;margin-top:6px;line-height:1.5">${arch.desc}</div>
        </div>

        <!-- 离职暗坑与破绽线索 -->
        <div class="risk-box">
          <strong>⚠️ 离职风险与暗坑预警：</strong>
          <div style="margin-top:2px">${p.secretTurnoverRisk || '暂无特殊风险'}</div>
          ${arch.exaggerationRate ? `<div style="font-size:10px;margin-top:3px;opacity:0.9">简历水分膨胀率：${Math.round(arch.exaggerationRate * 100)}% · 深度追问具体技术方案易现破绽</div>` : ''}
          ${(p.discoveries && p.discoveries.length) ? `<div style="font-size:10px;margin-top:4px;color:#389e0d"><strong>已在面试中提炼线索：</strong> ${p.discoveries.map(d => d.title).join('、')}</div>` : ''}
        </div>

        <!-- 渠道真实内参 -->
        <div style="font-size:11px;color:#7e93af;background:#f8fafd;padding:7px 10px;border-radius:6px;border:1px dashed #dbe5f2">
          <strong>${labels[p.channel]} 内参：</strong> “${p.hr}”
        </div>

        <!-- 底部快捷调试操作 -->
        <div class="catalog-foot">
          <button class="primary" data-action="inspect-interview" data-person="${p.id}" ${p.revealed?'':'disabled'}>
            ${I('chat')} ${p.revealed?'查看招聘档案':'尚未推荐'}
          </button>
          <button class="secondary" data-page="orgchart" data-company-tab="team">
            团队与 Offer 回复
          </button>
        </div>
      </div>
      `;
    }).join('')}
  </div>
  `;
}

function heading(title,sub,actions=''){return `<div class="row between heading"><div><h1>${title}</h1><p>${sub}</p></div><div class="row">${actions}</div></div>`;}

function tacticsPage(){
  window.Tactics?.ensure?.(state.career);
  return heading(
    '战术配置',
    '排兵布阵 · 针对对手 · 确定你的比赛风格。此处为战术工作台骨架，具体战术选项待后续填充。',
    ''
  ) + `<section class="panel tactics-placeholder">
    <div class="tactics-empty">
      <div class="brandmark" style="width:48px;height:48px;font-size:22px;color:#185FA5">${I('tactics')}</div>
      <h2>战术工作台 · 待填充</h2>
      <p>骨架已就绪。待策划内容确定后，在此加载：</p>
      <ul>
        <li>阵型 / 资源结构选择</li>
        <li>战术偏好（验证优先 / 快速原型 / 创新突破 …）</li>
        <li>比赛节奏与范围控制</li>
        <li>针对对手的克制配置</li>
        <li>疲劳管理与轮换策略</li>
      </ul>
      <small>state.tactics 已由 Tactics.ensure 初始化 · 导航 "战术" 已激活</small>
    </div>
  </section>`;
}

function profilePanel(p){
  return `<div class="tabs"><button class="active">候选人档案</button><span class="muted" style="margin-left:auto;padding-top:17px;font-size:11px">${pill(p.state,p.state==='已面试'?'green':'gray')}</span></div><div class="profilehero" ${talentRarityAttrs(p)}><div class="row">${avatar(p,'large')}<div><h2>${p.name} ${talentRarityBadge(p)}</h2>${pill(p.role)} ${p.schoolTier?pill(p.schoolTier,'purple'):''}<p>${p.age} 岁 · 本科 · ${p.school}</p><p>${p.major}</p><div class="personal-quote">“${p.intro}”</div><span class="availability">${I('calendar')} 可实习 ${p.term}</span></div></div><div class="profilelinks">${button('全屏档案','open-intern-fullscreen','','people',`data-id="${p.id}"`)}${button('简历','resume','','file')}${button('项目经历','portfolio','','brief')}${button('招聘来源','source','','link')}</div></div><div class="profilebody">${careerStatus(p)}${p.channelTerms?`<div class="career-status">${esc(p.channelTerms)}</div>`:''}<div class="section"><h3>${I('file')}简历亮点</h3><ul>${p.highlights.map(h=>`<li>${h}</li>`).join('')}</ul></div><div class="section"><h3>${I('people')}基础信息</h3><div class="infogrid"><div><label>实习经历</label>${p.exp}</div><div><label>可到岗</label>接受 Offer 后下一工作日</div><div><label>期望薪资</label>${p.salary}</div><div><label>实习时长</label>${p.term}</div></div></div><div class="section"><h3>自述技能 <span class="muted" style="font-size:10px;font-weight:400">待面试验证</span></h3><div class="row" style="flex-wrap:wrap;gap:7px">${p.skills.map(s=>pill(s)).join('')}</div></div><div class="section"><h3>${I('search')} 识人推断与破绽线索 <span class="muted" style="font-size:10px;font-weight:400">（面试中自动提炼）</span></h3>${(p.discoveries && p.discoveries.length)?`<div style="display:flex;flex-direction:column;gap:8px">${p.discoveries.map(d=>`<div class="breakthrough-banner ${d.type}"><strong>${d.title}</strong><p style="margin:2px 0 0;font-size:11px">${d.desc}</p></div>`).join('')}</div>`:`<p class="muted" style="font-size:11px;line-height:1.7">尚未在面试中挖掘出关键破绽或隐性优势。建议通过提问其【项目具体难点】、【真实实习期】或【研发冲突应对】进行交叉核验。</p>`}</div><div class="section" style="border-bottom:0"><h3>${labels[p.channel]} · 备注</h3><div class="quote">“${p.hr}”<footer>招聘资料 · 4 月 15 日</footer></div></div></div><div class="detailfoot">${button(p.state==='人才池'?'已加入人才池':'加入人才池','pool','secondary')}${button(p.state==='已发Offer'?'Offer 已发出':'录用并发 Offer','offer','primary hire-candidate-cta','send')}</div>`;
}


// 候选人「当前状态为什么不能开始面试」——按钮点不动时要能说清原因，别只给一句「状态不对」
const INTERVIEW_BLOCK_REASON={
  '已发Offer':'已发出 Offer，等待回复；想改条件请先撤回。',
  '议价中':'薪资议价中，请先在团队页「接受」或「撤回」。',
  '待入职':'已接受 Offer，等待入职。',
  '已入职':'已是团队成员，请到团队页查看。',
  '已拒绝':'已拒绝 Offer，本局不再回来。',
  '已撤回':'Offer 已撤回，无法再发。'
};
const INTERVIEW_BLOCK_LABEL={
  '已发Offer':'等待回复','议价中':'议价中','待入职':'待入职','已入职':'已入职','已拒绝':'已拒绝','已撤回':'已撤回'
};
const canInterview=p=>!!p.revealed&&['待面试','已面试','人才池'].includes(p.state);
function interviewBlockReason(p){
  if(!p.revealed)return '这位候选人还没通过渠道推荐，请先发起招募。';
  return INTERVIEW_BLOCK_REASON[p.state]||`当前状态「${p.state}」无法开始面试。`;
}
function interviewPanel(p){
  const open=canInterview(p), talking=!!state.started[p.id];
  const pendingInterview=window.WorkActivities?.sync(state.career).find(a=>a.kind==='interview'&&a.personId===p.id);
  if(pendingInterview)return `<div class="interview-ready">${avatar(p,'interview-ready-avatar')}<h2>面试${pendingInterview.paused?'已暂停':'进行中'}</h2><p>${esc(p.name)} · ${Math.floor(WorkActivities.percent(state.career,pendingInterview))}%<br>回到办公楼层播放时钟，完成后继续提问。进度会保留。</p><button class="primary interview-start-cta" data-page="office">查看工作进度</button></div>`;
  if(!talking&&!state.finished[p.id])return `<div class="interviewhead"><h3>面试准备</h3></div><div class="interview-ready">${avatar(p,'interview-ready-avatar')}<span class="interview-ready-label">候选人已就绪</span><h2>${esc(p.name)}</h2><p>${esc(p.role||'候选人')}<br>先查看左侧档案，准备好后开始交流。</p>${open?button('开始面试','start','primary interview-start-cta','chat'):`<button class="secondary interview-start-cta" disabled>${esc(INTERVIEW_BLOCK_LABEL[p.state]||'暂不可面试')}</button><small>${esc(interviewBlockReason(p))}</small>`}<small>开始后可选择快捷问题，也可以自由追问。</small></div>`;
  const sub=p.name+' · '+(talking?'正在交流':state.finished[p.id]?'面试已结束':open?'面试对话已就绪':interviewBlockReason(p));
  const action=talking
    ? button('结束','end','secondary')
    : open
      ? button('开始面试','start','soft')
      : `<button class="soft" disabled title="${esc(interviewBlockReason(p))}">${INTERVIEW_BLOCK_LABEL[p.state]||'暂不可面试'}</button>`;
  return `<div class="interviewhead row between"><div><h3><span class="online"></span>${talking?'面试进行中':state.finished[p.id]?'面试已结束':'面试沟通'}</h3><p>${sub}</p></div>${action}</div><div class="tabs">${['对话','我的评价','面试记录'].map(t=>`<button class="${state.tab===t?'active':''}" data-tab="${t}">${t}</button>`).join('')}</div>${interview(p)}<div class="hint">${I('bell')} &nbsp; 候选人具备独立隐藏性格与真实动机。<br>通过多轮追问核验经历水分，谨防秋招跑路与过度包装。</div>`;
}

function selectCandidate(personId){
  const targetId = +personId;
  if(!people[targetId]?.revealed){toast('这位候选人尚未推荐，请先通过对应渠道发起招募。');return;}
  state.person = targetId;
  state.tab = '对话';

  const profileEl = document.getElementById('profile-panel');
  const interviewEl = document.getElementById('interview-panel');
  const listEl = document.getElementById('candidate-list');

  // 如果在招聘页面且DOM面板都在，仅更新选中高亮与中间/右侧档案信息，完全不重构候选人列表DOM，从根本上杜绝滚动跳顶
  if(state.page === 'interns' && profileEl && interviewEl && listEl){
    const prevActive = listEl.querySelector('.candidate.active');
    if(prevActive){
      prevActive.classList.remove('active');
      prevActive.removeAttribute('aria-pressed');
    }
    const curActive = listEl.querySelector(`.candidate[data-person="${targetId}"]`);
    if(curActive){
      curActive.classList.add('active');
      curActive.setAttribute('aria-pressed', 'true');
    }
    const p = people[targetId] || people[0];
    profileEl.innerHTML = profilePanel(p);
    interviewEl.innerHTML = interviewPanel(p);
    return;
  }

  render();
}

function recruitment(){
  const launch=recruitmentChannels();
  const active=Career.activeCandidates(state.career,people);
  const catalogShortcut=`<button type="button" class="recruit-catalog-link" data-page="catalog" title="浏览全部实习生档案">${I('brief')}<span>实习生图鉴</span></button>`;
  const hero=(subtitle,actions)=>`<header class="recruit-hero"><div class="recruit-hero-copy"><span class="recruit-hero-kicker">TALENT / RECRUITMENT</span><h1>实习生招聘</h1><p>${subtitle}</p><div class="recruit-hero-actions">${actions}</div></div></header>`;
  if(!active.length)return hero(state.career.campaigns.length?'本轮简历已投递，等待渠道反馈。':'选择合适的渠道，开启下一轮招募。',catalogShortcut)+launch;
  if(!active.some(p=>p.id===state.person))state.person=active[0].id;
  let p=people[state.person];
  const hrCount = active.filter(x => x.channel === 'hr').length;
  const socialCount = active.filter(x => x.channel === 'social').length;
  const peerCount = active.filter(x => x.channel === 'peer').length;
  return hero(`第 ${state.career.recruitRound} 轮 · 候选人仅在今天有效，请在结束当天前完成判断。`,catalogShortcut+button('招聘计划','plan','secondary','file')+button('面试安排','schedule','primary','calendar'))+launch+`<h3 class="received-heading">今日候选人 · 按来源筛选</h3><div class="channels">${[['hr','building','公司官网投递',`今日 ${hrCount} 位候选人`],['social','chat','小红书直招',`今日 ${socialCount} 位候选人`],['peer','people','同事推荐',`今日 ${peerCount} 位高潜伙伴`]].map(([id,icon,name,sub])=>`<button class="channel ${state.channel===id?'selected':''}" data-channel="${id}" aria-pressed="${state.channel===id}"><span class="iconbox">${I(icon)}</span><span><strong>${name}</strong><p>${sub}</p></span><span class="muted">${I('arrow')}</span></button>`).join('')}</div><div class="workspace"><section class="panel"><div class="panelhead row between"><h3>候选人 <span class="muted small">${active.length}</span></h3><button class="blue small" data-channel="all">全部渠道</button></div><label class="search">${I('search')}<input id="search" value="${esc(state.query)}" placeholder="搜索姓名、学校、技能" aria-label="搜索候选人"></label><div class="listfilter">${['全部','待面试','已面试','人才池'].map(f=>`<button data-filter="${f}" class="${state.filter===f?'active':''}">${f}</button>`).join('')}</div><div class="candidates" id="candidate-list">${candidateList()}</div><div class="listfoot">候选人仅保留至今日结束 · Offer 流程转入团队面板</div></section><section class="panel" id="profile-panel">${profilePanel(p)}</section><section class="panel rightpanel" id="interview-panel">${interviewPanel(p)}</section></div>`;
}

function candidateList(){
  let list=Career.activeCandidates(state.career,people).filter(p=>(state.channel==='all'||p.channel===state.channel)&&(state.filter==='全部'||p.state===state.filter)&&[p.name,p.school,p.major,...p.skills].join(' ').toLowerCase().includes(state.query.toLowerCase()));
  return list.length?list.map(p=>`<button class="candidate ${p.id===state.person?'active':''}" ${talentRarityAttrs(p)} data-person="${p.id}" aria-pressed="${p.id===state.person}">${avatar(p)}<span><strong>${p.name}</strong>${talentRarityBadge(p)}<span class="candidate-source">${labels[p.channel]}</span><span class="star">${p.state==='已发Offer'?'✓':''}</span><p>${p.school} · ${p.major}</p><span class="row" style="gap:5px">${pill(p.tag)}${pill(p.state,p.state==='已面试'?'green':'gray')}</span></span></button>`).join(''):`<div class="empty">没有符合条件的候选人<br>${button('清空筛选','clear','soft')}</div>`;
}

function chatMarkup(p){
  let history=state.chats[p.id]||[];
  return `<div class="chat" id="chatlog"><div class="chatdate">第 ${state.career?.day||1} 天 · ${history.length?'面试对话':'等待面试开始'}</div>${history.length?history.map(m=>`<div class="message ${m.mine?'mine':''}">${avatar(m.mine?{name:'陈默'}:p)}<div><div class="bubble">${esc(m.text)}</div>${m.breakthrough?`<div class="breakthrough-banner ${m.breakthrough.type}" style="margin-top:6px"><strong>${m.breakthrough.title}</strong><div style="font-size:10px;margin-top:3px">${m.breakthrough.desc}</div></div>`:''}<time>${m.mine?'你':p.name}</time></div></div>`).join(''):`<div class="message">${avatar(p)}<div><div class="bubble">你好，我是${p.name}。${p.intro}</div><time>候选人自我介绍</time></div></div><div class="empty" style="padding:22px 10px;font-size:12px">准备好后，点击「开始面试」。</div>`}</div>`;
}

function interview(p){
  state.ratings=state.ratings||{};state.notes=state.notes||{};
  if(state.tab==='我的评价')return `<div class="review"><p class="muted" style="font-size:12px">这是你的主观判断，入职后再验证。</p>${['产品思维','技术理解','执行推进','留存稳定'].map((n,i)=>`<div class="rating"><span>${n}</span><span>${[1,2,3,4,5].map(v=>`<button aria-label="${n} ${v} 星" data-rate="${i}:${v}" class="${(state.ratings[p.id]?.[i]||0)>=v?'rated':''}">★</button>`).join('')}</span></div>`).join('')}<textarea class="note" id="note" placeholder="记录你的判断与仍待验证的问题…" aria-label="面试评价">${esc(state.notes[p.id]||'')}</textarea><div style="margin-top:12px">${button('保存评价','save-note','primary')}</div></div>`;
  if(state.tab==='面试记录')return `<div class="review"><h3>与 ${p.name} 的面试</h3><p class="muted" style="font-size:12px;margin:15px 0">${state.finished[p.id]?'本轮面试已结束':state.started[p.id]?'本轮面试正在进行':'尚未开始本轮面试'}</p><div class="quote">已提出 ${(state.chats[p.id]||[]).filter(m=>m.mine).length} 个问题<br>${(p.discoveries&&p.discoveries.length)?`已发现 ${p.discoveries.length} 条关键线索：<br>${p.discoveries.map(d=>d.title).join('、')}`:'暂未发现关键破绽。'}<br><br>${state.notes[p.id]?esc(state.notes[p.id]):'暂无面试评价。'}</div><div style="margin-top:20px">${button('返回对话','conversation','soft')}</div></div>`;
  return chatMarkup(p)+`<div class="quickarea"><p>快速提问（核心试金石）</p><div class="quickbuttons">${['你在项目中具体负责哪部分？','下半年有秋招或考研计划吗？','今晚紧急上线能配合加班吗？','如果研发说需求做不了，你怎么办？','为什么想加入我们向光科技？'].map(q=>`<button data-question="${q}" ${state.started[p.id]?'':'disabled'}>${q}</button>`).join('')}</div></div><div class="composer"><textarea id="question" maxlength="200" placeholder="${state.started[p.id]?'输入你想深入了解的问题…':'开始面试后可以提问…'}" aria-label="面试问题" ${state.started[p.id]?'':'disabled'}>${esc(state.drafts[p.id]||'')}</textarea><div class="row between"><small>Enter 发送 · Shift + Enter 换行</small><button class="primary" data-action="send" aria-label="发送面试问题" ${state.started[p.id]?'':'disabled'}>${I('send')}</button></div></div>`;
}

function ask(q){
  let p=people[state.person];
  if(!state.started[p.id]||!q.trim())return;
  q=q.trim().slice(0,200);
  let res;
  if(window.InternPool?.generateInterviewAnswer){
    res=window.InternPool.generateInterviewAnswer(p,q,state.chats[p.id]||[]);
  }else{
    res={text:'感谢您的提问，我会结合实际情况努力达成期望。'};
  }
  (state.chats[p.id]??=[]).push({mine:true,text:q});
  if(res.breakthrough){
    p.discoveries=p.discoveries||[];
    if(!p.discoveries.some(d=>d.title===res.breakthrough.title)){
      p.discoveries.push(res.breakthrough);
    }
    (state.chats[p.id]??=[]).push({mine:false,text:res.text,breakthrough:res.breakthrough});
    toast(res.breakthrough.title);
  }else{
    (state.chats[p.id]??=[]).push({mine:false,text:res.text});
  }
  state.drafts[p.id]='';
  render();
  document.getElementById('chatlog')?.scrollTo(0,99999);
}

document.addEventListener('input',e=>{
  if(e.target.id==='search'){state.query=e.target.value;document.getElementById('candidate-list').innerHTML=candidateList();}
  if(e.target.id==='question')state.drafts[state.person]=e.target.value;
  if(e.target.id==='note')state.notes[state.person]=e.target.value;
  if(e.target.id==='wizard-name-input'){state.setup.name=e.target.value;window.CareerSetup?.syncPreview(state.setup);}
  if(e.target.id==='wizard-school-input')state.setup.school=e.target.value;
  if(e.target.id==='wizard-major-input')state.setup.major=e.target.value;
  if(e.target.id==='product-name-input'){
    state.productDraft=state.productDraft||{};
    state.productDraft.name=e.target.value;
  }
});
document.addEventListener('change',e=>{
  if(e.target.dataset.todo!==undefined){state.done[e.target.dataset.todo]=e.target.checked;render();}
  if(e.target.dataset.productField){window.ProductComposer?.updateProductDraft(e.target.dataset.productField,e.target.value);}
});
document.addEventListener('keydown',e=>{
  if(e.target.id==='title-player-name'&&e.key==='Enter'){
    e.preventDefault();document.querySelector('[data-action="title-save-name"]')?.click();
  }
  if(e.target.id==='question'&&e.key==='Enter'&&!e.shiftKey){e.preventDefault();ask(e.target.value);}
  if(e.target.id==='wizard-name-input'&&e.key==='Enter'){
    e.preventDefault();
    document.querySelector('button[data-action="setup-confirm"]')?.click();
  }
});

// 监听候选人列表独立滚动事件，实时记录滚动偏好
document.addEventListener('scroll', e => {
  if (e.target && e.target.id === 'candidate-list') {
    state.candidateScrollTop = e.target.scrollTop;
  }
}, true);

document.addEventListener('click',e=>{
  let b=e.target.closest('button, [data-action="open-intern-fullscreen"], .catalog-portrait-wrap[data-action], .catalog-name-link[data-action], .team-portrait-wrap[data-action], .company-card[data-action], .bg-card[data-action], .project-nav-card[data-action], .ptc-seat-box[data-action], .amc-item[data-action], .recruit-flip-card[data-action]');
  if(!b||b.disabled)return;
  let d=b.dataset,p=people.find(x=>x.id===state.person)||people[state.person];
  if((d.day!==undefined&&!d.action?.startsWith('calendar-'))||d.contact!==undefined||d.period!==undefined||d.task!==undefined||d.action==='message-send'||d.action?.startsWith('advance-')||d.action?.startsWith('member-'))return;
  if(d.action==='office-time-pause'&&state.career){const t=Career.clock(state.career);if(!t.settled&&t.minute>=1440){window.advanceOfficeMorning();return;}resumeClockAfterReading=false;readingPausedDay=null;Career.clockToggle(state.career);refreshOfficeClock();persistCareer();return;}
  if(d.action==='office-time-speed'&&state.career){Career.clockSpeed(state.career);refreshOfficeClock();persistCareer();return;}
  if(d.action==='confirm-return-home'){
    window.OfficeMessages?.close();
    resumeClockAfterReading=false;
    readingPausedDay=null;
    if(state.career)Career.clockPause(state.career);
    state.messageWindowOpen=false;
    state.fullscreenPersonId=null;
    document.getElementById('modal')?.close();
    persistCareer();
    state.page='title';
    render();
    return;
  }
  if(d.page){
    if(!['tasks','title','interns','catalog','team','projects','messages','calendar','analytics','hackathon','orgchart','office','tactics'].includes(d.page))return;
    if(d.page==='title'&&state.career&&state.page!=='title'){
      modal('','','',{cls:'return-home-dialog',customContent:`<div class="modal-default-inner"><div class="modal-header-row"><h2>返回开始主页？</h2><button class="modal-close-icon-btn" data-action="close" aria-label="取消返回主页">×</button></div><div class="modal-body-content"><p>当前进度会自动保存，之后可以从主页继续游戏。</p></div><div class="actions"><button class="secondary" data-action="close">取消</button><button class="primary" data-action="confirm-return-home">确认返回</button></div></div>`});
      return;
    }
    if(d.page!=='messages')state.messageWindowOpen=false;
    state.page=d.page;
    if(d.page==='orgchart'&&d.companyTab)state.companyTab=d.companyTab;
    if(d.page !== 'title' && d.page !== 'setup'){
      state.lastGamePage = d.page;
    }
    if(d.page==='messages'&&window.Spine&&state.career){
      const c=state.career;window.Spine.ensure(c,people);
      const msgs=window.OfficeMessages?.history(c)||c.spine.messages||[];
      const fresh=msgs.slice().sort((x,y)=>y.id-x.id);
      const target=fresh.find(m=>m.id===state.msgId)||fresh.find(m=>!m.read)||fresh[0];
      if(target)state.msgId=target.id;
    }
    if(d.page==='analytics'&&state.career?.product){
      for(const product of [...(state.career.products||[]),state.career.product])if(product)product.analyticsNewBadge=false;
      window.Analytics?.ensure(state.career);
    }
    render();
    window.scrollTo({top:0,behavior:'smooth'});
    if(typeof persistCareer === 'function') persistCareer();
    return;
  }
  if(d.archFilter){
    state.catalogArchFilter=d.archFilter;
    render();
    return;
  }
  if(d.catalogChannel){
    state.catalogChannelFilter=d.catalogChannel;
    render();
    return;
  }
  if(d.channel){state.channel=d.channel;state.candidateScrollTop=0;render({resetScroll:true});return;}
  if(d.person!==undefined && !d.action){selectCandidate(+d.person);return;}
  if(d.filter){state.filter=d.filter;state.candidateScrollTop=0;render({resetScroll:true});return;}
  if(d.tab){
    state.tab=d.tab;
    const interviewEl = document.getElementById('interview-panel');
    if(interviewEl){
      interviewEl.innerHTML = interviewPanel(people.find(x=>x.id===state.person) || people[state.person] || people[0]);
      return;
    }
    render();
    return;
  }
  if(d.question){ask(d.question);return;}
  if(d.rate){
    let[i,v]=d.rate.split(':');
    state.ratings=state.ratings||{};state.notes=state.notes||{};
    const targetPerson = people.find(x=>x.id===state.person) || people[state.person] || p;
    if(!targetPerson)return;
    (state.ratings[targetPerson.id] ??= {})[i]=+v;
    targetPerson.ratings={...state.ratings[targetPerson.id]};
    // 打分重绘前，先把备注框里未同步的文字写回，避免重绘清空正在输入的内容
    const noteEl=document.getElementById('note');
    if(noteEl){state.notes[targetPerson.id]=noteEl.value;targetPerson.notes=noteEl.value;}
    if(state.career)window.Tasks?.sync(state.career,people,state);
    const interviewEl = document.getElementById('interview-panel');
    if(interviewEl){
      interviewEl.innerHTML = interviewPanel(targetPerson);
      return;
    }
    render();
    return;
  }
  let a=d.action;
  if(!a)return;

  // ===== 开局背景向导动作分发 =====
  if(a==='open-setup'){openSetupWizard(+d.slot||1);return;}
  if(a==='setup-next'||a==='setup-prev'){
    state.setup.step=a==='setup-next'?2:1;
    render();document.querySelector('.creation-heading h1')?.focus({preventScroll:true});
    return;
  }
  if(a==='setup-company'){
    state.setup.companyTier = d.companyTier;
    window.CareerSetup.redraw(render,'.creation-company.is-selected');
    return;
  }
  if(a==='setup-look-prev'||a==='setup-look-next'){
    window.CareerSetup.cycleAppearance(state.setup,a==='setup-look-prev'?-1:1);
    return;
  }
  if(a==='setup-gender'){
    state.setup.gender = d.gender;
    if(!state.setup.name || state.setup.name === '陈默' || state.setup.name === '林舒'){
      state.setup.name = d.gender === '女' ? '林舒' : '陈默';
    }
    window.CareerSetup.redraw(render,'.creation-genders .is-selected');
    return;
  }
  if(a==='setup-bg'){
    state.setup.backgroundId = d.bgId;
    const bg = PLAYER_BACKGROUNDS[d.bgId];
    if(bg){
      state.setup.school = bg.school;
      state.setup.major = bg.major;
    }
    window.CareerSetup.redraw(render,'.creation-origin.is-selected');
    return;
  }
  if(a==='setup-cancel'){
    state.page = 'title';
    render();
    return;
  }
  if(a==='setup-confirm'){
    if(state.setup.step!==2)return;
    const inputName = document.getElementById('wizard-name-input')?.value.trim();
    const inputSchool = document.getElementById('wizard-school-input')?.value.trim();
    const inputMajor = document.getElementById('wizard-major-input')?.value.trim();
    if(inputName) state.setup.name = inputName;
    if(inputSchool) state.setup.school = inputSchool;
    if(inputMajor) state.setup.major = inputMajor;
    createCareer(state.setup.slot || 1, state.setup);
    return;
  }

  if(a==='audio-settings'){window.TitleScreen.openSettings();return;}
  if(a==='toggle-music'){
    window.BGM?.toggle();
    render();
    return;
  }
  if(a==='toggle-sfx'){
    window.SFX?.toggle();
    render();
    return;
  }
  if(a==='title-edit-name'&&state.career){
    modal('修改角色姓名',`<label class="title-rename-field" for="title-player-name">姓名<input id="title-player-name" maxlength="10" value="${esc(state.career.player?.name||state.playerName)}" autocomplete="off"></label>`, '<button class="primary" data-action="title-save-name">保存姓名</button>');
    document.getElementById('title-player-name')?.select();
    return;
  }
  if(a==='title-save-name'&&state.career){
    const name=document.getElementById('title-player-name')?.value.trim().slice(0,10);
    if(!name){toast('请输入角色姓名');document.getElementById('title-player-name')?.focus();return;}
    state.career.player=state.career.player||{};
    state.career.player.name=name;state.playerName=name;
    persistCareer();document.getElementById('modal')?.close();render();
    document.querySelector('[data-action="title-edit-name"]')?.focus();
    return;
  }
  if(a==='resume-game'){
    const resume=()=>{state.page='office';render();window.scrollTo({top:0,behavior:'smooth'});};
    if(window.GamePurchase)window.GamePurchase.run(resume);else resume();
    return;
  }
  if(a==='start-game'){startGame();return;}
  if(a==='new-game'){if(window.GamePurchase)window.GamePurchase.run(()=>openSetupWizard());else openSetupWizard();return;}
  if(a==='catalog-clear-focus'){delete state.catalogPersonId;render();return;}
  if(a==='hack-roster-link'){state.page='hackathon';state.lastGamePage='hackathon';state.hackView='squad';state.hackTeamId=d.team;render();return;}
  if(a==='open-intern-fullscreen'||a==='view-intern-fullscreen'){
    const personId = d.id ?? d.person;
    if(personId != null){
      state.previousPage = state.page || 'team';
      state.previousHackView = state.hackView;
      state.fullscreenPersonId = personId;
      state.leaguePersonId = (String(personId).startsWith('talent_') || String(personId).startsWith('lp_') || personId === 'player_manager') ? personId : `talent_${personId}`;
      state.leaguePersonTab = 'overview';
      render();
      window.scrollTo({top:0,behavior:'smooth'});
      return;
    }
  }
  if(a==='fullscreen-person-back'||a==='hack-league-back'){
    delete state.fullscreenPersonId;
    if(state.page === 'hackathon' && state.hackView === 'league-person'){
      state.hackView = state.previousHackView || (state.leagueClubId ? 'league-club' : 'league-overview');
    }
    if(state.previousPage && state.previousPage !== 'hackathon'){
      state.page = state.previousPage;
      delete state.previousPage;
    }
    delete state.previousHackView;
    render();
    window.scrollTo({top:0,behavior:'smooth'});
    return;
  }
  if(window.HackathonUI?.handleAction(a,d))return;
  if(window.Calendar?.handleAction(a,d))return;
  if(window.Contest?.handleAction(a,d))return;
  if(handleProjectAction(a,d))return;
  if(handleCareerAction(a,d,p))return;
  if(navs.some(n=>n[0]===a)||a==='settings'){return;}
  if(a==='go-interns'){state.page='interns';render();window.scrollTo({top:0,behavior:'smooth'});return;}
  if(a==='inspect-interview'){
    if(!people[+d.person]?.revealed){toast('尚未推荐，请先通过对应渠道发起招募。');return;}
    state.person=+d.person;
    state.page='interns';
    state.tab='对话';
    render({resetScroll:true});
    const targetBtn = document.querySelector(`#candidate-list .candidate[data-person="${state.person}"]`);
    if(targetBtn){
      targetBtn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    window.scrollTo({top:0,behavior:'smooth'});
    return;
  }
  if(a==='close'){document.getElementById('modal').close();return;}
  if(a==='clear'){state.channel='all';state.filter='全部';state.query='';render();return;}
  if(a==='start'){
    if(!canInterview(p)){toast(interviewBlockReason(p));return;}
    if(state.started[p.id])return;
    if(window.OnboardingMeeting?.active()){
      state.started[p.id]=true;
      state.finished[p.id]=false;
      state.chats[p.id]??=[{mine:false,text:`你好，我是${p.name}。${p.intro}`}];
      render();
      toast(`已开始与 ${p.name} 的面试，首次引导跳过 30 分钟等待。`);
      return;
    }
    WorkActivities.start(state.career,'interview',{personId:p.id,title:'面试 · '+p.name});
    return;
  }
  if(a==='end'){
    if(!state.started[p.id])return;
    state.started[p.id]=false;
    state.finished[p.id]=true;
    if(p.state!=='已发Offer')p.state='已面试';
    state.tab='我的评价';
    render();
    toast('面试已结束，可以记录你的判断。');
    return;
  }
  if(a==='send'){ask(document.getElementById('question').value);return;}
  if(a==='conversation'){state.tab='对话';render();return;}
  if(a==='pool'){
    if(!p.revealed||!['待面试','已面试','人才池'].includes(p.state)){toast('该候选人已有招聘结果，请到团队页面处理。');return;}
    if(p.state==='已发Offer'){toast('已发 Offer 的候选人无需加入人才池。');return;}
    p.state=p.state==='人才池'?'待面试':'人才池';
    render();
    toast(p.state==='人才池'?'已加入人才池':'已移回待面试');
    return;
  }
  if(a==='resume'){modal(`${p.name} · 简历`, `<p>${p.school} · ${p.major} · 本科</p><p>${p.highlights.map(esc).join('<br>')}</p><p>自述技能：${p.skills.join(' / ')}<br>实习时长：${p.term}</p>`);return;}
  if(a==='portfolio'){modal(`${p.name} · 项目经历`,`<p>${p.highlights.map(esc).join('<br><br>')}</p><p>当前展示简历项目摘要，作品文件尚未接入。</p>`);return;}
});

window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (state.fullscreenPersonId != null || (state.page === 'hackathon' && state.hackView === 'league-person')) {
      delete state.fullscreenPersonId;
      if (state.page === 'hackathon' && state.hackView === 'league-person') {
        state.hackView = state.previousHackView || (state.leagueClubId ? 'league-club' : 'league-overview');
      }
      if (state.previousPage && state.previousPage !== 'hackathon') {
        state.page = state.previousPage;
        delete state.previousPage;
      }
      delete state.previousHackView;
      render();
    }
  }
});

// 读取存档供主页展示；进入游戏必须由玩家点击继续。
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&state.career){resumeClockAfterReading=false;readingPausedDay=null;Career.clockPause(state.career);refreshOfficeClock();persistCareer();}
});
if(typeof restoreActiveCareerSession === 'function'){
  restoreActiveCareerSession();
  state.page = 'title';
}

render();

