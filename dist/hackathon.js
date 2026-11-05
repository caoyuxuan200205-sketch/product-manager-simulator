/* Internal invitation: deterministic, resumable simulation. No browser clock in saved state. */
(function(root){
  'use strict';
  const clamp=(n,min=0,max=100)=>Math.max(min,Math.min(max,n));
  const hash=s=>{let n=2166136261;for(const ch of String(s))n=Math.imul(n^ch.charCodeAt(0),16777619);return (n>>>0)/4294967296;};
  const ROLES={
    product:{name:'产品策划',short:'PM',weights:{product:.7,execution:.3},task:['定义最小价值闭环','冻结需求与验收口径','裁剪范围，协助交付','校准价值主张']},
    dev:{name:'技术开发',short:'DEV',weights:{ai:.75,execution:.25},task:['搭建 Vibe coding 骨架','接入核心功能','联调与缺陷修复','打包部署与演示保障']},
    research:{name:'用户研究',short:'UXR',weights:{product:.55,data:.45},task:['访谈目标用户','验证首次使用流程','真实任务试用','整理试用证据']},
    intel:{name:'竞品调研',short:'INT',weights:{data:.7,product:.3},task:['寻找差异化切口','拆解替代方案','对照测试与边界排查','准备竞争优势证据']},
    pitch:{name:'路演',short:'DEMO',weights:{product:.55,execution:.45},task:['梳理使用故事','制作演示脚本','准备评委追问','彩排与现场表达']}
  };
  const TACTICS={
    validate:{name:'验证优先',desc:'前半程调研产出 +35%，开发 -16%；后半程用证据减少返工。'},
    prototype:{name:'快速原型',desc:'开发 +18%，调研 -15%，每小时稳定性恢复减少 0.3。'},
    moonshot:{name:'创新突破',desc:'差异化产出 +65%，开发 -12%；适合技术强、范围克制的团队。'}
  };
  const SCOPES={focus:{name:'单一核心闭环',work:82,novelty:8},balance:{name:'完整体验',work:102,novelty:18},bold:{name:'多功能探索',work:128,novelty:32}};
  const PACES={steady:{name:'稳步推进',speed:1,fatigue:.55},sprint:{name:'全队冲刺',speed:1.23,fatigue:1.35},recover:{name:'整理与恢复',speed:.78,fatigue:-1.2}};
  const THEMES=[
    {id:'guide',name:'让第一次参观，也能看懂一座展馆',tag:'AI 智慧讲解',brief:'为第一次来馆、只有 30 分钟的游客，做一个能找到展品、听懂故事的 AI 导览。',suggest:'拾光导览',topic:'museum_guide',audience:'visitor',job:'guide',focus:'用户价值',weights:{insight:.32,delivery:.26,stability:.22,novelty:.1,pitch:.1},features:['展品与路线入口','个性化讲解','现场导航与收藏'],problem:'游客说：“讲解很精彩，但我不知道下一件展品在哪里。”',pivot:'缩小到单展品深度讲解',sample:['青铜器 · 先看纹样','瓷器 · 一次远行','书画 · 留白的故事']},
    {id:'game',name:'让 NPC 记住玩家的一次选择',tag:'游戏 AI',brief:'为十分钟的轻量互动游戏，制作能回应玩家选择、保持角色一致性的 NPC 伙伴。',suggest:'回声旅人',topic:'npc_companion',audience:'gamer',job:'play',focus:'差异化',weights:{insight:.18,delivery:.25,stability:.19,novelty:.28,pitch:.1},features:['角色与世界入口','选择与角色回应','记忆回调与结局'],problem:'试玩者说：“角色会聊天，但我上次救过它，它完全不记得。”',pivot:'聚焦一条有记忆的剧情支线',sample:['进入雾林','帮助迷路旅人','寻找遗失的地图']},
    {id:'video',name:'帮普通人做出第一条可发布视频',tag:'视频与内容',brief:'为没有剪辑经验的创作者，做一个从想法到可编辑脚本、能保留个人表达的创作助手。',suggest:'一镜灵感',topic:'video_copilot',audience:'video_user',job:'create',focus:'可用交付',weights:{insight:.2,delivery:.4,stability:.2,novelty:.1,pitch:.1},features:['选题与灵感入口','分镜脚本生成','逐镜编辑与导出'],problem:'创作者说：“一键生成很快，但我改一处就得全部重来。”',pivot:'聚焦可逐镜编辑的短脚本',sample:['城市散步','今天的一道菜','我的桌面好物']}
  ];
  const METRICS={insight:'用户价值',delivery:'可用交付',stability:'技术可靠',novelty:'差异化',pitch:'路演表达'};
  const DEPARTMENTS=[{id:'growth',name:'增长体验团队',style:'验证优先',strong:'insight',weak:'novelty'}, {id:'platform',name:'AI 与工程平台团队',style:'稳定交付',strong:'stability',weak:'pitch'}, {id:'creative',name:'内容创新团队',style:'大胆探索',strong:'novelty',weak:'stability'}];
  function ensure(c){c.hackathon??={edition:0,history:[],active:null,nextDay:1};const h=c.hackathon;if(h.active?.phase==='done')h.active=h.history.find(m=>m.id===h.active.id)||h.active;return h;}
  function invite(c){const h=ensure(c);if(h.invited||!c.spine||!root.Spine||root.Tasks&&!root.Tasks.can(c,'hackathon'))return;h.invited=true;const m=root.Spine.pushMsg(c,{from:'hr',subject:'部门创新邀请赛 · 你的第一张入场券',text:'本届四个部门将用同一命题完成 48 小时模拟黑客松。请带上你的团队，在赛事中心安排分工、亲自指挥开发，最后用作品和用户证据完成路演。报名不额外扣时，每五个工作日可参加新一届。'});m.hackathon=true;}
  function coreAbilities(p){
    const base=p.realAbilities||p.archetype?.realAbilities||root.InternPool?.ARCHETYPES?.[p.archetypeId]?.realAbilities||{};
    return Object.fromEntries(['product','ai','data','execution'].map(key=>[key,clamp(Number.isFinite(base[key])?base[key]:50,20,99)]));
  }
  // Keep the manager's four core ratings in sync with the player profile.
  function playerAbilities(c){return {...(c.player?.archetype?.realAbilities||{product:76,ai:c.player?.traitTitle==='技术共鸣'?84:74,data:75,execution:78})};}
  function roster(c,people){return [{id:'player',name:c.player?.name||'你',isPlayer:true,abilities:playerAbilities(c)},...people.filter(p=>p.state==='已入职').map(p=>({id:String(p.id),name:p.name,portraitId:p.portraitId,abilities:coreAbilities(p)}))];}
  function ability(p,role){return Object.entries(ROLES[role].weights).reduce((v,[key,w])=>v+(p.abilities[key]??50)*w,0);}
  const TEAM_INFO={platform:{tier:'夺冠热门',level:3,motto:'每一个精彩演示，背后都有稳定的工程。',about:'以技术应用和执行能力为选人重点，阵容深度最高。擅长工程验证与稳定交付。'},growth:{tier:'有力竞争者',level:2,motto:'先理解用户，再决定写哪一行代码。',about:'重视产品判断、分析与用户证据，在偏重用户价值的命题中尤其有竞争力。'},creative:{tier:'潜力挑战者',level:1,motto:'找到别人没讲过的那个故事。',about:'善于寻找差异化切口。整体阵容更年轻，需要靠选题与临场决策挑战强队。'}};
  const memberOf=p=>({id:String(p.id),name:p.name,portraitId:p.portraitId,school:p.school,major:p.major,role:p.orgEmployee?.title||p.role,jobFamilyId:p.orgEmployee?.jobFamilyId,tag:p.tag,archetypeId:p.archetypeId,abilities:coreAbilities(p)});
  const overall=p=>Object.values(p.archetype?.realAbilities||{}).reduce((a,b)=>a+b,0)/4;
  function ensureTeams(c,people){
    const h=ensure(c);h.teams??=[];
    const protectedIds=new Set([...(c.campaigns||[]).flatMap(b=>b.ids),...(c.activeRecruitIds||[])]);
    const unavailable=(p,allowInternal=false)=>p.revealed||(!allowInternal&&p.employmentKind==='internal')||protectedIds.has(p.id)||['已入职','待入职','已发Offer','议价中'].includes(p.state);
    // Team assignments reference the save's shared people array, never a separate character pool.
    for(const team of h.teams){team.memberIds=team.memberIds.filter(id=>people[id]&&!unavailable(people[id],true));}
    const used=new Set(h.teams.flatMap(t=>t.memberIds));
    for(const p of people)if(p.competitionTeamId&&!used.has(p.id))delete p.competitionTeamId;
    const missing=15-used.size;
    let eligible=people.filter(p=>!used.has(p.id)&&!unavailable(p));
    if(eligible.length<missing&&root.InternPool?.generateRandomCandidate){
      const names=new Set(people.map(p=>p.name));
      for(let i=eligible.length;i<missing;i++){const id=people.length,arch=['rebel_geek','sincere_beginner','rebel_geek'][i%3];
        const keys=root.InternPool.ARCHETYPE_KEYS,key=keys.includes(arch)?arch:keys[0];
        const portraits=root.InternPool.CANDIDATE_PORTRAIT_IDS||root.InternPool.PORTRAIT_GENDERS.map((_,i)=>i);
        const p=root.InternPool.generateRandomCandidate(id,portraits[id%portraits.length],key,'peer',names,c.company?.id||'unicorn');people.push(p);eligible.push(p);
      }
    }
    eligible.sort((a,b)=>overall(b)-overall(a)||a.id-b.id);
    for(const id of ['platform','growth','creative']){let team=h.teams.find(t=>t.id===id);if(!team){team={id,memberIds:[],assignments:{}};h.teams.push(team);}while(team.memberIds.length<5&&eligible.length){const p=eligible.shift();team.memberIds.push(p.id);}
      const remaining=team.memberIds.map(id=>people[id]);team.assignments={};
      for(const role of Object.keys(ROLES)){remaining.sort((a,b)=>ability(memberOf(b),role)-ability(memberOf(a),role)||a.id-b.id);const p=remaining.shift();if(p)team.assignments[role]=String(p.id);}
      for(const id of team.memberIds)people[id].competitionTeamId=team.id;
    }
    return h.teams;
  }
  function teams(c,people){return ensureTeams(c,people).map(team=>{const def=DEPARTMENTS.find(t=>t.id===team.id),orgUnit=c.org?.units?.[team.orgUnitId],members=team.memberIds.map(id=>memberOf(people[id]));return {...def,...TEAM_INFO[team.id],name:orgUnit?.name||def.name,orgUnitId:team.orgUnitId,memberIds:[...team.memberIds],assignments:{...team.assignments},members,strength:Math.round(members.reduce((n,p)=>n+Object.values(p.abilities).reduce((a,b)=>a+b,0)/4,0)/(members.length||1))};});}
  function rivalEntries(c,people,edition,theme){return teams(c,people).map(team=>{const power={};for(const role of Object.keys(ROLES)){const p=team.members.find(p=>p.id===team.assignments[role]);power[role]=p?ability(p,role):25;}
    const scores={insight:power.research*.65+power.product*.35,delivery:power.dev*.65+power.product*.35,stability:power.dev*.65+power.intel*.35,novelty:power.intel*.7+power.product*.3,pitch:power.pitch};
    for(const key of Object.keys(scores))scores[key]=Math.round(clamp(scores[key]+(key===team.strong?4:key===team.weak?-3:0)+(hash(`${edition}:${theme}:${team.id}:${key}`)-.5)*6));
    return {...team,scores};
  });}
  function draft(c,people){const h=ensure(c);if(!h.draft){const team=roster(c,people);const assignments={},used={};for(const role of Object.keys(ROLES)){const best=[...team].sort((a,b)=>ability(b,role)/(1+(used[b.id]||0)*.75)-ability(a,role)/(1+(used[a.id]||0)*.75))[0];assignments[role]=best.id;used[best.id]=(used[best.id]||0)+1;}h.draft={theme:THEMES[h.edition%THEMES.length].id,name:'',assignments,tactic:'validate',scope:'focus',pace:'steady'};}return h.draft;}
  function active(c){return ensure(c).active;}
  function busy(c){const m=active(c);return !!m&&!['done','abandoned'].includes(m.phase);}
  function start(c,people,input){
    if(root.CareerCombat?.busy(c))throw Error('请先完成正式角色比赛或退赛。');
    root.Tasks?.sync(c,people,root.state);
    if(root.Tasks&&!root.Tasks.can(c,'hackathon'))throw Error('创新邀请赛尚未解锁：先完成第一版 MVP 上线。');
    const h=ensure(c);if(busy(c))throw Error('先完成当前邀请赛。');if(c.day<h.nextDay)throw Error(`下一届邀请赛在第 ${h.nextDay} 个工作日开放。`);
    const d=input||draft(c,people),theme=THEMES.find(t=>t.id===d.theme);if(!theme||!TACTICS[d.tactic]||!SCOPES[d.scope]||!PACES[d.pace])throw Error('请完整选择赛题与战术。');
    const available=roster(c,people);for(const role of Object.keys(ROLES))if(!available.some(p=>p.id===String(d.assignments?.[role])))throw Error('有岗位成员已不在职，请重新安排阵容。');
    const ids=new Set(Object.values(d.assignments).map(String));if(ids.size>5)throw Error('最多五人参赛。');
    const name=String(d.name||theme.suggest).trim().slice(0,18);if(name.length<2)throw Error('产品名称至少需要两个字。');
    const edition=h.edition+1,id=`hack_${edition}_${c.day}`;
    const m={id,edition,day:c.day,phase:'live',hour:0,theme:theme.id,name,assignments:{...d.assignments},team:available.filter(p=>ids.has(p.id)).map(p=>({...p,fatigue:0})),tactic:d.tactic,scope:d.scope,pace:d.pace,work:0,stats:{insight:12,stability:32,novelty:SCOPES[d.scope].novelty,pitch:10},logs:[],decisions:[],pending:null,preview:{step:0,choice:0},revealed:0,rivals:rivalEntries(c,people,edition,theme.id)};
    h.edition=edition;h.nextDay=c.day+5;h.active=m;h.draft=null;log(m,`开赛！${m.name} 的第一行代码，即将诞生。`);return m;
  }
  function log(m,text){m.logs.unshift({hour:m.hour,text});m.logs=m.logs.slice(0,60);}
  function rolePower(m,role){const p=m.team.find(p=>p.id===String(m.assignments[role]));if(!p)return 0;const count=Object.values(m.assignments).filter(id=>String(id)===p.id).length;return ability(p,role)/(1+Math.max(0,count-1)*.38)*(1-p.fatigue*.004);}
  function metrics(m){return {...m.stats,delivery:clamp(m.work/SCOPES[m.scope].work*100)};}
  function configure(c,field,value){const m=active(c);if(!m||m.phase!=='live')throw Error('当前不能调整战术。');const map={tactic:TACTICS,pace:PACES};if(!map[field]?.[value])throw Error('无效的战术指令。');if(m[field]===value)return;m[field]=value;log(m,`战术指令：${map[field][value].name}。`);}
  function assign(c,role,id){const m=active(c);if(m?.phase!=='live'||!ROLES[role]||!m.team.some(p=>p.id===String(id)))throw Error('只能让本场已报名成员调整岗位。');m.assignments[role]=String(id);log(m,`${m.team.find(p=>p.id===String(id)).name} 接手${ROLES[role].name}。`);}
  /* ==================== 决策事件池 ====================
   * 三道强制决策（12/24/36h）改为池化抽卡：每时段 4 个事件，部分带触发条件
   * （功能范围、节奏、当前指标），按「届数+命题+时段」种子确定性抽取——
   * 读档结果一致，连续参赛不再每届复刻同三道题。选项 delta 结构与旧版兼容。 */
  const resolveText=(v,m)=>typeof v==='function'?v(m):v;
  const EVENTS=[
    /* —— 12h · 问题定义 —— */
    {stage:12,id:'interview',speaker:'用户研究',title:'第一轮访谈：价值在哪里？',
      body:m=>THEMES.find(t=>t.id===m.theme).problem,
      options:[
        {id:'listen',name:'跟着用户走完一次任务',desc:'用户价值 +15；回收走偏功能，开发量 -5。',delta:{insight:15,work:-5}},
        {id:'pivot',name:m=>THEMES.find(t=>t.id===m.theme).pivot,desc:'收敛为核心闭环，开发量 +7、用户价值 +7；差异化 -7。',delta:{insight:7,work:7,novelty:-7}},
        {id:'vision',name:'保持愿景，补充一个惊喜功能',desc:'差异化 +15；开发量 -9，稳定性 -5。',delta:{novelty:15,work:-9,stability:-5}}]},
    {stage:12,id:'scopefight',when:m=>m.scope!=='focus',speaker:'产品策划',title:'功能清单之争',
      body:'兴奋的队友把「以后可以加」的功能全画进了第一版白板。真正剩下的，只有 36 小时。',
      options:[
        {id:'prune',name:'砍掉三个支线，保主闭环',desc:'开发量 -14；差异化 -4。',delta:{work:-14,novelty:-4}},
        {id:'commit',name:'认下范围，连夜消化',desc:'开发量 +10；用户价值 +5。',delta:{work:10,insight:5}},
        {id:'trade',name:'用成熟组件换一个新交互',desc:'差异化 +8；稳定性 -6。',delta:{novelty:8,stability:-6}}]},
    {stage:12,id:'corridor',speaker:'竞品调研',title:'走廊里，别组放出了演示预告',
      body:'过道尽头的屏幕在循环播放对手的雏形。有人回头看你的白板，又看了一眼时钟。',
      options:[
        {id:'buzz',name:'先做出声势，抢注意力',desc:'路演 +8、差异化 +4；用户价值 -3。',delta:{pitch:8,novelty:4,insight:-3}},
        {id:'ignore',name:'戴上耳机，聚焦真问题',desc:'用户价值 +10；路演 -3。',delta:{insight:10,pitch:-3}},
        {id:'harvest',name:'抢先拉 3 位真实用户试用',desc:'用户价值 +6；开发量 -4。',delta:{insight:6,work:-4}}]},
    {stage:12,id:'earlyburn',when:m=>m.pace==='sprint',speaker:'技术开发',title:'开赛 12 小时，冲刺的倦意',
      body:'连续冲刺的队友揉着眼睛：速度还在，但 typo 开始变多。要不要让节奏回落一档？',
      options:[
        {id:'settle',name:'主动降速，求稳一手',desc:'稳定性 +5、用户价值 +8；开发量 -3。',delta:{stability:5,insight:8,work:-3}},
        {id:'push',name:'维持势头，靠咖啡撑住',desc:'开发量 +8、路演 +4；稳定性 -4。',delta:{work:8,pitch:4,stability:-4}},
        {id:'rotate',name:'轮换值守，互相顶岗',desc:'稳定性 +6、差异化 +3。',delta:{stability:6,novelty:3}}]},
    /* —— 24h · 原型验证 —— */
    {stage:24,id:'checkpoint',when:m=>metrics(m).delivery<45,speaker:'技术开发',title:'中场检查：原型进度落后',
      body:'核心交付不到一半，AI 生成的边界处理还没验证，队友把选择权交给你。',
      options:[
        {id:'tests',name:'写验证样本，修复关键路径',desc:'可靠性 +15；开发量 -4。',delta:{stability:15,work:-4}},
        {id:'ship',name:'复用组件，先把闭环交出去',desc:'开发量 +13；差异化 -7。',delta:{work:13,novelty:-7}},
        {id:'wow',name:'挑战实时生成，抢一个亮点',desc:'差异化 +18；可靠性 -10，开发量 -6。',delta:{novelty:18,stability:-10,work:-6}}]},
    {stage:24,id:'checkpoint-ok',when:m=>metrics(m).delivery>=45,speaker:'技术开发',title:'中场检查：能跑，还不等于能用',
      body:'核心流程已经打通，但评委只会给「第一次就懂」的作品高分。中场窗口，补哪块？',
      options:[
        {id:'refine',name:'打磨首次使用流程',desc:'用户价值 +12；开发量 -3。',delta:{insight:12,work:-3}},
        {id:'expand',name:'再加一层完整体验',desc:'开发量 +12；可靠性 -4。',delta:{work:12,stability:-4}},
        {id:'surprise',name:'埋一个反差惊喜',desc:'差异化 +14；开发量 -5，路演 +4。',delta:{novelty:14,work:-5,pitch:4}}]},
    {stage:24,id:'flaky',speaker:'技术开发',title:'第三方接口在压力下开始抽风',
      body:'演示依赖的外部服务连发超时。现在多稳一分，路演就少一次翻车。',
      options:[
        {id:'fallback',name:'降级容错，保主链路',desc:'可靠性 +12；用户价值 -3。',delta:{stability:12,insight:-3}},
        {id:'cache',name:'自建缓存，双倍工作量',desc:'开发量 +6、可靠性 +8。',delta:{work:6,stability:8}},
        {id:'guard',name:'阈值保护，超限即熔断',desc:'可靠性 +15；差异化 -6。',delta:{stability:15,novelty:-6}}]},
    {stage:24,id:'peek',speaker:'竞品调研',title:'巡场时，瞥见了对手的看板',
      body:'对方的核心指标贴在墙角。抄作业，还是反着来？',
      options:[
        {id:'learn',name:'学对手长处，补自己短板',desc:'路演 +4、差异化 +9。',delta:{pitch:4,novelty:9}},
        {id:'wedge',name:'差异化卡位，攻其盲区',desc:'差异化 +12；稳定性 -5。',delta:{novelty:12,stability:-5}},
        {id:'focus',name:'没看见，继续磨自己的',desc:'用户价值 +8；开发量 +3。',delta:{insight:8,work:3}}]},
    /* —— 36h · 交付冲刺 —— */
    {stage:36,id:'final12',speaker:'产品策划',title:'最后 12 小时：谁来守住演示？',
      body:m=>m.pace==='sprint'?'连续冲刺让大家有些疲惫。评委即将试用，继续加功能还是冻结版本？':'对手已经公开演示预告。我们还有最后一个窗口，可以决定作品的最终样子。',
      options:[
        {id:'freeze',name:'冻结功能，全队回归测试',desc:'可靠性 +14，开发量 +6；差异化 -5。',delta:{stability:14,work:6,novelty:-5}},
        {id:'rehearse',name:'彩排真实用户的完整故事',desc:'路演 +18，用户价值 +5。',delta:{pitch:18,insight:5}},
        {id:'polish',name:'改掉用户最难受的一个细节',desc:'用户价值 +13，开发量 +4；路演 -4。',delta:{insight:13,work:4,pitch:-4}}]},
    {stage:36,id:'judgewalk',when:m=>metrics(m).stability<55,speaker:'路演',title:'评委提前路过，点了一下 demo',
      body:'一位评委顺手试了两分钟，在某个边界停了很久。他知道你看到了他。',
      options:[
        {id:'own',name:'当面承认风险，讲清方案',desc:'路演 +5、可靠性 +3。',delta:{pitch:5,stability:3}},
        {id:'fix',name:'连夜修复那个边界',desc:'可靠性 +14、开发量 +5；路演 -3。',delta:{stability:14,work:5,pitch:-3}},
        {id:'guide',name:'路演时引导亮点路径',desc:'路演 +10、差异化 +4；可靠性 -4。',delta:{pitch:10,novelty:4,stability:-4}}]},
    {stage:36,id:'evidence',when:m=>metrics(m).insight<55,speaker:'用户研究',title:'用户证据还差最后一环',
      body:'评委问的永远是「真实用户怎么说」。距离封版还有 12 小时，证据从哪来？',
      options:[
        {id:'field',name:'现场再拉 3 位真实用户',desc:'用户价值 +14、路演 +6；开发量 -3。',delta:{insight:14,pitch:6,work:-3}},
        {id:'internal',name:'整理内部试用的记录',desc:'路演 +4、用户价值 +4。',delta:{pitch:4,insight:4}},
        {id:'story',name:'讲一个愿景故事顶上',desc:'差异化 +8、路演 +3；用户价值 -4。',delta:{novelty:8,pitch:3,insight:-4}}]},
    {stage:36,id:'devicerisk',speaker:'路演',title:'演示设备与环境风险',
      body:'路演厅的网络飘忽不定。你的核心演示，恰好依赖它。',
      options:[
        {id:'backup',name:'双机备份，离线兜底',desc:'路演 +8、可靠性 +4；开发量 +2。',delta:{pitch:8,stability:4,work:2}},
        {id:'record',name:'提前录屏，保底放视频',desc:'路演 +10；差异化 -3。',delta:{pitch:10,novelty:-3}},
        {id:'livebet',name:'赌现场网络，真人操作',desc:'路演 +3、差异化 +5；可靠性 -3。',delta:{pitch:3,novelty:5,stability:-3}}]}
  ];
  function event(m){
    const eligible=EVENTS.filter(e=>e.stage===m.hour&&(!e.when||e.when(m)));
    if(!eligible.length)return null;
    const pick=eligible[Math.floor(hash(`${m.edition}|${m.theme}|${m.hour}`)*eligible.length)];
    return {title:resolveText(pick.title,m),speaker:pick.speaker,body:resolveText(pick.body,m),options:pick.options.map(o=>({id:o.id,name:resolveText(o.name,m),desc:resolveText(o.desc,m),delta:o.delta}))};
  }
  /* ==================== 对手进度情报 ====================
   * 对手终审分固定，但过程分按小时插值 + 种子抖动 ±4%，42h 后冻结快照——
   * 是「预估」而非剧透：路演前看到的情报保留区间模糊，答辩选择有依据但无保底。 */
  function intel(m){
    const t=THEMES.find(t=>t.id===m.theme),s=metrics(m);
    const totalOf=values=>Object.entries(t.weights).reduce((n,[k,w])=>n+values[k]*w,0);
    const mine=totalOf(s);
    const capped=Math.min(m.hour,42),prog=0.22+0.78*capped/48;
    return {hour:m.hour,snapshotHour:capped,mine:Math.round(mine),rivals:m.rivals.map(r=>{
      const noisy=hash(`${m.id}|${r.id}|${capped}`)*.08-.04;
      const est=Math.round(totalOf(r.scores)*(prog+noisy)/5)*5;
      return {id:r.id,name:r.name,strong:r.strong,est,gap:Math.round(mine-est)};
    })};
  }
  function step(c){
    const m=active(c);if(!m||m.phase!=='live'||m.pending)return false;
    const p=Object.fromEntries(Object.keys(ROLES).map(r=>[r,rolePower(m,r)])),pace=PACES[m.pace],early=m.hour<24;
    m.hour++;
    m.work+=(.85+p.dev/75+p.product/220)*pace.speed*(m.tactic==='prototype'?1.18:m.tactic==='moonshot'?.88:early?.84:1.08);
    m.stats.insight+=(.3+p.research/95+p.product/260)*(m.tactic==='validate'&&early?1.35:m.tactic==='prototype'?.85:1);
    m.stats.novelty+=(.16+p.intel/175)*(m.tactic==='moonshot'?1.65:1);
    m.stats.stability+=(.12+p.dev/210+p.intel/350)-(m.pace==='sprint'?.65:0)-(m.tactic==='prototype'?.3:0);
    m.stats.pitch+=(.2+p.pitch/110)*(m.hour>36?1.65:.8);
    for(const member of m.team){const load=Object.values(m.assignments).filter(id=>String(id)===member.id).length;member.fatigue=clamp(member.fatigue+(load?pace.fatigue*(1+(load-1)*.22):-1.5),0,90);}
    for(const key of Object.keys(m.stats))m.stats[key]=clamp(m.stats[key]);
    if(m.hour%6===0){
      /* 场边情报：对手动态 + 预估分对照（你的位置一目了然，决策有据） */
      const iv=intel(m);
      const leader=iv.rivals.slice().sort((a,b)=>b.est-a.est)[0];
      const ahead=iv.rivals.filter(r=>r.gap>0).length;
      const stageText=m.hour<18?'已锁定目标用户与方案':m.hour<30?'核心原型进入试用':m.hour<42?'正在收集最后一轮反馈':'已提交作品，等待路演';
      const pos=ahead===0?`预估分落后全部对手（榜首 ${leader.est} 分）`:ahead===3?`预估分领先全部对手`:ahead===2?`领先 2 队、落后榜首 ${-iv.rivals.slice().sort((a,b)=>b.est-a.est)[0].gap} 分`:`领先 1 队、落后榜首 ${-leader.gap} 分`;
      log(m,`${leader.name} ${stageText}，预估 ${leader.est} 分居首；你 ${iv.mine} 分，${pos}。`);
    }
    if([8,20,32,44].includes(m.hour)){const stage=Math.min(2,Math.floor(metrics(m).delivery/34));log(m,`${m.name} · ${THEMES.find(t=>t.id===m.theme).features[stage]}正在成形，点击产品预览试用。`);}
    m.pending=event(m);
    if(m.hour===48){m.phase='pitch';log(m,'开发窗口关闭。带着作品与证据，走上路演台。');}
    return true;
  }
  function decide(c,id){const m=active(c),choice=m?.pending?.options.find(o=>o.id===id);if(!choice||m.phase!=='live')throw Error('当前没有这项待处理决策。');for(const [key,v] of Object.entries(choice.delta)){if(key==='work')m.work=Math.max(0,m.work+v);else m.stats[key]=clamp(m.stats[key]+v);}m.decisions.push({hour:m.hour,name:choice.name,desc:choice.desc});log(m,`你决定：${choice.name}。${choice.desc}`);m.pending=null;}
  const PITCHES={evidence:{name:'用真实试用证据答辩',desc:'用户价值达到 65 时，路演 +12；否则 +3。'},demo:{name:'现场跑通完整演示',desc:'交付 ≥85 且可靠性 ≥65 时，路演 +18；否则演示受阻，路演 -10。'},honest:{name:'坦诚边界，讲清下一步',desc:'路演 +6、可靠性 +3；适合尚有缺口的作品。'}};
  function pitch(c,id){const m=active(c);if(m?.phase!=='pitch'||!PITCHES[id])throw Error('现在不是路演环节。');const s=metrics(m);let delta=id==='evidence'?(s.insight>=65?12:3):id==='demo'?(s.delivery>=85&&s.stability>=65?18:-10):6;m.stats.pitch=clamp(m.stats.pitch+delta);if(id==='honest')m.stats.stability=clamp(m.stats.stability+3);m.decisions.push({hour:48,name:PITCHES[id].name,desc:`路演表达 ${delta>=0?'+':''}${delta}${id==='honest'?'，可靠性 +3':''}。`});
    const t=THEMES.find(t=>t.id===m.theme),scores=metrics(m);for(const k of Object.keys(scores))scores[k]=Math.round(scores[k]);
    const total=values=>Math.round(Object.entries(t.weights).reduce((n,[k,w])=>n+values[k]*w,0)*10)/10;
    // An incomplete / unreliable build cannot win on a pitch alone.
    const raw=total(scores),cap=scores.delivery<50?49:scores.stability<40?59:100;
    const rows=[{id:'player',name:'你的 AI 产品组',scores,score:Math.min(raw,cap),you:true},...m.rivals.map(r=>({id:r.id,name:r.name,scores:r.scores,score:total(r.scores)}))].sort((a,b)=>b.score-a.score||b.scores.delivery-a.scores.delivery||a.id.localeCompare(b.id));
    const rank=rows.findIndex(x=>x.you)+1; const hp=root.Prestige?.HACKATHON_POINTS||{1:5,2:3,3:2}; m.result={rows,rank,score:rows.find(x=>x.you).score,scores,cap,prize:[900,500,250,100][rank-1],prestige:hp[rank]||0};m.phase='reveal';m.revealed=0;return m.result;
  }
  function reveal(c,people){const m=active(c);if(m?.phase!=='reveal')throw Error('还没有可以揭晓的结果。');m.revealed=Math.min(4,m.revealed+1);if(m.revealed===4)finish(c,people);return m.revealed;}
  function finish(c,people){
    const h=ensure(c),m=h.active;if(m?.phase==='done')return m;if(m?.phase!=='reveal'||m.revealed<4)throw Error('请先完成颁奖揭晓。');
    m.phase='done';c.cash+=m.result.prize;root.Prestige?.add(c,{id:m.id,amount:m.result.prestige,reason:`部门创新邀请赛第 ${m.result.rank} 名`,source:'hackathon'});
    /* 赛后休整（P2）：参赛在职成员按赛中疲劳挂 1–2 天休整——
     * 期间项目产能 ×0.7（Project.tick），谈心（Mindset.talk）可提前唤醒。
     * 疲劳 >50 → 2 天，否则 1 天；冲刺节奏的隐性代价在这里结算。 */
    const members=people||root.people;const recovery=[];
    if(members)for(const member of m.team){
      if(member.isPlayer)continue;
      const p=members.find(x=>String(x.id)===String(member.id));
      if(p&&p.state==='已入职'){
        const days=member.fatigue>50?2:1;
        p.recoveringUntil=c.day+days;
        recovery.push(`${p.name}（${days} 天）`);
      }
    }
    h.history.unshift(m);
    root.Tasks?.record(c,'matches',m.id);root.Tasks?.sync(c,people||root.people,root.state);
    if(c.spine&&root.Spine){const msg=root.Spine.pushMsg(c,{from:'hr',subject:`部门创新邀请赛 · ${m.name} 荣誉归档`,text:`第 ${m.result.rank} 名，终审 ${m.result.score} 分，奖金 ¥${m.result.prize} 已入账。${recovery.length?`参赛队员赛后休整：${recovery.join('、')}。休整期间项目产能七成，一对一谈心可让他们提前归队。`:''}作品与关键决策已保存在赛事中心；可以转为正式项目继续打磨。`});msg.hackathon=true;}
    return m;
  }
  function abandon(c){const m=active(c);if(!m||!busy(c))throw Error('没有进行中的比赛。');m.phase='abandoned';log(m,'本场已退赛，保留参赛冷却，不发放奖励。');}
  function convert(c,people,id){const m=ensure(c).history.find(x=>x.id===id);if(!m||m.phase!=='done')throw Error('请先完成比赛。');if(m.productId)throw Error('这份作品已经立项。');if(m.result.scores.delivery<50)throw Error('原型完成度不足 50%，暂时无法转立项。');if(!root.Project?.canCreateProduct(c))throw Error('请先完成当前产品正式上线；作品会一直保存在这里。');const t=THEMES.find(t=>t.id===m.theme);const p=root.Project.createProduct(c,people,{name:m.name,category:t.id,topic:t.topic,audience:t.audience,job:t.job,scope:m.scope});p.hackathonOrigin={id:m.id,rank:m.result.rank,score:m.result.score,decisions:m.decisions.map(x=>({...x}))};m.productId=p.id;return p;}
  const api={ROLES,TACTICS,SCOPES,PACES,THEMES,METRICS,PITCHES,TEAM_INFO,EVENTS,ensureTeams,teams,rivalEntries,memberOf,ensure,invite,roster,draft,active,busy,start,ability,rolePower,metrics,intel,configure,assign,step,decide,pitch,reveal,finish,abandon,convert};root.Hackathon=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
