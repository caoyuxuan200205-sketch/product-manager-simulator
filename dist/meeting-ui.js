/* Shared meeting presentation. Rules stay in Spine, Battle and MemberWelcome.
 * New meeting types should use shell()/dialogue() and persist their own rule state.
 */
(function(root){
  'use strict';
  const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const current=()=>root.state?.career;
  const button=(action,label,attrs='',cls='wm-secondary')=>`<button type="button" class="${cls}" data-meeting="${action}" ${label==='×'?'aria-label="关闭会议"':''} ${attrs}>${label}</button>`;
  let focusBefore=null;
  // Presentation only: reserve the complete paragraph so typing never moves controls.
  const readingSessions=new WeakMap(),typing=new Map();
  const reducedMotion=root.matchMedia('(prefers-reduced-motion: reduce)');
  const graphemes=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh',{granularity:'grapheme'}):null;
  function revealText(element,scope,key,onComplete){
    if(!element||!scope){onComplete?.();return;}
    const text=element.innerText;
    if(!text.trim()){onComplete?.();return;}
    let session=readingSessions.get(scope);
    if(!session){session=new Map();readingSessions.set(scope,session);}
    let record=session.get(key);
    if(!record||record.text!==text){record={text,index:0};session.set(key,record);}
    const characters=graphemes?Array.from(graphemes.segment(text),part=>part.segment):Array.from(text);
    if(record.index>=characters.length){onComplete?.();return;}
    if(reducedMotion.matches){record.index=characters.length;onComplete?.();return;}
    const original=Array.from(element.childNodes),layout=document.createElement('span'),ink=document.createElement('span');
    layout.className='meeting-text-layout';layout.append(...original);
    ink.className='meeting-text-ink';ink.setAttribute('aria-hidden','true');
    ink.textContent=characters.slice(0,record.index).join('');
    element.classList.add('meeting-text-reveal');element.append(layout,ink);
    let frame,completed=false,nextAt=performance.now()+80;
    function restore(){cancelAnimationFrame(frame);typing.delete(element);element.classList.remove('meeting-text-reveal');element.replaceChildren(...original);}
    function finish(){if(completed)return;completed=true;record.index=characters.length;restore();onComplete?.();}
    typing.set(element,finish);
    function tick(now){
      if(!element.isConnected||element.closest('dialog:not([open])')){restore();return;}
      while(now>=nextAt&&record.index<characters.length){
        const character=characters[record.index++];
        nextAt+=/[。！？!?；;]/u.test(character)?220:/[，、,:：]/u.test(character)?100:28;
      }
      ink.textContent=characters.slice(0,record.index).join('');
      if(record.index===characters.length){finish();return;}
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    return finish;
  }
  reducedMotion.addEventListener('change',event=>{if(event.matches)for(const finish of [...typing.values()])finish();});
  // Content and controls are supplied by each adapter; all meetings share this frame.
  function shell(o){
    const p=o.person;
    return `<div class="wm-shell"><header class="wm-header"><div class="wm-meeting-symbol">◎</div><div><span class="wm-eyebrow">${E(o.eyebrow)} ${o.badge?`<em>${E(o.badge)}</em>`:''}</span><h2>${E(p.name)}<small> · ${E(o.role||p.title||p.role||'参会人')}</small></h2></div><div class="wm-status-pills">${(o.stats||[]).map(s=>`<span>${E(s.label)} <b>${E(s.value)}</b></span>`).join('')}</div>${o.close}</header><div class="wm-body"><aside class="wm-portrait"><div class="wm-current-state"><span>✦ 当前状态</span>${E(o.status)}</div>${root.avatar(p,'wm-standing')}<div class="wm-person-caption"><span>${E(o.caption||'MEETING IN PROGRESS')}</span><b>${E(p.name)}</b><p>${E(o.detail||o.role||p.title||'')}</p></div></aside><section class="wm-right"><div class="wm-scene"><header><div><i></i><b>${E(o.topic)}</b><span>${E(o.progress||'')}</span></div>${o.sceneAction||''}</header><div class="wm-conversation">${o.content}</div></div><footer class="wm-footer"><span>${E(o.notice)}</span>${o.footer}</footer></section></div></div>`;
  }
  function dialogue(p,text,action=''){
    const advance=action&&typeof action==='object',namespace=advance&&action.namespace==='welcome'?'welcome':'meeting';
    const attributes=advance?`class="wm-dialogue-bubble wm-advance" role="button" tabindex="0" aria-label="${E(action.label||'点击继续')}" data-${namespace}="${E(action.action||'next')}" ${Object.entries(action.attributes||{}).filter(([key])=>/^data-[a-z-]+$/.test(key)).map(([key,value])=>`${key}="${E(value)}"`).join(' ')}`:'class="wm-dialogue-bubble"';
    const control=advance?`<span class="wm-inline-next" aria-hidden="true">${E(action.label||'点击继续 ▶')}</span>`:action;
    return `<div class="wm-dialogue">${root.avatar(p,'wm-dialogue-avatar')}<div ${attributes}><b>${E(p.name)}：</b><p>${E(text).replace(/\n/g,'<br>')}</p>${control}</div></div>`;
  }
  document.addEventListener('keydown',e=>{
    if((e.key==='Enter'||e.key===' ')&&e.target.matches('.wm-advance[role="button"]')){e.preventDefault();e.target.click();}
  });
  function supports(m){
    if(!m||!root.Spine?.SENDERS[m.from]||m.report||m.monthlyReport||m.hackathon||m.contestCeremonyMonth)return false;
    if(m.kind==='decision')return Array.isArray(m.options)&&m.options.length>0;
    if(m.projectTarget)return false;
    if(m.from==='boss'&&m.kind==='alert')return true;
    return m.kind==='broadcast'&&((m.from==='boss'&&/^(阶段一目标对齐|阶段二启动|新产品立项)/.test(m.subject||''))||(m.from==='rd'&&/^(需求评审|研发评审)/.test(m.subject||'')));
  }
  function messageBar(m){
    if(!supports(m))return '';
    const pending=m.kind==='decision'&&m.resolved===null;
    return `<div class="ibx-project-jump"><div><b>${pending?'会议待回应':'会议记录'}</b><span>${pending?'进入会议，与对方当面沟通并选择回应。':'在人物谈话页面查看这次沟通。'}</span></div>${button('open',pending?'进入会议 →':'查看会议记录 →',`data-msg-id="${m.id}"`,'primary')}</div>`;
  }
  function projectAction(c,m){
    const target=m.projectTarget,project=target&&(c.projects||[]).find(pr=>String(pr.id)===String(target.projectId));
    if(!project)return '';
    const task=project.tasks?.find(t=>t.id===target.taskId),label=task?.status==='待验收'?'前往项目验收 ↗':'查看关联项目 ↗';
    return button('project',label,`data-msg-id="${m.id}" title="${E(project.name)}"`,'wm-secondary wm-project-jump');
  }
  function stats(c){return [{label:'上级信任',value:Math.round(c.spine.boss.trust)},{label:'压力',value:Math.round(c.spine.pressure)}];}
  function effects(r){
    return `<div class="wm-effects" role="status">${[['信任','trust'],['压力','pressure'],['幸福感','wellbeing']].map(([label,key])=>{const n=Number(r?.[key])||0;return `<span>${label} ${n>0?'+':''}${n}</span>`;}).join('')}</div>`;
  }
  function decorate(content,namespace='meeting',member=''){
    const ornaments='<div class="classic-call-icons"><span aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 9V5a3 3 0 0 1 6 0v7M5 10v2a7 7 0 0 0 12 5M19 10v2M12 19v3M8 22h8M3 2l18 20"/></svg></span><span aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 6-3v10l-6-3"/></svg></span><button type="button" data-meeting="leave" aria-label="挂断并返回办公室" title="挂断并返回办公室"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 15c1-8 17-8 18 0l-4 2-2-4H9l-2 4Z"/></svg></button></div>';
    const icons=namespace==='welcome'?ornaments.replace('data-meeting="leave"',`data-welcome="leave" data-member="${E(member)}"`):namespace==='guidance'?ornaments.replace('data-meeting="leave"','data-guidance="close"'):ornaments;
    return `<div class="classic-cinematic-frame">${root.CareerSetup.panelFrame('classic-meeting-frame',1280)}</div>`+content.replace('<aside class="wm-portrait">','<aside class="wm-portrait">'+icons);
  }
  function show(content){
    root.OfficeSocial?.close(false);root.OfficeDecor?.close();root.Office3DGame?.closeSelection();root.OfficeMessages?.close({preserveSession:true});
    root.modal('','','',{cls:'meeting-dialog classic-meeting',customContent:decorate(content)});
    document.getElementById('modal')?.setAttribute('aria-label','会议谈话');
    document.querySelectorAll('#modal.classic-meeting .wm-footer [data-meeting="leave"]').forEach(button=>button.remove());
    root.persistCareer?.();
  }
  function briefingRounds(m){
    const deadline=/Deadline|整改|期限/.test(m.subject||'');
    const rd=m.from==='rd';
    if(deadline)return [
      {line:m.text+'\n先别只说“在推进”。现在最需要解决的是范围没收住，还是有依赖没打通？',options:[
        {label:'先保住核心交付，把非必要的内容往后排。',reply:'可以。先把必须验收的内容列清楚，别一边收范围，一边又往里加。'},
        {label:'有依赖卡住了，我想把相关的人拉齐。',reply:'把具体卡在哪、需要谁做什么说清楚。我可以帮你协调，但不能只丢过来一句“研发没排期”。'},
        {label:'我还没核清楚风险，先把每项剩余工作过一遍。',reply:'不确定就明说，比最后一天才告诉我强。核完以后，给我一个能落到具体事项的判断。'}]},
      {line:'还有一件事：如果发现按现在的计划做不完，你准备怎么同步？我不想等到最后才听见“来不及”。',options:[
        {label:'发现风险就说，同时给出取舍建议。',reply:'好。说明影响哪项交付，再告诉我建议保什么、推迟什么，我们才能做决定。'},
        {label:'先和执行的人核实，再带着明确的问题找你。',reply:'可以，核实别拖太久。需要我拍板的事情单独列出来，别埋在一大段进度里。'},
        {label:'我会同步已完成、剩余工作和需要的支持。',reply:'就按这三项说。完成了多少不靠感觉，拿验收结果来对齐。'}]}];
    return [
      {line:m.text+'\n'+(rd?'先对齐一下，你最想在这次评审里弄清楚什么？':'目标说完了，你先说说准备从哪里入手？'),options:rd?[
        {label:'先看核心流程，确认哪些地方做不了。',reply:'好，我们按用户实际操作的顺序过，技术限制当场标出来。'},
        {label:'先把验收标准说清楚，避免做完再返工。',reply:'赞同。哪些情况算完成、异常怎么处理，评审时都要写清。'},
        {label:'先确认依赖和工作量，再讨论排期。',reply:'可以。外部接口和前置工作先列出来，有不确定的地方就单独评估。'}]:[
        {label:'先拆出核心交付和验收标准。',reply:'先做这个。目标要落到能验收的东西上，别最后只剩一份进度汇报。'},
        {label:'先验证用户最需要解决的问题。',reply:'可以，但调研要回答具体问题。结论出来以后，及时收敛到要做的功能。'},
        {label:'先和研发对齐依赖，确认能做到什么程度。',reply:'早点对齐是好事。带上具体场景去谈，别只问一句“能不能做”。'}]},
      {line:rd?'如果需求和实现成本对不上，你希望我们怎么处理？':'后面推进时有分歧，你准备怎么把事情往前推？',options:[
        {label:'把不同方案的成本和影响摆出来，再一起选。',reply:'这样最好。有比较才有取舍，别各自坚持一个结论。'},
        {label:'先做最小可验证的部分，拿结果再讨论。',reply:'可以。先讲清楚要验证什么，也要约定什么结果才算通过。'},
        {label:'涉及目标和排期的变化，及时找负责人确认。',reply:'对，不要自己默默改。把原因和建议一起说清楚，确认后再继续。'}]}];
  }
  function streamMeeting(c,key,selector='.wm-dialogue-bubble > p',onComplete){
    const host=document.querySelector('#modal'),text=host?.querySelector(selector),question=host?.querySelector('.wm-question');
    if(!text){onComplete?.();return;}
    if(question){question.style.visibility='hidden';question.inert=true;}
    const done=()=>{if(question){question.style.visibility='';question.inert=false;}text.removeAttribute('role');text.removeAttribute('tabindex');text.removeAttribute('aria-label');onComplete?.();};
    const finish=revealText(text,c,key,done);
    if(finish){text.setAttribute('role','button');text.tabIndex=0;text.setAttribute('aria-label','显示完整发言');text.onclick=finish;text.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();finish();}};}
  }
  function closingTone(person,kind){
    const title=person.title||person.role||'';
    if(kind==='intern'||/实习生/.test(title))return {ask:'好的，刚才说的我都记下了。还有什么需要我注意的吗？',ok:'暂时没有，先按刚才聊的来。',question:'还有一点，遇到不确定的事情怎么处理？',answer:'我先把问题和已经尝试过的办法整理好，再来找你确认，不自己猜着往下做。',bye:'明白，那我先去忙，有不确定的再来问你。谢谢！',ack:'好，有问题及时说。'};
    if(/HR|人力/.test(title)||kind==='hr')return {ask:'那目前的情况就是这些。还有哪块想再确认一下的吗？',ok:'没有了，谢谢你同步。',question:'后面如果有变化，我该怎么跟进？',answer:'以刚才确认的结果为准；有新的情况我们再同步，暂时没有确定的安排就先不做承诺。',bye:'好的，那先不占你时间了，有问题再联系。',ack:'好的，辛苦了。'};
    if(kind==='boss'||kind==='stern'||/上级|总监|总裁|总经理|事业部|VP/.test(title)){
      const stern=kind==='stern',senior=/总裁|总经理|事业部/.test(title);
      return {ask:stern?'问题已经说清楚了。还有什么需要现在确认的，一起说。':senior?'方向先这么定。还有没有需要现在拍板的？':'行，刚才的事情先这样对齐。还有什么需要我说明的吗？',ok:'暂时没有，我按刚才确认的来。',question:'如果后面出现新的风险，怎么同步？',answer:stern?'具体影响什么、准备怎么处理，一起报上来。别等到最后一天才说来不及。':'发现风险及时同步，把影响和建议一起说清楚。涉及范围和排期的变化，确认以后再调整。',bye:stern?'好，那我等你后续的进展。别等我再来问，先这样。':senior?'好，细节继续对齐，有重要变化及时同步。今天就到这里。':'好，有卡点早点说。今天先到这里，你去忙吧。',ack:'好的，先这样。'};
    }
    return {ask:'好，那刚才的事情就先这么对齐。我这边没什么要补充的了，你还有什么想确认的吗？',ok:'我也没有了，辛苦啦。',question:'后面如果有变化，我们怎么对齐？',answer:'把变化和影响在消息里说清楚就行。需要重新讨论的，我们再约；没确认的部分先别当成已经定了。',bye:'行，那先这样，后面有问题随时找我。辛苦啦，拜拜。',ack:'好，拜拜。'};
  }
  // The farewell is saved separately from business results and never grants rewards.
  function ending({record,person,kind,key,close,host=document.querySelector('#modal .wm-conversation')}){
    if(!host||record.meetingEnding?.phase==='done')return;
    host.querySelector('.meeting-ending')?.remove();
    const state=record.meetingEnding||(record.meetingEnding={phase:'ask'}),tone=closingTone(person,kind);
    const section=document.createElement('section');section.className='meeting-ending';host.append(section);
    const save=()=>root.persistCareer?.();
    function draw(){
      const bye=state.phase==='bye';
      const line=bye?(state.question?tone.answer+'\n\n':'')+tone.bye:tone.ask;
      section.innerHTML=`<b>${E(person.name)}：</b><p class="meeting-ending-line">${E(line).replace(/\n/g,'<br>')}</p><div class="meeting-ending-options">${bye?`<button type="button" data-ending="finish">${E(tone.ack)}</button>`:`<button type="button" data-ending="ok">${E(tone.ok)}</button><button type="button" data-ending="question">${E(tone.question)}</button>`}</div>`;
      const choices=section.querySelector('.meeting-ending-options'),text=section.querySelector('p');choices.style.visibility='hidden';choices.inert=true;
      const ready=()=>{choices.style.visibility='';choices.inert=false;text.removeAttribute('role');text.removeAttribute('tabindex');text.removeAttribute('aria-label');};
      const finish=revealText(text,current(),`ending:${key}:${state.phase}:${!!state.question}`,ready);
      if(finish){text.setAttribute('role','button');text.tabIndex=0;text.setAttribute('aria-label','显示完整发言');text.onclick=finish;text.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();finish();}};}
      section.scrollIntoView({block:'nearest'});save();
    }
    section.onclick=e=>{
      const action=e.target.closest('[data-ending]')?.dataset.ending;if(!action||section.querySelector('.meeting-ending-options').inert)return;
      e.preventDefault();e.stopPropagation();
      if(action==='finish'){
        state.phase='done';save();section.innerHTML='<p class="meeting-ended" role="status">通话已结束</p>';
        const dialog=section.closest('dialog');
        setTimeout(()=>{if(section.isConnected&&(!dialog||dialog.open))close();},350);
      }else{state.phase='bye';state.question=action==='question';draw();}
    };
    draw();
  }
  function briefingContent(m,p){
    const rounds=briefingRounds(m),record=m.meetingBriefing||{answers:[]},index=record.answers.length;
    if(index>=rounds.length)return `<div class="wm-summary"><h3>这次沟通已记录</h3>${record.answers.map((choice,i)=>`<article><small>你的回应</small><strong>${E(rounds[i].options[choice].label)}</strong><p>${E(rounds[i].options[choice].reply)}</p></article>`).join('')}</div>`;
    const previous=index?rounds[index-1].options[record.answers[index-1]]:null;
    return dialogue(p,(previous?previous.reply+'\n\n':'')+rounds[index].line)+`<div class="wm-question"><small>你的回应 · ${index+1} / ${rounds.length}</small><div class="wm-options">${rounds[index].options.map((o,i)=>`<button type="button" data-meeting="briefing-choose" data-msg-id="${m.id}" data-round="${index}" data-option="${i}"><span>${String.fromCharCode(65+i)}</span><strong>${E(o.label)}</strong></button>`).join('')}</div></div>`;
  }
  function open(id,options={}){
    const c=current(),m=c?.spine?.messages.find(x=>x.id===Number(id));
    if(!supports(m))return false;
    if(!options.history&&root.state.page!=='office'){
      root.state.page='office';root.state.lastGamePage='office';root.render();
    }
    if(!document.getElementById('modal')?.open)focusBefore=document.activeElement;
    root.Spine.markRead(c,m.id);if(m.officeNotice)m.officeNotice.shown=true;
    root.state.msgId=m.id;c.activeMeeting={type:'message',id:m.id};
    const p=root.Spine.senderOf(m),pending=m.kind==='decision'&&m.resolved===null,decided=m.kind==='decision'&&!pending;
    const briefing=m.kind!=='decision';
    let content=briefing?briefingContent(m,p):dialogue(p,m.text);
    if(pending)content+=`<div class="wm-question"><small>你会怎么回应？</small><div class="wm-options">${m.options.map((o,i)=>`<button type="button" data-meeting="choose" data-msg-id="${m.id}" data-option="${i}"><span>${String.fromCharCode(65+i)}</span><strong>${E(o.label)}</strong></button>`).join('')}</div><p>回应后显示实际变化。本次会议需要回复后才能结束当天。</p></div>`;
    if(decided)content+=`<div class="wm-your-reply"><small>你的回应</small><p>${E(m.options[m.resolved]?.label)}</p></div><div class="wm-response"><b>${E(p.name)}：</b><p>${E(m.result?.reply||m.options[m.resolved]?.reply||'本次沟通已记录。')}</p>${m.result?effects(m.result):''}<small>已结算 · 查看记录不会重复获得收益</small></div>`;
    show(shell({person:p,eyebrow:pending?'WORK MEETING · 待回应会议':'WORK MEETING · 工作沟通',badge:`第 ${m.day} 个工作日`,stats:stats(c),status:pending?'等你说明想法，确认下一步安排':decided?'本次沟通已结束，回应与影响已记录':'向你同步当前情况',topic:m.subject,sceneAction:projectAction(c,m),progress:pending?'等待回应':decided?'会议纪要':'情况同步',content,close:button('leave','×','','wm-close'),notice:pending?'时钟已暂停 · 稍后处理仍需回复':decided?'会议已完成 · 结果已保存':'时钟已暂停 · 阅读不产生额外加成',footer:button('leave',options.history?'关闭会议记录':pending?'稍后处理 · 返回办公楼层':'结束沟通 · 返回办公楼层 →','',pending?'wm-secondary':'wm-primary')}));
    streamMeeting(c,`message:${m.id}:${briefing?m.meetingBriefing?.answers.length||0:decided?'result':'intro'}`,decided?'.wm-response > p':briefing&&m.meetingBriefing?.answers.length>=briefingRounds(m).length?'.wm-summary article:last-child > p':'.wm-dialogue-bubble > p',()=>{if(decided||briefing&&m.meetingBriefing?.answers.length>=briefingRounds(m).length)ending({record:m,person:p,kind:m.from,key:`message:${m.id}`,close:leave});});
    return true;
  }
  const battleLabels={effort:'后续工作量',quality:'质量修正',trust:'上级信任',pressure:'压力',relation:'研发协作',morale:'参会成员士气'};
  function battleEffects(r){return `<div class="wm-effects" role="status">${Object.entries(battleLabels).filter(([k])=>r.delta[k]).map(([k,label])=>`<span>${label} ${r.delta[k]>0?'+':''}${r.delta[k]}</span>`).join('')}</div>`;}
  function reviewNote(r){return `<article><small>${E(r.title)} · ${E(r.helperName)}</small><strong>${E(r.strategy)}</strong><p>${E(r.level)} · ${r.score} 分</p>${battleEffects(r)}</article>`;}
  function openBattle(id,view='round'){
    const c=current();if(!c||!root.Battle)return false;
    root.Project.ensure(c,root.people);
    const pr=(c.projects||[]).find(x=>String(x.id)===String(id)&&x.kind==='main');
    if(!pr)return false;
    const b=root.Battle.ensure(c,pr);
    if(b.status!=='已解决'&&c.product?.id&&pr.productId!==c.product.id)throw Error('当前产品已切换，无法继续旧产品的未完成评审。');
    if(!root.Battle.prereqsDone(pr))throw Error('先完成用户调研与竞品分析验收，再参加研发评审。');
    if(root.state.page!=='office'){root.state.page='office';root.state.lastGamePage='office';root.render();}
    if(!document.getElementById('modal')?.open)focusBefore=document.activeElement;
    if(b.status==='已解决'&&view!=='result')view='summary';
    const previous=c.activeMeeting;
    c.activeMeeting={type:'battle',id:pr.id,view,helperId:previous?.type==='battle'&&previous.id===pr.id?previous.helperId||'':''};
    const active=c.activeMeeting,p=root.Spine.SENDERS.rd,close=button('leave','×','','wm-close');
    let content,footer,topic,progress,status,notice;
    if(view==='invite'){
      content=dialogue(p,'用户调研与竞品分析已经完成。我们开个需求评审会，把技术可行性和排期资源对齐，再开始需求文档与原型。');
      content+='<div class="wm-question"><p>两轮评审，阅读和回应暂停计时，不额外扣时。可以带一名实习生参会。</p></div>';
      footer=button('battle-next','进入需求评审 →','','wm-primary');topic='需求评审邀请';progress='会议准备';status='已读完调研材料，等待会议开始';notice='时钟已暂停 · 阅读和决策不额外扣时';
    }else if(view==='summary'){
      content=`<div class="wm-summary"><div class="wm-summary-title"><span>REVIEW NOTES</span><h3>需求评审已完成</h3><p>方案已与研发对齐，需求文档与原型已解锁。以下结果已保存。</p></div>${b.results.map(reviewNote).join('')}${!b.results.length?'<p>这是已通过评审的历史项目。</p>':''}</div>`;
      footer=button('leave','结束会议 · 返回办公楼层 →','','wm-primary');topic='需求评审纪要';progress='已完成';status='技术与排期已对齐，准备推进开发';notice='会议结果已结算 · 查看记录不重复扣点';
    }else if(view==='result'&&b.results.length){
      const r=b.results[b.results.length-1];
      content=dialogue(p,root.Battle.ROUNDS.find(x=>x.id===r.round).objection.replace(/^秦锋：/,''));
      content+=`<div class="wm-your-reply"><small>你的回应 · ${E(r.helperName)}</small><p>${E(r.strategy)}</p></div><div class="wm-response"><b>评审反馈 · ${E(r.level)}</b><p>本轮表现 ${r.score} 分。${r.level==='说服'?'你的方案说服了研发。':r.level==='折中'?'双方达成了折中方案。':'研发仍有保留，本轮取舍已记录。'}</p>${battleEffects(r)}</div>`;
      footer=button('battle-next',b.status==='已解决'?'查看会议纪要 →':'继续下一轮 →','','wm-primary');topic=r.title;progress=`第 ${b.results.length} / 2 轮 · 结果`;status=b.status==='已解决'?'会议已完成，整理两轮的取舍':'整理这一轮的取舍，准备继续讨论';notice='本轮决策免费 · 结果已保存';
    }else{
      root.Battle.open(c,pr);active.view='round';
      const round=root.Battle.current(c,pr),members=(root.people||[]).filter(x=>x.state==='已入职');
      content=dialogue(p,round.objection.replace(/^秦锋：/,''));
      content+=`<label class="wm-helper"><span>带一名实习生参会 <small>能力与已识别特质会影响结果</small></span><select id="battle-helper" data-meeting-helper><option value="">独立参会</option>${members.map(x=>`<option value="${x.id}" ${String(active.helperId)===String(x.id)?'selected':''}>${E(x.name)} · CA ${root.Project.average(x.archetype.realAbilities)} · ${E(x.archetype?.name||'')}</option>`).join('')}</select></label><div class="wm-question"><small>你会如何回应这项异议？</small><div class="wm-options">${round.options.map((o,i)=>`<button type="button" data-meeting="battle-choose" data-strategy="${o.id}" data-round="${b.round}" ${''}><span>${String.fromCharCode(65+i)}</span><strong>${E(o.label)}<small>${E(o.desc)}</small></strong></button>`).join('')}</div><p>${'回应后显示结果，参会成员的能力与特质会影响表现。'}</p></div>`;
      footer=button('leave','稍后继续 · 返回办公楼层');topic=round.title;progress=`第 ${b.round+1} / 2 轮`;status='提出当前风险，等待你的产品取舍';notice=`会议决策暂停计时 · 回应不额外扣时`;
    }
    show(shell({person:p,eyebrow:'REQUIREMENT REVIEW · 研发需求评审',badge:pr.name,stats:[{label:'研发协作',value:Math.round(c.spine.rdRelation??60)},{label:'计时',value:'已暂停'}],caption:'YOUR REVIEW PARTNER',status,topic,progress,content,close,notice,footer}));
    streamMeeting(c,`battle:${id}:${b.round}:${view}`,view==='result'?'.wm-response > p':'.wm-dialogue-bubble > p',()=>{if(view==='summary')ending({record:b,person:p,kind:'peer',key:`battle:${id}`,close:leave});});
    return true;
  }
  function leave(){
    const c=current(),active=c?.activeMeeting;if(c)delete c.activeMeeting;
    document.getElementById('modal')?.close();
    if(active?.type==='message')root.OfficeMessages?.finish(active.id);
    root.persistCareer?.();root.render();
    if(focusBefore?.isConnected)focusBefore.focus();
  }
  function mount(){
    const c=current(),el=document.getElementById('modal');
    if(el&&!el.dataset.meetingBound){el.dataset.meetingBound='1';el.addEventListener('cancel',e=>{if(el.classList.contains('meeting-dialog')&&!el.classList.contains('leadership-meeting')){e.preventDefault();leave();}});}
    if(!c?.activeMeeting||el?.open||root.OnboardingMeeting?.active()||['title','setup'].includes(root.state.page)||root.state.dayAdvance||root.state.recruitReveal||root.state.fullscreenPersonId!=null)return;
    try{const a=c.activeMeeting;if(!(a.type==='message'?open(a.id):a.type==='battle'&&openBattle(a.id,a.view)))delete c.activeMeeting;}
    catch(e){delete c.activeMeeting;root.toast?.(e.message);}
  }
  document.addEventListener('change',e=>{
    if(!e.target.matches('[data-meeting-helper]'))return;
    const a=current()?.activeMeeting;if(a?.type==='battle'){a.helperId=e.target.value;root.persistCareer?.();}
  });
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-meeting]');if(!el||el.disabled)return;
    e.preventDefault();e.stopPropagation();
    const c=current(),a=c?.activeMeeting;
    try{
      if(el.dataset.meeting==='open'){
        const m=c?.spine.messages.find(m=>m.id===Number(el.dataset.msgId));
        if(m?.kind==='decision'&&m.resolved===null)root.OfficeMessages?.open(m.id);
        else open(el.dataset.msgId,{history:root.state.page==='messages'});
      }
      else if(el.dataset.meeting==='open-battle')openBattle(el.dataset.projectId);
      else if(el.dataset.meeting==='leave')leave();
      else if(el.dataset.meeting==='project'){
        const m=c?.spine.messages.find(m=>m.id===Number(el.dataset.msgId)),target=m?.projectTarget;
        if(!target||!(c.projects||[]).some(pr=>String(pr.id)===String(target.projectId)))throw Error('对应项目已不存在。');
        delete c.activeMeeting;root.OfficeMessages?.finish(m.id);document.getElementById('modal')?.close();
        root.handleCareerAction('message-open-project',target,el);
      }
      else if(el.dataset.meeting==='briefing-choose'&&a?.type==='message'&&a.id===Number(el.dataset.msgId)){
        const m=c.spine.messages.find(m=>m.id===a.id);if(!m||m.kind==='decision')return;
        const rounds=briefingRounds(m),record=m.meetingBriefing||(m.meetingBriefing={answers:[]});
        const round=Number(el.dataset.round),choice=Number(el.dataset.option);
        if(round!==record.answers.length||!rounds[round]?.options[choice])return;
        record.answers.push(choice);root.persistCareer?.();open(m.id);
      }
      else if(el.dataset.meeting==='choose'&&a?.type==='message'&&a.id===Number(el.dataset.msgId)){
        root.Spine.resolveDecision(c,a.id,Number(el.dataset.option));
        // The response has just been spoken on screen; keep its letter in history without a second interruption.
        const reply=c.spine.messages[c.spine.messages.length-1];
        if(reply?.subject===`回复：${c.spine.messages.find(m=>m.id===a.id)?.subject}`){reply.read=true;reply.officeNotice={day:c.day,minute:root.Career.clock(c).minute,shown:true};}
        root.persistCareer?.();open(a.id);
        requestAnimationFrame(()=>document.querySelector('.wm-response')?.scrollIntoView({block:'nearest'}));
      }else if(el.dataset.meeting==='battle-next'&&a?.type==='battle')openBattle(a.id,'round');
      else if(el.dataset.meeting==='battle-choose'&&a?.type==='battle'&&a.view==='round'){
        const pr=c.projects.find(x=>x.id===a.id),b=root.Battle.ensure(c,pr);
        if(b.round!==Number(el.dataset.round))return;
        const helper=document.getElementById('battle-helper')?.value||'';a.helperId=helper;
        root.Battle.resolve(c,root.people,el.dataset.strategy,helper);a.view='result';
        root.persistCareer?.();openBattle(a.id,'result');
      }
    }catch(error){root.toast?.(error.message);}
  });
  // Presentation-only wall time; independent of the paused game clock and saves.
  const callTimers=new Map();
  function syncCallTimers(){
    const visible=new Set(),modal=document.querySelector('#modal[open]');
    const hosts=[];
    if(modal?.matches('.meeting-dialog,.welcome-dialog,.guidance-dialog')){
      const c=current();
      const key=modal.classList.contains('guidance-dialog')?'guidance:'+modal.dataset.guidanceActivity:modal.classList.contains('leadership-meeting')?'call:'+modal.dataset.leadershipId:
        modal.classList.contains('welcome-dialog')?'welcome:'+c?.activeWelcomeMember:
        'meeting:'+c?.activeMeeting?.type+':'+c?.activeMeeting?.id;
      const header=modal.querySelector('.classic-call-icons,.lc-call-ornaments')||modal.querySelector('.wm-header');if(header)hosts.push([key,header]);
    }
    const onboarding=document.querySelector('.om-card[aria-labelledby="om-title"]>header');
    if(onboarding)hosts.push(['onboarding',onboarding]);
    for(const [key,header] of hosts){
      visible.add(key);
      if(!callTimers.has(key))callTimers.set(key,performance.now());
      let timer=header.querySelector('.meeting-elapsed');
      if(!timer){timer=document.createElement('div');timer.className='meeting-elapsed';timer.setAttribute('aria-label','会议进行时间');timer.innerHTML='<i aria-hidden="true"></i><time>00:00</time>';header.insertBefore(timer,header.matches('.classic-call-icons,.lc-call-ornaments')?header.firstChild:header.querySelector('.wm-status-pills,button'));}
      const seconds=Math.max(0,Math.floor((performance.now()-callTimers.get(key))/1000));
      const value=[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':');
      const text=timer.querySelector('time');if(text.textContent!==value)text.textContent=value;
    }
    for(const key of callTimers.keys())if(!visible.has(key))callTimers.delete(key);
  }
  let timerSyncQueued=false;
  const callTimerObserver=new MutationObserver(records=>{
    if(records.every(r=>r.target.closest?.('.meeting-elapsed')))return;
    if(!timerSyncQueued){timerSyncQueued=true;queueMicrotask(()=>{timerSyncQueued=false;syncCallTimers();});}
  });
  callTimerObserver.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
  setInterval(syncCallTimers,1000);
  document.addEventListener('visibilitychange',syncCallTimers);
  root.MeetingUI={shell,dialogue,revealText,streamMeeting,decorate,ending,supports,messageBar,open,openBattle,mount,leave};
})(window);
