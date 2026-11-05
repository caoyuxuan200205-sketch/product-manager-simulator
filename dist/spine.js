/* 产品经理模拟器 ·「脊柱」系统 S1
 * 给游戏装目的地：上级 NPC + 消息页 + 阶段目标（可赢可输）+ 信任/压力/幸福感闭环。
 * 挂点：Career.init/next/load、Project.finish（主线结项）、Mindset.leave（成员离职上报）。
 * 复用既有 c.events 消息流理念：内嵌、可回溯、显示 clamp 后实际变化值，不用浮动 toast。
 */
(function (root) {
  'use strict';

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const BOSS = { name: '周砚', title: '产品总监' };
  const HR = { name: '林悦', title: 'HRBP · 人力资源' };
  const RD = { name: '秦锋', title: '研发负责人' };
  const SENDERS = {
    boss: { key: 'boss', name: BOSS.name, title: BOSS.title, short: '周', portraitId: 116 },
    hr: { key: 'hr', name: HR.name, title: HR.title, short: 'HR', portraitId: 110 },
    rd: { key: 'rd', name: RD.name, title: RD.title, short: '研', portraitId: 111 }
  };
  const senderOf = m => m?.callPerson || SENDERS[m && m.from] || SENDERS.boss;
  const START_TRUST = 60, PRAISE_TRUST = 80, CRISIS_TRUST = 25, FIRED_TRUST = 15;
  const CHECKIN_EVERY = 5;   // 每 5 个工作日一次周会同步（decision）
  const STAGE_REWARDS={
    budget:{name:'增加编制',desc:'团队日薪基准预算永久 +100'},
    energy:{name:'管理授权',desc:'个人工作效率永久 +10%（最多一次）'},
    delivery:{name:'项目资源',desc:'下一阶段主线工作量降低 10%'}
  };

  function stageSpec(index) {
    const second=index===2;
    return {
      index,
      name: second?'阶段二 · AI 知识助手 V1.0 正式上线':'阶段一 · AI 知识助手 V0.1 内测',
      status: '进行中',
      objective: second
        ?{mainProjectKind:'main2',minQuality:72,minRetained:2}
        :{mainProjectKind:'main',minQuality:65,minRetained:1}
    };
  }

  function mainProject(c) {
    const wanted=c.spine?.stage?.objective?.mainProjectKind;
    const productId=c.spine?.stage?.productId||c.product?.id;
    const owned=(c.projects||[]).filter(p=>!productId||p.productId===productId);
    return [...owned].reverse().find(p=>p.kind===wanted)||[...owned].reverse().find(p=>!p.settled&&root.Project?.catalog?.[p.kind]?.required)||[...owned].reverse().find(p=>p.kind==='main');
  }

  function memberBaseline(people){return Object.fromEntries((people||[]).filter(p=>p.state==='已入职').map(p=>[p.id,root.Project?.average(p.archetype.realAbilities)||0]));}

  // 旧档迁移 / 初始化：从现有主线项目推导阶段期限
  function ensure(c, people) {
    if (!c) return;
    if (!c.spine) {
      const main = mainProject(c);
      const stage = stageSpec(1);
      stage.startDay = main ? main.startDay : c.day;
      stage.deadlineDay = main ? main.dueDay : c.day + 9;
      if (main && main.settled) { stage.status = '已交付'; }
      c.spine = {
        boss: { ...BOSS, trust: START_TRUST, mood: '观望' },
        pressure: 20, wellbeing: 70,
        stage, messages: [], msgSeq: 0,
        ended: null, justEnded: null, warned: {}, onboarded: false
      };
    }
    const s = c.spine;
    s.boss ??= { ...BOSS, trust: START_TRUST, mood: '观望' };
    s.messages ??= []; s.msgSeq ??= s.messages.length;
    s.warned ??= {};
    if (typeof s.rdRelation !== 'number') s.rdRelation = 60;
    if (typeof s.pressure !== 'number') s.pressure = 20;
    if (typeof s.wellbeing !== 'number') s.wellbeing = 70;
    if (!s.stage) { const st = stageSpec(1); const m = mainProject(c); st.startDay = m ? m.startDay : c.day; st.deadlineDay = m ? m.dueDay : c.day + 9; s.stage = st; }
    s.stage.memberBaseline??=memberBaseline(people);
    // 修复旧存档的 MVP 断点：项目已经结项、产品也已完成 MVP 上线，
    // 但旧版本没有生成阶段复盘，页面会卡在“100% / 进行中”且没有任何下一步。
    if(s.stage.index===1&&!s.stage.review){
      const productId=s.stage.productId||c.product?.id;
      const old=[...(c.projects||[])].reverse().find(p=>p.kind==='main'&&p.settled&&(!productId||p.productId===productId));
      const hasNextStage=(c.projects||[]).some(p=>['main2','main_recovery','main2_recovery'].includes(p.kind)&&(!productId||p.productId===productId));
      const waitingForV1=old&&!hasNextStage&&(!c.product||c.product.status==='MVP 已上线');
      if(waitingForV1){
        s.ended=null;s.justEnded=null;s.endedDetail=null;
        s.stage.productId??=old.productId||c.product?.id||null;
        prepareReview(c,people||[],old);
      }
    }
    // 修复整改结项断点：旧版本可能先写入“阶段失败”，随后玩家仍完成了整改项目；
    // onMainFinished 会被 ended 提前拦截，留下“整改 100%”却没有结算入口的死档。
    const currentTarget=mainProject(c);
    const currentSpec=currentTarget&&root.Project?.catalog?.[currentTarget.kind];
    const recoveryReady=currentTarget?.settled&&currentSpec?.recovery
      &&currentTarget.kind===s.stage.objective?.mainProjectKind
      &&s.stage.review?.pending!==true&&s.ended!=='达成';
    if(recoveryReady){
      const retained=(people||[]).filter(p=>p.state==='已入职').length;
      const passed=(currentTarget.quality||0)>=(s.stage.objective?.minQuality||60)
        &&retained>=(s.stage.objective?.minRetained||1)
        &&(currentTarget.finishDay||c.day)<=s.stage.deadlineDay;
      if(passed){
        s.ended=null;s.justEnded=null;s.endedDetail=null;
        s.stage.productId??=currentTarget.productId||c.product?.id||null;
        prepareRecoveryReview(c,people||[],currentTarget);
      }
    }
    onboard(c);
  }
  const init = ensure;

  function startProductCycle(c,people,pr){
    ensure(c,people);
    const next=stageSpec(1),name=c.product?.name||'新产品';
    next.name=`阶段一 · ${name} MVP 内测`;
    next.productId=c.product?.id||pr?.productId||null;
    next.startDay=pr?.startDay??c.day;
    next.deadlineDay=pr?.dueDay??c.day+9;
    next.memberBaseline=memberBaseline(people);
    c.spine.stage=next;c.spine.warned={};c.spine.ended=null;c.spine.justEnded=null;c.spine.endedDetail=null;
    pushMsg(c,{from:'boss',kind:'broadcast',subject:`新产品立项 · ${name} MVP`,text:`「${name}」已经立项。先在 MVP 阶段跑通核心用户闭环，期限和验收标准已经放进项目页。`});
  }

  // 玩家入职当天：HR 会议邀请 + 上级目标对齐（幂等）
  function onboard(c) {
    const s = c.spine;
    if (!s || s.onboarded) return [];
    s.onboarded = true;
    const lines = [];
    const co = c.company || {};
    const pl = c.player || {};
    pushMsg(c, {
      from: 'hr', kind: 'broadcast', subject: `欢迎入职 · ${co.name || '向光科技'}入职会议邀请`,
      text: `${pl.name || '同学'}你好，我是 ${HR.name}，${co.name || '公司'}的 HRBP。欢迎加入！\n\n我和产品总监 ${BOSS.name} 为你安排了一场入职见面会。我们会边聊边带你熟悉工作台，了解工作时间、项目交付、招聘、团队和消息决策。\n\n点击下方「参加入职会议」进入现场。会议期间暂停工作日时间；安排任务、发 Offer 不额外扣时；面试进入占时活动。这场开局会议参加一次即可，后续成长指引请查看「任务」。\n\n会后有任何薪资或人事问题，随时在消息里找我。`
    });
    lines.push(`HR ${HR.name} 发来入职会议邀请，请在消息页查收。`);
    if ((c.day || 1) <= 2) {
      pushMsg(c, {
        from: 'boss', kind: 'broadcast', subject: '阶段一目标对齐 · AI 知识助手 V0.1',
        text: `${pl.name || '同学'}，来了？我是 ${BOSS.name}，你的直属上级。\n\n客套话就免了——这个阶段我们只对齐一个核心目标：把「AI 知识助手 V0.1 内测」的闭环跑通。期限已经放进项目页了，你去看一眼。\n\n资源你尽管提，结果我要看到。\n\n做得好，我替你向上要资源；做不好，我替你向上做交代。就这么简单。`
      });
      lines.push(`${BOSS.title} ${BOSS.name} 发来了阶段一目标。`);
    }
    return lines;
  }

  function pushMsg(c, opts) {
    const s = c.spine;
    const from = (opts && opts.from && SENDERS[opts.from]) ? opts.from : 'boss';
    const msg = {
      id: ++s.msgSeq, from, day: c.day,
      kind: (opts && opts.kind) || 'broadcast',
      subject: (opts && opts.subject) || '',
      text: (opts && opts.text) || '', read: false
    };
    if (opts && opts.options) { msg.kind = 'decision'; msg.options = opts.options; msg.resolved = null; }
    s.messages.push(msg);
    if (s.messages.length > 80) s.messages = s.messages.slice(-80);
    return msg;
  }
  function attachProjectTarget(msg, pr, task) {
    if (!msg || !pr) return msg;
    msg.projectTarget = { projectId: pr.id, productId: pr.productId || null, taskId: task?.id || null };
    return msg;
  }

  function applyDelta(c, dTrust, dPressure, dWellbeing) {
    const s = c.spine, out = [];
    if (dTrust) { const b = s.boss.trust; s.boss.trust = clamp(b + dTrust, 0, 100); out.push(`上级信任 ${Math.round(b)} → ${Math.round(s.boss.trust)}（${dTrust > 0 ? '+' : ''}${Math.round(s.boss.trust - b)}）`); }
    if (dPressure) { const b = s.pressure; s.pressure = clamp(b + dPressure, 0, 100); out.push(`压力 ${Math.round(b)} → ${Math.round(s.pressure)}（${dPressure > 0 ? '+' : ''}${Math.round(s.pressure - b)}）`); }
    if (dWellbeing) { const b = s.wellbeing; s.wellbeing = clamp(b + dWellbeing, 0, 100); out.push(`幸福感 ${Math.round(b)} → ${Math.round(s.wellbeing)}（${dWellbeing > 0 ? '+' : ''}${Math.round(s.wellbeing - b)}）`); }
    return out;
  }

  function moodOf(trust) {
    if (trust >= PRAISE_TRUST) return '赏识';
    if (trust >= 45) return '认可';
    if (trust > CRISIS_TRUST) return '观望';
    if (trust > FIRED_TRUST) return '不满';
    return '动怒';
  }

  // —— 事件回调 ——
  function onMemberLeft(c, p) {
    if (!c.spine || c.spine.ended) return;
    ensure(c);
    pushMsg(c, {
      from: 'boss', kind: 'decision', subject: `${p.name} 离职 · 人员盘点怎么汇报`,
      text: `${p.name} 离职了。向上汇报「人员盘点」时，你打算怎么说？`,
      options: [
        { label: '如实复盘，并给出补招/交接方案', trust: 4, pressure: 5, wellbeing: -2, reply: '嗯，风险同步做得不错。补招的「抓手」尽快拉通，我等你方案。' },
        { label: '轻描淡写：实习生正常流动而已', trust: 1, pressure: -2, wellbeing: 0, reply: '行吧。不过这个「流动率」我会记在看板里，下阶段预算你得给我个说法。' },
        { label: '甩锅给招聘渠道和 HR', trust: -5, pressure: -3, wellbeing: 1, reply: '把锅甩给 HR？这个「协同意识」我有点 concern 啊。' }
      ]
    });
    const lines = applyDelta(c, -6, 8, -3);
    lines.unshift(`${BOSS.title} ${BOSS.name} 得知 ${p.name} 离职，对你团队的「交付确定性」打了个问号。`);
    return lines;
  }

  function onMainFinished(c, people, pr) {
    if (!c.spine) return;
    ensure(c);
    const s = c.spine, obj = s.stage.objective;
    if (pr.kind !== obj.mainProjectKind || s.ended) return;
    if(root.Project?.catalog?.[pr.kind]?.recovery){
      const retained=people.filter(p=>p.state==='已入职').length;
      const ok=(pr.quality||0)>=(obj.minQuality||60)&&retained>=(obj.minRetained||1)&&(pr.finishDay||c.day)<=s.stage.deadlineDay;
      if(!ok)return endStage(c,'失败',`整改项目未能同时满足质量、团队稳定与期限要求，${BOSS.name} 决定结束你的试用期。`);
      prepareRecoveryReview(c,people,pr);return;
    }
    prepareReview(c,people,pr);
  }

  function prepareRecoveryReview(c,people,pr){
    const s=c.spine,retained=people.filter(p=>p.state==='已入职').length;
    s.stage.review={pending:true,recoveryPassed:true,recoveryStage:s.stage.index,grade:'B',score:60,rewardSlots:0,chosen:[],breakdown:{quality:15,time:15,trust:0,rd:0,team:15,growth:15},projectName:pr.name,quality:pr.quality||0,late:0,retained,growth:0,bonusApplied:true,cashBonus:0};
    s.stage.status='待结算';s.justEnded=null;
    pushMsg(c,{from:'boss',kind:'broadcast',subject:'整改验收通过 · 待阶段推进',text:`整改项目「${pr.name}」已经通过。去项目页确认结算，随后进入下一阶段。`});
  }

  function prepareReview(c,people,pr){
    const s=c.spine,retained=people.filter(p=>p.state==='已入职').length;
    const avgMorale=retained?people.filter(p=>p.state==='已入职').reduce((n,p)=>n+(p.mindset?.morale??60),0)/retained:0;
    const left=people.filter(p=>p.state==='已离职'&&(p.leftDay||0)>=(s.stage.startDay||1)).length;
    const growth=(pr.growth||[]).reduce((n,g)=>n+Math.max(0,(g.after||0)-(g.before||0)),0);
    const late=Math.max(0,(pr.finishDay||c.day)-s.stage.deadlineDay);
    const breakdown={
      quality:Math.round(clamp((pr.quality||0)/100*25,0,25)),time:Math.max(0,20-late*5),
      trust:Math.round(clamp(s.boss.trust,0,100)*.15),rd:Math.round(clamp(s.rdRelation??60,0,100)*.10),
      team:Math.round(clamp(retained*5+avgMorale*.10-left*4,0,15)),growth:Math.round(clamp(growth*2,0,15))
    };
    const score=Object.values(breakdown).reduce((a,b)=>a+b,0);
    const meetsCore=(pr.quality||0)>=(s.stage.objective?.minQuality||0)&&retained>=(s.stage.objective?.minRetained||0);
    const grade=!meetsCore?'C':score>=85?'S':score>=72?'A':score>=60?'B':'C';
    s.stage.review={pending:true,score,grade,breakdown,rewardSlots:grade==='S'?2:grade==='A'?1:0,chosen:[],projectName:pr.name,
      quality:pr.quality||0,late,retained,growth,bonusApplied:false};
    s.stage.status='待结算';s.justEnded=null;
    pushMsg(c,{from:'boss',kind:'broadcast',subject:`阶段绩效结算 · ${grade} 级`,text:`主线「${pr.name}」已完成。综合绩效 ${score} 分，评级 ${grade}。去项目页完成阶段复盘，再决定下一阶段资源。`});
  }

  function applyReviewBonus(c,review){
    if(review.bonusApplied)return;
    const bonus=review.grade==='S'?3000:review.grade==='A'?1800:review.grade==='B'?800:0;
    const trust=review.grade==='S'?6:review.grade==='A'?3:0;
    c.cash+=bonus;applyDelta(c,trust,review.grade==='C'?6:-3,review.grade==='C'?-3:3);
    if(c.spine.stage.index===1&&review.grade==='S')c.player.rank='高级产品经理';
    else if(c.spine.stage.index===2&&review.grade==='S')c.player.rank='资深产品经理';
    else c.player.rank??='初级产品经理';
    review.rank=c.player.rank;
    review.cashBonus=bonus;review.bonusApplied=true;
  }

  function beginStage2(c,people){
    const pr=root.Project.startRequired(c,people,'main2'),next=stageSpec(2);
    next.name=`阶段二 · ${c.product?.name||'产品'} V1.0 正式上线`;
    next.productId=c.product?.id||pr.productId||null;
    next.startDay=c.day;next.deadlineDay=pr.dueDay;next.memberBaseline=memberBaseline(people);
    c.spine.stage=next;c.spine.warned={};c.spine.ended=null;c.spine.justEnded=null;
    pushMsg(c,{from:'boss',kind:'broadcast',subject:'阶段二启动 · V1.0 正式上线',text:`内测只是证明能做，现在要证明能上线。14 个工作日，把效果、安全和灰度闭环跑通。最低交付质量 72 分，团队至少保留 2 人。`});
  }

  function beginRecovery(c,people){
    const index=c.spine.stage.index,kind=index===2?'main2_recovery':'main_recovery';
    const pr=root.Project.startRequired(c,people,kind);
    c.spine.stage={index,name:`阶段${index===2?'二':'一'} · 绩效整改`,productId:c.product?.id||pr.productId||null,status:'进行中',startDay:c.day,deadlineDay:pr.dueDay,memberBaseline:memberBaseline(people),objective:{mainProjectKind:kind,minQuality:60,minRetained:index===2?2:1}};
    c.spine.warned={};c.spine.ended=null;c.spine.justEnded=null;c.spine.endedDetail=null;
    pushMsg(c,{from:'boss',kind:'alert',subject:'五个工作日整改期',text:'这次交付没有达到预期。我再给你五个工作日，把问题复盘清楚并完成核心修复。整改仍失败，我们就谈交接。'});
  }

  function chooseStageReward(c,people,rewardId){
    ensure(c,people);const s=c.spine,r=s.stage.review;
    if(!r?.pending)throw Error('当前没有待处理的阶段结算。');
    applyReviewBonus(c,r);
    if(r.rewardSlots>r.chosen.length){
      if(!STAGE_REWARDS[rewardId])throw Error('请选择一项阶段资源。');
      if(r.chosen.includes(rewardId))throw Error('这项资源已经领取。');
      r.chosen.push(rewardId);
      if(rewardId==='budget')c.dailyCap+=100;
      if(rewardId==='energy'){c.workEfficiency=1.1;}
      if(rewardId==='delivery')c.nextMainEffortMul=.9;
      if(r.chosen.length<r.rewardSlots)return {done:false,remaining:r.rewardSlots-r.chosen.length};
    }
    // 阶段一的成果必须先被转化成明确的产品判断，才能开始 V1.0；
    // 否则“上线数据”只是一张没有后果的成绩单。
    if(s.stage.index===1&&c.product?.latestLaunch&&!c.product.iteration){
      return {done:false,requiresIteration:true};
    }
    r.pending=false;
    if(r.recoveryPassed){
      if(r.recoveryStage===1){beginStage2(c,people);return {done:true,next:'stage2'};}
      s.stage.status='达成';s.ended='达成';s.justEnded='达成';
      pushMsg(c,{from:'boss',kind:'broadcast',subject:'V1.0 整改通过 · 当前版本通关',text:'整改结果通过，V1.0 已完成上线。当前版本主线已结束，你可以继续经营团队和挑战支线项目。'});
      return {done:true,next:'sandbox'};
    }
    if(r.grade==='C'){beginRecovery(c,people);return {done:true,next:'recovery'};}
    if(s.stage.index===1){beginStage2(c,people);return {done:true,next:'stage2'};}
    s.stage.status='达成';s.ended='达成';s.justEnded='达成';
    pushMsg(c,{from:'boss',kind:'broadcast',subject:'V1.0 上线 · 当前版本通关',text:`V1.0 已上线，阶段评级 ${r.grade}。当前版本主线已完成，你可以继续经营团队和挑战支线项目。`});
    return {done:true,next:'sandbox'};
  }

  function endStage(c, result, detail) {
    const s = c.spine;
    if (s.ended) return;
    s.ended = result; s.justEnded = result; s.stage.status = result;
    if (result === '达成') {
      const lines = applyDelta(c, 20, -30, 15);
      s.boss.mood = moodOf(s.boss.trust);
      pushMsg(c, {
        from: 'boss', kind: 'broadcast', subject: '阶段目标达成 · 交付颗粒度我认',
        text: `漂亮！这个「交付颗粒度」和「团队稳定性」我都看在眼里。${detail} 下阶段我们聊个更大的盘子。`
      });
      s.endedDetail = detail;
      return ['🎉 阶段目标达成！', ...lines];
    } else {
      const lines = applyDelta(c, -15, 20, -20);
      s.boss.mood = '动怒';
      pushMsg(c, {
        from: 'boss', kind: 'alert', subject: '阶段结算 · 未达标',
        text: `【阶段结算 · 未达标】${detail} 我们 1v1 聊一下你的「去留」问题吧。`
      });
      s.endedDetail = detail;
      return ['⛔ 阶段目标失败。', ...lines];
    }
  }

  // 玩家回复 decision
  function resolveDecision(c, msgId, optIndex) {
    ensure(c);
    const s = c.spine;
    const msg = s.messages.find(m => m.id === Number(msgId));
    if (!msg || msg.kind !== 'decision' || msg.resolved !== null) throw Error('这条消息没有待回复的选项。');
    const opt = msg.options[optIndex];
    if (!opt) throw Error('无效选项。');
    root.Tasks?.validateMeeting(c,msg,opt);
    const before = { trust: s.boss.trust, pressure: s.pressure, wellbeing: s.wellbeing };
    msg.resolved = optIndex; msg.read = true;
    const lines = applyDelta(c, opt.trust || 0, opt.pressure || 0, opt.wellbeing || 0);
    // 记录 clamp 后实际变化值，内嵌气泡下方持久化可回溯（盲选，不预显）
    msg.result = { trust: Math.round(s.boss.trust - before.trust), pressure: Math.round(s.pressure - before.pressure), wellbeing: Math.round(s.wellbeing - before.wellbeing), reply: opt.reply };
    if(msg.from==='boss')root.Tasks?.record(c,'bossReplies',msg.id);
    if(msg.taskMeeting==='comparison')root.Tasks?.record(c,'comparisonReplies',msg.id);
    root.Tasks?.meetingResolved(c,msg,opt);
    s.boss.mood = moodOf(s.boss.trust);
    pushMsg(c, {
      from: 'boss', kind: 'broadcast',
      subject: `回复：${msg.subject || '你的汇报'}`,
      text: opt.reply
    });
    return [`你回复了 ${BOSS.name}：「${opt.label}」`, ...lines];
  }

  // 不传 id 时全部标已读；传 id 只标该条（收件箱逐封阅读）
  function markRead(c, id) {
    ensure(c);
    const target = id === undefined || id === null ? null : Number(id);
    c.spine.messages.forEach(m => { if (target === null || m.id === target) m.read = true; });
  }
  function unread(c) { return c && c.spine ? c.spine.messages.filter(m => !m.read).length : 0; }
  // 紧急事项与“未读”分离：玩家读过但尚未回复的 decision 仍然必须处理。
  function pendingDecisions(c) {
    return c && c.spine
      ? c.spine.messages.filter(m => m.kind === 'decision' && m.resolved === null)
      : [];
  }

  // —— 每日结算 ——
  // —— 新增钩子：P0 消息扩充 ——
  // A2：发出 Offer 当天通知（次日对方才回复，这里只是"已发出"的回执）
  function onOfferSent(c, p) {
    if (!c.spine) return;
    ensure(c);
    const msg=pushMsg(c, {
      from: 'hr', kind: 'note', subject: `已向 ${p.name} 发出 Offer · 日薪 ¥${p.offer?.salary || '?'}`,
      text: p.offer?.onboarding?`首次招聘 Offer 已确认，日薪 ¥${p.offer.salary}。林悦已协助当天确认入职，招聘引导中已展示此结果。`:`Offer 已发出，对方会在下一个工作日内回复接受、议价或拒绝。你可以继续推进其他工作，有结果我会通知你。`
    });
    if(p.offer?.onboarding)msg.read=true;
  }
  // A3a：Offer 被接受
  function onOfferAccepted(c, p) {
    if (!c.spine) return;
    ensure(c);
    const msg=pushMsg(c, {
      from: 'hr', kind: 'note', subject: `${p.name} 已接受 Offer`,
      text: p.offer?.onboarding?`${p.name} 接受了你的 Offer，在首次招聘引导中完成当天入职，日薪 ¥${p.offer.salary}。接下来请分配任务并进行新人入职谈话。`:`${p.name} 接受了你的 Offer，将于第 ${p.offer?.joinDay || '?'} 个工作日入职。日薪 ¥${p.offer?.salary || '?'}。入职前你可以继续安排其他事务。`
    });
    if(p.offer?.onboarding)msg.read=true;
  }
  // A3b：Offer 被拒绝
  function onOfferRejected(c, p, reason) {
    if (!c.spine) return;
    ensure(c);
    pushMsg(c, {
      from: 'hr', kind: 'alert', subject: `${p.name} 拒绝了 Offer`,
      text: `${p.name} 拒绝了 Offer。${reason || '对方选择了其他机会。'} 招聘流程需要重新启动，你可以从候选人列表重新发起面试。`
    });
  }
  // A3c：候选人发起议价
  function onOfferCounter(c, p) {
    if (!c.spine) return;
    ensure(c);
    pushMsg(c, {
      from: 'hr', kind: 'alert', subject: `${p.name} 希望调整日薪至 ¥${p.offer?.counter || '?'}`,
      text: `${p.name} 觉得薪资与预期有差距，希望日薪调整至 ¥${p.offer?.counter || '?'}。你可以在第 ${p.offer?.expires || '?'} 天前回复——接受则扣款并推进入职，不回应则视为放弃。`
    });
  }
  // A1：实习生入职自我介绍（当天触发）+ B6：团队满 3 人时触发团队定位决策
  function onMemberJoined(c, p, people) {
    root.Tasks?.joined(c,p);
    if(Array.isArray(people))root.Office?.seatNewMember(c,people,p);
    if (!c.spine) return;
    ensure(c);
    const intros = [
      `${p.name}：${p.school} ${p.major}，之前做过一些 ${p.role || '产品相关'} 的事。很高兴加入，请多指教。`,
      `${p.name}：你好！我是新来的 ${p.name}，${p.school} 毕业。上手可能需要一点时间，但我会尽快进入状态。`,
      `${p.name}：您好，我是 ${p.name}，以后负责 ${p.role || '产品执行'}。有什么安排尽管说，我先熟悉下项目。`
    ];
    const meeting=root.MemberWelcome?.invite(c,p);
    if(!meeting?.messageId){
      const invitation=pushMsg(c, {
        from: 'hr', kind: 'note', subject: `新人入职 · ${p.name}（${p.role || '实习生'}）`,
        text: `${p.name} 今天正式入职，日薪 ¥${p.offer?.salary || '?'}。\n\n${intros[p.id % intros.length]}\n\n已安排新人入职会议。请与新人聊聊成长方向和工作预期，你的回应会影响士气、忠诚与能力成长。`
      });
      invitation.memberMeetingId=p.id;
      if(meeting)meeting.messageId=invitation.id;
    }
    // B6：团队满 3 人时上级问定位（只触发一次）
    if (Array.isArray(people)) {
      const cnt = people.filter(x => x.state === '已入职').length;
      if (cnt >= 3) onTeamSize3(c, cnt);
    }
  }
  // A4：招聘渠道冷却恢复
  function onChannelReady(c, channelName) {
    if (!c.spine) return;
    ensure(c);
    pushMsg(c, {
      from: 'hr', kind: 'note', subject: `${channelName} 渠道已恢复可用`,
      text: `${channelName} 的冷却已结束，你现在可以再次发起招募了。`
    });
  }
  // A6：任务进入待验收（研发秦锋发的）
  function onTaskReview(c, pr, task) {
    if (!c.spine) return;
    ensure(c);
    attachProjectTarget(pushMsg(c, {
      from: 'rd', kind: 'alert', subject: `${pr.name} · ${task.name} 开发完成，等你验收`,
      text: `【${pr.name}】${task.name} 这块我做完了，质量你自己看。有空就验，别一直压着——我手上还有别的活。`
    }), pr, task);
  }
  // A5：接取支线（或主线）后，研发质疑 PRD
  function onProjectStarted(c, pr) {
    if (!c.spine) return;
    ensure(c);
    const spec = { main:'主线', feedback:'支线', metrics:'支线', automation:'支线' }[pr.kind] || '项目';
    pushMsg(c, {
      from: 'rd', kind: 'broadcast', subject: `需求评审 · ${pr.name} 的 PRD 我看了`,
      text: `你这个「${pr.name}」的 PRD 我扫了一遍。${spec}归${spec}，有几个点我想拍一下：\n\n一是验收标准太模糊——「可用」「体验流畅」这种词没法量化，回头返工扯皮算谁的？\n二是工期压缩得有点狠，你确定不给缓冲？\n\n我不是挑刺，是想提前把坑挖出来。你安排任务的时候把这些考虑进去。`
    });
  }
  // A7：任务待验收超 2 天催办
  function onTaskReviewOverdue(c, pr, task) {
    if (!c.spine) return;
    ensure(c);
    attachProjectTarget(pushMsg(c, {
      from: 'rd', kind: 'alert', subject: `${task.name} 压了两天了，还验不验？`,
      text: `【${pr.name}】${task.name} 还在待验收状态，都两天了。我这边新的需求排着队，你尽快给个结论——要不要返工你说话，不说话我就默认通过了。`
    }), pr, task);
  }
  // A8：成员首次摸鱼被抓
  function onMemberSlacking(c, p) {
    if (!c.spine) return;
    ensure(c);
    pushMsg(c, {
      from: 'rd', kind: 'broadcast', subject: `你那个 ${p.name} 最近产出有点飘`,
      text: `不说名字你也知道是谁。${p.name} 最近的产出我盯了一下，质量波动挺大，有时候一天出活挺多，有时候就跟「对齐颗粒度」去了。你要是忙不过来，我这边可以帮你叫一下，但团队管理说到底是你的事。`
    });
  }
  // A9：主线交付质量超 85，上级正反馈（稀缺）
  function onHighQualityDelivery(c, pr) {
    if (!c.spine) return;
    ensure(c);
    pushMsg(c, {
      from: 'boss', kind: 'broadcast', subject: `这次交付我看了，颗粒度不错`,
      text: `「${pr.name}」这次交付质量 ${pr.quality} 分——我向上汇报的时候专门拎出来讲了。「交付的确定性」就是这么一回事，你懂我意思。继续保持，下阶段的资源我替你争取。`
    });
  }
  // A10：防挂机——连续 3 天未结束当天（通过 day 增量检测触发）
  function onIdleAlert(c) {
    if (!c.spine) return;
    ensure(c);
    pushMsg(c, {
      from: 'boss', kind: 'alert', subject: `今天怎么没动静？进度同步一下`,
      text: `几天没见你结束当天了。要么你在憋大招，要么你请假了没人告诉我。不管是哪种，进度同步一下——我这边向上汇报可不能写「情况不明」。`
    });
  }
  // B3：主线首次进入待验收当天——上线口径确认（decision）
  function onMainFirstReview(c, pr) {
    if (!c.spine) return;
    ensure(c);
    if (c.spine.warned['b3_mainReview']) return; // 只问一次
    c.spine.warned['b3_mainReview'] = true;
    const msg=pushMsg(c, {
      from: 'boss', kind: 'decision', subject: `上线口径确认 · 先内测还是直接全量？`,
      text: `主线「${pr.name}」已经进入待验收了。上线口径我想提前跟你对齐——这次是先小范围灰度内测，还是直接全量铺开？你的判断是什么？`,
      options: [
        { label: '先内测 50 人，稳妥收集反馈', trust: 4, pressure: 3, wellbeing: 0, reply: '稳妥。这个「节奏感」我认。内测数据拉出来我们再拍全量时间。' },
        { label: '直接全量，抢时间窗口', trust: 2, pressure: -2, wellbeing: 2, reply: '激进。窗口期我懂，但翻车了锅你自己背——我不会替你扛这种「激进决策」的。' },
        { label: '先看看再说，不急着定', trust: -2, pressure: 2, wellbeing: -1, reply: '「先看看」……上线口径都拖，后面排期我还敢给你加东西吗？' }
      ]
    });
    attachProjectTarget(msg,pr,(pr.tasks||[]).find(t=>t.status==='待验收'));
  }
  // B4：成员因薪资过低主动提涨薪（decision）
  function onRaiseRequest(c, p) {
    if (!c.spine) return;
    ensure(c);
    const cur = (p.offer && p.offer.salary) || 0;
    const target = Math.min(600, Math.round(cur * 1.25));
    pushMsg(c, {
      from: 'hr', kind: 'decision', subject: `${p.name} 的调薪申请，你批吗？`,
      text: `${p.name} 通过我这边提了一份调薪申请：希望日薪从 ¥${cur} 调整到 ¥${target}。\n\n理由是近期承担的任务量超出原 Offer 约定范围，士气已经连续几天偏低了。你批的话扣一次性补发 ¥${(target - cur) * 2}，不批的话忠诚会继续往下走，你自己权衡。`,
      options: [
        { label: `批准调薪至 ¥${target}`, trust: 1, pressure: -3, wellbeing: 2, reply: `已处理：${p.name} 日薪 ¥${cur} → ¥${target}，一次性补发 ¥${(target - cur) * 2}。记得去团队页执行加薪操作。` },
        { label: '暂不批准，先观察一段', trust: 0, pressure: 2, wellbeing: -1, reply: '已记录你的决定。不过士气这块我提醒一句——再拖下去，离职风险会上来。' },
        { label: '直接拒绝，要求 HR 约谈', trust: -3, pressure: 3, wellbeing: -3, reply: '强硬。我会安排约谈，但这位的稳定性你自己留意，别到时候突然要走又措手不及。' }
      ]
    });
  }
  // B5：第一个支线完成时——技术债优先级（decision）
  function onFirstSideFinished(c, pr) {
    if (!c.spine) return;
    ensure(c);
    if (c.spine.warned['b5_sideTechDebt']) return;
    c.spine.warned['b5_sideTechDebt'] = true;
    pushMsg(c, {
      from: 'rd', kind: 'decision', subject: `下个迭代技术债处理优先级你排一下`,
      text: `「${pr.name}」交付了，不错。但这中间堆了一些技术债——重构、补测试、清日志——下个迭代你怎么排？\n\n我跟你说实话：你要是再不给技术债留口子，下次支线的开发效率我保不了。你自己定。`,
      options: [
        { label: '优先还债，下个支线效率 +10%', trust: 0, pressure: -2, wellbeing: 1, reply: '识货。技术债这东西积多了要命。下次排期我给你留 20% 的带宽。' },
        { label: '继续堆功能，债务先压着', trust: 1, pressure: 3, wellbeing: -1, reply: '行吧，你说了算。但丑话说前头——下次支线开发效率会掉 10%，到时候别怪我没提醒。' },
        { label: '折中：50/50 分配', trust: 0, pressure: 0, wellbeing: 0, reply: '折中方案。也能接受，但别每次都折中——折中多了等于没排。' }
      ]
    });
  }
  // B6：团队满 3 人——团队定位（decision）
  function onTeamSize3(c, count) {
    if (!c.spine) return;
    ensure(c);
    if (c.spine.warned['b6_teamPos']) return;
    c.spine.warned['b6_teamPos'] = true;
    pushMsg(c, {
      from: 'boss', kind: 'decision', subject: `你这个 team 的定位，偏交付还是偏探索？`,
      text: `团队到 ${count} 人了，我想跟你对齐一下 team 的定位——是偏「交付型」（确定性高、出活稳）还是偏「探索型」（能扛不确定性、敢试新方向）？\n\n这决定下阶段我给你派的活儿类型。说实话比拍。`,
      options: [
        { label: '偏交付：出活稳、确定性优先', trust: 2, pressure: -2, wellbeing: 0, reply: '稳。下阶段我给你派确定性高的项目，你把交付颗粒度做扎实就行。' },
        { label: '偏探索：敢试错、承担不确定性', trust: 3, pressure: 3, wellbeing: 2, reply: '有胆。探索型我给你派的风险项目多一些——做成了我替你向上要资源，做黄了你跟我交代。' },
        { label: '混合：看项目灵活调配', trust: 1, pressure: 1, wellbeing: 1, reply: '务实。不过别什么都灵活——灵活多了等于没定位，团队会迷失。' }
      ]
    });
  }

  // 研发评审的即时反馈：跨团队关系独立记录，同时影响上级信任、压力与幸福感。
  function onBattleResult(c, result) {
    ensure(c);
    const s = c.spine, d = result.delta || {};
    const before = s.rdRelation;
    s.rdRelation = clamp(before + (d.relation || 0), 0, 100);
    const changes = applyDelta(c, d.trust || 0, d.pressure || 0, -(Math.max(0, d.pressure || 0) > 4 ? 2 : 0));
    const tone = result.level === '说服'
      ? '这个方案有依据，我让团队按这个口径往下拆。'
      : result.level === '折中'
        ? '能往下走，但风险项先挂出来，别到联调再补课。'
        : '我先保留意见。既然你要推，后续新增的工作量要算进排期。';
    pushMsg(c, {
      from: 'rd', kind: 'broadcast', subject: `研发评审 · ${result.title}：${result.level}`,
      text: `${tone}\n\n你的回应：${result.strategy}\n${result.helperName === '未带成员' ? '本轮由你独立参会。' : `${result.helperName} 一同参会并提供了支持。`}\n研发协作 ${Math.round(before)} → ${Math.round(s.rdRelation)}${changes.length ? `\n${changes.join('；')}` : ''}`
    });
  }

  function tick(c, people) {
    ensure(c, people);
    const s = c.spine, lines = [];
    if (s.ended) { s.justEnded = null; return lines; }  // 结局已定，冻结

    const main = mainProject(c);
    const daysLeft = s.stage.deadlineDay - c.day;
    const overdue = main && !main.settled && c.day > s.stage.deadlineDay;

    if(overdue&&root.Project?.catalog?.[s.stage.objective?.mainProjectKind]?.recovery){
      const l=endStage(c,'失败',`五个工作日整改期已结束，核心问题仍未完成验收。${BOSS.name}：「这次我没法再向上争取了。」`);
      lines.push(...(l||[]));
      return lines;
    }

    // 压力：deadline 逼近 / 逾期 累积，自然回落
    let dPressure = -3;
    if (!overdue && daysLeft <= 3 && daysLeft >= 0) dPressure += (4 - daysLeft) * 3;
    if (overdue) dPressure += 6;
    if (s.pressure >= 80) dPressure += 0; // 高压不再叠加自然回落
    s.pressure = clamp(s.pressure + dPressure, 0, 100);

    // 幸福感向 (100-压力) 靠拢
    s.wellbeing = clamp(s.wellbeing + ((100 - s.pressure) - s.wellbeing) * 0.06, 0, 100);
    if (s.pressure >= 85) s.wellbeing = clamp(s.wellbeing - 3, 0, 100);

    // 逾期持续侵蚀信任
    if (overdue) {
      const t = applyDelta(c, -2, 0, 0);
      lines.push(`主线已逾期（期限第 ${s.stage.deadlineDay} 天）。${BOSS.name}：「这个 deadline 我们得重新拉通预期。」${t.length ? '（' + t.join('；') + '）' : ''}`);
    }

    // 严重逾期仍未结项 → 阶段判负（给 5 个工作日补救窗口，与"逾期仍须交付"的项目规则留出缓冲）
    if (overdue && c.day > s.stage.deadlineDay + 5) {
      const l = endStage(c, '失败', `主线严重逾期：期限第 ${s.stage.deadlineDay} 天，已超 ${c.day - s.stage.deadlineDay} 天仍未结项。${BOSS.name}：「这个盘子我先交给别人了。」`);
      lines.push(...(l || []));
      return lines;
    }

    // deadline 预警（每个节点只播一次）
    for (const d of [5, 3, 1]) {
      if (daysLeft === d && !s.warned['d' + d] && main && !main.settled) {
        s.warned['d' + d] = true;
        pushMsg(c, {
          from: 'boss', kind: 'alert', subject: `Deadline 预警 · 还剩 ${d} 个工作日`,
          text: d === 1
            ? `最后 1 个工作日。主线还没结项的话，明天我就得向上汇报「延期」了。你自己掂量。`
            : `距离阶段期限还有 ${d} 个工作日，主线进度同步一下？别让「风险」到最后才暴露。`
        });
        lines.push(`${BOSS.title}提醒你：距阶段期限还有 ${d} 个工作日。`);
      }
    }

    // 周会同步（decision，每 CHECKIN_EVERY 天一次）
    if (c.day > 1 && c.day % CHECKIN_EVERY === 0 && main && !main.settled) {
      const prog = Math.round((main.tasks.filter(t => t.status === '已验收').length / main.tasks.length) * 100);
      pushMsg(c, {
        from: 'boss', kind: 'decision', subject: `周会 1v1 · 主线验收 ${prog}%`,
        text: `周会 1v1：主线验收进度 ${prog}%。这阶段你怎么看？`,
        options: [
          { label: '如实汇报风险与堵点', trust: 3, pressure: 4, wellbeing: -1, reply: '风险前置同步，这个「确定性」我认。堵点我来帮你拉资源。' },
          { label: '报喜不报忧，说一切顺利', trust: 2, pressure: -2, wellbeing: 1, reply: '顺利就好。不过丑话说前头——要是最后翻车，这个「信息差」你自己扛。' },
          { label: '敷衍：在推进了，细节回头说', trust: -3, pressure: 0, wellbeing: 0, reply: '「回头说」…我这个周会是想听到「颗粒度」的，不是听你打太极。' }
        ]
      });
    }

    // 高压施压
    if (s.pressure >= 80 && !s.warned['p' + c.day]) {
      s.warned['p' + c.day] = true;
      pushMsg(c, {
        from: 'boss', kind: 'broadcast', subject: '随便关心一下你的状态',
        text: `看你最近状态挺「饱和」的。不是催你——但结果我得向上交代，你懂我意思吧？`
      });
    }

    // 信任崩盘 → 失败
    if (s.boss.trust <= FIRED_TRUST) {
      const l = endStage(c, '失败', `上级信任跌至 ${Math.round(s.boss.trust)}（≤${FIRED_TRUST}）。${BOSS.name}：「试用期到此为止，我们谈下交接吧。」`);
      lines.push(...(l || []));
    }

    s.boss.mood = moodOf(s.boss.trust);
    return lines;
  }

  function summary(c) {
    if (!c || !c.spine) return null;
    const s = c.spine;
    return {
      boss: s.boss, trust: s.boss.trust, mood: s.boss.mood,
      pressure: s.pressure, wellbeing: s.wellbeing,
      stage: s.stage, ended: s.ended, unread: unread(c), urgent: pendingDecisions(c).length,
      atmosphere: s.pressure < 40 ? '晴' : s.pressure < 70 ? '阴' : '暴雨'
    };
  }

  // ==================== 数据运营面板联动钩子 ====================

  // 里程碑达成 → 上级反馈
  function onMilestone(c, milestone) {
    if (!c.spine) return;
    ensure(c);
    const name = c.product?.name || '产品';
    if (milestone.tier >= 3) {
      // 大里程碑：热烈反馈
      pushMsg(c, {
        from: 'boss', kind: 'broadcast',
        subject: `${name} ${milestone.label}`,
        text: `${milestone.label}——这个「产品市场匹配」的信号我看到了。我去跟 VP 说，看看能不能给你们加点资源。继续保持。`
      });
      applyDelta(c, 5, -5, 10);
    } else if (milestone.tier === 2) {
      // 中里程碑：正向肯定
      pushMsg(c, {
        from: 'boss', kind: 'broadcast',
        subject: `${name} ${milestone.label}`,
        text: `数据不错，用户在涨。这说明你之前的产品判断基本到位。盯好留存，别让增长变成虚荣指标。`
      });
      applyDelta(c, 3, 0, 5);
    } else {
      // 小里程碑：简单认可
      pushMsg(c, {
        from: 'boss', kind: 'note',
        subject: `${name} 数据更新 · ${milestone.label}`,
        text: `${milestone.label}，起步阶段的数据符合预期。继续跑，我们看下一个节点。`
      });
      applyDelta(c, 1, 0, 2);
    }
  }

  // 数据异常 → 上级追问 / 预警
  function onDataAnomaly(c, type, detail) {
    if (!c.spine) return;
    ensure(c);
    const name = c.product?.name || '产品';
    if (type === 'dau_decline') {
      pushMsg(c, {
        from: 'boss', kind: 'decision',
        subject: `${name} 日活连续下滑`,
        text: `${name} 的 DAU 连续 3 天下滑，你怎么看这个趋势？`,
        options: [
          { label: '如实分析：近期没有新功能上线，用户新鲜感消退',
            trust: 3, pressure: 3, wellbeing: 0,
            reply: '能看到问题就好。那抓紧做用户回访，下周给我个优化方案。' },
          { label: '报喜不报忧：正常波动，下周数据会回来',
            trust: -2, pressure: -3, wellbeing: 2,
            reply: '行，那我先信你一次。下周数据我会重点看。' },
          { label: '归因外部：可能是市场环境变化',
            trust: -4, pressure: -2, wellbeing: 0,
            reply: '嗯……市场环境是一方面。但留存是产品的事，你心里有数。' }
        ]
      });
    } else if (type === 'backlash') {
      pushMsg(c, {
        from: 'boss', kind: 'alert',
        subject: '用户负面舆情预警',
        text: `有用户在社交媒体反馈 ${name} 的问题并引发讨论。关注一下，别让它发酵。`
      });
      applyDelta(c, -3, 5, -3);
    }
  }

  // 爆款好评事件 → 上级正反馈
  function onViralEvent(c) {
    if (!c.spine) return;
    ensure(c);
    const name = c.product?.name || '产品';
    pushMsg(c, {
      from: 'boss', kind: 'broadcast',
      subject: `${name} 被用户自发安利了`,
      text: '有用户在社交媒体推荐了你的产品，自然流量突增。这个「口碑效应」继续保持——好产品自己会说话。'
    });
    applyDelta(c, 2, 0, 5);
  }

  root.Spine = { BOSS, HR, RD, SENDERS, STAGE_REWARDS, senderOf, ensure, init, onboard, startProductCycle, tick, onMemberLeft, onMainFinished, chooseStageReward, resolveDecision, markRead, unread, pendingDecisions, summary, endStage, START_TRUST, PRAISE_TRUST, CRISIS_TRUST, FIRED_TRUST,
    onOfferSent, onOfferAccepted, onOfferRejected, onOfferCounter, onMemberJoined, onChannelReady, onTaskReview,
    onProjectStarted, onTaskReviewOverdue, onMemberSlacking, onHighQualityDelivery, onIdleAlert,
    onMainFirstReview, onRaiseRequest, onFirstSideFinished, onTeamSize3, onBattleResult,
    onMilestone, onDataAnomaly, onViralEvent, pushMsg };
})(typeof window !== 'undefined' ? window : globalThis);
