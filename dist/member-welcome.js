(function(root){
  'use strict';
  const clamp=v=>Math.max(0,Math.min(100,v));
  const rounds=[
    {title:'先让新人放下紧张',line:p=>`第一次来${p.school?'到这里，和在 '+p.school+' 时很不一样。':'公司，多少有些紧张。'}我还不太熟悉团队的节奏，接下来该从哪里开始？`,options:[
      {label:'欢迎加入，先熟悉环境，有问题随时找我',tag:'耐心支持',morale:8,loyalty:4,reply:'谢谢，我安心多了。遇到不懂的地方，我会主动来问你。'},
      {label:'我们一起列一份第一周的小目标',tag:'明确方向',morale:3,loyalty:2,skill:'execution',xp:8,reply:'有清楚的目标就好办了。我会拆成每天的小步骤，及时同步进度。'},
      {label:'项目很赶，希望你尽快独立交付',tag:'提高要求',morale:-4,loyalty:-2,burnout:6,skill:'execution',xp:12,reply:'明白，我会尽快跟上。只是还不熟悉流程，可能需要一些时间适应。'}]},
    {title:'聊聊你想怎样成长',line:p=>`我想在${p.role||'产品实习'}这段经历里真正学到东西。你建议我先在哪个方向多练习？`,options:[
      {label:'从用户问题和需求分析开始',tag:'产品思维',morale:3,skill:'product',xp:16,reply:'好，我会先理解用户为什么需要这个功能，再尝试把需求讲清楚。'},
      {label:'多理解 AI 原理与技术边界',tag:'技术理解',morale:3,skill:'ai',xp:16,reply:'我会先弄清技术能做什么、不能做什么，和研发沟通时也更有底气。'},
      {label:'练习用数据判断效果',tag:'数据分析',morale:3,skill:'data',xp:16,reply:'我想从指标和用户反馈入手，用证据判断产品是不是真的有帮助。'}]},
    {title:'对齐以后怎么一起工作',line:()=> '如果遇到任务卡住，或者觉得工作节奏有些吃力，我应该怎么跟你同步？',options:[
      {label:'及时说出来，我们一起拆解问题',tag:'建立信任',morale:4,loyalty:6,burnout:-4,reply:'那我就不自己硬扛了。我会带着问题和想法来找你，一起往前推进。'},
      {label:'先尝试自己的方案，再定期复盘',tag:'鼓励自主',morale:2,loyalty:2,skill:'execution',xp:10,reply:'好，我会先尝试解决，再把过程和结果整理给你。这样也能练到独立推进。'},
      {label:'以交付结果为准，困难尽量自己克服',tag:'结果导向',morale:-3,burnout:4,skill:'execution',xp:14,reply:'我会努力交付，不过也希望碰到确实解决不了的问题时，能得到一点支持。'}]}
  ];
  function eligible(p){return !!p&&p.state==='已入职'&&!p.orgEmployee&&Number.isFinite(p.joinedDay)&&!!p.offer;}
  function invite(c,p){
    if(!eligible(p))return null;
    c.memberMeetings??={};
    return c.memberMeetings[p.id]??={memberId:p.id,joinedDay:p.joinedDay,stage:0,status:'pending',autoSeen:false,choices:[],results:[]};
  }
  function ensure(c,people){if(!c)return;for(const p of people||[])if(eligible(p))invite(c,p);}
  function member(c,people,id){
    const p=people.find(p=>p.id===Number(id));
    if(!eligible(p))throw Error('这位成员当前无法参加新人入职会议。');
    return p;
  }
  function next(c,people,id){
    const p=member(c,people,id),m=invite(c,p);
    if(m.status==='completed')return m;
    if(m.stage>0&&m.stage<4&&m.choices[m.stage-1]==null)throw Error('请先选择本轮回复。');
    m.stage=Math.min(4,m.stage+1);
    if(m.stage===4){m.status='completed';m.completedDay=c.day;root.Tasks?.record(c,'welcomes',`${p.id}:${m.joinedDay}`);}
    return m;
  }
  function choose(c,people,id,index){
    const p=member(c,people,id),m=invite(c,p),r=m.stage-1;
    if(m.status==='completed'||r<0||r>=rounds.length)throw Error('当前没有待回复的入职话题。');
    if(m.choices[r]!=null)throw Error('本轮回复已经结算。');
    if(!Number.isInteger(index)||!rounds[r].options[index])throw Error('请选择有效回复。');
    root.Mindset.ensure(c,people);root.Project.ensure(c,people);
    const option=rounds[r].options[index],before={morale:p.mindset.morale,loyalty:p.mindset.loyalty,burnout:p.mindset.burnout};
    const growth=option.skill?root.Project.orientation(c,people,p.id,option.skill,option.xp):null;
    const delta={};
    for(const key of Object.keys(before)){p.mindset[key]=clamp(before[key]+(option[key]||0));delta[key]=p.mindset[key]-before[key];}
    const result={index,label:option.label,reply:option.reply,before,after:Object.fromEntries(Object.keys(before).map(k=>[k,p.mindset[k]])),delta,growth,day:c.day};
    m.choices[r]=index;m.results[r]=result;m.status='in-progress';
    c.events??=[];
    c.events.unshift({day:c.day,lines:[`入职会议 · ${p.name}：${option.label}。${describe(result).join('；')}。`]});
    c.events=c.events.slice(0,30);
    return result;
  }
  function describe(result){
    const labels={morale:'士气',loyalty:'忠诚',burnout:'疲劳'},lines=[];
    for(const [k,v] of Object.entries(result.delta))if(v)lines.push(`${labels[k]} ${v>0?'+':''}${Math.round(v*100)/100}`);
    if(result.growth){const g=result.growth;lines.push(g.experience?`等级经验 +${g.experience}（培养方向：${g.label}）`:`${g.label}已达成长上限`);if(g.levelAfter>g.levelBefore)lines.push(`Lv.${g.levelBefore} → Lv.${g.levelAfter}`,g.changes.join('、'));else if(g.after!==g.before)lines.push(`${g.label} ${g.before} → ${g.after}`);}
    return lines.length?lines:['当前属性已达边界，数值未变化'];
  }
  root.MemberWelcome={rounds,eligible,invite,ensure,next,choose,describe};
  if(typeof module!=='undefined')module.exports=root.MemberWelcome;
})(typeof window!=='undefined'?window:globalThis);
