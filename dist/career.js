
(function(root){
  'use strict';
  const VERSION=1, KEY='pm-simulator-career-v1-';
  const WORK_START=9*60,WORK_END=18*60,WORK_REAL_MS=6*60*1000;
  const LIGHTS_OUT=23*60,MIDNIGHT=24*60,NEXT_MORNING=33*60,NIGHT_SPEED=20;
  // 白天动画（走路、对话、气泡）的推进倍率：游戏时钟加快后，人物动作也同比加快，避免显得拖沓。
  const DAY_ANIM_SCALE=2;
  function shift(c){
    if(c.officeShift?.day!==c.day)c.officeShift={day:c.day,seed:Math.floor(Math.random()*4294967296)};
    return c.officeShift;
  }
  function shiftRoll(c,key){let n=shift(c).seed>>>0;for(const ch of key)n=Math.imul(n^ch.charCodeAt(0),16777619)>>>0;n=Math.imul(n^(n>>>16),2246822507)>>>0;return (n^(n>>>13)>>>0)>>>0;}
  function departure(c,ref){
    if(ref==='player')return LIGHTS_OUT-15;
    if(/^talent:\d+$/.test(ref)){
      if(c.officeClock?.minute>=WORK_END&&!c.officeClock.settled&&(c.internShifts?.day!==c.day||!c.internShifts.records[ref.slice(7)]))root.InternShifts?.update(c,root.people||[],c.officeClock.minute,!!root.WorkActivities?.running(c).length);
      return root.InternShifts?.departure(c,ref)??WORK_END;
    }
    const overtime=shiftRoll(c,'overtime')/4294967296<.7&&shiftRoll(c,ref+'/stay')/4294967296<.45;
    return overtime?WORK_END+45+shiftRoll(c,ref+'/until')%241:WORK_END+shiftRoll(c,ref+'/until')%26;
  }
  function clockPhase(c){const m=clock(c).minute;return m>=NEXT_MORNING?'morning':m>=1800?'dawn':m>=LIGHTS_OUT?'night':m>=WORK_END?'evening':'day';}
  function clock(c){
    if(!c.officeClock||typeof c.officeClock!=='object')c.officeClock={minute:WORK_START,speed:1,paused:false};
    const t=c.officeClock;
    if(!Number.isFinite(t.minute))t.minute=WORK_START;
    t.minute=Math.max(WORK_START,Math.min(NEXT_MORNING,t.minute));
    if(t.speed!==1&&t.speed!==2)t.speed=1;
    t.paused=!!t.paused;
    shift(c);
    return t;
  }
  function clockLabel(c){const minute=Math.floor(clock(c).minute)%1440;return `${String(Math.floor(minute/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`;}
  function clockTick(c,realMs){
    const t=clock(c);
    if(root.CareerCombat?.busy(c)||t.paused||!Number.isFinite(realMs)||realMs<=0)return {simMs:0,ended:false};
    if(root.LeagueMatchday?.shouldOpen(c)){t.paused=true;return {simMs:0,ended:false,matchday:true};}
    root.ProductRevenue?.ensure(c);
    const rate=(WORK_END-WORK_START)/WORK_REAL_MS;
    const from=t.minute;
    let budget=realMs*t.speed,gameMinutes=0,animMs=0;
    const kickoff=root.LeagueMatchday?.clockBoundary(c),limit=Math.min(t.settled?NEXT_MORNING:MIDNIGHT,kickoff!=null&&kickoff>from?kickoff:Infinity);
    for(let segment=0;segment<2&&budget>1e-7&&t.minute<limit;segment++){
      const boundary=Math.min(limit,t.minute<LIGHTS_OUT?LIGHTS_OUT:limit),multiplier=t.minute<LIGHTS_OUT?1:NIGHT_SPEED;
      const minutes=Math.min(boundary-t.minute,budget*rate*multiplier);
      budget-=minutes/(rate*multiplier);t.minute+=minutes;gameMinutes+=minutes;animMs+=minutes/rate*(multiplier===1?DAY_ANIM_SCALE:1);
    }
    if(!t.settled)root.WorkActivities?.advance(c,root.people||[],from,t.minute);
    if(!t.settled)root.InternShifts?.update(c,root.people||[],t.minute,!!root.WorkActivities?.running(c).length);
    if(!t.settled)root.ProductRevenue?.advance(c,t.minute,{notify:true});
    const matchday=kickoff!=null&&from<kickoff&&t.minute>=kickoff;if(matchday)t.paused=true;
    const ended=!t.settled&&t.minute>=MIDNIGHT-1e-9,morning=!!t.settled&&t.minute>=NEXT_MORNING-1e-9;
    if(ended){t.minute=MIDNIGHT;t.paused=true;}
    if(morning){t.minute=WORK_START;t.settled=false;}
    return {simMs:animMs,ended,morning,matchday};
  }
  function clockPause(c){const t=clock(c),changed=!t.paused;t.paused=true;return changed;}
  function clockToggle(c){const t=clock(c);if(!t.settled&&t.minute>=MIDNIGHT)return false;t.paused=!t.paused;return true;}
  function clockSpeed(c){const t=clock(c);t.speed=t.speed===1?2:1;return t.speed;}
  function clockReset(c){c.officeClock={minute:WORK_START,speed:clock(c).speed,paused:true};return c.officeClock;}
  const CHANNELS={
    hr:{name:'公司官网',ap:1,delay:0,count:4,pay:1.2,cooldown:1},
    social:{name:'小红书直招',ap:3,delay:2,count:6,pay:.85,cooldown:2},
    peer:{name:'同事推荐',ap:2,delay:1,count:2,pay:1,cooldown:3}
  };
  // Basis points in white, red, purple, gold order.
  const RECRUIT_RARITIES=['white','red','purple','gold'];
  const RECRUIT_ODDS=[
    {min:800,hr:[600,4350,2800,2250],social:[1200,5000,2300,1500],peer:[200,1550,3000,5250]},
    {min:300,hr:[1000,5250,2400,1350],social:[1700,5700,1700,900],peer:[400,3000,3000,3600]},
    {min:100,hr:[1600,6150,1800,450],social:[2300,6200,1200,300],peer:[700,5100,3000,1200]},
    {min:30,hr:[2200,7650,0,150],social:[3200,6710,0,90],peer:[800,8900,0,300]},
    {min:0,hr:[2500,7425,0,75],social:[3500,6455,0,45],peer:[1000,8850,0,150]}
  ];
  function recruitOdds(c,channel,people){
    const prestige=Math.max(0,Number(c.prestige?.score??c.prestige)||0);
    const weights=RECRUIT_ODDS.find(tier=>prestige>=tier.min)[channel];
    const firstWebsite=channel==='hr'&&!people.some(p=>p.channel==='hr'&&p.revealed&&!p.orgEmployee&&!p.competitionTeamId);
    return {prestige,firstWebsite,weights:Object.fromEntries(RECRUIT_RARITIES.map((rarity,index)=>[rarity,weights[index]]))};
  }
  function rollRarity(weights){
    let roll=Math.floor(Math.random()*10000);
    for(const rarity of RECRUIT_RARITIES){
      if(roll<weights[rarity])return rarity;
      roll-=weights[rarity];
    }
    return 'gold';
  }
  function recruitmentSnapshot(person,rarity,prestige){
    const realAbilities=root.InternPool.recruitmentAbilities(person,rarity,prestige);
    const next={rarity,archetype:{...person.archetype,realAbilities}};
    if(person.realAbilities)next.realAbilities=realAbilities;
    const development=person.development;
    if(development){
      const caps=Object.fromEntries(Object.entries(realAbilities).map(([key,ability])=>{
        const oldCap=development.caps?.[key]??ability;
        const room=oldCap-(development.initial?.[key]??oldCap);
        return [key,Math.min(99,Math.max(oldCap,ability+Math.max(4,room)))];
      }));
      next.development={...development,initial:{...realAbilities},caps};
    }
    return next;
  }
  function migrate(c){
    c.campaigns??=[];c.channelReady??={};c.maxAp??=6;delete c.seats;
    c.recruitRound??=c.campaigns.length?1:0;c.activeRecruitIds??=[];
    c.campaigns.forEach(batch=>{batch.round??=c.recruitRound||1;});
    if(!c.company){
      c.company={id:'unicorn',name:'向光科技',tierName:'B轮明星独角兽',cash:10000,dailyCap:600,badge:'独角兽'};
    }
    if(!c.player){
      c.player={name:'陈默',gender:'男',school:'清华大学',major:'计算机科学与技术',schoolTier:'T0',traitTitle:'技术共鸣',traitDesc:'自身硬核代码底子扎实。研发评审说话更有分量，招募名校候选人时具备同门光环。'};
    }
  }
  const reserved = p => ['已发Offer','议价中','待入职','已入职'].includes(p.state);
  const openRecruitmentState = p => ['待面试','已面试','人才池'].includes(p.state);
  function init(people,options={}){
    root.InternPool?.ensureRarities(people);
    const order=[];
    const groups=['hr','social','peer'].map(c=>people.filter(p=>p.channel===c));
    for(const g of groups)for(let i=g.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[g[i],g[j]]=[g[j],g[i]];}
    while(groups.some(g=>g.length)) for(const g of groups)if(g.length)order.push(g.shift().id);
    people.forEach(p=>{delete p.competitionTeamId;p.revealed=false;p.offerRoll=Math.random();p.joinDelay=1;});
    const company=options.company||{id:'unicorn',name:'向光科技',tierName:'B轮明星独角兽',cash:10000,dailyCap:600,badge:'独角兽'};
    const player=options.player||{name:'陈默',gender:'男',school:'清华大学',major:'计算机科学与技术',schoolTier:'T0',traitTitle:'技术共鸣',traitDesc:'自身硬核代码底子扎实。研发评审说话更有分量，招募名校候选人时具备同门光环。'};
    const initialCash=company.cash??10000,initialCap=company.dailyCap??600;
    const career={day:1,ap:6,maxAp:6,cash:initialCash,dailyCap:initialCap,company,player,order,cursor:0,events:[],officeClock:{minute:WORK_START,speed:1,paused:false}};
    root.Tasks?.init(career);
    migrate(career);root.Prestige?.ensure(career);root.Prestige?.injectOrigin?.(career,career.company?.id);root.Project?.ensure(career,people);root.Mindset?.ensure(career,people);root.Spine?.init(career,people);root.Calendar?.ensure(career);
    career.dailyBaseline=root.OutcomeUI?.dailyBaseline(career);
    return career;
  }
  function activeCandidates(c,people){
    migrate(c);
    // 兼容旧存档：曾经已揭晓但尚无「本轮」标记的候选人，视作当前这一轮。
    if(!c.activeRecruitIds.length){
      c.activeRecruitIds=people.filter(p=>p.revealed&&!p.orgEmployee&&openRecruitmentState(p)).map(p=>p.id);
    }
    const active=new Set(c.activeRecruitIds);
    return people.filter(p=>active.has(p.id)&&p.revealed&&!p.orgEmployee&&openRecruitmentState(p));
  }
  function expireRecruitRound(c,people){
    const protectedIds=new Set((c.workActivities?.items||[]).filter(a=>a.kind==='interview').map(a=>a.personId));
    const leaving=activeCandidates(c,people).filter(p=>!protectedIds.has(p.id));
    for(const p of leaving){p.state='已过期';p.expiredDay=c.day;}
    c.activeRecruitIds=[...protectedIds];
    return leaving;
  }
  function available(c,people,channel){migrate(c);const booked=new Set(c.campaigns.flatMap(x=>x.ids));return c.order.filter(id=>people[id].channel===channel&&!people[id].revealed&&openRecruitmentState(people[id])&&!people[id].competitionTeamId&&!people[id].orgEmployee&&!booked.has(id));}
  function deliver(c,people,batch){
    const config=CHANNELS[batch.channel];
    for(const id of batch.ids){
      const p=people[id];p.revealed=true;p.baseSalary??=p.salary;
      p.recruitRound=batch.round;
      p.salary=p.baseSalary.replace(/\d+/g,n=>String(Math.round(Number(n)*config.pay/10)*10));
      p.channelTerms=`${config.name}招募：${config.pay===1?'薪资按原预期':config.pay>1?'期望薪资上浮约 20%':'期望薪资下调约 15%'}。`;
      if(batch.channel==='peer'){
        const stable=p.archetype.stability>=60;
        p.referralNote=stable?'推荐人反馈：共同做过课程项目，对方通常能按约定持续跟进。仍需面试验证。':'推荐人反馈：对方近期还有其他安排，建议重点确认实习时长。仍需面试验证。';
        p.hr=p.referralNote+' '+p.hr;
      }
    }
    c.activeRecruitIds=[...new Set([...batch.ids,...(c.workActivities?.items||[]).filter(a=>a.kind==='interview').map(a=>a.personId)])];
    c.cursor=people.filter(p=>p.revealed).length;
  }
  function recruit(c,people,channel){
    migrate(c);const config=CHANNELS[channel];if(!config)throw Error('请选择有效渠道。');
    root.Tasks?.sync(c,people,root.state);
    if(root.Tasks&&!root.Tasks.can(c,channel))throw Error(channel==='peer'?'同事推荐尚未解锁：完成新人欢迎谈话并验收第一项任务。':'小红书招聘尚未解锁：完成两位候选人的有效面试并验收三项任务。');
    if(c.campaigns.length)throw Error('本轮招聘还在收简历，请等待结果送达后再开始下一轮。');
    if((c.channelReady[channel]||0)>c.day)throw Error(`该渠道第 ${c.channelReady[channel]} 天可再次招募。`);
    const ids=available(c,people,channel).slice(0,config.count+(c.recruitBonus||0));if(!ids.length)throw Error('该渠道本局候选人已用完或正在等待回复。');
    const odds=recruitOdds(c,channel,people);
    const snapshots=ids.map((id,index)=>recruitmentSnapshot(people[id],odds.firstWebsite&&index===0?'red':rollRarity(odds.weights),odds.prestige));
    spend(c,config.ap);const leaving=expireRecruitRound(c,people);c.channelReady[channel]=c.day+config.cooldown;
    ids.forEach((id,index)=>Object.assign(people[id],snapshots[index]));
    const batch={channel,ids,due:c.day+config.delay,round:++c.recruitRound,startDay:c.day,startMinute:clock(c).minute};
    c.activeRecruitIds=[...new Set([...c.activeRecruitIds,...ids])];
    if(config.delay===0)deliver(c,people,batch);else c.campaigns.push(batch);
    const departure=leaving.length?`上一轮 ${leaving.length} 位未推进候选人已离场；`:'';
    const line=`通过${config.name}发起招募，不额外扣时；${departure}${config.delay===0?'已收到':'第 '+batch.due+' 天收到'} ${ids.length} 份简历。`;
    c.events.unshift({day:c.day,lines:[line]});return line;
  }
  function expected(p){const values=(p.salary.match(/\d+/g)||[]).map(Number);return values.length?Math.max(...values):200;}
  function cost(p){return p.offer?.counter || p.offer?.salary || 0;}
  function committed(people){return people.filter(reserved).reduce((s,p)=>s+cost(p),0);}
  function spend(c,n){/* Legacy API: planning and decisions no longer spend AP. */}
  function onboardingOffer(c,people,p){
    const guide=c.onboarding,r=guide?.recruitment;
    return guide?.status==='active'&&r?.phase==='offer'&&r.joinedId==null&&r.candidateId===p.id&&r.round===p.recruitRound&&p.channel==='hr'&&!people.some(x=>x.state==='已入职'&&!x.orgEmployee);
  }
  function send(c,people,p,salary){
    if(p.competitionTeamId||p.orgEmployee)throw Error('这位成员是其他部门的公司内部员工，暂不开放招聘。');
    if(!p.revealed || !['已面试','人才池'].includes(p.state))throw Error('请先完成这位候选人的面试。');
    if(!Number.isInteger(salary)||salary<100||salary>600)throw Error('日薪请输入 100–600 元的整数。');
    if(c.cash<salary)throw Error('余额不足以支付一天薪资。');
    const guided=onboardingOffer(c,people,p);
    if(guided&&salary<expected(p))throw Error('首次招聘请按候选人的期望日薪发 Offer，林悦才能协助当天确认入职。');
    spend(c,1);p.offer={salary,replyDay:c.day+1};if(guided)p.offer.onboarding=true;p.state='已发Offer';
    root.Spine?.onOfferSent(c,p);
    if(guided){
      p.offer.replyDay=c.day;p.offer.joinDay=c.day;p.state='已入职';p.joinedDay=c.day;
      c.onboarding.recruitment.joinedId=p.id;c.onboarding.recruitment.status='completed';
      root.Spine?.onOfferAccepted(c,p);root.Mindset?.onJoin(c,p);root.Spine?.onMemberJoined(c,p,people);
      c.events.unshift({day:c.day,lines:[`首次招聘：${p.name} 接受日薪 ¥${salary} 的 Offer，在 HR 协助下当天入职。`]});
    }
  }
  function acceptCounter(c,people,p){
    if(p.state!=='议价中')throw Error('当前没有待处理的议价。');
    if(c.cash<p.offer.counter)throw Error('余额不足。');
    spend(c,1);p.offer.salary=p.offer.counter;delete p.offer.counter;p.state='待入职';p.offer.joinDay=c.day+1;
  }
  function cancel(p){if(!['已发Offer','议价中','待入职'].includes(p.state))throw Error('该状态无法撤回 Offer。');p.state='已撤回';delete p.offer;}
  /* ===== P4 产品运营成本（通胀对冲：规模侧） =====
   * 上线产品按昨日 DAU 产生日运营成本（服务器/渠道），昨日用量今日结算。
   * 增长不再免费：刷量冲晨曦奖的 DAU 同时抬高运营账单，多产品组合需权衡。 */
  function opsCost(c){
    const rate=0.5, cap=350;
    let ops=0;
    const seen=new Set(),list=[...(c.products||[]),c.product].filter(Boolean);
    for(const p of list){
      if(p.id!=null){if(seen.has(p.id))continue;seen.add(p.id);}
      else if(list.indexOf(p)!==list.lastIndexOf(p))continue;   // 无 id 的旧档引用去重
      if(!p.latestLaunch)continue;
      // 从后往前取最后一条「昨日及以前」的记录：当日新纪录（若已生成）不计入今日结算
      const stats=p.dailyStats||[];
      for(let i=stats.length-1;i>=0;i--){
        if(stats[i].day<c.day){ops+=Math.min(cap,Math.round(stats[i].dau*rate));break;}
        if(stats[i].day>=c.day&&i===0)break;
      }
    }
    return ops;
  }
  function next(c,people){
    if(root.CareerCombat?.busy(c))throw Error('角色比赛正在进行，请先完成或退赛。');
    if(root.Hackathon?.busy(c))throw Error('邀请赛正在进行，请先到赛事中心完成比赛或退赛。');
    if(c.spine?.stage?.review?.pending)throw Error('请先到项目页完成阶段绩效结算，再进入下一工作日。');
    const wage=people.filter(p=>p.state==='已入职').reduce((s,p)=>s+p.offer.salary,0);
    const ops=opsCost(c);   // DAU 驱动的运营成本（结算昨天的用量）
    const income=root.ProductRevenue?.settle(c,wage,ops);
    if(c.cash<wage+ops)throw Error('余额不足以结算薪资与运营支出。请先完成项目验收并结项取得收入，或载入其他存档。');
    root.Tasks?.sync(c,people,root.state);
    const employed=people.filter(p=>p.state==='已入职'&&!p.orgEmployee&&Number.isFinite(p.joinedDay));
    root.InternShifts?.settle(c,people);
    const mindsetLines=root.Mindset?.tick(c,people)||[];
    const projectLines=root.Project?.tick(c,people)||[];
    root.BenefitFeedback?.flushWork(c,people);
    c.cash-=wage+ops;c.day++;
    root.BenefitFeedback?.rollDay(c);root.EquipmentSystem?.onNewDay(c,people);
    if(root.Tasks)for(const p of employed){const t=root.Tasks.ensure(c);t.stats.companionship=Math.max(t.stats.companionship||0,c.day-p.joinedDay);}
    // 候选人只保留到当天结束。已发 Offer / 议价 / 待入职人选由 reserved 状态保护，
    // 继续留在团队流程中；其余本轮人选在进入新工作日时统一离场。
    const expiredCandidates=expireRecruitRound(c,people);
    c.ap=c.maxAp||6;
    const missedCalendar=root.Calendar?.tick(c)||[];
    const recruitmentLines=expiredCandidates.length?[`招聘日结：${expiredCandidates.length} 位未进入 Offer 流程的候选人已离场。`]:[];
    const lines=[`上一工作日支出：薪资 ¥${wage}${ops?` + 运营 ¥${ops}`:''}，余额 ¥${c.cash}。`,...recruitmentLines,...mindsetLines,...projectLines,...missedCalendar.map(x=>`日程错过：${root.Calendar.BOOKABLE[x.kind]?.name||'已安排事项'}（${x.slot==='pm'?'下午':'上午'}）。`)];
    for(const p of people){
      if(p.offer?.callReviewUntil>=c.day){lines.push(`${p.name} 的招聘正在等待来电会议处理，可从来电记录回拨；逾期后恢复常规流程。`);continue;}
      if(p.state==='已发Offer'&&p.offer.replyDay<=c.day){
        const target=expected(p),ratio=p.offer.salary/target;
        if(p.offerRoll>0.9||ratio<0.75){p.state='已拒绝';lines.push(`${p.name} 拒绝了 Offer：${ratio<0.75?'薪资与预期差距较大':'选择了其他机会'}。`);root.Spine?.onOfferRejected(c,p,ratio<0.75?'薪资与预期差距较大':'选择了其他机会');}
        else if(ratio<1){p.state='议价中';p.offer.counter=target;p.offer.expires=c.day+2;lines.push(`${p.name} 希望日薪调整至 ¥${target}，请在第 ${p.offer.expires} 天前回复。`);root.Spine?.onOfferCounter(c,p);}
        else {p.state='待入职';p.offer.joinDay=c.day+p.joinDelay;lines.push(`${p.name} 接受 Offer，将于第 ${p.offer.joinDay} 个工作日入职。`);root.Spine?.onOfferAccepted(c,p);}
      }else if(p.state==='议价中'&&p.offer.expires<=c.day){p.state='已拒绝';lines.push(`${p.name} 的议价已过期。`);root.Spine?.onOfferRejected(c,p,'议价超时未回复，自动视为放弃。');}
      else if(p.state==='待入职'&&p.offer.joinDay<=c.day){p.state='已入职';p.joinedDay=c.day;root.Mindset?.onJoin(c,p);lines.push(`${p.name} 已入职，日薪 ¥${p.offer.salary}。`);root.Spine?.onMemberJoined(c,p,people);}
    }
    migrate(c);
    const due=c.campaigns.filter(x=>x.due<=c.day);
    for(const batch of due){deliver(c,people,batch);lines.push(`${CHANNELS[batch.channel].name}招募反馈：收到 ${batch.ids.length} 份新简历。`);}
    c.campaigns=c.campaigns.filter(x=>x.due>c.day);
    // A4：渠道冷却恢复通知（从"不可用"变"可用"的那一天）
    if(c.channelReady){
      for(const [ch,readyDay] of Object.entries(c.channelReady)){
        if(readyDay===c.day && CHANNELS[ch]){
          root.Spine?.onChannelReady(c, CHANNELS[ch].name);
        }
      }
    }
    lines.push(...(root.LeadershipCalls?.daily(c)||[]));
    const spineLines=root.Spine?.tick(c,people)||[];
    lines.push(...spineLines);
    const analyticsLines=root.Analytics?.tick(c)||[];
    if(income)lines.unshift(`产品收入 +¥${income.revenue} · 工资 −¥${wage} · 运营 −¥${ops} · 当日经营净额 ${income.net>=0?'+':''}¥${income.net}（含白天已到账收入，不重复发放）。`);
    lines.push(...analyticsLines);
    const contestLines=root.Contest?.tick(c,people)||[];
    lines.push(...contestLines);
    root.Tasks?.record(c,'days',c.day-1);root.Tasks?.sync(c,people,root.state);
    c.events.unshift({day:c.day,lines});c.events=c.events.slice(0,30);clockReset(c);root.ProductRevenue?.ensure(c);return lines;
  }
  function save(storage,slot,state,people){
    if(![1,2,3].includes(slot))throw Error('无效存档位');
    if(state.career)root.Tasks?.sync(state.career,people,state);
    storage.setItem(KEY+slot,JSON.stringify({version:VERSION,savedAt:new Date().toISOString(),state,people}));
  }
  function upgradeTalentPool(c,people){
    const pool=root.InternPool;
    if(!pool?.buildTalentPool||!Array.isArray(pool.CANDIDATE_PORTRAIT_IDS))return 0;
    const target=pool.CANDIDATE_PORTRAIT_IDS.length;
    if(people.length>=target)return 0;
    const usedNames=new Set(people.map(p=>p.name));
    const fresh=pool.buildTalentPool(true,c.company?.id||'unicorn');
    const start=people.length;
    for(let id=start;id<target;id++){
      const sample=fresh[id];
      const p=pool.generateRandomCandidate(id,pool.CANDIDATE_PORTRAIT_IDS[id],sample.archetypeId,sample.channel,usedNames,c.company?.id||'unicorn');
      p.revealed=false;p.offerRoll=Math.random();p.joinDelay=1;
      people.push(p);c.order.push(id);
    }
    return target-start;
  }
  function load(storage,slot){
    const raw=storage.getItem(KEY+slot);if(!raw)return null;
    const data=JSON.parse(raw),c=data.state?.career;
    if(data.version!==VERSION||!c||!Array.isArray(data.people)||!data.people.length||!Array.isArray(c.order)||!Number.isInteger(c.day)||c.day<1||!Number.isFinite(c.cash)||!Number.isFinite(c.ap)||c.ap<0||c.ap>(c.maxAp||7)||data.people.some((p,i)=>p.id!==i||!Number.isInteger(p.portraitId)||typeof p.name!=='string'||!Array.isArray(p.skills))||c.order.some(id=>!data.people[id]))throw Error('存档格式不兼容或已损坏，未覆盖原存档。');
    upgradeTalentPool(c,data.people);
    root.InternPool?.ensureRarities(data.people);
    // 日程上线前的旧档沿用原有 2025-04-16 工作日映射；新档由 Calendar.init 使用 2026 活动年度。
    if(!c.calendar&&root.Calendar)c.calendar={startDate:'2025-04-16',items:[],registrations:{},seq:0};
    migrate(c);clockPause(c);root.Prestige?.ensure(c);root.Project?.ensure(c,data.people);root.Mindset?.ensure(c,data.people);root.Spine?.ensure(c,data.people);root.Calendar?.ensure(c);root.Analytics?.ensure(c);root.ProductRevenue?.ensure(c);root.Contest?.ensure(c);root.Tasks?.sync(c,data.people,data.state,false);
    if(c.dailyBaseline?.day!==c.day)c.dailyBaseline=root.OutcomeUI?.dailyBaseline(c);
    return data;
  }
  const api={init,expected,committed,reserved,spend,send,acceptCounter,cancel,next,opsCost,save,load,CHANNELS,recruit,recruitOdds,available,activeCandidates,expireRecruitRound,upgradeTalentPool,onboardingOffer,clock,clockLabel,clockTick,clockPause,clockToggle,clockSpeed,clockReset,clockPhase,departure,shift,WORK_START,WORK_END,WORK_REAL_MS,LIGHTS_OUT,NEXT_MORNING,NIGHT_SPEED};
  if(typeof module!=='undefined')module.exports=api;else root.Career=api;
})(typeof window!=='undefined'?window:globalThis);
