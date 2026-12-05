/* 产品经理模拟器 · 行业声望系统 v0.7.1
 * 无上限累积 × 10 档指数级门槛 × 公司层次联动（初始分 + 加分乘数）。
 *
 * 核心变化 vs v0.6：
 *  - MAX 移除（改为 Infinity），clamp 只保证 >= 0
 *  - RANKS 4 档 → 10 档（0/30/100/300/800/2000/5000/12000/30000/80000）
 *  - MILESTONE_POINTS tier 1-4 → tier 1-6（1/2/4/8/15/25）
 *  - CONTEST_POINTS 10/7/4 → 15/10/6
 *  - fromLaunch 多版本递减（v1=1.0/v2=0.6/v3=0.4/v4+=0.25）+ 爆款加成（sat>=90+5/>=95+10）+ sat<40 不给分
 *  - add() 应用公司乘数（origin 事件除外），record 追加 rawAmount/mult 便于 UI 显示
 *  - 老存档迁移：score<=100 且无 legacyMigrated → ×3 放大，之后 origin 事件跳过
 */
(function(root){
  'use strict';

  /* ==================== 常量 ==================== */
  const HISTORY_LIMIT=120;   // 履历扩容（原 60），因为无上限后事件更多
  const RANKS=[
    {min:80000,id:'immortal',      name:'不朽图腾',   css:'immortal'},
    {min:30000,id:'hall_of_fame',  name:'名人堂',     css:'hall_of_fame'},
    {min:12000,id:'legend',        name:'传奇人物',   css:'legend'},
    {min:5000, id:'icon',          name:'时代标志',   css:'icon'},
    {min:2000, id:'master',        name:'领域教父',   css:'master'},
    {min:800,  id:'leader',        name:'行业翘楚',   css:'leader'},
    {min:300,  id:'star',          name:'明星产品人', css:'star'},
    {min:100,  id:'rising',        name:'行业新星',   css:'rising'},
    {min:30,   id:'newcomer',      name:'初露锋芒',   css:'newcomer'},
    {min:0,    id:'nobody',        name:'无名之辈',   css:'nobody'}
  ];
  const MILESTONE_POINTS={1:1,2:2,3:4,4:8,5:15,6:25};
  const CONTEST_POINTS={1:15,2:10,3:6};
  const HACKATHON_POINTS={1:5,2:3,3:2};   // 供 hackathon.js 读取
  const VERSION_DECAY=[1.0,0.6,0.4,0.25]; // v1/v2/v3/v4+ 多版本递减
  const HOT_BONUS=[{min:95,bonus:10},{min:90,bonus:5}];
  const LEGACY_SCALE=3;                    // 老存档 ×3 放大

  /* ==================== 工具 ==================== */
  const clamp=n=>Math.max(0,Math.round(Number(n)||0));   // 只保证非负，无上限
  function companyOf(c){
    const id=c?.company?.id||c?.companyTier||'unicorn';
    const tiers=root.InternPool?.COMPANY_TIERS;
    return (tiers&&tiers[id])||{id,initialPrestige:0,prestigeMultiplier:1.0,prestigeLabel:'',prestigeFlavor:'',name:'',tierName:''};
  }
  function formatShort(n){   // 大数缩写：1.2k / 12.5k / 125k / 1.2M
    const v=Math.max(0,Math.round(Number(n)||0));
    if(v<1000)return String(v);
    if(v<10000)return (v/1000).toFixed(1)+'k';
    if(v<1000000)return Math.round(v/1000)+'k';
    return (v/1000000).toFixed(1)+'M';
  }

  /* ==================== 状态维护 ==================== */
  function ensure(c){
    if(!c)return null;
    if(typeof c.prestige==='number')c.prestige={score:c.prestige};
    c.prestige??={};
    const p=c.prestige;

    /* 老存档迁移：score<=100 且履历≥3 条、且无 legacyMigrated 标记、且无 origin record → ×3 放大
     * 严格条件避免"开局 1 次 add 后 ensure() 错判为 legacy"导致加成分被 ×3 洗钱放大。
     * 单条 1–15 分上线的"开局洗钱"用 history.length < 3 拦截；老 v0.6 玩家通常有
     * 多条累计履历（launch + milestone + contest ≥3 条），不会漏判。
     */
    if(!p.legacyMigrated
        &&Array.isArray(p.history)&&p.history.length>=3
        &&Number(p.score)<=100
        &&!p.history.some(item=>item&&item.source==='origin')){
      const before=Number(p.score)||0;
      p.score=Math.round(before*LEGACY_SCALE);
      p.history.forEach(item=>{
        if(typeof item.amount==='number')item.amount=Math.round(item.amount*LEGACY_SCALE);
        if(typeof item.before==='number')item.before=Math.round(item.before*LEGACY_SCALE);
        if(typeof item.after==='number')item.after=Math.round(item.after*LEGACY_SCALE);
      });
      p.legacyMigrated=true;
      p.legacyNote=`声望系统 v0.7 重构：历史累积已按新标准换算 ${before} → ${p.score}`;
    }
    p.legacyMigrated=!!p.legacyMigrated;

    p.score=clamp(p.score);
    p.peak=Math.max(p.score,clamp(p.peak));
    p.lifetime=Math.max(p.score,Math.round(Number(p.lifetime)||0));
    if(!Array.isArray(p.history))p.history=[];
    if(!p.awarded||typeof p.awarded!=='object'||Array.isArray(p.awarded))p.awarded={};
    if(!p.launchCount||typeof p.launchCount!=='object'||Array.isArray(p.launchCount))p.launchCount={};
    return p;
  }

  function rankOf(score){
    const value=clamp(score);
    return RANKS.find(rank=>value>=rank.min)||RANKS[RANKS.length-1];
  }

  /* ==================== 核心加分 ==================== */
  function add(c,event){
    const p=ensure(c);
    if(!p||!event||!event.id)return {applied:false,reason:'invalid'};
    const id=String(event.id);
    if(p.awarded[id])return {applied:false,reason:'duplicate',score:p.score};

    const rawAmount=Math.round(Number(event.amount)||0);
    const comp=companyOf(c);
    const isOrigin=String(event.source||'')==='origin';
    /* origin 事件不吃乘数，否则大厂 80×0.7=56 破坏初始档位设计 */
    const mult=isOrigin?1.0:(Number(comp.prestigeMultiplier)||1.0);
    const requested=Math.max(0,Math.round(rawAmount*mult));

    p.awarded[id]=true;
    const before=p.score,after=clamp(before+requested),amount=after-before;
    p.score=after;p.peak=Math.max(p.peak,after);
    if(amount>0)p.lifetime+=amount;

    const record={
      id,
      day:Number(event.day??c.day??1),
      amount,
      rawAmount,
      mult,
      before,
      after,
      reason:String(event.reason||'行业影响'),
      source:String(event.source||'system')
    };
    if(event.productId!=null)record.productId=event.productId;
    if(isOrigin)record.origin=true;
    /* origin 永远置顶（放末尾），其余按时间倒序（放开头） */
    if(isOrigin)p.history.push(record);else p.history.unshift(record);
    if(p.history.length>HISTORY_LIMIT)p.history=p.history.slice(0,HISTORY_LIMIT);

    /* 乘数透明化：非 1.0× 时反馈里显示原始分与乘数 */
    const multTag=mult===1.0?'':`（${rawAmount} × ${mult}${comp.prestigeLabel?` · ${comp.prestigeLabel}`:''}）`;
    const line=`📣 行业声望 ${amount>=0?'+':''}${amount}${multTag}：${record.reason}（${before} → ${after}）`;
    return {applied:true,amount,score:after,rank:rankOf(after),record,line};
  }

  /* ==================== 出身事件（新号注入） ==================== */
  function injectOrigin(c,companyTierId){
    const p=ensure(c);
    if(!p)return {applied:false,reason:'invalid'};
    /* 老存档迁移后不再叠加 origin，避免 ×3 + 初始 80 双重加成 */
    if(p.legacyMigrated)return {applied:false,reason:'legacy-skip'};
    const comp=companyTierId?
      ((root.InternPool?.COMPANY_TIERS?.[companyTierId])||companyOf(c)):
      companyOf(c);
    const id=`origin:${comp.id||'unknown'}`;
    /* 幂等拦截：同公司 origin 不重复加分 / 不重复写履历 */
    if(p.awarded[id])return {applied:false,reason:'duplicate',score:p.score};
    const initial=Number(comp.initialPrestige)||0;
    if(initial<=0){
      /* 初创 initial=0：仍记录一笔 0 分履历，让"出身"永远可见 */
      p.awarded[id]=true;
      const record={
        id,day:1,amount:0,rawAmount:0,mult:1,before:p.score,after:p.score,
        reason:`${comp.name||'公司'} · ${comp.tierName||''}出身（${comp.prestigeLabel||'白手起家'}）`,
        source:'origin',origin:true
      };
      p.history.push(record);
      return {applied:true,amount:0,score:p.score,record,line:`📣 出身：${record.reason} · 初始声望 0`};
    }
    return add(c,{
      id,
      amount:initial,
      day:1,
      source:'origin',
      reason:`${comp.name||'公司'} · ${comp.tierName||''}出身（${comp.prestigeLabel||''}）`
    });
  }

  /* ==================== 产品上线：多版本递减 + 爆款加成 ==================== */
  function fromLaunch(c,product,launch,project){
    if(!launch)return {applied:false,reason:'invalid'};
    const satisfaction=Math.round(launch.satisfaction||0);
    /* 满意度门槛：<40 的失败产品不给分 */
    if(satisfaction<40)return {applied:false,reason:'low-satisfaction'};

    const p=ensure(c);
    const productId=String(product?.id||project?.id||'legacy');
    /* 版本索引：同一产品的多版本递减 */
    p.launchCount[productId]=(p.launchCount[productId]||0)+1;
    const versionIndex=p.launchCount[productId];
    const versionMult=VERSION_DECAY[Math.min(versionIndex,VERSION_DECAY.length)-1];

    const base=2+Math.floor(satisfaction/20);   // 0-7 分基础
    const hotBonus=HOT_BONUS.find(b=>satisfaction>=b.min)?.bonus||0;
    const amount=Math.round(base*versionMult)+hotBonus;

    const productName=product?.name||project?.name||'产品';
    const versionTag=launch.version||(versionIndex>1?`v${versionIndex}`:'');
    return add(c,{
      id:`launch:${productId}:${project?.id||launch.day||launch.version||versionIndex}`,
      amount,
      day:c.day,
      source:'project',
      productId:product?.id,
      reason:`「${productName}」${versionTag||'产品'}上线${satisfaction?`，首发满意度 ${satisfaction}`:''}${versionIndex>1?` · 第 ${versionIndex} 版`:''}${hotBonus?` · 爆款加成 +${hotBonus}`:''}`
    });
  }

  /* ==================== 增长里程碑 ==================== */
  function fromMilestone(c,product,milestone){
    if(!milestone)return {applied:false,reason:'invalid'};
    const amount=MILESTONE_POINTS[milestone.tier]||1;
    return add(c,{
      id:`milestone:${product?.id||'legacy'}:${milestone.id}`,
      amount,
      day:milestone.day??c.day,
      source:'analytics',
      productId:product?.id,
      reason:`「${product?.name||'产品'}」达成 ${milestone.label||'增长里程碑'}`
    });
  }

  /* ==================== 向光奖 ==================== */
  function fromContest(c,result,month){
    if(!result||result.rank>3)return {applied:false,reason:'unranked'};
    const amount=CONTEST_POINTS[result.rank]||0;
    return add(c,{
      id:`contest:${month}:${result.awardId}:${result.tier}`,
      amount,
      day:c.day,
      source:'contest',
      reason:`向光奖「${result.awardName||'产品评选'}」${result.tierName||''}第 ${result.rank} 名`
    });
  }

  /* ==================== 联赛与部门赛事 ==================== */
  function fromCombat(c,m,opponentClub){
    if(!c||!m||m.decision?.kind==='forfeit')return {applied:false,reason:'forfeit'};
    if(m.kind==='league'){
      const tier=opponentClub?.tier||'',oppName=opponentClub?.name||'对手俱乐部';
      let amount=1;
      if(m.result==='win')amount=tier==='争冠集团'?8:tier==='欧战竞争者'?6:5;
      else{
        const enemyKOs=(m.knockoutRefs||[]).some(ref=>m.fighters?.some(f=>f.ref===ref&&f.side==='enemy'));
        const enemyTotalHp=(m.fighters||[]).filter(f=>f.side==='enemy').reduce((n,f)=>n+(f.maxHp||100),0);
        const tough=enemyKOs||(m.damageStats?.ally?.dealt||0)>=enemyTotalHp*0.6;
        amount=tough?2:1;
      }
      return add(c,{
        id:`league_match:${m.leagueSeason||1}:${m.leagueRound||1}:${m.fixtureId||m.id}`,
        amount,
        day:c.day,
        source:'league',
        reason:`超级联赛 S${m.leagueSeason||1} 第 ${m.leagueRound||1} 轮${m.result==='win'?'战胜':'激战'}「${oppName}」`
      });
    }
    if(m.result!=='win')return {applied:false,reason:'non-win'};
    const npcName=root.OrgChart?.NPCS?.[m.opponent]?.name||m.name||'部门同事';
    return add(c,{
      id:`dept_win:${m.opponent||'unknown'}`,
      amount:3,
      day:c.day,
      source:'combat',
      reason:`部门切磋首次战胜 ${npcName}`
    });
  }
  function fromLeagueSeason(c,summary){
    if(!c||!summary)return {applied:false,reason:'invalid'};
    const completed=summary.reward?.completed??30;
    if(completed<=0)return {applied:false,reason:'no-participation'};
    const rank=summary.rank||16;
    const base=rank===1?60:rank<=3?40:rank<=8?25:rank<=12?15:8;
    const amount=Math.max(1,Math.round(base*completed/30));
    return add(c,{
      id:`league_season:${summary.season||1}`,
      amount,
      day:c.day,
      source:'league',
      reason:`产品创新超级联赛 S${summary.season||1} 最终排名第 ${rank} 名`
    });
  }

  /* ==================== 年度结算（M2 落地，M1 预留 API） ==================== */
  function fromAnnualChampion(c,year){
    return add(c,{id:`contest:annual:${year}:champion`,amount:50,day:c.day,source:'contest',reason:`${year} 年度向光奖总冠军`});
  }
  function fromContestStreak(c,year,month,count){
    return add(c,{id:`contest:streak:${year}:${month}:${count}`,amount:30,day:c.day,source:'contest',reason:`蝉联 ${count} 届向光奖冠军`});
  }
  function fromAnnualNomination(c,year){
    return add(c,{id:`contest:annual:${year}:nomination`,amount:15,day:c.day,source:'contest',reason:`${year} 年度向光奖提名（≥6 次前三）`});
  }

  /* ==================== 汇总 ==================== */
  function summary(c){
    const p=ensure(c);
    if(!p)return null;
    const day=Number(c.day||1);
    const recentDelta=p.history.filter(item=>item.day>=day-19).reduce((sum,item)=>sum+item.amount,0);
    const comp=companyOf(c);
    const rank=rankOf(p.score);
    const nextRank=RANKS.slice().reverse().find(r=>r.min>p.score);   // 升序找下一个
    return {
      score:p.score,
      peak:p.peak,
      lifetime:p.lifetime,
      recentDelta,
      rank,
      nextRank:nextRank||null,
      progress:nextRank?Math.max(0,Math.min(100,Math.round((p.score-rank.min)/(nextRank.min-rank.min)*100))):100,
      company:{id:comp.id,name:comp.name,tierName:comp.tierName,label:comp.prestigeLabel,flavor:comp.prestigeFlavor,mult:comp.prestigeMultiplier,initial:comp.initialPrestige},
      legacyNote:p.legacyNote||null,
      history:p.history.slice()
    };
  }

  const api={
    MAX:Infinity,
    RANKS,MILESTONE_POINTS,CONTEST_POINTS,HACKATHON_POINTS,VERSION_DECAY,HOT_BONUS,LEGACY_SCALE,
    ensure,rankOf,add,injectOrigin,
    fromLaunch,fromMilestone,fromContest,fromCombat,fromLeagueSeason,
    fromAnnualChampion,fromContestStreak,fromAnnualNomination,
    summary,formatShort,companyOf
  };
  root.Prestige=api;
  if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
