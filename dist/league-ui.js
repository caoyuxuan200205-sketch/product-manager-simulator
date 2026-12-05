/* 足球经理式赛事页面：赛事选择页 + 每项联赛独立档案页。 */
(function(root){
  'use strict';
  const L=root.League,E=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const B=(action,label,attrs='',cls='')=>`<button type="button" class="hh-btn ${cls}" data-action="hack-${action}" ${attrs}>${label}</button>`;
  // Explicit paths also register the supplied company art in the offline preload manifest.
  const LOGOS={player:'assets/league-companies/player-company-v1.png',tencent:'assets/league-companies/tencent.webp',alibaba:'assets/league-companies/alibaba.webp',bytedance:'assets/league-companies/bytedance.webp',meituan:'assets/league-companies/meituan.webp',jd:'assets/league-companies/jd.webp',kuaishou:'assets/league-companies/kuaishou.webp',baidu:'assets/league-companies/baidu.webp',netease:'assets/league-companies/netease.webp',bilibili:'assets/league-companies/bilibili.webp',xiaohongshu:'assets/league-companies/xiaohongshu.webp',didi:'assets/league-companies/didi.webp',pinduoduo:'assets/league-companies/pdd.webp',trip:'assets/league-companies/ctrip.webp',huawei:'assets/league-companies/huawei-generated-v1.png',xiaomi:'assets/league-companies/xiaomi-generated-v1.png'};
  const badge=(c,large=false)=>`<span class="pl-club-badge ${large?'large':''} ${LOGOS[c.id]?'has-logo':''}" style="--club:${E(c.color)}" role="img" aria-label="${E(c.name)}标志"><span class="pl-badge-fallback">${E(c.short)}</span>${LOGOS[c.id]?`<img src="${LOGOS[c.id]}" alt="" decoding="async">`:''}</span>`;
  const record=r=>`${r.won}胜 ${r.lost}负${r.drawn?' · 旧制平局 '+r.drawn:''}`;
  const amount=n=>Number(n||0).toLocaleString('zh-CN',{maximumFractionDigits:1});
  const damage=(r,key='damageDiff')=>r.played&&!r.damagePlayed?'—':(key==='damageDiff'&&r[key]>0?'+':'')+amount(r[key]);
  const decision=f=>f.scoringVersion<2||!f.scoringVersion?'旧制赛果':f.decision==='forfeit'?'退赛判负':f.decision==='overtime'?'加赛决胜':f.decision==='survivors'?'存活人数决胜':f.decision==='health'?'剩余生命决胜':'击倒获胜';
  const legacyNote=l=>Object.values(l.table).some(r=>r.played>r.damagePlayed)?'旧赛果保留原积分；伤害仅统计新制场次。':'';
  const rankingRule=l=>l.rankingVersion===2?'同分先比同分队伍间的交锋积分，再比每场击败的对手当前积分之和。仍相同按注册顺序。净伤害供复盘参考。':'同分依次比较净伤害、同分组交锋积分。仍相同按注册顺序。';
  const leagueCrest=(large=false)=>`<span class="fm-league-crest pl-league-emblem ${large?'large':''}" role="img" aria-label="产品创新超级联赛徽标"><img src="assets/league-emblem-internet-v1.png" alt="" decoding="async"></span>`;
  const routes={league:'league-overview','league-overview':'league-overview','league-table':'league-table','league-fixtures':'league-fixtures','league-clubs':'league-clubs','league-club':'league-club','league-person':'league-person','league-season':'league-season'};
  // Physical atlas numbers are not contiguous (atlas 12 is excluded). Use the
  // same authoritative mapping as app.js avatars, never derive a filename by +1.
  const portrait=p=>{const id=Number.isInteger(p?.portraitId)?p.portraitId:0,sheet=root.InternPool?.PORTRAIT_SHEETS?.[Math.floor(id/6)]||1,local=id%6,px=(local%3)*50,py=local<3?0:100,isFile=typeof location!=='undefined'&&location.protocol==='file:',vQ=isFile?'':'?v=0.8.6',src=sheet===1?`assets/portraits.webp${vQ}`:`assets/portraits_${sheet}.webp${vQ}`;return `<span class="fm-person-portrait" role="img" aria-label="${E(p?.name||'成员')}的立绘"><span style="background-image:url('${src}');--px:${px}%;--py:${py}%"></span></span>`;};
  function starRating(n){
    if(n>=90)return 5.0;
    if(n>=85)return 4.5;
    if(n>=80)return 4.0;
    if(n>=75)return 3.5;
    if(n>=70)return 3.0;
    if(n>=65)return 2.5;
    if(n>=55)return 2.0;
    if(n>=45)return 1.5;
    return 1.0;
  }
  const stars=(n,isPotential=false,ca=null)=>{
    const rating=starRating(n);
    const isGold=isPotential&&(n>=88||(ca!=null&&(n-ca)>=18));
    const cls=`fm-stars ${isGold?'gold-potential':''}`;
    const starsHtml=Array.from({length:5},(_,i)=>{
      const target=i+1;
      if(rating>=target)return '<i class="on">★</i>';
      if(rating>=target-0.5)return '<i class="half">★</i>';
      return '<i>★</i>';
    }).join('');
    return `<span class="${cls.trim()}" aria-label="${n} 分 (${rating} 星)">${starsHtml}</span>`;
  };
  const money=n=>n?`¥${Number(n).toLocaleString('zh-CN')}`:'—';

  function standingsTable(c,limit=16,archive){
    const rows=(archive||L.standings(c)).slice(0,limit);
    return `<div class="pl-table-wrap"><table class="pl-table"><thead><tr><th>排名</th><th>队伍</th><th>场次</th><th>胜</th><th>负</th><th>积分</th><th>造成伤害</th><th>承受伤害</th><th title="造成伤害减去承受伤害；不含护盾、治疗或自损">净伤害</th><th>近况</th></tr></thead><tbody>${rows.map((r,i)=>`<tr class="${r.id==='player'?'you':''}"><td><b>${i+1}</b></td><td>${B('league-club',`${badge(r.club)}<span><strong>${E(r.club.name)}</strong><small>${E(r.club.style)}</small></span>`,`data-club="${r.id}"`,'pl-club-link')}</td><td>${r.played}</td><td>${r.won}</td><td>${r.lost}</td><td><strong>${r.points}</strong></td><td>${damage(r,'damageDealt')}</td><td>${damage(r,'damageTaken')}</td><td title="统计新制 ${r.damagePlayed} 场实际生命伤害">${damage(r)}</td><td><span class="pl-form">${r.form.length?r.form.slice(-5).map(x=>`<i class="${x}" ${x==='D'?'title="旧制平局"':''}>${x==='W'?'胜':x==='D'?'旧':'负'}</i>`).join(''):'—'}</span></td></tr>`).join('')}</tbody></table></div>`;
  }


  function leagueHeader(c,view){
    const l=L.ensure(c),tabs=[['league-overview','概览'],['league-table','积分榜'],['league-fixtures','赛程与结果'],['league-clubs','俱乐部'],['league-season','历届赛季']];
    const m=c.combat?.active,back=root.state.combatLeagueReturn===m?.id&&m?.kind==='league'&&m.phase==='done';
    return `<header class="fm-league-head">${leagueCrest(true)}<div class="fm-league-title"><div class="pl-league-title-row"><h1>${E(l.name)}</h1><small><span>SUPER LEAGUE · </span>S${l.season}</small></div><p>企业赛事 · 第一级 · 16 支队伍 · 30 轮　<span>已完成 ${l.currentRound} 轮</span></p></div><div class="pl-league-tools">${back?'<button type="button" class="hh-btn" data-cb="open-result">← 返回本场战果</button>':''}${B('league-exit','返回办公室 ↗')}</div></header><nav class="fm-league-tabs" aria-label="联赛导航">${tabs.map(([id,label])=>{const active=view===id||(id==='league-clubs'&&(view==='league-club'||view==='league-person'));return B('league-view',label,`data-view="${id}" aria-current="${active?'page':'false'}"`,active?'selected':'');}).join('')}<span class="pl-season-status">${l.currentRound===30?'本赛季已结束':l.currentRound?'赛季进行中':'首轮待开赛'}</span></nav>`;
  }

  function nextFixtures(c,round){
    return `<div class="fm-fixture-mini">${L.fixtures(c,round).slice(0,4).map(m=>{const h=L.club(c,m.home),a=L.club(c,m.away),you=m.home==='player'||m.away==='player';return `<div class="${you?'you':''}"><span>${E(h.name)}</span><b>${m.status==='scheduled'?'VS':`${m.homeScore}–${m.awayScore}`}</b><span>${E(a.name)}</span></div>`;}).join('')}</div>`;
  }

  function overview(c){
    const l=L.ensure(c),next=Math.min(30,Math.max(1,l.currentRound+1)),matches=L.fixtures(c,next),mine=l.currentRound<30?matches.find(m=>m.home==='player'||m.away==='player'):null,opp=mine?L.club(c,mine.home==='player'?mine.away:mine.home):null;
    const standings=L.standings(c),rank=standings.findIndex(r=>r.id==='player')+1,row=l.table.player,p=root.LeagueMatchday?.peek(c),md=root.LeagueMatchday;
    return `<div class="pl-my-season" aria-label="我的赛季"><div><small>我的队伍</small><strong>${E(c.company?.name||'你的公司')}</strong></div><div><small>${row.played?'当前排名':'开赛前排序'}</small><strong>${rank}<em>/ 16</em></strong></div><div><small>积分</small><strong>${row.points}</strong></div><div><small>赛季战绩</small><strong>${record(row)}</strong></div><div><small>净伤害</small><strong>${damage(row)}</strong></div></div><div class="fm-dashboard"><main><section class="fm-panel"><header><div><span class="hh-eyebrow">STANDINGS</span><h2>联赛积分榜</h2></div>${B('league-view','完整积分榜 →','data-view="league-table"')}</header>${standingsTable(c,5)}</section></main><aside>${opp?`<section class="fm-panel fm-next-match"><span class="hh-eyebrow">下一场 · 第 ${next} 轮 · ${p?.home?'主场':'客场'}</span><div class="fm-versus"><div>${badge(L.club(c,'player'),true)}<b>${E(c.company?.name||'你的公司')}</b></div><em>VS</em><div>${badge(opp,true)}<b>${E(opp.name)}</b></div></div>${p?`<div class="pl-kickoff"><strong>${md.time(c)}</strong><span>${E(md.date(c,p.day))}</span></div><button type="button" class="hh-btn gold pl-prepare" data-matchday="prepare" data-fixture="${E(p.fixtureId)}" data-round="${p.round}">${p.live?'继续比赛':p.ready?'备战出场 →':'提前备战 →'}</button>`:''}${B('league-club','查看对手报告',`data-club="${opp.id}"`)}</section>`:`<section class="fm-panel pl-season-complete"><span class="hh-eyebrow">SEASON COMPLETE</span><h2>赛季收官</h2><p>最终第 ${rank} 名 · ${row.points} 积分</p>${B('league-view','赛季总结与奖励 →','data-view="league-season"','gold')}</section>`}</aside></div>`;
  }

  function tablePage(c){const rows=L.standings(c),r=rows.find(x=>x.id==='player');return `<section class="fm-panel fm-full-table"><header><div><span class="hh-eyebrow">STANDINGS</span><h2>联赛积分榜</h2></div><div class="pl-table-summary">你的队伍 <b>第 ${rows.indexOf(r)+1} 名</b><span>${r.points} 积分 · ${record(r)}</span></div></header>${standingsTable(c)}<footer>胜 +3 分 · 负 +0 分 <span class="pl-tiebreak">${rankingRule(L.ensure(c))}</span>${legacyNote(L.ensure(c))?`<small class="pl-legacy-note">${legacyNote(L.ensure(c))}</small>`:''}</footer></section>`;}

  function fixtures(c){
    const l=L.ensure(c),selected=Math.max(1,Math.min(30,Number(root.state.leagueRound)||Math.max(1,l.currentRound+1))),matches=L.fixtures(c,selected);root.state.leagueRound=selected;
    const md=root.LeagueMatchday,day=matches[0]?.scheduledDay,date=day&&md?md.date(c,day):'';
    return `<section class="fm-panel pl-fixtures-panel"><header><div><span class="hh-eyebrow">FIXTURES & RESULTS</span><h2>赛程与结果</h2></div><span class="pl-fixture-date">${E(date)} · ${md?.time(c)||'15:00'}</span></header><div class="pl-round-picker">${B('league-round','← 上一轮',`data-round="${selected-1}" ${selected===1?'disabled':''}`)}<div><small>${selected<=l.currentRound?'已完赛':selected===l.currentRound+1?'下一比赛轮':'即将到来'}</small><strong>第 ${selected} / 30 轮</strong></div>${B('league-round','下一轮 →',`data-round="${selected+1}" ${selected===30?'disabled':''}`)}</div><section class="pl-fixture-list">${matches.map((m,i)=>{const home=L.club(c,m.home),away=L.club(c,m.away),you=m.home==='player'||m.away==='player',played=m.status==='played',winner=played?L.fixtureWinner(m):null;return `<article class="hh-panel ${you?'you':''}"><header><span>第 ${String(i+1).padStart(2,'0')} 场</span><small>${you?'我的比赛 · ':''}${played?decision(m):'待开赛'}</small></header><div>${B('league-club',`${badge(home)}<b>${E(home.name)}</b>`,`data-club="${home.id}"`,'pl-fixture-club')}<em class="${played?'played':''}">${played?amount(m.homeScore)+' : '+amount(m.awayScore):'VS'}</em>${B('league-club',`<b>${E(away.name)}</b>${badge(away)}`,`data-club="${away.id}"`,'pl-fixture-club away')}</div><footer><span>主场${played?' · '+(winner===home.id?'胜':winner?'负':'旧制平'):''}</span><span>${played&&m.scoringVersion>=2?(m.scoringVersion===3?'伤害':'击倒数'):''}</span><span>客场${played?' · '+(winner===away.id?'胜':winner?'负':'旧制平'):''}</span></footer></article>`;}).join('')}</section></section>`;
  }

  function seasonPage(c){
    const l=L.ensure(c);if(l.currentRound===30)L.seasonSummary(c);
    const entries=[...l.history].sort((a,b)=>b.season-a.season),selected=entries.find(e=>e.season===Number(root.state.leagueArchiveSeason))||entries[0];
    if(!selected)return `<section class="fm-panel pl-season-empty"><span class="hh-eyebrow">SEASON JOURNEY</span><h2>S${l.season} · 赛季进行中</h2><p>已完成 ${l.currentRound} / 30 轮，收官后生成最终排名、冠军和赛季奖励。</p><p>冠军 ¥12,000 · 亚军 ¥8,000 · 季军 ¥5,500 · 第 4–8 名 ¥3,500 · 第 9–12 名 ¥2,000 · 其余 ¥1,200</p><small>按正常完赛比例发放，退赛轮次不计奖励。</small>${B('league-view','查看当前赛程 →','data-view="league-fixtures"')}</section>`;
    const entry=selected,current=entry.season===l.season&&l.currentRound===30,champion=entry.standings?.[0]?.club||L.club(c,entry.champion),reward=entry.reward;
    const picker=`<nav class="pl-season-picker" aria-label="历届赛季">${entries.map(e=>B('league-season-select',`S${e.season} · 第 ${e.rank} 名`,`data-season="${e.season}" aria-pressed="${e.season===entry.season}"`,e.season===entry.season?'gold':'')).join('')}</nav>`;
    const next=current?`<section class="fm-panel pl-season-next"><div><span class="hh-eyebrow">NEXT SEASON</span><h2>继续征战 S${l.season+1}</h2><p>保留成员等级、已学技能和阵容方案；新赛季积分与赛果从零开始。</p></div>${root.state.leagueNextConfirm?`<div class="pl-season-confirm" role="group" aria-label="确认开启下一赛季"><p>本季资料已归档。首轮在开启后的第 5 个工作日 15:00，之后每 3 个工作日一轮。</p>${B('league-next-confirm',`确认开启 S${l.season+1} →`,`data-season="${l.season}"`,'gold')}${B('league-next-cancel','暂不开启')}</div>`:B('league-next','开启下一赛季 →',`data-season="${l.season}"`,'gold')}</section>`:'';
    const hero=`<section class="fm-panel pl-season-hero"><div class="pl-season-champion">${leagueCrest(true)}<div><span class="hh-eyebrow">S${entry.season} · SEASON COMPLETE</span><h2>${entry.rank===1?'我们是冠军！':'赛季收官，下一程再见'}</h2><p>赛季冠军 ${badge(champion)} <strong>${E(champion?.name||entry.championName)}</strong></p></div></div><div class="pl-season-finish"><small>${E(entry.companyName||c.company?.name)} · 最终排名</small><strong>第 ${entry.rank} 名 <em>/ 16</em></strong><span>${entry.points??entry.standings?.find(r=>r.id==='player')?.points??'—'} 积分${entry.won!=null?' · '+entry.won+'胜 '+entry.lost+'负':''}</span></div></section>`;
    const rewards=reward?`<section class="fm-panel pl-season-reward"><div><span class="hh-eyebrow">SEASON REWARD</span><h2>赛季奖金 <b>+¥${amount(reward.amount)}</b></h2><p>排名基础奖金 ¥${amount(reward.base)} · 正常完赛 ${reward.completed} / 30 轮</p><small>按正常完赛轮数折算，退赛不计；每赛季只发放一次。</small></div>${reward.paid?'<span class="pl-season-paid">✓ 已入账</span>':B('league-season-claim','领取赛季奖金',`data-season="${entry.season}"`,'gold')}</section>`:'<section class="fm-panel"><p>此旧赛季仅保留冠军与名次，未记录完整积分榜和赛程。</p></section>';
    let archive='';if(entry.standings){
      const round=Math.max(1,Math.min(30,Number(root.state.leagueArchiveRound)||30)),clubs=new Map(entry.standings.map(r=>[r.id,r.club]));
      archive=`<section class="fm-panel"><header><div><span class="hh-eyebrow">ARCHIVED STANDINGS</span><h2>S${entry.season} · 最终积分榜</h2></div></header>${standingsTable(c,16,entry.standings)}</section><section class="fm-panel pl-fixtures-panel"><header><div><span class="hh-eyebrow">ARCHIVED FIXTURES</span><h2>S${entry.season} · 完整赛程</h2></div></header><div class="pl-round-picker">${B('league-archive-round','← 上一轮',`data-round="${round-1}" data-season="${entry.season}" ${round===1?'disabled':''}`)}<strong>第 ${round} / 30 轮</strong>${B('league-archive-round','下一轮 →',`data-round="${round+1}" data-season="${entry.season}" ${round===30?'disabled':''}`)}</div><div class="pl-fixture-list">${entry.rounds[round-1].map(f=>{const h=clubs.get(f.home),a=clubs.get(f.away),winner=L.fixtureWinner(f);return `<article class="hh-panel ${f.home==='player'||f.away==='player'?'you':''}"><header><span>第 ${f.round} 轮</span><small>${decision(f)}</small></header><div><span class="pl-fixture-club">${badge(h)}<b>${E(h.name)}</b></span><em class="played">${amount(f.homeScore)} : ${amount(f.awayScore)}</em><span class="pl-fixture-club away"><b>${E(a.name)}</b>${badge(a)}</span></div><footer><span>主场 · ${winner===h.id?'胜':winner?'负':'旧制平'}</span><span>${f.scoringVersion===3?'伤害':f.scoringVersion===2?'击倒数':'旧制赛果'}</span><span>客场 · ${winner===a.id?'胜':winner?'负':'旧制平'}</span></footer></article>`;}).join('')}</div></section>`;
    }
    return `<div class="pl-season-page">${picker}${hero}${rewards}${next}${archive}</div>`;
  }

  function clubs(c){
    const all=L.all(c);
    return `<section class="fm-panel"><header><div><span class="hh-eyebrow">CLUB DIRECTORY</span><h2>参赛俱乐部</h2><p>16 支固定球队拥有独立打法、招牌能力与长期赛事记录。</p></div><span class="fm-count-chip">16 CLUBS</span></header><div class="pl-club-grid">${all.map(x=>`<article class="hh-panel pl-club-card ${x.you?'you':''}"><header>${badge(x,true)}<div><span class="hh-eyebrow">${E(x.city)} / ${E(x.tier)}</span><h2>${E(x.name)}</h2><p>${E(x.focus)}</p></div><strong>${x.strength}<small>综合评估</small></strong></header><blockquote>“${E(x.motto)}”</blockquote><div class="pl-mini-ratings">${Object.entries(L.METRICS).map(([k,n])=>`<span><small>${n}</small><b>${x.ratings[k]}</b></span>`).join('')}</div><footer><span>${E(x.style)}</span>${B('league-club','查看俱乐部 →',`data-club="${x.id}"`)}</footer></article>`).join('')}</div></section>`;
  }

  function combatLineup(c,clubId){
    if(clubId==='player'||!root.CareerCombat)return '';
    const m=root.CareerCombat.active(c),locked=m?.phase==='live'&&m.kind==='league'&&m.opponent===clubId;
    const plan=locked?m.opponentPlan:root.CareerCombat.leagueScouting(c,clubId);
    const team=locked?m.fighters.filter(f=>f.side==='enemy'):root.CareerCombat.leagueLineup(c,clubId);
    return `<section class="fm-panel pl-combat-preview" aria-label="实际出战阵容"><header><div><span class="hh-eyebrow">BATTLE LINEUP</span><h2>实际出战阵容 · ${team.length} 人</h2><p>${plan?E(plan.tactic.name)+' · '+E(plan.phase)+' · Lv.'+plan.level+' · '+E(plan.rotation):'本场阵容已锁定'}<br>${plan?E(plan.tactic.brief):'本场血蓝与技能以开赛快照为准。'}</p></div></header><div class="pl-combat-lineup">${team.map(f=>`<article><header>${portrait(f)}<div><h3>${E(f.name)} <small>Lv.${f.level||1}</small></h3><p>${E(f.role)}</p></div></header><div class="pl-combat-vitals"><span>生命 <b>${f.maxHp}</b></span><span>蓝量 <b>${f.maxMp}</b></span></div><div class="pl-combat-skills">${f.skills.map(id=>{const skill=locked?root.CombatEngine.skill(m,id):root.CombatCatalog.skills[id];return `<div title="${E(skill.desc)}"><strong>${E(skill.name)}</strong><small>${skill.manaCost} 蓝</small><p>${E(skill.desc)}</p></div>`;}).join('')}</div></article>`).join('')}</div></section>`;
  }

  function detail(c){
    const x=L.club(c,root.state.leagueClubId)||L.club(c,'player'),l=L.ensure(c),row=l.table[x.id],members=L.squad(c,x.id,root.people||[]);
    const help=`<button type="button" class="fm-help" aria-label="查看${E(x.name)}俱乐部说明">?<span class="fm-help-pop right"><b>${E(x.style)} · ${E(x.focus)}</b><p>${E(x.about)}</p><p>“${E(x.motto)}”</p><small>招牌能力：${E(x.trait)}</small></span></button>`;
    const recordHelp=`<button type="button" class="fm-help" aria-label="查看赛季数据说明">?<span class="fm-help-pop right"><b>赛季数据说明</b><p>${l.status==='preseason'?'当前处于季前注册，历史交锋将在开赛后生成。':'比赛结果已经计入积分榜。'}</p><small>${rankingRule(l)}</small></span></button>`;
    return `<div class="fm-club-detail"><div class="hh-breadcrumb">${B('league-view','← 参赛俱乐部','data-view="league-clubs"')}<span>/ ${E(x.name)}</span></div><section class="pl-club-hero pl-club-hero-compact" style="--club:${E(x.color)}">${badge(x,true)}<div><span class="hh-eyebrow">${E(x.city)} / ${E(x.tier)}</span><h1>${E(x.name)}</h1><p>${E(x.style)} · ${E(x.focus)}</p></div><div class="pl-club-score"><strong>${x.strength}<small>综合评估</small></strong>${help}</div></section><section class="fm-club-strip"><div class="fm-club-record"><small>赛季战绩</small><b>${record(row)}</b></div><div class="fm-club-stat"><b>${row.points}</b><small>积分</small></div><div class="fm-club-stat"><b>${damage(row,'damageDealt')}</b><small>造成伤害</small></div><div class="fm-club-stat"><b>${damage(row,'damageTaken')}</b><small>承受伤害</small></div><div class="fm-club-stat"><b>${damage(row)}</b><small>净伤害</small></div>${recordHelp}</section>${combatLineup(c,x.id)}<section class="fm-panel fm-squad-panel"><header><div><span class="hh-eyebrow">FIRST TEAM</span><h2>一线队阵容</h2></div><span class="fm-count-chip">${members.length} PLAYERS</span></header><div class="fm-squad-table"><div class="fm-squad-head"><span>人员</span><span>岗位</span><span>状态</span><span>能力</span><span>潜力</span><span>身价</span></div>${members.map(p=>`<button type="button" class="fm-squad-row" data-action="hack-league-person" data-person="${E(p.id)}"><span class="fm-squad-name">${portrait(p)}<span><strong>${E(p.name)}</strong><small>${E(p.school)} · ${p.age} 岁</small></span></span><span><b>${E(p.roleLabel)}</b><small>${E(p.secondaryRoles?.join(' / ')||'综合岗位')}</small></span><span><b>${E(p.squadStatus)}</b><small>状态 ${p.fitness}</small></span><span>${stars(p.overall)}<b>${p.overall}</b></span><span>${stars(p.potential,true,p.overall)}<b>${p.potential}</b></span><span><b>${money(p.value)}</b><small>估值</small></span></button>`).join('')||'<div class="fm-squad-empty">完成招聘并等待成员入职后，人员会出现在这里。</div>'}</div></section></div>`;
  }

  function fmAttrCol(title,group){
    const rows=Object.entries(group||{}).map(([name,value])=>{
      const v=Math.max(1,Math.min(99,Math.round(Number(value)||0)));
      const tier=v>=85?'t5':v>=75?'t4':v>=65?'t3':v>=55?'t2':'t1';
      return `<div class="fmp-attr ${tier}" style="--v:${v}"><span>${E(name)}</span><b>${v}</b></div>`;
    }).join('');
    return `<div class="fmp-attr-col"><h4>${E(title)}</h4>${rows}</div>`;
  }
  function radarChart(p){
    const prof=p.attributes?.professional||{},work=p.attributes?.work||{},ment=p.attributes?.mental||{};
    const axes=[['产品',prof['产品判断']],['AI',prof['AI 应用']],['数据',prof['数据分析']],['执行',prof['执行推进']],['沟通',work['沟通影响']],['学习',work['学习速度']],['抗压',ment['抗压']],['创造',ment['创造力']]].map(([n,v])=>[n,Math.max(8,Math.min(99,Math.round(Number(v)||50)))]);
    const cx=100,cy=104,R=60,n=axes.length,P=(i,r)=>{const a=(-90+i*360/n)*Math.PI/180;return [cx+r*Math.cos(a),cy+r*Math.sin(a)];},S=(i,r)=>P(i,r).map(v=>v.toFixed(1)).join(' ');
    const rings=[.25,.5,.75,1].map(f=>`<polygon class="rg" points="${axes.map((_,i)=>S(i,R*f)).join(' ')}"/>`).join('');
    const spokes=axes.map((_,i)=>{const[x,y]=P(i,R);return `<line class="ax" x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`;}).join('');
    const poly=`<polygon class="val" points="${axes.map((a,i)=>S(i,R*a[1]/100)).join(' ')}"/>`;
    const dots=axes.map((a,i)=>{const[x,y]=P(i,R*a[1]/100);return `<circle class="dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.1"/>`;}).join('');
    const labels=axes.map((a,i)=>{const[x,yy]=P(i,R+20),y=yy+(i===0?-2:i===4?7:4);return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}">${a[0]}</text>`;}).join('');
    return `<svg class="fmp-radar" viewBox="0 0 200 200" role="img" aria-label="能力雷达图">${rings}${spokes}${poly}${dots}${labels}</svg>`;
  }
  function statCards(p){return `<div class="fm-person-stats"><article><small>士气</small><b>${p.morale>=85?'高昂':p.morale>=70?'稳定':'低迷'}</b><i><em style="width:${p.morale}%"></em></i></article><article><small>体能</small><b>${p.fitness>=85?'充沛':p.fitness>=65?'良好':'疲劳'}</b><i><em style="width:${p.fitness}%"></em></i></article><article><small>近期状态</small><b>${p.form.toFixed(2)}</b><span>近 5 场综合评分</span></article><article><small>纪律</small><b>${p.discipline>=85?'优秀':p.discipline>=65?'正常':'需关注'}</b><span>${p.discipline} / 100</span></article></div>`;}
  function roleFitPanel(p){
    const h=root.Hackathon;if(!h?.ROLES)return '';
    const names={product:'产品',ai:'AI',data:'数据',execution:'执行'};
    return `<section class="fm-panel"><span class="hh-eyebrow">TACTICAL FIT</span><h2>邀请赛五岗适配</h2><p>使用上方四项基础能力，按比赛实际采用的权重计算；这里是单岗基础分，不含兼任分摊和赛中疲劳。</p><div class="fm-role-fit-list">${['pitch','product','research','intel','dev'].map(role=>{const r=h.ROLES[role],score=Math.round(h.ability(p,role)),formula=Object.entries(r.weights).map(([key,weight])=>`${names[key]} ${Math.round(weight*100)}%`).join(' + ');return `<div><span><strong>${E(r.name)}</strong><small>${E(formula)}</small></span><i><em style="width:${score}%"></em></i><b>${score}</b></div>`;}).join('')}</div></section>`;
  }
  function personPanel(p,tab,x){
    if(tab==='personal')return `<div class="fm-person-two"><section class="fm-panel"><span class="hh-eyebrow">PERSONAL</span><h2>个人资料</h2><dl class="fm-person-dl"><dt>全名</dt><dd>${E(p.name)}</dd><dt>年龄</dt><dd>${p.age} 岁</dd><dt>国籍</dt><dd>${E(p.nationality)}</dd><dt>毕业院校</dt><dd>${E(p.school)}</dd><dt>专业</dt><dd>${E(p.major)}</dd><dt>惯用岗位</dt><dd>${E(p.roleLabel)}</dd></dl></section><section class="fm-panel"><span class="hh-eyebrow">CONTRACT</span><h2>合约与身份</h2><dl class="fm-person-dl"><dt>球队地位</dt><dd>${E(p.squadStatus)}</dd><dt>更衣室地位</dt><dd><b>${E(p.hierarchy||'主力成员')}</b></dd><dt>体质倾向</dt><dd>${E(p.constitution||'标准体质')}</dd><dt>身价估值</dt><dd>${money(p.value)}</dd><dt>薪资</dt><dd>${p.wage?`${money(p.wage)} / 日`:'内部经理'}</dd><dt>合约到期</dt><dd>${E(p.contractEnd)}</dd><dt>第二岗位</dt><dd>${E(p.secondaryRoles?.join(' / ')||'—')}</dd></dl></section></div>`;
    if(tab==='performance')return `${statCards(p)}<section class="fm-panel"><span class="hh-eyebrow">SEASON PERFORMANCE</span><h2>赛季表现</h2><div class="fm-season-line">${[['出场',p.stats.appearances],['首发',p.stats.starts],['胜场',p.stats.wins],['产出',p.stats.goals],['助攻',p.stats.assists],['项目',p.stats.projects],['场均评分',p.stats.avgRating.toFixed(2)]].map(([k,v])=>`<span><small>${k}</small><b>${v}</b></span>`).join('')}</div></section>`;
    if(tab==='career')return `<section class="fm-panel"><span class="hh-eyebrow">CAREER</span><h2>生涯记录</h2><div class="fm-career-total">${[['效力俱乐部',p.career.clubs],['生涯出场',p.career.appearances],['获胜',p.career.wins],['个人荣誉',p.career.awards]].map(([k,v])=>`<span><b>${v}</b><small>${k}</small></span>`).join('')}</div><div class="fm-career-row"><b>${E(L.club(root.state?.career,p.clubId)?.name||'当前俱乐部')}</b><span>${E(p.roleLabel)}</span><span>当前赛季</span><em>效力中</em></div></section>`;
    if(tab==='comparison')return `<section class="fm-panel"><span class="hh-eyebrow">COMPARISON</span><h2>能力对比基准</h2><p>与联赛一线队平均线（75）比较。绿色代表高于联赛基准。</p><div class="fm-compare-bars">${Object.entries(p.abilities).map(([k,v])=>`<div><span>${{product:'产品',ai:'AI',data:'数据',execution:'执行'}[k]}</span><i><em style="width:${v}%"></em><mark style="left:75%"></mark></i><b>${v}</b></div>`).join('')}</div></section>${roleFitPanel(p)}`;
    if(tab==='archetype'){
      const arch=p.archetype||root.InternPool?.ARCHETYPES?.[p.sourceIntern?.archetypeId]||{name:'常规型',badge:'常规',color:'#2f54eb',bg:'#f0f5ff',desc:'标准职场性格原型',honesty:80,ambition:70,stress:70,stability:70};
      const s=p.sourceIntern;
      return `<div class="fm-person-two"><section class="fm-panel"><span class="hh-eyebrow">MINDSET & MOTIVATION</span><h2>职场性格与隐藏动机</h2><div style="display:flex;align-items:center;gap:10px;margin-bottom:14px"><span class="fm-archetype-badge" style="padding:4px 10px;border-radius:6px;font-weight:700;background:${arch.bg||'#2f54eb22'};color:${arch.color||'#82a5ff'}">${arch.badge||'原型'} · ${E(arch.name)}</span><p style="margin:0;color:#bad0c6;font-size:13px">${E(arch.desc)}</p></div><div class="mindset-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:12px;background:#12211c;border-radius:9px;border:1px solid var(--hh-line)"><div>诚实度：<strong style="color:${arch.honesty<60?'#ff6b6b':'#e6f3ee'}">${arch.honesty}%</strong></div><div>野心欲望：<strong>${arch.ambition}%</strong></div><div>抗压阈值：<strong style="color:${arch.stress<50?'#ffa940':'#e6f3ee'}">${arch.stress}%</strong></div><div>留存稳定性：<strong style="color:${arch.stability<50?'#ff6b6b':'#52c41a'}">${arch.stability}%</strong></div></div>${s?.secretTurnoverRisk?`<div class="risk-box" style="margin-top:14px;padding:10px 14px;background:#351a1a;border:1px solid #7c2d2d;border-radius:8px"><strong>⚠️ 离职暗坑预警：</strong><p style="margin:4px 0 0;font-size:12px;color:#f0b4b4">${E(s.secretTurnoverRisk)}</p></div>`:''}</section><section class="fm-panel"><span class="hh-eyebrow">RESUME & CLUES</span><h2>自述诉求与提炼线索</h2>${s?.intro?`<blockquote style="margin:0 0 14px;padding:10px 14px;background:#14231e;border-left:3px solid #94c979;border-radius:0 8px 8px 0;font-style:italic;color:#e8f4ed">“${E(s.intro)}”</blockquote>`:''}<dl class="fm-person-dl"><dt>期望薪资</dt><dd>${s?.salary||money(p.wage)||'面议'}</dd><dt>实习周期</dt><dd>${s?.term||'长期'}</dd><dt>既往经历</dt><dd>${E(s?.exp||'高校实验室及校内实训项目')}</dd></dl>${(s?.discoveries&&s.discoveries.length)?`<div style="margin-top:14px;padding:10px;background:#132a21;border-radius:8px;border:1px solid #28543f"><strong style="color:#72e096;font-size:12px">已提炼破绽与线索：</strong><p style="margin:4px 0 0;font-size:11px;color:#cce8d9">${s.discoveries.map(d=>E(d.title)).join('、')}</p></div>`:''}</section></div>`;
    }
    const pro=p.attributes?.professional||{},fmM=p.attributes?.fmMental||p.attributes?.mental||{},work=p.attributes?.work||{};
    const club=x||L.club(root.state?.career,p.clubId)||L.club(root.state?.career,'player');
    const season=root.state?.career?.league?.season||1,s=p.stats;
    const traitsHtml=(p.traits&&p.traits.length)?`<section class="fmp-card"><h3>行为偏好与习惯特质</h3><div class="fm-traits-grid">${p.traits.map(t=>`<div class="fm-trait-pill" title="${E(t.desc)}"><i>${t.icon||'✦'}</i><div><b>${E(t.name)}</b><p>${E(t.desc)}</p></div></div>`).join('')}</div></section>`:'';
    const bar=v=>`<i class="fmp-mini-bar"><em style="width:${Math.max(0,Math.min(100,Math.round(v)))}%"></em></i>`;
    const statusRow=(icon,name,inner,val)=>`<div class="fmp-status-row"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icon}</svg><span>${name}</span>${inner}<b>${val}</b></div>`;
    const moraleLbl=p.morale>=85?'高昂':p.morale>=70?'稳定':'低迷',fitLbl=p.fitness>=85?'充沛':p.fitness>=65?'良好':'疲劳',discLbl=p.discipline>=85?'优秀':p.discipline>=65?'正常':'关注';
    const roleRows=[[p.roleLabel,p.overall,'主岗位'],...(p.secondaryRoles||[]).map(r=>[r,Math.max(20,p.overall-6),'第二岗位'])];
    return `<div class="fmp-layout"><aside class="fmp-left"><section class="fmp-card"><div class="fmp-id-top">${radarChart(p)}</div><dl class="fmp-dl"><dt>院校</dt><dd>${E(p.school)}</dd><dt>专业</dt><dd>${E(p.major)}</dd></dl></section><section class="fmp-card"><h3>岗位熟练度</h3>${roleRows.map(([r,v,k])=>`<div class="fmp-role-row"><span><b>${E(r)}</b><small>${k}</small></span>${stars(v)}</div>`).join('')}</section></aside><section class="fmp-card fmp-attrs-panel"><header class="fmp-attrs-head"><h3>属性</h3><span>数值 1–99 · 亮绿为精英区间</span></header><div class="fmp-attrs-cols">${fmAttrCol('专业能力',pro)}${fmAttrCol('核心心智 (FM基准)',fmM)}${fmAttrCol('工作特质',work)}</div></section><aside class="fmp-right"><section class="fmp-card"><h3>身体与状态</h3>${statusRow('<circle cx="12" cy="7" r="3.2"/><path d="M5 21c.5-4 3.4-7 7-7s6.5 3 7 7"/>','体质倾向','<i></i>',E(p.constitution||'标准体质'))}${statusRow('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>','更衣室地位','<i></i>',E(p.hierarchy||'主力成员'))}${statusRow('<path d="M12 20s-7-4.6-9-9c-1.2-2.8.6-6 3.9-6 2 0 3.6 1.1 5.1 3 1.5-1.9 3.1-3 5.1-3 3.3 0 5.1 3.2 3.9 6-2 4.4-9 9-9 9z"/>','体能',bar(p.fitness),fitLbl)}${statusRow('<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z"/>','比赛状态',bar(p.form*10),p.form.toFixed(2))}${statusRow('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>','士气',bar(p.morale),moraleLbl)}${statusRow('<path d="M12 3l8 3v6c0 4.5-3.2 7.6-8 9-4.8-1.4-8-4.5-8-9V6l8-3z"/>','纪律',bar(p.discipline),discLbl)}</section>${traitsHtml}</aside><section class="fmp-card fmp-season"><header><h3>S${season} 赛季统计</h3><span class="fmp-form-chip">近期评分 ${p.form.toFixed(2)}</span></header><div class="fmp-season-table"><table><thead><tr><th>范围</th><th>出场</th><th>首发</th><th>胜场</th><th>产出</th><th>助攻</th><th>项目</th><th>荣誉</th><th>场均评分</th></tr></thead><tbody><tr><td>本赛季</td><td>${s.appearances}</td><td>${s.starts}</td><td>${s.wins}</td><td>${s.goals}</td><td>${s.assists}</td><td>${s.projects}</td><td>${s.awards}</td><td><b>${s.avgRating.toFixed(2)}</b></td></tr><tr><td>职业生涯</td><td>${p.career.appearances}</td><td>—</td><td>${p.career.wins}</td><td>—</td><td>—</td><td>—</td><td>${p.career.awards}</td><td>—</td></tr></tbody></table></div></section></div>`;
  }
  function personDetail(c){
    c = c || root.state?.career || {};
    const p=(L.anyPerson?L.anyPerson(c,root.state.leaguePersonId,root.people||[]):L.person(c,root.state.leaguePersonId,root.people||[]));
    if(!p)return `<div class="fm-fullscreen-page"><div class="fm-fullscreen-topbar"><button type="button" class="fm-fullscreen-back-btn" data-action="hack-league-back" aria-label="返回上一页"><span class="fm-back-icon">←</span><span>返回</span></button></div><section class="fm-panel" style="max-width:800px;margin:40px auto;text-align:center"><h2>人员档案不可用</h2><p style="color:#a8c0b5">该成员可能尚未正式入职，或已离开当前阵容。</p><button type="button" class="hh-btn gold" data-action="hack-league-back">返回上一级页面</button></section></div>`;
    const x=L.club(c,p.clubId)||L.club(c,'player'),tab=root.state.leaguePersonTab||'overview';
    const intern=p.sourceIntern||(p.sourceId!=null?(root.people||[]).find(raw=>raw.id===p.sourceId):null);
    const tabs=[['overview','概览'],['personal','个人'],['performance','表现'],['career','生涯'],['comparison','对比']];
    if(p.archetype||p.sourceIntern)tabs.push(['archetype','性格与动机']);
    return `<div class="fm-fullscreen-page" id="person-fullscreen-root"><header class="fm-fullscreen-topbar"><button type="button" class="fm-fullscreen-back-btn" data-action="hack-league-back" title="返回上一页" aria-label="返回上一页"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg><span>返回</span></button><div class="fm-fullscreen-topbar-center"><strong class="fm-fullscreen-topbar-name">${E(p.name)}</strong></div><div class="fm-fullscreen-topbar-right"><span class="fm-fullscreen-club-tag">${badge(x)} ${E(x.name)}</span><span class="fm-fullscreen-esc-hint">按 ESC 快速返回</span></div></header><div class="fm-fullscreen-container"><section class="fm-person-hero" ${root.talentRarityAttrs?.(intern)||''} style="--club:${E(x.color)}">${portrait(p)}<div class="fm-person-title"><span class="hh-eyebrow">PLAYER REPORT</span><h1>${E(p.name)} ${root.talentRarityBadge?.(intern)||''}</h1><p>${E(p.roleLabel)} · ${p.age} 岁 · ${E(p.nationality)}</p><div><span>${badge(x)} ${E(x.name)}</span><span>${E(p.squadStatus)}</span>${p.talentTag?`<span class="fm-hero-talent-tag ${p.talentType==='wonderkid'?'fm-wonderkid-badge':p.talentType==='veteran'?'fm-veteran-badge':''}">${E(p.talentTag)}</span>`:''}${p.archetype?`<span class="fm-hero-archetype-tag" style="background:${p.archetype.bg||'#071211'};color:${p.archetype.color||'#b4da94'}">${p.archetype.badge||'原型'} · ${E(p.archetype.name)}</span>`:''}</div></div><div class="fm-person-contract"><span><small>身价</small><b>${money(p.value)}</b></span><span><small>薪资 / 合同</small><b>${p.wage?`${money(p.wage)} / 日`:'内部经理'} · ${E(p.contractEnd)}</b></span></div><div class="fm-person-rating"><span><small>当前能力</small>${stars(p.overall)}<b>${p.overall}</b></span><span><small>潜力上限${p.potential>p.overall?` (+${p.potential-p.overall})`:''}</small>${stars(p.potential,true,p.overall)}<b class="${p.potential>=90?'gold-score':''}">${p.potential}</b></span></div></section><nav class="fm-person-tabs">${tabs.map(([id,label])=>B('league-person-tab',label,`data-person-tab="${id}" aria-current="${tab===id?'page':'false'}"`,tab===id?'selected':'')).join('')}</nav><div class="fm-person-content tab-${tab}">${personPanel(p,tab,x)}</div></div></div>`;
  }

  function leaguePage(c,view){
    const normalized=routes[view]||'league-overview';
    if(normalized==='league-person')return personDetail(c);
    const body=normalized==='league-season'?seasonPage(c):normalized==='league-table'?tablePage(c):normalized==='league-fixtures'?fixtures(c):normalized==='league-clubs'?clubs(c):normalized==='league-club'?detail(c):overview(c);
    return `<section class="pl-league-page" data-league-view="${normalized}">${leagueHeader(c,normalized)}<div class="pl-league-body">${body}</div></section>`;
  }
  // 目前只有一个真实赛事（产品创新超级联赛）：任何旧入口都直接落到联赛概览页。
  function page(c,view){return leaguePage(c,routes[view]?view:'league-overview');}
  function handleAction(action,d){
    if(action==='hack-league-season-select'){root.state.leagueArchiveSeason=Number(d.season);root.state.leagueArchiveRound=30;root.state.leagueNextConfirm=false;return true;}
    if(action==='hack-league-archive-round'){root.state.leagueArchiveSeason=Number(d.season);root.state.leagueArchiveRound=Math.max(1,Math.min(30,Number(d.round)||30));return true;}
    if(action==='hack-league-next'){if(Number(d.season)!==L.ensure(root.state.career).season)throw Error('赛季已经切换。');root.state.leagueNextConfirm=true;return true;}
    if(action==='hack-league-next-cancel'){root.state.leagueNextConfirm=false;return true;}
    if(action==='hack-league-next-confirm'){if(!root.state.leagueNextConfirm)throw Error('请先查看新赛季安排。');L.startNextSeason(root.state.career,Number(d.season));root.LeagueMatchday.ensure(root.state.career);root.state.leagueNextConfirm=false;root.state.leagueRound=1;root.state.hackView='league-overview';delete root.state.combatLeagueReturn;root.persistCareer?.();return true;}
    if(action==='hack-league-season-claim'){L.claimSeasonReward(root.state.career,Number(d.season));root.persistCareer?.();return true;}
    if(action==='hack-league-exit'){root.state.page='office';root.state.lastGamePage='office';delete root.state.combatLeagueReturn;root.render?.();return true;}
    if(action==='hack-league-open'){root.state.hackView='league-overview';return true;}
    if(action==='hack-league-view'){root.state.hackView=d.view;return true;}
    if(action==='hack-league-round'){root.state.hackView='league-fixtures';root.state.leagueRound=Math.max(1,Math.min(30,Number(d.round)||1));return true;}
    if(action==='hack-league-club'){root.state.hackView='league-club';root.state.leagueClubId=d.club;return true;}
    if(action==='hack-league-person'){
      root.state.previousPage=root.state.page||'hackathon';
      root.state.previousHackView=(root.state.hackView!=='league-person')?root.state.hackView:'league-club';
      root.state.hackView='league-person';
      root.state.leaguePersonId=d.person;
      root.state.fullscreenPersonId=d.person;
      root.state.leaguePersonTab='overview';
      root.render?.();
      return true;
    }
    if(action==='hack-league-person-tab'){root.state.leaguePersonTab=d.personTab||d.tab||'overview';root.render?.();return true;}
    if(action==='hack-league-back'||action==='fullscreen-person-back'){
      delete root.state.fullscreenPersonId;
      root.state.hackView=root.state.previousHackView||(root.state.leagueClubId?'league-club':'league-overview');
      if(root.state.previousPage&&root.state.previousPage!=='hackathon'){
        root.state.page=root.state.previousPage;
        delete root.state.previousPage;
      }
      delete root.state.previousHackView;
      root.render?.();
      return true;
    }
    return false;
  }
  root.LeagueUI={page,table:standingsTable,handleAction};
})(window);
