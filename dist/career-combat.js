/* Real career adapter: one player identity, actual employees, shared Project growth. */
(function(root){
 'use strict';
 const Matchday=root.LeagueMatchday||(typeof require==='function'?require('./league-matchday.js'):null);
 const Opponents=root.LeagueOpponents||(typeof require==='function'?require('./league-opponents.js'):null);
 const Catalog=root.CombatCatalog,E=root.CombatEngine,Health=root.CombatHealth,Mana=root.CombatMana,keys=['product','ai','data','execution'],clone=x=>JSON.parse(JSON.stringify(x));
 function ensure(c){
  const fresh=!c.combat;
  c.combat??={version:1,seq:0,active:null,history:[],draft:{members:[],opponent:'rd'},learning:{},npcAbilities:{},receipts:{}};
  const h=c.combat;h.learning??={};h.npcAbilities??={};h.receipts??={};h.history??=[];h.draft??={members:[],opponent:'rd'};
  if(fresh&&root.CombatSchools)h.schoolVersion=1;
  const p=c.player;
  if(!p.archetype?.realAbilities)p.archetype={id:'player',realAbilities:{product:76,ai:p.traitTitle==='技术共鸣'?84:74,data:75,execution:78}};
  if(!p.development){const a=p.archetype.realAbilities;p.development={version:2,level:1,levelXp:0,totalXp:0,initial:{...a},caps:Object.fromEntries(keys.map(k=>[k,Math.max(a[k],96)])),xp:Object.fromEntries(keys.map(k=>[k,0])),log:[]};}
  return h;
 }
 const active=c=>ensure(c).active;
 const busy=c=>active(c)?.phase==='live';
 function profile(ref,p,c){const base=Catalog.profiles[ref]||Catalog.profiles['archetype:'+(p?.archetypeId||p?.archetype?.id)]||{id:'unknown',role:'通用技能 · 原型待校验',skills:['strike','burst','guard','heal'],initial:['strike','burst','guard','heal']},school=root.CombatSchools?.resolve(c,ref,p);return school?root.CombatSchools.profile(base,school):base;}
 function member(c,people,ref){
  ensure(c);if(ref==='player')return c.player;
  if(/^talent:\d+$/.test(ref))return people.find(p=>p.id===Number(ref.slice(7)));
  if(ref.startsWith('npc:'))return root.OrgChart.NPCS[ref.slice(4)];return null;
 }
 function learn(c,people,ref){
  const h=ensure(c),p=member(c,people,ref),pool=profile(ref,p,c);if(!p||!pool)throw Error('这位成员没有可用的技能档案。');
  const level=p.development?root.Project.levelStatus(p):{level:1,cap:1};
  const l=h.learning[ref]??={profile:pool.id,originLevel:level.level,levelCap:level.cap,matches:0,learned:[...pool.initial],equipped:[...pool.initial]};
  if(pool.school)return root.CombatSchools.learn(l,pool,level.level);
  l.learned=l.learned.filter(id=>pool.skills.includes(id));for(const id of pool.initial)if(!l.learned.includes(id))l.learned.push(id);
  const remaining=pool.skills.filter(id=>!pool.initial.includes(id)),room=l.levelCap-l.originLevel;
  remaining.forEach((id,i)=>{if((room>0&&level.level>=l.originLevel+Math.ceil(room*(i+1)/4))||l.matches>=[3,6,10,15][i])if(!l.learned.includes(id))l.learned.push(id);});
  l.equipped=l.equipped.filter(id=>l.learned.includes(id));if(l.equipped.length!==4||!l.equipped.includes('strike'))l.equipped=[...pool.initial];return l;
 }
 function equip(c,people,ref,ids){
  if(busy(c))throw Error('比赛进行中，不能更换携带技能。');
  if(ref!=='player'&&member(c,people,ref)?.state!=='已入职')throw Error('只能配置已入职队友的技能。');
  const l=learn(c,people,ref);if(ids.length!==4||new Set(ids).size!==4||!ids.includes('strike')||ids.some(id=>!l.learned.includes(id)))throw Error('请选择已学会的四招，并保留「在吗？」。');l.equipped=[...ids];
 }
 function schoolAccess(c,people,ref){
  if(busy(c))throw Error('比赛进行中，不能调整系别或学习技能。');
  const p=member(c,people,ref);if(!root.CombatSchools||!p||(ref!=='player'&&(p.state!=='已入职'||p.orgEmployee)))throw Error('只能调整玩家或已入职实习生的技能。');return p;
 }
 function chooseSchool(c,people,ref,id){
  const p=schoolAccess(c,people,ref),S=root.CombatSchools,s=S.schools[id];if(!s)throw Error('请选择有效系别。');
  const old=learn(c,people,ref),h=ensure(c),current=profile(ref,p,c).school;
  if(current===id)return old;
  if(current&&ref!=='player')throw Error('实习生的系别已确定，可重选本系技能。');
  h.schoolBackups??={};h.schoolBackups[ref]??={school:current||null,learning:clone(old)};
  const l=clone(old);l.schoolStage=old.schoolStage??Math.min(4,Math.max(0,old.learned.length-4));delete l.schoolChoices;
  l.equipped=['strike','guard',...s.skills.slice(0,2)];h.schools??={};h.schools[ref]=id;h.learning[ref]=l;
  if(ref==='player')h.schoolOpponentsVersion=1;
  return learn(c,people,ref);
 }
 function chooseSchoolSkills(c,people,ref,ids){
  const p=schoolAccess(c,people,ref),pool=profile(ref,p,c),l=learn(c,people,ref),s=root.CombatSchools.schools[pool.school];
  if(!s||!Array.isArray(ids)||ids.length!==l.schoolChoices.length||new Set(ids).size!==ids.length||ids.some(id=>!s.skills.includes(id)))throw Error('请选择当前可习得数量的本系技能。');
  l.schoolChoices=[...ids];return learn(c,people,ref);
 }
 function vitality(c,people,ref){
  const p=member(c,people,ref),pool=profile(ref,p,c);if(!p)throw Error('人物档案不存在。');
  const level=p.development?root.Project.levelStatus(p).level:p.level??1;
  return Health.calculate({ref,profile:pool.id,portraitId:p.portraitId,level});
 }
 function mana(c,people,ref){
  const p=member(c,people,ref),pool=profile(ref,p,c);if(!p)throw Error('人物档案不存在。');
  return Mana.calculate({ref,profile:pool.id,portraitId:p.portraitId,level:p.development?root.Project.levelStatus(p).level:p.level??1});
 }
 function snapshot(c,people,ref,npc=false){
  const h=ensure(c),p=member(c,people,ref),pool=profile(ref,p,c);if(!p||!pool)throw Error('人物档案不存在。');
  let abilities,skills,level=null;
  if(npc){
   const primary=Catalog.skills[pool.skills[4]].stat;
   h.npcAbilities[ref]??={product:72,ai:72,data:72,execution:76,...(keys.includes(primary)?{[primary]:82}:{})};
   abilities=h.npcAbilities[ref];skills=['strike',pool.skills[4],pool.skills[5],pool.skills[6]];level=p.development?root.Project.levelStatus(p).level:p.level??null;
  }else{const l=learn(c,people,ref);abilities=p.archetype.realAbilities;skills=l.equipped;level=root.Project.levelStatus(p).level;}
  const health=vitality(c,people,ref),resource=mana(c,people,ref);
  return {ref,name:p.name||'你',portraitId:p.portraitId,gender:p.gender,appearanceId:p.appearanceId,role:pool.role,profile:pool.id,...(pool.school?{school:pool.school}:{}),abilities:clone(abilities),skills:[...skills],level,health,maxHp:health.maxHp,mana:resource,maxMp:resource.maxMp};
 }
 function roster(c,people){ensure(c);return ['player',...people.filter(p=>p.state==='已入职'&&!p.orgEmployee).map(p=>'talent:'+p.id)].map(ref=>({ref,person:member(c,people,ref)}));}
 function unlocked(c){return !root.Tasks||root.Tasks.can(c,'hackathon');}
 const leagueLineup=(c,clubId,round)=>Opponents.lineup(c,clubId,round);
 const leagueScouting=(c,clubId,round)=>Opponents.scouting(c,clubId,round);
 function canStart(c){
  if(!unlocked(c))throw Error('完成第一版 MVP 上线后开放赛事对战。');
  if(busy(c))throw Error('请先完成或退出现有比赛。');
  if(root.Hackathon?.busy(c))throw Error('请先完成旧版开发邀请赛或退赛。');
 }
 function start(c,people,{members,opponent,league=false}={}){
  const h=ensure(c);root.Tasks?.sync(c,people,root.state);canStart(c);
  const refs=['player',...(members||h.draft.members||[])];
  if(refs.length>3||new Set(refs).size!==refs.length||refs.some(ref=>!roster(c,people).some(p=>p.ref===ref)))throw Error('最多携带两位不同的已入职实习生。');
  let enemies,extra={kind:league?'league':'department'};
  if(league){
   const l=root.League.ensure(c);Matchday.assertReady(c);if(l.currentRound>=30)throw Error('本赛季已经结束。');
   const fixture=root.League.fixtures(c,l.currentRound+1).find(f=>f.home==='player'||f.away==='player');
   if(!fixture||fixture.status!=='scheduled')throw Error('当前赛程不能出战。');
   const clubId=fixture.home==='player'?fixture.away:fixture.home;
   const scouting=leagueScouting(c,clubId);enemies=scouting.fighters;const {fighters,...opponentPlan}=scouting;
   extra={...extra,lineupVersion:Opponents.VERSION,opponentPlan,decisiveVersion:1,damageVersion:1,leagueSeason:l.season,fixtureId:fixture.id,leagueRound:l.currentRound+1,opponent:clubId,name:'超级联赛 · 第 '+(l.currentRound+1)+' 轮'};
  }else{
   const key=opponent||h.draft.opponent;if(!root.OrgChart.NPCS[key])throw Error('请选择一个有效对手。');
   if(h.history.some(m=>m.day===c.day&&m.opponent===key&&m.phase==='done'))throw Error('今天已经完成过这项部门挑战，下一工作日可再次参加。');
   const npcKeys=Object.keys(root.OrgChart.NPCS),index=npcKeys.indexOf(key);
   enemies=refs.map((_,i)=>snapshot(c,people,'npc:'+npcKeys[(index+i)%npcKeys.length],true));
   extra={...extra,opponent:key,name:root.OrgChart.NPCS[key].name+' · 部门切磋'};
  }
  const allies=refs.map(ref=>snapshot(c,people,ref));
  const m=E.create(allies,enemies,{...extra,id:'combat_'+(h.seq+1)+'_'+c.day,day:c.day});
  h.seq++;h.active=m;h.draft={...h.draft,members:refs.slice(1),opponent:opponent||h.draft.opponent};root.Career.clockPause(c);return m;
 }
 function playerStanding(c){const rows=root.League.standings(c),rank=rows.findIndex(r=>r.id==='player')+1,row=rows[rank-1];return {rank,points:row.points,played:row.played,won:row.won,drawn:row.drawn,lost:row.lost,knockouts:row.knockouts,knockedOut:row.knockedOut,knockoutDiff:row.knockoutDiff,knockoutPlayed:row.knockoutPlayed,damageDealt:row.damageDealt,damageTaken:row.damageTaken,damageDiff:row.damageDiff,damagePlayed:row.damagePlayed};}
 function leagueReceipt(c,m,before){
  const l=c.league,f=l.rounds[m.leagueRound-1]?.find(f=>f.id===m.fixtureId);if(!f||f.status!=='played'||f.combatId!==m.id)return null;
  const home=root.League.club(c,f.home),away=root.League.club(c,f.away),after=playerStanding(c),next=Matchday.peek(c);
  const archive=l.currentRound===30?root.League.seasonSummary(c):null,seasonSummary=archive?.summaryVersion?{season:archive.season,champion:archive.champion,championName:archive.championName,rank:archive.rank,points:archive.points,reward:clone(archive.reward)}:null;
  return {version:f.scoringVersion||1,season:l.season,round:m.leagueRound,fixture:{id:f.id,home:{id:home.id,name:home.name},away:{id:away.id,name:away.name},homeScore:f.homeScore,awayScore:f.awayScore,scoringVersion:f.scoringVersion||1,homeDamage:f.homeDamage??null,awayDamage:f.awayDamage??null,homeKnockouts:f.homeKnockouts??null,awayKnockouts:f.awayKnockouts??null,winner:root.League.fixtureWinner(f),decision:f.decision||'legacy'},before:before||null,after,pointsDelta:before?after.points-before.points:null,rankDelta:before?before.rank-after.rank:null,next:next?{round:next.round,fixtureId:next.fixtureId,opponent:{id:next.opponent.id,name:next.opponent.name},home:next.home,day:next.day,minute:next.minute}:null,seasonFinished:l.currentRound===30,...(seasonSummary?{seasonSummary}: {})};
 }
 function leagueSummary(c,m=active(c)){
  if(m?.kind!=='league'||!m.receipt)return null;
  if(m.receipt.league)return m.receipt.league;
  // Old receipts can show a verified fixture, never invent a historical rank.
  if(!c.league||c.league.currentRound!==m.leagueRound||m.leagueSeason!=null&&m.leagueSeason!==c.league.season)return null;
  const summary=leagueReceipt(c,m,null);if(summary)summary.legacy=true;return summary;
 }
 function settleLeague(c,m){
  const l=root.League.ensure(c);if((m.leagueSeason??1)!==l.season||l.currentRound!==m.leagueRound-1)throw Error('联赛轮次或赛季已经变化，不能重复结算。');
  const round=root.League.fixtures(c,m.leagueRound);
  for(const f of round){
   if(f.status!=='scheduled')continue;
   let bout=m,allyId='player';
   if(f.id!==m.fixtureId){allyId=f.home;bout=E.create(leagueLineup(c,f.home,m.leagueRound),leagueLineup(c,f.away,m.leagueRound),{kind:'league',lineupVersion:Opponents.VERSION,decisiveVersion:1,damageVersion:1,fixtureId:f.id,leagueSeason:l.season});let count=0;
    while(bout.phase==='live'&&count++<300){const choice=E.choose(bout);E.act(bout,choice.id,choice.target);}
    if(bout.phase!=='done')throw Error('联赛自动场次未能完成，未结算本轮。');
   }
   const modern=bout.decisiveVersion===1;
   if(modern&&!['win','loss'].includes(bout.result))throw Error('新制联赛必须决出胜负，未结算本轮。');
   if(modern&&bout.damageVersion===1){const s=bout.damageStats;if(s?.version!==1||[s?.ally?.dealt,s?.ally?.taken,s?.enemy?.dealt,s?.enemy?.taken].some(n=>!Number.isFinite(n)||n<0)||Math.abs(s.ally.dealt-s.enemy.taken)>.01||Math.abs(s.enemy.dealt-s.ally.taken)>.01)throw Error('本场伤害统计无效，未结算本轮。');}
   const defeated=new Set([...(bout.knockoutRefs||[]),...bout.fighters.filter(p=>p.hp<=0).map(p=>p.ref)]);
   const allyKOs=modern?bout.fighters.filter(p=>p.side==='enemy'&&defeated.has(p.ref)).length:bout.result==='draw'?1:bout.result==='win'?2:0,enemyKOs=modern?bout.fighters.filter(p=>p.side==='ally'&&defeated.has(p.ref)).length:bout.result==='draw'?1:bout.result==='loss'?2:0;
   const damage=modern&&bout.damageVersion===1&&bout.damageStats?.version===1,ownHome=f.home===allyId;
   const homeKnockouts=ownHome?allyKOs:enemyKOs,awayKnockouts=ownHome?enemyKOs:allyKOs;
   const homeDamage=damage?bout.damageStats[ownHome?'ally':'enemy'].dealt:null,awayDamage=damage?bout.damageStats[ownHome?'enemy':'ally'].dealt:null;
   const home=damage?homeDamage:homeKnockouts,away=damage?awayDamage:awayKnockouts,winner=bout.result==='draw'?null:bout.result==='win'?allyId:allyId===f.home?f.away:f.home;
   const allySize=bout.fighters.filter(p=>p.side==='ally').length,enemySize=bout.fighters.filter(p=>p.side==='enemy').length;
   const lineup=side=>bout.fighters.filter(p=>p.side===side).map(p=>({ref:p.ref,name:p.name,profile:p.profile,level:p.level,skills:[...p.skills],maxHp:p.maxHp,maxMp:p.maxMp}));
   Object.assign(f,{homeScore:home,awayScore:away,status:'played',combatId:f.id===m.fixtureId?m.id:null,scoringVersion:damage?3:modern?2:1,winner,decision:bout.decision?.kind||'legacy',teamSize:Math.max(allySize,enemySize),homeTeamSize:ownHome?allySize:enemySize,awayTeamSize:ownHome?enemySize:allySize,...(modern?{homeKnockouts,awayKnockouts}:{}),...(damage?{homeDamage,awayDamage}:{})});
   Object.assign(f,{lineupVersion:bout.lineupVersion||0,homeLineup:lineup(ownHome?'ally':'enemy'),awayLineup:lineup(ownHome?'enemy':'ally')});
   for(const [id,scored,against,kos,down]of [[f.home,home,away,homeKnockouts,awayKnockouts],[f.away,away,home,awayKnockouts,homeKnockouts]]){const t=l.table[id],won=winner===id,draw=winner==null;t.played++;t.won+=Number(won);t.drawn+=Number(draw);t.lost+=Number(!won&&!draw);t.for=Math.round((t.for+scored)*10)/10;t.against=Math.round((t.against+against)*10)/10;t.diff=Math.round((t.for-t.against)*10)/10;t.points+=won?3:draw?1:0;t.form.push(won?'W':draw?'D':'L');t.form=t.form.slice(-5);if(modern){t.knockouts+=kos;t.knockedOut+=down;t.knockoutDiff=t.knockouts-t.knockedOut;t.knockoutPlayed++;}if(damage){t.damageDealt=Math.round((t.damageDealt+scored)*10)/10;t.damageTaken=Math.round((t.damageTaken+against)*10)/10;t.damageDiff=Math.round((t.damageDealt-t.damageTaken)*10)/10;t.damagePlayed++;}}

  }
  l.currentRound=m.leagueRound;l.status=l.currentRound===30?'finished':'season';Matchday.complete(c,m);
  if(l.status==='finished')root.League.completeSeason(c);
 }
 function settle(c,people){
  const h=ensure(c),m=h.active;if(!m||m.phase!=='done')return null;
  if(m.settled||h.receipts[m.id])return m.receipt;
  // Stage every growth/learning/league mutation before committing a receipt.
  const draft={...c,player:clone(c.player),combat:clone(h),league:c.league?clone(c.league):undefined},draftPeople=people.map(p=>clone(p));
  let leagueResult;
  if(m.kind==='league'){const before=playerStanding(draft);settleLeague(draft,m);leagueResult=leagueReceipt(draft,m,before);}
  const forfeited=m.decision?.kind==='forfeit',xp=forfeited?0:m.result==='win'?10:8,rows=[];
  for(const f of m.fighters.filter(f=>f.side==='ally')){
   const p=member(draft,draftPeople,f.ref);if(!p)throw Error('参赛人物档案缺失，未发放奖励。');
   const learning=learn(draft,draftPeople,f.ref),known=new Set(learning.learned),before=root.Project.growthSnapshot(p),progressBefore=root.Project.levelStatus(p),healthBefore=vitality(draft,draftPeople,f.ref),manaBefore=mana(draft,draftPeople,f.ref);
   // Equal shared-growth weights avoid throwing experience away when one trained attribute is capped.
   const trainable=keys.filter(key=>p.archetype.realAbilities[key]<p.development.caps[key]);
   if(!forfeited){root.Project.grow(p,Object.fromEntries(trainable.map(key=>[key,1/trainable.length])),xp,c.day,'正式赛事完赛');learning.matches++;learn(draft,draftPeople,f.ref);}
   rows.push({ref:f.ref,name:f.name,before,after:root.Project.growthSnapshot(p),progress:{before:progressBefore,after:root.Project.levelStatus(p)},health:{before:healthBefore,after:vitality(draft,draftPeople,f.ref)},mana:{before:manaBefore,after:mana(draft,draftPeople,f.ref)},rows:root.Project.levelRows(p,before),learned:learning.learned.filter(id=>!known.has(id))});
  }
  const cash=forfeited?0:m.result==='win'?180:m.result==='draw'?100:60;
  Object.assign(c.player,draft.player);for(const f of m.fighters.filter(f=>f.side==='ally'&&f.ref!=='player')){const original=member(c,people,f.ref);Object.assign(original,member(draft,draftPeople,f.ref));}
  h.learning=draft.combat.learning;if(m.kind==='league')c.league=draft.league;c.cash=draft.cash+cash;
  m.receipt={id:m.id,cash,xp,rows,...(leagueResult?{league:leagueResult}:{})};h.receipts[m.id]=true;m.settled=true;
  h.history.unshift(m);h.history=h.history.slice(0,60);
  if(!forfeited)root.Tasks?.record(c,'matches',m.id);root.Tasks?.sync(c,people,root.state);
  return m.receipt;
 }
 function act(c,people,id,ref){const m=active(c);if(!m)throw Error('没有进行中的比赛。');const log=E.act(m,id,ref);if(m.phase==='done')settle(c,people);return log;}
 function abandon(c,people=root.people||[]){
  const m=active(c);if(m?.phase!=='live')throw Error('没有可以退出的比赛。');
  if(m.kind==='league'){
   const before=clone(m);m.phase='done';m.result='loss';m.decision={kind:'forfeit'};
   try{return settle(c,people);}catch(error){for(const key of Object.keys(m))delete m[key];Object.assign(m,before);throw error;}
  }
  m.phase='abandoned';m.result=null;for(const f of m.fighters)f.statuses={};
 }
 const api={ensure,active,busy,roster,member,profile,learn,equip,chooseSchool,chooseSchoolSkills,start,act,settle,abandon,unlocked,vitality,mana,leagueSummary,leagueLineup,leagueScouting};root.CareerCombat=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
