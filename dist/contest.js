/* 产品经理模拟器 · 周报与月度评选引擎 v1.3.1
 * 乐趣闭环：日简报（Analytics）→ 周报（周一）→ 向光奖（15 日报名、月底开奖）。
 * v1.3.1（P5）：月末结算消息挂结构化 monthlyReport（运营/交付/信任/参评 + 每日序列 + 环比），
 *               ct.summaries 存档近 13 个月指标供下月战报做环比基线。
 * 挂点：Career.next 末尾（Contest.tick）、Career.load（ensure）。
 * 依赖：Spine.pushMsg（消息推送，软依赖）、Analytics 数据（dailyStats / voices / milestones，只读）、
 *       Prestige（声望档位联动对手强度与奖金上浮，软依赖，未加载时按 0 分新人档处理）。
 * 设计约定：
 *  - 工作日 → 真实日期换算与 Calendar.dateForDay 一致（本文件内置同款实现，避免加载顺序耦合）；
 *  - 对手分数用「月份+奖项+组别」字符串种子确定性生成，读档结果一致；
 *  - 对手分 = (玩家分 × 50% + 奖项绝对基线 × 50% × 种子抖动 ±15%) × 组别强度 × 声望强度。
 *    一半随玩家水平自适应（防前期不可达/后期通胀），一半是绝对值（当月经营好坏直接改变胜负）；
 *  - 声望联动（名利双收循环）：声望档位越高 → 对手阵容越强，但获奖奖金按档位上浮。
 *    声望档位在「报名时」锁定进 entry（prestigeAtEnroll，所见即所得），结算用锁定值；
 *    rivalsOf 保持纯函数：声望作为显式参数传入，结算后声望再涨不影响已锁定的对手阵容；
 *  - 评分口径全部来自真实游玩数据，不新增随机变量（除对手种子）。
 */
