/* Leadership calls: career-owned schedule, one-shot decisions and written records. */
(function(root){
 'use strict';
 const option=(label,trust,pressure,wellbeing,reply,extra={})=>({label,trust,pressure,wellbeing,reply,...extra});
 const catalog=[
  {id:'deadline',title:'进度怎么还是这样？',needsProject:true,line:'我不想听你讲过程。我花钱请你来，不是请你每天给我解释为什么做不完。两天后我要看到这个项目交付。做不了，你自己想想这个位置该不该继续坐。',options:[
   option('拿出依赖清单，说明现有排期不变的理由',1,2,1,'行，把依据发出来。下次别让我追着你要。今天没有批准提前交付。',{evidence:true}),
   option('请领导确认优先级，约定另开范围评审',0,-3,2,'你倒是会把问题抛回来。可以，先把取舍写清楚，排期先按原计划。'),
   option('承诺两天内完成当前项目',3,8,-5,'这可是你自己说的。我记下了，到时候别又换一套说辞。',{promise:true})]},
  {id:'resources',title:'别总拿资源当借口',line:'有人有钱，谁不会做？我要的是解决问题的人，不是资源申请表的搬运工。你现在这点产出，还好意思跟我谈加人？',options:[
   option('列出已有投入与产出，请确认最重要的一项',2,2,0,'别给我堆表格。先把最重要的事讲明白，资源另议。',{evidence:true}),
   option('明确当前能力边界，记录本次未获资源',-1,-4,3,'你挺会保护自己。行，就按现有资源报计划。',{evidence:true}),
   option('不再申请资源，先把责任全接下来',2,7,-4,'早这么说不就完了？别让我再听到人不够。')]},
  {id:'comparison',title:'为什么别人能做到？',line:'隔壁组也是实习生，人家怎么就能做？别总觉得自己特殊。给你同样的位置，你交出来的东西却差一截，我凭什么一直替你兜着？',options:[
   option('对齐两组的范围与投入，要求同口径比较',1,2,1,'那就拿同口径的数据来，别只挑对自己有利的。',{evidence:true}),
   option('约对方交流做法，拒绝未经核实的追赶承诺',0,-2,2,'去学，别聊完又只带回来一堆客观原因。'),
   option('接受比较，表示愿意用更多加班证明自己',2,6,-5,'我要看到结果，不是听你表决心。')]},
  {id:'denial',title:'谁让你这么理解的？',needsProject:true,line:'我只是让你考虑一下，你就真的照着做？我随口一句话，你连判断能力都没有？别拿“领导说的”给自己开脱，最后交不了，责任还是你的。',options:[
   option('展示已有任务记录，并请对方书面确认新要求',2,2,1,'行，把现有记录发来。之后的变更先确认，别再各说各话。',{evidence:true}),
   option('先澄清差异，不立即承诺返工或更改排期',0,-2,2,'今天先对齐理解，改不改另说。'),
   option('认下全部责任，表示是自己理解能力有问题',1,8,-6,'知道问题在哪就改，别再占用大家时间。')]},
  {id:'public',title:'当着大家的面，说清楚',needsProject:true,line:'人都在，你别绕。你就说两天内能不能交。我最烦那种嘴上全是风险、关键时候一点担当都没有的人。你要不敢拍板，我找敢的人来。',options:[
   option('说明能确认的事实，不承诺未经验证的日期',1,3,2,'你倒是滴水不漏。把今天的结论发到会后记录。',{evidence:true}),
   option('要求先核实依赖，再作交付承诺',-1,-2,2,'给你一次确认的机会，别让我一直等。原排期暂不调整。'),
   option('当场保证两天内完成当前项目',4,9,-6,'大家都听到了。到时候别说我没给过你机会。',{promise:true})]},
  {id:'blame',title:'负责人到底负责什么？',line:'研发延期你没推动，运营没效果你没盯住。功劳你要有份，出问题就全是别人的？如果你只会转发消息，这个岗位换谁不是一样？',options:[
   option('列明自己的责任，同时记录其他环节的依赖',2,2,1,'可以，别写成甩锅清单。谁负责什么，一项项确认。',{evidence:true}),
   option('提出相关负责人共同复盘，拒绝单人兜底',-1,-3,3,'行，都拉过来。我倒要看看究竟卡在哪里。'),
   option('全部算在自己头上，请领导不要追问团队',2,8,-6,'你愿意担就担。但下次别再让我收拾残局。')]},
  {id:'promotion',title:'机会只给愿意扛事的人',line:'晋升的事我不是没考虑你。但你一谈额外工作就讲边界，我怎么替你争？机会摆在这儿，你还要我把承诺写下来？这么计较，格局也就到这儿了。',options:[
   option('请明确评价标准和复盘时间，不把口头暗示当承诺',1,2,2,'标准可以再谈，今天没有晋升审批结论。',{evidence:true}),
   option('表达成长意愿，但按现有职责推进工作',-1,-3,3,'行，那你就先把手头的事做扎实。'),
   option('接受没有期限的额外责任，相信之后会兑现',2,7,-5,'这才像个想往上走的人。先做，别总问什么时候。')]},
  {id:'late',title:'现在走，你觉得合适吗？',evening:true,line:'大家还在忙，你就惦记着下班？工资一天没少拿，关键时候倒算得清清楚楚。别跟我讲什么效率，我现在看到的就是你不愿意投入。',options:[
   option('汇报已完成事项，明确今晚没有确认的新任务',1,2,2,'把完成情况发我。以后别让我看不到你的工作。',{evidence:true}),
   option('说明今晚的安排，约定下一工作日同步',-1,-3,4,'行，明天带着进展来，别只来报到。'),
   option('留下继续待命，接受这次情绪施压',2,6,-5,'那就别急着走，先把状态拿出来。')]}
 ];
 const clamp=v=>Math.max(0,Math.min(100,v));
 const minute=c=>Number(c.officeClock?.minute)||540;
 function ensure(c){if(!c)return null;c.leadershipCalls??={version:1,seed:Math.floor(Math.random()*0xffffffff),seq:0,records:[],activeId:null,guide:{step:0,done:false},sound:true,lastDay:-10,firstDay:c.day+(minute(c)>990?1:0),firstMinute:minute(c)>990?600:minute(c)+60};return c.leadershipCalls;}
 function hash(seed,key){let n=seed>>>0;for(const ch of key)n=Math.imul(n^ch.charCodeAt(0),16777619)>>>0;return n;}
 function project(c){return (c.projects||[]).find(p=>!p.settled);}
 function person(c,people){const o=root.OrgChart?.ensure(c,people);const pos=o?.positions.player?.reportsToPositionId,ref=o?.appointments[pos]?.personRef;return root.OrgChart?.resolve(c,people,ref)||{name:'周砚',title:'直属上级',portraitId:116};}
 function record(c,id){return ensure(c).records.find(r=>r.id===id);}
 function active(c){const s=ensure(c);return record(c,s.activeId);}
 function log(c,r,text,read=false){const s=c.spine;if(!s)return;s.messages??=[];s.msgSeq??=0;let m=s.messages.find(m=>m.leadershipCallId===r.id);if(!m){m={id:++s.msgSeq,from:r.sender||'boss',day:c.day,kind:'broadcast',read:false,leadershipCallId:r.id,officeNotice:{day:c.day,minute:minute(c),shown:true}};s.messages.push(m);}m.callPerson=r.person;m.subject=`${r.category||'领导来电'} · ${r.title}`;m.text=`${r.person.name} · ${r.person.title}\n${text}${r.positive?'\n好消息：'+r.line+'\n已收到：'+r.baseReceipt:''}`;m.read=read;return m;}
 function apply(c,o){const s=c.spine,delta={};for(const k of ['trust','pressure','wellbeing']){const holder=k==='trust'?s.boss:s,b=holder[k];holder[k]=clamp(b+(o[k]||0));delta[k]=holder[k]-b;}s.boss.mood=s.boss.trust>=80?'赏识':s.boss.trust>=45?'认可':s.boss.trust>25?'观望':s.boss.trust>15?'不满':'动怒';return delta;}
 function describe(d){return Object.entries(d).filter(([,v])=>v).map(([k,v])=>`${{trust:'信任',pressure:'压力',wellbeing:'幸福感'}[k]} ${v>0?'+':''}${v}`).join(' · ')||'属性已达边界，本次无变化';}
 function invite(c,people,id){const s=ensure(c),e=catalog.find(e=>e.id===id);if(!e)throw Error('未知来电');if(s.activeId||s.records.some(r=>r.status==='deferred'))return null;if(e.needsProject&&!project(c))return null;if(e.workplace&&!root.WorkplaceEvents?.eligible(c,people,e))return null;
  const p=person(c,people),pr=project(c),r={id:++s.seq,eventId:e.id,title:e.title,line:e.line,person:{name:p.name,title:p.title||'直属上级',portraitId:p.portraitId},projectId:pr?.id||null,projectName:pr?.name||null,day:c.day,status:'incoming',dueDay:c.day+1};if(e.workplace)Object.assign(r,root.WorkplaceEvents.prepare(c,people,e));if(e.positive){r.positive=true;r.baseDelta=apply(c,e.base);r.baseEffects=[];if(e.base.cash){c.cash+=e.base.cash;r.baseEffects.push(`预算到账 +¥${e.base.cash}`);}r.baseReceipt=[...(Object.values(r.baseDelta).some(Boolean)?[describe(r.baseDelta)]:[]),...r.baseEffects].join('；')||'个人属性已到上限，好消息已留存';}s.records.push(r);s.activeId=r.id;s.lastDay=c.day;log(c,r,'视频来电等待处理。可以接听或稍后回拨；单次挂断不扣信任。'+(r.kind==='recruit'?'该候选人的招聘暂缓至次日；处理或逾期后继续常规流程。':''));return r;}
 function schedule(c){const s=ensure(c);if(s.schedule?.day===c.day)return s.schedule;const n=hash(s.seed,String(c.day));s.schedule={day:c.day,minute:s.seq===0&&c.day===s.firstDay?s.firstMinute:n%5===0?1025+n%40:600+n%390,enabled:s.seq===0||n%100<65};return s.schedule;}
 function tick(c,people){const s=ensure(c);if(c.day<s.firstDay||c.spine?.ended||c.onboarding?.status==='active')return null;if(s.activeId||s.records.some(r=>r.status==='deferred')||c.day-s.lastDay<2)return null;const slot=schedule(c);if(!slot.enabled||slot.used||minute(c)<slot.minute||minute(c)>1110)return null;
  const pool=catalog.filter(e=>(!e.workplace||root.WorkplaceEvents?.eligible(c,people,e))&&(!e.needsProject||project(c))&&(!e.evening||minute(c)>=1020)&&!s.records.slice(-3).some(r=>r.eventId===e.id));if(!pool.length)return null;slot.used=true;const recent=s.records.slice(-2),chance=recent.length===2&&recent.every(r=>!r.positive)?60:35,wantGood=hash(s.seed,`tone:${c.day}`)%100<chance,preferred=pool.filter(e=>!!e.positive===wantGood),pick=preferred.length?preferred:pool;return invite(c,people,pick[hash(s.seed,`event:${c.day}`)%pick.length].id);}
 function accept(c,id){const r=record(c,id);if(!r||!['incoming','deferred'].includes(r.status))return false;if(ensure(c).activeId&&ensure(c).activeId!==id)return false;r.status='meeting';ensure(c).activeId=id;return true;}
 function defer(c,id,decline=false){const r=record(c,id);if(!r||!['incoming','meeting'].includes(r.status))return false;r.status='deferred';r.declined=decline;ensure(c).activeId=null;log(c,r,`${decline?'已挂断':'已约定稍后回电'}。可在第 ${r.dueDay} 个工作日结束前回拨。${r.positive?'好消息已存成留言，基础收益已收到；不回拨也不扣分。':decline?'本次挂断不扣信任；逾期只关闭来电。':'若约定后一直未回，逾期压力 +2。'}${r.kind==='recruit'?'招聘暂缓至次日，逾期自动恢复常规流程。':''}`);return true;}
 function choose(c,id,index,people=root.people||[]){const r=record(c,id),e=catalog.find(e=>e.id===r?.eventId),o=e?.options[index];if(!r||r.status!=='meeting'||!Number.isInteger(index)||!o)throw Error('本次会议已处理或选项无效。');if(o.promise&&!(c.projects||[]).some(p=>p.id===r.projectId&&!p.settled))throw Error('关联项目已结束，请选择其他回应。');
  const effects=e.workplace?root.WorkplaceEvents.resolve(c,people,r,o):[];const delta=apply(c,o);r.result={index,label:o.label,reply:(c.workActivities?.items||[]).some(a=>a.kind==='callWork'&&a.callId===r.id)?'已记录这项安排，实际工作完成后同步结果。':o.reply,delta,day:c.day,evidence:!!o.evidence,effects};if(o.promise)r.promise={dueDay:c.day+2,status:'pending',projectId:r.projectId};r.status='resolved';const logged=log(c,r,`对方：${r.line}\n你的回应：${o.label}\n对方回复：${o.reply}\n实际变化：${describe(delta)}${effects.length?'\n'+effects.join('；'):''}${o.evidence?'\n已留下本次书面确认记录。':''}${r.promise?`\n承诺：第 ${r.promise.dueDay} 个工作日结束前完成「${r.projectName}」。兑现信任 +2；失约信任 -3、压力 +4。原项目排期不会自动改变。`:''}`,true);// 通话已在会议里完整看过，记录留档即可，不再作为新消息弹出
 if(logged&&c.office?.messageSession?.id===logged.id)delete c.office.messageSession;return r.result;}
 function close(c){ensure(c).activeId=null;}
 function daily(c){const s=ensure(c),lines=[];for(const r of s.records){if(['incoming','deferred','meeting'].includes(r.status)&&c.day>r.dueDay){const delta=!r.positive&&r.status==='deferred'&&!r.declined?apply(c,{pressure:2}):{trust:0,pressure:0,wellbeing:0};r.status='expired';if(s.activeId===r.id)s.activeId=null;const line=r.positive?`「${r.title}」已转为好消息留言，已收到的收益保留，不扣分。`:`来电「${r.title}」已过回拨期限。${describe(delta)}。`;log(c,r,line);lines.push(line);}
   if(r.promise?.status==='pending'&&c.day>r.promise.dueDay){const p=[...(c.projects||[]),...(c.projectHistory||[])].find(p=>p.id===r.promise.projectId),met=!!p?.settled&&(!p.finishDay||p.finishDay<=r.promise.dueDay);r.promise.status=met?'met':'missed';r.promise.delta=apply(c,met?{trust:2}:{trust:-3,pressure:4});const line=`会议承诺「${r.projectName}」${met?'已兑现':'未兑现'}：${describe(r.promise.delta)}。`;const m=c.spine.messages.find(m=>m.leadershipCallId===r.id);if(m){m.text+='\n'+line;m.read=false;}lines.push(line);}}
  return lines;}
 root.LeadershipCalls={catalog,ensure,record,active,schedule,invite,tick,accept,defer,choose,close,daily,describe};if(typeof module!=='undefined')module.exports=root.LeadershipCalls;
})(typeof window!=='undefined'?window:globalThis);
