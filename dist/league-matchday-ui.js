(function(root){
 'use strict';
 const M=root.LeagueMatchday,E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const button=(action,text,p,extra='')=>`<button type="button" data-matchday="${action}" data-fixture="${E(p.fixtureId)}" data-round="${p.round}" ${extra}>${text}</button>`;
 let observer,opening=false;
 function blocked(){
  const c=root.state?.career;
  return !c||root.officePreview||root.state.page!=='office'||root.document.hidden||root.state.messageWindowOpen||root.state.dayAdvance||root.state.recruitReveal||root.state.fullscreenPersonId!=null||c.activeMeeting||c.leadershipCalls?.activeId||root.OnboardingMeeting?.active?.()||root.OfficeMessages?.isOpen?.()||root.OfficeSocial?.isOpen?.()||root.OfficeDecor?.isOpen?.()||!!root.document.querySelector('dialog[open],.office-people-panel');
 }
 function tick(){
  const c=root.state?.career;if(opening||!c||!M.shouldOpen(c)||blocked()||!root.CombatUI)return false;
  const p=M.peek(c);if(!M.markAutoOpened(c,p.fixtureId))return false;
  opening=true;
  try{root.Career.clockPause(c);root.CombatUI.open(true);return true;}
  catch(e){delete c.league.matchdays.autoOpened[p.fixtureId];root.toast?.(e.message);return false;}
  finally{opening=false;}
 }
 function fitNotice(){
  const host=root.document.querySelector('.office-map-panel'),card=host?.querySelector(':scope>.lmd-notice'),toolbar=host?.querySelector('.office-toolbar'),clock=host?.querySelector('.office-map-footer');if(!card||!toolbar||!clock)return;
  const box=host.getBoundingClientRect(),scale=box.width/host.offsetWidth||1,cardBox=card.getBoundingClientRect(),clockTop=(clock.getBoundingClientRect().top-box.top)/scale;let top=(toolbar.getBoundingClientRect().bottom-box.top)/scale+8,available=clockTop-top-8;
  const tracker=root.document.querySelector('.task-office-tracker')?.getBoundingClientRect();
  const reserve=card.classList.contains('lmd-compact')?40:140;
  if(tracker&&tracker.left<cardBox.right&&tracker.right>cardBox.left&&tracker.bottom>box.top+top*scale&&tracker.top<box.top+(top+reserve)*scale){
   const above=(tracker.top-box.top)/scale-top-8,belowTop=(tracker.bottom-box.top)/scale+8,below=clockTop-belowTop-8;
   if(above>=below)available=Math.min(available,above);else{top=belowTop;available=below;}
  }
  card.style.top=top+'px';card.style.maxHeight=Math.max(0,available)+'px';card.classList.toggle('lmd-tight',available<120);
 }
 function mount(){
  observer?.disconnect();fitNotice();requestAnimationFrame(tick);
  const host=root.document.querySelector('.office-map-panel');if(!host?.querySelector(':scope>.lmd-notice'))return;
  observer=new ResizeObserver(fitNotice);for(const el of host.querySelectorAll(':scope>.lmd-notice,.office-toolbar,.office-map-footer'))observer.observe(el);const tracker=root.document.querySelector('.task-office-tracker');if(tracker)observer.observe(tracker);
 }
 function card(c,{office=false}={}){
  const p=M.peek(c);if(!p){const l=c.league;if(l?.currentRound!==30)return '';const entry=root.League.seasonSummary(c);return `<aside class="lmd-notice lmd-compact" aria-label="联赛赛季收官"><button type="button" data-matchday="season">S${l.season} 赛季收官 · 第 ${entry.rank} 名 · 查看总结 →</button></aside>`;}
  const busy=(root.CareerCombat?.busy(c)&&!p.live)||root.Hackathon?.busy(c),compact=office&&!p.live&&(!p.due||p.dismissed);
  const heading=p.live?'联赛进行中':p.overdue?'联赛待补赛':p.due?'今天是联赛比赛日':'下一场联赛';
  if(compact)return `<aside class="lmd-notice lmd-compact" aria-label="联赛比赛日">${button('prepare',p.due?'联赛 '+M.time(c)+' · 第 '+p.round+' 轮':'联赛 · 第 '+p.day+' 工作日 '+M.time(c),p,busy?'disabled':'')}</aside>`;
  return `<section class="lmd-card ${office?'lmd-notice':''}" aria-label="联赛比赛日" role="status"><div class="lmd-match"><span class="lmd-eyebrow">${heading} · ${M.time(c)} · 第 ${p.round} 轮</span><strong>${E(c.company?.name||'你的队伍')} <small>VS</small> ${E(p.opponent.name)}</strong><p>${p.home?'主场':'客场'} · ${E(M.date(c,p.day))} ${M.time(c)}${p.overdue?' · 保留待补赛':!p.autoOpened?' · 到点自动进入备战':''}</p></div><div class="lmd-actions">${button('prepare',busy?'先完成当前比赛':p.live?'继续比赛':p.ready?'备战出场':'提前备战',p,busy?'disabled':'')}${office&&p.due&&!p.live?button('later','稍后',p):button('fixtures','查看赛程',p)}</div></section>`;
 }
 function messageBar(c,msg){
  const target=msg?.leagueMatch;if(!target)return '';
  const p=M.peek(c,target.round);if(!p||p.season!==target.season)return '<p>这场联赛已归档。</p>';
  return `<div class="ibx-project-jump"><div><b>${p.played?'本轮比赛已结束':'联赛第 '+p.round+' 轮 · '+E(p.opponent.name)}</b><span>${p.played?'赛程与积分榜已更新。':M.date(c,p.day)+' '+M.time(c)}</span></div>${button(p.played?'fixtures':'prepare',p.played?'查看赛果':'备战出场',p)}</div>`;
 }
 function openFixtures(c,round){root.OfficeMessages?.close();root.state.messageWindowOpen=false;root.state.page='hackathon';root.state.lastGamePage='hackathon';root.state.hackView='league-fixtures';root.state.leagueRound=round;root.persistCareer?.();root.render();}
 function openSeason(c,season=c.league?.season){root.OfficeMessages?.close();root.state.messageWindowOpen=false;root.state.page='hackathon';root.state.lastGamePage='hackathon';root.state.hackView='league-season';root.state.leagueArchiveSeason=season;root.state.leagueNextConfirm=false;root.persistCareer?.();root.render();}
 function openStandings(c){root.OfficeMessages?.close();root.state.messageWindowOpen=false;root.state.page='hackathon';root.state.lastGamePage='hackathon';root.state.hackView='league-table';root.persistCareer?.();root.render();}
 root.document.addEventListener('click',event=>{
  const b=event.target.closest?.('[data-matchday]'),c=root.state?.career;if(!b||b.disabled||!c)return;
  event.stopPropagation();
  try{
   if(b.dataset.matchday==='season'){openSeason(c);return;}
   if(b.dataset.matchday==='fixtures'){openFixtures(c,+b.dataset.round);return;}
   const p=M.peek(c);if(!p||p.fixtureId!==b.dataset.fixture){openFixtures(c,+b.dataset.round);return;}
   if(b.dataset.matchday==='later'){M.dismiss(c,p.fixtureId);root.persistCareer?.();root.render();return;}
   if(b.dataset.matchday==='prepare'){
    if((root.CareerCombat?.busy(c)&&!p.live)||root.Hackathon?.busy(c))throw Error('请先完成或退出当前比赛。');
    root.OfficeMessages?.close();root.state.messageWindowOpen=false;root.CombatUI.open(true);
   }
  }catch(e){root.toast?.(e.message);}
 });
 root.addEventListener('resize',()=>requestAnimationFrame(fitNotice));
 root.LeagueMatchdayUI={card,mount,tick,openFixtures,openStandings,openSeason,office:c=>card(c,{office:true}),messageBar};
})(window);
