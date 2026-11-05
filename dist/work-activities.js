/* Work uses simulation minutes only. No wall-clock timers, AP budgets, or daily catch-up. */
(function(root){

  'use strict';
  const displayRect=el=>{const r=el?.getBoundingClientRect();return root.GameDisplay?.rect(r)||r;};

  const DURATIONS={interview:30,guide:30,coach:30,research:45,self:90,check:30,rework:90,callWork:30};
  // 多人同做一个任务会变快，但收益递减：第 N 位协作成员的每人产出系数。
  // 索引 = 该任务当前活跃并行人数（任务最多 3 个席位）；总倍率 ≈ n × COOP[n]。
  const COOP=[0,1,0.92,0.87];
  // 加班：18:00 后仍可产出，直到 22:45（玩家下班离场）。每 OVERTIME_STEP 分钟
  // 扣一次压力/幸福感，作为加班的代价。数值可调。
  const OVERTIME_START=1080,OVERTIME_END=1365,OVERTIME_STEP=30,OVERTIME_PRESSURE=2,OVERTIME_WELLBEING=-1;
  const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function ensure(c){
    if(!c.workActivities||c.workActivities.version!==1)c.workActivities={version:1,seq:0,items:[],history:[]};
    const s=c.workActivities;s.items=Array.isArray(s.items)?s.items:[];s.history=Array.isArray(s.history)?s.history:[];s.seq=Number.isSafeInteger(s.seq)?s.seq:0;
    c.workEfficiency=c.workEfficiency===1.1||c.maxAp>6?1.1:1;
    s.items=s.items.filter(a=>a&&typeof a.id==='string'&&Number.isFinite(a.elapsed)&&a.elapsed>=0&&Array.isArray(a.actors)&&a.actors.length>0&&a.actors.every(id=>typeof id==='string'&&(id==='player'||/^talent:\d+$/.test(id)))&&(a.kind==='project'||DURATIONS[a.kind]&&Number.isFinite(a.duration)&&a.duration>0));
    return s;
  }
  function findTask(c,a){const pr=(c.projects||[]).find(p=>p.id===a.projectId&&!p.settled);return {pr,t:pr?.tasks.find(t=>t.id===a.taskId)};}
  function sync(c,people=root.people||[]){
    const s=ensure(c),keys=new Set();
    for(const pr of c.projects||[])if(!pr.settled)for(const t of pr.tasks||[]){
      root.Project.ensureTaskSeats(t);
      if(t.status!=='进行中'||!root.Project.unlocked(c,t))continue;
      for(const seat of t.seats)if(seat.unlocked&&seat.assignee!==null){
        const actor=seat.assignee==='player'?'player':'talent:'+seat.assignee;
        if(actor!=='player'&&people[seat.assignee]?.state!=='已入职')continue;
        const id='task:'+pr.id+':'+t.id+':'+actor;keys.add(id);
        if(!s.items.some(a=>a.id===id))s.items.push({id,kind:'project',title:t.name,projectId:pr.id,taskId:t.id,actors:[actor],elapsed:0,paused:false});
      }
    }
    s.items=s.items.filter(a=>{
      if(a.kind==='project')return keys.has(a.id);
      if(a.actors.some(id=>id!=='player'&&people[Number(id.slice(7))]?.state!=='已入职')){s.history.unshift({...a,cancelled:true,reason:'执行成员已离开',completedDay:c.day});return false;}
      if(a.taskId&&!findTask(c,a).t)return false;
      return true;
    });
    return s.items;
  }
  // A new focused activity temporarily owns its participants. Background project
  // assignments retain progress and become eligible again as soon as it ends.
  // Derive this from saved activities rather than rewriting manual pause flags.
  function activeRows(c,people=root.people||[],minute=root.Career.clock(c).minute,items=sync(c,people)){
    const eligible=items.filter(a=>!a.paused&&a.actors.every(id=>{
      if(id!=='player'&&minute>=OVERTIME_START&&!root.InternShifts?.available(c,id,minute))return false;
      const actor=root.OfficeActor?.snapshot(id);
      return !actor||(!actor.paused&&actor.phase==='working');
    }));
    const reserved=new Set(),focused=new Set();
    const foreground=eligible.filter(a=>a.kind!=='project').sort((a,b)=>(b.focusOrder??Number(b.id.split(':').at(-1))) - (a.focusOrder??Number(a.id.split(':').at(-1))));
    for(const a of foreground)if(a.actors.every(id=>!reserved.has(id))){focused.add(a.id);a.actors.forEach(id=>reserved.add(id));}
    return eligible.filter(a=>a.kind==='project'?a.actors.every(id=>!reserved.has(id)):focused.has(a.id));
  }
  function holdReason(c,a){
    if(a.actors.some(id=>id!=='player'&&root.Career.clock(c).minute>=OVERTIME_START&&!root.InternShifts?.available(c,id,root.Career.clock(c).minute)))return '等待成员到岗后自动继续';
    if(a.actors.some(id=>{const actor=root.OfficeActor?.snapshot(id);return actor&&(actor.paused||actor.phase!=='working');}))return '返回工位后自动继续';
    return '当前活动结束后自动继续';
  }
  function start(c,kind,options={}){
    if(!DURATIONS[kind])throw Error('未知工作活动');
    const s=ensure(c),key=JSON.stringify([kind,options.personId,options.taskId,options.projectId,options.calendarId,options.callId]);
    const old=s.items.find(a=>a.key===key||(['guide','coach'].includes(kind)&&['guide','coach'].includes(a.kind)&&a.personId===options.personId));if(old){root.toast?.('这项活动已经安排，可从进度卡继续。');return old;}
    const a={...options,id:'work:'+(++s.seq),focusOrder:s.seq,kind,key,title:options.title||'用户访谈',actors:options.actors||['player'],elapsed:0,duration:options.duration||DURATIONS[kind],paused:false,createdDay:c.day};
    s.items.push(a);
    if(kind==='research'){const item=c.calendar?.items.find(i=>i.id===options.calendarId);if(item)item.status='in-progress';}
    if(kind==='interview'&&c.onboarding?.status==='active')c.onboarding.waitingActivity=a.id;
    if(root.state?.career===c){
      // Opening/closing a reading panel never overrides a manual pause.
      root.queueMicrotask?.(()=>{root.document?.getElementById('modal')?.close();root.OfficeSocial?.close();root.state.page='office';root.state.messageWindowOpen=false;root.render?.();root.persistCareer?.();root.toast?.(`已安排${a.title}，需 ${a.duration} 分钟专注时间；原工作保留进度，当前活动结束后自动继续。`);});
    }
    return a;
  }
  function finish(c,people,a){
    const s=ensure(c);api.completing=true;let completedInterview=false,growth=null;
    try{
      const member=people[a.personId],mentoring=['guide','coach'].includes(a.kind);
      const before=mentoring&&member?.development?root.Project.growthSnapshot(member):null;
      if(a.kind==='guide')root.Project.guide(c,people,a.personId);
      if(a.kind==='coach')root.Project.coach(c,people,a.personId,a.focus);
      if(before){
        const rows=root.Project.levelRows(member,before),skills=rows.filter(r=>r.type==='attribute'),level=rows.find(r=>r.level);
        const detail=c.equipmentSystem?.lastGuidance;
        growth={skills,...(level?{level}:{}),...(detail?.ref==='talent:'+member.id&&detail.day===c.day?{base:detail.base,sources:detail.sources}:{})};
      }
      if(['self','rework'].includes(a.kind)){
        const {pr,t}=findTask(c,a);if(t&&!['待验收','已验收'].includes(t.status)){
          const previous=c.project;c.project=pr;try{root.Project.self(c,t.id);}finally{c.project=previous;}
        }
      }
      if(a.kind==='check'){const {t}=findTask(c,a);if(t)t.inspection={day:c.day,quality:root.Project.quality(t)};}
      if(a.kind==='interview'&&root.state?.career===c){
        const p=people[a.personId];if(p){root.state.started[p.id]=true;root.state.finished[p.id]=false;root.state.chats[p.id]??=[{mine:false,text:`你好，我是${p.name}。${p.intro}`}];completedInterview=true;}
      }
      if(a.kind==='callWork'){
        const r=root.LeadershipCalls.record(c,a.callId),e=root.LeadershipCalls.catalog.find(e=>e.id===r?.eventId),o=e?.options[a.optionIndex];
        if(r&&o){const effects=root.WorkplaceEvents.resolve(c,people,r,{...o,ap:0});r.result.effects=effects;r.result.workCompleted=true;r.result.reply=o.reply;
          const m=c.spine?.messages.find(m=>m.leadershipCallId===r.id);if(m){m.text+='\n工作已完成：'+effects.join('；');m.read=false;}}
      }
      if(a.kind==='research'){
        const item=c.calendar?.items.find(i=>i.id===a.calendarId);if(item)item.status='completed';
        c.researchNotes??=[];c.researchNotes.push({day:c.day,title:a.title,text:'访谈已完成：请结合记录核对需求、使用场景与待验证假设。'});
      }
      s.history.unshift({...a,completedDay:c.day,...(growth?{growth,guidanceFeedback:'pending'}:{})});s.history=s.history.slice(0,30);
      if(!completedInterview&&!growth)root.toast?.(`${a.title}已完成。`);
    }catch(error){s.history.unshift({...a,completedDay:c.day,cancelled:true,reason:error.message});root.toast?.('活动结束：'+error.message);}finally{
      api.completing=false;s.items=s.items.filter(x=>x.id!==a.id);
      if(root.state?.career===c)root.queueMicrotask?.(()=>{
        const tutorialWaiting=c.onboarding?.waitingActivity===a.id;
        if(tutorialWaiting){delete c.onboarding.waitingActivity;root.Career.clockPause(c);}
        if(completedInterview){
          const person=people[a.personId];
          if(person?.revealed&&root.Career.activeCandidates(c,people).some(candidate=>candidate.id===person.id)){
            Object.assign(root.state,{page:'interns',person:person.id,tab:'对话',channel:'all',filter:'全部',query:'',messageWindowOpen:false});
            root.render?.({resetScroll:true});
          }else if(tutorialWaiting)root.render?.();
        }else if(tutorialWaiting)root.render?.();
        root.persistCareer?.();
      });
    }
  }
  function chargeOvertime(c,minutes){
    if(!c.spine||minutes<=0)return;
    const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
    let o=c.overtime;
    if(!o||o.day!==c.day)o=c.overtime={day:c.day,minutes:0,charged:0};
    o.minutes+=minutes;
    const ticks=Math.floor(o.minutes/OVERTIME_STEP),delta=ticks-o.charged;
    if(delta<=0)return;
    o.charged=ticks;
    c.spine.pressure=clamp(c.spine.pressure+OVERTIME_PRESSURE*delta,0,100);
    c.spine.wellbeing=clamp(c.spine.wellbeing+OVERTIME_WELLBEING*delta,0,100);
  }
  function advance(c,people,from,to){
    if(!Number.isFinite(from)||!Number.isFinite(to)||to<=from||root.Career.clock(c).paused)return;
    // Work day is 09:00—22:45. Overtime (past 18:00) still produces but costs pressure/wellbeing.
    chargeOvertime(c,Math.max(0,Math.min(to,OVERTIME_END)-Math.max(from,OVERTIME_START)));
    let minute=Math.max(from,540),left=Math.max(0,Math.min(to,OVERTIME_END)-minute);
    // Small bounded steps make completed tasks release their share consistently at 1×/2×.
    while(left>1e-8){
      root.InternShifts?.update(c,people,minute,!!running(c).length);
      const dt=Math.min(1,left,minute<OVERTIME_START?OVERTIME_START-minute:Infinity);left-=dt;
      const rows=activeRows(c,people,minute),counts={},taskActive={};
      for(const a of rows)for(const id of a.actors)counts[id]=(counts[id]||0)+1;
      for(const a of rows)if(a.kind==='project'){const k=a.projectId+'|'+a.taskId;taskActive[k]=(taskActive[k]||0)+1;}
      for(const a of rows){
        const availableDt=Math.min(dt,...a.actors.filter(id=>id!=='player').map(id=>Math.max(0,(root.InternShifts?.departure(c,id)??OVERTIME_START)-minute)));
        const share=availableDt/Math.max(...a.actors.map(id=>(counts[id]||1)/(id==='player'?(c.workEfficiency||1):1)));
        if(a.kind==='project'){
          const {pr,t}=findTask(c,a);
          const coop=COOP[Math.min(taskActive[a.projectId+'|'+a.taskId]||1,COOP.length-1)];
          if(t)root.Project.advanceWork(c,people,pr,t,a.actors[0],share*coop);
          a.elapsed+=share;
        }else{
          a.elapsed=Math.min(a.duration,a.elapsed+share);
          if(a.elapsed>=a.duration-1e-8)finish(c,people,a);
        }
      }
      root.InternShifts?.accrue(c,people,minute,minute+dt);
      minute+=dt;
    }
    root.InternShifts?.update(c,people,to,!!running(c).length);
  }
  function occupied(c,ref){return (c.workActivities?.items||[]).some(a=>!a.paused&&a.actors.includes(ref));}
  function running(c){return sync(c).filter(a=>!a.paused&&a.actors.includes('player'));}
  function pauseAll(c){for(const a of sync(c))if(a.actors.includes('player'))a.paused=true;root.persistCareer?.();}
  // 招募等待：按工作日时间线（09:00—22:45）估算简历回收进度；到达日期开始即完成。
  function recruitPercent(c,b){
    const day=x=>Math.max(0,Math.min(1,(x-540)/825)),sd=Number.isFinite(b.startDay)?b.startDay:b.due-1,f0=Number.isFinite(b.startMinute)?day(b.startMinute):0;
    const f=day(Math.floor(root.Career?.clock?.(c)?.minute??540)),total=b.due-sd-f0;
    return total<=0?99:Math.max(0,Math.min(99,100*((c.day-sd)+f-f0)/total));
  }
  function recruitRows(c){return (c.campaigns||[]).filter(b=>b.due>c.day).map((b,i)=>({id:'recruit:'+i,kind:'recruit',recruit:true,title:(root.Career?.CHANNELS?.[b.channel]?.name||'招聘')+'招募',actors:['npc:hr'],pct:recruitPercent(c,b),detail:`${b.ids.length} 份简历 · 第 ${b.due} 天反馈`}));}
  function percent(c,a){if(a.recruit)return a.pct;if(a.kind==='project'){const {t}=findTask(c,a);return t?Math.min(100,100*t.progress/t.effort):100;}return Math.min(100,100*a.elapsed/a.duration);}
  const recruitIcon='<svg viewBox="0 0 24 28" aria-hidden="true"><circle cx="9" cy="9" r="3.4"/><path d="M2.8 22c.4-4.2 2.8-6.4 6.2-6.4s5.800 2.200 6.200 6.400"/><circle cx="17.500" cy="10" r="2.600"/><path d="M17 15.800c2.600.2 4.200 2 4.500 5.200"/></svg>';
  const icon='<svg viewBox="0 0 24 28" aria-hidden="true"><path d="M4 2h11l5 5v19H4zM14 2v6h6M8 12h8M8 16h8M8 20h8"/></svg>';
  // Draw the border along the chamfer itself. A clipped CSS border loses its
  // diagonal segments, while these two paths stay crisp at every scale.
  const frameBorder='<svg class="work-progress-frame" viewBox="0 0 208 48" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path class="frame-glow" d="M9.5 .75H198.5L207.25 9.5V38.5L198.5 47.25H9.5L.75 38.5V9.5Z"/><path class="frame-main" d="M9.5 .75H198.5L207.25 9.5V38.5L198.5 47.25H9.5L.75 38.5V9.5Z"/><path class="frame-inner" d="M10 2.4H198L205.6 10V38L198 45.6H10L2.4 38V10Z"/></svg>';
  function shortTitle(a){return a.kind==='project'?(/竞品/.test(a.title)?'竞品分析':/访谈/.test(a.title)?'用户访谈与痛点验证':/原型/.test(a.title)?'需求与原型设计':/上线/.test(a.title)?'内测与上线准备':a.title):a.title;}
  function cards(c,rows){
    const active=new Set(activeRows(c).map(a=>a.id));
    return rows.map(a=>{
      if(a.recruit)return `<div class="work-progress-card is-recruit">${frameBorder}${recruitIcon}<div class="work-progress-content"><strong title="${E(a.title+' · '+a.detail)}">${E(a.title)}</strong><div class="work-progress-line"><div class="work-progress-track"><i style="width:${a.pct}%"></i></div><span>${Math.floor(a.pct)}%</span></div></div><span class="work-progress-wait" title="${E(a.detail)}" aria-label="${E(a.detail)}">…</span></div>`;
      const held=!a.paused&&!active.has(a.id),note=a.paused?'已手动暂停':held?'已自动挂起 · '+holdReason(c,a):'进行中';
      return `<div class="work-progress-card ${a.paused?'is-paused':held?'is-suspended':''}">${frameBorder}${icon}<div class="work-progress-content"><strong title="${E(a.title+' · '+note)}"><span>${E(shortTitle(a))}</span>${held?'<em class="work-auto-hold">待续</em>':''}</strong><div class="work-progress-line"><div class="work-progress-track"><i style="width:${percent(c,a)}%"></i></div><span>${Math.floor(percent(c,a))}%</span></div></div><button data-work="toggle" data-work-id="${E(a.id)}" title="${a.paused?'继续活动':held?E(note)+'；点击可手动暂停':'暂停活动，保留进度'}" aria-label="${a.paused?'继续':'暂停'}${E(a.title)}">${a.paused?'▷':'Ⅱ'}</button></div>`;
    }).join('');
  }
  function connector(host,card,target,ref){
    let line=[...host.querySelectorAll('.work-progress-leader')].find(el=>el.dataset.actor===ref);
    if(!line){line=root.document.createElementNS('http://www.w3.org/2000/svg','svg');line.classList.add('work-progress-leader');line.dataset.actor=ref;line.setAttribute('aria-hidden','true');line.innerHTML='<path class="leader-glow"/><path class="leader-main"/>';host.append(line);}
    const hb=displayRect(host),cb=displayRect(card),tb=displayRect(target);
    // 保持斜线形式：从卡组左下角斜拉到角色头顶中心；卡组去重叠抬升后斜线自然变长，归属依然明确。
    const x1=cb.left-hb.left+Math.min(10,cb.width*.06),y1=cb.bottom-hb.top-1,x2=tb.left-hb.left+tb.width/2,y2=tb.top-hb.top+Math.min(8,tb.height*.08);
    const left=Math.min(x1,x2),top=Math.min(y1,y2),d=`M${x1-left} ${y1-top}L${x2-left} ${y2-top}`;
    line.style.left=left+'px';line.style.top=top+'px';line.style.width=Math.max(1,Math.abs(x2-x1))+'px';line.style.height=Math.max(1,Math.abs(y2-y1))+'px';
    for(const path of line.querySelectorAll('path'))path.setAttribute('d',d);
  }
  let lastPaint=0;
  function frame(now){
    root.GuidanceFeedback?.frame(now);
    if(now-lastPaint<250)return;lastPaint=now;
    const c=root.state?.career,host=root.document?.querySelector('#office-actor-hits');if(!c||!host)return;
    const rows=sync(c),groups=new Map();for(const a of rows)for(const ref of a.actors){if(!groups.has(ref))groups.set(ref,[]);groups.get(ref).push(a);}
    for(const a of recruitRows(c)){if(!groups.has('npc:hr'))groups.set('npc:hr',[]);groups.get('npc:hr').push(a);}
    host.querySelectorAll('.work-progress-stack').forEach(el=>{if(!groups.has(el.dataset.actor)){host.querySelector('.work-progress-leader[data-actor="'+el.dataset.actor+'"]')?.remove();el.remove();}});
    const view=displayRect(root.document.querySelector('#office-viewport'));
    // Pass 1：每个卡组先按角色头顶自然锚定，margin 归零后量取占位矩形。
    const placed=[];
    for(const [ref,items] of groups){
      const target=[...host.querySelectorAll('.office-player-hit')].find(el=>el.dataset.ref===ref&&!el.hidden);
      let el=[...host.querySelectorAll('.work-progress-stack')].find(el=>el.dataset.actor===ref);
      const leader=[...host.querySelectorAll('.work-progress-leader')].find(el=>el.dataset.actor===ref);
      if(!target||(ref.startsWith('talent:')&&!root.InternShifts?.available(c,ref,root.Career.clock(c).minute))){el?.remove();leader?.remove();continue;}
      if(!el){el=root.document.createElement('div');el.className='work-progress-stack';el.dataset.actor=ref;host.append(el);}
      el.style.left=target.style.left;
      el.style.top=`calc(${target.style.top} - ${parseFloat(target.style.height)/2}% - 18px)`;
      const html=cards(c,items);if(el.innerHTML!==html)el.innerHTML=html;
      el.style.marginTop='0px';el.style.marginLeft='0px';
      placed.push({ref,el,target,box:displayRect(el),foot:displayRect(target).bottom});
    }
    // Pass 2：卡组间去重叠。按 x→y→ref 确定性排序保证 250ms 重绘之间结果稳定；
    // 左侧卡组保持原位，与已落位卡组相交的向上抬升到其上方，间距 GAP。
    placed.sort((a,b)=>a.box.left-b.box.left||a.box.top-b.box.top||a.ref.localeCompare(b.ref));
    const GAP=6,settled=[];
    for(const p of placed){
      p.lift=0;
      for(const q of settled){
        const qTop=q.box.top-q.lift,qBottom=q.box.bottom-q.lift;
        if(p.box.left<q.box.right-1&&p.box.right>q.box.left+1&&p.box.top<qBottom-1&&p.box.bottom>qTop+1)
          p.lift=Math.max(p.lift,p.box.bottom-qTop+GAP);
      }
      settled.push(p);
    }
    // Pass 3：应用抬升后再做视口夹紧，避免先夹紧又被去重叠顶出屏。
    for(const p of placed){
      p.el.style.marginTop=(-p.lift)+'px';p.el.style.marginLeft='0px';
      const box=displayRect(p.el);
      if(view){
        if(box.top<view.top+12)p.el.style.marginTop=(view.top+12-p.box.top)+'px';
        if(box.left<view.left+12)p.el.style.marginLeft=(view.left+12-box.left)+'px';
        else if(box.right>view.right-12)p.el.style.marginLeft=(view.right-12-box.right)+'px';
      }
    }
    // Pass 4：纵深层级——角色越靠屏幕下方（离镜头越近）的卡组层级越高。
    placed.sort((a,b)=>a.foot-b.foot||a.ref.localeCompare(b.ref));
    placed.forEach((p,i)=>{p.el.style.zIndex=String(35+i);});
    for(const p of placed)connector(host,p.el,p.target,p.ref);
    const clock=root.document.querySelector('.office-time');if(clock){let btn=clock.querySelector('[data-work="manage"]');if(!btn){btn=root.document.createElement('button');btn.dataset.work='manage';btn.className='work-manage-button';clock.append(btn);}btn.textContent=rows.length?`工作 ${rows.length} 项`:'工作安排';}
  }
  function manage(){
    const c=root.state.career,rows=sync(c),active=new Set(activeRows(c).map(a=>a.id));
    root.modal('工作安排',`<div class="work-manager"><p>新开始的面试、指导等活动会自动挂起相关成员原来的工作，完成后自动恢复。接水、休息和交流期间保留进度，回到工位后继续。多项项目任务共享工作时间；手动暂停的活动只在你选择继续后恢复。</p>${rows.map(a=>`<section><span>${E(a.title)} · ${a.actors.map(id=>id==='player'?'我':E(root.people[+id.slice(7)]?.name)).join(' / ')} · ${Math.floor(percent(c,a))}%<small>${a.paused?'已手动暂停':active.has(a.id)?'进行中':'已自动挂起 · '+holdReason(c,a)}</small></span><button data-work="toggle" data-work-id="${E(a.id)}">${a.paused?'继续':'暂停'}</button></section>`).join('')||'<p>暂无活动，可到项目页分配任务或招聘页开始面试。</p>'}<button data-work="pause-all">暂停我的全部活动</button><p>完成记录</p>${ensure(c).history.slice(0,5).map(a=>`<p>${E(a.title)} · 第 ${a.completedDay} 天完成</p>`).join('')}</div>`);
  }
  function handle(e){
    const b=e.target.closest?.('[data-work]'),c=root.state?.career;if(!c)return;
    if(b){e.preventDefault();e.stopImmediatePropagation();
      if(b.dataset.work==='manage')manage();
      if(b.dataset.work==='pause-all'){pauseAll(c);manage();}
      if(b.dataset.work==='toggle'){const a=sync(c).find(a=>a.id===b.dataset.workId);if(a){a.paused=!a.paused;if(!a.paused&&a.kind!=='project')a.focusOrder=++ensure(c).seq;root.persistCareer?.();if(root.document.querySelector('.work-manager'))manage();}}
      return;
    }
    // All other controls pass through. Physical activity and focused work
    // eligibility suspend production automatically without locking the UI.
  }
  const api={DURATIONS,ensure,sync,start,advance,activeRows,percent,running,occupied,pauseAll,frame,manage,findTask,completing:false};root.WorkActivities=api;
  root.document?.addEventListener('click',handle,true);
  if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
