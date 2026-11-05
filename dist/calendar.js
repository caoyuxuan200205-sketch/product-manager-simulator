/* 日程与行业活动 P1 + P3 系统节点：c.day 保持「工作日」语义，日程只为它提供真实日期和时间承诺。
 * P3：向光奖节奏（15 开 / 20 截 / 月末结算 / 跨月开奖）、周一战报、邀请赛开放日落入日程聚合，
 * 纯展示计算——只读存档数据，不触发任何状态迁移。 */
(function(root){
  'use strict';
  const START_DATE='2026-04-13', SLOTS={am:'上午',pm:'下午'}, TIER_ORDER={S:0,A:1,B:2,C:3};
  const BOOKABLE={
    research:{name:'用户访谈',note:'带着待验证问题走进真实场景。'},
    oneOnOne:{name:'团队 1:1',note:'同步阻塞、培养计划或成员状态。'},
    review:{name:'版本验收',note:'预留验收窗口，避免交付长期搁置。'},
    sync:{name:'上级周会',note:'对齐风险、资源和阶段预期。'}
  };
  // 系列与届次分离。只有主办方已公布的届次有精确日期，下一届不复制旧日期。
  const EVENT_SERIES=[
    {id:'waic',tier:'S',name:'世界人工智能大会（WAIC）',cadence:'每年一届',usualWindow:'7 月',city:'上海',tracks:['app','platform','data','industry'],source:'https://www.worldaic.com.cn/',editions:{'2026':{start:'2026-07-18',end:'2026-07-20'}}},
    {id:'huawei_connect',tier:'S',name:'华为全联接大会（HUAWEI CONNECT）',cadence:'每年一届',usualWindow:'9 月中下旬',city:'上海',tracks:['platform','admin','industry'],source:'https://www.huawei.com/cn/events/huaweiconnect/',editions:{'2026':{start:'2026-09-17',end:'2026-09-19'}}},
    {id:'apsara',tier:'S',name:'云栖大会',cadence:'每年一届',usualWindow:'9 月下旬',city:'杭州',tracks:['platform','data','app'],source:'https://yunqi.aliyun.com/',editions:{'2026':{start:'2026-09-22',end:'2026-09-24'}}},
    {id:'bigdata_expo',tier:'A',name:'中国国际大数据产业博览会（数博会）',cadence:'每年一届',usualWindow:'夏季',city:'贵阳',tracks:['data','bizmid','admin'],source:'https://www.bigdata-expo.cn/',editions:{}}
  ];
  const date=iso=>new Date(`${iso}T12:00:00`), iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
  const day=n=>Math.max(1,Number(n)||1);
  function ensure(c){
    if(!c)return null;
    c.calendar??={startDate:START_DATE,items:[],registrations:{},seq:0};
    const x=c.calendar;x.startDate??=START_DATE;x.items??=[];x.registrations??={};x.seq??=x.items.length;
    x.items.forEach(i=>{i.day=day(i.day);i.slot=i.slot==='pm'?'pm':'am';i.status??='scheduled';});return x;
  }
  function dateForDay(c,n){ensure(c);const d=date(c.calendar.startDate);let left=day(n)-1;while(left>0){d.setDate(d.getDate()+1);if(d.getDay()!==0&&d.getDay()!==6)left--;}return d;}
  function format(c,n){return dateForDay(c,n||c.day).toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric',weekday:'short'});}
  function week(c,n){const active=day(n||c.day),d=dateForDay(c,active),offset=d.getDay()===0?6:d.getDay()-1,mon=Math.max(1,active-offset);return Array.from({length:5},(_,i)=>({day:mon+i,date:dateForDay(c,mon+i),label:['周一','周二','周三','周四','周五'][i],today:mon+i===c.day,selected:mon+i===active}));}
  function add(c,input){const x=ensure(c),n=day(input.day),slot=input.slot==='pm'?'pm':'am';if(!BOOKABLE[input.kind])throw Error('不支持的日程类型。');if(n<c.day)throw Error('不能安排到过去的工作日。');if(x.items.some(i=>i.status==='scheduled'&&i.day===n&&i.slot===slot))throw Error(`${format(c,n)}${SLOTS[slot]}已经有安排。`);const item={id:++x.seq,kind:input.kind,day:n,slot,status:'scheduled',createdDay:c.day};x.items.push(item);return item;}
  function cancel(c,id){const item=ensure(c).items.find(i=>i.id===Number(id));if(!item||item.status!=='scheduled')throw Error('这项日程无法取消。');if(item.day<c.day)throw Error('过去的日程不能取消。');item.status='cancelled';return item;}
  function tick(c){const missed=[];for(const i of ensure(c).items)if(i.status==='scheduled'&&i.day<c.day){i.status='missed';missed.push(i);}return missed;}
  /* ==================== P3：关键系统时间节点 ==================== */
  const monthKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
  function sysNodes(c,n){
    const rows=[];
    const d=dateForDay(c,n),dom=d.getDate();
    const startIso=monthKey(date((c.calendar||ensure(c)).startDate)); // date() 自带 T12:00:00
    const month=monthKey(d),prev=monthKey(dateForDay(c,n-1)),next=monthKey(dateForDay(c,n+1));
    /* 周一夜报：首个完整周（第 6 个工作日）起每周一生成 */
    if(d.getDay()===1&&n>=6)rows.push({slot:'all',type:'report',title:'周报生成',detail:'自动汇总上周产品、交付、团队与信任变化，送达消息页。'});
    /* 向光奖：首月（4 月）只发预告不办赛；此后每月 15 开 / 20 截 / 月末结算 / 跨月开奖 */
    if(String(month)>startIso){
      if(dom>=15&&dom<20&&(prev!==month||dateForDay(c,n-1).getDate()<15))rows.push({slot:'all',type:'milestone',title:'向光奖报名开启',detail:'报名窗口 15–20 日，到「向光奖」页完成三奖项报名。'});
      if(dom<=20&&(next!==month||dateForDay(c,n+1).getDate()>20))rows.push({slot:'all',type:'milestone',title:'向光奖报名截止',detail:'截止后不可变更；本月最后一个工作日结算后开奖。'});
    }
    if(prev!==month){ // 跨月第一个工作日：上月办过赛 → 开奖；否则本届启动
      if(String(prev)>startIso)rows.push({slot:'all',type:'milestone',title:'向光奖开奖',detail:'开奖礼入场函或月度战报送达消息页。'});
      else if(String(month)>startIso)rows.push({slot:'all',type:'milestone',title:'向光奖启动',detail:'「向光奖」月度评选本月启动，15 日起开放报名。'});
    }
    if(next!==month&&String(month)>startIso)rows.push({slot:'all',type:'milestone',title:'向光奖月末结算',detail:'本月经营数据计分封存，跨月开奖礼随后送达。'});
    /* 部门创新邀请赛：开放日与比赛日（比赛日主日程冻结，完成或退赛后恢复）。
     * 只读 c.hackathon 并以 ensure 的初始值兜底（nextDay=1/edition=0），不触发状态迁移。 */
    const h=c.hackathon;
    if(h||n===1){
      const active=h?.active,busy=!!active&&!['done','abandoned'].includes(active?.phase);
      if(busy&&active.day===n)rows.push({slot:'all',type:'milestone',title:'部门创新邀请赛 · 比赛日',detail:'48 小时独立赛程进行中，完成或退赛后恢复日常推进。'});
      else if(!busy&&(h?.nextDay??1)===n)rows.push({slot:'all',type:'milestone',title:`部门创新邀请赛 · 第 ${(h?.edition??0)+1} 届开放`,detail:'报名不额外扣时，开赛后阵容锁定。'});
    }
    const league=c.league,matchdays=league?.matchdays;
    if(matchdays&&root.LeagueMatchday)for(let r=1;r<=30;r++){
      const p=root.LeagueMatchday.peek(c,r);if(!p||p.played)continue;
      if(p.day===n||(n===c.day&&p.round===league.currentRound+1&&p.overdue))rows.push({slot:'all',type:'milestone',title:`超级联赛 · 第 ${r} 轮${p.overdue?'待补赛':'比赛日'}`,detail:`${root.LeagueMatchday.time(c)} ${p.home?'主场迎战':'客场挑战'}${p.opponent.name}。${p.overdue?'原定 '+root.LeagueMatchday.date(c,p.day)+'，完成后顺延下轮。':'到点自动暂停日常并进入备战，确认阵容后开打。'}`,leagueMatch:{round:r,fixtureId:p.fixtureId}});
    }
    return rows;
  }
  function agenda(c,people,n){
    n=day(n||c.day);const rows=[];ensure(c).items.filter(i=>i.day===n&&i.status==='scheduled').forEach(i=>rows.push({slot:i.slot,type:'plan',title:BOOKABLE[i.kind].name,detail:BOOKABLE[i.kind].note,item:i}));
    const stage=c.spine?.stage;if(stage?.status==='进行中'&&stage.deadlineDay===n)rows.push({slot:'all',type:'deadline',title:'阶段交付期限',detail:`${stage.name} 今天到期。`});
    (c.projects||[]).filter(p=>!p.settled).forEach(p=>{if(p.dueDay===n)rows.push({slot:'all',type:'deadline',title:'项目期限',detail:`「${p.name}」今天到期。`});(p.tasks||[]).filter(t=>t.status==='待验收').forEach(t=>rows.push({slot:'all',type:'review',title:'待验收任务',detail:`${p.name} · ${t.name}`}));});
    (people||[]).forEach(p=>{if(p.state==='已发Offer'&&p.offer?.replyDay===n)rows.push({slot:'all',type:'people',title:'Offer 回复',detail:`${p.name} 将回复 Offer。`});if(p.state==='待入职'&&p.offer?.joinDay===n)rows.push({slot:'all',type:'people',title:'新成员入职',detail:`${p.name} 将在今天入职。`});});
    const pending=(c.spine?.messages||[]).filter(m=>m.kind==='decision'&&m.resolved===null).length;if(n===c.day&&pending)rows.push({slot:'all',type:'alert',title:'待回复事项',detail:`还有 ${pending} 条上级/协作决策未回复。`});
    rows.push(...sysNodes(c,n));
    return rows;
  }
  function activities(c){const now=dateForDay(c,c.day),year=String(now.getFullYear());return EVENT_SERIES.map(s=>{const e=s.editions[year];if(!e)return {...s,status:'awaiting',caption:`预计 ${year} 年${s.usualWindow} · 本届信息待主办方公布`};const diff=Math.ceil((date(e.start)-now)/86400000),registered=!!c.calendar.registrations[s.id];return {...s,edition:e,diff,status:diff<0?'past':registered?'registered':diff<=30?'open':'upcoming',caption:diff<0?'本届已结束':registered?'已报名，等待行程与复盘安排':diff<=30?'报名窗口已开放':`将在 ${diff} 天后举办，提前 30 天开放报名`};}).sort((a,b)=>(TIER_ORDER[a.tier]??99)-(TIER_ORDER[b.tier]??99)||((a.diff??9999)-(b.diff??9999)));}
  function register(c,id){const a=activities(c).find(x=>x.id===id);if(!a?.edition)throw Error('本届活动尚未公布，不能提前虚构报名信息。');if(a.status!=='open')throw Error(a.status==='registered'?'你已经报名这项活动。':'报名窗口尚未开放或本届已结束。');ensure(c).registrations[id]={year:dateForDay(c,c.day).getFullYear(),registeredDay:c.day};return a;}
  function calendarPage(){
    const c=root.state?.career;if(!c)return '';ensure(c);const selected=day(root.state.calendarDay||c.day);root.state.calendarDay=selected;const days=week(c,selected),list=agenda(c,root.people,selected),slot=s=>list.filter(x=>x.slot===s).map(x=>`<article class="cal-item ${x.type}"><strong>${esc(x.title)}</strong><small>${esc(x.detail)}</small>${x.item?.kind==='research'&&selected===c.day?`<button data-action="calendar-execute" data-id="${x.item.id}">开始访谈 · 45分钟</button>`:''}${x.item?`<button data-action="calendar-cancel" data-id="${x.item.id}">取消</button>`:''}</article>`).join('')||'<div class="cal-empty">空闲，可安排深度工作或会议。</div>';
    return `<div class="calendar-page"><div class="row between heading"><div><h1>日程与机会</h1><p>管理你的时间、交付节奏与行业机会；大会带回的是待转化的线索，不是免费属性。</p></div><div class="cal-now">今天 · ${esc(format(c))}</div></div><section class="cal-week panel"><header><button data-action="calendar-prev-week">←</button><strong>${days[0].date.toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'})} — ${days[4].date.toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'})}</strong><button data-action="calendar-next-week">→</button></header><div class="cal-days">${days.map(x=>`<button class="cal-day ${x.today?'today':''} ${x.selected?'selected':''}" data-action="calendar-select-day" data-day="${x.day}"><small>${x.label}</small><b>${x.date.getDate()}</b><span>${agenda(c,root.people,x.day).length} 项</span></button>`).join('')}</div></section><div class="cal-layout"><section class="panel cal-agenda"><div class="cal-section-title"><div><span>DAY PLAN</span><h2>${esc(format(c,selected))}</h2></div>${selected===c.day?'<b class="cal-today-tag">今天</b>':''}</div><div class="cal-slots"><div><label>上午</label>${slot('am')}</div><div><label>下午</label>${slot('pm')}</div></div><div class="cal-reminders">${list.filter(x=>x.slot==='all').map(x=>`<p class="${x.type}">● ${esc(x.title)}：${esc(x.detail)}${x.leagueMatch?`<button type="button" class="lmd-calendar-action" data-matchday="prepare" data-fixture="${esc(x.leagueMatch.fixtureId)}" data-round="${x.leagueMatch.round}">备战出场</button>`:''}</p>`).join('')||'<p>● 没有截止或待处理提醒。</p>'}</div><div class="cal-book"><strong>安排工作时段</strong><p>${selected>=c.day?'同一时段只能排一项；用户访谈可在当天开始，需 45 分钟专注时间。':'过去日期仅供回看，不能新增安排。'}</p>${selected>=c.day?`<div>${Object.entries(BOOKABLE).map(([id,v])=>`<button data-action="calendar-book" data-kind="${id}" data-slot="am" data-day="${selected}">${esc(v.name)} · 上午</button><button data-action="calendar-book" data-kind="${id}" data-slot="pm" data-day="${selected}">${esc(v.name)} · 下午</button>`).join('')}</div>`:''}</div></section><aside class="panel cal-activities"><div class="cal-section-title"><div><span>INDUSTRY RADAR</span><h2>行业活动</h2></div><small>按重要性排序</small></div>${activities(c).map(a=>`<article class="activity-card tier-${a.tier}"><div class="activity-head"><b>${a.tier}</b><div><strong>${esc(a.name)}</strong><small>${esc(a.cadence)} · ${esc(a.city)}</small></div></div><p>${a.edition?`${a.edition.start} — ${a.edition.end}`:esc(a.usualWindow)}</p><em>${esc(a.caption)}</em><footer><a href="${esc(a.source)}" target="_blank" rel="noreferrer">官方来源</a>${a.status==='open'?`<button class="primary" data-action="calendar-register" data-id="${a.id}">报名</button>`:a.status==='registered'?'<span>已报名</span>':''}</footer></article>`).join('')}</aside></div></div>`;
  }
  function handleAction(action,data){if(!action?.startsWith('calendar-'))return false;const c=root.state?.career;if(!c)return true;try{ensure(c);if(action==='calendar-select-day')root.state.calendarDay=day(data.day);else if(action==='calendar-prev-week')root.state.calendarDay=Math.max(1,day(root.state.calendarDay||c.day)-5);else if(action==='calendar-next-week')root.state.calendarDay=day(root.state.calendarDay||c.day)+5;else if(action==='calendar-book'){const i=add(c,{kind:data.kind,day:+data.day,slot:data.slot});root.toast?.(`已安排：${BOOKABLE[i.kind].name} · ${format(c,i.day)}${SLOTS[i.slot]}。`);}else if(action==='calendar-execute'){const i=c.calendar.items.find(i=>i.id===+data.id&&i.status==='scheduled'&&i.day===c.day);if(!i||i.kind!=='research')throw Error('今天没有这项用户访谈');root.WorkActivities.start(c,'research',{calendarId:i.id,title:'用户访谈'});}else if(action==='calendar-cancel'){cancel(c,+data.id);root.toast?.('日程已取消，时段已释放。');}else if(action==='calendar-register'){const a=register(c,data.id);root.toast?.(`已报名 ${a.name}。活动当天会生成行程与复盘任务。`);}root.persistCareer?.();root.render?.();}catch(e){root.toast?.(e.message);}return true;}
  root.Calendar={START_DATE,BOOKABLE,EVENT_SERIES,ensure,dateForDay,format,week,agenda,activities,add,cancel,tick,register,handleAction};root.calendarPage=calendarPage;
})(typeof window!=='undefined'?window:globalThis);
