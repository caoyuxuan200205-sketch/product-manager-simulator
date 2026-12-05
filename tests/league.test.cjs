const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function boot(){
  const ctx={console,state:{hackView:'league',career:{day:1,company:{id:'unicorn',name:'向光科技'}}}};ctx.window=ctx;vm.createContext(ctx);
  for(const f of ['league.js','league-ui.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',f),'utf8'),ctx);
  return {ctx,c:ctx.state.career,L:ctx.League,UI:ctx.LeagueUI};
}
test('联赛接入玩家公司与十五家真实企业',()=>{const x=boot(),clubs=x.L.all(x.c);assert.equal(clubs.length,16);assert.equal(clubs[0].id,'player');for(const name of ['腾讯','美团','京东','快手','华为','小红书','携程集团'])assert.ok(clubs.some(c=>c.name===name),name);assert.equal(new Set(clubs.map(c=>c.id)).size,16);});
test('季前同分时保持注册顺序，让玩家公司清晰显示在积分榜首行',()=>{const x=boot(),rows=x.L.standings(x.c);assert.equal(rows[0].id,'player');assert.equal(rows[0].club.name,'向光科技');});
test('十六队双循环生成三十轮二百四十场',()=>{const x=boot(),l=x.L.ensure(x.c),games=l.rounds.flat();assert.equal(l.rounds.length,30);assert.ok(l.rounds.every(r=>r.length===8));assert.equal(games.length,240);for(const id of l.clubIds){assert.equal(games.filter(m=>m.home===id||m.away===id).length,30);assert.equal(games.filter(m=>m.home===id).length,15);assert.equal(games.filter(m=>m.away===id).length,15);}});
test('每对俱乐部恰好交锋两次并交换主客场',()=>{const x=boot(),games=x.L.ensure(x.c).rounds.flat(),seen=new Map();for(const m of games){assert.notEqual(m.home,m.away);const key=[m.home,m.away].sort().join('|'),list=seen.get(key)||[];list.push(`${m.home}>${m.away}`);seen.set(key,list);}assert.equal(seen.size,120);for(const list of seen.values()){assert.equal(list.length,2);assert.notEqual(list[0],list[1]);}});
test('积分榜和俱乐部页面展示完整联赛信息',()=>{const x=boot(),html=x.UI.page(x.c,'league'),clubs=x.UI.page(x.c,'league-clubs');assert.match(html,/16 支队伍/);assert.match(html,/30 轮/);assert.match(html,/我的赛季/);assert.match(html,/向光科技/);assert.match(clubs,/腾讯/);assert.match(clubs,/京东/);assert.match(clubs,/快手/);assert.equal((clubs.match(/pl-club-card/g)||[]).length,16);});
test('可切换轮次与进入俱乐部详情',()=>{const x=boot();assert.equal(x.UI.handleAction('hack-league-round',{round:'30'}),true);assert.equal(x.ctx.state.leagueRound,30);assert.match(x.UI.page(x.c,'league-fixtures'),/第 30 \/ 30 轮/);x.UI.handleAction('hack-league-club',{club:'jd'});assert.equal(x.ctx.state.hackView,'league-club');assert.match(x.UI.page(x.c,'league-club'),/供应链铁壁/);});
test('赛事只保留产品创新超级联赛，旧赛事入口一律落到联赛专页',()=>{const x=boot(),legacy=x.UI.page(x.c,'competitions'),league=x.UI.page(x.c,'league-overview');assert.equal(legacy,league);assert.doesNotMatch(legacy,/部门创新邀请赛/);assert.doesNotMatch(legacy,/向光奖/);assert.doesNotMatch(legacy,/选择一项赛事进入专属页面/);assert.doesNotMatch(legacy,/data-view="competitions"/);assert.match(legacy,/fm-league-tabs/);assert.match(league,/企业赛事 · 第一级/);assert.match(league,/概览/);assert.match(league,/积分榜/);assert.match(league,/赛程与结果/);assert.match(league,/俱乐部/);assert.match(league,/下一场 · 第 1 轮/);});
test('十五家 AI 俱乐部各自生成稳定的八人阵容',()=>{const x=boot(),l=x.L.ensure(x.c);assert.equal(l.players.length,120);assert.equal(new Set(l.players.map(p=>p.id)).size,120);for(const club of x.L.CLUBS){const squad=x.L.squad(x.c,club.id);assert.equal(squad.length,8,club.name);assert.ok(squad.every(p=>p.clubId===club.id&&p.name&&p.roleLabel));assert.ok(squad.every(p=>p.overall>=45&&p.potential>=p.overall));}const before=JSON.stringify(x.L.squad(x.c,'tencent'));assert.equal(JSON.stringify(x.L.squad(x.c,'tencent')),before);});
test('玩家阵容包含本人和已入职成员，并排除尚未入职候选人',()=>{const x=boot(),people=[{id:3,name:'林同学',state:'已入职',age:22,school:'清华大学',major:'人工智能',role:'AI 产品实习生',portraitId:3,realAbilities:{product:80,ai:90,data:75,execution:82}},{id:4,name:'周同学',state:'待入职',realAbilities:{product:80,ai:80,data:80,execution:80}}],s=x.L.squad(x.c,'player',people);assert.equal(s.length,2);assert.equal(s[0].id,'player_manager');assert.equal(s[1].id,'talent_3');assert.equal(x.L.person(x.c,'talent_3',people).name,'林同学');assert.equal(x.L.person(x.c,'talent_4',people),null);});
test('人物详情的对比页公开与战术名单相同的五岗适配公式',()=>{
  const x=boot();vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist/hackathon.js'),'utf8'),x.ctx);
  x.ctx.people=[];x.ctx.state.leaguePersonId='player_manager';x.ctx.state.leaguePersonTab='comparison';
  const html=x.UI.page(x.c,'league-person'),player=x.L.person(x.c,'player_manager',[]);
  assert.match(html,/邀请赛五岗适配/);
  for(const [role,r] of Object.entries(x.ctx.Hackathon.ROLES)){
    assert.match(html,new RegExp(r.name));
    assert.match(html,new RegExp(`<b>${Math.round(x.ctx.Hackathon.ability(player,role))}</b>`));
  }
  assert.match(html,/产品 55% \+ 执行 45%/);
});
test('俱乐部名单可点击进入完整人员档案并切换页签',()=>{const x=boot();x.ctx.people=[];x.UI.handleAction('hack-league-club',{club:'jd'});const club=x.UI.page(x.c,'league-club'),member=x.L.squad(x.c,'jd')[0];assert.equal((club.match(/fm-squad-row/g)||[]).length,8);assert.match(club,/data-action="hack-league-person"/);assert.match(club,new RegExp(member.name));x.UI.handleAction('hack-league-person',{person:member.id});assert.equal(x.ctx.state.hackView,'league-person');const profile=x.UI.page(x.c,'league-person');assert.match(profile,new RegExp(member.name));assert.match(profile,/专业能力/);assert.match(profile,/概览/);assert.match(profile,/个人/);assert.match(profile,/表现/);assert.match(profile,/生涯/);assert.match(profile,/对比/);assert.match(profile,/data-person-tab="comparison"/);assert.doesNotMatch(profile,/data-tab="comparison"/);x.UI.handleAction('hack-league-person-tab',{personTab:'performance'});assert.match(x.UI.page(x.c,'league-person'),/赛季表现/);});
test('俱乐部页使用紧凑摘要并将长说明收进悬浮帮助',()=>{const x=boot();x.ctx.people=[];x.UI.handleAction('hack-league-club',{club:'alibaba'});const html=x.UI.page(x.c,'league-club');assert.match(html,/pl-club-hero-compact/);assert.match(html,/fm-club-strip/);assert.equal((html.match(/class="fm-help"/g)||[]).length,2);assert.match(html,/招牌能力：进入交付中后程后/);assert.match(html,/一线队阵容/);assert.doesNotMatch(html,/hh-detail-columns/);});
test('人员档案升级为独立全屏页面，具备左上角返回图标且支持检索公司任意实习生',()=>{
  const x=boot();
  x.ctx.people=[{id:12,name:'苏慕云',state:'待面试',age:21,school:'浙江大学',major:'工业设计',role:'用户研究实习生',portraitId:12,archetypeId:'hidden_genius',realAbilities:{product:75,ai:70,data:82,execution:68}}];
  x.UI.handleAction('hack-league-club',{club:'tencent'});
  x.UI.handleAction('hack-league-person',{person:'talent_12'});
  assert.equal(x.ctx.state.hackView,'league-person');
  assert.equal(x.ctx.state.fullscreenPersonId,'talent_12');
  const page=x.UI.page(x.c,'league-person');
  assert.match(page,/fm-fullscreen-page/);
  assert.match(page,/fm-fullscreen-back-btn/);
  assert.match(page,/data-action="hack-league-back"/);
  assert.match(page,/苏慕云/);
  assert.match(page,/用户研究/);
  assert.match(page,/PLAYER REPORT/);
  // 点击返回图标恢复先前视图
  x.UI.handleAction('hack-league-back',{});
  assert.equal(x.ctx.state.hackView,'league-club');
  assert.equal(x.ctx.state.fullscreenPersonId,undefined);
});
test('联赛选手的 CA 与 PA 拉开鲜明差距，包含高潜妖人与即战力老将',()=>{
  const x=boot(),l=x.L.ensure(x.c);
  assert.equal(l.players.length,120);
  assert.ok(l.players.every(p=>p.potential>=p.overall));
  const gaps=l.players.map(p=>p.potential-p.overall);
  const maxGap=Math.max(...gaps),minGap=Math.min(...gaps);
  assert.ok(maxGap>=30,`最大差距应达到 30+，当前为 ${maxGap}`);
  assert.ok(minGap<=2,`最小差距应小于等于 2，当前为 ${minGap}`);
  const wonderkids=l.players.filter(p=>p.talentType==='wonderkid'||(p.potential-p.overall>=25&&p.potential>=92));
  assert.equal(wonderkids.length,15,'15家俱乐部各应有1位绝代妖人');
  assert.ok(wonderkids.every(p=>p.age<=22&&p.potential>=92&&p.overall<=70));
  const veterans=l.players.filter(p=>p.talentType==='veteran'||(p.overall>=85&&p.potential-p.overall<=2));
  assert.ok(veterans.length>=15,'应有老将导师队伍');
  assert.ok(veterans.every(p=>p.age>=30&&p.overall>=85));
});
test('实习生原型差异化潜能映射：高潜小白具备巨幅空间，包装大师天花板受限',()=>{
  const x=boot();
  const beginner={id:101,name:'白小白',archetypeId:'sincere_beginner',realAbilities:{product:42,ai:50,data:45,execution:82}};
  const genius={id:102,name:'莫扫地',archetypeId:'hidden_genius',realAbilities:{product:78,ai:95,data:92,execution:94}};
  const packager={id:103,name:'包总监',archetypeId:'packaging_master',realAbilities:{product:48,ai:42,data:50,execution:54}};
  const mBeginner=x.L.ownMember(x.c,beginner);
  const mGenius=x.L.ownMember(x.c,genius);
  const mPackager=x.L.ownMember(x.c,packager);
  assert.ok(mBeginner.potential>=88&&mBeginner.potential-mBeginner.overall>=32,`小白应具备32+差距高潜: ${mBeginner.potential-mBeginner.overall}`);
  assert.ok(mGenius.potential>=95,`扫地僧潜力应达到95+: ${mGenius.potential}`);
  assert.ok(mPackager.potential<=72,`包装大师潜力应封顶在72以内: ${mPackager.potential}`);
});
test('星级系统支持半星与金色高潜发光，并在档案展示潜力空间与专属徽章',()=>{
  const x=boot();
  x.ctx.people=[{id:88,name:'林凌霄',state:'已入职',age:19,school:'清华大学',major:'计算机科学与技术',role:'AI 原型开发',portraitId:15,archetypeId:'sincere_beginner',realAbilities:{product:45,ai:55,data:45,execution:80}}];
  x.UI.handleAction('hack-league-person',{person:'talent_88'});
  const page=x.UI.page(x.c,'league-person');
  assert.match(page,/gold-potential/);
  assert.match(page,/潜力上限 \(\+\d+\)/);
  assert.match(page,/绝代新星/);
  assert.match(page,/fm-wonderkid-badge/);
});
test('项目科技树培养上限与原型潜能天花板紧密对齐',()=>{
  const ctx={console,state:{career:{day:1,projects:[],people:[]}}};
  ctx.window=ctx;vm.createContext(ctx);
  const pCode=fs.readFileSync(path.join(__dirname,'../dist/project.js'),'utf8');
  vm.runInContext(pCode,ctx);
  const P=ctx.Project;
  const c={day:1,projects:[],spine:{boss:{trust:60}}};
  const people=[
    {id:1,archetypeId:'sincere_beginner',archetype:{id:'sincere_beginner',realAbilities:{product:42,ai:50,data:45,execution:82}}},
    {id:2,archetypeId:'packaging_master',archetype:{id:'packaging_master',realAbilities:{product:48,ai:42,data:50,execution:54}}}
  ];
  P.ensure(c,people);
  const beginner=people[0],packager=people[1];
  const beginnerPa=P.average(beginner.development.caps);
  const packagerPa=P.average(packager.development.caps);
  assert.ok(beginnerPa>=88,`高潜小白培养天花板应达到88+: ${beginnerPa}`);
  assert.ok(packagerPa<=70,`包装大师培养天花板应受限于70以内: ${packagerPa}`);
});
test('支持FM心智数值、职场习惯特质与更衣室地位的前端完整展示',()=>{
  const x=boot();
  const tencentP=x.L.squad(x.c,'tencent')[0];
  assert.ok(tencentP.attributes.fmMental,'具备FM心智属性组');
  assert.ok(tencentP.attributes.fmMental['交付稳定性']>=80,'老将具备高交付稳定性');
  assert.ok(tencentP.traits&&tencentP.traits.length>=1,'老将具备特质标签');
  assert.equal(tencentP.hierarchy,'领袖核心','老将队长为领袖核心');
  assert.ok(tencentP.constitution,'具备体质倾向');

  x.UI.handleAction('hack-league-person',{person:tencentP.id});
  const page=x.UI.page(x.c,'league-person');
  assert.match(page,/核心心智 \(FM基准\)/);
  assert.match(page,/交付稳定性/);
  assert.match(page,/关键战心理/);
  assert.match(page,/自驱职业素养/);
  assert.match(page,/逆境意志/);
  assert.match(page,/抗脆耐受度/);
  assert.match(page,/跨界适应力/);
  assert.match(page,/行为偏好与习惯特质/);
  assert.match(page,/更衣室地位/);
  assert.match(page,/体质倾向/);
});


