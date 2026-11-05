/* Contextual calls share the saved phone lifecycle; effects settle only on a decision. */
(function(root){
 'use strict';
 const O=(label,reply,effect={},stats={})=>({label,reply,trust:0,pressure:0,wellbeing:0,...stats,...effect});
 const catalog=[];
 function add(id,title,kind,line,options){catalog.push({id,title,kind,line,options,workplace:true});}
 add('offer-approval','Offer 审批被退回','recruit','人选你已经谈好了，但审批被财务退回。业务说要人，签字的时候却没人愿意认这笔预算。现在需要补一份岗位必要性说明，候选人还在等。',[
 O('亲自补齐岗位与预算依据','材料收到了，我重新提交审批；候选人是否接受仍按正常流程判断。',{ap:1,hint:'占时 30分钟；解除本次审批等待'},{trust:1}),
 O('请 HR 按普通流程复核','我会补齐流程记录，明天再推进，别再向候选人保证当天出结果。',{delay:1,hint:'招聘等待延长至次日'},{pressure:2}),
 O('撤回这份 Offer','我来通知候选人。这个招聘机会就到这里。',{withdraw:true,hint:'撤回关联候选人的 Offer'},{pressure:-2})]);
 add('background-check','背调核验未通过','recruit','简历上的项目起止时间与证明材料不一致，这次核验暂未通过。现在只能确认材料存在差异，不能直接认定候选人造假。请决定补充核验，还是终止招聘。',[
 O('安排补充材料与交叉核验','核验工作已补充登记，明天恢复常规招聘流程，不把资料差异直接当作失信结论。',{ap:1,delay:1,hint:'占时 30分钟；次日恢复招聘'},{trust:1}),
 O('要求 HR 补齐书面说明再推进','我会留存差异说明，明天继续推进常规流程。',{delay:1,hint:'次日恢复招聘；保留核验记录',evidence:true},{pressure:2}),
 O('终止本次招聘，说明依据','会按材料无法完成核验通知候选人，不添加未经证实的评价。',{withdraw:true,hint:'撤回关联 Offer'},{wellbeing:-1})]);
 add('headcount-freeze','HC 突然冻结','recruit','昨天还催你把人招齐，今天预算口径就变了。这份 Offer 的编制审批暂时冻结。你要保人，就得自己把业务必要性写清楚。',[
 O('整理项目缺口，申请本次招聘例外','本次例外申请已记录，恢复招聘流程；这不代表以后所有 HC 都获批。',{ap:2,hint:'占时 60分钟；解除本次冻结'},{trust:2}),
 O('接受复核，等到明天','我会协调下一次复核，候选人依然有权选择其他机会。',{delay:1,hint:'次日恢复招聘'},{pressure:3}),
 O('放弃本次名额','这份 Offer 已撤回，后续需要重新找人。',{withdraw:true,hint:'撤回关联 Offer'},{pressure:-2})]);
 add('intern-blocked','实习生卡了半天不敢问','member','我照着文档做了半天，还是不知道验收标准。昨天问了一句被说“自己想”，现在不敢再问了。能不能花一点时间把目标讲清楚？',[
 O('一起拆解任务，写下验收标准','这下知道先做什么了，我继续推进。',{ap:1,morale:8,burnout:-5,hint:'占时 30分钟；该成员士气 +8、倦怠 -5'}),
 O('先鼓励对方，把疑问集中成清单','好，我把卡点写清楚，再带着具体问题来。',{morale:3,hint:'该成员士气 +3'},{pressure:1}),
 O('让对方自己消化，不安排沟通','知道了，我再想想。',{morale:-7,burnout:5,hint:'该成员士气 -7、倦怠 +5'},{pressure:-1})]);
 add('intern-credit','实习生的成果被拿走了','member','汇报里的方案明明是我熬夜做的，最后署名却没有我。我不是一定要表扬，但如果做得好也不算我的，以后为什么还要认真做？',[
 O('核实贡献并在纪要中更正署名','谢谢你把贡献写清楚，我愿意继续把这件事做好。',{ap:1,morale:10,loyalty:5,evidence:true,hint:'占时 30分钟；士气 +10、忠诚 +5'}),
 O('私下肯定，先不调整署名','谢谢你认可，不过我还是希望以后记录能公平一点。',{morale:2,hint:'该成员士气 +2'}),
 O('告诉对方先别计较这些','明白了，原来认真做和随便做，最后都一样。',{morale:-10,loyalty:-5,hint:'该成员士气 -10、忠诚 -5'},{trust:1})]);
 add('intern-burnout','实习生提出撑不住了','member','这几天一直在补需求，晚上回去还要看消息。我现在打开电脑就发懵。能不能先帮我理一下优先级？我不想一边硬撑一边把事情做坏。',[
 O('花时间重排任务，提供支持','谢谢，至少现在知道哪些事情可以不用同时扛着了。',{ap:1,burnout:-12,morale:5,hint:'占时 30分钟；倦怠 -12、士气 +5'}),
 O('先听完对方的困难','能说出来好一点了，希望下一次任务安排也能考虑这些。',{burnout:-3,hint:'该成员倦怠 -3'},{wellbeing:-1}),
 O('要求克服一下，继续保持投入','好，我再撑一下。',{burnout:10,morale:-6,hint:'该成员倦怠 +10、士气 -6'},{pressure:-1})]);
 add('dev-ambiguity','研发说需求没法验收','project','同一个按钮，文档里有两套行为。你不确认，我们做哪套都可能被打回来。今天必须把验收口径定下来，别等做完了再说“不是这个意思”。',[
 O('现场逐条确认并补齐验收记录','按这次确认的口径继续，变更另行记录。',{ap:1,evidence:true,hint:'占时 30分钟；保留验收口径'},{trust:2,pressure:-2}),
 O('给项目多一天做专项评审','本项目的内部交付期限延后一天，上级阶段考核期限不自动变化。',{extend:1,hint:'该项目交付期限 +1 天；阶段考核不变'},{pressure:2}),
 O('维持当前口径，由自己承担解释','好，我们按现有文档做，后面的解释请你跟进。',{}, {pressure:5,wellbeing:-2})]);
 add('dev-dependency','依赖方临时改了接口','project','昨天确认的字段今天全改了，对方说这是统一规范，没空兼容我们。现有排期没留这段沟通时间，你得决定怎么处理。',[
 O('召集双方确认适配边界','边界已经写清楚，按确认后的接口继续推进。',{ap:2,evidence:true,hint:'占时 60分钟；保留依赖确认记录'},{trust:2,pressure:-2}),
 O('延后本项目一天协调适配','内部交付期限延后一天，上级阶段考核仍按原要求执行。',{extend:1,hint:'该项目交付期限 +1 天；阶段考核不变'},{pressure:3}),
 O('由自己持续跟进，保留原期限','那就请你盯紧依赖，别到了验收时才来找我们。',{}, {pressure:6,wellbeing:-3})]);
 add('dev-review','上线前的风险评审','project','回归测试里还有边界问题没说清楚。现在不是签个字就当没发生，出了问题大家都会翻会议记录。请确认这次评审怎么推进。',[
 O('投入时间逐项复核风险','风险清单已记录，继续按原排期推进，不代表自动通过验收。',{ap:1,evidence:true,hint:'占时 30分钟；保留风险清单'},{trust:2,pressure:-1}),
 O('增加一天内部评审时间','内部交付期限后移一天，阶段考核不会随之顺延。',{extend:1,hint:'该项目交付期限 +1 天；阶段考核不变'},{trust:-1}),
 O('签署已知风险说明，保留排期','已记录你的确认，后续解释需要你负责。',{evidence:true},{pressure:5,wellbeing:-2})]);
 add('ops-conversion','用户到了，付费却没跟上','product','访问量看着挺热闹，支付漏斗却在掉人。再只汇报新增用户，下次复盘就得解释为什么账上没有钱。我们想做一次小范围付费引导实验。',[
 O('投入 ¥300 做付费引导实验','实验开始，三天内观察付费转化变化，再决定是否长期投入。',{cash:300,conversion:1,hint:'现金 -¥300；该产品转化率 +1 个百分点，含今天共 3 天'}),
 O('自己拆解漏斗并调整文案','先用较小改动验证问题，三天后恢复常规策略。',{ap:1,conversion:.4,hint:'占时 30分钟；转化率 +0.4 个百分点，共 3 天'}),
 O('保留当前策略，记录问题','本次不改付费策略，复盘时继续解释当前转化表现。',{}, {pressure:3})]);
 add('ops-payment','支付链路出现异常反馈','product','客服集中收到支付卡住的反馈。我们还没确认影响范围，需要马上安排排查；如果只压着不处理，接下来的付费转化会受影响。',[
 O('投入 ¥200 开通应急排查支持','支持已到位，本次异常已处理，付费策略保持原状。',{cash:200,hint:'现金 -¥200；本次不损失转化率'},{pressure:-1}),
 O('亲自协同排查并跟进验证','问题已处理，继续按原有付费策略运行。',{ap:2,hint:'占时 60分钟；本次不损失转化率'},{pressure:1}),
 O('暂不处理，接受短期损失','未处理的问题会影响接下来三天的付费表现，随后恢复基线。',{conversion:-.8,hint:'转化率 -0.8 个百分点，含今天共 3 天'},{pressure:4})]);
 add('ops-promotion','运营临时争取到一个曝光位','product','首页有个空档，但今天就得决定。不是免费午餐，落地页和付费引导都得有人跟。不接也没关系，这个机会不会一直等我们。',[
 O('投入 ¥250 配套制作转化素材','素材已安排，三天内使用这组付费引导。',{cash:250,conversion:.8,hint:'现金 -¥250；转化率 +0.8 个百分点，共 3 天'}),
 O('自己调整素材，小范围承接','先用轻量版本承接，三天后回到常规策略。',{ap:1,conversion:.3,hint:'占时 30分钟；转化率 +0.3 个百分点，共 3 天'}),
 O('放弃这次机会','收到，这次资源交给其他产品。',{}, {wellbeing:1})]);
 add('weekly-review','周复盘突然提前了','weekly','复盘提前，现在就开。别只给我看完成了多少张需求单，把结果、问题和下一步说清楚。数据不好可以解释，拿漂亮话糊弄过去，下一周还得还。',[
 O('用实际记录说明进展与问题','这份记录留下，下次按同一口径回看。',{ap:1,evidence:true,hint:'占时 30分钟；保留本周复盘记录'},{trust:3,pressure:-2}),
 O('说明当前不足，不作未经验证的承诺','可以，但下次要有具体进展。',{}, {trust:-1,wellbeing:2}),
 O('把问题揽下，保证下周让大家满意','我记住这句话了，希望你下次不要又换个说法。',{}, {trust:1,pressure:5,wellbeing:-3})]);
 // Good news has an unconditional, saved receipt. Choices only add optional follow-up.
 function good(id,title,kind,line,base,options){add(id,title,kind,line,options);Object.assign(catalog.at(-1),{positive:true,base});}
 good('good-intern','这个问题，我自己解决了','member','你上次教我的方法真有用。我按那个思路查了一遍，终于找到问题了！想先跟你说一声，谢谢你那天愿意听我讲。',{wellbeing:3},[
 O('太好了！跟我讲讲你是怎么找到的','我把过程整理一下，以后遇到类似的问题就知道怎么查了。',{ap:1,morale:8,loyalty:3,hint:'占时 30分钟；士气 +8、忠诚 +3'}),
 O('干得不错，记得把这个经验留下来','好，我写下来，也给其他同学看看。',{morale:4,hint:'该成员士气 +4'}),
 O('收到好消息了！我忙完再找你聊','好，你先忙。我接着把手头的事做好。',{}, {wellbeing:1})]);
 good('good-user','用户特意来道谢','product','有位用户给我们写了一段话，说这个产品帮他省下了不少时间，还说“终于能早点下班了”。我看完挺开心的，想让你也看看。',{wellbeing:4},[
 O('帮我约一下，我想听听他怎么用的','好，我来约。也能顺便看看其他用户是不是有同样的需要。',{ap:1,conversion:.3,hint:'占时 30分钟；该产品转化率 +0.3 个百分点，共 3 天'}),
 O('把这段话发给大家吧','已经转给大家了，让做这个产品的人都开心一下。',{}, {pressure:-2}),
 O('谢谢你转给我，这一天值了','是啊，忙了这么久，看到有人真的用得上，挺好的。',{}, {wellbeing:2})]);
 good('good-reuse','这次不用从头做了','project','找到一个能复用的组件，刚验证过，能满足这次的要求。少了不少来回协调的事，你今天也能腾出点时间了。',{ap:1},[
 O('我再花点时间把边界情况确认一下','好，我们一起过一遍，省下时间也别漏了检查。',{ap:1,evidence:true,hint:'占时 30分钟；留下复核记录'},{trust:2}),
 O('太好了，按原计划稳稳推进','没问题，有新情况我再找你。',{}, {pressure:-3}),
 O('辛苦了，这个发现帮了大忙','哈哈，能少折腾一点，大家都高兴。',{}, {wellbeing:2})]);
 good('good-shield','临时需求，我帮你挡了','project','刚才有人想往你的项目里加东西，我让他先排到后面了。你按已经确认的范围做就行，不用再开一轮会解释。',{pressure:-4},[
 O('谢谢，我把这次确认记下来','可以，写清楚就照着做。后面有变化我会提前告诉你。',{evidence:true},{trust:1}),
 O('那我就专心把眼前的事情做好','嗯，不用每件事都同时接着。',{}, {wellbeing:2}),
 O('也跟大家说一声，让他们放心','好，别让大家一听到新需求就紧张。',{}, {pressure:-1})]);
 good('good-budget','这笔预算批下来了','general','有个好消息，给你们争取的三百块专项预算批了，已经到账。钱不算多，你看眼下哪里最需要，就先用在哪里。',{cash:300},[
 O('收到，我会用在最需要的地方','行，后面记得说一下用了多少、做了什么。',{evidence:true},{trust:1}),
 O('先留着，等有明确需要再花','也行，不用为了花预算临时找事做。',{}, {wellbeing:2}),
 O('谢谢，这下手头能宽松一点了','嗯，先把事情做好，有实际缺口再跟我说。',{}, {pressure:-2})]);
 good('good-team','这次不用你一个人准备','member','你最近挺忙的，这次的数据我已经整理好了，其他同学也帮忙看过。你不用从头做了，最后过一眼就行。',{pressure:-3},[
 O('谢谢大家，我现在一起过一遍','好，有不清楚的地方我们一起补。',{ap:1,morale:6,loyalty:3,hint:'占时 30分钟；该成员士气 +6、忠诚 +3'}),
 O('帮大忙了，我会记上大家的贡献','那就好，大家也希望自己的付出能被看见。',{morale:4,evidence:true,hint:'该成员士气 +4'}),
 O('收到，等我忙完就看','好，文件都放好了，你需要的时候直接用。',{}, {wellbeing:2})]);
 const pending=p=>!p.orgEmployee&&!p.competitionTeamId&&!p.offer?.onboarding&&p.offer&&['已发Offer','议价中','待入职'].includes(p.state);
 function targets(c,people,e){
  if(e.kind==='general')return (c.leadershipCalls?.records||[]).some(r=>r.eventId===e.id)?[]:[{id:'team-budget',name:'团队预算'}];
  if(e.kind==='recruit')return people.filter(p=>pending(p)&&!p.offer.workplaceSeen);
  if(e.kind==='member')return people.filter(p=>p.state==='已入职'&&!p.orgEmployee&&!p.competitionTeamId&&p.mindset);
  if(e.kind==='project')return (c.projects||[]).filter(p=>!p.settled);
  if(e.kind==='product')return root.ProductRevenue?.products(c)||[];
  return c.day>=5&&c.day%5===0?[{id:'weekly',name:'本周工作'}]:[];
 }
 function eligible(c,people=[],e){return targets(c,people,e).length>0;}
 function prepare(c,people,e){const pool=targets(c,people,e),t=pool[(c.leadershipCalls.seq-1)%pool.length];
  const role=e.id==='good-shield'?'boss':e.kind==='recruit'?'hr':e.kind==='project'?'rd':e.kind==='product'?'growth':'boss';
  const fallback={hr:{name:'林悦',title:'HRBP',portraitId:110},rd:{name:'秦锋',title:'技术负责人',portraitId:111},growth:{name:'许知行',title:'增长运营负责人',portraitId:113},boss:{name:'周砚',title:'直属上级',portraitId:116}};
  const person=e.kind==='member'?{name:t.name,title:'实习生 · 团队成员',portraitId:t.portraitId}:root.OrgChart?.resolve(c,people,'npc:'+role)||fallback[role];
  if(e.kind==='recruit'){t.offer.workplaceSeen=true;t.offer.callReviewUntil=c.day+1;}
  return {kind:e.kind,targetId:t.id,contextName:t.name,projectId:e.kind==='project'?t.id:null,projectName:e.kind==='project'?t.name:null,person,sender:role==='hr'?'hr':role==='rd'?'rd':'boss',category:{recruit:'招聘协调',member:'成员沟通',project:'研发会议',product:'运营会议',weekly:'周复盘',general:'团队支持'}[e.kind]};
 }
 function resolve(c,people,r,o){const e=catalog.find(e=>e.id===r.eventId);let t;
  if(e.kind==='recruit')t=people.find(p=>p.id===r.targetId&&pending(p));
  else if(e.kind==='member')t=people.find(p=>p.id===r.targetId&&p.state==='已入职'&&p.mindset);
  else if(e.kind==='project')t=(c.projects||[]).find(p=>p.id===r.targetId&&!p.settled);
  else if(e.kind==='product')t=(root.ProductRevenue?.products(c)||[]).find(p=>p.id===r.targetId);
  else t={};
  // A stale target closes cleanly with no costs or stat changes, through the UI error path.
  if(!t)throw Error('关联对象已结束或离开，无法执行此选项；请关闭会议。');

  if((c.cash||0)<(o.cash||0))throw Error('现金不足，请选择其他处理方式。');
  if(o.ap&&root.WorkActivities&&!root.WorkActivities.completing){
    const actor=r.workDelegateId!=null?'talent:'+r.workDelegateId:'player';
    root.WorkActivities.start(c,'callWork',{callId:r.id,optionIndex:e.options.indexOf(o),duration:o.ap*30,actors:[actor],title:o.label});
    return [`已安排${actor==='player'?'本人':people[r.workDelegateId]?.name}执行，需 ${o.ap*30} 分钟专注时间；完成后生效。`];
  }
  const lines=[];if(o.cash){c.cash-=o.cash;lines.push(`现金 -¥${o.cash}`);}
  if(e.kind==='recruit'){delete t.offer.callReviewUntil;if(o.withdraw){t.state='已撤回';delete t.offer;lines.push('已撤回该候选人的 Offer');}else{if(o.delay){for(const k of ['replyDay','joinDay','expires'])if(t.offer[k]!=null)t.offer[k]=Math.max(t.offer[k],c.day+o.delay);}lines.push(o.delay?'次日起继续正常招聘流程':'审批等待解除，继续正常招聘流程');}}
  if(o.extend){t.dueDay+=o.extend;lines.push(`本项目交付期限改为第 ${t.dueDay} 日；阶段考核不变`);}
  for(const [key,label] of [['morale','士气'],['loyalty','忠诚'],['burnout','倦怠']])if(o[key]){const before=t.mindset[key];t.mindset[key]=Math.max(0,Math.min(100,before+o[key]));const d=t.mindset[key]-before;lines.push(`${t.name}${label} ${d>=0?'+':''}${d}`);}
  if(o.conversion){t.workplaceEffects??=[];t.workplaceEffects=t.workplaceEffects.filter(x=>x.untilDay>=c.day);t.workplaceEffects.push({callId:r.id,conversion:o.conversion,untilDay:c.day+2});root.ProductRevenue.release(c,t);lines.push(`该产品转化率 ${o.conversion>0?'+':''}${o.conversion} 个百分点，至第 ${c.day+2} 日结束（最终转化率限制在 0.5%–10%）`);}
  return lines;
 }
 root.WorkplaceEvents={catalog,eligible,prepare,resolve};root.LeadershipCalls.catalog.push(...catalog);
 if(typeof module!=='undefined')module.exports=root.WorkplaceEvents;
})(typeof window!=='undefined'?window:globalThis);
