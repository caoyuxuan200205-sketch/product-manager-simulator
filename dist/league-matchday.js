/* Persisted workday schedule for the existing official league; never simulates results. */
(function(root){
 'use strict';
 const VERSION=1,INTERVAL=3,KICKOFF=15*60;
 const unlocked=c=>!!c&&!!root.League&&(!root.Tasks||root.Tasks.can(c,'hackathon'));
 function assignDays(l){for(let i=0;i<30;i++)if(l.matchdays.days[i]!=null)for(const f of l.rounds[i]||[])if(f.status==='scheduled'){f.scheduledDay=l.matchdays.days[i];f.scheduledMinute=l.matchdays.kickoffMinute;}}
 function ensure(c){
  if(!unlocked(c))return null;
  const l=root.League.ensure(c);if(l.currentRound>=30)return l.matchdays||null;
  if(!l.matchdays||l.matchdays.version!==VERSION||l.matchdays.season!==l.season){
   const active=c.combat?.active,live=active?.phase==='live'&&active.kind==='league'&&(active.leagueSeason??1)===l.season&&active.leagueRound===l.currentRound+1;
   const first=Math.max(c.day+(live?0:1),l.nextSeasonNotBefore||0),days=Array(30).fill(null);
   for(let i=l.currentRound;i<30;i++)days[i]=first+(i-l.currentRound)*INTERVAL;
   for(const m of c.combat?.history||[])if(m.kind==='league'&&(m.leagueSeason??1)===l.season&&m.settled&&m.leagueRound<=l.currentRound)days[m.leagueRound-1]=m.day;
   l.matchdays={version:VERSION,season:l.season,registeredDay:c.day,interval:INTERVAL,days,notices:{},dismissed:{},completed:{}};
  }
  const x=l.matchdays;x.notices??={};x.dismissed??={};x.completed??={};x.autoOpened??={};
  if(!Number.isInteger(x.kickoffMinute)||x.kickoffMinute<540||x.kickoffMinute>=1080)x.kickoffMinute=KICKOFF;
  assignDays(l);return x;
 }
 function peek(c,round){
  const l=c?.league,x=l?.matchdays,r=round??l?.currentRound+1;
  if(!x||!Number.isInteger(r)||r<1||r>30)return null;
  const fixture=l.rounds[r-1]?.find(f=>f.home==='player'||f.away==='player');if(!fixture)return null;
  const day=x.days[r-1],minute=x.kickoffMinute??KICKOFF,opponent=root.League.club(c,fixture.home==='player'?fixture.away:fixture.home);
  const active=c.combat?.active,live=active?.phase==='live'&&active.kind==='league'&&active.fixtureId===fixture.id;
  const due=fixture.status==='scheduled'&&day!=null&&c.day>=day,ready=due&&(c.day>day||(c.officeClock?.minute??540)>=minute);
  return {season:l.season,round:r,fixtureId:fixture.id,fixture,day,minute,opponent,home:fixture.home==='player',live,played:fixture.status==='played',due,ready,autoOpened:!!x.autoOpened?.[fixture.id],overdue:fixture.status==='scheduled'&&day!=null&&c.day>day,dismissed:x.dismissed[fixture.id]===c.day};
 }
 function time(c){const n=c?.league?.matchdays?.kickoffMinute??KICKOFF;return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;}
 function date(c,n){return n==null?'已完成':root.Calendar?root.Calendar.format(c,n):'第 '+n+' 个工作日';}
 function sync(c,{notify=true}={}){
  const x=ensure(c),p=peek(c);if(!x||!p?.due||p.live||!notify||x.notices[p.fixtureId]||!c.spine||!root.Spine?.pushMsg)return p;
  const msg=root.Spine.pushMsg(c,{from:'hr',kind:'note',subject:`联赛比赛日 · ${time(c)} · 第 ${p.round} 轮 vs ${p.opponent.name}`,text:`今天轮到你的队伍出战产品创新超级联赛第 ${p.round} 轮，${p.home?'主场迎战':'客场挑战'}${p.opponent.name}。开赛时间：${date(c,p.day)} ${time(c)}。\n\n游戏时钟到点后会暂停日常并自动进入本轮备战。确认本人及最多两位已入职队友，再开始正式战斗；会议或其他比赛中会延后至结束后弹出。对手按既定赛程确定。\n\n也可从办公室、日程或赛事页提前准备阵容；到点前不能开打。同一轮自动弹出一次，关闭后可手动继续。未出战保留待补赛，不自动判负；补赛后下轮至少间隔 3 个工作日。`});
  msg.leagueMatch={season:p.season,round:p.round,fixtureId:p.fixtureId};
  // Delivered into the archive, without joining the automatic office-dialog queue.
  msg.officeNotice={day:c.day,minute:540,shown:true};x.notices[p.fixtureId]={day:c.day,messageId:msg.id};return p;
 }
 function reason(c){
  if(!unlocked(c))return '完成第一版 MVP 上线后开放联赛';
  if(c.league?.currentRound>=30)return '本赛季已经结束';
  const p=peek(c);if(!p)return '联赛赛程尚未准备好';
  return p.ready?'':p.due?`今日 ${time(c)} 开赛，到点后自动进入备战`:`下一比赛日：${date(c,p.day)} ${time(c)}（第 ${p.day} 个工作日）`;
 }
 function shouldOpen(c){const p=peek(c);return unlocked(c)&&!!p?.ready&&!p.live&&!p.autoOpened&&c.combat?.active?.phase!=='live'&&!root.Hackathon?.busy(c);}
 function clockBoundary(c){const p=peek(c);return p&&!p.played&&!p.autoOpened&&!p.live&&p.day===c.day&&unlocked(c)?p.minute:null;}
 function markAutoOpened(c,fixtureId){
  if(!shouldOpen(c)||peek(c).fixtureId!==fixtureId)return false;
  const p=peek(c);c.league.matchdays.autoOpened??={};c.league.matchdays.autoOpened[fixtureId]={day:c.day,minute:c.officeClock?.minute??p.minute};return true;
 }
 function assertReady(c){sync(c,{notify:false});const why=reason(c);if(why)throw Error(why);return peek(c);}
 function dismiss(c,fixtureId){const p=peek(c);if(!p||p.fixtureId!==fixtureId||!p.due)throw Error('这项比赛日提醒已失效。');c.league.matchdays.dismissed[fixtureId]=c.day;}
 function complete(c,m){
  const l=c.league,x=l?.matchdays;if(!x||m.kind!=='league'||l.currentRound!==m.leagueRound)return;
  if(x.completed[m.fixtureId])return;
  x.completed[m.fixtureId]={day:c.day,combatId:m.id};
  for(const f of l.rounds[m.leagueRound-1]){f.playedDay=c.day;f.playedMinute=c.officeClock?.minute??540;}
  if(l.currentRound<30){let next=Math.max(x.days[l.currentRound]||0,c.day+INTERVAL);for(let i=l.currentRound;i<30;i++){x.days[i]=next;next+=INTERVAL;}assignDays(l);}
 }
 const api={VERSION,INTERVAL,KICKOFF,unlocked,ensure,peek,sync,date,time,reason,shouldOpen,clockBoundary,markAutoOpened,assertReady,dismiss,complete};root.LeagueMatchday=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
