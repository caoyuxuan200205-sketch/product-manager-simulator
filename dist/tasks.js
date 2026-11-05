(function(root){
  'use strict';
  const chapters=['在这里开始','把想法变成工作','学会组织协作','从上线走向迭代','让团队持续成长','经营自己的长期方向'];
  const names=['找到自己的位置','第一份候选名单','把面试做完整','发出第一份邀请','欢迎你的第一位队友','明确要解决的问题','把事交给合适的人','在过程中帮助队友','看见第一份交付','做一次进度同步','再认识一种人才','形成交付节奏','借到专业力量','和研发把话说清楚','第一版终于上线','听见用户的声音','找到下一步重点','让方案回应问题','带团队完成正式交付','回头看一次变化','从单人配合到小组','让经验传下去','看见真实成长','在另一种场景磨合','把经验带回工作','选择下一项挑战','维持两条工作线','根据结果调整策略','做出连续的成果','决定接下来怎么走'];
  const descriptions=['确认你的工位，之后新队友会坐在附近。','通过公司官网收到一轮简历，认识招聘成本与反馈。','问三个不同问题，结束面试并填写四项评价。','第一位自己招聘的实习生正式入职。','完成新人谈话，对齐成长方向和工作方式。','完成产品立项，明确用户、需求和 MVP 范围。','将可执行的任务分配给在岗实习生。','完成一次实际指导，让队友积累成长经验。','正式验收第一项任务，开放同事推荐。','在正式会议中回应一次上级的进度问题。','完成第二位不同候选人的有效面试，不要求录用。','累计验收三项任务，并完成两场有效面试，开放小红书。','将一项任务所需的跨部门协作全部安排到位。','完成研发评审的全部轮次，确认需求边界。','结项并上线第一版 MVP，开放创新邀请赛。','查看有效日运营记录与用户反馈，理解上线表现。','根据 MVP 结果确认激活、留存或可靠性的迭代方向。','验收正式版中一项回应迭代方向的任务。','完成 V1.0 正式上线与阶段绩效结算。','比较两版真实上线结果，并回应复盘问题。','两位实习生同时在岗，探索导师结对。','安排符合资格的导师与学员。','观察一位队友入职后的能力成长。','完成一届创新邀请赛，不要求名次。','将赛事经验带回项目，再做一次团队复盘。','探索已开放的项目分支，选择新的挑战。','体验多项目分工与资源取舍。','将实际用户反馈转成对应的改进工作。','累计完成三次不同项目结项。','复盘长期方向，选择增长、培养或交付。'];
  const pages=['office','interns','interns','interns','orgchart','projects','projects','orgchart','projects','messages','interns','projects','projects','projects','projects','analytics','projects','projects','projects','messages','interns','orgchart','orgchart','hackathon','messages','projects','projects','projects','projects','messages'];
  const main=names.map((title,i)=>({id:`M${String(i+1).padStart(2,'0')}`,title,description:descriptions[i],chapter:Math.floor(i/5),reward:[60,80,120,160,200,280][Math.floor(i/5)],page:pages[i],planned:false}));
  const chains=[
    {id:'days',title:'在这里工作的日子',unit:'个工作日',targets:[5,15,30,60,90,180],page:'office',note:'完成实际工作日日结，现实等待和刷新不计数。'},
    {id:'hires',title:'不断认识新的队友',unit:'位实习生',targets:[1,3,5,10,20,30],page:'interns',note:'累计不同人选的正式入职，不要求同时在岗，不含公司同事。'},
    {id:'users',title:'产品被更多人使用',unit:'位用户',targets:[100,1000,5000,10000,50000,200000],page:'analytics',note:'生涯中单个产品的最高累计用户；不相加每日总数或不同产品用户。'},
    {id:'reviews',title:'把事情一件件做完',unit:'项验收',targets:[5,15,30,60,100,200],page:'projects',note:'不同项目任务的首次正式验收，返工和重复查看不计数。'},
    {id:'projects',title:'每一次项目都有结果',unit:'次结项',targets:[1,3,5,10,20,30],page:'projects',note:'不同项目实例的真实结项。'},
    {id:'guidance',title:'让经验一点点积累',unit:'次指导',targets:[5,15,30,60,100,150],page:'orgchart',note:'实际成长指导，同一成员同一天至多一次，不含新人谈话。'},
    {id:'companionship',title:'和同一位队友走得更远',unit:'个工作日',targets:[5,10,20,40,60,90],page:'orgchart',note:'同一实习生持续在岗的已结算工作日，保留历史最高记录。'},
    {id:'matches',title:'在赛场积累经验',unit:'届赛事',targets:[1,3,5,10,20,30],page:'hackathon',note:'完成并结算的不同届次，不要求夺冠。'}
  ];
  const rewards=[100,150,200,300,500,800];
  // One-time task gifts. Array entries correspond to shop tiers I–IV.
  const lootTable={
    M05:'I102',M06:'E101',M09:'M101',M15:'E201',M19:'E303',
    M22:['I104','I205','I301','I301'],M25:['I103','I203','I304','I304'],M29:['M101','M201','M401','M401'],
    'S-days-2':'I101','S-hires-2':'I102','S-users-2':'I202','S-reviews-2':'M101',
    'S-projects-2':['I103','I203','I203','I203'],
    'S-guidance-2':['I104','I205','I205','I205'],
    'S-companionship-3':['I101','I201','I201','I201'],
    'S-matches-1':'E206',
    'S-days-6':['M101','M101','M401','M404'],
    'S-users-6':['I202','I202','I302','I403'],
    'S-matches-6':['I203','I203','I304','I405']
  };
  function resolveLoot(c,id){const gift=lootTable[id];if(!gift)return null;const tier=Math.max(1,Math.min(4,root.EquipmentSystem?.tier?.(c)||1));return Array.isArray(gift)?gift[tier-1]:gift;}
  function init(c){c.taskProgress={version:1,lootVersion:1,lootBackfill:{},legacy:false,unlocks:{hr:true,peer:false,social:false,mentor:false,hackathon:false},facts:{},completed:{},claimed:{},stats:{users:0,companionship:0},tracked:[],notices:[]};return c.taskProgress;}
  function ensure(c){
    if(!c.taskProgress){init(c);c.taskProgress.legacy=true;Object.keys(c.taskProgress.unlocks).forEach(k=>c.taskProgress.unlocks[k]=true);}
    const t=c.taskProgress;t.facts??={};t.completed??={};t.claimed??={};t.stats??={};t.tracked??=[];t.notices??=[];
    t.lootBackfill??={};
    if(t.lootVersion!==1){
      for(const [id,completed] of Object.entries(t.completed)){
        const gift=resolveLoot(c,id);if(!gift)continue;
        if(completed&&typeof completed==='object')completed.lootId??=gift;
        else t.completed[id]={day:Number(completed)||c.day,lootId:gift};
        if(t.claimed[id]&&!t.claimed[id].lootId){
          if(typeof t.claimed[id]!=='object')t.claimed[id]={day:c.day,amount:reward(id)};
          t.lootBackfill[id]=t.completed[id].lootId;
        }
      }
      t.lootVersion=1;
    }
    return t;
  }
  function loot(c,id){const completed=ensure(c).completed[id];return completed?.lootId||resolveLoot(c,id);}
  function backfill(c){return Object.keys(ensure(c).lootBackfill);}
  function validateLoot(request){
    if(!request.items.length)return null;
    const inventory=root.EquipmentSystem?.ensure?.(request.career);
    if(!inventory||!root.EquipmentCatalog)throw Error('装备与道具库存尚未就绪。');
    for(const id of request.items)if(!root.EquipmentCatalog.get(id))throw Error('任务物品配置无效。');
    return inventory;
  }
  function grantLoot(inventory,id){
    const def=root.EquipmentCatalog.get(id);
    if(def.kind==='equipment')inventory.equipmentInstances.push({uid:inventory.nextInstanceId++,definitionId:id,level:0,imprintId:null,imprintFocus:null,ownerRef:null});
    else inventory.itemStacks[id]=(inventory.itemStacks[id]||0)+1;
  }
  function record(c,type,key){
    if(!c||key==null)return;const t=ensure(c);(t.facts[type]??={})[String(key)]??=c.day;
  }
  const count=(t,type)=>Object.keys(t.facts[type]||{}).length;
  const mean=p=>Object.values(p.archetype?.realAbilities||{}).reduce((s,v)=>s+v,0)/Math.max(1,Object.keys(p.archetype?.realAbilities||{}).length);
  function joined(c,p){if(p.orgEmployee)return;const t=ensure(c);record(c,'hires',p.id);t.baselines??={};t.baselines[p.id]??=mean(p);}
  function products(c){const list=[...(c.products||[]),c.product].filter(Boolean);return list.filter((p,i)=>list.findIndex(x=>x===p||(p.id!=null&&p.id===x.id))===i);}
  function scan(c,people,state){
    const t=ensure(c),prs=c.projects||[];
    for(const p of people||[]){
      if(p.orgEmployee)continue;
      if(Number.isFinite(p.joinedDay)&&p.offer){
        joined(c,p);
        t.stats.growth=Math.max(t.stats.growth||0,mean(p)-t.baselines[p.id]);
        if(p.state==='已入职')t.stats.companionship=Math.max(t.stats.companionship||0,Math.max(0,c.day-p.joinedDay));
        if(p.mindset?.mentorId!=null)record(c,'mentors',`${p.id}:${p.mindset.mentorId}`);
      }
      if(state?.finished?.[p.id]&&[0,1,2,3].every(k=>Number(state.ratings?.[p.id]?.[k])>=1&&Number(state.ratings[p.id][k])<=5)){
        const qs=new Set((state.chats?.[p.id]||[]).filter(m=>m.mine).map(m=>String(m.text).trim()).filter(Boolean));
        if(qs.size>=3)record(c,'interviews',p.id);
      }
    }
    for(const pr of prs){
      if(pr.settled)record(c,'projects',pr.id);
      if(root.Project?.catalog?.[pr.kind]&&!root.Project.catalog[pr.kind].required)record(c,'sideProjects',pr.id);
      if(pr.battle?.status==='已解决')record(c,'battles',pr.id);
      for(const task of pr.tasks||[]){
        const key=`${pr.id}:${task.id}`;
        if(task.status==='已验收'){record(c,'reviews',key);if(pr.kind==='main2')record(c,'iterationReviews',key);}
        if((task.participants||[]).some(id=>id!=='player'&&people?.[id]&&!people[id].orgEmployee))record(c,'assignments',key);
        const collab=Object.values(task.collaboration||{});
        if(collab.length&&collab.every(x=>x.status==='已确认'))record(c,'collaboration',key);
      }
    }
    for(const [id,m] of Object.entries(c.memberMeetings||{}))if(m.status==='completed')record(c,'welcomes',`${id}:${m.joinedDay}`);
    for(const p of products(c)){
      record(c,'productsCreated',p.id);
      if(p.iteration)record(c,'iterations',p.id);
      for(const l of p.launches||[])record(c,l.version==='V1.0 正式上线'?'formalLaunches':'mvpLaunches',`${p.id}:${l.day}:${l.version}`);
      for(const row of p.dailyStats||[])if(Number.isFinite(row.totalUsers))t.stats.users=Math.max(t.stats.users||0,row.totalUsers);
    }
    for(const m of c.hackathon?.history||[])if(m.phase==='done'&&m.result)record(c,'matches',m.id);
    for(const m of c.combat?.history||[])if(m.phase==='done'&&m.settled&&m.receipt&&m.decision?.kind!=='forfeit')record(c,'matches',m.id);
    const parallel=prs.filter(pr=>!pr.settled&&(pr.tasks||[]).some(task=>task.status==='已验收'));
    if(parallel.length>=2)record(c,'parallelProjects','first');
    for(const m of c.spine?.messages||[])if(m.from==='boss'&&m.kind==='decision'&&m.resolved!=null){record(c,'bossReplies',m.id);if(m.taskMeeting==='comparison')record(c,'comparisonReplies',m.id);if(m.taskMeeting==='team')record(c,'teamReplies',m.id);}
    if(c.spine?.stage?.index===2&&c.spine.stage.status==='达成'&&!c.spine.stage.review?.pending&&count(t,'formalLaunches'))record(c,'formalReviews','stage2');
    const seat=c.office?.seating?.playerSeat;
    if(seat)record(c,'seat',seat);
    else if(Object.values(c.office?.assignments||{}).includes('player'))record(c,'seat','default');
    if((c.recruitRound||0)>0&&(c.channelReady?.hr||0)>0)record(c,'website','first');
    // A validated career day is durable evidence of completed day transitions in old saves.
    if(t.legacy)t.stats.legacyDays??=Math.max(0,c.day-1);
  }
  function values(c){
    const t=ensure(c);return {days:count(t,'days')+(t.stats.legacyDays||0),hires:count(t,'hires'),users:t.stats.users||0,reviews:count(t,'reviews'),projects:count(t,'projects'),guidance:count(t,'guidance'),companionship:t.stats.companionship||0,matches:count(t,'matches')};
  }
  function metrics(c){
    const t=ensure(c),n=k=>count(t,k),conditions=[n('seat'),n('website'),n('interviews'),n('hires'),n('welcomes'),n('productsCreated'),n('assignments'),n('guidance'),n('reviews'),n('bossReplies'),n('interviews'),n('reviews'),n('collaboration'),n('battles'),n('mvpLaunches'),n('analyticsRead'),n('iterations'),n('iterationReviews'),n('formalReviews'),n('comparisonReplies'),n('teamTwo')?2:0,n('mentors'),t.stats.growth||0,n('matches'),n('postMatchReviews')&&n('teamReplies')?1:0,n('sideProjects'),n('parallelProjects'),n('improvements'),n('projects'),n('directionReplies')];
    return conditions.map((v,i)=>{const target=({10:2,11:3,20:2,22:5,28:3})[i]||1;return {current:Math.min(v,target),target,ready:v>=target&&(i!==11||n('interviews')>=2)};});
  }
  function unlock(c,key,label,notify){
    const t=ensure(c);if(t.unlocks[key])return;t.unlocks[key]=true;
    if(notify){t.notices.push(`已解锁${label}`);root.Spine?.pushMsg(c,{from:'hr',kind:'note',subject:`玩法开放 · ${label}`,text:`你已经满足任务条件，${label}现已可用。可以按自己的工作安排尝试，详细进度在任务页面查看。`});}
  }
  function sync(c,people=[],state=null,notify=true){
    if(!c)return;const t=ensure(c);scan(c,people,state);
    if(people.filter(p=>!p.orgEmployee&&p.state==='已入职'&&p.offer&&Number.isFinite(p.joinedDay)).length>=2){record(c,'teamTwo','first');unlock(c,'mentor','导师结对',notify);}
    const m=metrics(c);
    for(const [i,spec] of main.entries())if(!spec.planned&&m[i]?.ready&&!t.completed[spec.id]){t.completed[spec.id]={day:c.day,lootId:resolveLoot(c,spec.id)};if(notify)t.notices.push(`完成主线：${spec.title}`);}
    const vals=values(c);
    for(const chain of chains)chain.targets.forEach((target,i)=>{const id=`S-${chain.id}-${i+1}`;if(vals[chain.id]>=target&&!t.completed[id]){t.completed[id]={day:c.day,lootId:resolveLoot(c,id)};if(notify)t.notices.push(`完成支线：${chain.title} · ${target}${chain.unit}`);}});
    if(count(t,'welcomes')&&count(t,'reviews'))unlock(c,'peer','同事推荐',notify);
    if(count(t,'interviews')>=2&&count(t,'reviews')>=3)unlock(c,'social','小红书招聘',notify);
    if(count(t,'mvpLaunches'))unlock(c,'hackathon','部门创新邀请赛',notify);
    root.LeagueMatchday?.sync(c,{notify});
    return t;
  }
  function can(c,key){return !c||!!ensure(c).unlocks[key];}
  function reward(id){const spec=main.find(x=>x.id===id);if(spec&&!spec.planned)return spec.reward;const match=/^S-([a-z]+)-(\d)$/.exec(id||'');return match&&chains.some(x=>x.id===match[1])?rewards[Number(match[2])-1]||0:0;}
  function pending(c){const t=ensure(c);return Object.keys(t.completed).filter(id=>!t.claimed[id]&&reward(id)>0);}
  function claim(c,id){
    const t=ensure(c),ids=id==='all'?pending(c):[id];
    if(!ids.length)throw Error('没有待领取的奖励。');
    if(ids.some(k=>!t.completed[k]||t.claimed[k]||!reward(k)))throw Error('任务尚未完成或奖励已经领取。');
    const gifts=ids.map(k=>loot(c,k)),inventory=gifts.some(Boolean)?validateLoot({career:c,items:gifts.filter(Boolean)}):null;
    const amount=ids.reduce((sum,k)=>sum+reward(k),0);
    for(const [i,k] of ids.entries()){t.claimed[k]={day:c.day,amount:reward(k),lootId:gifts[i]};if(gifts[i])grantLoot(inventory,gifts[i]);}
    c.cash+=amount;return amount;
  }
  function claimBackfill(c,id='all'){
    const t=ensure(c),ids=id==='all'?backfill(c):t.lootBackfill[id]?[id]:[];
    if(!ids.length)throw Error('没有待补发的物资。');
    const gifts=ids.map(id=>t.lootBackfill[id]),inventory=validateLoot({career:c,items:gifts});
    for(const [i,id] of ids.entries()){grantLoot(inventory,gifts[i]);t.claimed[id].lootId=gifts[i];delete t.lootBackfill[id];}
    return ids;
  }
  function recommend(c){const t=ensure(c);return main.find(s=>!s.planned&&!t.completed[s.id])||null;}
  function track(c,id){
    const t=ensure(c),isMain=main.some(s=>s.id===id&&!s.planned),isSide=chains.some(s=>s.id===id);if(!isMain&&!isSide)throw Error('任务不存在。');
    if(t.tracked.includes(id)){t.tracked=t.tracked.filter(x=>x!==id);return;}
    if(isMain)t.tracked=t.tracked.filter(x=>!/^M/.test(x));
    else if(t.tracked.filter(x=>!/^M/.test(x)).length>=2)throw Error('最多追踪两条支线，请先取消一条。');
    t.tracked.push(id);
  }
  function improvementTargets(c){
    return (c.projects||[]).filter(pr=>!pr.settled).flatMap(pr=>(pr.tasks||[]).filter(task=>task.status!=='已验收').map(task=>({projectId:pr.id,taskId:task.id,name:`${pr.name} · ${task.name}`}))).slice(0,8);
  }
  function refreshImprovement(c,msg){
    const targets=improvementTargets(c);
    if(targets.length){msg.options=targets.map(target=>({label:target.name,reply:'已记录改进目标。请在项目页安排、推进并正式验收这项工作。',target}));return true;}
    msg.kind='note';msg.read=true;msg.text+='\n\n当前工作均已完成，本次讨论已归档。接取新项目后可以重新规划改进。';delete msg.options;delete ensure(c).meetings.improvement;return false;
  }
  function validateMeeting(c,msg,opt){
    if(msg.taskMeeting!=='improvement')return;
    const pr=(c.projects||[]).find(p=>p.id===opt.target?.projectId),task=pr?.tasks?.find(t=>t.id===opt.target?.taskId);
    if(!pr||pr.settled||!task||task.status==='已验收'){
      const available=refreshImprovement(c,msg);
      throw Error(available?'这项目标已经完成，请重新打开会议，选择尚未验收的工作。':'当前工作均已完成，请先接取新项目，再重新规划改进。');
    }
  }
  function meeting(c,kind){
    const t=ensure(c);if(!['sync','comparison','team','improvement','direction'].includes(kind))throw Error('会议不存在。');
    if(kind==='comparison'&&!products(c).some(p=>(p.launches||[]).some(l=>l.version==='MVP 内测')&&(p.launches||[]).some(l=>l.version==='V1.0 正式上线')))throw Error('先完成 MVP 和 V1.0 两次上线，再进行比较复盘。');
    if(kind==='team'&&!count(t,'postMatchReviews'))throw Error('先完成一届比赛，再验收一项赛后的真实项目任务，随后进行团队复盘。');
    if(kind==='direction'&&(!t.completed.M29||!t.completed.M25))throw Error('先完成赛后团队复盘与累计三次项目结项，再确定长期方向。');
    t.meetings??={};let msg=(c.spine?.messages||[]).find(m=>m.id===t.meetings[kind]);
    if(msg&&kind==='improvement'&&msg.resolved===null&&!refreshImprovement(c,msg))msg=null;
    if(msg)return msg;
    const settledKinds={sync:'bossReplies',comparison:'comparisonReplies',team:'teamReplies',direction:'directionReplies'};
    if(t.meetings[kind]&&(t.facts[settledKinds[kind]]?.[t.meetings[kind]]||kind==='improvement'&&t.improvement))throw Error('这次会议已经完成，结果已保存在任务进度中。');
    if(kind==='team'){
      msg=root.Spine.pushMsg(c,{from:'boss',kind:'decision',subject:'任务主线 · 把赛场经验带回团队',text:'比赛已经结束，团队也完成了新的项目验收。回头看，比赛里的哪种经验值得带回日常工作？',options:[{label:'把分工和里程碑安排得更清楚',reply:'保留这次有效的分工方式，后续项目继续验证。'},{label:'多留时间做用户验证与质量检查',reply:'用证据决定取舍，把检查安排进交付流程。'},{label:'控制冲刺频率，照顾队友的节奏',reply:'让休整和交付一起进入计划，团队才能持续工作。'}]});
    }else if(kind==='direction'){
      msg=root.Spine.pushMsg(c,{from:'boss',kind:'decision',subject:'任务主线 · 选择你的长期方向',text:'你已经完成了多次项目交付与团队复盘。接下来希望把更多注意力放在哪里？选择会改变办公楼层默认追踪的长期任务，也可以随时手动追踪其他支线。',options:[{label:'产品增长：持续理解用户与反馈',reply:'接下来优先关注用户增长。',focus:'users'},{label:'团队培养：帮助队友稳定成长',reply:'接下来优先关注指导与队友成长。',focus:'guidance'},{label:'多项目交付：积累稳定的成果',reply:'接下来优先关注累计验收。',focus:'reviews'}]});
    }else if(kind==='improvement'){
      const product=products(c).find(p=>p.status==='已正式上线'&&(p.voices?.length||p.latestLaunch?.feedback?.length));
      if(!product)throw Error('先完成正式上线，再根据实际用户反馈规划改进。');
      const targets=improvementTargets(c);
      if(!targets.length)throw Error('请先在项目页接取一项新的项目，才能把反馈转成具体工作。');
      const feedback=product.voices?.at(-1)?.text||product.latestLaunch.feedback[0];
      msg=root.Spine.pushMsg(c,{from:'boss',kind:'decision',subject:'任务主线 · 将反馈转成改进',text:`「${product.name}」用户反馈：“${feedback}”\n\n请选择一项你准备推进的真实任务，把反馈作为需求依据。完成这项任务的正式验收后，本主线任务才会完成。`,options:targets.map(target=>({label:target.name,reply:'已记录改进目标。请在项目页安排、推进并正式验收这项工作。',target}))});
      msg.taskFeedback=feedback;
    }
    if(msg){msg.taskMeeting=kind;t.meetings[kind]=msg.id;return msg;}
    const p=products(c).find(p=>(p.launches||[]).length>=2),a=p?.launches.find(l=>l.version==='MVP 内测'),b=p?.launches.find(l=>l.version==='V1.0 正式上线');
    msg=root.Spine.pushMsg(c,{from:'boss',kind:'decision',subject:kind==='sync'?'任务主线 · 一次进度同步':'任务主线 · 从 MVP 到正式版',text:kind==='sync'?'我们对齐一下当前项目：你会怎样说明进展和下一步安排？如实同步也能帮助我们更早处理风险。':`「${p.name}」已完成两次上线。MVP：激活 ${a.activation}%、留存 ${a.retention}%、满意度 ${a.satisfaction}；V1.0：激活 ${b.activation}%、留存 ${b.retention}%、满意度 ${b.satisfaction}。结合这些变化，你接下来更关注什么？`,options:kind==='sync'?[
      {label:'说明已完成的交付和下一步计划',trust:1,reply:'好，按成果和计划同步，我们继续推进。'},
      {label:'把当前风险和需要的支持讲清楚',pressure:-1,reply:'风险提前说，我们一起确认能协调的资源。'}
    ]:[{label:'优先理解用户为什么留下或离开',reply:'继续把留存变化和真实反馈联系起来。'},{label:'优先检查结果可靠性与使用体验',reply:'把问题转成能验收的改进工作。'},{label:'先稳定团队节奏，再安排下一项交付',reply:'稳定的交付同样重要，我们按资源安排下一步。'}]});
    msg.taskMeeting=kind;t.meetings[kind]=msg.id;return msg;
  }
  function meetingResolved(c,msg,opt){
    if(msg.taskMeeting==='team')record(c,'teamReplies',msg.id);
    if(msg.taskMeeting==='direction'){record(c,'directionReplies',msg.id);const t=ensure(c);t.focus=opt.focus;t.tracked=t.tracked.filter(id=>/^M/.test(id));t.tracked.push(opt.focus);}
    if(msg.taskMeeting==='improvement'&&opt.target)ensure(c).improvement={...opt.target,day:c.day,feedback:msg.taskFeedback};
  }
  function reviewed(c,people,pr,task){
    record(c,'reviews',`${pr.id}:${task.id}`);
    if((c.hackathon?.history||[]).some(m=>m.phase==='done'&&m.result)||(c.combat?.history||[]).some(m=>m.phase==='done'&&m.settled&&m.receipt&&m.decision?.kind!=='forfeit'))record(c,'postMatchReviews',`${pr.id}:${task.id}`);
    const plan=ensure(c).improvement;if(plan?.projectId===pr.id&&plan.taskId===task.id)record(c,'improvements',`${pr.id}:${task.id}`);
    sync(c,people,root.state);
  }
  root.Tasks={init,ensure,record,joined,reviewed,meetingResolved,validateMeeting,sync,can,main,chapters,chains,rewards,values,metrics,pending,reward,loot,backfill,claim,claimBackfill,recommend,track,meeting,products};
  if(typeof module!=='undefined')module.exports=root.Tasks;
})(typeof window!=='undefined'?window:globalThis);
