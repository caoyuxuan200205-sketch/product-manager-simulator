/* 产品经理模拟器 · 数据运营面板引擎 v1.0.1
 * 产品上线后，每个工作日模拟用户增长、DAU、留存与满意度；
 * 生成用户声音流与增长里程碑，驱动上级反馈闭环。
 * 挂点：Career.next 末尾（与 Spine.tick 并列）。
 */
(function(root){
  'use strict';

  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));

  /* 确定性随机：同一天产出相同结果，保证存档/读档一致 */
  function seededRandom(seed){
    const x=Math.sin(seed*9301+49297)*49271;
    return x-Math.floor(x);
  }

  /* ==================== 里程碑定义 ==================== */
  /* v0.7.1 扩容：原 8 项保留，追加 9 项高阶（tier 3-6）。
   * tier 分值见 Prestige.MILESTONE_POINTS：{1:1,2:2,3:4,4:8,5:15,6:25}
   * revenue 字段兜底为 totalRevenue || revenue || 0，避免旧存档字段名差异。 */
  const MILESTONES=[
    {id:'users_100',  check:r=>r.totalUsers>=100,   label:'累计用户突破 100',   tier:1},
    {id:'users_500',  check:r=>r.totalUsers>=500,   label:'累计用户突破 500',   tier:2},
    {id:'users_1000', check:r=>r.totalUsers>=1000,  label:'用户突破 1,000！',   tier:3},
    {id:'users_5000', check:r=>r.totalUsers>=5000,  label:'用户突破 5,000！',   tier:4},
    {id:'users_10000', check:r=>r.totalUsers>=10000, label:'用户突破 10,000！', tier:4},
    {id:'users_50000', check:r=>r.totalUsers>=50000, label:'用户突破 50,000！', tier:5},
    {id:'users_200000',check:r=>r.totalUsers>=200000,label:'用户突破 200,000！',tier:6},
    {id:'dau_50',     check:r=>r.dau>=50,           label:'DAU 突破 50',       tier:1},
    {id:'dau_100',    check:r=>r.dau>=100,          label:'DAU 突破 100',      tier:2},
    {id:'dau_500',    check:r=>r.dau>=500,          label:'DAU 突破 500',      tier:3},
    {id:'dau_1000',   check:r=>r.dau>=1000,         label:'DAU 突破 1,000！',  tier:4},
    {id:'dau_5000',   check:r=>r.dau>=5000,         label:'DAU 突破 5,000！',  tier:5},
    {id:'sat_80',     check:r=>r.satisfaction>=80,  label:'用户满意度突破 80',  tier:2},
    {id:'sat_90',     check:r=>r.satisfaction>=90,  label:'用户满意度突破 90',  tier:3},
    {id:'sat_95',     check:r=>r.satisfaction>=95,  label:'用户满意度突破 95',  tier:4},
    {id:'revenue_1m', check:r=>(r.totalRevenue||r.revenue||0)>=1e6,  label:'累计营收破百万', tier:5},
    {id:'revenue_10m',check:r=>(r.totalRevenue||r.revenue||0)>=1e7,  label:'累计营收破千万', tier:6}
  ];

  /* ==================== 用户声音池 ==================== */
  const VOICE_POOL={
    positive:[
      '用了一周，工作效率明显提升了。',
      '推荐给了同事，大家都觉得不错。',
      '终于有一个能真正解决问题的工具了。',
      '界面简洁，上手很快，点赞。',
      '比之前用的工具好多了，希望继续迭代。',
      '核心功能很扎实，细节也在变好。',
      '每天都在用，已经离不开了。',
      '帮我省了大量重复劳动，感谢团队。'
    ],
    neutral:[
      '功能不多，但核心流程确实解决了问题。',
      '基本满足需求，期待后续更新。',
      '有些操作路径可以再优化一下。',
      '整体还行，偶尔有点小卡顿。',
      '能用，但还不够惊艳。',
      '主流程 OK，边界场景还需要打磨。'
    ],
    negative:[
      '偶尔会给出不够准确的结果，需要人工确认。',
      '加载有点慢，高频使用有些影响体验。',
      '遇到了一个 bug，已经反馈。',
      '功能太少了，期望能覆盖更多场景。',
      '结果不太可靠，还不敢完全信任。',
      '交互有点反直觉，找功能要花时间。'
    ]
  };

  /* 品类语料会与通用池合并；同一套数据模型也能说出对应产品的用户语言。 */
  const CATEGORY_VOICES={
    work:{
      positive:['会议结束就能拿到行动项，终于不用手抄了。','客户资料和下一步跟进都串起来了，销售同事愿意天天用。'],
      neutral:['和现有工作流基本接上了，但权限配置还可以更直观。','核心流程省时间，复杂表格场景仍要人工处理。'],
      negative:['导出的字段和公司模板对不上，还得重新整理。','多人协作时偶尔会覆盖备注，影响跟进。']
    },
    guide:{
      positive:['讲解会跟着我的兴趣变化，逛展不再只是看说明牌。','路线和展品故事结合得很好，孩子也能听懂。'],
      neutral:['热门展品的讲解很丰富，冷门展区内容还比较薄。','定位基本准确，人多的时候偶尔会跳到隔壁展厅。'],
      negative:['有一段展品年代讲错了，让我不太敢继续相信。','现场网络不好时讲解经常中断。']
    },
    game:{
      positive:['NPC 真的记得我之前的选择，剧情代入感很强。','复盘建议很具体，下一局马上就能试。'],
      neutral:['互动挺新鲜，但玩久了还是会看到重复回答。','有些建议有用，有些不太符合当前版本。'],
      negative:['角色前后设定对不上，一下就出戏了。','关键对局里提示延迟，反而影响操作。']
    },
    social:{
      positive:['推荐的话题很自然，第一次进群也不尴尬。','它记得我们的聊天脉络，陪伴感比预期真实。'],
      neutral:['匹配的人还不错，但推荐理由可以说得更清楚。','日常聊天挺顺，涉及复杂情绪时回应有些模板化。'],
      negative:['边界提醒不够明确，有几次回复让我不舒服。','推荐内容越来越同质，认识不到新的人。']
    },
    video:{
      positive:['从选题到初稿快了很多，留给剪辑的时间更多了。','长视频重点抓得准，找信息不用反复拖进度条。'],
      neutral:['初稿结构能用，但表达风格还需要自己调整。','摘要比较完整，时间点偶尔差几秒。'],
      negative:['生成内容有明显事实错误，发布前必须逐句核对。','镜头建议太套路，成片看起来都一个样。']
    },
    service:{
      positive:['常见问题一次就解决了，客服不用来回追问。','质检提醒很及时，能直接看到需要改哪句话。'],
      neutral:['标准问题处理得不错，特殊售后还是要转人工。','预警方向基本准确，但优先级还需要运营判断。'],
      negative:['把紧急问题判成了普通咨询，差点耽误处理。','转人工之后还要重复描述一遍，体验很割裂。']
    }
  };

  const AUDIENCE_VOICES={
    sales:'一线销售',creator:'内容创作者',operator:'运营同学',young:'职场用户',
    visitor:'现场游客',gamer:'核心玩家',social_user:'社交用户',video_user:'视频用户'
  };

  const VIRAL_VOICES=[
    '🔥 有用户在社交媒体安利了产品，引发关注！',
    '🔥 一位行业博主自发推荐了产品，评论区热度飙升！',
    '🔥 用户自发写了使用心得分享到社区，带来新流量！'
  ];
  const BACKLASH_VOICES=[
    '⚠️ 一条关于产品的负面帖子引发了讨论。',
    '⚠️ 有用户在社交媒体吐槽产品体验，引起跟帖。',
    '⚠️ 社区出现了一波负面反馈讨论。'
  ];

  /* ==================== 幂等初始化 ==================== */
  function ensure(c){
    if(!c||!c.product)return;
    c.product.dailyStats??=[];
    c.product.milestones??={};
    c.product.voices??=[];
    c.product.voiceEvents??=[];
    c.product.analyticsNewBadge??=!!c.product.latestLaunch;
    // 旧档 backfill
    if(c.product.latestLaunch&&!c.product.dailyStats.length){
      backfill(c);
    }
  }

  /* ==================== 旧档补算 ==================== */
  function backfill(c){
    const launch=c.product.latestLaunch;
    if(!launch)return;
    const savedDay=c.day;
    // 从上线次日到当前前一天补算
    for(let d=launch.day+1;d<savedDay;d++){
      const fakeC={day:d,product:c.product};
      const record=tickDay(fakeC,launch);
      if(!record)continue;
      checkMilestones(fakeC,record,false);
      generateVoice(fakeC,record);
      checkVoiceEvent(fakeC,record,false);
      const stats=c.product.dailyStats;
      const prev=stats.length>=2?stats[stats.length-2]:null;
      c.product.latestBrief={day:d,text:dailyBrief(fakeC,record,prev)};
    }
  }

  /* ==================== 单日数据推算核心 ==================== */
  function tickDay(c,launch){
    const stats=c.product.dailyStats;
    const daysSinceLaunch=c.day-launch.day;
    if(daysSinceLaunch<=0)return null;
    // 幂等：当天已推过就跳过
    if(stats.length&&stats[stats.length-1].day>=c.day)return null;

    const prev=stats.length
      ? stats[stats.length-1]
      : {totalUsers:launch.users,dau:Math.max(1,Math.ceil(launch.users*launch.retention/100*0.6)),newUsers:0};

    // --- 日新增用户 ---
    const baseDaily=Math.ceil(launch.users*launch.activation/100*(0.08+launch.satisfaction/100*0.06));
    const wordOfMouth=1+Math.max(0,(launch.satisfaction-60))/100*0.5;
    const decay=Math.max(0.15,1-daysSinceLaunch*0.018);
    const noise=1+(seededRandom(c.day)-0.5)*0.2;

    // 偶发事件影响
    let newUserMul=1;
    let dauPenalty=1;
    const events=c.product.voiceEvents||[];
    for(const ev of events){
      // 事件在当日数据结算后生成，因此影响接下来的两个工作日。
      if(ev.type==='viral'&&c.day>ev.startDay&&c.day<=ev.startDay+2)newUserMul=1.5;
      if(ev.type==='backlash'&&c.day>ev.startDay&&c.day<=ev.startDay+2)dauPenalty=0.85;
    }

    const newUsers=Math.max(1,Math.ceil(baseDaily*wordOfMouth*decay*noise*newUserMul));
    // V1.0 等再次上线时，以新上线报告的用户基数兜底，避免继续沿用较小的 MVP 基数。
    const startingUsers=Math.max(prev.totalUsers,launch.users||0);
    const totalUsers=startingUsers+newUsers;

    // --- DAU ---
    const dauBase=totalUsers*launch.retention/100*(0.3+launch.satisfaction/100*0.4);
    const dauFluctuation=1+(seededRandom(c.day+1000)-0.5)*0.15;
    const dau=Math.max(1,Math.ceil(dauBase*dauFluctuation*dauPenalty));

    // --- 留存与满意度日波动 ---
    const retention7d=clamp(launch.retention+Math.round((seededRandom(c.day+2000)-0.5)*6),5,95);
    const satisfaction=clamp(launch.satisfaction+Math.round((seededRandom(c.day+3000)-0.5)*4),10,98);

    const record={day:c.day,daysSinceLaunch,newUsers,totalUsers,dau,retention7d,satisfaction,launchDay:launch.day,version:launch.version};
    record.totalRevenue=c.product.monetization?.totalRevenue||0;
    stats.push(record);
    return record;
  }

  /* ==================== 每日结算主入口 ==================== */
  function tickProduct(c){
    if(!c||!c.product?.latestLaunch)return[];
    ensure(c);
    const launch=c.product.latestLaunch;
    const record=tickDay(c,launch);
    if(!record)return[];

    const stats=c.product.dailyStats;
    const prev=stats.length>=2?stats[stats.length-2]:null;
    const lines=[];

    // 里程碑
    const mlLines=checkMilestones(c,record);
    lines.push(...mlLines);

    // 用户声音
    generateVoice(c,record);

    // 偶发事件（8% 概率）
    checkVoiceEvent(c,record,true);

    // DAU 异常检测
    checkAnomalies(c);

    // 今日简报
    const brief=dailyBrief(c,record,prev);
    c.product.latestBrief={day:c.day,text:brief};
    lines.push(brief);

    return lines;
  }

  // 所有已上线产品都持续产生运营数据；c.product 只代表当前正在推进的产品。
  function tick(c){
    if(!c)return[];
    const original=c.product;
    const launched=(c.products||[]).filter(p=>p?.latestLaunch);
    const targets=launched.length?launched:(original?.latestLaunch?[original]:[]);
    const lines=[];
    try{
      for(const product of targets){
        c.product=product;
        lines.push(...tickProduct(c));
      }
    }finally{
      c.product=original;
    }
    return lines;
  }

  /* ==================== 里程碑检测 ==================== */
  function checkMilestones(c,record,notify=true){
    const ms=c.product.milestones;
    const lines=[];
    for(const m of MILESTONES){
      if(ms[m.id])continue;
      if(m.check(record)){
        ms[m.id]={day:c.day,value:m.id.includes('users')?record.totalUsers:m.id.includes('dau')?record.dau:record.satisfaction};
        lines.push(`🏆 里程碑达成：${m.label}`);
        if(notify){
          root.Spine?.onMilestone?.(c,{...m,day:c.day,value:ms[m.id].value});
          const prestige=root.Prestige?.fromMilestone(c,c.product,{...m,day:c.day,value:ms[m.id].value});
          if(prestige?.applied&&prestige.amount)lines.push(prestige.line);
        }
      }
    }
    // 连续 3 天 DAU 增长
    if(!ms.streak_3){
      const stats=c.product.dailyStats;
      if(stats.length>=4){
        const last4=stats.slice(-4);
        if(last4[1].dau>last4[0].dau&&last4[2].dau>last4[1].dau&&last4[3].dau>last4[2].dau){
          ms.streak_3={day:c.day,value:record.dau};
          lines.push('🏆 里程碑达成：连续 3 天 DAU 增长');
          if(notify){
            const milestone={id:'streak_3',label:'连续 3 天 DAU 增长',tier:2,day:c.day,value:record.dau};
            root.Spine?.onMilestone?.(c,milestone);
            const prestige=root.Prestige?.fromMilestone(c,c.product,milestone);
            if(prestige?.applied&&prestige.amount)lines.push(prestige.line);
          }
        }
      }
    }
    return lines;
  }

  /* ==================== 用户声音流 ==================== */
  function generateVoice(c,record){
    const sat=record.satisfaction;
    const audienceId=c.product.audience?.id;
    const audienceLabel=AUDIENCE_VOICES[audienceId]||c.product.audience?.name||'';
    const roll=seededRandom(c.day+4000);
    let sentiment;
    if(sat>=75)      sentiment=roll<0.65?'positive':roll<0.90?'neutral':'negative';
    else if(sat>=60) sentiment=roll<0.35?'positive':roll<0.75?'neutral':'negative';
    else             sentiment=roll<0.15?'positive':roll<0.45?'neutral':'negative';

    const categoryId=c.product.category?.id;
    const pool=[...VOICE_POOL[sentiment],...(CATEGORY_VOICES[categoryId]?.[sentiment]||[])];
    const idx=Math.floor(seededRandom(c.day+4500)*pool.length);
    const text=audienceLabel?`${audienceLabel}：${pool[idx]}`:pool[idx];
    c.product.voices.push({day:c.day,text,sentiment,isEvent:false,audience:audienceLabel||undefined});

    // 40% 概率出第二条（不同 sentiment 分布）
    if(seededRandom(c.day+4800)>0.6){
      const roll2=seededRandom(c.day+4900);
      let s2;
      if(sat>=75)      s2=roll2<0.55?'positive':roll2<0.85?'neutral':'negative';
      else if(sat>=60) s2=roll2<0.30?'positive':roll2<0.70?'neutral':'negative';
      else             s2=roll2<0.10?'positive':roll2<0.40?'neutral':'negative';
      const pool2=[...VOICE_POOL[s2],...(CATEGORY_VOICES[categoryId]?.[s2]||[])];
      const idx2=Math.floor(seededRandom(c.day+5100)*pool2.length);
      // 避免重复
      if(pool2[idx2]!==pool[idx]){
        const text2=audienceLabel?`${audienceLabel}：${pool2[idx2]}`:pool2[idx2];
        c.product.voices.push({day:c.day,text:text2,sentiment:s2,isEvent:false,audience:audienceLabel||undefined});
      }
    }

    // 只保留最近 30 条
    if(c.product.voices.length>30)c.product.voices=c.product.voices.slice(-30);
  }

  /* ==================== 偶发事件 ==================== */
  function checkVoiceEvent(c,record,notify=true){
    const roll=seededRandom(c.day+5000);
    if(roll>=0.08)return;

    const events=c.product.voiceEvents;
    if(record.satisfaction>=65){
      // 爆款好评
      const text=VIRAL_VOICES[Math.floor(seededRandom(c.day+5200)*VIRAL_VOICES.length)];
      events.push({type:'viral',startDay:c.day,text});
      c.product.voices.push({day:c.day,text,sentiment:'positive',isEvent:true});
      if(notify)root.Spine?.onViralEvent?.(c);
    }else{
      // 差评风暴
      const text=BACKLASH_VOICES[Math.floor(seededRandom(c.day+5200)*BACKLASH_VOICES.length)];
      events.push({type:'backlash',startDay:c.day,text});
      c.product.voices.push({day:c.day,text,sentiment:'negative',isEvent:true});
      if(notify)root.Spine?.onDataAnomaly?.(c,'backlash','社交媒体出现负面讨论');
    }
    // 只保留最近 5 条事件
    if(events.length>5)c.product.voiceEvents=events.slice(-5);
  }

  /* ==================== DAU 异常检测 ==================== */
  function checkAnomalies(c){
    const stats=c.product.dailyStats;
    if(stats.length<4)return;
    const last4=stats.slice(-4);
    const declining=last4[1].dau<last4[0].dau&&last4[2].dau<last4[1].dau&&last4[3].dau<last4[2].dau;
    if(declining&&!c.product._dauDeclineNotified){
      c.product._dauDeclineNotified=true;
      root.Spine?.onDataAnomaly?.(c,'dau_decline','DAU 连续 3 天下滑');
    }else if(!declining){
      c.product._dauDeclineNotified=false;
    }
  }

  /* ==================== 今日简报 ==================== */
  function dailyBrief(c,record,prev){
    const name=c.product.name||'产品';
    let dauChange='';
    if(prev){
      const diff=record.dau-prev.dau;
      const pct=prev.dau?Math.round(Math.abs(diff)/prev.dau*100):0;
      if(diff>0)dauChange=`（↑${pct}%）`;
      else if(diff<0)dauChange=`（↓${pct}%）`;
      else dauChange='（持平）';
    }
    // 检查是否有新里程碑
    const ms=c.product.milestones;
    const todayMs=Object.values(ms).filter(m=>m.day===c.day);
    const msText=todayMs.length?` 🎉 今日达成 ${todayMs.length} 个里程碑！`:'';
    return `📊 ${name} 今日数据：新增 ${record.newUsers} 人，总用户 ${record.totalUsers}，DAU ${record.dau}${dauChange}。${msText}`;
  }

  /* ==================== 导出 ==================== */
  root.Analytics={ensure,tick,MILESTONES,seededRandom};
})(typeof window!=='undefined'?window:globalThis);
