/* 足球经理式赛事页面：赛事选择页 + 每项联赛独立档案页。 */
(function(root){
  'use strict';
  const L=root.League,E=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const B=(action,label,attrs='',cls='')=>`<button type="button" class="hh-btn ${cls}" data-action="hack-${action}" ${attrs}>${label}</button>`;
  const badge=(c,large=false)=>`<span class="pl-club-badge ${large?'large':''}" style="--club:${E(c.color)}">${E(c.short)}</span>`;
  const record=r=>`${r.won}胜 ${r.drawn}平 ${r.lost}负`;
  const routes={league:'league-overview','league-overview':'league-overview','league-table':'league-table','league-fixtures':'league-fixtures','league-clubs':'league-clubs','league-club':'league-club','league-person':'league-person'};
  // Physical atlas numbers are not contiguous (atlas 12 is excluded). Use the
  // same authoritative mapping as app.js avatars, never derive a filename by +1.
  const portrait=p=>{const id=Number.isInteger(p?.portraitId)?p.portraitId:0,sheet=root.InternPool?.PORTRAIT_SHEETS?.[Math.floor(id/6)]||1,local=id%6,px=(local%3)*50,py=local<3?0:100,isFile=typeof location!=='undefined'&&location.protocol==='file:',vQ=isFile?'':'?v=0.8.6',src=sheet===1?`assets/portraits.png${vQ}`:`assets/portraits_${sheet}.png${vQ}`;return `<span class="fm-person-portrait" role="img" aria-label="${E(p?.name||'成员')}的立绘"><span style="background-image:url('${src}');--px:${px}%;--py:${py}%"></span></span>`;};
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

  function standingsTable(c,limit=16){
    const rows=L.standings(c).slice(0,limit);
    return `<div class="pl-table-wrap"><table class="pl-table"><thead><tr><th>排名</th><th>俱乐部</th><th>赛</th><th>胜</th><th>平</th><th>负</th><th>得分</th><th>失分</th><th>净分</th><th>积分</th><th>近况</th></tr></thead><tbody>${rows.map((r,i)=>`<tr class="${r.id==='player'?'you':''}"><td><b>${i+1}</b></td><td>${B('league-club',`${badge(r.club)}<span><strong>${E(r.club.name)}</strong><small>${E(r.club.style)}</small></span>`,`data-club="${r.id}"`,'pl-club-link')}</td><td>${r.played}</td><td>${r.won}</td><td>${r.drawn}</td><td>${r.lost}</td><td>${r.for}</td><td>${r.against}</td><td>${r.diff>0?'+':''}${r.diff}</td><td><strong>${r.points}</strong></td><td><span class="pl-form">${r.form.length?r.form.slice(-5).map(x=>`<i class="${x}">${x==='W'?'胜':x==='D'?'平':'负'}</i>`).join(''):'—'}</span></td></tr>`).join('')}</tbody></table></div>`;
  }

  function competitionHome(c){
    const l=L.ensure(c),next=Math.max(1,l.currentRound+1);
    return `<section class="fm-center-head"><div><span class="hh-eyebrow">COMPETITIONS</span><h1>赛事中心</h1><p>选择一项赛事进入专属页面。每项联赛独立保存赛季、积分榜、赛程、参赛俱乐部与历史荣誉。</p></div><div class="fm-center-count"><b>3</b><small>项赛事</small></div></section><div class="fm-competition-grid"><article class="fm-competition-card featured"><div class="fm-competition-cover"><span class="fm-league-crest">超</span><div><small>企业赛事 · 第一级</small><h2>产品创新超级联赛</h2><p>16 支俱乐部 · 双循环 · 30 轮</p></div></div><div class="fm-competition-body"><div><span>当前阶段</span><b>${l.status==='preseason'?'季前注册':`第 ${l.currentRound} 轮结束`}</b></div><div><span>下一轮</span><b>第 ${next} 轮</b></div><div><span>比赛总数</span><b>240 场</b></div></div><footer><p>固定俱乐部、积分榜、主客场赛程与长期荣誉。</p>${B('league-open','进入联赛页面 →','','gold')}</footer></article><article class="fm-competition-card"><div class="fm-competition-cover internal"><span class="fm-league-crest">邀</span><div><small>公司内部赛事</small><h2>部门创新邀请赛</h2><p>4 支代表队 · 48 小时开发赛</p></div></div><div class="fm-competition-body"><div><span>赛制</span><b>同题竞赛</b></div><div><span>报名</span><b>2 行动力</b></div><div><span>周期</span><b>5 工作日</b></div></div><footer><p>选拔公司代表阵容，保留原有实时指挥玩法。</p>${B('view','进入内部赛 →','data-view="details"')}</footer></article><article class="fm-competition-card"><div class="fm-competition-cover awards"><span class="fm-league-crest">奖</span><div><small>月度经营荣誉</small><h2>向光奖</h2><p>增长 · 口碑 · 交付</p></div></div><div class="fm-competition-body"><div><span>周期</span><b>每月</b></div><div><span>依据</span><b>经营数据</b></div><div><span>组别</span><b>三级</b></div></div><footer><p>根据真实产品经营结果参与月度行业评选。</p>${B('awards','查看向光奖 →')}</footer></article></div>`;
  }

  function leagueHeader(c,view){
    const l=L.ensure(c),tabs=[['league-overview','概览'],['league-table','积分榜'],['league-fixtures','赛程与结果'],['league-clubs','俱乐部']];
    return `<section class="fm-league-head"><div class="fm-league-crest large">超</div><div class="fm-league-title"><button data-action="hack-league-view" data-view="competitions">赛事中心</button><span>›</span><small>企业赛事 · 第一级</small><h1>${E(l.name)}</h1><p>第 ${l.season} 赛季　·　中国产品赛区　·　16 支俱乐部　·　30 轮</p></div><div class="fm-league-status"><small>赛事状态</small><b>${l.status==='preseason'?'季前注册':'赛季进行中'}</b><span>${l.status==='preseason'?'首轮赛程已生成':`已完成 ${l.currentRound} 轮`}</span></div></section><nav class="fm-league-tabs">${tabs.map(([id,label])=>{const active=view===id||(id==='league-clubs'&&(view==='league-club'||view==='league-person'));return B('league-view',label,`data-view="${id}" aria-current="${active?'page':'false'}"`,active?'selected':'');}).join('')}</nav>`;
  }

  function nextFixtures(c,round){
    return `<div class="fm-fixture-mini">${L.fixtures(c,round).slice(0,4).map(m=>{const h=L.club(c,m.home),a=L.club(c,m.away),you=m.home==='player'||m.away==='player';return `<div class="${you?'you':''}"><span>${E(h.name)}</span><b>${m.status==='scheduled'?'VS':`${m.homeScore}–${m.awayScore}`}</b><span>${E(a.name)}</span></div>`;}).join('')}</div>`;
  }

  function overview(c){
    const l=L.ensure(c),next=Math.max(1,l.currentRound+1),matches=L.fixtures(c,next),mine=matches.find(m=>m.home==='player'||m.away==='player'),opp=mine?L.club(c,mine.home==='player'?mine.away:mine.home):null;
    return `<div class="fm-dashboard"><main><section class="fm-panel"><header><div><span class="hh-eyebrow">LEAGUE TABLE</span><h2>积分榜</h2></div>${B('league-view','完整积分榜 →','data-view="league-table"')}</header>${standingsTable(c,8)}</section><section class="fm-panel"><header><div><span class="hh-eyebrow">FIXTURES</span><h2>第 ${next} 轮</h2></div>${B('league-view','全部赛程 →','data-view="league-fixtures"')}</header>${nextFixtures(c,next)}</section></main><aside>${opp?`<section class="fm-panel fm-next-match"><span class="hh-eyebrow">YOUR NEXT MATCH</span><div class="fm-versus"><div>${badge(L.club(c,'player'),true)}<b>${E(c.company?.name||'你的公司')}</b></div><em>VS<small>第 ${next} 轮</small></em><div>${badge(opp,true)}<b>${E(opp.name)}</b></div></div><p>${E(opp.style)} · ${E(opp.focus)}</p>${B('league-club','查看对手报告 →',`data-club="${opp.id}"`)}</section>`:''}<section class="fm-panel fm-profile"><span class="hh-eyebrow">COMPETITION PROFILE</span><dl><dt>参赛球队</dt><dd>16</dd><dt>比赛轮次</dt><dd>30</dd><dt>总比赛数</dt><dd>240</dd><dt>积分规则</dt><dd>胜 3 / 平 1 / 负 0</dd><dt>同分顺序</dt><dd>净评审分、总得分、交锋</dd><dt>当前冠军</dt><dd>首赛季待定</dd></dl></section><section class="fm-panel fm-news"><span class="hh-eyebrow">COMPETITION NEWS</span><h3>首赛季完整赛程公布</h3><p>16 支俱乐部已经完成注册。每队将进行 15 个主场和 15 个客场。</p><small>赛事办公室 · 第 ${c.day||1} 个工作日</small></section></aside></div>`;
  }

  function tablePage(c){return `<section class="fm-panel fm-full-table"><header><div><span class="hh-eyebrow">STANDINGS</span><h2>联赛积分榜</h2><p>排名依次比较积分、净评审分、总评审分与相互战绩。</p></div><div class="fm-table-legend"><i></i>冠军　<i></i>杯赛资格　<i></i>降级区</div></header>${standingsTable(c)}<footer><span>冠</span>第 1 名获得联赛冠军　<span>杯</span>前 4 名获得高级杯赛资格　<span>降</span>最后 2 名进入降级区</footer></section>`;}

  function fixtures(c){
    const l=L.ensure(c),selected=Math.max(1,Math.min(30,Number(root.state.leagueRound)||Math.max(1,l.currentRound+1))),matches=L.fixtures(c,selected);root.state.leagueRound=selected;
    return `<section class="fm-panel"><header><div><span class="hh-eyebrow">FIXTURES & RESULTS</span><h2>赛程与结果</h2><p>每轮 8 场。第二循环交换主客场，所有对手交锋两次。</p></div></header><div class="pl-round-picker">${B('league-round','← 上一轮',`data-round="${selected-1}" ${selected===1?'disabled':''}`)}<div><small>比赛轮次</small><strong>第 ${selected} / 30 轮</strong></div>${B('league-round','下一轮 →',`data-round="${selected+1}" ${selected===30?'disabled':''}`)}</div><section class="pl-fixture-list">${matches.map((m,i)=>{const home=L.club(c,m.home),away=L.club(c,m.away),you=m.home==='player'||m.away==='player';return `<article class="hh-panel ${you?'you':''}"><span>${String(i+1).padStart(2,'0')}</span><div>${B('league-club',`${badge(home)}<b>${E(home.name)}</b>`,`data-club="${home.id}"`,'pl-fixture-club')}<em>VS</em>${B('league-club',`<b>${E(away.name)}</b>${badge(away)}`,`data-club="${away.id}"`,'pl-fixture-club away')}</div><small>${m.status==='scheduled'?'待赛':`${m.homeScore} — ${m.awayScore}`}${you?' · 你的比赛':''}</small></article>`;}).join('')}</section></section>`;
  }

  function clubs(c){
    const all=L.all(c);
    return `<section class="fm-panel"><header><div><span class="hh-eyebrow">CLUB DIRECTORY</span><h2>参赛俱乐部</h2><p>16 支固定球队拥有独立打法、招牌能力与长期赛事记录。</p></div><span class="fm-count-chip">16 CLUBS</span></header><div class="pl-club-grid">${all.map(x=>`<article class="hh-panel pl-club-card ${x.you?'you':''}"><header>${badge(x,true)}<div><span class="hh-eyebrow">${E(x.city)} / ${E(x.tier)}</span><h2>${E(x.name)}</h2><p>${E(x.focus)}</p></div><strong>${x.strength}<small>综合评估</small></strong></header><blockquote>“${E(x.motto)}”</blockquote><div class="pl-mini-ratings">${Object.entries(L.METRICS).map(([k,n])=>`<span><small>${n}</small><b>${x.ratings[k]}</b></span>`).join('')}</div><footer><span>${E(x.style)}</span>${B('league-club','查看俱乐部 →',`data-club="${x.id}"`)}</footer></article>`).join('')}</div></section>`;
  }

  function detail(c){
    const x=L.club(c,root.state.leagueClubId)||L.club(c,'player'),l=L.ensure(c),row=l.table[x.id],roles={product:Math.round(x.ratings.insight*.55+x.ratings.pitch*.45),dev:Math.round(x.ratings.delivery*.5+x.ratings.stability*.5),research:x.ratings.insight,intel:Math.round(x.ratings.novelty*.65+x.ratings.insight*.35),pitch:x.ratings.pitch},members=L.squad(c,x.id,root.people||[]);
    const help=`<button type="button" class="fm-help" aria-label="查看${E(x.name)}俱乐部说明">?<span class="fm-help-pop right"><b>${E(x.style)} · ${E(x.focus)}</b><p>${E(x.about)}</p><p>“${E(x.motto)}”</p><small>招牌能力：${E(x.trait)}</small></span></button>`;
    const recordHelp=`<button type="button" class="fm-help" aria-label="查看赛季数据说明">?<span class="fm-help-pop right"><b>赛季数据说明</b><p>${l.status==='preseason'?'当前处于季前注册，历史交锋将在开赛后生成。':'比赛结果已经计入积分榜。'}</p><small>积分相同时依次比较净评审分、总评审分与相互战绩。</small></span></button>`;
    return `<div class="fm-club-detail"><div class="hh-breadcrumb">${B('league-view','← 参赛俱乐部','data-view="league-clubs"')}<span>/ ${E(x.name)}</span></div><section class="pl-club-hero pl-club-hero-compact" style="--club:${E(x.color)}">${badge(x,true)}<div><span class="hh-eyebrow">${E(x.city)} / ${E(x.tier)}</span><h1>${E(x.name)}</h1><p>${E(x.style)} · ${E(x.focus)}</p></div><div class="pl-club-score"><strong>${x.strength}<small>综合评估</small></strong>${help}</div></section><section class="fm-club-strip"><div class="fm-club-record"><small>赛季战绩</small><b>${record(row)}</b></div><div class="fm-club-stat"><b>${row.points}</b><small>积分</small></div><div class="fm-club-stat"><b>${row.for}</b><small>得分</small></div><div class="fm-club-stat"><b>${row.against}</b><small>失分</small></div><div class="fm-club-stat"><b>${row.diff>0?'+':''}${row.diff}</b><small>净胜</small></div>${recordHelp}</section><section class="fm-panel fm-squad-panel"><header><div><span class="hh-eyebrow">FIRST TEAM</span><h2>一线队阵容</h2></div><span class="fm-count-chip">${members.length} PLAYERS</span></header><div class="fm-squad-table"><div class="fm-squad-head"><span>人员</span><span>岗位</span><span>状态</span><span>能力</span><span>潜力</span><span>身价</span></div>${members.map(p=>`<button type="button" class="fm-squad-row" data-action="hack-league-person" data-person="${E(p.id)}"><span class="fm-squad-name">${portrait(p)}<span><strong>${E(p.name)}</strong><small>${E(p.school)} · ${p.age} 岁</small></span></span><span><b>${E(p.roleLabel)}</b><small>${E(p.secondaryRoles?.join(' / ')||'综合岗位')}</small></span><span><b>${E(p.squadStatus)}</b><small>状态 ${p.fitness}</small></span><span>${stars(p.overall)}<b>${p.overall}</b></span><span>${stars(p.potential,true,p.overall)}<b>${p.potential}</b></span><span><b>${money(p.value)}</b><small>估值</small></span></button>`).join('')||'<div class="fm-squad-empty">完成招聘并等待成员入职后，人员会出现在这里。</div>'}</div></section><section class="fm-panel fm-tactics-compact"><header><div><span class="hh-eyebrow">TACTICAL PROFILE</span><h2>五岗阵容评估</h2></div></header><div class="pl-role-grid">${Object.entries(roles).map(([k,v])=>`<article><span>${L.ROLE_NAMES[k]}</span><b>${v}</b><i><em style="width:${v}%;background:${E(x.color)}"></em></i></article>`).join('')}</div></section></div>`;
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
    const tabs=[['overview','概览'],['personal','个人'],['performance','表现'],['career','生涯'],['comparison','对比']];
    if(p.archetype||p.sourceIntern)tabs.push(['archetype','性格与动机']);
    return `<div class="fm-fullscreen-page" id="person-fullscreen-root"><header class="fm-fullscreen-topbar"><button type="button" class="fm-fullscreen-back-btn" data-action="hack-league-back" title="返回上一页" aria-label="返回上一页"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg><span>返回</span></button><div class="fm-fullscreen-topbar-center"><strong class="fm-fullscreen-topbar-name">${E(p.name)}</strong></div><div class="fm-fullscreen-topbar-right"><span class="fm-fullscreen-club-tag">${badge(x)} ${E(x.name)}</span><span class="fm-fullscreen-esc-hint">按 ESC 快速返回</span></div></header><div class="fm-fullscreen-container"><section class="fm-person-hero" style="--club:${E(x.color)}">${portrait(p)}<div class="fm-person-title"><span class="hh-eyebrow">PLAYER REPORT</span><h1>${E(p.name)}</h1><p>${E(p.roleLabel)} · ${p.age} 岁 · ${E(p.nationality)}</p><div><span>${badge(x)} ${E(x.name)}</span><span>${E(p.squadStatus)}</span>${p.talentTag?`<span class="fm-hero-talent-tag ${p.talentType==='wonderkid'?'fm-wonderkid-badge':p.talentType==='veteran'?'fm-veteran-badge':''}">${E(p.talentTag)}</span>`:''}${p.archetype?`<span class="fm-hero-archetype-tag" style="background:${p.archetype.bg||'#071211'};color:${p.archetype.color||'#b4da94'}">${p.archetype.badge||'原型'} · ${E(p.archetype.name)}</span>`:''}</div></div><div class="fm-person-contract"><span><small>身价</small><b>${money(p.value)}</b></span><span><small>薪资 / 合同</small><b>${p.wage?`${money(p.wage)} / 日`:'内部经理'} · ${E(p.contractEnd)}</b></span></div><div class="fm-person-rating"><span><small>当前能力</small>${stars(p.overall)}<b>${p.overall}</b></span><span><small>潜力上限${p.potential>p.overall?` (+${p.potential-p.overall})`:''}</small>${stars(p.potential,true,p.overall)}<b class="${p.potential>=90?'gold-score':''}">${p.potential}</b></span></div></section><nav class="fm-person-tabs">${tabs.map(([id,label])=>B('league-person-tab',label,`data-person-tab="${id}" aria-current="${tab===id?'page':'false'}"`,tab===id?'selected':'')).join('')}</nav><div class="fm-person-content tab-${tab}">${personPanel(p,tab,x)}</div></div></div>`;
  }

  function leaguePage(c,view){
    const normalized=routes[view]||'league-overview';
    if(normalized==='league-person')return personDetail(c);
    const body=normalized==='league-table'?tablePage(c):normalized==='league-fixtures'?fixtures(c):normalized==='league-clubs'?clubs(c):normalized==='league-club'?detail(c):overview(c);
    return `${leagueHeader(c,normalized)}${body}`;
  }
  function page(c,view){return view==='competitions'?competitionHome(c):leaguePage(c,view);}
  function handleAction(action,d){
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
