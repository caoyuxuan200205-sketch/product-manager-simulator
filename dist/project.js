(function(root){
  'use strict';
  const skills={product:'产品理解',ai:'技术应用',data:'分析能力',execution:'执行能力'};
  const JOB_FAMILIES={product:'产品',algorithm:'算法',frontend:'前端/客户端',backend:'后端',design:'设计',qa:'测试与质量',data:'数据',operations:'运营'};
  const COLLABORATION_EFFECTS={
    algorithm:'模型方案与技术可行性',frontend:'客户端交付与交互还原',backend:'接口、服务与排期保障',design:'体验方案与视觉还原',
    qa:'稳定性验证与上线把关',data:'需求判断与指标可信度',operations:'种子用户与上线增长'
  };
  const TASK_STAFFING={
    research:['product','data','operations'],analysis:['product','data'],prototype:['product','design','frontend'],acceptance:['qa','frontend','backend'],
    retrospect:['product','data','operations'],rag:['algorithm','backend','data'],security:['backend','qa','product'],launch:['frontend','backend','qa','operations'],
    diagnose:['product','data','qa'],repair:['algorithm','backend','qa'],tpl:['product','design'],audit:['operations','qa'],intake:['product','backend'],kb:['product','operations'],
    rbac:['product','backend'],config:['frontend','backend'],scene:['product','data'],wire:['algorithm','backend','qa'],track:['data','frontend'],dict:['data','product'],
    route:['algorithm','backend'],cost:['backend','data'],ticket:['data','operations'],alert:['data','algorithm'],tag:['algorithm','product'],page:['product','design','frontend'],
    flow:['product','frontend','backend'],guard:['algorithm','qa','data'],model:['product','backend'],sla:['backend','qa','operations'],process:['product','operations'],
    dialog:['product','design','algorithm'],eval:['data','qa','operations'],asset:['data','backend'],metric:['data','backend'],retrieval:['algorithm','backend','data'],benchmark:['algorithm','qa','data'],
    creative:['product','design','data'],pipeline:['algorithm','frontend','operations'],journey:['product','data','operations'],agent:['algorithm','backend','product']
  };
  function jobFamilyOf(p){
    if(!p)return 'product';if(p.isPlayer||p==='player')return 'product';if(p.orgEmployee?.jobFamilyId)return p.orgEmployee.jobFamilyId;
    if(root.OrgChart?.jobFamilyOf)return root.OrgChart.jobFamilyOf(p);
    const text=`${p.role||''} ${(p.skills||[]).join(' ')} ${p.major||''}`.toLowerCase();
    if(/测试|质量|安全|评测|qa/.test(text))return 'qa';if(/运营|增长|发行|内容/.test(text))return 'operations';if(/视觉|交互|设计|美术|ui\/ux/.test(text))return 'design';if(/后端|服务端|java|golang|数据库/.test(text))return 'backend';if(/前端|客户端|web|unity|全栈/.test(text))return 'frontend';if(/算法|模型|nlp|推荐|机器学习|推理|agent\s*研发|架构/.test(text)&&!/产品运营/.test(text))return 'algorithm';if(/数据分析|数据产品|统计|sql|数据科学/.test(text))return 'data';return 'product';
  }
  function staffingRequirements(t){
    if(TASK_STAFFING[t.id])return [...TASK_STAFFING[t.id]];
    const out=[];if((t.weights?.product||0)>=.3)out.push('product');if((t.weights?.ai||0)>=.3)out.push('algorithm','backend');if((t.weights?.data||0)>=.3)out.push('data');if((t.weights?.execution||0)>=.45)out.push('frontend','qa');
    return [...new Set(out)].slice(0,4).length?[...new Set(out)].slice(0,4):['product'];
  }
  function ensureTaskCollaboration(t){
    t.collaboration??={};
    for(const id of staffingRequirements(t).filter(x=>x!=='product'))t.collaboration[id]??={status:'未申请',requestedDay:null,readyDay:null};
    return t.collaboration;
  }
  function collaborationRows(c,t){
    const state=ensureTaskCollaboration(t);
    return staffingRequirements(t).filter(id=>id!=='product').map(id=>({id,label:JOB_FAMILIES[id],effect:COLLABORATION_EFFECTS[id],...state[id]}));
  }
  function requestCollaboration(c,t,family){
    const rows=collaborationRows(c,t),row=rows.find(x=>x.id===family),entry=t.collaboration?.[family];
    if(!row||!entry)throw Error('当前任务不需要这项专业协作。');
    if(entry.status!=='未申请')throw Error(entry.status==='已确认'?'该协作方已经确认参与。':'协作申请已经发出。');
    root.Career.spend(c,1);
    const trust=Number(c.spine?.boss?.trust??50),delay=trust>=75?0:trust>=45?1:2;
    Object.assign(entry,{status:delay?'协调中':'已确认',requestedDay:c.day,readyDay:c.day+delay,notified:false});
    return delay?`${row.label}协作申请已发出，预计第 ${entry.readyDay} 个工作日到位。`:`${row.label}协作方已确认参与。`;
  }
  function escalateCollaboration(c,t,family){
    const row=collaborationRows(c,t).find(x=>x.id===family),entry=t.collaboration?.[family];
    if(!row||!entry||entry.status!=='协调中')throw Error('当前没有可以升级协调的申请。');
    root.Career.spend(c,1);entry.status='已确认';entry.readyDay=c.day;entry.escalated=true;entry.notified=true;
    return `你升级协调了${row.label}资源，对方已确认加入当前任务。`;
  }
  function staffing(c,people,t,includePlayer=false){
    ensureTaskSeats(t);ensureTaskCollaboration(t);
    const hasProduct=includePlayer||t.seats.some(s=>s.unlocked&&s.assignee!==null),families=new Set(hasProduct?['product']:[]);
    for(const row of collaborationRows(c,t))if(row.status==='已确认')families.add(row.id);
    const required=staffingRequirements(t),matched=required.filter(id=>families.has(id)),ratio=matched.length/Math.max(1,required.length);
    const speedMul=Math.round((.90+ratio*.20)*100)/100,qualityDelta=Math.round(-3+ratio*7);
    const external=collaborationRows(c,t),pending=external.filter(x=>x.status==='协调中').length,unrequested=external.filter(x=>x.status==='未申请').length;
    return {required,matched,missing:required.filter(id=>!families.has(id)),families:[...families],external,ratio,speedMul,qualityDelta,label:!hasProduct?'产品团队尚未入场':ratio>=.99?'跨部门协作就绪':pending?'协作资源协调中':unrequested?'仍有协作尚未申请':'当前协作可用'};
  }
  function staffingSummary(c,people,pr){
    const snapshots=pr.tasks.map(t=>t.staffingSnapshot||staffing(c,people,t)),ratio=snapshots.reduce((s,x)=>s+x.ratio,0)/Math.max(1,snapshots.length),families=new Set(['product']),requiredFamilies=new Set(pr.tasks.flatMap(staffingRequirements));
    for(const snapshot of snapshots)for(const id of snapshot.matched||[])families.add(id);
    const fraction=(list,neutral)=>{const relevant=list.filter(x=>requiredFamilies.has(x));return relevant.length?relevant.filter(x=>families.has(x)).length/relevant.length:neutral;};
    const user=fraction(['product','design','data','operations'],.4),engineering=fraction(['algorithm','frontend','backend','qa'],.35),growth=fraction(['product','data','operations'],.4);
    const valueDelta=Math.round((user-.4)*10),reliabilityDelta=Math.round((engineering-.35)*10),growthDelta=Math.round((growth-.4)*8);
    return {ratio:Math.round(ratio*100),families:[...families],missing:[...requiredFamilies].filter(x=>!families.has(x)),valueDelta,reliabilityDelta,growthDelta,label:ratio>=.8?'跨部门协作成熟':ratio>=.5?'核心协作基本到位':'协作资源存在明显缺口'};
  }

  /* ===================== 科技树：主干定义 =====================
   * 8 条主干覆盖真实 AI 产品版图。batch = 该主干开放所需阶段（阶段不到时，
   * 累计结项到 (batch-1)*2 个节点也会开放，保证第 1 阶段内视野能逐步打开）。
   */
  const TRACKS={
    content: {name:'AIGC 内容',       icon:'trkContent',  batch:1, desc:'批量内容生产与内容流水线'},
    bizmid:  {name:'业务中台',         icon:'trkBizmid',   batch:1, desc:'可复用的业务能力中心'},
    admin:   {name:'企业后台',         icon:'trkAdmin',    batch:1, desc:'权限、流程与资源管理'},
    app:     {name:'C 端 AI 应用',     icon:'trkApp',      batch:2, desc:'面向真实用户的对话与多模态产品'},
    data:    {name:'数据与算法中台',   icon:'trkData',     batch:2, desc:'数据资产化与算法服务化'},
    platform:{name:'AI 平台与基建',    icon:'trkPlatform', batch:3, desc:'模型网关、RAG 与 Agent 平台'},
    game:    {name:'游戏 AI',          icon:'trkGame',     batch:3, desc:'游戏内交互、买量与研发提效'},
    industry:{name:'行业与出海',       icon:'trkIndustry', batch:4, desc:'垂类行业方案与本地化'}
  };

  /* 难度层参数。score 阈值按真实匹配分区间（实测 46–91）标定，
     不是拍脑袋的 200+，否则所有节点会永久锁死。 */
  const TIER={
    1:{label:'入门',days:5, base:820, rate:15,minQuality:60,minRetained:1,seatsMax:2,late:.25,trust:0, score:55,stage:1,mastery:20},
    2:{label:'熟练',days:8, base:2250,rate:35,minQuality:70,minRetained:2,seatsMax:3,late:.25,trust:55,score:65,stage:2,mastery:15},
    3:{label:'精通',days:13,base:5200,rate:70,minQuality:80,minRetained:3,seatsMax:3,late:.40,trust:70,score:75,stage:3,mastery:10},
    4:{label:'合流',days:15,base:6300,rate:80,minQuality:85,minRetained:3,seatsMax:3,late:.50,trust:80,score:80,stage:4,mastery:10}
  };

  /* 重复接取的衰减：第 n 次完成的收益 / 熟练度系数 */
  const DECAY=[1,1,.6,.3,.15];
  const MASTERY_MUL=[1,1,.5,.25,0];

  // 每条主干的三个节点名（T1 有完整任务表，T2/T3 先在树上占位）
  const TRACK_NODES={
    content:['图文内容批量生成','AI 漫剧单集流水线','漫剧工业化生产线'],
    bizmid:['统一工单与客服','用户中心与权益','交易与履约中台'],
    admin:['后台管理台','BPM 流程引擎与 OA','ERP / WMS 供应链'],
    app:['内部效率助手','对话式用户助手','多模态角色 / 陪伴产品'],
    data:['埋点与指标口径','数据中台（资产化）','算法中台'],
    platform:['模型接入网关','RAG 知识库与评测集','Agent 平台'],
    game:['游戏客服与舆情','AI 买量素材流水线','智能 NPC / AI 队友'],
    industry:['电商商品打标与详情页','AI 导购 Agent','行业 / 出海本地化方案']
  };

  // T1 节点的任务表：每个节点的任务形态都不同，避免"换个名字的同一套活"
  const T1_TASKS={
    content:[
      {id:'tpl',  name:'文案模板与风格字典',    deps:[],       weights:{product:.5,execution:.5},effort:40},
      {id:'audit',name:'批量产出与合规审核',    deps:['tpl'],  weights:{ai:.5,execution:.5},    effort:42}
    ],
    bizmid:[
      {id:'intake',name:'多渠道工单接入',       deps:[],         weights:{product:.6,execution:.4},effort:42},
      {id:'kb',    name:'自助知识库与满意度回访',deps:['intake'], weights:{ai:.5,product:.5},      effort:44}
    ],
    admin:[
      {id:'rbac',  name:'角色与权限模型',       deps:[],        weights:{product:.7,execution:.3},effort:40},
      {id:'config',name:'菜单路由与字段配置',   deps:['rbac'],  weights:{product:.4,execution:.6},effort:42}
    ],
    app:[
      {id:'scene', name:'问答场景与语料梳理',   deps:[],        weights:{product:.65,execution:.35},effort:38},
      {id:'wire',  name:'接通知识库与上线验证', deps:['scene'], weights:{ai:.5,execution:.5},       effort:44}
    ],
    data:[
      {id:'track', name:'埋点梳理与补埋',       deps:[],        weights:{data:.7,execution:.3},effort:40},
      {id:'dict',  name:'指标字典与口径对齐',   deps:['track'], weights:{data:.6,product:.4},  effort:42}
    ],
    platform:[
      {id:'route', name:'多模型路由与配额',     deps:[],        weights:{ai:.6,execution:.4},effort:44},
      {id:'cost',  name:'调用成本与稳定性看板', deps:['route'], weights:{ai:.4,data:.6},     effort:42}
    ],
    game:[
      {id:'ticket',name:'玩家工单与行为分析',   deps:[],         weights:{data:.6,product:.4},effort:42},
      {id:'alert', name:'异常行为监控与预警',   deps:['ticket'], weights:{data:.5,ai:.5},      effort:44}
    ],
    industry:[
      {id:'tag',   name:'类目打标与卖点抽取',   deps:[],       weights:{ai:.5,product:.5},     effort:40},
      {id:'page',  name:'详情页智能排版',       deps:['tag'],  weights:{product:.6,execution:.4},effort:42}
    ]
  };

  // 跨主干合流节点：两条主干的 T2 都完成后解锁
  const FUSED=[
    {id:'fzContent', name:'内容中台',        from:['content','bizmid']},
    {id:'fzDecision',name:'智能决策中台',    from:['platform','data']},
    {id:'fzGameAI',  name:'游戏 AI 中台',    from:['game','platform']},
    {id:'fzLive',    name:'数字人直播电商',  from:['industry','content']},
    {id:'fzFinance', name:'业财一体化平台',  from:['admin','bizmid']},
    {id:'fzPublish', name:'出海游戏发行平台',from:['game','industry']}
  ];

  const nodeId=(track,tier)=>tier===1?track+'_t1':track+'_t'+tier;

  const templates=[
    {id:'research',name:'用户需求调研',deps:[],weights:{product:.65,execution:.35},effort:55},
    {id:'analysis',name:'竞品分析',deps:[],weights:{data:.7,product:.3},effort:55},
    {id:'prototype',name:'需求文档与原型',deps:['research','analysis'],weights:{product:.6,execution:.4},effort:65},
    {id:'acceptance',name:'测试与验收',deps:['prototype'],weights:{ai:.5,execution:.5},effort:45}
  ];

  const stage2Templates=[
    {id:'retrospect',name:'内测数据复盘',deps:[],weights:{data:.6,product:.4},effort:65},
    {id:'rag',name:'RAG 效果优化',deps:['retrospect'],weights:{ai:.55,data:.45},effort:80},
    {id:'security',name:'权限与安全方案',deps:['retrospect'],weights:{product:.5,execution:.5},effort:65},
    {id:'launch',name:'灰度上线',deps:['rag','security'],weights:{execution:.6,product:.4},effort:75}
  ];

  const recoveryTemplates=[
    {id:'diagnose',name:'交付问题复盘',deps:[],weights:{data:.4,product:.6},effort:38},
    {id:'repair',name:'核心问题修复',deps:['diagnose'],weights:{execution:.55,ai:.45},effort:48}
  ];

  // 产品不是任意文本拼接：每层选择都映射到真实的范围、风险与上线指标。
  const PRODUCT_CHOICES={
    categories:[
      {id:'work',name:'企业与效率',tag:'B 端',scale:1.05,desc:'把重复流程交给 AI，价值需在工作流中被验证。'},
      {id:'guide',name:'AI 智慧讲解',tag:'文旅',scale:1.22,desc:'把场景、内容与个性化讲解结合，体验与准确性同样重要。'},
      {id:'game',name:'游戏 AI',tag:'游戏',scale:1.36,desc:'互动感和长期留存更关键，机制必须经得起真实玩家检验。'},
      {id:'social',name:'社交与陪伴',tag:'社交',scale:1.48,desc:'增长潜力高，但安全感、边界与社区氛围决定口碑。'},
      {id:'video',name:'视频与内容',tag:'内容',scale:1.30,desc:'创作效率和表达控制感必须同时成立。'},
      {id:'service',name:'客户服务与运营',tag:'业务',scale:1.28,desc:'直接改善服务效率，正确率和人工兜底缺一不可。'}
    ],
    topics:{
      work:[
        {id:'sales_followup',name:'销售跟进智能体',desc:'从会议纪要到客户跟进草稿，减少销售遗漏。'},
        {id:'knowledge_copilot',name:'企业知识 Copilot',desc:'把制度、产品资料和案例变成可追溯回答。'},
        {id:'meeting_assistant',name:'会议行动项助手',desc:'自动提取决策、待办与责任人，推动会后协作。'}
      ],
      guide:[
        {id:'museum_guide',name:'博物馆 AI 智慧讲解',desc:'基于展品与游客兴趣生成多层次讲解路线。'},
        {id:'scenic_guide',name:'景区多语种导览',desc:'结合位置、客流和偏好提供实时讲解。'},
        {id:'exhibition_guide',name:'展会智能讲解员',desc:'帮助观众理解展商、产品与现场议程。'}
      ],
      game:[
        {id:'npc_companion',name:'AI NPC 与剧情伙伴',desc:'让角色能记住玩家选择并推进剧情关系。'},
        {id:'teamplay_coach',name:'多人游戏战术助手',desc:'在对局后提供复盘、配合和成长建议。'},
        {id:'game_service',name:'游戏客服与社区助手',desc:'更快处理高频问题与社区风险。'}
      ],
      social:[
        {id:'interest_match',name:'兴趣社交匹配',desc:'让新用户基于共同话题更快建立连接。'},
        {id:'virtual_companion',name:'虚拟陪伴角色',desc:'提供连续记忆、情绪回应与明确边界。'},
        {id:'group_assistant',name:'群聊协作助手',desc:'整理讨论、沉淀共识并推动群体行动。'}
      ],
      video:[
        {id:'video_copilot',name:'短视频创作 Copilot',desc:'从选题、脚本到剪辑建议的一体化创作。'},
        {id:'interactive_drama',name:'互动短剧体验',desc:'让观众在剧情节点参与选择并形成分享。'},
        {id:'video_learning',name:'知识视频智能讲解',desc:'把长视频转为可问答、可练习的学习体验。'}
      ],
      service:[
        {id:'service_quality',name:'客服质检与辅导',desc:'识别服务风险并给一线人员可执行建议。'},
        {id:'after_sales',name:'售后问题诊断助手',desc:'基于订单与历史问题缩短解决路径。'},
        {id:'ops_console',name:'运营异常预警台',desc:'从数据波动中定位可优先处理的风险。'}
      ]
    },
    audiences:[
      {id:'sales',name:'一线销售',need:'会后跟进与客户信息整理'},
      {id:'creator',name:'内容创作者',need:'从灵感到可发布作品的快速迭代'},
      {id:'operator',name:'运营与客服',need:'高频问题处理与流程协同'},
      {id:'young',name:'年轻职场人',need:'工作信息、任务和知识的轻量管理'},
      {id:'visitor',name:'游客与展馆观众',need:'在现场获得可信、有趣且适合自己的讲解'},
      {id:'gamer',name:'核心游戏玩家',need:'更沉浸的互动体验与可复盘的成长'},
      {id:'social_user',name:'社交活跃用户',need:'更自然的连接、表达与关系维护'},
      {id:'video_user',name:'视频创作者与观众',need:'更快创作或更有效理解视频内容'}
    ],
    jobs:[
      {id:'knowledge',name:'找对信息',value:'把分散知识变成可执行答案'},
      {id:'followup',name:'完成下一步',value:'把沟通结果变成可跟进的行动'},
      {id:'create',name:'产出内容',value:'把想法快速变成可编辑初稿'},
      {id:'service',name:'解决问题',value:'让用户更快获得可靠服务'},
      {id:'guide',name:'听懂眼前内容',value:'把空间、展品或视频内容转成个性化理解'},
      {id:'play',name:'获得沉浸互动',value:'让玩家或社交用户持续参与并形成关系'}
    ],
    scopes:[
      {id:'focus',name:'聚焦 MVP',risk:'覆盖面有限，但上线更稳',activation:4,retention:7,satisfaction:5},
      {id:'balance',name:'平衡版本',risk:'价值与复杂度相对均衡',activation:8,retention:3,satisfaction:2},
      {id:'bold',name:'激进探索',risk:'想象力更强，但体验与交付风险更高',activation:14,retention:-5,satisfaction:-7}
    ]
  };
  const ITERATION_OPTIONS={
    activation:{name:'缩短首次价值路径',desc:'让用户更快完成第一次关键任务。',boost:{activation:12,retention:3,satisfaction:2}},
    retention:{name:'打磨高频使用闭环',desc:'让有价值的场景在一周内被反复使用。',boost:{activation:4,retention:12,satisfaction:4}},
    satisfaction:{name:'提升结果可靠性',desc:'降低错误与不确定感，补齐人工确认和兜底。',boost:{activation:3,retention:5,satisfaction:13}}
  };
  const choice=(list,id)=>list.find(x=>x.id===id)||list[0];
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const productTaskName=(task,product,kind='main')=>{
    const audience=product.audience.name,job=product.job.name,topic=product.topic?.name||job;
    if(kind==='main2'){
      const iteration=product.iteration?.id;
      const names={
        activation:{retrospect:'首日激活漏斗复盘',rag:'首次价值路径优化',security:'新手引导与人工兜底',launch:'分群灰度与激活验证'},
        retention:{retrospect:'高频使用行为复盘',rag:'核心流程连续性优化',security:'连续使用与数据保护',launch:'留存分群灰度验证'},
        satisfaction:{retrospect:'用户负反馈与错误归因',rag:'AI 结果可靠性优化',security:'人工确认与风险兜底',launch:'质量门禁与灰度上线'}
      };
      return names[iteration]?.[task.id]||task.name;
    }
    return ({
      research:`${audience}访谈与「${topic}」痛点验证`,
      analysis:`「${topic}」替代方案与竞品分析`,
      prototype:`${product.name} MVP 需求与原型`,
      acceptance:`${product.name} 内测验收与上线准备`
    })[task.id]||task.name;
  };
  const productPhaseName=(product,kind)=>`${product.name} · ${{main:'MVP 内测',main2:'V1.0 正式上线',main_recovery:'MVP 整改',main2_recovery:'V1.0 整改'}[kind]||catalog[kind]?.name||'项目交付'}`;

  const T2_TASKS={
    content:[{id:'flow',name:'内容生产编排',deps:[],weights:{product:.5,execution:.5},effort:58},{id:'guard',name:'质量与合规门禁',deps:['flow'],weights:{ai:.45,data:.55},effort:62}],
    bizmid:[{id:'model',name:'领域模型与服务边界',deps:[],weights:{product:.65,execution:.35},effort:60},{id:'sla',name:'服务等级与异常闭环',deps:['model'],weights:{data:.45,execution:.55},effort:60}],
    admin:[{id:'process',name:'跨部门流程建模',deps:[],weights:{product:.6,execution:.4},effort:62},{id:'audit',name:'审计与配置发布',deps:['process'],weights:{data:.4,execution:.6},effort:58}],
    app:[{id:'dialog',name:'多轮对话体验设计',deps:[],weights:{product:.6,ai:.4},effort:62},{id:'eval',name:'真实用户灰度评测',deps:['dialog'],weights:{data:.55,execution:.45},effort:60}],
    data:[{id:'asset',name:'数据资产目录',deps:[],weights:{data:.7,product:.3},effort:60},{id:'metric',name:'指标服务与血缘',deps:['asset'],weights:{data:.65,execution:.35},effort:64}],
    platform:[{id:'retrieval',name:'检索链路与切片策略',deps:[],weights:{ai:.65,data:.35},effort:66},{id:'benchmark',name:'评测集与回归机制',deps:['retrieval'],weights:{ai:.45,data:.55},effort:62}],
    game:[{id:'creative',name:'买量素材策略实验',deps:[],weights:{data:.5,product:.5},effort:60},{id:'pipeline',name:'素材生成与投放流水线',deps:['creative'],weights:{ai:.55,execution:.45},effort:64}],
    industry:[{id:'journey',name:'行业用户决策旅程',deps:[],weights:{product:.65,data:.35},effort:60},{id:'agent',name:'垂类 Agent 方案验证',deps:['journey'],weights:{ai:.55,execution:.45},effort:66}]
  };

  const catalog={
    main:{name:'AI 知识助手 V0.1 内测',required:true,days:10,base:3500,rate:60,minRetained:1,minQuality:65,latePenalty:.25,
      description:'上级指派：完成核心产品内测，是本阶段必须交付的主线。',tasks:templates},
    main2:{name:'AI 知识助手 V1.0 正式上线',required:true,stageMain:2,days:14,base:6200,rate:75,minRetained:2,minQuality:72,latePenalty:.35,
      description:'上级指派：把内测版本推向真实用户，完成效果、安全与灰度上线闭环。',tasks:stage2Templates},
    main_recovery:{name:'阶段一交付整改',required:true,recovery:true,hidden:true,days:5,base:600,rate:10,minRetained:1,minQuality:60,latePenalty:.5,
      description:'绩效整改：复盘失败原因并完成核心问题修复。',tasks:recoveryTemplates},
    main2_recovery:{name:'V1.0 上线整改',required:true,recovery:true,hidden:true,stageMain:2,days:5,base:800,rate:12,minRetained:2,minQuality:60,latePenalty:.5,
      description:'绩效整改：修复上线阶段的关键问题并重新完成交付验证。',tasks:recoveryTemplates},
    // 旧档的 3 个支线并入科技树（track/tier 补齐，保持可玩与存档兼容）
    feedback:{name:'用户反馈专项',track:'content',tier:1,legacy:true,days:5,base:800,rate:15,minQuality:60,minRetained:1,latePenalty:.25,
      description:'周期短、收入较低，适合新人练习产品理解和执行。',
      tasks:[{id:'sort',name:'反馈归类与优先级',deps:[],weights:{product:.6,execution:.4},effort:40},{id:'report',name:'改进建议汇报',deps:['sort'],weights:{product:.7,data:.3},effort:35}]},
    metrics:{name:'运营数据诊断',track:'data',tier:1,legacy:true,days:7,base:1400,rate:25,minQuality:60,minRetained:1,latePenalty:.25,
      description:'收益适中，侧重分析能力；两项分析可并行，但会占用更多成员。',
      tasks:[{id:'clean',name:'数据清洗',deps:[],weights:{data:.8,execution:.2},effort:50},{id:'funnel',name:'转化漏斗分析',deps:[],weights:{data:.7,product:.3},effort:55},{id:'insight',name:'诊断结论',deps:['clean','funnel'],weights:{data:.6,product:.4},effort:40}]},
    automation:{name:'AI 自动化小工具',track:'platform',tier:1,legacy:true,days:8,base:2000,rate:30,minQuality:60,minRetained:1,latePenalty:.25,
      description:'收益更高、工作量更大，侧重技术应用，需要留足返工时间。',
      tasks:[{id:'design',name:'自动化方案设计',deps:[],weights:{ai:.7,product:.3},effort:60},{id:'build',name:'工具搭建与调试',deps:['design'],weights:{ai:.8,execution:.2},effort:75},{id:'release',name:'使用验证与交付',deps:['build'],weights:{ai:.5,execution:.5},effort:50}]}
  };

  // 把科技树节点注册进 catalog（保持 catalog[kind] 旧接口，create/finish 零改动）
  for(const [track,names] of Object.entries(TRACK_NODES)){
    names.forEach((name,i)=>{
      const tier=i+1, p=TIER[tier], id=nodeId(track,tier);
      const prev=tier===1?null:nodeId(track,tier-1);
      catalog[id]={
        name, track, tier, label:p.label,
        days:p.days, base:p.base, rate:p.rate,
        minQuality:p.minQuality, minRetained:p.minRetained, seatsMax:p.seatsMax, latePenalty:p.late,
        masteryGain:p.mastery,
        requires:{trust:p.trust, score:p.score, stage:p.stage, node:prev},
        description:`${TRACKS[track].name} · ${p.label}层`,
        tasks:(tier===1?T1_TASKS[track]:tier===2?T2_TASKS[track]:[]).map(t=>({...t,track})),
        planned:tier>2
      };
    });
  }
  FUSED.forEach(f=>{
    const p=TIER[4];
    catalog[f.id]={name:f.name,track:f.from[0],fuse:f.from.slice(),tier:4,label:p.label,
      days:p.days,base:p.base,rate:p.rate,minQuality:p.minQuality,minRetained:p.minRetained,
      seatsMax:p.seatsMax,latePenalty:p.late,
      requires:{trust:p.trust,score:p.score,stage:p.stage,node:null},
      description:'跨主干合流节点',tasks:[],planned:true};
  });

  // 主干 → 各层节点 id（含并入的旧支线）
  const BY_TRACK={};
  for(const [id,spec] of Object.entries(catalog)){
    if(!spec.track)continue;
    const g=BY_TRACK[spec.track]??={};
    (g[spec.tier??1]??=[]).push(id);
  }
  for(const g of Object.values(BY_TRACK))for(const k of Object.keys(g))g[k].sort((a,b)=>(catalog[a].planned?1:0)-(catalog[b].planned?1:0));

  function ensureTaskSeats(t){
    if(!t.seats || !Array.isArray(t.seats) || t.seats.length !== 3){
      t.seats = [
        { id: 1, unlocked: true, assignee: (t.owner !== undefined && t.owner !== null) ? t.owner : null },
        { id: 2, unlocked: false, assignee: null },
        { id: 3, unlocked: false, assignee: null }
      ];
    }
    // 同步 owner 属性，保证旧代码与测试的单 owner 兼容
    const firstIntern = t.seats.find(s => s.assignee !== null && s.assignee !== 'player');
    if(firstIntern) t.owner = firstIntern.assignee;
    else if(t.seats.some(s => s.assignee === 'player')) t.owner = 'player';
    else t.owner = null;
  }

  // 主干熟练度（0–100）：只加质量与效率，不加收益
  const masteryOf=(c,track)=>track&&c.tracks?(c.tracks.mastery[track]||0):0;

  function create(c,people,kind){
    const spec=catalog[kind];
    const track=spec.track||null;
    const m=masteryOf(c,track);
    let effortMul=1-m*0.0015;                         // 满熟练 -15% 工作量
    if(spec.required&&c.nextMainEffortMul){effortMul*=c.nextMainEffortMul;delete c.nextMainEffortMul;}
    const run=(c.tracks?.done?.[kind]?.count||0)+1;   // 第几次做这个节点
    const productName=spec.required&&c.product?.name
      ? productPhaseName(c.product,kind)
      : spec.name;
    c.projectSeq=(c.projectSeq||0)+1;
    const project={
      id:`project_${c.projectSeq}`,
      kind,track,tier:spec.tier||null,label:spec.label||'',run,
      productId:spec.required?(c.product?.id||null):null,
      name:productName,round:run,startDay:c.day,dueDay:c.day+spec.days-1,settled:false,
      qualityBonus:Math.round(m*0.15),                // 满熟练 +15 分交付质量
      tasks:spec.tasks.map(t=>({
        ...t,effort:Math.max(20,Math.round(t.effort*effortMul)),
        name:spec.required&&c.product?productTaskName(t,c.product,kind):t.name,
        progress:0,status:'未开始',owner:null,
        seats:[
          {id:1,unlocked:true,assignee:null},
          {id:2,unlocked:false,assignee:null},
          {id:3,unlocked:false,assignee:null}
        ],
        qualityTotal:0,contributed:0,participants:[],reviews:0,guidance:0
      })),
      baseline:Object.fromEntries(people.filter(p=>p.state==='已入职').map(p=>[p.id,average(p.archetype.realAbilities)]))
    };
    return project;
  }

  function createProduct(c,people,input={}){
    ensure(c,people);
    if(!canCreateProduct(c))throw Error('当前产品还没有完成正式上线，暂时不能同时创建新的产品主线。');
    const name=String(input.name||'').trim().slice(0,18);
    if(name.length<2)throw Error('请为你的产品取一个至少 2 个字的名字。');
    const category=choice(PRODUCT_CHOICES.categories,input.category);
    const topic=choice(PRODUCT_CHOICES.topics[category.id]||[],input.topic);
    if(!topic)throw Error('请先选择一个具体产品选题。');
    const audience=choice(PRODUCT_CHOICES.audiences,input.audience);
    const job=choice(PRODUCT_CHOICES.jobs,input.job);
    const scope=choice(PRODUCT_CHOICES.scopes,input.scope);
    const previousCount=c.products?.length||0;
    const product={id:`product_${c.day}_${previousCount+1}`,name,category,topic,audience,job,scope,createdDay:c.day,status:'需求评审中',launches:[]};
    c.products??=[];
    c.products.push(product);
    c.product=product;
    let main=previousCount===0?c.projects.find(p=>p.kind==='main'&&!p.productId&&!p.settled):null;
    if(!main){
      main=create(c,people,'main');
      c.projects.push(main);
    }
    if(main){
      main.name=productPhaseName(product,'main');main.productName=name;main.productId=product.id;
      main.tasks.forEach(t=>t.name=productTaskName(t,product));
      c.project=main;
    }
    if(previousCount>0)root.Spine?.startProductCycle(c,people,main);
    return product;
  }

  function chooseIteration(c,id){
    const product=c.product,option=ITERATION_OPTIONS[id];
    if(!product?.latestLaunch)throw Error('先完成 MVP 上线，才能根据用户结果制定迭代。');
    if(product.latestLaunch.version!=='MVP 内测')throw Error('当前产品已进入正式上线阶段，不能重选 MVP 的迭代方向。');
    if(!option)throw Error('请选择有效的迭代方向。');
    product.iteration={id,...option,selectedDay:c.day,source:product.latestLaunch.diagnosis?.id||null};
    return product.iteration;
  }

  function productRelease(c,pr,quality,late,ownerProduct){
    const product=ownerProduct||c.product,stage=pr.kind==='main2'?'V1.0 正式上线':'MVP 内测';
    const qualityFactor=quality/100,scope=product.scope,org=pr.staffingSummary||{valueDelta:0,reliabilityDelta:0,growthDelta:0,label:'未记录岗位协同'};
    const boost=pr.kind==='main2'?(product.iteration?.boost||{}):{};
    const activation=clamp(Math.round(quality*.58+scope.activation+(boost.activation||0)+org.valueDelta-(late?8:0)),18,92);
    const retention=clamp(Math.round(quality*.48+scope.retention+(boost.retention||0)+Math.round((org.valueDelta+org.growthDelta)/2)-(late?5:0)),12,82);
    const satisfaction=clamp(Math.round(quality*.67+scope.satisfaction+(boost.satisfaction||0)+org.valueDelta+org.reliabilityDelta-(late?8:0)),20,94);
    const base=pr.kind==='main2'?980:260;
    const users=Math.round(base*product.category.scale*(.55+qualityFactor)*clamp(1+org.growthDelta*.025,.85,1.2));
    const praise=satisfaction>=75
      ? `终于能更顺畅地${product.job.name}了，${product.name}确实节省了时间。`
      : `核心场景有价值，但希望${product.name}在细节上再稳定一些。`;
    const focus=scope.id==='bold'
      ? '功能很多，但第一次使用时不知道应该从哪里开始。'
      : scope.id==='focus'
        ? '功能不多，却正好解决了我每天最麻烦的那一步。'
        : '主流程覆盖很完整，但仍期待更贴近具体工作方式。';
    const risk=quality>=72
      ? '结果基本可靠；继续补齐边界场景后，我愿意推荐给同事。'
      : '偶尔会给出不够准确的结果，人工确认入口必须更清晰。';
    const scores={activation,retention,satisfaction};
    const weak=Object.entries(scores).sort((a,b)=>a[1]-b[1])[0][0];
    const diagnoses={activation:{title:'首日激活偏低',detail:'用户还没有足够快地感受到产品的第一个价值。'},retention:{title:'7 日留存偏低',detail:'用户试过一次，但高频使用闭环尚未形成。'},satisfaction:{title:'满意度偏低',detail:'核心价值被感知到，但结果可靠性与体验细节仍在消耗信任。'}};
    const report={version:stage,day:c.day,quality,late,users,activation,retention,satisfaction,organizationImpact:{label:org.label,valueDelta:org.valueDelta,reliabilityDelta:org.reliabilityDelta,growthDelta:org.growthDelta},diagnosis:{id:weak,...diagnoses[weak]},feedback:[praise,focus,risk],seen:false};
    product.launches.push(report);product.latestLaunch=report;
    root.ProductRevenue?.release(c,product);
    // 上线即解锁数据页并显示一次 NEW；不能等到下一工作日的 Analytics.tick。
    product.analyticsNewBadge=true;
    product.status=pr.kind==='main2'?'已正式上线':'MVP 已上线';
    return report;
  }

  function ensure(c,people){
    c.projectHistory??=[];
    // 科技树存档：主干熟练度 / 节点完成记录（幂等补齐旧档）
    c.tracks??={};
    c.tracks.mastery??={};c.tracks.done??={};c.tracks.runs??={};
    for(const tk of Object.keys(TRACKS))c.tracks.mastery[tk]??=0;
    for(const p of people||[])p.tracks??={};
    if(!c.projects){
      c.projects=[];
      if(c.project){c.project.kind='main';c.project.name=catalog.main.name;c.projects.push(c.project);}
    }
    if(!c.projects.some(p=>p.kind==='main'))c.projects.unshift(create(c,people,'main'));
    // 用户自定义产品是项目页的一级单元；兼容旧档的单 product 字段。
    if(c.product){
      c.product.id??=`product_${c.product.createdDay||1}_1`;
      c.products??=[c.product];
      const productIndex=c.products.findIndex(p=>p.id===c.product.id);
      if(productIndex<0)c.products.push(c.product);else c.products[productIndex]=c.product;
      for(const pr of c.projects){
        if(catalog[pr.kind]?.required&&!pr.productId)pr.productId=c.product.id;
      }
    }else c.products??=[];
    c.projectSeq=Math.max(c.projectSeq||0,c.projects.length);
    for(const [index,pr] of c.projects.entries()){
      pr.id??=`project_legacy_${index+1}`;
      const ownerProduct=(c.products||[]).find(p=>p.id===pr.productId)||(catalog[pr.kind]?.required?c.product:null);
      if(ownerProduct&&catalog[pr.kind]?.required){
        pr.productId=ownerProduct.id;pr.productName=ownerProduct.name;pr.name=productPhaseName(ownerProduct,pr.kind);
        pr.tasks.forEach(t=>t.name=productTaskName(t,ownerProduct,pr.kind));
      }
      for(const t of pr.tasks){
        ensureTaskSeats(t);
      }
      root.Battle?.ensure(c,pr);
    }
    c.project=c.projects.find(p=>p.id===c.project?.id)
      ||c.projects.find(p=>p.kind===c.project?.kind&&p.productId===(c.project?.productId||c.product?.id))
      ||c.projects[c.projects.length-1];
    for(const p of people){
      if(p.development){ensureLevel(p);continue;}
      const current=p.archetype?.realAbilities||p.realAbilities||{product:50,ai:50,data:50,execution:50};
      const archId=p.archetype?.id||p.archetypeId||'';
      p.development={initial:{...current},caps:{},xp:{},log:[],guidedDay:0};
      for(const k of Object.keys(skills)){
        let cap;
        if(archId==='sincere_beginner'){
          cap=Math.min(96,Math.max(current[k]+35,88+Math.floor(Math.random()*8)));
        }else if(archId==='hidden_genius'){
          cap=Math.min(99,Math.max(current[k]+6,94+Math.floor(Math.random()*6)));
        }else if(archId==='rebel_geek'){
          if(k==='ai')cap=Math.min(99,Math.max(95,current[k]+4+Math.floor(Math.random()*5)));
          else if(k==='data')cap=Math.min(96,Math.max(90,current[k]+6+Math.floor(Math.random()*6)));
          else if(k==='execution')cap=Math.min(95,Math.max(88,current[k]+5+Math.floor(Math.random()*5)));
          else cap=Math.min(80,current[k]+14+Math.floor(Math.random()*8));
        }else if(archId==='overachiever'){
          cap=Math.min(96,current[k]+4+Math.floor(Math.random()*6));
        }else if(archId==='gold_plated_hopper'){
          cap=Math.min(82,current[k]+4+Math.floor(Math.random()*5));
        }else if(archId==='packaging_master'){
          cap=Math.min(68,current[k]+8+Math.floor(Math.random()*7));
        }else{
          cap=Math.min(90,current[k]+12+Math.floor(Math.random()*12));
        }
        p.development.caps[k]=Math.max(current[k],cap);
        p.development.xp[k]=0;
      }
      ensureLevel(p);
    }
  }

  function findProject(c,kind,productId=c.product?.id){
    const matches=(c.projects||[]).filter(p=>p.kind===kind&&(productId==null||p.productId===productId));
    return matches[matches.length-1]||null;
  }

  function projectsForProduct(c,productId){
    return (c.projects||[]).filter(p=>p.productId===productId&&catalog[p.kind]?.required);
  }

  function productSettled(c,product=c.product){
    if(!product)return true;
    const owned=projectsForProduct(c,product.id);
    return product.status==='已正式上线'&&owned.length>0&&owned.every(p=>p.settled);
  }

  function canCreateProduct(c){
    const products=(c.products||[]).filter(p=>p?.name);
    return products.length===0||(products.every(product=>productSettled(c,product))&&!c.spine?.stage?.review?.pending);
  }

  const average=o=>Math.round(Object.values(o).reduce((s,v)=>s+v,0)/Object.values(o).length);
  // 任务匹配分。主干老手效应：成员每结项该主干一个节点，在该主干任务上 +8%（上限 +24%）
  const score=(p,t,c=root.state?.career)=>{
    const base=Object.entries(t.weights).reduce((s,[k,w])=>s+((root.EquipmentSystem?.effectiveStat(c,p,k)??p.archetype.realAbilities[k]??0)*w),0);
    if(!t||!t.track)return base;
    const exp=Math.min(3,(p.tracks&&p.tracks[t.track])||0);
    return base*(1+0.08*exp);
  };

  const LEVEL_POINTS=4,LEVEL_CURVE=2,levelThreshold=level=>level===1?8:level===2?20:level===3?35:50+(level-4)*10;
  const finite=v=>Number.isFinite(v)?Math.max(0,v):0;
  const growthRoom=p=>Object.keys(skills).reduce((n,k)=>n+Math.max(0,p.development.caps[k]-p.archetype.realAbilities[k]),0);
  function ensureLevel(p){
    const d=p.development;if(!d)return d;
    if(d.version<2||d.version==null){
      const a=p.archetype.realAbilities;d.initial??={...a};d.caps??={};d.xp??={};d.log??=[];
      let gained=0,pending=0;
      for(const k of Object.keys(skills)){
        d.initial[k]=Number.isFinite(d.initial[k])?d.initial[k]:a[k];
        d.caps[k]=Math.max(a[k],Number.isFinite(d.caps[k])?d.caps[k]:a[k]);
        gained+=Math.max(0,a[k]-d.initial[k]);pending+=d.xp[k]=finite(d.xp[k]);
      }
      d.level=1+Math.floor(gained/LEVEL_POINTS);d.levelXp=pending;d.totalXp=pending;d.version=2;
    }
    if(d.curveVersion!==LEVEL_CURVE){
      d.curveVersion=LEVEL_CURVE;const before=d.level;
      applyLevelUps(p);
      if(d.level>before){d.log??=[];d.log.unshift({day:root.state?.career?.day||1,text:'升级节奏调整：已积累经验换算 Lv.'+before+' → Lv.'+d.level});d.log=d.log.slice(0,30);}
    }
    return d;
  }
  function levelStatus(p){
    const d=ensureLevel(p),room=growthRoom(p);
    return {level:d.level,xp:d.levelXp,threshold:levelThreshold(d.level),cap:d.level+Math.ceil(room/LEVEL_POINTS),capped:room===0};
  }
  function growthSnapshot(p){
    const d=ensureLevel(p);return {abilities:{...p.archetype?.realAbilities},xp:{...d?.xp},...(d?{level:d.level,levelXp:d.levelXp,totalXp:d.totalXp}:{})};
  }
  function levelRows(p,before){
    const s=levelStatus(p),d=p.development,experience=Math.max(0,d.totalXp-(before.totalXp??d.totalXp));
    const rows=experience||s.level>before.level?[{type:'growth',key:'level',id:'level',label:'等级经验',before:before.level,after:s.level,experience,xp:s.xp,threshold:s.threshold,cap:s.cap,level:true}]:[];
    for(const [id,label] of Object.entries(skills))if(p.archetype.realAbilities[id]>before.abilities[id])rows.push({type:'attribute',key:id,id,label,before:before.abilities[id],after:p.archetype.realAbilities[id],experience:0,cap:d.caps[id]});
    return rows;
  }
  function applyLevelUps(p){
    const d=p.development;
    while(growthRoom(p)>0&&d.levelXp+1e-9>=levelThreshold(d.level)){
      const need=levelThreshold(d.level),pool=Object.values(d.xp).reduce((n,v)=>n+v,0),allocated={};
      for(let i=0;i<LEVEL_POINTS&&growthRoom(p)>0;i++){
        const available=Object.keys(skills).filter(k=>p.archetype.realAbilities[k]<d.caps[k]);
        const total=available.reduce((n,k)=>n+d.xp[k],0);
        // Weighted allocation keeps focus training focused, and redirects any
        // points left after a potential cap to other trainable abilities.
        available.sort((a,b)=>(total?d.xp[b]/total:1/available.length)-(allocated[b]||0)/LEVEL_POINTS-((total?d.xp[a]/total:1/available.length)-(allocated[a]||0)/LEVEL_POINTS));
        const k=available[0];p.archetype.realAbilities[k]++;allocated[k]=(allocated[k]||0)+1;
      }
      d.levelXp=Math.max(0,d.levelXp-need);d.level++;
      for(const k of Object.keys(skills))d.xp[k]*=pool?Math.max(0,(pool-need)/pool):0;
    }
    if(!growthRoom(p)){d.levelXp=0;for(const k of Object.keys(skills))d.xp[k]=0;}
  }
  function grow(p,weights,amount,day,reason,feedback){
    if(!p?.development||!Number.isFinite(amount)||amount<=0)return [];
    const d=ensureLevel(p),changes=[],before=growthSnapshot(p),feedbackBefore=feedback&&root.BenefitFeedback?.capture(p);
    const input=Object.entries(weights).filter(([k,w])=>skills[k]&&Number.isFinite(w)&&w>0&&p.archetype.realAbilities[k]<d.caps[k]);
    const requested=input.reduce((n,[k,w])=>n+amount*w,0);if(!requested)return [];
    let remaining=-d.levelXp;
    for(let i=0;i<Math.ceil(growthRoom(p)/LEVEL_POINTS);i++)remaining+=levelThreshold(d.level+i);
    const earned=Math.min(requested,Math.max(0,remaining));
    for(const [k,w] of input)d.xp[k]+=amount*w*earned/requested;
    d.levelXp+=earned;d.totalXp+=earned;
    applyLevelUps(p);
    for(const [k,label] of Object.entries(skills)){const gain=p.archetype.realAbilities[k]-before.abilities[k];if(gain)changes.push(label+' +'+gain);}
    if(d.level>before.level){d.log.unshift({day,text:reason+'：Lv.'+before.level+' → Lv.'+d.level+'，'+changes.join('、')});d.log=d.log.slice(0,30);}
    if(feedbackBefore)root.BenefitFeedback.growth(feedback.career,p,feedbackBefore,reason,feedback);
    return changes;
  }

  /* ===================== 科技树：解锁与查询 ===================== */
  const doneNode=(c,id)=>!!(c.tracks&&c.tracks.done&&c.tracks.done[id]&&c.tracks.done[id].count>0);
  const settledCount=c=>Object.keys(c.tracks?.done||{}).length;

  // 主干是否已开放：阶段到了，或累计结项数够了（让第 1 阶段内也能逐步开视野）
  function trackOpen(c,track){
    const t=TRACKS[track];if(!t)return true;
    if((c.spine?.stage?.index||1)>=t.batch)return true;
    return settledCount(c)>=(t.batch-1)*2;
  }

  // 团队里最匹配的人能打多少分（用于"团队能力不足"门槛）
  function bestScore(c,people,spec){
    const members=(people||[]).filter(p=>p.state==='已入职');
    const tasks=spec.tasks||[];
    if(!members.length||!tasks.length)return 0;
    let best=0;
    for(const p of members)for(const t of tasks)best=Math.max(best,Math.round(score(p,{...t,track:spec.track})));
    return best;
  }

  // 返回不能接取的原因；null = 可以接
  function lockReason(c,people,kind){
    const s=catalog[kind];
    if(!s)return '节点不存在。';
    if(s.required)return '主线由上级指派，不能手动接取。';
    if(s.planned)return `「${s.name}」是 ${TRACKS[s.track]?.name||''} 的 ${s.label||''}层节点，内容尚在规划中。`;
    if(s.track&&!s.legacy&&!trackOpen(c,s.track)){
      const t=TRACKS[s.track];
      return `「${t.name}」主干第 ${t.batch} 阶段才开放；也可以先累计结项 ${(t.batch-1)*2} 个节点把它提前打开。`;
    }
    const r=s.requires||{};
    if(r.node&&!doneNode(c,r.node))return `需先完成前置节点「${catalog[r.node]?.name||r.node}」。`;
    if(s.fuse&&!s.fuse.every(tk=>doneNode(c,nodeId(tk,2))||doneNode(c,nodeId(tk,3)))){
      return `合流节点需先吃透 ${s.fuse.map(tk=>TRACKS[tk].name).join(' 与 ')}（各自完成 T2 节点）。`;
    }
    const trust=c.spine?.boss?.trust;
    if(r.trust>0&&typeof trust==='number'&&trust<r.trust)return `上级信任不足：需 ≥ ${r.trust}，当前 ${Math.round(trust)}。`;
    const st=c.spine?.stage?.index||1;
    if(r.stage>1&&st<r.stage)return `需进入第 ${r.stage} 阶段，当前第 ${st} 阶段。`;
    if(r.score>0){
      const best=bestScore(c,people,s);
      if(best<r.score)return `团队能力不足：需要一位匹配度 ≥ ${r.score} 的成员（当前最高 ${best}）。先招人，或先做低层节点把人练起来。`;
    }
    return null;
  }

  // 供 UI 渲染：主干树结构 + 进度 + 熟练度
  function tree(c,people){
    return Object.entries(TRACKS).map(([key,t])=>{
      const g=BY_TRACK[key]||{};
      const nodes=[1,2,3,4].flatMap(tier=>(g[tier]||[]).map(id=>({
        id,spec:catalog[id],tier,settled:!!c.projects?.find(p=>p.kind===id&&p.settled),
        done:doneNode(c,id),lock:lockReason(c,people,id)
      })));
      const done=nodes.filter(n=>n.done).length;
      const playable=nodes.filter(n=>!n.spec.planned);
      return {key,name:t.name,icon:t.icon,desc:t.desc,batch:t.batch,
        open:trackOpen(c,key),mastery:Math.round(masteryOf(c,key)),
        done,total:playable.length,progress:playable.length?Math.round(done/Math.max(1,playable.length)*100):0,
        nodes};
    });
  }

  function start(c,people,kind){
    ensure(c,people);
    const spec=catalog[kind];if(!spec)throw Error('请选择有效项目。');
    const lock=lockReason(c,people,kind);if(lock)throw Error(lock);
    const exist=c.projects.find(p=>p.kind===kind);
    if(exist&&!exist.settled)throw Error('该项目已接取，请打开项目查看。');
    const fresh=create(c,people,kind);
    if(exist){
      // 重复接取：用新实例替换已结项的旧实例（收益与熟练度按次数衰减）
      c.projects=c.projects.map(p=>p.kind===kind?fresh:p);
    }else{
      c.projects.push(fresh);
    }
    c.project=fresh;
    root.Spine?.onProjectStarted(c,fresh);
  }

  function startRequired(c,people,kind){
    ensure(c,people);
    const spec=catalog[kind];
    if(!spec?.required)throw Error('该项目不是阶段主线。');
    const exist=findProject(c,kind,c.product?.id);
    if(exist&&exist.settled)return exist;
    if(exist){c.project=exist;return exist;}
    const fresh=create(c,people,kind);c.projects.push(fresh);c.project=fresh;
    root.Spine?.onProjectStarted(c,fresh);
    return fresh;
  }

  function task(c,id){
    let t = c.project?.tasks?.find(x => x.id === id);
    if (!t && Array.isArray(c.projects)) {
      for (const pr of c.projects) {
        if (!pr.settled && pr.tasks) {
          t = pr.tasks.find(x => x.id === id);
          if (t) {
            c.project = pr;
            break;
          }
        }
      }
    }
    if(!t) throw Error('任务不存在。');
    ensureTaskSeats(t);
    return t;
  }

  const unlocked=(c,t)=>{
    if (!t.deps || !t.deps.length) return true;
    const pr = c.projects?.find(p => p.tasks?.some(x => x.id === t.id)) || c.project;
    if (!pr || !pr.tasks) return true;
    const depsReady=t.deps.every(id=>pr.tasks.find(x=>x.id===id)?.status==='已验收');
    if(!depsReady)return false;
    // 主线第三步必须先完成研发评审；旧存档由 Battle.ensure 自动兼容为已解决。
    if(pr.kind==='main'&&t.id==='prototype')return !!root.Battle?.resolved(c,pr);
    return true;
  };

  const activeTask=(c,id)=>(c.projects||[]).filter(p=>!p.settled).flatMap(p=>p.tasks).find(t=>{
    ensureTaskSeats(t);
    const hasPerson = (id === 'player')
      ? t.seats.some(s => s.assignee === 'player')
      : (t.seats.some(s => s.assignee === id) || t.owner === id);
    return hasPerson && ['进行中','待验收'].includes(t.status);
  });

  // 兼容旧接口：将指定实习生分配到任务的第一个可用空席位
  function assign(c,people,id,owner){
    const t=task(c,id),p=people[owner];
    if(!unlocked(c,t)||['待验收','已验收'].includes(t.status))throw Error('前置任务需验收，且当前任务不能已交付。');
    if(!p||p.state!=='已入职'||p.orgEmployee)throw Error('推进席位只能安排你的直属产品团队；其他岗位请申请跨部门协作。');

    ensureTaskSeats(t);
    let seat = t.seats.find(s => s.unlocked && s.assignee === null);
    if(!seat){
      seat = t.seats[0];
      seat.unlocked = true;
    }
    seat.assignee = p.id;
    ensureTaskSeats(t);
    t.status='进行中';
    root.Career.spend(c,1);
    c.project.baseline[p.id]??=average(p.archetype.realAbilities);
    if(!t.participants.includes(p.id))t.participants.push(p.id);
  }

  // 新三席位系统：指定具体席位指派成员（包括 'player' 自己）
  function assignSeat(c,people,taskId,seatId,target){
    const t=task(c,taskId);
    ensureTaskSeats(t);
    if(!unlocked(c,t)||['待验收','已验收'].includes(t.status))throw Error('前置任务需验收，且当前任务不能已交付。');
    const seat = t.seats.find(s => s.id === Number(seatId));
    if(!seat)throw Error('席位不存在。');
    if(!seat.unlocked)throw Error('该席位尚未解锁，请先解锁席位。');

    if(target === 'player'){
      root.Career.spend(c, 1);
      seat.assignee = 'player';
      t.status = '进行中';
      if(!t.participants.includes('player')) t.participants.push('player');
      ensureTaskSeats(t);
      return;
    }

    const ownerId = Number(target);
    const p = people[ownerId];
    if(!p || p.state !== '已入职' || p.orgEmployee) throw Error('推进席位只能安排你的直属产品团队；其他岗位请申请跨部门协作。');
    root.Career.spend(c, 1);
    seat.assignee = p.id;
    t.status = '进行中';
    if(c.project){
      c.project.baseline ??= {};
      c.project.baseline[p.id] ??= average(p.archetype.realAbilities);
    }
    if(!t.participants.includes(p.id)) t.participants.push(p.id);
    ensureTaskSeats(t);
  }

  // 调岗操作：支持从团队页直接将成员调动至某任务席位（或自动解锁席位调入）
  function reassign(c, people, personId, targetTaskId, targetSeatId = null){
    const ownerId = Number(personId);
    const p = people[ownerId];
    if(!p || p.state !== '已入职' || p.orgEmployee) throw Error('调岗只能安排直属产品团队成员。');
    const t = task(c, targetTaskId);
    if(!t) throw Error('目标任务不存在。');
    ensureTaskSeats(t);
    if(!unlocked(c, t) || ['待验收','已验收'].includes(t.status)) throw Error('目标任务未解锁或已完成，无法安排调岗。');

    let seat = null;
    if(targetSeatId != null){
      seat = t.seats.find(s => s.id === Number(targetSeatId));
    } else {
      seat = t.seats.find(s => s.unlocked && s.assignee === null);
    }

    // 若无已解锁空席位，尝试解锁未解锁席位（需额外 1 点行动力）
    if(!seat){
      const lockedSeat = t.seats.find(s => !s.unlocked);
      if(lockedSeat){
        root.Career.spend(c, 1);
        lockedSeat.unlocked = true;
        seat = lockedSeat;
      } else {
        throw Error('该任务所有席位均已满员。');
      }
    }

    if(!seat.unlocked) throw Error('该席位尚未解锁。');

    // 释放旧任务席位
    const already = activeTask(c, p.id);
    if(already && already.id !== t.id){
      for(const s of (already.seats || [])){
        if(s.assignee === p.id) s.assignee = null;
      }
      ensureTaskSeats(already);
      if(already.seats.every(s => s.assignee === null) && already.progress === 0 && ['未开始','进行中'].includes(already.status)){
        already.status = '未开始';
      }
    } else if(already && already.id === t.id && seat.assignee === p.id){
      throw Error(`${p.name} 已在该任务对应席位上。`);
    }

    root.Career.spend(c, 1);
    seat.assignee = p.id;
    t.status = '进行中';
    if(c.project){
      c.project.baseline ??= {};
      c.project.baseline[p.id] ??= average(p.archetype.realAbilities);
    }
    if(!t.participants.includes(p.id)) t.participants.push(p.id);
    ensureTaskSeats(t);
    return `已成功将 ${p.name} 调岗至「${t.name}」！`;
  }

  // 移出任务转为空闲（下岗）
  function unassign(c, people, personId){
    const ownerId = Number(personId);
    const p = people[ownerId];
    if(!p) throw Error('成员不存在。');
    const already = activeTask(c, p.id);
    if(!already) throw Error(`${p.name} 当前处于空闲状态，未负责任何任务。`);
    for(const s of (already.seats || [])){
      if(s.assignee === p.id) s.assignee = null;
    }
    ensureTaskSeats(already);
    if(already.seats.every(s => s.assignee === null) && already.progress === 0 && ['未开始','进行中'].includes(already.status)){
      already.status = '未开始';
    }
    return `已将 ${p.name} 移出「${already.name}」，转为空闲。`;
  }

  // 移出演员/清空席位
  function unassignSeat(c,people,taskId,seatId){
    const t=task(c,taskId);
    ensureTaskSeats(t);
    const seat = t.seats.find(s => s.id === Number(seatId));
    if(!seat) throw Error('席位不存在。');
    seat.assignee = null;
    ensureTaskSeats(t);
    // 若席位全空且无进度，重置为未开始
    const hasAnyAssignee = t.seats.some(s => s.assignee !== null);
    if(!hasAnyAssignee && t.progress === 0 && ['未开始','进行中'].includes(t.status)){
      t.status = '未开始';
    }
  }

  // 解锁席位（消耗 1 点行动力）
  function unlockSeat(c,taskId,seatId){
    const t=task(c,taskId);
    ensureTaskSeats(t);
    const seat = t.seats.find(s => s.id === Number(seatId));
    if(!seat) throw Error('席位不存在。');
    if(seat.unlocked) throw Error('该席位已解锁。');
    root.Career.spend(c, 1);
    seat.unlocked = true;
  }

  function contribute(t,amount,quality,p){
    const work=Math.min(amount,t.effort-t.progress);t.progress+=work;t.qualityTotal+=work*quality;t.contributed+=work;
    if(p&&!t.participants.includes(p.id))t.participants.push(p.id);
    const wasNotReview=t.status!=='待验收';
    if(t.progress>=t.effort)t.status='待验收';else t.status='进行中';
    // A6：首次进入待验收时，由调用方（tick）负责发消息；这里只返回一个标志
    if(wasNotReview && t.status==='待验收') t._justReady=true;
    return work;
  }

  function self(c,id){
    const t=task(c,id);
    if(!unlocked(c,t)||['待验收','已验收'].includes(t.status))throw Error('当前任务不可推进。');
    if(root.WorkActivities&&!root.WorkActivities.completing)return root.WorkActivities.start(c,t.reviews?'rework':'self',{taskId:id,projectId:c.project.id,title:(t.reviews?'亲自返工 · ':'亲自写方案 · ')+t.name});
    const mix=staffing(c,root.people||[],t,true);t.staffingSnapshot=mix;
    contribute(t,25*mix.speedMul,Math.max(20,Math.min(99,85+mix.qualityDelta)),{id:'player'});
    if(t._justReady){
      t._justReady=false;
      t._readySinceDay=c.day;
      root.Spine?.onTaskReview(c,c.project,t);
      if(c.project && catalog[c.project.kind]?.required) root.Spine?.onMainFirstReview(c,c.project);
    }
  }

  function guide(c,people,id){
    const p=people[id];if(!p||p.state!=='已入职')throw Error('成员尚未入职。');
    const t=activeTask(c,id);if(!t||t.status!=='进行中')throw Error('请先为成员安排进行中的任务。');
    if(p.development.guidedDay===c.day)throw Error('今天已经指导过这位成员。');
    if(root.WorkActivities&&!root.WorkActivities.completing)return root.WorkActivities.start(c,'guide',{personId:id,title:'专业指导 · '+p.name,actors:['player','talent:'+id]});
    ensureLevel(p);const before=p.development.totalXp;
    root.Career.spend(c,1);p.development.guidedDay=c.day;t.guidance=Math.min(30,t.guidance+10);
    grow(p,t.weights,8+(root.EquipmentSystem?.guidanceBonus(c,p)||0),c.day,'一对一指导');
    if(before!==p.development.totalXp)root.Tasks?.record(c,'guidance',`${p.id}:${c.day}`);
  }

  // Office mentoring shares the same growth curve and daily guidance slot as task coaching.
  function coach(c,people,id,focus){
    const p=people[id];if(!p||p.state!=='已入职')throw Error('成员尚未入职。');
    if(!Object.prototype.hasOwnProperty.call(skills,focus))throw Error('请选择有效的指导方向。');
    if(!p.development||!p.archetype?.realAbilities)throw Error('成员成长档案尚未准备好。');
    if(p.development.guidedDay===c.day)throw Error('今天已经指导过这位成员。');
    if(p.archetype.realAbilities[focus]>=p.development.caps[focus])throw Error('该方向已达到当前成长上限，请选择其他方向。');
    if(root.WorkActivities&&!root.WorkActivities.completing)return root.WorkActivities.start(c,'coach',{personId:id,focus,title:'专业指导 · '+p.name,actors:['player','talent:'+id]});
    p.development.guidedDay=c.day;
    ensureLevel(p);const before=p.development.totalXp;
    const changes=grow(p,{[focus]:1},8+(root.EquipmentSystem?.guidanceBonus(c,p)||0),c.day,'办公室一对一指导');
    const experience=p.development.totalXp-before;
    if(!p.orgEmployee)root.Tasks?.record(c,'guidance',`${p.id}:${c.day}`);
    return {changes,experience,focus:skills[focus]};
  }

  const quality=t=>Math.round(t.qualityTotal/Math.max(1,t.contributed));

  // Entry meetings use the existing experience curve and potential caps.
  function orientation(c,people,id,focus,amount){
    const p=people.find(p=>p.id===id);
    if(!p||p.state!=='已入职')throw Error('成员尚未入职。');
    if(!Object.prototype.hasOwnProperty.call(skills,focus)||!Number.isFinite(amount)||amount<0||amount>20)throw Error('无效的入职成长方向。');
    ensure(c,people);
    const before=p.archetype.realAbilities[focus],snapshot=growthSnapshot(p);
    const changes=grow(p,{[focus]:1},amount,c.day,'新人入职会议');
    return {skill:focus,label:skills[focus],experience:p.development.totalXp-snapshot.totalXp,before,after:p.archetype.realAbilities[focus],levelBefore:snapshot.level,levelAfter:p.development.level,changes};
  }

  function advanceCollaboration(c,t,lines=[],projectName='项目'){
    ensureTaskCollaboration(t);
    for(const row of collaborationRows(c,t)){
      const entry=t.collaboration[row.id];
      if(entry.status==='协调中'&&Number(entry.readyDay)<=c.day){
        entry.status='已确认';
        if(!entry.notified)lines.push(`【${projectName}】${row.label}协作方已按排期加入「${t.name}」，${row.effect}已生效。`);
        entry.notified=true;
      }
    }
  }

  function review(c,people,id){
    const t=task(c,id);if(t.status!=='待验收')throw Error('尚未交付。');root.Career.spend(c,1);
    // 主干熟练度加成：满熟练 +15 分交付质量
    const bonus=Math.max(0,c.project?.qualityBonus||0);
    const battleBonus=Number(t.battleQualityBonus||0);
    const q=Math.max(0,Math.min(99,quality(t)+bonus+battleBonus));t.reviews++;
    if(q<60){
      t.status='进行中';t.progress=t.effort*.6;t.qualityTotal*=.6;t.contributed*=.6;t.guidance=Math.min(40,t.guidance+15);
      return `验收 ${q} 分，需返工至交付。已给出修改意见，下次交付质量会改善。`;
    }
    t.status='已验收';t.finalQuality=q;
    for(const pid of t.participants){
      if(pid !== 'player' && people[pid]){
        grow(people[pid],t.weights,14,c.day,'任务验收通过');
      }
    }
    root.Tasks?.reviewed(c,people,c.project,t);
    return `验收通过：${q} 分。参与成员获得实战实践经验。`;
  }

  // 每日结算主链路：遍历未结项项目及任务的席位人员，实现并发推进
  function tick(c,people){
    ensure(c,people);const lines=[];
    for(const pr of c.projects.filter(p=>!p.settled)){
      for(const t of pr.tasks){
        ensureTaskSeats(t);
        advanceCollaboration(c,t,lines,pr.name);
        // A7：待验收超过 2 天还没验 → 研发催办（放在 continue 之前，因为待验收任务会被跳过）
        if(t.status==='待验收' && t._readySinceDay!=null && (c.day - t._readySinceDay)===2 && !t._overdueNotified){
          t._overdueNotified=true;
          root.Spine?.onTaskReviewOverdue(c,pr,t);
        }

      }
      if(c.day>=pr.dueDay)lines.push(`【${pr.name}】期限已到，逾期结项奖励减少 ${Math.round((catalog[pr.kind]?.latePenalty??.25)*100)}%。${catalog[pr.kind]?.required?'上级要求继续交付；完成支线不能替代主线。':''}`);
    }
    return lines;
  }

  function advanceWork(c,people,pr,t,actor,minutes){
    if(t.status!=='进行中'||!unlocked(c,t)||minutes<=0)return;
    const mix=staffing(c,people,t);t.staffingSnapshot=mix;
    if(actor==='player')contribute(t,25*minutes/90*mix.speedMul,Math.max(20,Math.min(99,88+mix.qualityDelta)),{id:'player'});
    else {
      const p=people[Number(actor.replace('talent:',''))];if(!p||p.state!=='已入职')return;
      const ability=score(p,t,c),boost=root.EquipmentSystem?.workBonus(c,p,t,minutes,pr.id)||{speed:0,quality:0,xp:0},slack=p.mindset?.slacking, recovering=(p.recoveringUntil||0)>=c.day;
      const work=contribute(t,(14+ability*.18)*minutes/180*(slack?.65:1)*(recovering?.7:1)*mix.speedMul*(1+boost.speed/100),Math.max(20,Math.min(99,ability+t.guidance+mix.qualityDelta+boost.quality)-(slack?8:0)),p);
      const sources=[...(boost.sources||[])];if(p.mindset?.mentorId!=null)sources.push({id:'mentor:'+p.mindset.mentorId,name:'导师带教 · 实践经验 +50%'});
      grow(p,t.weights,4*work/25*(p.mindset?.mentorId!=null?1.5:1)*(1+boost.xp/100),c.day,'项目实践',{career:c,mode:'work',minutes,sources});
    }
    if(t._justReady){for(const id of t.participants||[])if(id!=='player')root.BenefitFeedback?.flushWork(c,people,'talent:'+id);t._justReady=false;t._readySinceDay=c.day;root.Spine?.onTaskReview(c,pr,t);if(catalog[pr.kind]?.required)root.Spine?.onMainFirstReview(c,pr);}
  }

  function finish(c,people){
    const pr=c.project;if(!pr||pr.settled||pr.tasks.some(t=>t.status!=='已验收'))throw Error('本项目全部任务验收后才能结项。');
    const q=Math.round(pr.tasks.reduce((s,t)=>s+t.finalQuality,0)/pr.tasks.length),late=c.day>pr.dueDay;
    const spec=catalog[pr.kind],reward=Math.round((spec.base+q*spec.rate)*(late?(1-(spec.latePenalty??.25)):1));
    const participants=[...new Set(pr.tasks.flatMap(t=>t.participants))].filter(id => id !== 'player' && people[id]);
    participants.forEach(id=>grow(people[id],{product:.25,ai:.25,data:.25,execution:.25},16,c.day,'项目复盘'));
    root.EquipmentSystem?.onProjectFinish(c,pr,people);
    pr.staffingSummary=staffingSummary(c,people,pr);pr.settled=true;pr.reward=reward;pr.quality=q;pr.finishDay=c.day;c.cash+=reward;
    const ownerProduct=(c.products||[]).find(p=>p.id===pr.productId)||c.product;
    if(spec.required&&ownerProduct&&(pr.kind==='main'||pr.kind==='main2'))pr.launch=productRelease(c,pr,q,late,ownerProduct);
    const prestigeResult=pr.launch?root.Prestige?.fromLaunch(c,ownerProduct,pr.launch,pr):null;
    // A9：主线质量超 85 → 上级正反馈
    if(spec.required && q>=85) root.Spine?.onHighQualityDelivery(c,pr);
    // B5：首个支线完成时 → 研发问技术债优先级
    if(!spec.required){
      if(spec.track){
        const record=c.tracks.done[pr.kind]??={count:0,bestQuality:0};
        record.count++;record.bestQuality=Math.max(record.bestQuality,q);record.lastDay=c.day;
        c.tracks.runs[pr.kind]=record.count;
        const mul=MASTERY_MUL[Math.min(record.count,MASTERY_MUL.length-1)]??0;
        c.tracks.mastery[spec.track]=Math.min(100,(c.tracks.mastery[spec.track]||0)+Math.round((spec.masteryGain||TIER[spec.tier||1]?.mastery||10)*mul));
        for(const id of participants)people[id].tracks[spec.track]=(people[id].tracks[spec.track]||0)+1;
      }
      const sideDone=(c.projectHistory||[]).filter(x=>x.kind!==pr.kind && !x._sideCounted).length;
      if(sideDone===0) root.Spine?.onFirstSideFinished(c,pr);
      if(c.projectHistory && c.projectHistory[0]) c.projectHistory[0]._sideCounted=true;
    }
    pr.growth=participants.map(id=>({name:people[id].name,before:pr.baseline[id],after:average(people[id].archetype.realAbilities)}));
    c.projectHistory.unshift(JSON.parse(JSON.stringify(pr)));
    const eventLines=[`${pr.name}结项：${q} 分，到账 ¥${reward}${late?`（逾期扣减 ${Math.round((spec.latePenalty??.25)*100)}%）`:''}。`,`协作复盘：${pr.staffingSummary.label}，阶段所需协作平均到位 ${pr.staffingSummary.ratio}%。`];
    if(prestigeResult?.applied&&prestigeResult.amount)eventLines.push(prestigeResult.line);
    c.events.unshift({day:c.day,lines:eventLines});
    if(spec.required)root.Spine?.onMainFinished(c,people,pr);
    root.Tasks?.sync(c,people,root.state);
    return `项目结项，质量 ${q} 分，到账 ¥${reward}。${prestigeResult?.applied&&prestigeResult.amount?` 行业声望 +${prestigeResult.amount}。`:''}`;
  }

  root.Project={advanceWork,
    catalog,tree,lockReason,skills,JOB_FAMILIES,COLLABORATION_EFFECTS,TASK_STAFFING,PRODUCT_CHOICES,ITERATION_OPTIONS,ensure,average,score,jobFamilyOf,staffingRequirements,collaborationRows,requestCollaboration,escalateCollaboration,advanceCollaboration,staffing,staffingSummary,start,startRequired,createProduct,chooseIteration,findProject,projectsForProduct,productSettled,canCreateProduct,unlocked,activeTask,
    ensureTaskSeats,assign,assignSeat,unassignSeat,unlockSeat,reassign,unassign,self,guide,coach,orientation,review,tick,finish,quality,task,grow,ensureLevel,levelStatus,levelThreshold,growthSnapshot,levelRows
  };
})(window);