test('联赛十六家公司全部使用本地图标，玩家公司使用原创队徽',()=>{
 const x=boot(),html=x.UI.page(x.c,'league-table');
 const images=[...html.matchAll(/<img src="(assets\/league-companies\/[^"<>]+)"/g)].map(m=>m[1]);
 assert.equal(images.length,16);assert.equal(new Set(images).size,16);
 for(const src of images){const data=fs.readFileSync(path.join(__dirname,'../dist',src));if(src.endsWith('.webp')){assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');}else assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a');}
 for(const club of ['huawei','xiaomi']){x.ctx.state.leagueClubId=club;const detail=x.UI.page(x.c,'league-club');assert.match(detail,new RegExp('league-companies/'+club+'-generated-v1.png'));}
 assert.match(html,/aria-label="向光科技标志"[^>]*>.*?src="assets\/league-companies\/player-company-v1.png"/);
 x.ctx.state.leagueClubId='player';x.c.company.name='自定义玩家公司';const detail=x.UI.page(x.c,'league-club');assert.match(detail,/aria-label="自定义玩家公司标志"/);assert.match(detail,/assets\/league-companies\/player-company-v1.png/);
});

test('联赛入口与专页使用同一个互联网徽标，赛季并列在标题旁',()=>{
 const x=boot(),home=x.UI.page(x.c,'competitions'),league=x.UI.page(x.c,'league-table');
 for(const html of [home,league]){assert.match(html,/assets\/league-emblem-internet-v1.png/);assert.match(html,/aria-label="产品创新超级联赛徽标"/);assert.doesNotMatch(html,/>超<\//);}
 assert.match(league,/pl-league-title-row/);assert.match(league,/<span>SUPER LEAGUE · <\/span>S1/);
});
