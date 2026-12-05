/* 产品创新超级联赛：16 支固定俱乐部、双循环赛程与积分榜底座。 */
(function(root){
  'use strict';
  const METRICS={insight:'用户洞察',delivery:'交付效率',stability:'工程可靠',novelty:'创新突破',pitch:'商业表达'};
  const CLUBS=[
    {id:'tencent',name:'腾讯',short:'腾',city:'深圳',tier:'争冠集团',style:'生态协同',focus:'社交 · 游戏 · 平台',color:'#6bb7ff',motto:'把连接变成能力，把能力变成生态。',trait:'五岗齐整时，协作上限最高。',about:'擅长用完整生态组织多条产品线，阵容均衡、后程稳定。',ratings:{insight:82,delivery:80,stability:84,novelty:82,pitch:81}},
    {id:'alibaba',name:'阿里巴巴',short:'阿',city:'杭州',tier:'争冠集团',style:'平台经营',focus:'商业 · 云 · 企业服务',color:'#ff9a55',motto:'让一次交付，沉淀成下一次复用的底座。',trait:'进入交付中后程后，平台复用能力增强。',about:'围绕商业闭环与平台复用建立优势，擅长复杂业务题。',ratings:{insight:80,delivery:84,stability:82,novelty:79,pitch:82}},
    {id:'bytedance',name:'字节跳动',short:'跃',city:'北京',tier:'争冠集团',style:'高速实验',focus:'内容 · 推荐 · 全球化',color:'#74dfd0',motto:'让反馈更快发生，让好产品自己说话。',trait:'前半程实验反馈快，冲刺时更考验稳定性。',about:'依靠内容理解、快速实验与增长反馈形成高压进攻。',ratings:{insight:84,delivery:83,stability:77,novelty:85,pitch:82}},
    {id:'meituan',name:'美团',short:'美',city:'北京',tier:'欧战竞争者',style:'高频履约',focus:'本地生活 · 零售 · 服务',color:'#ffd34f',motto:'真实世界里的每一单，都要完整抵达。',trait:'真实任务闭环跑通后，可靠性持续增长。',about:'擅长复杂运营、服务零售和线上线下履约题。',ratings:{insight:82,delivery:85,stability:84,novelty:76,pitch:78}},
    {id:'jd',name:'京东',short:'京',city:'北京',tier:'欧战竞争者',style:'供应链铁壁',focus:'零售 · 物流 · 供应链',color:'#ef5a5a',motto:'承诺不只写在方案里，也写在每一次交付里。',trait:'可抵消一次低完成度带来的额外惩罚。',about:'交付纪律和可靠性突出，在供应链与企业服务题中稳定。',ratings:{insight:77,delivery:86,stability:86,novelty:75,pitch:77}},
    {id:'kuaishou',name:'快手',short:'快',city:'北京',tier:'欧战竞争者',style:'社区共创',focus:'短视频 · 直播 · 创作者',color:'#ff7755',motto:'每一种生活，都值得被看见。',trait:'获得真实用户证据时，洞察收益提高。',about:'理解大众创作与社区互动，用户研究能力鲜明。',ratings:{insight:85,delivery:79,stability:78,novelty:82,pitch:80}},
    {id:'baidu',name:'百度',short:'百',city:'北京',tier:'上半区劲旅',style:'AI 知识纵深',focus:'搜索 · AI · 智能应用',color:'#7897ff',motto:'让复杂技术，找到真正被需要的入口。',trait:'技术岗位可向差异化额外转化。',about:'技术纵深和知识产品能力突出，需要把能力讲成用户价值。',ratings:{insight:78,delivery:78,stability:82,novelty:86,pitch:76}},
    {id:'huawei',name:'华为',short:'华',city:'深圳',tier:'争冠集团',style:'系统工程',focus:'终端 · 云 · 技术平台',color:'#e76772',motto:'把困难留给系统，把确定性交给用户。',trait:'高复杂度方案的稳定性损耗降低。',about:'擅长系统工程和复杂技术交付，是可靠性标杆。',ratings:{insight:77,delivery:84,stability:89,novelty:83,pitch:76}},
    {id:'netease',name:'网易',short:'易',city:'杭州',tier:'上半区劲旅',style:'创意长线',focus:'游戏 · 内容 · 长期运营',color:'#e85c62',motto:'好体验不是功能堆叠，而是一个完整世界。',trait:'创意方案在比赛后半程仍会成长。',about:'内容审美、游戏体验与长期运营构成鲜明打法。',ratings:{insight:80,delivery:78,stability:78,novelty:86,pitch:81}},
    {id:'bilibili',name:'哔哩哔哩',short:'哔',city:'上海',tier:'上半区劲旅',style:'文化共鸣',focus:'社区 · 视频 · 创作者',color:'#68c8e8',motto:'先找到同好，再一起创造值得留下的内容。',trait:'命中目标社群后，口碑与表达同步提升。',about:'熟悉年轻社区和创作者语境，擅长用户价值与表达。',ratings:{insight:86,delivery:75,stability:76,novelty:83,pitch:84}},
    {id:'xiaomi',name:'小米',short:'米',city:'北京',tier:'上半区劲旅',style:'成本工程',focus:'消费科技 · 软硬协同',color:'#ff914d',motto:'把复杂藏起来，把好用和效率交给每个人。',trait:'聚焦范围下，交付效率与体验同步提升。',about:'产品效率和软硬件协同突出，擅长克制范围。',ratings:{insight:81,delivery:83,stability:81,novelty:80,pitch:82}},
    {id:'xiaohongshu',name:'小红书',short:'薯',city:'上海',tier:'潜力挑战者',style:'趋势雷达',focus:'生活方式 · 社区 · 消费决策',color:'#ff6678',motto:'从真实生活出发，让选择更有依据。',trait:'更早识别题目的隐藏用户偏好。',about:'生活方式洞察敏锐，擅长社区内容和消费决策题。',ratings:{insight:88,delivery:75,stability:74,novelty:82,pitch:85}},
    {id:'didi',name:'滴滴',short:'滴',city:'北京',tier:'潜力挑战者',style:'实时调度',focus:'出行 · 地图 · 城市服务',color:'#ff8d57',motto:'每一次实时决策，都服务于一次确定抵达。',trait:'突发事件中调整节奏的代价更低。',about:'擅长实时供需、复杂调度和城市服务场景。',ratings:{insight:80,delivery:82,stability:83,novelty:77,pitch:75}},
    {id:'pinduoduo',name:'拼多多',short:'拼',city:'上海',tier:'欧战竞争者',style:'增长下沉',focus:'电商 · 农业 · 消费',color:'#e95353',motto:'让每一次增长，都来自更低的参与门槛。',trait:'低门槛方案验证成功后，增长反馈更强。',about:'对价格敏感和大众消费场景理解深入，增长效率突出。',ratings:{insight:83,delivery:82,stability:77,novelty:81,pitch:79}},
    {id:'trip',name:'携程集团',short:'携',city:'上海',tier:'潜力挑战者',style:'服务编排',focus:'旅行 · 服务 · 全球化',color:'#65a6ec',motto:'把一段复杂旅程，变成一次顺畅体验。',trait:'多服务串联时，用户旅程损耗降低。',about:'擅长长链路服务体验、交易决策和全球化产品。',ratings:{insight:82,delivery:79,stability:81,novelty:76,pitch:80}}
  ];
  const clone=x=>JSON.parse(JSON.stringify(x));
  const avg=r=>Math.round(Object.values(r).reduce((a,b)=>a+b,0)/Object.keys(r).length);
  const clamp=(n,a=1,b=99)=>Math.max(a,Math.min(b,Math.round(n)));
  const ROLE_NAMES={product:'产品策划',dev:'技术开发',research:'用户研究',intel:'竞品调研',pitch:'路演表达'};
  const ROLE_ORDER=['product','dev','research','intel','pitch','product','dev','research'];
  const SURNAMES=['林','陈','周','许','沈','顾','江','宋','陆','叶','苏','程','唐','夏','温','方'];
  const GIVEN=['景行','知夏','予安','清和','星野','雨桐','子墨','嘉树','若川','南乔','书言','云帆','思源','亦辰','晓棠','远舟'];
  const SCHOOLS=['清华大学','北京大学','浙江大学','上海交通大学','复旦大学','中国人民大学','同济大学','武汉大学','中山大学','哈尔滨工业大学'];
  const MAJORS=['计算机科学与技术','信息管理与信息系统','人工智能','工业设计','传播学与新媒体','统计学','软件工程','工商管理'];
  const SLOT_PROFILES=[
    // slot 0: 老将导师 / 殿堂老炮 (Veteran Anchor)
    {type:'veteran',tag:'老将导师',ageMin:30,ageRange:5,caMin:86,caRange:6,paDeltaMin:0,paDeltaRange:3,squadStatus:'主力成员'},
    // slot 1: 黄金骨干 / 即战力主力 (Prime Star)
    {type:'prime',tag:'黄金主力',ageMin:25,ageRange:4,caMin:82,caRange:7,paDeltaMin:3,paDeltaRange:4,squadStatus:'主力成员'},
    // slot 2: 绝世妖人 / 璞玉天才 (Wonderkid)
    {type:'wonderkid',tag:'绝代新星',ageMin:18,ageRange:4,caMin:55,caRange:12,targetPaMin:93,targetPaRange:6,squadStatus:'主力成员'},
    // slot 3: 黄金骨干 (Solid Prime)
    {type:'core',tag:'主力骨干',ageMin:24,ageRange:4,caMin:78,caRange:6,paDeltaMin:4,paDeltaRange:5,squadStatus:'主力成员'},
    // slot 4: 大器晚成 (Late Bloomer)
    {type:'late_bloomer',tag:'成长先锋',ageMin:23,ageRange:4,caMin:68,caRange:7,targetPaMin:87,targetPaRange:6,squadStatus:'主力成员'},
    // slot 5: 潜力新秀轮换 (Young Prospect)
    {type:'prospect',tag:'潜力新星',ageMin:19,ageRange:4,caMin:60,caRange:11,targetPaMin:84,targetPaRange:7,squadStatus:'轮换成员'},
    // slot 6: 即战力老将替补 (Veteran Reserve)
    {type:'vet_reserve',tag:'经验老将',ageMin:30,ageRange:5,caMin:76,caRange:7,paDeltaMin:0,paDeltaRange:3,squadStatus:'轮换成员'},
    // slot 7: 勤勉工兵 (Journeyman)
    {type:'journeyman',tag:'工兵轮换',ageMin:23,ageRange:5,caMin:62,caRange:9,paDeltaMin:3,paDeltaRange:4,squadStatus:'轮换成员'}
  ];
  const WORKPLACE_TRAITS=[
    {id:'defensive_code',icon:'🛡️',name:'防御性架构',desc:'追求系统高容灾与冗余设计，杜绝突发线上故障'},
    {id:'pixel_perfect',icon:'🔍',name:'极致像素眼',desc:'苛求交互逻辑与视觉细节还原，审美把控力极强'},
    {id:'data_fundamental',icon:'📊',name:'数据原教旨',desc:'坚持指标与数据导向，习惯用实验数据终结分歧'},
    {id:'vision_pitcher',icon:'🎨',name:'概念布道师',desc:'极擅长在路演中阐释宏大远景，极具沟通感染力'},
    {id:'buzzer_beater',icon:'🌙',name:'极限压哨者',desc:'越临近交付 Deadline，冲刺推进爆发力越强'},
    {id:'agile_mvp',icon:'⚡',name:'敏捷先锋',desc:'崇尚快速产出原型与极速试错，拒绝冗余流程'},
    {id:'anchor_calm',icon:'☕',name:'情绪压舱石',desc:'面对突发变更或高压危机处变不惊，稳定军心'},
    {id:'decoupling_geek',icon:'🧠',name:'架构洁癖',desc:'零容忍技术债务，坚持清晰分层解耦与高可维护性'},
    {id:'painpoint_hunter',icon:'🎯',name:'痛点猎手',desc:'具备敏锐用户共情，直击用户未被满足的深层痛点'},
    {id:'cross_boundary',icon:'🤝',name:'跨界润滑剂',desc:'打破部门专业墙，极擅长多方协同与共识拉通'}
  ];
  function getPlayerTraits(role,type,seed){
    const pool={
      product:['painpoint_hunter','agile_mvp','vision_pitcher','cross_boundary'],
      dev:['defensive_code','decoupling_geek','buzzer_beater','agile_mvp'],
      research:['data_fundamental','painpoint_hunter','pixel_perfect'],
      intel:['data_fundamental','cross_boundary','agile_mvp'],
      pitch:['vision_pitcher','pixel_perfect','cross_boundary']
    }[role]||['agile_mvp','painpoint_hunter'];
    if(type==='veteran'||type==='vet_reserve')pool.unshift('anchor_calm');
    if(type==='wonderkid'||type==='sincere_beginner')pool.unshift('agile_mvp');
    if(type==='packaging_master')return [WORKPLACE_TRAITS.find(t=>t.id==='vision_pitcher')];
    if(type==='hidden_genius')return [WORKPLACE_TRAITS.find(t=>t.id==='defensive_code'),WORKPLACE_TRAITS.find(t=>t.id==='decoupling_geek')];
    if(type==='overachiever')return [WORKPLACE_TRAITS.find(t=>t.id==='buzzer_beater'),WORKPLACE_TRAITS.find(t=>t.id==='data_fundamental')];
    if(type==='sincere_beginner')return [WORKPLACE_TRAITS.find(t=>t.id==='painpoint_hunter'),WORKPLACE_TRAITS.find(t=>t.id==='agile_mvp')];
    const idx1=hash(seed+'t1')%pool.length;
    let idx2=hash(seed+'t2')%pool.length;
    if(idx2===idx1)idx2=(idx1+1)%pool.length;
    const ids=[pool[idx1],pool[idx2]].filter(Boolean);
    return ids.map(id=>WORKPLACE_TRAITS.find(t=>t.id===id)).filter(Boolean);
  }
  function hash(text){let h=2166136261;for(const ch of String(text)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
  function variance(seed,n,range=8){return (hash(`${seed}:${n}`)%(range*2+1))-range;}
  // Hot temper (0-100): deterministic per seed; hotheads drive quarrels and fights in the office.
  function temperOf(seed){return clamp(50+variance(seed,'temper',30),5,96);}
  function abilityFromClub(x,role,seed,targetCa){
    const r=x.ratings;
    const base={product:r.insight*.55+r.pitch*.45,ai:r.novelty*.62+r.stability*.38,data:r.insight*.58+r.delivery*.42,execution:r.delivery*.55+r.stability*.45};
    const boost={product:{product:7,pitch:3},dev:{ai:7,execution:5},research:{data:7,product:3},intel:{novelty:4,data:5,ai:3},pitch:{pitch:7,execution:3}}[role]||{};
    const unadj=Object.fromEntries(Object.entries(base).map(([k,v],i)=>[k,v+(boost[k]||0)+variance(seed,i,4)]));
    const curAvg=avg(unadj),diff=targetCa-curAvg;
    return Object.fromEntries(Object.entries(unadj).map(([k,v],i)=>[k,clamp(v+diff+variance(seed,`adj_${i}`,3),32,98)]));
  }
  function attributesFrom(abilities,seed,ratings,age=25,type='prime'){
    const a=abilities;
    const isVet=type==='veteran'||type==='vet_reserve'||age>=30;
    const isWonder=type==='wonderkid'||type==='sincere_beginner'||age<=21;
    const leadBoost=isVet?10:(isWonder?-6:0);
    const learnBoost=isWonder?14:(isVet?-6:0);
    const stressBoost=isVet?8:(isWonder?-4:0);
    const consistency=isVet?clamp(88+variance(seed,'cons',4),40,99):isWonder?clamp(62+variance(seed,'cons',8),35,95):clamp(78+variance(seed,'cons',6),40,96);
    const bigMatches=isVet?clamp(88+variance(seed,'big',5),40,99):isWonder?clamp(75+variance(seed,'big',8),35,95):clamp(80+variance(seed,'big',6),40,96);
    const professionalism=(type==='sincere_beginner'||isVet)?clamp(92+variance(seed,'pro',4),40,99):type==='packaging_master'?clamp(52+variance(seed,'pro',6),30,70):clamp(78+variance(seed,'pro',7),40,96);
    const determination=(type==='rebel_geek'||isWonder)?clamp(88+variance(seed,'det',5),40,99):clamp(78+variance(seed,'det',7),40,96);
    const pressureResist=type==='overachiever'?clamp(56+variance(seed,'pres',5),30,75):isVet?clamp(88+variance(seed,'pres',5),40,99):clamp(76+variance(seed,'pres',7),40,96);
    const versatility=clamp(74+variance(seed,'vers',8),35,95);
    return {
      professional:{'产品判断':a.product,'AI 应用':a.ai,'数据分析':a.data,'执行推进':a.execution,'用户研究':clamp((a.product+a.data)/2+variance(seed,'ur',4)),'原型表达':clamp((a.product+ratings.pitch)/2+variance(seed,'proto',4))},
      mental:{'决策':clamp((a.product+a.data)/2+variance(seed,'decision',5)+leadBoost/2),'专注':clamp(ratings.stability+variance(seed,'focus',7)),'抗压':clamp(ratings.delivery+variance(seed,'pressure',7)+stressBoost),'创造力':clamp(ratings.novelty+variance(seed,'creative',7)+(isWonder?8:0)),'团队协作':clamp((ratings.stability+ratings.pitch)/2+variance(seed,'team',6)),'野心':clamp((isWonder?88:isVet?65:75)+variance(seed,'ambition',12))},
      work:{'沟通影响':clamp(ratings.pitch+variance(seed,'comm',7)+leadBoost/2),'学习速度':clamp((ratings.insight+ratings.novelty)/2+variance(seed,'learn',6)+learnBoost),'纪律性':clamp(ratings.stability+variance(seed,'discipline',7)+(isVet?8:0)),'领导力':clamp(ratings.pitch+variance(seed,'lead',8)+leadBoost),'脾气暴躁':clamp(temperOf(seed)+(isWonder?6:isVet?-10:0),5,96)},
      fmMental:{'交付稳定性':consistency,'关键战心理':bigMatches,'自驱职业素养':professionalism,'逆境意志':determination,'抗脆耐受度':pressureResist,'跨界适应力':versatility}
    };
  }
  function makeLeaguePlayer(x,clubIndex,slot){
    const seed=`${x.id}:${slot}`,prof=SLOT_PROFILES[slot],role=ROLE_ORDER[slot];
    const tierBonus=x.tier==='争冠集团'?2:x.tier==='欧战竞争者'?1:0;
    const age=prof.ageMin+(hash(seed+'age')%prof.ageRange);
    let baseCa=prof.caMin+(hash(seed+'ca')%prof.caRange)+(slot===0?tierBonus:(x.tier==='潜力挑战者'?-1:tierBonus));
    if(prof.type==='wonderkid')baseCa=clamp(baseCa,52,68);
    const abilities=abilityFromClub(x,role,seed,baseCa),overall=clamp(avg(abilities),45,96);
    let potential;
    if(prof.type==='wonderkid'){
      potential=Math.max(overall+26,Math.min(98,prof.targetPaMin+(hash(seed+'pa')%prof.targetPaRange)+(tierBonus>0?1:0)));
    }else if(prof.type==='late_bloomer'){
      potential=Math.max(overall+15,Math.min(94,prof.targetPaMin+(hash(seed+'pa')%prof.targetPaRange)));
    }else if(prof.type==='prospect'){
      potential=Math.max(overall+14,Math.min(92,prof.targetPaMin+(hash(seed+'pa')%prof.targetPaRange)));
    }else if(prof.type==='veteran'||prof.type==='vet_reserve'){
      potential=clamp(overall+(hash(seed+'pa')%(prof.paDeltaRange||3)),overall,94);
    }else if(prof.type==='journeyman'){
      potential=clamp(overall+prof.paDeltaMin+(hash(seed+'pa')%prof.paDeltaRange),overall,76);
    }else{
      potential=clamp(overall+prof.paDeltaMin+(hash(seed+'pa')%prof.paDeltaRange),overall,95);
    }
    potential=clamp(Math.max(overall,potential),overall,99);
    const name=`${SURNAMES[(clubIndex+slot*3)%SURNAMES.length]}${GIVEN[(clubIndex*7+slot)%GIVEN.length]}`;
    const appearances=0,form=Number((6.55+(hash(seed+'form')%145)/100).toFixed(2));
    const baseWage=(slot===0||slot===1)?Math.round(overall*3.8):(slot===2)?Math.round(overall*2.2):Math.round(overall*2.8);
    const wage=Math.max(120,Math.round((baseWage+(hash(seed+'wage')%30)*5)/10)*10);
    const value=Math.max(150,Math.round((Math.max(0,overall-40)*120+Math.max(0,potential-50)*160+(slot===2?800:0))/10)*10);
    const hierarchy=slot===0?'领袖核心':(slot===1||slot===3||slot===4)?'主力骨干':slot===2?'绝代新星':'轮换拼图';
    const constitution=slot===0?'铁人底盘':slot===2?'体能充沛':'标准体质';
    const traits=getPlayerTraits(role,prof.type,seed);
    return {
      id:`lp_${x.id}_${slot+1}`,clubId:x.id,name,portraitId:(clubIndex*8+slot)%90,gender:(hash(seed+'gender')%2)?'男':'女',age,nationality:'中国',school:SCHOOLS[hash(seed+'school')%SCHOOLS.length],major:MAJORS[hash(seed+'major')%MAJORS.length],primaryRole:role,roleLabel:ROLE_NAMES[role],secondaryRoles:[ROLE_NAMES[ROLE_ORDER[(slot+2)%ROLE_ORDER.length]]],squadStatus:prof.squadStatus,talentType:prof.type,talentTag:prof.tag,hierarchy,constitution,traits,abilities,attributes:attributesFrom(abilities,seed,x.ratings,age,prof.type),overall,potential,value,wage,contractEnd:'2028-06-30',morale:72+(hash(seed+'morale')%24),fitness:78+(hash(seed+'fitness')%20),form,discipline:72+(hash(seed+'discipline')%24),stats:{appearances,starts:0,wins:0,goals:0,assists:0,projects:0,awards:0,avgRating:form},career:{clubs:1,appearances:18+(hash(seed+'apps')%80),wins:7+(hash(seed+'wins')%32),awards:hash(seed+'awards')%4}
    };
  }
  function buildPlayers(){return CLUBS.flatMap((x,clubIndex)=>Array.from({length:8},(_,slot)=>makeLeaguePlayer(x,clubIndex,slot)));}
  function playerClub(c){
    c = c || root.state?.career || {};
    const kind=c.company?.id||'unicorn',mods=kind==='bigtech'?{delivery:2,stability:3}:kind==='startup'?{insight:2,novelty:3}:{insight:1,delivery:1,pitch:1};
    const ratings={insight:72,delivery:72,stability:72,novelty:72,pitch:72};for(const [k,v] of Object.entries(mods))ratings[k]+=v;
    return {id:'player',name:c.company?.name||'你的公司',short:'我',city:'深圳',tier:'联赛新军',style:'由你定义',focus:'AI 产品 · 新业务',color:'#b9da8e',motto:'这支队伍的传统，将由你的每一次选择写成。',trait:'阵容、项目与战术会决定真正的球队身份。',about:'玩家直属产品团队代表公司出战。通过招募、培养和项目协作建立长期竞争力。',ratings,strength:avg(ratings),you:true};
  }
  function club(c,id){c=c||root.state?.career||{};if(id==='player')return playerClub(c);const x=CLUBS.find(v=>v.id===id);return x?{...clone(x),strength:avg(x.ratings)}:null;}
  function all(c){c=c||root.state?.career||{};return [playerClub(c),...CLUBS.map(x=>({...clone(x),strength:avg(x.ratings)}))];}
  function firstLeg(ids){
    const ring=[...ids],n=ring.length,rounds=[];
    for(let r=0;r<n-1;r++){
      const matches=[];
      for(let i=0;i<n/2;i++){
        let home=ring[i],away=ring[n-1-i];if((r+i)%2){const t=home;home=away;away=t;}
        matches.push({id:`s1_r${r+1}_m${i+1}`,round:r+1,home,away,status:'scheduled',homeScore:null,awayScore:null});
      }
      rounds.push(matches);
      ring.splice(1,0,ring.pop());
    }
    return rounds;
  }
  function schedule(ids,season=1){const first=firstLeg(ids),second=first.map((matches,r)=>matches.map((m,i)=>({id:`s1_r${r+16}_m${i+1}`,round:r+16,home:m.away,away:m.home,status:'scheduled',homeScore:null,awayScore:null})));return [...first,...second].map(round=>round.map(f=>({...f,id:f.id.replace('s1_',`s${season}_`)})));}
  function blankTable(ids){return Object.fromEntries(ids.map(id=>[id,{id,played:0,won:0,drawn:0,lost:0,for:0,against:0,diff:0,points:0,form:[],knockouts:0,knockedOut:0,knockoutDiff:0,knockoutPlayed:0,damageDealt:0,damageTaken:0,damageDiff:0,damagePlayed:0} ]));}
  function ensure(c){
    c=c||root.state?.career||{};
    const ids=['player',...CLUBS.map(x=>x.id)];
    if(!c.league||c.league.version!==1||!Array.isArray(c.league.clubIds)||c.league.clubIds.length!==16)c.league={version:1,name:'产品创新超级联赛',season:1,status:'preseason',currentRound:0,clubIds:ids,rounds:schedule(ids),table:blankTable(ids),createdDay:c.day||1,history:[]};
    c.league.table??=blankTable(ids);c.league.history??=[];
    if(c.league.currentRound<30)c.league.rankingVersion??=2;
    if(!Array.isArray(c.league.players)||c.league.players.length!==CLUBS.length*8)c.league.players=buildPlayers();
    // Historical 2:0/1:1 scores were synthetic. Never reinterpret them as KOs,
    // change their points, or replay an already settled fixture during migration.
    for(const id of ids){const row=c.league.table[id];if(row&&row.knockoutPlayed==null){row.knockouts=0;row.knockedOut=0;row.knockoutPlayed=0;for(const f of c.league.rounds.flat())if(f.status==='played'&&f.scoringVersion>=2&&(f.home===id||f.away===id)){row.knockouts+=f.home===id?(f.homeKnockouts??f.homeScore):(f.awayKnockouts??f.awayScore);row.knockedOut+=f.home===id?(f.awayKnockouts??f.awayScore):(f.homeKnockouts??f.homeScore);row.knockoutPlayed++;}row.knockoutDiff=row.knockouts-row.knockedOut;}}
    for(const id of ids){const row=c.league.table[id];if(row&&row.damagePlayed==null){row.damageDealt=0;row.damageTaken=0;row.damagePlayed=0;for(const f of c.league.rounds.flat())if(f.status==='played'&&f.scoringVersion===3&&(f.home===id||f.away===id)){row.damageDealt=Math.round((row.damageDealt+(f.home===id?f.homeDamage:f.awayDamage))*10)/10;row.damageTaken=Math.round((row.damageTaken+(f.home===id?f.awayDamage:f.homeDamage))*10)/10;row.damagePlayed++;}row.damageDiff=Math.round((row.damageDealt-row.damageTaken)*10)/10;}}
    return c.league;
  }
  function fixtureWinner(f){return f.scoringVersion>=2?(f.winner===f.home||f.winner===f.away?f.winner:null):f.homeScore>f.awayScore?f.home:f.awayScore>f.homeScore?f.away:null;}
  function standings(c){
    c=c||root.state?.career||{};
    const l=ensure(c),byResults=l.rankingVersion===2;
    const rows=Object.values(l.table).map(row=>({...row,headToHead:0,beatenPoints:0,club:club(c,row.id)}));
    const byClub=new Map(rows.map(row=>[row.id,row]));
    for(const fixture of l.rounds.flat()){
      if(fixture.status!=='played')continue;
      const home=byClub.get(fixture.home),away=byClub.get(fixture.away);
      const winner=fixtureWinner(fixture);
      if(winner===fixture.home)home.beatenPoints+=away.points;
      if(winner===fixture.away)away.beatenPoints+=home.points;
      // Compute a mini-table for the entire tied group.
      if(home.points!==away.points||(!byResults&&home.damageDiff!==away.damageDiff))continue;
      if(winner)byClub.get(winner).headToHead+=3;
      else{home.headToHead++;away.headToHead++;}
    }
    return rows.sort((a,b)=>b.points-a.points||
      (byResults?b.headToHead-a.headToHead||b.beatenPoints-a.beatenPoints:b.damageDiff-a.damageDiff||b.headToHead-a.headToHead)||
      l.clubIds.indexOf(a.id)-l.clubIds.indexOf(b.id));
  }
  function fixtures(c,round){c=c||root.state?.career||{};const l=ensure(c),r=Math.max(1,Math.min(30,Number(round)||Math.max(1,l.currentRound+1)));return l.rounds[r-1]||[];}
  function prize(rank){return rank===1?12000:rank===2?8000:rank===3?5500:rank<=8?3500:rank<=12?2000:1200;}
  function seasonSummary(c,season=ensure(c).season){
    const l=ensure(c);let entry=l.history.find(h=>h.season===Number(season));
    if(entry?.summaryVersion===1)return entry;
    if(Number(season)!==l.season||l.currentRound!==30)return entry||null;
    if(l.rounds.flat().length!==240||l.rounds.flat().some(f=>f.status!=='played')||Object.values(l.table).some(r=>r.played!==30))throw Error('本赛季尚有未完成的比赛。');
    const rows=clone(standings(c)),rank=rows.findIndex(r=>r.id==='player')+1,mine=rows[rank-1];
    const completed=l.rounds.flat().filter(f=>(f.home==='player'||f.away==='player')&&f.decision!=='forfeit').length,base=prize(rank);
    const summary={summaryVersion:1,season:l.season,champion:rows[0].id,championName:rows[0].club.name,rank,day:entry?.day??c.day,companyName:mine.club.name,points:mine.points,won:mine.won,lost:mine.lost,damageDiff:mine.damageDiff,standings:rows,table:clone(l.table),rounds:clone(l.rounds),reward:{version:1,base,completed,amount:Math.round(base*completed/30),paid:false}};
    if(entry)Object.assign(entry,summary);else{entry=summary;l.history.unshift(entry);}return entry;
  }
  function claimSeasonReward(c,season=ensure(c).season){
    const entry=seasonSummary(c,Number(season));if(!entry?.reward)throw Error('该赛季没有可结算的奖励。');
    if(entry.reward.paid)return 0;
    if(!Number.isFinite(c.cash)||!Number.isFinite(entry.reward.amount)||entry.reward.amount<0)throw Error('赛季奖励数据无效。');
    const amount=entry.reward.amount;c.cash+=amount;Object.assign(entry.reward,{paid:true,paidDay:c.day});return amount;
  }
  function completeSeason(c){const entry=seasonSummary(c);if(!entry)throw Error('本赛季尚未结束。');claimSeasonReward(c,entry.season);return entry;}
  function startNextSeason(c,season=ensure(c).season){
    const l=ensure(c);if(Number(season)!==l.season)throw Error('赛季已经切换，请查看最新赛程。');
    if(c.combat?.active?.phase==='live'||root.Hackathon?.busy(c))throw Error('请先完成当前比赛。');
    if(l.currentRound!==30)throw Error('请先完成本赛季全部三十轮比赛。');
    const entry=seasonSummary(c),next=l.season+1;if(!entry?.summaryVersion)throw Error('赛季归档尚未完成。');
    claimSeasonReward(c,l.season);
    Object.assign(l,{season:next,status:'preseason',currentRound:0,rankingVersion:2,rounds:schedule(l.clubIds,next),table:blankTable(l.clubIds),createdDay:c.day,nextSeasonNotBefore:c.day+5});delete l.matchdays;
    return next;
  }
  function liveAbilities(p){
    const arch=p.archetype||root.InternPool?.ARCHETYPES?.[p.archetypeId],a=p.realAbilities||arch?.realAbilities||{product:55,ai:55,data:55,execution:55};
    return Object.fromEntries(Object.entries(a).map(([k,v])=>[k,clamp(v,20,99)]));
  }
  function ownMember(c,p){
    c=c||root.state?.career||{};
    const abilities=liveAbilities(p),overall=avg(abilities);
    const arch=p.archetype||root.InternPool?.ARCHETYPES?.[p.archetypeId]||{};
    const archId=arch.id||p.archetypeId||'';
    const stability=arch.stability||70,ratings=playerClub(c).ratings;
    const seed=String(p.id);
    let potential;
    if(archId==='sincere_beginner'){
      potential=clamp(Math.max(overall+34,88+(hash(seed+'pa')%9)),overall,96);
    }else if(archId==='hidden_genius'){
      potential=clamp(Math.max(overall+10,95+(hash(seed+'pa')%5)),overall,99);
    }else if(archId==='rebel_geek'){
      potential=clamp(Math.max(overall+18,88+(hash(seed+'pa')%8)),overall,96);
    }else if(archId==='overachiever'){
      potential=clamp(overall+4+(hash(seed+'pa')%6),overall,94);
    }else if(archId==='gold_plated_hopper'){
      potential=clamp(Math.min(overall+5+(hash(seed+'pa')%4),82),overall,85);
    }else if(archId==='packaging_master'){
      potential=clamp(Math.min(overall+12+(hash(seed+'pa')%7),70),overall,72);
    }else{
      potential=clamp(overall+12+(hash(seed+'pa')%8),overall,90);
    }
    potential=clamp(Math.max(overall,potential),overall,99);
    const primaryRole=abilities.ai>=Math.max(abilities.product,abilities.data,abilities.execution)?'dev':abilities.data>=Math.max(abilities.product,abilities.execution)?'research':abilities.execution>abilities.product?'pitch':'product';
    const talentTag=archId==='sincere_beginner'?'绝代新星':archId==='hidden_genius'?'扫地神僧':archId==='overachiever'?'即战卷王':'团队成员';
    const talentType=archId==='sincere_beginner'?'wonderkid':archId==='hidden_genius'?'prime':'core';
    const hierarchy=archId==='sincere_beginner'?'高潜储备':archId==='hidden_genius'?'主力骨干':archId==='overachiever'?'主力骨干':archId==='packaging_master'?'边缘轮换':archId==='rebel_geek'?'技术先锋':'轮换成员';
    const constitution=archId==='overachiever'?'易感内耗 (脆皮高能)':archId==='hidden_genius'?'铁人底盘':archId==='packaging_master'?'养生体质':'标准体质';
    const traits=getPlayerTraits(primaryRole,archId,seed);
    const value=Math.max(80,Math.round((Math.max(0,overall-35)*110+Math.max(0,potential-50)*140)/10)*10);
    const wage=p.offer?.salary||Math.max(160,Math.round(overall*3));
    return {
      id:`talent_${p.id}`,sourceId:p.id,clubId:'player',name:p.name,portraitId:p.portraitId,gender:p.gender||'—',age:p.age||22,nationality:'中国',school:p.school||'—',major:p.major||'—',primaryRole,roleLabel:p.orgEmployee?.title||p.role||'产品团队成员',secondaryRoles:(p.skills||[]).slice(0,2),squadStatus:'一线队成员',talentType,talentTag,hierarchy,constitution,traits,abilities,attributes:attributesFrom(abilities,seed,ratings,p.age||22,archId),overall,potential,value,wage,contractEnd:'赛季结束',morale:clamp(82-(p.burnout||0)/3,30,98),fitness:clamp(92-(p.burnout||0)/2,25,99),form:7.1,discipline:clamp(stability),stats:{appearances:0,starts:0,wins:0,goals:0,assists:0,projects:0,awards:0,avgRating:7.1},career:{clubs:1,appearances:0,wins:0,awards:0}
    };
  }
  function playerManager(c){
    c=c||root.state?.career||{};
    const p=c.player||{},seed=p.name||'player',abilities={...(p.archetype?.realAbilities||{product:76,ai:p.traitTitle==='技术共鸣'?84:74,data:75,execution:78})},ratings=playerClub(c).ratings,overall=avg(abilities);
    const potential=clamp(Math.max(overall+16,94),overall,99);
    const hierarchy='战队领袖 (队长)';
    const constitution='标准体质';
    const traits=[WORKPLACE_TRAITS.find(t=>t.id==='anchor_calm'),WORKPLACE_TRAITS.find(t=>t.id==='cross_boundary')].filter(Boolean);
    return {id:'player_manager',clubId:'player',name:p.name||'陈默',portraitId:p.gender==='女'?30:32,gender:p.gender||'男',age:27,nationality:'中国',school:p.school||'—',major:p.major||'—',primaryRole:'product',roleLabel:p.rank||'产品经理',secondaryRoles:[p.traitTitle||'团队核心'],squadStatus:'队长',talentType:'core',talentTag:'战队核心',hierarchy,constitution,traits,abilities,attributes:attributesFrom(abilities,seed,ratings,27,'player'),overall,potential,value:Math.round(overall*60+potential*35),wage:0,contractEnd:'长期',morale:clamp(c.spine?.wellbeing||85),fitness:clamp(100-(c.spine?.pressure||0)*.25),form:7.35,discipline:84,stats:{appearances:0,starts:0,wins:0,goals:0,assists:0,projects:(c.products||[]).length,awards:0,avgRating:7.35},career:{clubs:1,appearances:0,wins:0,awards:0},isPlayer:true};
  }
  function squad(c,clubId,people=[]){c=c||root.state?.career||{};const l=ensure(c);return clubId==='player'?[playerManager(c),...(people||[]).filter(p=>p.state==='已入职').map(p=>ownMember(c,p))]:l.players.filter(p=>p.clubId===clubId);}
  function person(c,id,people=[]){c=c||root.state?.career||{};if(id==='player_manager')return playerManager(c);if(String(id).startsWith('talent_')){const p=(people||[]).find(x=>String(x.id)===String(id).slice(7));return p&&p.state==='已入职'?ownMember(c,p):null;}return ensure(c).players.find(p=>p.id===id)||null;}
  function anyPerson(c,id,people=[]){
    c=c||root.state?.career||{};
    const found=person(c,id,people);
    if(found)return found;
    if(id==='player_manager')return playerManager(c);
    const rawId=String(id).startsWith('talent_')?String(id).slice(7):String(id);
    const intern=(people||[]).find(x=>String(x.id)===rawId);
    if(intern){
      const mem=ownMember(c,intern);
      mem.squadStatus=intern.orgEmployee?(intern.orgEmployee.title||'公司内部员工'):(intern.state==='已入职'?'主力成员':(intern.state||'候选人'));
      mem.sourceIntern=intern;
      mem.archetype=intern.archetype||root.InternPool?.ARCHETYPES?.[intern.archetypeId];
      return mem;
    }
    return null;
  }
  const api={METRICS,ROLE_NAMES,CLUBS,ensure,all,club,schedule,standings,fixtures,fixtureWinner,squad,person,anyPerson,ownMember,temperOf,prize,seasonSummary,claimSeasonReward,completeSeason,startNextSeason};
  root.League=api;
  if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);

