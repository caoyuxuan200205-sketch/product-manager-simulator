(function(root){

  'use strict';
  const displayRect=el=>{const r=el?.getBoundingClientRect();return root.GameDisplay?.rect(r)||r;};

  // Only new careers opt in. An unfinished first meeting resumes; completed meetings never restart.
  const steps = [
    {page:'office', speaker:'hr', label:'入职见面会', title:'欢迎加入，先一起开个短会。', intro:true},
    {page:'office', speaker:'hr', label:'选择你的工位', title:'同事们已经入座，这一片留给你和队友。', seatChoice:true, target:'.office-viewport', text:'公司同事的工位已经安排好了。3 楼相邻的 C、F 两组是你的团队区，从高亮的空位中选一个喜欢的位置吧。其余 7 个位置会留给后续入职的实习生，方便你们一起工作。', hint:'点击地图里的预留工位，或在下方选择。之后新人会优先在你附近入座。'},
    {page:'office', speaker:'hr', label:'认识工作台', title:'左侧，是你每天工作的入口。', target:'.sidebar nav', text:'办公楼层是每天上班的主场景，同事来信会随游戏时间弹出，在现场处理。「消息」保存历史记录。项目负责交付，招聘用来找人，「公司」包含组织架构和团队。「任务」里的主线带你探索玩法，支线记录整个生涯的累计成果。切换页面不额外扣时。', hint:'先认一下位置，接下来我们一起点开几个常用入口。'},
    {page:'office', speaker:'hr', label:'工作时间与状态', title:'把工作时间，花在值得的事上。', target:'.topbar', text:c=>`工作活动在 09:00—18:00 随时钟推进，多任务分摊速度。面试和指导各需 30 分钟；查看资料、安排任务和发 Offer 不额外扣时。顶部还显示上级信任、压力、幸福感，以及现金和团队日薪。日薪基准预算是 ¥${c.dailyCap}，超过后会出现红字预警。`, hint:'阅读和决策暂停计时；活动可暂停，进度可跨日保留。'},
    {page:'office', speaker:'boss', label:'项目目标', title:'先打开项目，看看你要负责什么。', target:'.sidebar [data-page="projects"]', actionPage:'projects', text:'我是周砚，你的直属上级。产品经理的成绩靠交付来证明。先点开左侧「项目」，我带你看目标与交付流程。', hint:'请点击高亮的「项目」入口。'},
    {page:'projects', speaker:'boss', label:'交付流程', title:'从用户问题开始，把产品真正做出来。', target:'.product-workspace-empty, .project-main-panel', text:c=>(c.products||[]).length?'这里展示产品、阶段期限和任务。把任务分给合适的成员，等待交付后再验收；所有任务完成后还要结项，才能得到产品上线结果。':'这里是你的产品工作台。会后点击「新建产品项目」，选择方向、用户、核心任务与 MVP 范围。立项后查看期限，完成需求评审，再安排团队交付。', hint:'项目工作随模拟分钟推进；任务交付后需要你验收，完成后记得结项。'},
    {page:'projects', speaker:'hr', label:'招聘准备', title:'交付之前，先找合适的队友。', target:'.sidebar [data-page="interns"]', actionPage:'interns', text:'找人也是你的工作。不同招聘渠道的成本、反馈速度和薪资预期都不一样，我们先去招聘页看看。', hint:'请点击高亮的「招聘」入口。'},
    {page:'interns', speaker:'hr', label:'官网招募 · 立即反馈', title:'一起招到你的第一位队友。', recruit:'channel', target:'[data-action="career-recruit"][data-channel-id="hr"]', text:'这次从公司官网开始：不额外扣时，立即收到最多 4 份简历，不用推进工作日。官网候选人的期望薪资上浮约 20%。我们会完成一次真实招聘，首位新人由我协助当天入职。', hint:'点击高亮的「开始本轮」。只有实际面试占用工作时间。'},
    {page:'interns', speaker:'hr', label:'阅读简历 · 选择人选', title:'先看职责、经历、薪资与可实习时长。', recruit:'candidate', target:'#candidate-list', text:'官网简历已经送达。点一位候选人，查看中间的档案：学校和自述技能只供参考，项目亮点要在面试中验证。也要看期望日薪与可实习时长，找一位符合团队需要的人。', hint:'可以切换候选人比较；选好后点击「下一步」，再开始面试。'},
    {page:'interns', speaker:'hr', label:'开始面试', title:'接下来，我们和你选的人聊一聊。', recruit:'start', target:'#interview-panel [data-action="start"]', text:'平时每次面试占用 30 分钟专注时间；首次引导直接进入面谈，保持会议连续。先听候选人自我介绍，再用具体问题核验简历，不能只凭学校或第一印象做判断。', hint:'点击高亮的「开始面试」。'},
    {page:'interns', speaker:'boss', label:'面试追问 · 项目职责', title:'先问清楚：哪些事情是候选人亲手做的？', recruit:'question', question:'你在项目中具体负责哪部分？', target:'.quickbuttons [data-question="你在项目中具体负责哪部分？"]', text:'简历上的「参与」和「负责」不是一回事。追问具体职责、难点和结果，判断候选人是否有真实经验。右侧会记录问题、回答，以及实际发现的线索。', hint:'点击这个问题，读完真实回答后再继续。'},
    {page:'interns', speaker:'hr', label:'面试追问 · 实习安排', title:'再确认：能和团队一起工作多久？', recruit:'question', question:'下半年有秋招或考研计划吗？', target:'.quickbuttons [data-question="下半年有秋招或考研计划吗？"]', text:'能力合适，还要确认到岗时间与实习安排。秋招、考研和其他计划可能影响留存；把这些信息与简历中的实习时长交叉核对，留意回答中没有说清楚的部分。', hint:'点击问题，阅读回答；这是留存判断的依据，不是稳定性的保证。'},
    {page:'interns', speaker:'boss', label:'面试追问 · 协作判断', title:'最后看看：遇到研发分歧，会怎么推进？', recruit:'question', question:'如果研发说需求做不了，你怎么办？', target:'.quickbuttons [data-question="如果研发说需求做不了，你怎么办？"]', text:'产品工作需要协调需求、技术和交付。看候选人是否会追问原因、明确限制、讨论替代方案，而不是只催促或直接放弃。后续招聘也可以在输入框自由追问。', hint:'点击问题，阅读真实回答后继续。'},
    {page:'interns', speaker:'hr', label:'结束本轮面试', title:'收集到证据后，再记录自己的判断。', recruit:'end', target:'#interview-panel [data-action="end"]', text:'我们已经核验了项目职责、实习安排和协作方式。点击「结束」进入评价。结束不额外扣时。', hint:'点击高亮的「结束」。'},
    {page:'interns', speaker:'boss', label:'面试评价', title:'四项打分，是你自己的判断。', recruit:'evaluation', target:'#interview-panel .review', text:'分别给产品思维、技术理解、执行推进、留存稳定打分。评分不会改写候选人的真实能力，也不决定 Offer 是否被接受。根据刚才的回答留下判断，入职后再通过实际表现验证。', hint:'完成四项星级评价即可继续；也可以写下仍需核验的问题并保存。'},
    {page:'interns', speaker:'hr', label:'发出 Offer', title:'决定录用后，确认日薪与预算。', recruit:'offer', target:'#profile-panel [data-action="offer"]', text:'点击「录用并发 Offer」，在弹窗里填写日薪，确认不额外扣时。首次招聘请按候选人的期望日薪发出，我会协助当天确认入职。工资在日结时扣除，团队总日薪超过预算会有预警。以后录用仍按正常回复和入职时间等待。', hint:'打开 Offer 弹窗，核对薪资后点击「确认发出」。'},
    {page:'orgchart', companyTab:'team', speaker:'hr', label:'第一位队友已入职', title:'招聘完成，新人会坐在你附近。', recruit:'hired', target:'.company-team-page', text:c=>{const r=c.onboarding.recruitment,p=root.people.find(p=>p.id===r.joinedId),loc=root.Office.locate(c,'talent:'+p?.id);return `${p?.name||'第一位实习生'}已确认入职，日薪 ¥${p?.offer?.salary||0}${loc?'，工位在 '+loc.replace(':','F · '):''}。从招募、面试到 Offer，本次只在面试执行期间消耗模拟时间。入职不等于已经上岗，你还需要分配项目任务；散会后会安排新人谈话，回应会影响士气与成长。`;}, hint:'之后的实习生也会优先在预留区就近入座，接下来看看公司与团队入口。'},
    {page:'interns', speaker:'boss', label:'公司与团队', title:'人招来了，还要带着一起成长。', target:'.sidebar nav [data-page="orgchart"]', actionPage:'orgchart', text:'团队管理放在「公司」里，和公司介绍、组织架构一起查看。先打开公司，我带你找到团队。', hint:'请点击高亮的「公司」入口。'},
    {page:'orgchart', companyTab:'org', speaker:'boss', label:'团队管理', title:'在公司里，打开你的团队。', target:'.company-tabs [data-tab="team"]', actionTab:'team', text:'这里可以查看成员、待回复的 Offer 和成长情况。成员入职后再安排上岗、指导和导师；空闲的人不会自动帮你完成任务。', hint:'请点击公司页上方高亮的「团队」页签。'},
    {page:'orgchart', companyTab:'team', speaker:'hr', label:'消息记录', title:'工作中的沟通，都会留下记录。', target:'.sidebar [data-page="messages"]', actionPage:'messages', text:'HR、上级和研发会在办公楼层找你，时间运行时陆续弹出消息。这里可以回看已经送达的消息、回复和会议纪要；未完成的紧急沟通可以返回办公楼层继续。', hint:'请点击高亮的「消息」入口，认识历史记录。'},
    {page:'messages', speaker:'boss', label:'会议演练', title:'进度有风险时，你准备怎么同步？', practice:true, target:'.ibx-read', text:'假设任务可能延期，会议上你会怎么说？选一个回复，看看处理思路。正式事件也会这样让你选择，回复后才显示实际影响。', hint:'这是一道会议练习，不额外扣时，也不改变信任和压力。'},
    {page:'office', speaker:'hr', label:'一个工作日', title:'从上班到夜晚，时间都会继续向前。', target:'.office-time', text:'点击播放开始上班，消息会在时间运行中陆续弹出，阅读期间暂停。18:00 后同事陆续下班，部分工作日会有人留下加班；最晚 23:00 全员离开、办公室熄灯。00:00 结算薪资和项目，随后夜间加速走到次日 09:00；紧急事项仍须先回复。', hint:'会议期间时钟已暂停。会后点击播放，体验从白天、晚间到清晨的完整一天。'},
    {page:'office', speaker:'boss', label:'会议结束', title:'好，接下来一起把产品做出来。', finish:true, text:'你已经走过从招募、面试到 Offer 的流程。接下来完成新人谈话，根据队友能力定义产品目标、安排任务，留一点精力处理消息与验收。「任务」会记录刚才的真实操作，并提示下一步。完成欢迎谈话和首次验收后开放同事推荐；两场有效面试加三项验收后开放小红书。林悦和我都在，有问题随时来找我们。', hint:'散会后回到办公楼层，任务主线会陪你继续探索。'}
  ];
  const speakers={hr:{name:'林悦',title:'HRBP · 会议主持',portraitId:110},boss:{name:'周砚',title:'产品总监 · 直属上级',portraitId:116}};
  let overlay=null, frame=0, focusBefore=null;
  const career=()=>root.state?.career;
  const progress=()=>career()?.onboarding;
  const active=()=>progress()?.status==='active'&&!(career().workActivities?.items||[]).some(a=>a.id===progress().waitingActivity)&&!['title','setup'].includes(root.state?.page);
  const step=()=>steps[progress()?.step||0];
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const recruit=()=>progress()?.recruitment;
  const candidate=()=>root.people?.find(p=>p.id===recruit()?.candidateId);
  function answer(s){
    const chats=root.state.chats[candidate()?.id]||[],i=chats.findIndex(m=>m.mine&&m.text===s.question);
    return i>=0?chats[i+1]:null;
  }
  function recruitReady(s){
    if(!s.recruit)return true;
    if(s.recruit==='candidate')return !!candidate();
    if(s.recruit==='question')return !!answer(s);
    if(s.recruit==='evaluation')return [0,1,2,3].every(i=>root.state.ratings[candidate()?.id]?.[i]>=1);
    return s.recruit==='hired';
  }
  function recruitActionDone(s){
    const r=recruit();
    if(!r)return false;
    return s.recruit==='channel'&&r.round!=null||s.recruit==='start'&&(root.state.started[r.candidateId]||root.state.finished[r.candidateId])||s.recruit==='end'&&root.state.finished[r.candidateId]||s.recruit==='offer'&&r.joinedId!=null;
  }
  function recruitSelector(s){
    if(s.recruit==='candidate')return '#candidate-list .candidate';
    if(s.recruit==='evaluation')return '#interview-panel [data-rate], #note, #interview-panel [data-action="save-note"]';
    if(s.recruit==='offer')return s.target+', #modal #offer-salary, #modal [data-action="confirm-offer"], #modal [data-action="close"]';
    return s.recruit?s.target:null;
  }
  function syncRecruitment(){
    const p=progress(),c=career();
    p.recruitment??={status:'pending',candidateId:null,joinedId:null,round:null};
    const r=recruit();let s=step();
    // Existing careers already past recruitment keep their progress. A restored
    // tutorial with a team does not hire a second "first" intern.
    if(s.recruit&&r.status==='pending'&&root.people.some(p=>p.state==='已入职'&&!p.orgEmployee)){
      p.step=steps.findIndex(s=>s.actionPage==='orgchart');s=step();
    }
    if(root.state.started[r.candidateId]||root.state.finished[r.candidateId])r.locked=true;
    if(recruitActionDone(s)){p.step++;s=step();}
    r.phase=s.recruit||null;
    if(s.recruit==='channel')root.state.showRecruitChannels=true;
    if(s.recruit&&candidate()){root.state.person=r.candidateId;root.state.channel='hr';root.state.filter='全部';root.state.query='';}
    if(s.recruit==='evaluation')root.state.tab='我的评价';
    else if(['start','question','end'].includes(s.recruit))root.state.tab='对话';
  }
  function afterRecruitAction(){root.queueMicrotask(()=>{if(active()){root.render();save();}});}
  function forwardRecruitAction(selector){
    const button=document.querySelector(selector);if(button&&!button.disabled)button.click();
  }
  function save(){root.persistCareer?.();}
  function prepare(){
    if(!active())return;
    const p=progress();
    if(p.version===1){if(p.step>=8)p.step++;p.version=2;}
    if(p.version===2){if(p.step>=1)p.step++;p.version=3;}
    if(p.version===3){if(p.step>=8)p.step+=9;p.version=4;}
    const c=career();
    root.Office?.initializeSeating(c,root.people);
    if(p.step>1&&c.office?.seating&&!root.Office.locate(c,'player')){
      const first=root.Office.seatChoices(c)[0];if(first)root.Office.choosePlayerSeat(c,root.people,first);
    }
    p.step=Number.isInteger(p.step)?Math.max(0,Math.min(steps.length-1,p.step)):0;
    if(step().seatChoice&&!c.office?.seating)p.step++;
    syncRecruitment();
    // 教程期间用户手动关闭工作台窗口（如「项目管理」）后，本步骤不再强制跳回该页面，
    // 允许停留在办公楼层或经侧边栏重新进入；步骤推进后此标记自动失效。
    if(p.workspaceDismissedAt!=null&&p.workspaceDismissedAt!==p.step)delete p.workspaceDismissedAt;
    if(p.workspaceDismissedAt==null){root.state.page=step().page;root.state.messageWindowOpen=step().page==='messages';}
    if(step().seatChoice)root.OfficeUI?.showFloor(3);
    if(step().companyTab)root.state.companyTab=step().companyTab;
    delete root.state.fullscreenPersonId;
    root.Career.clockPause(career());
    if(step().page==='messages'){
      const invite=career().spine?.messages.find(m=>/入职会议邀请|入职指引/.test(m.subject||''));
      if(invite){root.Spine.markRead(career(),invite.id);
         // 进入该步骤时默认展示入职邀请，而非其他较新的系统消息（只设置一次，之后可自由切换）。
         if(p.msgPinnedStep!==p.step){p.msgPinnedStep=p.step;root.state.msgId=invite.id;root.state.msgFilter='all';}}
    }
  }
  function start(){
    if(!active())return;
    focusBefore=document.activeElement;
    document.getElementById('modal')?.close();
    root.OfficeMessages?.close?.();
    const invite=career().spine?.messages.find(m=>/入职会议邀请|入职指引/.test(m.subject||''));
    if(invite)root.Spine.markRead(career(),invite.id);
    root.render();save();
  }
  function move(delta){
    if(!active())return;
    const s=step();
    if(delta>0&&(s.actionPage||s.actionTab||!recruitReady(s)||(s.practice&&progress().practiceChoice==null)||(s.seatChoice&&career().office?.seating&&!root.Office.locate(career(),'player'))))return;
    let next=Math.max(0,Math.min(steps.length-1,progress().step+delta));
    if(delta<0)while(next>0&&(recruitActionDone(steps[next])||steps[next].recruit==='candidate'&&recruit()?.locked))next--;
    progress().step=next;
    root.render();save();
  }
  function selectSeat(target){
    if(!root.Office.seatChoices(career()).includes(target))return;
    root.Office.choosePlayerSeat(career(),root.people,target);
    root.render();save();
  }
  function dismiss(status){
    if(!active())return;
    const c=career();
    if(c.office?.seating&&!root.Office.locate(c,'player')){
      const first=root.Office.seatChoices(c)[0];if(first)root.Office.choosePlayerSeat(c,root.people,first);
    }
    const location=root.Office?.locate(c,'player');
    if(location)root.OfficeUI?.showFloor(+location.split(':')[0]);
    root.OfficeActor?.cancelFollow();
    progress().status=status;
    if(status==='completed')progress().completedDay=career().day;
    const invite=career().spine?.messages.find(m=>/入职会议邀请|入职指引/.test(m.subject||''));
    if(invite)root.Spine.markRead(career(),invite.id);
    remove();root.state.page='office';root.state.lastGamePage='office';
    root.render();save();
    const button=document.querySelector('.sidebar [data-page="office"]');
    (focusBefore?.isConnected?focusBefore:button)?.focus();
    root.toast?.(status==='completed'?'入职会议结束，开始你的第一个工作日。':'已跳过引导，开始你的第一个工作日。');
  }
  function remove(){cancelAnimationFrame(frame);overlay?.remove();overlay=null;}
  function content(s,c){
    if(s.intro)return `<p>${escape(c.player?.name||'同学')}，欢迎来到${escape(c.company?.name||'公司')}。我是林悦，今天和周砚一起带你熟悉工作台。我们边聊边看，等你操作完，再进入下一项议程。</p><div class="om-attendees">${Object.values(speakers).map(p=>`<div>${root.avatar(p,'om-avatar')}<span><b>${p.name}</b><small>${p.title.split(' · ')[0]}</small></span></div>`).join('')}<div>${root.avatar({...c.player,isPlayer:true},'om-avatar')}<span><b>${escape(c.player?.name||'你')}</b><small>新任产品经理</small></span></div></div><ol class="om-agenda"><li><span>01</span><div>选择工位，认识界面与资源</div></li><li><span>02</span><div>亲手招聘、面试并录用第一位实习生</div></li><li><span>03</span><div>练习回复，安排第一个工作日</div></li></ol><p class="om-note">引导期间暂停时钟；阅读与选座免费，首次面试跳过 30 分钟等待直接进入提问，进度自动保存。</p>`;
    let html=`<p>${escape(typeof s.text==='function'?s.text(c):s.text)}</p>`;
    if(s.recruit==='candidate'){
      html+=`<div class="om-candidates">${root.Career.activeCandidates(c,root.people).map(p=>`<button data-onboarding="candidate" data-candidate="${p.id}" ${recruit().locked&&candidate()?.id!==p.id?'disabled':''} aria-pressed="${candidate()?.id===p.id}" class="${candidate()?.id===p.id?'chosen':''}"><b>${escape(p.name)}</b><span>期望 ¥${root.Career.expected(p)} / 天</span><small>${escape(p.role)} · ${escape(p.term)}</small></button>`).join('')}</div>`;
      if(candidate())html+=`<div class="om-feedback">已选择 <b>${escape(candidate().name)}</b><small>自述技能：${escape(candidate().skills.join(' / '))}。接下来通过面试验证。</small></div>`;
    }else if(s.recruit==='evaluation'){
      html+=`<div class="om-ratings">${['产品思维','技术理解','执行推进','留存稳定'].map((label,i)=>`<div><span>${label}</span><span>${[1,2,3,4,5].map(v=>`<button data-onboarding="rating" data-rating="${i}:${v}" aria-label="${label} ${v} 星" aria-pressed="${(root.state.ratings[candidate()?.id]?.[i]||0)>=v}">★</button>`).join('')}</span></div>`).join('')}</div>`;
    }else if(['channel','start','question','end','offer'].includes(s.recruit)){
      const labels={channel:'发起官网招募',start:'开始面试',question:'提出这个问题',end:'结束本轮面试',offer:'填写录用 Offer'};
      if(s.recruit!=='question'||!answer(s))html+=`<button class="om-recruit-action" data-onboarding="recruit-action">${labels[s.recruit]} →</button>`;
      if(s.recruit==='question'&&answer(s))html+=`<div class="om-answer"><b>${escape(candidate().name)}：</b><p>${escape(answer(s).text)}</p>${answer(s).breakthrough?`<small>${escape(answer(s).breakthrough.title)} · ${escape(answer(s).breakthrough.desc)}</small>`:''}</div>`;
    }
    if(s.seatChoice){
      const choices=root.Office.seatChoices(c),selected=root.Office.locate(c,'player');
      html+=`<div class="om-seat-pods">${['C','F'].map(zone=>`<fieldset><legend>${zone} 区 · 团队工位</legend><div>${root.Office.DESKS.filter(d=>d.zone===zone).map(d=>{const k=root.Office.key(3,d.id);return `<button data-onboarding="seat" data-seat="${k}" ${choices.includes(k)?'':'disabled'} aria-pressed="${selected===k}" class="${selected===k?'chosen':''}"><span>${d.id}</span><small>${selected===k?'我的工位 ✓':choices.includes(k)?'可选':'已入座'}</small></button>`;}).join('')}</div></fieldset>`).join('')}</div>`;
      if(selected)html+=`<div class="om-feedback" role="status">已选择 <b>${escape(selected.replace(':','F · '))}</b><small>附近还留有 ${c.office.seating.reserved.filter(k=>!c.office.assignments[k]).length} 个空位，新人入职后自动就近入座。</small></div>`;
    }
    if(s.practice){
      const choice=progress().practiceChoice;
      const options=['如实说明风险，并给出调整方案','先说一切正常，等最后再解释'];
      html+=`<div class="om-choices">${options.map((o,i)=>`<button data-onboarding="practice" data-choice="${i}" class="${choice===i?'chosen':''}" aria-pressed="${choice===i}"><span>${String.fromCharCode(65+i)}</span>${o}${choice===i?' ✓':''}</button>`).join('')}</div>`;
      if(choice!=null)html+=`<div class="om-feedback" role="status"><b>周砚：</b>${choice===0?'及时同步，我才能一起协调资源。正式事件中，你会在回复后看到信任、压力等实际变化。':'临近期限才解释，会让我失去协调资源的时间。遇到风险时，最好带着解决方案提前同步。'}<small>练习已完成 · 正式数值保持不变</small></div>`;
    }
    if(s.finish)html+='<div class="om-checklist"><b>今天可以这样开始</b><span>① 和首位实习生完成欢迎谈话</span><span>② 新建产品，分配适合队友的任务</span><span>③ 返回办公楼层，开始时间，处理来信</span></div>';
    return html+`<div class="om-hint">${escape(s.hint||'')}</div>`;
  }
  function revealOpen(){const m=document.getElementById('modal');return !!(m?.open&&m.classList.contains('recruit-reveal-dialog'));}
  function mount(){
    remove();
    if(!active())return;
    const c=career(),p=progress(),s=step(),who=speakers[s.speaker];
    if(s.recruit==='offer'&&document.getElementById('modal')?.open)return;
    if(revealOpen())return;
    overlay=document.createElement('div');overlay.id='onboarding-meeting';
    overlay.innerHTML=`<svg class="om-shade" aria-hidden="true"><path fill-rule="evenodd"></path></svg><div class="om-focus" aria-hidden="true"></div><section class="om-card ${s.intro?'om-welcome':''}${s.finish?' om-wide':''}" role="dialog" aria-labelledby="om-title" aria-describedby="om-copy" tabindex="-1"><div class="om-frame" aria-hidden="true">${root.CareerSetup?.panelFrame('meeting-frame',s.intro?820:s.finish?640:440)||''}</div><header><span><i></i> 入职会议进行中</span><button data-onboarding="skip" aria-label="跳过入职引导">跳过引导 ×</button></header><div class="om-speaker">${root.avatar(who,'om-avatar')}<div><b>${who.name}</b><small>${who.title}</small></div><span>${p.step===0?'欢迎参会':`${p.step+1} / ${steps.length}`}</span></div><div class="om-step-label">${escape(s.label)}</div><div class="om-star" aria-hidden="true">${root.CareerSetup?.compass('meeting-star')||''}</div><h2 id="om-title">${escape(s.title)}</h2><div id="om-copy" class="om-copy">${content(s,c)}</div><footer><div class="om-progress" aria-label="第 ${p.step+1} 步，共 ${steps.length} 步">${steps.map((_,i)=>`<i class="${i===p.step?'current':i<p.step?'done':''}"></i>`).join('')}</div><div>${p.step>0?'<button class="om-prev" data-onboarding="prev">上一步</button>':''}<button class="om-next" data-onboarding="${s.finish?'finish':'next'}" ${s.actionPage||s.actionTab||!recruitReady(s)||(s.practice&&p.practiceChoice==null)||(s.seatChoice&&c.office?.seating&&!root.Office.locate(c,'player'))?'disabled':''}>${root.CareerSetup?.primaryFrame()||''}${s.intro?'开始会议':s.finish?'确认下一步安排':s.actionPage||s.actionTab?'等待点击入口':s.seatChoice?'确认工位':s.recruit&&!recruitReady(s)?'等待完成操作':'下一步'} <span>→</span></button></div></footer></section>`;
    document.body.appendChild(overlay);
    root.MeetingUI?.revealText(overlay.querySelector('#om-copy > p'),c,`onboarding:${p.step}`);
    root.MeetingUI?.revealText(overlay.querySelector('.om-answer p'),c,`onboarding:${p.step}:answer`);
    const target=s.target&&document.querySelector(s.target);
    target?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
    position();frame=requestAnimationFrame(position);
    overlay.querySelector('.om-card').focus({preventScroll:true});
    if(s.finish&&p.meetingEnding){overlay.querySelector('[data-onboarding="finish"]').hidden=true;root.MeetingUI.ending({record:p,person:speakers.boss,kind:'boss',key:'onboarding',host:overlay.querySelector('#om-copy'),close:()=>dismiss('completed')});}
  }
  function position(){
    if(!overlay||!active())return;
    const s=step(),target=s.target&&document.querySelector(s.target),card=overlay.querySelector('.om-card');
    const w=(root.innerWidth/(root.GameDisplay?.scale||1)),h=(root.innerHeight/(root.GameDisplay?.scale||1)),gap=18,pad=12;
    const r=displayRect(target);
    let hole=null;
    if(r&&r.width&&r.height){
      const x=Math.max(5,r.left-5),y=Math.max(5,r.top-5),right=Math.min(w-5,r.right+5),bottom=Math.min(h-5,r.bottom+5);
      if(right>x&&bottom>y)hole={x,y,width:right-x,height:bottom-y};
    }
    const path=overlay.querySelector('.om-shade path');
    path.setAttribute('d',`M0 0H${w}V${h}H0Z${hole?` M${hole.x} ${hole.y}v${hole.height}h${hole.width}v-${hole.height}Z`:''}`);
    const ring=overlay.querySelector('.om-focus');ring.hidden=!hole;
    if(hole)Object.assign(ring.style,{left:hole.x+'px',top:hole.y+'px',width:hole.width+'px',height:hole.height+'px'});
    const narrowAction=w<=640&&hole&&s.actionPage;
    card.style.width=narrowAction?Math.max(220,w-hole.x-hole.width-pad*2)+'px':'';
    const cw=card.offsetWidth,ch=card.offsetHeight;
    let x=(w-cw)/2,y=(h-ch)/2;
    if(hole&&!s.intro&&!s.finish){
      if(hole.x+hole.width+gap+cw<=w-pad){x=hole.x+hole.width+gap;y=Math.min(hole.y,h-ch-pad);}
      else if(hole.y+hole.height+gap+ch<=h-pad){x=Math.min(hole.x,w-cw-pad);y=hole.y+hole.height+gap;}
      else if(hole.x-gap-cw>=pad){x=hole.x-gap-cw;y=hole.y;}
      else {x=w-cw-pad;y=h-ch-pad;}
    }
    // Small screens keep the instruction readable and the highlighted navigation above it.
    if(w<=640&&!s.intro&&!s.finish){x=narrowAction?hole.x+hole.width+pad:pad;y=h-ch-pad;}
    card.style.left=Math.max(pad,Math.min(w-cw-pad,x))+'px';
    card.style.top=Math.max(pad,Math.min(h-ch-pad,y))+'px';
  }
  document.addEventListener('click',e=>{
    const control=e.target.closest('[data-onboarding]');
    if(control){
      e.preventDefault();e.stopImmediatePropagation();
      const a=control.dataset.onboarding;
      if(control.disabled)return;
      if(a==='start')start();
      else if(a==='skip')dismiss('skipped');
      else if(a==='finish'){control.hidden=true;root.MeetingUI.ending({record:progress(),person:speakers.boss,kind:'boss',key:'onboarding',host:overlay.querySelector('#om-copy'),close:()=>dismiss('completed')});}
      else if(a==='next')move(1);
      else if(a==='prev')move(-1);
      else if(a==='seat'&&active()&&step().seatChoice)selectSeat(control.dataset.seat);
      else if(a==='recruit-action'&&active()&&step().recruit)forwardRecruitAction(step().target);
      else if(a==='candidate'&&active()&&step().recruit==='candidate'){
        const id=+control.dataset.candidate;
        if((!recruit().locked||id===recruit().candidateId)&&root.Career.activeCandidates(career(),root.people).some(p=>p.id===id)){recruit().candidateId=id;root.selectCandidate(id);root.render();save();}
      }
      else if(a==='rating'&&active()&&step().recruit==='evaluation')forwardRecruitAction(`#interview-panel [data-rate="${control.dataset.rating}"]`);
      else if(a==='practice'&&active()&&step().practice){progress().practiceChoice=+control.dataset.choice;mount();save();}
      return;
    }
    if(!active())return;
    // 抽卡揭晓弹窗期间完全放行其内部点击。
    if(revealOpen()&&e.target.closest('#modal'))return;
    // 放行工作台窗口（项目管理/招聘等页面外框）的关闭按钮：教程阶段也允许关掉，
    // 否则全局拦截会让这个 × 完全无响应。关闭后记录当前步骤，避免 render 又强制跳回。
    const winClose=e.target.closest('.workspace-window .message-window-close');
    if(winClose){
      const win=winClose.closest('dialog.workspace-window');
      if(win){
        e.preventDefault();e.stopImmediatePropagation();
        if(root.state.page==='orgchart'&&win.querySelector('.org-chart-panel.is-fullscreen'))window.OrgChartUI?.action('fullscreen',{value:false});
        progress().workspaceDismissedAt=progress().step;
        win.close();
        root.state.page='office';root.state.lastGamePage='office';
        root.render();save();
      }
      return;
    }
    // 消息记录窗口的关闭按钮同样放行（其自身关闭逻辑不触发强制跳回）。
    if(e.target.closest('.message-window .message-window-close'))return;
    const s=step(),target=(s.actionPage||s.actionTab)&&e.target.closest(s.target);
    if(target){e.preventDefault();e.stopImmediatePropagation();delete progress().workspaceDismissedAt;if(s.actionTab)root.state.companyTab=s.actionTab;progress().step++;root.render();save();return;}
    // 已手动关闭工作台窗口的步骤内，放行侧边栏导航，便于重新进入对应页面。
    if(progress().workspaceDismissedAt===progress().step&&e.target.closest('.sidebar [data-page]')){delete progress().workspaceDismissedAt;return;}
    const selector=recruitSelector(s),allowed=selector&&e.target.closest(selector);
    if(allowed){
      if(s.recruit==='candidate'){
        const id=+allowed.dataset.person;
        if(recruit().locked&&id!==recruit().candidateId){e.preventDefault();e.stopImmediatePropagation();return;}
        recruit().candidateId=id;
      }
      afterRecruitAction();return;
    }
    if(s.seatChoice){
      const seat=e.target.closest('[data-office="seat"]');
      if(seat){e.preventDefault();e.stopImmediatePropagation();selectSeat(root.Office.key(3,seat.dataset.desk));return;}
    }
    // 放行招聘面板的评价打分、备注输入与保存评价：教程阶段未走到或已偏离 evaluation 时，
    // 不再拦截 #interview-panel 的评价操作，避免结束面试后点星/保存无响应。
    if(e.target.closest('#interview-panel [data-rate], #interview-panel [data-action="save-note"], #note'))return;
    if(overlay?.contains(e.target))return;
    e.preventDefault();e.stopImmediatePropagation();
  },true);
  document.addEventListener('keydown',e=>{
    if(!active())return;
    if(revealOpen())return;
    if(step().recruit==='offer'&&document.getElementById('modal')?.open){
      if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();document.getElementById('modal').close();mount();}
      return;
    }
    if(!overlay)return;
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();dismiss('skipped');return;}
    if(e.key==='Tab'){
      const s=step(),target=(s.actionPage||s.actionTab)&&document.querySelector(s.target);
      const selector=recruitSelector(s);
      const focusables=[...(target?[target]:[]),...(selector?[...document.querySelectorAll(selector)].filter(el=>!el.disabled):[]),...overlay.querySelectorAll('button:not(:disabled)')];
      const index=focusables.indexOf(document.activeElement);
      e.preventDefault();e.stopImmediatePropagation();
      focusables[(index+(e.shiftKey?-1:1)+focusables.length)%focusables.length]?.focus();
    }else if(!overlay.contains(e.target)&&!((step().actionPage||step().actionTab)&&e.target.matches(step().target))&&!e.target.closest(recruitSelector(step())||'.om-card')&&!e.target.closest('#note')){e.preventDefault();e.stopImmediatePropagation();}
  },true);
  root.addEventListener('resize',position);
  document.addEventListener('close',e=>{if(e.target?.id==='modal'&&active()&&(step().recruit==='offer'||!overlay))mount();},true);
  document.addEventListener('scroll',()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(position);},true);
  root.OnboardingMeeting={prepare,mount,start,active,steps,current:step,recruitReady};
})(window);
