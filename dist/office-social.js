/* Player-led office interactions. Durable relationships live in the career save. */
(function(root){
  'use strict';
  const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clamp=(value,fallback)=>Number.isFinite(value)?Math.max(0,Math.min(100,value)):fallback;
  const member=(c,people,ref)=>root.Office.roster(c,people).find(m=>m.ref===ref);
  const hashSeed=str=>{let h=0;for(let i=0;i<String(str).length;i++)h=(h*31+String(str).charCodeAt(i))|0;return Math.abs(h);};
  // 初始工作信任：分类基线 + 部门/职级/性格修正 + 确定性随机扰动（docs/social-relationship-algorithm-design.md §3.0）
  function initialTrust(c,people,ref){
    const m=member(c,people,ref);
    if(!m)return 45;
    let trust=m.kind==='intern'?58:45;
    try{
      const comm=m.person?.attributes?.work?.['沟通影响'];
      if(Number.isFinite(comm))trust+=comm>=65?3:comm<=35?-3:0;
      if(m.kind!=='intern'){
        const node=root.OrgChart?.nodes?.(c,people).find(n=>n.ref===ref&&n.unitId);
        if(node){
          if(node.kind==='unit')trust-=3; // 对方是团队/部门负责人，职级距离感
          const playerUnit=root.OrgChart.playerUnitId?.(c);
          if(node.unitId===playerUnit)trust+=5;else if(!node.onPlayerPath)trust-=5;
        }
      }
    }catch(e){}
    trust+=hashSeed(ref)%7-3;
    return Math.max(0,Math.min(100,trust));
  }
  function relationship(c,ref,people=root.people||[]){
    const saved=c.office?.social?.relationships?.[ref];
    return {affection:clamp(saved?.affection,20),
      // Boss trust has one source of truth in the existing career system.
      trust:ref==='npc:boss'?clamp(c.spine?.boss?.trust,50):clamp(saved?.trust,initialTrust(c,people,ref)),
      lastGreetingDay:Number.isInteger(saved?.lastGreetingDay)?saved.lastGreetingDay:null,
      completedDays:{...(saved?.completedDays||{})},
      history:Array.isArray(saved?.history)?saved.history.slice(0,20):[]};
  }
  function label(value){return value>=80?'十分亲近':value>=60?'相处融洽':value>=40?'渐有好感':value>=20?'普通同事':'关系冷淡';}
  function availability(player,target){
    if(!player||!target)return '等双方出现在办公室后再打招呼';
    if(player.floor!==target.floor)return '需要和对方在同一楼层';
    if(player.error||target.error)return '人物活动异常，请稍后再试';
    if(player.paused||target.paused)return '先继续双方的人物活动';
    if(target.phase==='leaving')return '对方正在离开，稍后再打招呼';
    if(player.phase==='meeting'||target.phase==='meeting')return '会议进行中，稍后再打招呼';
    if(player.phase?.startsWith('social')||target.phase?.startsWith('social'))return '先完成当前互动并回到原活动位置';
    return '';
  }
  function greet(c,people,ref,player,target){
    const reason=availability(player,target);if(reason)throw Error(reason);
    return settleGreeting(c,people,ref);
  }
  function settleGreeting(c,people,ref){
    const person=member(c,people,ref);
    if(!person||ref==='player')throw Error('请选择仍在公司的成员');
    const day=c.day;if(!Number.isInteger(day)||day<1)throw Error('当前游戏日期无效');
    const record=relationship(c,ref,people);
    const line=`${person.name}，你好！今天过得怎么样？`;
    if(record.lastGreetingDay===day)return {changed:false,delta:0,spent:0,line,reply:'“又见面啦！”对方笑着回应，和你寒暄了几句。'};
    const before=record.affection;record.affection=Math.min(100,before+1);record.lastGreetingDay=day;
    const reply=ref==='npc:boss'?'周砚向你点头：“你好，今天也加油。”':person.kind==='intern'?'“你好！今天也请多指教。”对方停下来，笑着和你聊了几句。':'“你好，今天还顺利吗？”对方面向你，与你简短寒暄。';
    const delta=record.affection-before;
    record.history.unshift({day,action:'greet',actor:'player',target:ref,text:`我走近${person.name}，与对方打招呼。`,reply,affectionDelta:delta});
    record.history=record.history.slice(0,20);
    root.Office.ensure(c,people);
    c.office.social??={version:1,relationships:{}};
    c.office.social.relationships??={};
    c.office.social.relationships[ref]=record;
    return {changed:true,delta,reply,line,spent:0};
  }

  const KINDS={greet:{label:'打招呼',affection:1,pressure:0,cost:0},chat:{label:'聊两句',affection:3,pressure:-1,cost:0},
    advice:{label:'请教问题',affection:2,pressure:0,cost:0},drink:{label:'邀请喝一杯',affection:4,pressure:-3,cost:0},
    guide:{label:'一对一指导',affection:3,pressure:0,cost:0,internOnly:true},
    holdHands:{label:'牵手',affection:3,pressure:0,cost:0,internOnly:true,threshold:45},
    hug:{label:'拥抱',affection:4,pressure:-1,cost:0,internOnly:true,threshold:65},
    kiss:{label:'亲吻',affection:5,pressure:0,cost:0,internOnly:true,threshold:85}};
  const TOPICS={
    greet:[{id:'hello',label:'走过去打个招呼',line:'你好，今天过得怎么样？'}],
    chat:[{id:'recent',label:'聊聊近况',line:'最近工作怎么样？有没有什么新鲜事？'},
      {id:'interest',label:'聊聊工作之外',line:'忙完工作，你一般怎么放松？'},
      {id:'care',label:'关心对方状态',line:'最近忙不忙？也记得给自己留点休息时间。'}],
    advice:[{id:'professional',label:'请教专业思路',line:'想听听你的经验，这类工作应该优先关注什么？'},
      {id:'career',label:'请教职业发展',line:'如果想把当前岗位做好，你建议我先练什么？'}],
    drink:[{id:'break',label:'一起去茶水区',line:'一起去喝杯水，稍微放松一下？'}],
    guide:[{id:'product',label:'指导产品思维',line:'我们一起练习拆解问题，先说说你对目标用户的理解。'},
      {id:'ai',label:'指导 AI 能力',line:'我们从一个小场景入手，一起梳理 AI 方案的输入、输出和限制。'},
      {id:'data',label:'指导数据分析',line:'一起看看该用哪些指标来验证判断，再找一条可执行的分析路径。'},
      {id:'execution',label:'指导落地执行',line:'我们把目标拆成可执行的小步骤，再一起排一排优先级。'}],
    holdHands:[{id:'invite',label:'询问是否愿意牵手',line:'可以牵一下你的手吗？'}],
    hug:[{id:'invite',label:'询问是否愿意拥抱',line:'可以给你一个拥抱吗？'}],
    kiss:[{id:'invite',label:'询问是否愿意亲吻',line:'我想轻轻亲你一下，可以吗？'}]
  };
  function kindsFor(person){return person?.kind==='intern'?['chat','guide','drink','holdHands','hug','kiss']:['chat','advice','drink'];}
  function topicsFor(c,people,ref,kind){
    if(kind==='chat'&&member(c,people,ref)?.kind==='intern')return [
      {id:'recent',label:'聊聊实习近况',line:'最近适应得怎么样？工作上有没有遇到什么困难？'},
      {id:'interest',label:'聊聊成长目标',line:'这段实习最想学会什么？我们可以一起想想怎么练习。'},
      {id:'care',label:'关心状态与压力',line:'最近压力大不大？有困难可以说出来，我们一起想办法。'}];
    return TOPICS[kind]||[];
  }
  function actionReason(c,people,ref,kind,topicId){
    const person=member(c,people,ref),config=KINDS[kind];
    if(!person||ref==='player'||!config)return '请选择仍在公司的成员';
    if(kind!=='greet'&&!kindsFor(person).includes(kind))return config.internOnly?'这项互动仅对我带教的实习生开放':'请教用于同事交流；对实习生请选择指导';
    const record=relationship(c,ref,people);
    if(config.threshold&&record.affection<config.threshold)return `好感度达到 ${config.threshold} 后解锁${config.label}`;
    if(config.threshold&&person.person.socialPreferences?.[kind]===false)return '对方暂不愿意进行这项互动';
    if(kind!=='greet'&&record.completedDays[kind]===c.day)return '今天已经进行过这类互动，明天再来吧';
    if(kind==='guide'){
      if(!root.Project?.coach||!person.person.development)return '成员成长档案尚未准备好';
      if(person.person.development.guidedDay===c.day)return '今天已经指导过这位实习生';
      if(topicId&&person.person.archetype?.realAbilities?.[topicId]>=person.person.development.caps[topicId])return '该方向已达到成长上限，请选择其他方向';
    }
    return '';
  }
  function professionalAdvice(person){
    const role=person.role||'';
    if(/技术|工程|云平台/.test(role))return '先明确性能、稳定性和成本边界，再选技术方案。带着最小可验证场景来，讨论会更高效。';
    if(/法务|合规/.test(role))return '先列清楚数据来源、使用授权和适用范围，尽早确认风险，别等发布前才补检查。';
    if(/人力|HR/.test(role))return '先把岗位要解决的问题写清楚，再判断候选人的能力是否匹配；入职后的反馈同样重要。';
    if(/增长|内容|视频|社交|创作/.test(role))return '先看用户为什么来、为什么留下，再设计一次能验证原因的小实验，不要只盯着点击量。';
    if(/企业|行业|客户/.test(role))return '先确认客户真正使用的场景、验收标准和交付边界，把承诺写成双方能核对的事实。';
    if(/游戏|娱乐|工作室/.test(role))return '先验证核心体验是否让人愿意再来一次，用小样本观察真实行为，再决定扩大投入。';
    if(/职能/.test(role))return '资源申请要写清目标、预算和责任人，先把事情说清楚，协作才容易推进。';
    return '先说明要为谁解决什么问题，再选一个最小方案去验证。把判断依据和风险说清楚，比堆功能更有价值。';
  }
  function deepReason(c,people,ref,kind,player,target){
    const reason=availability(player,target);if(reason)return reason.replace('打招呼','交流');
    return actionReason(c,people,ref,kind);
  }
  function complete(c,people,ref,kind,topicId){
    const person=member(c,people,ref),config=KINDS[kind],topic=topicsFor(c,people,ref,kind).find(t=>t.id===topicId);
    if(!person||ref==='player'||!config||!topic)throw Error('这项互动已不可用');
    const blocked=actionReason(c,people,ref,kind,topicId);if(blocked)throw Error(blocked);
    if(kind==='greet')return settleGreeting(c,people,ref);
    const record=relationship(c,ref,people),day=c.day;
    if(!Number.isInteger(day)||day<1)throw Error('当前游戏日期无效');
    let reply,growth;
    if(kind==='advice')reply=topicId==='professional'?professionalAdvice(person):'先把一个完整的小项目做扎实：明确目标、记录取舍、主动反馈，再复盘哪些判断真正有效。';
    else if(kind==='drink')reply='一起喝了杯水，聊了几句。对方感谢你的邀请，紧绷的工作节奏也缓和了一些。';
    else if(kind==='guide')reply='你带着对方完成了一次小练习，并一起复盘了思路。“明白了，我会按这个方法再试一次。”';
    else if(kind==='holdHands')reply='“可以呀。”对方点头，主动伸出手，与你轻轻牵了一会儿。';
    else if(kind==='hug')reply='“我也想抱抱你。”对方回应后，你们给了彼此一个温柔的拥抱。';
    else if(kind==='kiss')reply='“可以。”对方微笑着靠近，你们交换了一个轻轻的吻。';
    else if(person.kind==='intern')reply=topicId==='care'?'对方说起最近的小压力，也感谢你愿意倾听，心情轻松了一些。':topicId==='interest'?'你们聊了聊实习目标，并约好用接下来的练习一点点积累经验。':'对方分享了最近的收获和困惑，你给了一些适应工作的建议。';
    else reply=topicId==='care'?'对方感谢你的关心，也提醒你别一直绷着，忙完这一段可以适当休息。':
      topicId==='interest'?'你们聊起工作之外的放松方式，从散步聊到最近看过的东西，气氛轻松了不少。':'你们交换了最近的工作见闻，对彼此的日常有了更多了解。';
    const before=record.affection;record.affection=Math.min(100,before+config.affection);record.completedDays[kind]=day;
    const pressureBefore=Number.isFinite(c.spine?.pressure)?c.spine.pressure:null;
    if(kind==='guide')growth=root.Project.coach(c,people,person.person.id,topicId);
    else if(config.cost)root.Career.spend(c,config.cost);
    if(pressureBefore!==null)c.spine.pressure=clamp(pressureBefore+config.pressure,pressureBefore);
    const outcome={changed:true,delta:record.affection-before,pressureDelta:pressureBefore===null?0:c.spine.pressure-pressureBefore,
      spent:config.cost,reply,line:topic.line,advice:kind==='advice'?reply:null,growth,emote:config.threshold?kind:null};
    record.history.unshift({day,action:kind,topic:topicId,actor:'player',target:ref,text:`我与${person.name}：${topic.label}。`,
      reply,affectionDelta:outcome.delta,pressureDelta:outcome.pressureDelta,spent:config.cost,growth});
    record.history=record.history.slice(0,20);
    root.Office.ensure(c,people);c.office.social??={version:1,relationships:{}};c.office.social.relationships??={};c.office.social.relationships[ref]=record;
    return outcome;
  }
  let quick=false,owner=null,host=null,card=null,targetRef=null,result=null,statusKey='',category=null,banner=null,bannerKey='';
  function close(restoreFocus=true){
    const previous=targetRef;quick=false;targetRef=null;result=null;statusKey='';category=null;
    if(card){card.hidden=true;card.innerHTML='';}
    if(restoreFocus&&previous){
      const hit=[...(host?.querySelectorAll('[data-office="actor-select"]')||[])].find(el=>el.dataset.ref===previous);
      hit?.focus({preventScroll:true});
    }
  }
  function mount(c,shell){
    if(owner!==c){owner=c;targetRef=null;result=null;category=null;}
    host=shell;card=root.document.createElement('aside');card.className='office-social-card';card.hidden=true;
    card.setAttribute('aria-label','人物互动');shell.appendChild(card);
    banner=root.document.createElement('div');banner.className='office-social-session';banner.hidden=true;
    shell.appendChild(banner);bannerKey='';
    shell.addEventListener('click',event=>{
      if(targetRef&&!event.target.closest('.office-social-card,[data-office]'))close(false);
    });
    if(targetRef)render();
  }
  function show(ref,compact=false){
    quick=compact;
    if(!host?.isConnected||!member(owner,root.people,ref))return;
    targetRef=ref;result=null;statusKey='';category=null;
    const active=root.OfficeActor?.interaction();if(active?.ref===ref)result=active.result;
    render();
    card.querySelector('[data-office="social-close"]')?.focus({preventScroll:true});
  }
  const button=(action,text,attrs='')=>`<button type="button" data-office="social-${action}" ${attrs}>${text}</button>`;
  function render(){
    const person=member(owner,root.people,targetRef);if(!person){close(false);return;}
    card.classList.toggle('office-quick-menu',quick);card.style.left='';card.style.top='';
    if(quick){renderQuick(person);return;}
    card.style.width='';card.style.height='';card.style.maxHeight='';
    const self=targetRef==='player',intern=person.kind==='intern',r=relationship(owner,targetRef),loc=root.Office.locate(owner,targetRef);
    const level=intern?root.Project.levelStatus(person.person):null;
    const portrait=root.avatar?root.avatar({...person.person,isPlayer:self},'office-avatar'):`<span class="office-initial">${E(person.name.slice(-2))}</span>`;
    card.hidden=false;
    card.innerHTML=`<div class="office-social-heading"><span>${self?'我的日常':intern?'我与实习生 · 带教与陪伴':'我与同事 · 职场交流'}</span>${button('close','×','aria-label="关闭人物互动"')}</div>
      <div class="office-social-person">${portrait}<div><h2>${E(person.name)}${self?' · 我':''}</h2><p>${E(person.role)}</p><p>${E(person.department)}</p></div></div>
      <p class="office-social-status" data-social-status></p>
      ${self?'':`<div class="office-social-metrics"><div><span>好感度</span><strong>${r.affection}<small> / 100</small></strong><small>${label(r.affection)}</small></div><div><span>工作信任</span><strong>${Math.round(r.trust)}<small> / 100</small></strong><small>${targetRef==='npc:boss'?'与上级信任同步':'合作评价'}</small></div></div>`}
      ${intern?`<div class="office-social-growth"><strong>Lv.${level.level} · 成长记录</strong><p>${['product','ai','data','execution'].map((key,i)=>`${['产品','AI','数据','执行'][i]} ${E(person.person.archetype?.realAbilities?.[key]??'—')}`).join(' · ')}</p><small>${level.capped?'能力已达潜力上限':`等级经验 ${level.xp.toFixed(1)} / ${level.threshold}`} · 指导积累等级经验，升级后提升能力。${person.person.development?.guidedDay===owner.day?'今天已完成指导。':''}</small></div>`:''}
      <div class="office-social-actions">${!self&&category?`<div class="office-social-topics"><p>${E(KINDS[category].label)} · ${KINDS[category].threshold?'发出邀请':'选择话题'}</p>${topicsFor(owner,root.people,targetRef,category).map(t=>button('start',E(t.label),`data-kind="${category}" data-topic="${t.id}"`)).join('')}<small>${category==='guide'?'专业指导占用双方 30 分钟专注时间，完成后结算成长。':'不额外扣时，交谈时工作时钟正常推进。'}每天每人每类一次。${category==='drink'?'一起喝水可缓解压力。':''}${KINDS[category].threshold?'对方愿意后才进行亲密互动。':''}</small></div>`:''}
      </div><p class="office-social-reason" data-social-reason></p>
      <div class="office-social-result" role="status" aria-live="polite">${result?`${E(result.reply)}<small>${result.changed?(result.delta?`好感度 +${result.delta}`:'好感度已达上限'):'好感度不变'} · 工作信任不变${result.spent?' · 行动力 −1':''}${result.pressureDelta?` · 压力 ${result.pressureDelta}`:''}${result.growth?` · 等级经验 +${result.growth.experience}${result.growth.changes.length?' · '+E(result.growth.changes.join('、')):''}`:''}</small>`:''}</div>
      ${!self?`<div class="office-social-history"><h3>最近互动</h3>${r.history.length?r.history.slice(0,3).map(h=>`<p><small>第 ${E(h.day)} 天</small>${E(h.text)}${h.action==='advice'?`<span class="office-social-advice">${E(h.reply)}</span>`:''}</p>`).join(''):'<p>还没有互动记录，先打个招呼吧。</p>'}</div>`:''}
      ${button('seat',loc?'查看／调整工位':'安排工位','class="office-social-seat"')}`;
    statusKey='';refresh();
  }
  const quickIcon=paths=>`<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
  const quickSymbols={
    greet:quickIcon('<circle cx="12" cy="12" r="4" fill="currentColor"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2"/>'),
    chat:quickIcon('<path d="M4 4h16v12H9l-5 4V4Z"/><path d="M8 8h8M8 12h5"/>'),
    equipment:quickIcon('<path d="M4 8h16v12H4zM8 8V6a4 4 0 0 1 8 0v2M4 13h16M10 13v2h4v-2"/>'),
    advice:quickIcon('<circle cx="12" cy="12" r="9"/><path d="M9 8a3 3 0 0 1 6 1c0 2-3 2-3 4M12 17h.01"/>'),
    drink:quickIcon('<path d="M4 8h12v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3ZM16 9h2a3 3 0 0 1 0 6h-2M7 3v2M12 3v2"/>'),
    guide:quickIcon('<path d="m2 8 10-5 10 5-10 5-10-5ZM6 10v7q6 5 12 0v-7M22 8v8"/>'),
    details:quickIcon('<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2"/>')};
  function renderQuick(person){
    const self=targetRef==='player',intern=person.kind==='intern';
    const item=(action,label,small,icon,attrs='')=>button(action,`<i aria-hidden="true">${icon}</i><span>${E(label)}<small>${E(small)}</small></span>`,attrs);
    card.hidden=false;card.setAttribute('aria-label',person.name+'的快捷行动');
    card.innerHTML=`<div class="office-quick-backdrop" aria-hidden="true"></div><div class="office-quick-center" aria-hidden="true"><span>${E(person.name)}</span></div><p data-social-status></p><div class="office-quick-actions">${self?
      item('self-water','接水','去茶水区',quickSymbols.drink)+item('self-lounge','休息','放松一下',quickSymbols.greet)+item('self-return','回工位','继续工作',quickSymbols.details):
      intern?item('greet','打招呼','问候与聊天',quickSymbols.greet)+item('equipment','装备与道具','查看装备栏与背包',quickSymbols.equipment)+item('category-guide','一对一指导','占时30分钟',quickSymbols.guide)+item('category-drink','邀请喝一杯','自然交流，不额外扣时',quickSymbols.drink):
      item('greet','打招呼','免费',quickSymbols.greet)+kindsFor(person).filter(k=>!KINDS[k].threshold).map(kind=>item('category-'+kind,kind==='chat'?'聊两句':KINDS[kind].label,kind==='guide'?'占时30分钟':'自然交流，不额外扣时',quickSymbols[kind])).join('')}
      ${item('details','查看详情','关系 · 成长 · 更多互动',quickSymbols.details)}${item('close','收起','关闭快捷行动',quickIcon('<path d="m7 7 10 10M17 7 7 17"/>'),'aria-label="关闭快捷行动"')}</div>
      ${category?`<div class="office-social-topics"><header><b>${category==='greeting'?'打招呼 · 选择话题':E(KINDS[category].label)}</b>${button('back','返回')}</header>${category==='greeting'?[
        ...TOPICS.greet.map(t=>({kind:'greet',...t})),...topicsFor(owner,root.people,targetRef,'chat').map(t=>({kind:'chat',...t}))
      ].map(t=>button('start',E(t.label),`data-kind="${t.kind}" data-topic="${t.id}"`)).join(''):topicsFor(owner,root.people,targetRef,category).map(t=>button('start',E(t.label),`data-kind="${category}" data-topic="${t.id}"`)).join('')}</div>`:''}<p data-social-reason></p>`;
    card.classList.toggle('has-topics',!!category);
    statusKey='';refresh();
  }
  function positionQuick(){
    if(!quick||!card||card.hidden)return;
    const anchor=[...host.querySelectorAll('[data-office="actor-select"],.office-seat[data-ref]')].find(el=>el.dataset.ref===targetRef&&!el.hidden&&el.getBoundingClientRect().width>0);
    if(!anchor){close(false);return;}
    const scale=root.GameDisplay?.scale||1;
    const rect=el=>{const r=el.getBoundingClientRect();return Object.fromEntries(['left','right','top','bottom','width','height'].map(k=>[k,r[k]/scale]));};
    const box=rect(host),r=rect(anchor);
    const viewport=host.querySelector('.office-viewport')?rect(host.querySelector('.office-viewport')):box;
    if(r.bottom<viewport.top||r.top>viewport.bottom||r.right<viewport.left||r.left>viewport.right){close(false);return;}
    const pad=8;
    const toolbar=host.querySelector('.office-toolbar')?rect(host.querySelector('.office-toolbar')):null;
    const minY=toolbar?Math.max(pad,toolbar.bottom-box.top+8):pad;
    const footer=host.querySelector('.office-map-footer')?rect(host.querySelector('.office-map-footer')):null;
    const bottom=footer?Math.min(box.height-pad,footer.top-box.top-8):box.height-pad;
    const size=Math.max(180,Math.min(370,box.width-pad*2,bottom-minY));
    card.style.setProperty('--quick-focus-x',((r.left+r.right)/2)+'px');
    card.style.setProperty('--quick-focus-y',((r.top+r.bottom)/2)+'px');
    card.style.setProperty('--quick-focus-radius',Math.max(48,Math.min(85,r.height*.65))+'px');
    card.style.width=size+'px';card.style.height=size+'px';card.style.maxHeight='none';
    card.style.setProperty('--quick-scale',size/370);
    card.style.left=Math.max(pad,Math.min((r.left+r.right)/2-box.left-size/2,box.width-size-pad))+'px';
    card.style.top=Math.max(minY,Math.min((r.top+r.bottom)/2-box.top-size/2,bottom-size))+'px';

  }
  function refresh(){
    const session=root.OfficeActor?.interaction();
    if(banner?.isConnected){
      const key=session?[session.ref,session.kind,session.state].join('|'):'';
      if(key!==bannerKey){bannerKey=key;banner.hidden=!session;
        if(session){const name=member(owner,root.people,session.ref)?.name||'同事';
          banner.innerHTML=`<span role="status">${session.state==='approaching'?`正在走近${E(name)} · ${!KINDS[session.kind]?.cost?'不额外扣时':'尚未扣行动力'}`:`正在与${E(name)}${E(KINDS[session.kind]?.label||'交流')}`}</span>${button('resume','查看互动')}${button('cancel-session',session.state==='approaching'?'取消会合':'结束交流')}`;
        }
      }
    }
    if(!targetRef||!card?.isConnected)return;
    positionQuick();if(!targetRef)return;
    const p=root.OfficeActor?.snapshot('player'),t=root.OfficeActor?.snapshot(targetRef);
    const r=relationship(owner,targetRef),self=targetRef==='player';
    const reason=session?'正在互动，可在下方结束交流':self?'':availability(p,t),already=r.lastGreetingDay===owner.day;
    const key=[t?.status,t?.floor,t?.paused,p?.phase,p?.paused,reason,already,owner.ap,owner.day,session?.state].join('|');if(key===statusKey)return;statusKey=key;
    card.querySelector('[data-social-status]').textContent=t?`${t.floor}F · ${t.paused?'活动已暂停':t.status}`:'尚未进入办公室';
    card.querySelector('[data-social-reason]').textContent=reason;
    const greeting=card.querySelector('[data-office="social-greet"]');
    if(greeting){greeting.disabled=!!reason;greeting.querySelector('small').textContent=already?'今天已问候 · 再次问候不增加好感度':'不额外扣时 · 每天首次好感度 +1';}
    for(const [kind,k] of Object.entries(KINDS)){
      const el=card.querySelector(`[data-office="social-category-${kind}"]`);if(!el)continue;
      const blocked=session?'请先结束当前互动':deepReason(owner,root.people,targetRef,kind,p,t);
      el.disabled=!!blocked;el.title=blocked||`好感度 +${k.affection}${k.pressure?` · 压力 ${k.pressure}`:''}`;
      el.querySelector('small').textContent=k.threshold&&r.affection<k.threshold?`好感度 ${k.threshold} 解锁`:kind==='guide'&&member(owner,root.people,targetRef)?.person.development?.guidedDay===owner.day?'今天已指导':r.completedDays[kind]===owner.day?'今日已交流':blocked||(kind==='guide'?'占时30分钟':'不额外扣时');
    }
    for(const el of card.querySelectorAll('[data-office="social-start"]')){
      const blocked=deepReason(owner,root.people,targetRef,el.dataset.kind,p,t)||actionReason(owner,root.people,targetRef,el.dataset.kind,el.dataset.topic);
      el.disabled=!!session||!!blocked;el.title=blocked;
    }
    for(const action of ['water','lounge','return']){
      const el=card.querySelector(`[data-office="social-self-${action}"]`);if(!el)continue;
      const away=['toPoint','atPoint','toPantry','drinking',...Object.values(root.OfficeWalk.SPOTS).flatMap(s=>[s.go,s.stay])];
      el.disabled=!!session||!p||!!p.error||p.paused||!p.seatKey||(action==='return'?!away.includes(p.phase):!['working','toPoint','atPoint'].includes(p.phase));
    }
  }
  function action(name,data={}){
    if(name==='cancel-session'){root.OfficeActor?.cancelInteraction();refresh();return;}
    if(name==='resume'){const active=root.OfficeActor?.interaction();if(active)show(active.ref);return;}
    if(name==='close'){close();return;}
    if(!targetRef||!member(owner,root.people,targetRef)){close(false);return;}
    if(name==='back'){category=null;render();return;}
    if(name==='details'){quick=false;category=null;render();return;}
    if(name==='seat'){const ref=targetRef;close(false);root.OfficeUI.action('social-seat-target',{ref});return;}
    if(name.startsWith('self-')){if(targetRef==='player'){root.OfficeActor?.action(name.slice(5),'player');close(false);}return;}
    if(name==='equipment'){if(member(owner,root.people,targetRef)?.kind==='intern'){const ref=targetRef;close(false);root.EquipmentUI?.open(ref);}return;}
    if(name.startsWith('category-')){const kind=name.slice(9);if(kindsFor(member(owner,root.people,targetRef)).includes(kind)){category=kind;result=null;render();}return;}
    if(name==='start'){
      try{root.OfficeActor.beginInteraction(targetRef,data.kind,data.topic);category=null;result=null;if(quick){close(false);refresh();}else render();}
      catch(e){root.toast?.(e.message);refresh();}return;
    }
    if(name==='greet'){
      try{
        if(quick&&member(owner,root.people,targetRef)?.kind==='intern'){category='greeting';result=null;render();return;}
        root.OfficeActor.beginInteraction(targetRef,'greet','hello');result=null;category=null;
        if(quick){close(false);refresh();return;}
        render();card.querySelector('[data-office="social-greet"]')?.focus({preventScroll:true});
      }catch(e){root.toast?.(e.message);refresh();}
    }
  }
  function notify(ref,outcome){
    if(targetRef===ref){result=outcome;category=null;if(card?.isConnected)render();}
  }
  root.document?.addEventListener?.('keydown',e=>{if(e.key==='Escape'&&quick&&targetRef){e.preventDefault();close();}});
  root.OfficeSocial={relationship,label,availability,greet,deepReason,actionReason,complete,KINDS,TOPICS,kindsFor,topicsFor,mount,show,quick:ref=>show(ref,true),close,refresh,action,notify,isQuickOpen:()=>quick&&!!targetRef,isOpen:()=>!!targetRef};
})(typeof window!=='undefined'?window:globalThis);
