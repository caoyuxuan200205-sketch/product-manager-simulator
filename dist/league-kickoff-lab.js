/* Isolated developer surface. Uses production modules, sessionStorage only. */
(function(root){
 'use strict';
 const KEY='pm-league-kickoff-lab-v1',VERSION=1,M=root.LeagueMatchday,G=root.CareerCombat;
 const R=root.CombatLabRoster;R.install();
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let events=[],toastTimer,lastFrame=0,lastSave=0,lastStatus='',lastPage='',lastAuto=0,lastBattle=null;
 const c=()=>root.state.career,clock=()=>root.Career.clock(c()),meeting=()=>document.getElementById('lab-meeting');
 function add(text){events.unshift({day:c().day,time:root.Career.clockLabel(c()),text});events=events.slice(0,40);}
 function save(){
  root.Tasks.sync(c(),root.people,root.state);
  try{sessionStorage.setItem(KEY,JSON.stringify({version:VERSION,state:root.state,people:root.people,events}));}catch(e){root.toast('验证场景无法保存：'+e.message);}
 }
 root.persistCareer=save;
 root.toast=text=>{const el=document.getElementById('toast');el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2800);};
 function fresh(minute=898,running=false){
  root.CombatUI.stop();meeting().close();root.people=root.InternPool.buildTalentPool();
  root.people.slice(0,2).forEach((p,i)=>{const id=['packaging_master','overachiever'][i];p.state='已入职';p.offer={salary:150};p.joinedDay=1;p.archetypeId=id;p.archetype={...p.archetype,id,realAbilities:{...root.InternPool.ARCHETYPES[id].realAbilities}};});
  const career=root.Career.init(root.people);root.state={career,page:'office',lastGamePage:'office',combatPrepare:true,combatLeague:true};
  career.company.name='比赛日验证队';career.player.name='验证队长';career.taskProgress.unlocks.hackathon=true;career.labGrowthVersion=2;
  G.ensure(career);root.Tasks.sync(career,root.people,root.state);root.Career.next(career,root.people);G.ensure(career).draft.members=root.people.slice(0,2).map(p=>'talent:'+p.id);
  Object.assign(root.Career.clock(career),{minute,paused:!running,speed:1});events=[];lastAuto=0;lastBattle=null;lastStatus='';add('独立场景已准备：第 2 工作日，15:00 联赛开赛。');save();root.render();
 }
 function values(){const p=M.peek(c()),m=G.active(c());return {p,m,count:Object.keys(c().league.matchdays.autoOpened).length,notices:c().spine.messages.filter(m=>m.leagueMatch).length};}
 function diagnostics(){
  const {p,m,count,notices}=values();return `<dl class="lab-status"><div><dt>当前轮次 / 对手</dt><dd>${p?'第 '+p.round+' 轮 · '+esc(p.opponent.name):'赛季完成'}</dd></div><div><dt>开赛时刻</dt><dd>${p?'第 '+p.day+' 工作日 '+M.time(c()):'—'}</dd></div><div><dt>是否已到开赛时间</dt><dd class="${p?.ready?'lab-ok':'lab-pending'}">${p?.ready?'已到时间':'尚未到点'}</dd></div><div><dt>自动弹出次数</dt><dd data-lab-value="auto-count">${count}</dd></div><div><dt>本轮已自动展示</dt><dd>${p?.autoOpened?'是，关闭/刷新不重复':'否，等待到点'}</dd></div><div><dt>比赛通知数量</dt><dd>${notices}</dd></div><div><dt>真实战斗状态</dt><dd>${m?({live:'比赛进行中',done:'已结算',abandoned:'已退赛'}[m.phase]||m.phase):'未创建，等待确认阵容'}</dd></div><div><dt>本轮比赛已结算</dt><dd>${c().league.rounds[Math.max(0,c().league.currentRound-1)].filter(f=>f.status==='played').length} / 8 场</dd></div><div><dt>体验资金</dt><dd>¥${c().cash}</dd></div></dl>`;
 }
 function scheduleHTML(){const round=Math.min(30,Math.max(1,root.state.leagueRound||M.peek(c())?.round||1));return `<details class="lab-panel lab-messages" ${root.state.labScheduleOpen?'open':''}><summary>查看真实赛程 · 第 ${round} 轮</summary>${root.League.fixtures(c(),round).map(f=>`<p>${esc(root.League.club(c(),f.home).name)} VS ${esc(root.League.club(c(),f.away).name)} · ${f.status==='played'?(f.scoringVersion===3?'伤害 ':f.scoringVersion===2?'击倒数 ':'旧制比分 ')+f.homeScore+'–'+f.awayScore+(root.League.fixtureWinner(f)?' · '+esc(root.League.club(c(),root.League.fixtureWinner(f)).name)+' 胜':' · 旧制平局'):'第 '+f.scheduledDay+' 工作日 '+M.time(c())}</p>`).join('')}</details>`;}
 function rosterPage(){
  const {current,rows}=R.draft(c(),root.people),S=root.CombatSchools,C=root.CombatCatalog,groups=['玩家','实习生','固定同事','联赛成员'];
  const options=selected=>groups.map(group=>'<optgroup label="'+group+'">'+rows.filter(r=>r.group===group).map(r=>'<option value="'+r.ref+'" '+(selected===r.ref?'selected':'')+'>'+esc(r.name+' · '+r.ref)+'</option>').join('')+'</optgroup>').join('');
  const slot=(side,i)=>{const config=current[side][i],row=rows.find(r=>r.ref===config?.ref),pool=row&&R.pool(row,config),skills=row&&(config.skills||pool.initial),id=side+':'+i;
   return `<article class="lab-roster-card" data-lab-card="${id}"><header><strong>${i+1} 号位</strong><span>${row?esc(row.group):'空位'}</span></header><label>人物<select data-lab-person="${id}" aria-label="${side==='ally'?'我方':'对方'}${i+1}号人物"><option value="">空位 · 不出场</option>${options(config?.ref)}</select></label>`+(row?`<label>战斗系别<select data-lab-school="${id}">${S.ids.map(s=>'<option value="'+s+'" '+(pool.school===s?'selected':'')+'>'+esc(S.schools[s].name)+'</option>').join('')}</select></label><p class="lab-roster-stats">产品 ${row.abilities.product} · AI ${row.abilities.ai} · 数据 ${row.abilities.data} · 执行 ${row.abilities.execution}</p><div class="lab-roster-skills">${skills.map((skill,n)=>`<label>${n===0?'固定普攻':'技能 '+n}<select data-lab-skill="${id}:${n}" ${n===0?'disabled':''} aria-label="${side==='ally'?'我方':'对方'}${i+1}号技能${n}">${(n===0?['strike']:pool.skills.filter(s=>s!=='strike')).map(s=>'<option value="'+s+'" '+(s===skill?'selected':'')+'>'+esc(C.skills[s].name)+' · '+C.skills[s].manaCost+'蓝</option>').join('')}</select></label>`).join('')}</div><details><summary>查看携带技能效果</summary>${skills.map(s=>'<p><b>'+esc(C.skills[s].name)+'</b>：'+esc(C.skills[s].desc)+'</p>').join('')}</details>`:'<p class="lab-note">可选择任意角色，不受入职或阵营限制。</p>')+'</article>';};
  return `<div class="lab-roster-shell"><header class="lab-header"><div><span class="lab-eyebrow">COMBAT SANDBOX</span><h1>自由选人对战</h1><p>全部 ${rows.length} 人可选 · 双方各 1—3 人 · 支持同人对战 · 本系技能全部开放</p></div><button data-lab="roster-back">返回测试面板</button></header><div class="lab-roster-controls"><label>筛选人物<input type="search" data-lab-search placeholder="输入姓名或人物编号" aria-label="筛选人物"></label><label>双方等级<input type="number" data-lab-level min="1" max="50" value="${current.level}" aria-label="双方测试等级"></label><span>仅修改测试快照，不改变人物成长或正式存档。</span></div><main class="lab-roster-teams">${['ally','enemy'].map(side=>`<section class="lab-roster-team"><h2>${side==='ally'?'我方 · 手动 / 自动':'对方 · 自动'}</h2><div class="lab-roster-list">${[0,1,2].map(i=>slot(side,i)).join('')}</div></section>`).join('')}</main><footer class="lab-roster-footer"><span>自由测试不推进联赛，不发放奖金或经验。双方技能不能重复，普攻固定。</span><div>${G.active(c())?.kind==='sandbox'&&G.busy(c())?'<button data-lab="resume-roster-battle">继续当前测试</button>':''}<button class="lab-primary" data-lab="start-roster">${G.active(c())?.kind==='sandbox'&&G.busy(c())?'重新开始测试':'开始自由对战'}</button></div></footer></div>`;
 }
 function decorateSandbox(){
  const m=G.active(c()),surface=root.CombatUI.surface();if(m?.kind!=='sandbox'||!surface)return;
  const title=surface.querySelector('.battle-title h1');if(title)title.textContent='自由对战测试';
  const prepare=surface.querySelector('[data-cb="prepare"]');if(prepare)prepare.textContent='重新选人';
  const result=surface.querySelector('.cb-result-sheet');if(result){result.querySelector('.cb-result-hero p').textContent='自由测试结束 · 不发放奖金或经验';for(const el of result.querySelectorAll('.cb-result-rewards,.cb-result-members-heading,.cb-result-grid'))el.style.display='none';result.querySelector('.cb-result-actions small').textContent='测试战报已保存';result.querySelector('[data-cb="exit"]').textContent='返回选人 →';}
 }
 function home(){const busy=G.busy(c());return `<div class="lab-shell"><header class="lab-header"><div><span class="lab-eyebrow">LEAGUE KICKOFF / LIVE CHECK</span><h1>联赛 15:00 自动开赛验证</h1><p>直接运行正式时钟、比赛日、备战与战斗模块。战斗内点击“返回游戏”回到此面板。</p></div><span class="lab-tag">独立体验存档 · 不读取正式存档</span></header><div class="lab-grid"><section class="lab-main"><article class="lab-panel lab-clock-panel"><div class="lab-clock"><small>游戏内时钟 · 第 ${c().day} 个工作日</small><strong id="lab-clock">${root.Career.clockLabel(c())}</strong><small id="lab-clock-state">${clock().paused?'已暂停':'正在推进'} · ${clock().speed}×</small></div><div class="lab-clock-meta"><span>本轮开赛时间</span><b>15:00</b><span>到点暂停日常，自动打开备战</span></div></article><article class="lab-panel"><h2>选择验证场景</h2><div class="lab-cases"><button class="lab-primary" data-lab="automatic">一键验证自动弹出</button><button data-lab="meeting">验证会议结束后补弹</button><button data-lab="late-load">验证过点加载补弹</button><button data-lab="reset">重置场景</button></div><p class="lab-note">一键验证会新建场景，从 14:55 推进，约 3 秒后自动进入真实备战页。会议场景会停在 15:00，结束会议后才弹出。</p></article><article class="lab-panel"><h2>手动控制</h2><div class="lab-tools"><button data-lab="jump" ${busy?'disabled':''}>跳到 14:59</button><button data-lab="step" ${busy?'disabled':''}>推进 1 分钟</button><button data-lab="pause" ${busy?'disabled':''}>${clock().paused?'继续时间':'暂停时间'}</button><button data-lab="speed" ${busy?'disabled':''}>切换 ${clock().speed===1?'2':'1'}×</button><button data-lab="prepare">查看真实备战</button><button data-lab="league">查看联赛界面</button><button data-lab="early" ${busy?'disabled':''}>验证提前开赛拦截</button><button data-lab="reload">保存并刷新</button></div><div id="lab-feedback" class="lab-inline-message">${pMessage()}</div></article><div class="lab-matchcard">${root.LeagueMatchdayUI.card(c())}</div>${scheduleHTML()}<article class="lab-panel lab-guide"><h2>建议这样验证</h2><ol><li>点“一键验证自动弹出”，观察 15:00 无需点击就进入备战。</li><li>确认阵容可继续完整战斗，蓝量和状态图标与正式版一致。</li><li>退出备战后刷新，本轮不会重复自动弹出；可手动继续。</li><li>用“会议结束后补弹”检查会议期间不抢界面。</li></ol></article></section><aside class="lab-aside"><article class="lab-panel"><h2>实时验证状态</h2><div id="lab-diagnostics">${diagnostics()}</div></article><article class="lab-panel"><h2>本次事件记录</h2><ol id="lab-log" class="lab-log">${logHTML()}</ol></article></aside></div><footer class="lab-footer"><span>场景保存在当前标签页的独立 sessionStorage，重置只影响此页。</span><a href="index.html" target="_blank" rel="noopener">打开正式游戏 →</a></footer></div>`;}
 function pMessage(){const p=M.peek(c());return p?.autoOpened?'本轮已自动展示。现在关闭或刷新不会再次自动弹出。':p?.ready?'已到开赛时间，等待可操作界面。':'可提前查看阵容；15:00 前正式开赛会被拦截。';}
 function logHTML(){return events.map(e=>`<li><time>第 ${e.day} 工作日 ${esc(e.time)}</time>${esc(e.text)}</li>`).join('');}
 root.render=()=>{
  const count=values().count;if(count>lastAuto){add('到点自动进入正式备战，工作时钟已暂停。');lastAuto=count;}
  const m=G.active(c());if(m?.id!==lastBattle&&m){lastBattle=m.id;add('已确认阵容，创建'+(m.kind==='sandbox'?'自由测试':'正式')+'战斗：'+m.id);}
  if(root.state.page==='combat'){document.getElementById('lab-root').innerHTML=root.CombatUI.page();root.CombatUI.mount();decorateSandbox();}
  else if(root.state.page==='hackathon'){root.CombatUI.stop();document.getElementById('lab-root').innerHTML='<div class="lab-league-shell"><header><strong>独立验证 · 正式联赛数据</strong><button data-lab="league-back">返回验证面板</button></header><main class="lab-league-content">'+root.LeagueUI.page(c(),root.state.hackView||'league-table')+'</main></div>';}
  else{if(lastPage==='combat')add('返回独立验证面板；可检查刷新防重复。');if(root.state.page==='hackathon')root.state.labScheduleOpen=true;root.state.page='office';root.CombatUI.stop();document.getElementById('lab-root').innerHTML=home();}
  if(root.state.page==='office'){if(root.state.labView==='roster'){document.getElementById('lab-root').innerHTML=rosterPage();filterRoster(root.state.labRosterQuery||'');}else document.querySelector('.lab-header')?.insertAdjacentHTML('beforeend','<button class="lab-primary" data-lab="roster">自由选人对战 →</button>');}
  lastPage=root.state.page;root.LeagueMatchdayUI.mount();save();
 };
 function refresh(){if(root.state.page!=='office'||root.state.labView==='roster')return;const stamp=JSON.stringify([Math.floor(clock().minute),clock().paused,clock().speed,values().count,values().m?.phase]);if(stamp===lastStatus)return;lastStatus=stamp;document.getElementById('lab-clock').textContent=root.Career.clockLabel(c());document.getElementById('lab-clock-state').textContent=(clock().paused?'已暂停':'正在推进')+' · '+clock().speed+'×';document.getElementById('lab-diagnostics').innerHTML=diagnostics();document.getElementById('lab-log').innerHTML=logHTML();document.getElementById('lab-feedback').textContent=pMessage();const pause=document.querySelector('[data-lab="pause"]');if(pause)pause.textContent=clock().paused?'继续时间':'暂停时间';}
 document.addEventListener('click',event=>{const button=event.target.closest('[data-lab]');if(!button||button.disabled)return;try{
  switch(button.dataset.lab){
   case 'roster':clock().paused=true;root.state.labView='roster';root.render();return;
   case 'roster-back':root.state.labView=null;lastStatus='';root.render();return;
   case 'start-roster':root.CombatUI.stop();R.start(c(),root.people);root.state.page='combat';root.state.combatPrepare=false;root.state.combatLeague=false;root.render();return;
   case 'resume-roster-battle':root.state.page='combat';root.state.combatPrepare=false;root.render();return;
   case 'league-back':root.state.page='office';root.render();return;
   case 'reset':fresh();return;
   case 'automatic':fresh(895,true);add('开始正常时间推进，等待 15:00 自动进入。');break;
   case 'meeting':fresh(899.99,true);root.Career.clockTick(c(),1000);add('15:00 到达，当前会议阻止弹出。');meeting().showModal();break;
   case 'end-meeting':meeting().close();add('会议结束，等待正式模块自动进入备战。');break;
   case 'late-load':fresh(905,false);add('以 15:05 保存并重新加载，检查补弹。');save();location.reload();return;
   case 'jump':clock().minute=899;clock().paused=true;add('已跳到 14:59，仍使用当前轮次的防重记录。');break;
   case 'step':clock().paused=false;root.Career.clockTick(c(),60000/(90*clock().speed));clock().paused=true;add('通过正式时钟推进 1 分钟，开赛边界保持生效。');break;
   case 'pause':root.Career.clockToggle(c());add(clock().paused?'暂停时间。':'继续时间。');break;
   case 'speed':root.Career.clockSpeed(c());add('游戏时钟切换为 '+clock().speed+'×。');break;
   case 'league':root.state.page='hackathon';root.state.hackView='league-overview';root.render();return;
   case 'prepare':root.CombatUI.open(true);return;
   case 'early':try{G.start(c(),root.people,{league:true});add('已满足开赛条件，创建正式比赛。');root.CombatUI.open(true);return;}catch(e){add('开赛校验：'+e.message);root.toast(e.message);}break;
   case 'reload':add('保存当前场景并刷新。');save();location.reload();return;
  }
  if(root.state.page==='office'){root.render();refresh();}save();
 }catch(e){root.toast(e.message);}});
 document.addEventListener('click',event=>{const b=event.target.closest('[data-action]');if(!b||root.state.page!=='hackathon')return;const action=b.dataset.action;if(action==='hack-view'){root.state.hackView=b.dataset.view||'competitions';root.render();return;}if(root.LeagueUI.handleAction(action,b.dataset)){save();root.render();}});
 function filterRoster(query){
  root.state.labRosterQuery=query;const input=document.querySelector('[data-lab-search]');if(input)input.value=query;
  const term=query.trim().toLowerCase();for(const select of document.querySelectorAll('[data-lab-person]'))for(const option of select.options)option.hidden=!!option.value&&option.value!==select.value&&!option.textContent.toLowerCase().includes(term);
 }
 document.addEventListener('input',event=>{if(event.target.matches('[data-lab-search]'))filterRoster(event.target.value);});
 document.addEventListener('change',event=>{
  const el=event.target;if(!el.matches('[data-lab-person],[data-lab-school],[data-lab-skill],[data-lab-level]'))return;
  try{const {current,rows}=R.draft(c(),root.people);
   if(el.matches('[data-lab-level]')){const level=Number(el.value);if(!Number.isInteger(level)||level<1||level>50)throw Error('请输入 1—50 的整数等级。');current.level=level;}
   else{const tag=el.dataset.labPerson||el.dataset.labSchool||el.dataset.labSkill,[side,rawIndex,rawSkill]=tag.split(':'),index=Number(rawIndex);
    if(el.matches('[data-lab-person]'))current[side][index]=el.value?{ref:el.value}:null;
    else{const slot=current[side][index],row=rows.find(r=>r.ref===slot.ref);
     if(el.matches('[data-lab-school]')){slot.school=el.value;delete slot.skills;}
     else{const skills=[...(slot.skills||R.pool(row,slot).initial)],n=Number(rawSkill);if(skills.includes(el.value)&&skills[n]!==el.value)throw Error('四个携带技能不能重复。');skills[n]=el.value;slot.skills=skills;}
    }
   }
  }catch(e){root.toast(e.message);}root.render();
 });
 // The sandbox reuses the full-screen battle, then returns to its own roster editor.
 document.addEventListener('click',event=>{
  if(root.state.page!=='combat'||G.active(c())?.kind!=='sandbox')return;
  const b=event.composedPath().find(el=>el?.dataset?.cb);if(!b||!['prepare','exit','confirm-retire'].includes(b.dataset.cb))return;
  event.preventDefault();event.stopImmediatePropagation();if(b.dataset.cb==='confirm-retire')G.abandon(c());root.CombatUI.stop();clock().paused=true;root.state.page='office';root.state.labView='roster';root.render();
 },true);
 function frame(now){const elapsed=lastFrame?Math.min(100,now-lastFrame):0;lastFrame=now;if(!document.hidden&&root.state.page==='office'){
  if(!meeting().open&&!clock().paused&&elapsed>0)root.Career.clockTick(c(),elapsed);
  if(root.state.labView!=='roster')root.LeagueMatchdayUI.tick();refresh();if(now-lastSave>1000){lastSave=now;save();}
 }requestAnimationFrame(frame);}
 let restored;try{restored=JSON.parse(sessionStorage.getItem(KEY));}catch{}
 if(restored?.version===VERSION&&restored.state?.career&&Array.isArray(restored.people)){
  root.state=restored.state;root.people=restored.people;events=restored.events||[];lastAuto=Object.keys(c().league?.matchdays?.autoOpened||{}).length;lastBattle=c().combat?.active?.id||null;if(c().labGrowthVersion!==2){for(const p of root.people.slice(0,2)){const a=p.archetype.realAbilities,d=p.development;if(d&&Object.values(a).every(n=>n===70)&&Object.keys(a).some(k=>d.caps[k]<a[k]))for(const k of Object.keys(a))d.caps[k]=Math.max(d.caps[k],Math.min(99,a[k]+8));}c().labGrowthVersion=2;}M.sync(c());add('已恢复独立场景，正式存档未读取。');root.render();
 }else fresh();
 root.addEventListener('pagehide',save);
 root.KickoffLab={reset:fresh,status:()=>({time:root.Career.clockLabel(c()),paused:clock().paused,page:root.state.page,autoCount:values().count,fixture:M.peek(c())?.fixtureId,phase:G.active(c())?.phase||null}),storageKey:KEY};
 requestAnimationFrame(frame);
})(window);
