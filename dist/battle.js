/* 产品经理模拟器 · 研发评审 Battle
 * 主线调研与竞品分析验收后触发。两轮异议选择均免费，阅读与决策暂停计时，
 * 玩家可带一名在职实习生参会，结果会回写项目、关系与团队心态。
 */
(function(root){
  'use strict';

  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const ROUNDS=[
    {
      id:'feasibility',step:'第一轮',title:'技术可行性',
      objection:'秦锋：知识库检索链路还没压测，多轮对话也容易把上下文撑爆。这个方案按现在的口径，我不敢接。',
      weights:{ai:.55,data:.25,product:.20},
      options:[
        {id:'proof',label:'先做技术验证，用数据说话',desc:'要求研发用最小样本压测关键链路，再决定是否裁剪。',base:58,tech:8,archetype:'rebel_geek',effort:5,quality:5,trust:2,pressure:2,relation:5,morale:2},
        {id:'scope',label:'裁剪范围，先跑通核心闭环',desc:'暂缓多轮对话，只保留检索、引用与反馈闭环。',base:65,product:6,effort:-8,quality:-2,trust:1,pressure:-2,relation:7,morale:1},
        {id:'defend',label:'坚持原方案，当场拆解技术路径',desc:'正面回应每个风险点，坚持完整体验必须进入首版。',base:48,tech:10,archetype:'rebel_geek',effort:9,quality:8,trust:4,pressure:5,relation:-1,morale:3}
      ]
    },
    {
      id:'schedule',step:'第二轮',title:'排期与资源',
      objection:'秦锋：就算方案能做，十个工作日也装不下这些内容。人手不加、范围不动、日期不改，三个条件不可能同时满足。',
      weights:{execution:.50,product:.35,data:.15},
      options:[
        {id:'milestone',label:'拆成灰度里程碑',desc:'把内测口径拆成可验收节点，核心用户先灰度。',base:66,product:6,effort:-5,quality:2,trust:3,pressure:0,relation:6,morale:2},
        {id:'resource',label:'争取研发支援和缓冲',desc:'用风险清单换取一名研发支援，并预留联调缓冲。',base:57,tech:4,effort:-10,quality:4,trust:1,pressure:2,relation:4,morale:3},
        {id:'commit',label:'承诺按期，团队内部消化',desc:'日期和范围都不动，靠产品团队加压把缺口扛下来。',base:62,effort:2,quality:1,trust:4,pressure:8,relation:-4,morale:-6}
      ]
    }
  ];

  function main(c){
    const productId=c.product?.id;
    return [...(c.projects||[])].reverse().find(p=>p.kind==='main'&&(!productId||p.productId===productId));
  }
  function prereqsDone(pr){
    return ['research','analysis'].every(id=>pr?.tasks?.find(t=>t.id===id)?.status==='已验收');
  }
  function ensure(c,pr=main(c)){
    if(!pr||pr.kind!=='main')return null;
    if(!pr.battle){
      const proto=pr.tasks?.find(t=>t.id==='prototype');
      const legacy=proto&&proto.status!=='未开始';
      pr.battle={status:legacy?'已解决':'未触发',round:legacy?ROUNDS.length:0,results:[],openedDay:null,
        total:{effort:0,quality:0,trust:0,pressure:0,relation:0,morale:0},legacy:!!legacy};
    }
    pr.battle.results??=[];
    pr.battle.total??={effort:0,quality:0,trust:0,pressure:0,relation:0,morale:0};
    pr.battle.round??=pr.battle.results.length;
    pr.battle.status??=(pr.battle.round>=ROUNDS.length?'已解决':'未触发');
    return pr.battle;
  }
  function ready(c,pr=main(c)){
    const b=ensure(c,pr);
    return !!(b&&prereqsDone(pr)&&b.status!=='已解决');
  }
  function resolved(c,pr=main(c)){return ensure(c,pr)?.status==='已解决';}
  function current(c,pr=main(c)){
    const b=ensure(c,pr);
    return b&&ROUNDS[Math.min(b.round||0,ROUNDS.length-1)];
  }
  function open(c,pr=main(c)){
    const b=ensure(c,pr);
    if(!prereqsDone(pr))throw Error('先验收「用户需求调研」和「竞品分析」，再进入研发评审。');
    if(b.status==='已解决')return b;
    b.status='进行中';b.openedDay??=c.day;
    return b;
  }
  function helperBonus(p,round,opt){
    if(!p)return 0;
    const ability=Object.entries(round.weights).reduce((s,[k,w])=>s+(p.archetype?.realAbilities?.[k]||0)*w,0);
    let bonus=(ability-55)*.34;
    const arch=p.archetypeId||p.archetype?.id;
    if(opt.archetype&&arch===opt.archetype)bonus+=12;
    if(p.discoveries?.some(x=>x.type==='battle'))bonus+=6;
    if(arch==='packaging_master'&&opt.id==='proof')bonus-=7;
    if(p.mindset?.slacking)bonus-=6;
    return bonus;
  }
  function resolve(c,people,strategyId,helperId){
    const pr=main(c),b=open(c,pr),round=current(c,pr);
    if(!round||b.status==='已解决')throw Error('本次研发评审已经结束。');
    const opt=round.options.find(x=>x.id===strategyId);
    if(!opt)throw Error('请选择回应策略。');
    const helper=helperId!==''&&helperId!=null?(people||[]).find(p=>String(p.id)===String(helperId)&&p.state==='已入职'):null;
    root.Career.spend(c,1);

    let score=opt.base+helperBonus(helper,round,opt);
    const trait=c.player?.traitTitle||'';
    if(opt.tech&&trait.includes('技术'))score+=opt.tech;
    if(opt.product&&trait.includes('敏捷'))score+=opt.product;
    score=Math.round(clamp(score,20,99));
    const level=score>=72?'说服':score>=58?'折中':'失利';
    const factor=level==='说服'?1:(level==='折中'?0.55:-0.45);
    const delta={
      effort:Math.round(opt.effort*(level==='失利'?1.35:(level==='折中'?0.8:1))),
      quality:Math.round(opt.quality*factor),
      trust:Math.round(opt.trust*factor),
      pressure:Math.round(opt.pressure*(level==='失利'?1.25:1))+(level==='失利'?3:0),
      relation:Math.round(opt.relation*factor),
      morale:Math.round(opt.morale*factor)
    };
    if(level==='失利'){delta.effort+=6;delta.quality-=2;delta.trust-=1;delta.relation-=2;}
    const result={round:round.id,title:round.title,strategy:opt.label,helperId:helper?.id??null,helperName:helper?.name||'未带成员',score,level,delta,day:c.day};
    b.results.push(result);
    for(const k of Object.keys(b.total))b.total[k]+=delta[k]||0;

    if(helper){
      if(helper.mindset)helper.mindset.morale=clamp((helper.mindset.morale??60)+delta.morale,0,100);
      helper.development?.log?.unshift({day:c.day,text:`参与${round.title}研发评审：${level}，获得跨团队协作经验`});
    }
    root.Spine?.onBattleResult?.(c,result);
    b.round++;
    if(b.round>=ROUNDS.length){
      b.status='已解决';b.finishedDay=c.day;
      const proto=pr.tasks.find(t=>t.id==='prototype');
      if(proto){proto.effort=Math.max(35,proto.effort+b.total.effort);proto.battleQualityBonus=(proto.battleQualityBonus||0)+b.total.quality;}
      c.events?.unshift({day:c.day,lines:[`研发评审结束：两轮平均 ${Math.round(b.results.reduce((s,x)=>s+x.score,0)/b.results.length)} 分，需求文档与原型已解锁。`]});
    }
    return result;
  }

  root.Battle={ROUNDS,ensure,ready,resolved,current,open,resolve,prereqsDone};
})(typeof window!=='undefined'?window:globalThis);
