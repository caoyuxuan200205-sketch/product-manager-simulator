
(function(root){
  'use strict';
  const VERSION=1, KEY='pm-simulator-career-v1-';
  const WORK_START=9*60,WORK_END=18*60,WORK_REAL_MS=12*60*1000;
  function clock(c){
    if(!c.officeClock||typeof c.officeClock!=='object')c.officeClock={minute:WORK_START,speed:1,paused:false};
    const t=c.officeClock;
    if(!Number.isFinite(t.minute))t.minute=WORK_START;
    t.minute=Math.max(WORK_START,Math.min(WORK_END,t.minute));
    if(t.speed!==1&&t.speed!==2)t.speed=1;
    t.paused=!!t.paused||t.minute>=WORK_END;
    return t;
  }
  function clockLabel(c){const minute=Math.floor(clock(c).minute);return `${String(Math.floor(minute/60)).padStart(2,'0')}:${String(minute%60).padStart(2,'0')}`;}
  function clockTick(c,realMs){
    const t=clock(c);
    if(t.paused||!Number.isFinite(realMs)||realMs<=0)return {simMs:0,ended:false};
    const rate=(WORK_END-WORK_START)/WORK_REAL_MS;
    const gameMinutes=Math.min(WORK_END-t.minute,realMs*t.speed*rate);
    t.minute+=gameMinutes;
    const ended=t.minute>=WORK_END-1e-9;
    if(ended){t.minute=WORK_END;t.paused=true;}
    return {simMs:gameMinutes/rate,ended};
  }
  function clockPause(c){const t=clock(c),changed=!t.paused;t.paused=true;return changed;}
  function clockToggle(c){const t=clock(c);if(t.minute>=WORK_END)return false;t.paused=!t.paused;return true;}
  function clockSpeed(c){const t=clock(c);t.speed=t.speed===1?2:1;return t.speed;}
  function clockReset(c){c.officeClock={minute:WORK_START,speed:clock(c).speed,paused:true};return c.officeClock;}
  const CHANNELS={
    hr:{name:'公司官网',ap:1,delay:0,count:4,pay:1.2,cooldown:1},
    social:{name:'小红书直招',ap:3,delay:2,count:6,pay:.85,cooldown:2},
    peer:{name:'同事推荐',ap:2,delay:1,count:2,pay:1,cooldown:3}
  };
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
    const order=[];
    const groups=['hr','social','peer'].map(c=>people.filter(p=>p.channel===c));
    for(const g of groups)for(let i=g.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[g[i],g[j]]=[g[j],g[i]];}
    while(groups.some(g=>g.length)) for(const g of groups)if(g.length)order.push(g.shift().id);
    people.forEach(p=>{delete p.competitionTeamId;p.revealed=false;p.offerRoll=Math.random();p.joinDelay=1;});
    const company=options.company||{id:'unicorn',name:'向光科技',tierName:'B轮明星独角兽',cash:10000,dailyCap:600,badge:'独角兽'};
    const player=options.player||{name:'陈默',gender:'男',school:'清华大学',major:'计算机科学与技术',schoolTier:'T0',traitTitle:'技术共鸣',traitDesc:'自身硬核代码底子扎实。研发评审说话更有分量，招募名校候选人时具备同门光环。'};
    const initialCash=company.cash??10000,initialCap=company.dailyCap??600;
    const career={day:1,ap:6,maxAp:6,cash:initialCash,dailyCap:initialCap,company,player,order,cursor:0,events:[],officeClock:{minute:WORK_START,speed:1,paused:false}};
    migrate(career);root.Prestige?.ensure(career);root.Prestige?.injectOrigin?.(career,career.company?.id);root.Project?.ensure(career,people);root.Mindset?.ensure(career,people);root.Spine?.init(career,people);root.Calendar?.ensure(career);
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
    const leaving=activeCandidates(c,people);
    for(const p of leaving){p.state='已过期';p.expiredDay=c.day;}
    c.activeRecruitIds=[];
    return leaving;
  }
  function available(c,people,channel){migrate(c);const booked=new Set(c.campaigns.flatMap(x=>x.ids));return c.order.filter(id=>people[id].channel===channel&&!people[id].revealed&&!people[id].competitionTeamId&&!people[id].orgEmployee&&!booked.has(id));}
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
    c.activeRecruitIds=batch.ids.slice();
    c.cursor=people.filter(p=>p.revealed).length;
  }
  function recruit(c,people,channel){
    migrate(c);const config=CHANNELS[channel];if(!config)throw Error('请选择有效渠道。');
    if(c.campaigns.length)throw Error('本轮招聘还在收简历，请等待结果送达后再开始下一轮。');
    if((c.channelReady[channel]||0)>c.day)throw Error(`该渠道第 ${c.channelReady[channel]} 天可再次招募。`);
    const ids=available(c,people,channel).slice(0,config.count+(c.recruitBonus||0));if(!ids.length)throw Error('该渠道本局候选人已用完或正在等待回复。');
    const leaving=expireRecruitRound(c,people);
    spend(c,config.ap);c.channelReady[channel]=c.day+config.cooldown;
    const batch={channel,ids,due:c.day+config.delay,round:++c.recruitRound};
    c.activeRecruitIds=ids.slice();
    if(config.delay===0)deliver(c,people,batch);else c.campaigns.push(batch);
    const departure=leaving.length?`上一轮 ${leaving.length} 位未推进候选人已离场；`:'';
    const line=`通过${config.name}发起招募，消耗 ${config.ap} 点行动力；${departure}${config.delay===0?'已收到':'第 '+batch.due+' 天收到'} ${ids.length} 份简历。`;
    c.events.unshift({day:c.day,lines:[line]});return line;
  }
  function expected(p){const values=(p.salary.match(/\d+/g)||[]).map(Number);return values.length?Math.max(...values):200;}
  function cost(p){return p.offer?.counter || p.offer?.salary || 0;}
  function committed(people){return people.filter(reserved).reduce((s,p)=>s+cost(p),0);}
  function spend(c,n){if(c.ap<n)throw Error('今日行动力不足，请结束当天后继续。');c.ap-=n;}
  function send(c,people,p,salary){
    if(p.competitionTeamId||p.orgEmployee)throw Error('这位成员是其他部门的公司内部员工，暂不开放招聘。');
    if(!p.revealed || !['已面试','人才池'].includes(p.state))throw Error('请先完成这位候选人的面试。');
    if(!Number.isInteger(salary)||salary<100||salary>600)throw Error('日薪请输入 100–600 元的整数。');
    if(c.cash<salary)throw Error('余额不足以支付一天薪资。');
    spend(c,1);p.offer={salary,replyDay:c.day+1};p.state='已发Offer';
    root.Spine?.onOfferSent(c,p);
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
    if(root.Hackathon?.busy(c))throw Error('邀请赛正在进行，请先到赛事中心完成比赛或退赛。');
    if(c.spine?.stage?.review?.pending)throw Error('请先到项目页完成阶段绩效结算，再进入下一工作日。');
    const wage=people.filter(p=>p.state==='已入职').reduce((s,p)=>s+p.offer.salary,0);
    const ops=opsCost(c);   // DAU 驱动的运营成本（结算昨天的用量）
    if(c.cash<wage+ops)throw Error('余额不足以结算薪资与运营支出。请先完成项目验收并结项取得收入，或载入其他存档。');
    const mindsetLines=root.Mindset?.tick(c,people)||[];
    const projectLines=root.Project?.tick(c,people)||[];
    c.cash-=wage+ops;c.day++;
    // 候选人只保留到当天结束。已发 Offer / 议价 / 待入职人选由 reserved 状态保护，
    // 继续留在团队流程中；其余本轮人选在进入新工作日时统一离场。
    const expiredCandidates=expireRecruitRound(c,people);
    c.ap=c.maxAp||6;
    const missedCalendar=root.Calendar?.tick(c)||[];
    const recruitmentLines=expiredCandidates.length?[`招聘日结：${expiredCandidates.length} 位未进入 Offer 流程的候选人已离场。`]:[];
    const lines=[`上一工作日支出：薪资 ¥${wage}${ops?` + 运营 ¥${ops}`:''}，余额 ¥${c.cash}。`,...recruitmentLines,...mindsetLines,...projectLines,...missedCalendar.map(x=>`日程错过：${root.Calendar.BOOKABLE[x.kind]?.name||'已安排事项'}（${x.slot==='pm'?'下午':'上午'}）。`)];
    for(const p of people){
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
    const spineLines=root.Spine?.tick(c,people)||[];
    lines.push(...spineLines);
    const analyticsLines=root.Analytics?.tick(c)||[];
    lines.push(...analyticsLines);
    const contestLines=root.Contest?.tick(c,people)||[];
    lines.push(...contestLines);
    c.events.unshift({day:c.day,lines});c.events=c.events.slice(0,30);clockReset(c);return lines;
  }
  function save(storage,slot,state,people){
    if(![1,2,3].includes(slot))throw Error('无效存档位');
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
    // 日程上线前的旧档沿用原有 2025-04-16 工作日映射；新档由 Calendar.init 使用 2026 活动年度。
    if(!c.calendar&&root.Calendar)c.calendar={startDate:'2025-04-16',items:[],registrations:{},seq:0};
    migrate(c);clockPause(c);root.Prestige?.ensure(c);root.Project?.ensure(c,data.people);root.Mindset?.ensure(c,data.people);root.Spine?.ensure(c,data.people);root.Calendar?.ensure(c);root.Analytics?.ensure(c);root.Contest?.ensure(c);return data;
  }
  const api={init,expected,committed,reserved,spend,send,acceptCounter,cancel,next,opsCost,save,load,CHANNELS,recruit,available,activeCandidates,expireRecruitRound,upgradeTalentPool,clock,clockLabel,clockTick,clockPause,clockToggle,clockSpeed,clockReset,WORK_START,WORK_END,WORK_REAL_MS};
  if(typeof module!=='undefined')module.exports=api;else root.Career=api;
})(typeof window!=='undefined'?window:globalThis);