(function(root){
  'use strict';
  const pad=n=>String(n).padStart(2,'0');
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const monthOf=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}`;
  const fmtShort=d=>`${d.getMonth()+1}月${d.getDate()}日`;
  const WD=['周日','周一','周二','周三','周四','周五','周六'];
  const monthLabel=m=>{const [y,mm]=String(m).split('-');return `${y}年${+mm}月`;};
  const toLocale=n=>Number(n||0).toLocaleString('zh-CN');

  /* 字符串种子哈希 → [0,1)：同月同奖项结果确定，读档一致 */
  function hash01(str){
    let h=2166136261;
    for(let i=0;i<str.length;i++)h=Math.imul(h^str.charCodeAt(i),16777619);
    return ((h>>>0)%100000)/100000;
  }

  /* ==================== 配置 ==================== */
  const ENROLL_OPEN=15,ENROLL_CLOSE=20;
  /* 品牌命名：公司「向光科技」→ 内部月度评选总品牌「向光奖」；
   * 三项大奖沿光意象：晨曦（新用户如晨光初升）/ 回声（用户口碑的回响）/ 破晓（冲刺过夜迎来破晓）。 */
  const PROGRAM='向光奖';
  const AWARDS={
    growth:{id:'growth',icon:'sunrise',name:'晨曦奖',tag:'用户增长',metric:'当月新增用户 + 月末累计用户',metricShort:'晨曦'},
    reputation:{id:'reputation',icon:'echo',name:'回声奖',tag:'用户口碑',metric:'平均满意度 × 60% + 正面声音占比 × 40%',metricShort:'回声'},
    delivery:{id:'delivery',icon:'bolt',name:'破晓奖',tag:'交付冲刺',metric:'当月结项数 × 120 + 平均交付质量',metricShort:'破晓'}
  };
  const TIERS={
    rookie:{id:'rookie',name:'新锐组',mult:0.75,fee:0,prizes:[800,400,200],stars:'★'},
    advanced:{id:'advanced',name:'进阶组',mult:1.0,fee:500,prizes:[2500,1200,600],stars:'★★'},
    champion:{id:'champion',name:'卫冕组',mult:1.25,fee:2000,prizes:[6000,3000,1500],stars:'★★★'}
  };
  /* 对手分数公式 = (玩家分 × 50% + 绝对基线 × 50% × 种子抖动[0.85,1.15]) × 组别 mult。
   * 绝对基线 ≈ 该奖项「中位数表现」：玩家分达到基线时新锐稳赢、进阶五五开、卫冕需 1.5 基线才有胜负悬念。
   * 基线参考真实游玩量级：增长=月新增+累计（首月约 300–800）、口碑=满意度加权（上限 100）、交付=2 结项+85 质量 ≈ 325。 */
  const BASELINE={growth:800,reputation:75,delivery:320};
  const JITTER=[0.85,1.15];
  /* 声望联动档位（对齐 Prestige.RANKS 的十个 id）：对手更强 × 奖金上浮。
   * v0.7.1 扩到 10 档：档越高对手越强、奖金也越高，名利双收曲线延续到不朽图腾。
   * 数值平衡：翘楚档对手 +25%，教父 +35%，时代标志 +45%，传奇 +55%，名人堂 +70%，不朽 +85%。 */
  const PRESTIGE_MODS={
    nobody:{id:'nobody',rankLabel:'无名之辈',rivalMult:0.95,prizeBonus:0.00},
    newcomer:{id:'newcomer',rankLabel:'初露锋芒',rivalMult:1.00,prizeBonus:0.00},
    rising:{id:'rising',rankLabel:'行业新星',rivalMult:1.08,prizeBonus:0.10},
    star:{id:'star',rankLabel:'明星产品人',rivalMult:1.16,prizeBonus:0.20},
    leader:{id:'leader',rankLabel:'行业翘楚',rivalMult:1.25,prizeBonus:0.40},
    master:{id:'master',rankLabel:'领域教父',rivalMult:1.35,prizeBonus:0.60},
    icon:{id:'icon',rankLabel:'时代标志',rivalMult:1.45,prizeBonus:0.85},
    legend:{id:'legend',rankLabel:'传奇人物',rivalMult:1.55,prizeBonus:1.10},
    hall_of_fame:{id:'hall_of_fame',rankLabel:'名人堂',rivalMult:1.70,prizeBonus:1.50},
    immortal:{id:'immortal',rankLabel:'不朽图腾',rivalMult:1.85,prizeBonus:2.00}
  };
  /* 公司层次联动（对齐 InternPool.COMPANY_TIERS 三档）：
   *  - 大厂出品评委期待高 → 对手更强，但奖金也略高（评委觉得理所当然）
   *  - 初创被低估 → 对手稍弱，奖金有黑马溢价
   * 与 prestigeModOf 叠乘，形成"声望档 × 公司出身"的双维难度曲线。 */
  const COMPANY_RIVAL_MULT={startup:0.85,unicorn:1.00,bigtech:1.15};
  const COMPANY_PRIZE_BONUS={startup:0.20,unicorn:0.00,bigtech:0.10};
  /* 对手保底分：玩家当月躺平（0 分）时仍会输，避免空奖白拿 */
  const SCORE_FLOOR={growth:60,reputation:45,delivery:50};
  /* 对手名单与上届战绩报名后可见，本届分数开奖才揭晓（信息不对称） */
  const RIVAL_POOL=[
    {name:'张伟',company:'星潮互娱',title:'高级产品经理',pasts:['上届「晨曦」卫冕组冠军','上届「破晓」卫冕组亚军','上届「回声」进阶组冠军']},
    {name:'Lisa Lin',company:'FlowByte',title:'产品负责人',pasts:['上届「晨曦」卫冕组季军','首次参赛','上届「回声」进阶组亚军']},
    {name:'赵磊',company:'云杉数据',title:'增长负责人',pasts:['上届「破晓」新锐组冠军','上届「晨曦」进阶组季军','上届「回声」卫冕组八强']},
    {name:'陈曦',company:'暖光App',title:'资深产品经理',pasts:['上届「回声」新锐组冠军','首次参赛','上届「晨曦」进阶组冠军']},
    {name:'刘畅',company:'快轨出行',title:'产品组长',pasts:['上届「晨曦」进阶组冠军','上届「破晓」新锐组亚军','上届「回声」卫冕组八强']},
    {name:'大桥悟',company:'东澜软件',title:'产品经理',pasts:['首次参赛','上届「回声」新锐组季军','上届「破晓」进阶组亚军']},
    {name:'王芳',company:'蓝鲸电商',title:'运营产品经理',pasts:['上届「破晓」新锐组亚军','上届「晨曦」进阶组冠军','首次参赛']},
    {name:'李隼',company:'极芯智能',title:'产品架构师',pasts:['上届「回声」卫冕组亚军','上届「破晓」进阶组冠军','上届「晨曦」新锐组冠军']}
  ];

  /* ==================== 工具 ==================== */
  function start(c){return c.calendar?.startDate||'2026-04-13';}
  function dateOf(c,n){ // 与 Calendar.dateForDay 同口径
    const d=new Date(`${start(c)}T12:00:00`);
    let left=Math.max(1,Number(n)||1)-1;
    while(left>0){d.setDate(d.getDate()+1);const w=d.getDay();if(w!==0&&w!==6)left--;}
    return d;
  }
  function walk(c,upto){ // 1..upto 的工作日 → 真实日期映射（单遍推进）
    const cur=new Date(`${start(c)}T12:00:00`);
    const out=[];
    for(let d=1;d<=(Number(upto)||0);d++){
      out.push({day:d,date:new Date(cur),month:monthOf(cur)});
      do{cur.setDate(cur.getDate()+1);}while(cur.getDay()===0||cur.getDay()===6);
    }
    return out;
  }
  function launchedProducts(c){
    const list=[...(c.products||[]),c.product].filter(Boolean).filter(p=>p.latestLaunch);
    const seen=new Set(),out=[];
    for(const p of list){if(p.id==null)out.push(p);else if(!seen.has(p.id)){seen.add(p.id);out.push(p);}}
    return out;
  }
  function startMonth(c){return monthOf(new Date(`${start(c)}T12:00:00`));}
  function eligible(c,month){return String(month)>startMonth(c);} // 'YYYY-MM' 字符串比较

  /* ==================== 状态 ==================== */
  function ensure(c){
    if(!c)return null;
    const now=monthOf(dateOf(c,c.day||1));
    if(!c.contest){
      c.contest={weekly:{lastDay:0,trust:Math.round(c.spine?.boss?.trust??60)},current:{month:now,entries:{},notices:{}},history:[]};
    }
    const ct=c.contest;
    ct.weekly??={lastDay:0,trust:Math.round(c.spine?.boss?.trust??60)};
    ct.history??=[];
    // 注意：这里不做「跨月重置」。月份迁移必须由 monthlyTick → settle 完成（结算、开奖、发奖金），
    // 若在此处重置 current，会赶在 settle 之前把当月报名清掉（退款），开奖将永远不触发。
    if(!ct.current)ct.current={month:now,entries:{},notices:{}};
    ct.current.entries??={};ct.current.notices??={};
    return ct;
  }
  function statusOf(c){
    const ct=ensure(c);
    if(!ct)return 'ineligible';
    if(!eligible(c,ct.current.month))return 'ineligible';
    const dom=dateOf(c,c.day||1).getDate();
    if(dom<ENROLL_OPEN)return 'preview';
    if(dom<=ENROLL_CLOSE)return 'open';
    return 'pending';
  }

  /* ==================== 评分（口径全部来自真实数据） ==================== */
  function scoreOf(c,awardId,month,uptoDay){
    const days=walk(c,uptoDay).filter(x=>x.month===month);
    const daySet=new Set(days.map(x=>x.day));
    const lastDay=days.length?days[days.length-1].day:0;
    const products=launchedProducts(c);
    if(awardId==='growth'){
      let monthNew=0,endTotal=0;
      for(const p of products){
        let last=null;
        for(const s of (p.dailyStats||[])){
          if(daySet.has(s.day))monthNew+=s.newUsers||0;
          if(s.day<=lastDay)last=s;
        }
        endTotal+=last?last.totalUsers:0;
      }
      return {score:days.length?Math.round(monthNew+endTotal):0,detail:{monthNew,endTotal}};
    }
    if(awardId==='reputation'){
      let satSum=0,satN=0,pos=0,voiceN=0;
      for(const p of products){
        for(const s of (p.dailyStats||[]))if(daySet.has(s.day)){satSum+=s.satisfaction||0;satN++;}
        for(const v of (p.voices||[]))if(daySet.has(v.day)){voiceN++;if(v.sentiment==='positive')pos++;}
      }
      const avgSat=satN?Math.round(satSum/satN):0;
      const posRatio=voiceN?pos/voiceN:0;
      return {score:satN?Math.round(avgSat*0.6+posRatio*100*0.4):0,detail:{avgSat,posRatio,voiceN}};
    }
    const settled=(c.projects||[]).filter(p=>p.settled&&daySet.has(p.finishDay));
    const count=settled.length;
    const avgQ=count?Math.round(settled.reduce((s,p)=>s+(p.quality||0),0)/count):0;
    return {score:count?Math.round(count*120+avgQ):0,detail:{count,avgQ,names:count?settled.map(p=>p.name):[]}};
  }
  function monthScore(c,awardId){ // 当月至今（含今天已记录的数据），用于评选页实时反馈
    const ct=ensure(c);
    return scoreOf(c,awardId,ct.current.month,c.day||1);
  }

  /* ==================== 声望联动 ==================== */
  function currentPrestige(c){ // 当前声望分（Prestige 未加载或无档案时按 0 分）
    return Math.round(root.Prestige?.summary?.(c)?.score??0);
  }
  function prestigeModOf(pres){ // 声望分 → 联动档位（对手强度 / 奖金上浮）
    const score=Math.round(Number(pres)||0);
    const ranks=root.Prestige?.RANKS; // prestige.js 的权威档位定义（降序）
    const id=ranks?(ranks.find(r=>score>=(r.min||0))||ranks[ranks.length-1]).id
      :(score>=80?'leader':score>=60?'star':score>=30?'rising':'newcomer');
    return PRESTIGE_MODS[id]||PRESTIGE_MODS.newcomer;
  }

  /* ==================== 对手 ==================== */
  function rivalsOf(c,month,awardId,tierId,playerScore,prestigeScore){
    const t=TIERS[tierId];
    if(!t)return [];
    const base=`${month}|${awardId}|${tierId}`;
    const picked=RIVAL_POOL.map((r,i)=>({r,k:hash01(`${base}|pick|${i}`)})).sort((a,b)=>a.k-b.k).slice(0,3).map(x=>x.r);
    const pm=prestigeModOf(prestigeScore!==undefined?prestigeScore:currentPrestige(c));
    /* 公司系数：大厂出品评委期待高对手更强，初创被低估对手更弱（与声望档叠乘） */
    const companyMult=COMPANY_RIVAL_MULT[c?.company?.id]||1.0;
    return picked.map((r,i)=>{
      const rr=hash01(`${base}|score|${i}`);
      const ratio=JITTER[0]+rr*(JITTER[1]-JITTER[0]);
      /* 混合公式：对手一半随玩家水平自适应，一半锚定奖项绝对基线，再乘组别 × 声望档 × 公司系数。
       * 玩家每多 1 分，对手只多 0.5×mult 分 → 经营好坏直接改变名次（旧等比公式下排名与表现无关）。
       * 声望档位越高对手越强（名利双收的「难」），但结算奖金按同档位上浮（名利双收的「利」）。 */
      const score=Math.max(SCORE_FLOOR[awardId]||0,Math.round((playerScore*0.5+BASELINE[awardId]*ratio*0.5)*t.mult*pm.rivalMult*companyMult));
      const past=r.pasts[Math.floor(hash01(`${base}|past|${i}`)*r.pasts.length)];
      return {name:r.name,company:r.company,title:r.title,score,past};
    });
  }
  function previewRivals(c,awardId,tierId){ // 报名后展示：只给名单与上届战绩，不给本届分数
    return rivalsOf(c,ensure(c)?.current.month,awardId,tierId,0).map(r=>({name:r.name,company:r.company,title:r.title,past:r.past}));
  }

  /* ==================== 报名与门槛 ==================== */
  function milestoneCount(c){return launchedProducts(c).reduce((n,p)=>n+Object.keys(p.milestones||{}).length,0);}
  function currentSat(c){
    const products=launchedProducts(c);
    let sum=0,n=0;
    for(const p of products){
      const stats=p.dailyStats||[],last=stats[stats.length-1];
      if(last){sum+=last.satisfaction||0;n++;}
      else if(p.latestLaunch){sum+=p.latestLaunch.satisfaction||0;n++;}
    }
    return n?Math.round(sum/n):0;
  }
  function gateOf(c,tierId){
    if(!launchedProducts(c).length)return '需要至少上线过 1 个产品。先在项目页完成一次结项上线。';
    if(tierId==='advanced'&&milestoneCount(c)<1)return '进阶组门槛：至少达成过 1 个增长里程碑（可在数据页查看进度）。';
    if(tierId==='champion'&&currentSat(c)<70&&(c.spine?.boss?.trust??0)<60)return '卫冕组门槛：当前平均满意度 ≥ 70，或上级信任 ≥ 60。';
    return '';
  }
  function register(c,awardId,tierId){
    const ct=ensure(c);
    const status=statusOf(c);
    if(status!=='open')return {error:status==='pending'?`报名已于本月 ${ENROLL_CLOSE} 日截止。`:status==='preview'?`报名窗口本月 ${ENROLL_OPEN} 日开启。`:'本月评选尚未开放。'};
    const award=AWARDS[awardId],tier=TIERS[tierId];
    if(!award||!tier)return {error:'无效的奖项或组别。'};
    if(ct.current.entries[awardId])return {error:'该奖项已报名。如需调整，请先退回当前报名。'};
    const gate=gateOf(c,tierId);
    if(gate)return {error:gate};
    if(tier.fee>c.cash)return {error:`报名费 ¥${tier.fee} 超出当前余额（¥${c.cash}）。`};
    c.cash-=tier.fee;
    /* 报名时锁定声望档：本届对手强度与奖金上浮以此为准（所见即所得），
     * 月中继续涨声望只影响下届，不在结算时刻突然变阵。 */
    ct.current.entries[awardId]={tier:tierId,fee:tier.fee,registeredDay:c.day,prestigeAtEnroll:currentPrestige(c)};
    return {ok:true,entry:ct.current.entries[awardId]};
  }
  function withdraw(c,awardId){
    const ct=ensure(c);
    if(statusOf(c)!=='open')return {error:'报名窗口已关闭，无法退回。'};
    const e=ct.current.entries?.[awardId];
    if(!e)return {error:'该奖项尚未报名。'};
    delete ct.current.entries[awardId];
    if(e.fee)c.cash+=e.fee;
    return {ok:true};
  }

  /* ==================== 周报（周一生成上周报告） ==================== */
  function bossComment(delta){
    if(delta>=3)return '节奏不错，继续保持。';
    if(delta<=-3)return '这周有些波动，下周先把交付稳住。';
    return '状态平稳，按计划推进。';
  }
  function weeklyTick(c,people){
    const lines=[];
    const ct=ensure(c);
    if(!ct)return lines;
    const d=dateOf(c,c.day||1);
    if(d.getDay()!==1)return lines;      // 只在周一触发
    if((c.day||1)<6)return lines;         // 不足一个完整周
    if(ct.weekly.lastDay>=c.day)return lines; // 幂等
    const to=(c.day||1)-1;
    const week=walk(c,to).slice(-5);
    if(week.length<5)return lines;
    const daySet=new Set(week.map(x=>x.day));
    const prevSet=new Set((to>=10?walk(c,to-5).slice(-5):[]).map(x=>x.day));
    const label=`${fmtShort(week[0].date)}–${fmtShort(week[4].date)}`;

    const products=launchedProducts(c);
    let pNew=0,pTotal=0,dauSum=0,dauN=0,dauPeak=0,satSum=0,satN=0,prevNew=0;
    for(const p of products){
      let last=null;
      for(const s of (p.dailyStats||[])){
        if(daySet.has(s.day)){pNew+=s.newUsers||0;dauSum+=s.dau||0;dauN++;dauPeak=Math.max(dauPeak,s.dau||0);satSum+=s.satisfaction||0;satN++;}
        if(prevSet.has(s.day))prevNew+=s.newUsers||0;
        if(s.day<=to)last=s;
      }
      pTotal+=last?last.totalUsers:0;
    }
    const members=(people||[]).filter(p=>p.state==='已入职'&&p.mindset);
    const morale=members.length?Math.round(members.reduce((s,p)=>s+(p.mindset.morale||0),0)/members.length):0;
    const departed=(people||[]).filter(p=>p.state==='已离职'&&daySet.has(p.leftDay));
    const settledWeek=(c.projects||[]).filter(p=>p.settled&&daySet.has(p.finishDay));
    const weekAvgQ=settledWeek.length?Math.round(settledWeek.reduce((s,p)=>s+(p.quality||0),0)/settledWeek.length):0;
    const trustNow=Math.round(c.spine?.boss?.trust??60);
    const trustFrom=ct.weekly.trust??trustNow;
    const dTrust=trustNow-trustFrom;
    const comment=bossComment(dTrust);
    /* 周报卡片的结构化数据：逐日序列 + 各板块口径，消息正文仍是纯文本兜底 */
    const daily=week.map(x=>{
      let nu=0,du=0;
      for(const p of products)for(const s of (p.dailyStats||[]))if(s.day===x.day){nu+=s.newUsers||0;du+=s.dau||0;}
      return {day:x.day,label:fmtShort(x.date),wd:WD[x.date.getDay()],newUsers:nu,dau:du};
    });

    /* 本周（周一开始的 5 个工作日）关注事项 */
    const win=[],end=(c.day||1)+4;
    const st=c.spine?.stage;
    if(st?.status==='进行中'&&st.deadlineDay>=(c.day||1)&&st.deadlineDay<=end)win.push(`阶段期限：${st.name}（${fmtShort(dateOf(c,st.deadlineDay))}）`);
    for(const p of (c.projects||[]))if(!p.settled&&p.dueDay>=(c.day||1)&&p.dueDay<=end)win.push(`项目期限：「${p.name}」（${fmtShort(dateOf(c,p.dueDay))}）`);
    for(const i of (c.calendar?.items||[]))if(i.status==='scheduled'&&i.day>=(c.day||1)&&i.day<=end)win.push(`已排日程：${root.Calendar?.BOOKABLE?.[i.kind]?.name||'事项'}（${fmtShort(dateOf(c,i.day))}${i.slot==='pm'?'下午':'上午'}）`);
    if(eligible(c,ct.current.month)){
      const s=statusOf(c);
      if(s==='preview')win.push(`向光奖：本月 ${ENROLL_OPEN} 日开放报名`);
      else if(s==='open')win.push(`向光奖：报名 ${ENROLL_CLOSE} 日截止，别错过`);
      else if(s==='pending')win.push('向光奖：本月最后一个工作日结算后开奖');
    }

    const parts=[`本周（${label}）小结如下。`,'','【产品数据】'];
    if(products.length){
      const wow=prevNew?(pNew===prevNew?'，与上周持平':`（上周 ${prevNew}，${pNew>prevNew?'↑':'↓'}${Math.round(Math.abs(pNew-prevNew)/Math.max(1,prevNew)*100)}%）`):'（上周无对比数据）';
      parts.push(`新增用户 ${toLocale(pNew)}${wow}；累计用户 ${toLocale(pTotal)}；周均 DAU ${dauN?Math.round(dauSum/dauN):0}（峰值 ${toLocale(dauPeak)}）；平均满意度 ${satN?Math.round(satSum/satN):'--'}。`);
    }else parts.push('本周还没有产品上线。数据从上线次日开始积累。');
    parts.push('','【项目交付】');
    if(settledWeek.length){
      parts.push(`本周结项 ${settledWeek.length} 个：${settledWeek.map(p=>`「${p.name}」`).join('、')}，平均质量 ${weekAvgQ}。`);
    }else parts.push('本周没有项目结项。');
    parts.push('','【团队】');
    if(members.length)parts.push(`在岗 ${members.length} 人，平均士气 ${morale}${morale<45?'（偏低，注意干预）':''}。`);
    else parts.push('团队暂无在岗成员。');
    if(departed.length)parts.push(`本周离职：${departed.map(p=>p.name).join('、')}。`);
    parts.push('','【上级视角】');
    parts.push(`信任 ${trustFrom} → ${trustNow}（${dTrust>=0?'+':''}${dTrust}）。${comment}`);
    parts.push('','【本周关注】');
    parts.push(win.length?win.map(x=>`· ${x}`).join('\n'):'· 暂无硬性期限，适合安排深度工作。');

    const msg=root.Spine?.pushMsg?.(c,{from:'boss',kind:'broadcast',subject:`周报 · ${label}`,text:parts.join('\n')});
    if(msg)msg.report={
      label,genDay:c.day||1,daily,
      product:products.length?{newUsers:pNew,prevNew,total:pTotal,dau:dauN?Math.round(dauSum/dauN):0,dauPeak,sat:satN?Math.round(satSum/satN):null}:null,
      delivery:{count:settledWeek.length,names:settledWeek.map(p=>p.name),avgQ:weekAvgQ},
      team:{members:members.length,morale,departed:departed.map(p=>p.name)},
      boss:{from:trustFrom,to:trustNow,delta:dTrust,comment},
      focus:win
    };
    ct.weekly.lastDay=c.day;
    ct.weekly.trust=trustNow;
    lines.push(`📋 上周周报已生成（${label}），已发送至消息页。`);
    return lines;
  }

  /* ==================== 月度评选 ==================== */
  function monthSummary(c,month,upto){
    const days=walk(c,upto).filter(x=>x.month===month);
    const daySet=new Set(days.map(x=>x.day));
    let newU=0,total=0,dauSum=0,dauN=0,satSum=0,satN=0;
    /* P5：月内每日序列（跨产品求和），供战报卡片柱状图 */
    const dailyMap={};
    for(const p of launchedProducts(c)){
      let last=null;
      for(const s of (p.dailyStats||[])){
        if(daySet.has(s.day)){newU+=s.newUsers||0;dauSum+=s.dau||0;dauN++;satSum+=s.satisfaction||0;satN++;
          const d=dailyMap[s.day]??={newUsers:0,dau:0};
          d.newUsers+=s.newUsers||0;d.dau+=s.dau||0;}
        if(s.day<=upto)last=s;
      }
      total+=last?last.totalUsers:0;
    }
    const daily=days.filter(x=>dailyMap[x.day]).map(x=>({day:x.day,label:fmtShort(x.date),wd:WD[x.date.getDay()],newUsers:dailyMap[x.day].newUsers,dau:dailyMap[x.day].dau}));
    const settled=(c.projects||[]).filter(p=>p.settled&&daySet.has(p.finishDay));
    return {days:days.length,launched:launchedProducts(c).length>0,newUsers:newU,total,dau:dauN?Math.round(dauSum/dauN):0,sat:satN?Math.round(satSum/satN):0,settledCount:settled.length,trust:Math.round(c.spine?.boss?.trust??60),daily};
  }
  function awardResultText(c,awardId,r){
    const a=AWARDS[awardId],t=TIERS[r.tier];
    const all=[{name:c.player?.name||'你',company:c.company?.name||'',score:r.score,you:true},...r.rivals.map(x=>({name:x.name,company:x.company,score:x.score}))].sort((x,y)=>y.score-x.score);
    const rows=all.map((x,i)=>`${i+1}. ${x.name}${x.company?`（${x.company}）`:''} — ${x.score} 分${x.you?' ← 你':''}`);
    return `${a.icon} ${a.name} · ${t.name}\n${rows.join('\n')}\n${r.prize?`你获得第 ${r.rank} 名，奖金 ¥${toLocale(r.prize)} 已入账。`:`你获得第 ${r.rank} 名，未进入奖金名次。`}`;
  }
  function settle(c,people,prevMonth,newMonth){
    const lines=[];
    const ct=ensure(c);
    const prev=ct.current;
    const entries=Object.entries(prev.entries||{}).filter(([,e])=>e);
    const eligiblePrev=eligible(c,prevMonth);
    const upto=(c.day||1)-1; // 上月最后一个工作日
    const summary=monthSummary(c,prevMonth,upto);
    const results={month:prevMonth,awards:{},ceremonySeen:false};
    let cashGain=0,trustBonus=0;
    const prestigeLines=[];

    if(eligiblePrev){
      const presAtSettle=currentPrestige(c); // 旧存档 entry 无快照时的兜底（统一取自结算时刻）
      for(const [awardId,e] of entries){
        const ps=scoreOf(c,awardId,prevMonth,upto);
        const pres=e.prestigeAtEnroll??presAtSettle;   // 本届对手强度 = 报名时锁定档
        const pm=prestigeModOf(pres);
        const rivals=rivalsOf(c,prevMonth,awardId,e.tier,ps.score,pres);
        const all=[{score:ps.score,you:true},...rivals.map(x=>({score:x.score}))].sort((x,y)=>y.score-x.score);
        const rank=all.findIndex(x=>x.you)+1;
        const t=TIERS[e.tier];
        const basePrize=rank<=3?t.prizes[rank-1]:0;
        const companyBonus=COMPANY_PRIZE_BONUS[c?.company?.id]||0;
        const prize=basePrize?Math.round(basePrize*(1+pm.prizeBonus+companyBonus)):0; // 声望档 + 公司系数 双维上浮
        if(prize)cashGain+=prize;
        if(e.tier==='champion'&&rank===1)trustBonus+=8;
        else if(e.tier==='champion'&&rank<=3)trustBonus+=3;
        else if(e.tier==='advanced'&&rank===1)trustBonus+=4;
        const result={awardId,tier:e.tier,rank,score:ps.score,prize,rivals:rivals.map(x=>({name:x.name,company:x.company,score:x.score})),
          prestigeAtSettle:pres,prestigeRank:pm.rankLabel,prestigeBonusPct:Math.round(pm.prizeBonus*100),companyBonusPct:Math.round(companyBonus*100)};
        results.awards[awardId]=result;
        const prestige=root.Prestige?.fromContest(c,{...result,awardName:AWARDS[awardId].name,tierName:t.name},prevMonth);
        if(prestige?.applied&&prestige.amount)prestigeLines.push(prestige.line);
      }
    }
    if(cashGain)c.cash+=cashGain;
    if(trustBonus&&c.spine?.boss){c.spine.boss.trust=clamp(c.spine.boss.trust+trustBonus,0,100);}

    const newEligible=eligible(c,newMonth);
    if(eligiblePrev){
      const parts=[`【${monthLabel(prevMonth)} 战报】`];
      if(summary.launched)parts.push(`累计用户 ${toLocale(summary.total)}（当月新增 ${toLocale(summary.newUsers)}），月均 DAU ${toLocale(summary.dau)}，平均满意度 ${summary.sat}。`);
      else parts.push('当月还没有产品上线，暂无运营数据。');
      parts.push(`结项项目 ${summary.settledCount} 个；上级信任 ${summary.trust}。`);
      if(entries.length){
        parts.push('',`【${monthLabel(prevMonth)} 开奖礼入场函】`);
        parts.push('你的参评项目已完成终审。名次、评审分与获奖结果均已封存，将在开奖现场逐项公布。');
        parts.push('会场灯光已经亮起。请持本函入场，不要让任何一份作品在一行文字里草率落幕。');
        parts.push(newEligible?`开奖礼结束后，本月 ${ENROLL_OPEN} 日起可继续报名新一届向光奖。`:'');
      }else{
        parts.push('',`本月没有报名参评。${newEligible?`下次报名窗口：${ENROLL_OPEN}–${ENROLL_CLOSE} 日。`:''}`);
      }
      const resultMsg=root.Spine?.pushMsg?.(c,{from:'hr',kind:'broadcast',subject:entries.length?`${PROGRAM} · ${monthLabel(prevMonth)} 开奖礼入场函`:`${PROGRAM} · ${monthLabel(prevMonth)} 月度战报`,text:parts.filter(x=>x!=='').join('\n')});
      if(resultMsg&&entries.length)resultMsg.contestCeremonyMonth=prevMonth;
      /* P5：战报卡片的结构化数据（与周报 report 同规格），消息正文仍是纯文本兜底 */
      if(resultMsg){
        ct.summaries??=[];
        const prevRec=ct.summaries.filter(x=>String(x.month)<String(prevMonth)).pop();  // 上月战报存档 → 环比
        resultMsg.monthlyReport={
          label:`${monthLabel(prevMonth)} 月度战报`,month:prevMonth,genDay:c.day||1,
          product:summary.launched?{newUsers:summary.newUsers,prevNew:prevRec?.newUsers??0,total:summary.total,dau:summary.dau,sat:summary.sat,daily:summary.daily}:null,
          delivery:{count:summary.settledCount},
          trust:{from:prevRec?.trust??summary.trust,to:summary.trust,hasPrev:!!prevRec},
          awards:{entered:entries.length>0,openNew:newEligible,nextWindow:newEligible?`${ENROLL_OPEN}–${ENROLL_CLOSE} 日`:null}
        };
        ct.summaries.push({month:prevMonth,newUsers:summary.launched?summary.newUsers:0,total:summary.total,dau:summary.dau,sat:summary.sat,trust:summary.trust});
        if(ct.summaries.length>13)ct.summaries=ct.summaries.slice(-13);
      }
      if(entries.length){
        lines.push(`📨 ${PROGRAM} · ${monthLabel(prevMonth)}开奖礼入场函已送达，请前往消息页进入现场。`);
      }else lines.push(`📜 ${monthLabel(prevMonth)}战报已发送至消息页。`);
    }else if(newEligible){
      root.Spine?.pushMsg?.(c,{from:'hr',kind:'broadcast',subject:`${PROGRAM} · 月度评选启动`,text:`「${PROGRAM}」是向光科技的月度产品评选，本月起面向全体产品团队开放。\n\n三项大奖：晨曦奖（用户增长）、回声奖（用户口碑）、破晓奖（交付冲刺），各有新锐 / 进阶 / 卫冕三个组别，报名门槛与奖金不同。\n\n本月 ${ENROLL_OPEN}–${ENROLL_CLOSE} 日在「向光奖」页报名，月底最后一个工作日结算后开奖。对手名单报名后可见，本届分数开奖揭晓。`});
      lines.push(`🏆 公司月度产品评选「${PROGRAM}」本月启动，${ENROLL_OPEN} 日起可在「向光奖」页报名。`);
    }
    lines.push(...prestigeLines);
    if(Object.keys(results.awards).length||!eligiblePrev){
      ct.history.push(results);
      if(ct.history.length>24)ct.history=ct.history.slice(-24);
    }
    ct.current={month:newMonth,entries:{},notices:{}};
    return lines;
  }
  function monthlyTick(c,people){
    const lines=[];
    const ct=ensure(c);
    if(!ct)return lines;
    const nowMonth=monthOf(dateOf(c,c.day||1));
    if(ct.current.month!==nowMonth)return settle(c,people,ct.current.month,nowMonth);
    if(!eligible(c,ct.current.month))return lines;
    const dom=dateOf(c,c.day||1).getDate();
    if(dom>=ENROLL_OPEN&&dom<=ENROLL_CLOSE&&!ct.current.notices.opened){
      ct.current.notices.opened=true;
      root.Spine?.pushMsg?.(c,{from:'hr',kind:'broadcast',subject:`${PROGRAM} · ${monthLabel(ct.current.month)} 报名开启`,text:`${monthLabel(ct.current.month)}「${PROGRAM}」报名窗口开启（${ENROLL_OPEN}–${ENROLL_CLOSE} 日）。\n\n三项大奖：晨曦奖（用户增长）/ 回声奖（用户口碑）/ 破晓奖（交付冲刺）；各奖项可选新锐、进阶、卫冕三个组别，难度与奖金依次递增。名额有限，量力而战。\n\n到「向光奖」页完成报名，截止后不可变更。`});
      lines.push(`📮 「${PROGRAM}」本月报名窗口已开启（${ENROLL_OPEN}–${ENROLL_CLOSE} 日），可在「向光奖」页报名。`);
    }
    if(dom>ENROLL_CLOSE&&!ct.current.notices.closed){
      ct.current.notices.closed=true;
      if(Object.values(ct.current.entries).some(Boolean)){
        root.Spine?.pushMsg?.(c,{from:'hr',kind:'broadcast',subject:`${PROGRAM} · 报名截止`,text:`${monthLabel(ct.current.month)}「${PROGRAM}」报名已截止。\n\n本月最后一个工作日结算后开奖，结果会同步到「向光奖」页与消息页。`});
        lines.push(`📅 「${PROGRAM}」报名已截止，本月最后一个工作日结算后开奖。`);
      }
    }
    return lines;
  }

  /* ==================== 每日结算入口 ==================== */
  function tick(c,people){
    if(!c)return[];
    ensure(c);
    const lines=[];
    lines.push(...monthlyTick(c,people));
    lines.push(...weeklyTick(c,people));
    return lines;
  }

  /* ==================== UI 动作 ==================== */
  function handleAction(action,data){
    if(action!=='contest-register'&&action!=='contest-withdraw')return false;   // contest-open/confirm/back 等 UI 动作由 career-ui 处理
    const c=root.state?.career;
    if(!c)return true;
    try{
      if(action==='contest-register'){
        const r=register(c,data.award,data.tier);
        if(r.error)throw Error(r.error);
        const t=TIERS[data.tier],a=AWARDS[data.award];
        root.toast?.(`已报名「${a.name} · ${t.name}」${r.entry.fee?`，报名费 ¥${r.entry.fee}`:'（免报名费）'}。月底开奖。`);
      }else if(action==='contest-withdraw'){
        const r=withdraw(c,data.award);
        if(r.error)throw Error(r.error);
        root.toast?.('已退回报名，报名费已返还。');
      }
      root.persistCareer?.();root.render?.();
      root.openContestModal?.();   // 报名/退回后原地刷新弹窗内容（弹窗未打开时为无害空操作）
    }catch(e){root.toast?.(e.message);}
    return true;
  }

  root.Contest={AWARDS,TIERS,ENROLL_OPEN,ENROLL_CLOSE,ensure,tick,statusOf,scoreOf,monthScore,rivalsOf,previewRivals,gateOf,register,withdraw,dateOf,monthLabel,currentPrestige,prestigeModOf,handleAction};
  if(typeof module!=='undefined')module.exports=root.Contest;
})(typeof window!=='undefined'?window:globalThis);
