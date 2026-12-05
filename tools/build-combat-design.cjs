// Authoring data only. Never imported by the formal game or its asset manifest.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ROOT=path.resolve(__dirname,'..');global.window=global;
const Pool=require('../dist/internPool.js');require('../dist/orgchart.js');
const skills={},profiles={};
const D=(power,scope='target',extra={})=>({type:'damage',power,scope,...extra});
const S=(factor=1,scope='target')=>({type:'shield',factor,scope});
const H=(factor=1,scope='target')=>({type:'heal',factor,scope});
const A=(status,value,scope='target',extra={})=>({type:'apply',status,value,scope,...extra});
const C=(scope='target',count=1)=>({type:'cleanse',scope,count});
const R=(scope='target',count=1)=>({type:'dispel',scope,count});
const X=value=>({type:'recoil',value,scope:'self'});
function add(id,name,stat,target,cd,effects,desc,flavor,fx='impact',source='原创职场演绎'){
 assert.ok(!skills[id],id);skills[id]={id,name,stat,target,cooldown:cd,effects,desc,flavor,fx,source,
   recoveryCost:effects.some(e=>e.type==='heal'||e.status==='regen')?1:0};return id;
}
add('strike','在吗？','best','enemy',0,[D(1)],'对一名对手造成基础伤害。无冷却，固定携带。','消息虽短，压迫感很长。','message');
add('burst','需求对齐','product','enemy',2,[D(1.5)],'对一名对手造成 150% 基础伤害。','把问题一次说清楚。','impact');
add('guard','已读不回','execution','self',2,[S(1,'self')],'获得护盾。护盾总量最多 40，持续到吸收完毕。','看见了，先保护一下自己。','shield');
add('heal','奶茶续命','execution','ally',3,[H(.85)],'恢复一名存活队友的生命；消耗 1 次恢复额度。','冰块不算回血量。','cup');
const archetypes={
 packaging_master:{name:'包装大师',role:'削弱与鼓舞',plan:'用软削弱压制对手，用护盾与增伤支持队友。',ids:[]},
 hidden_genius:{name:'宝藏天才',role:'蓄力与稳定输出',plan:'让出一个输出窗口，换取可预见的重击；队友可保护蓄力者。',ids:[]},
 overachiever:{name:'高能卷王',role:'自损爆发',plan:'以明确的生命代价换取火力，自损不会退场，但会给敌方留下收割机会。',ids:[]},
 gold_plated_hopper:{name:'镀金跑路党',role:'自保与收割',plan:'观察血线再出手；保命占用行动，不能同时得到高输出。',ids:[]},
 rebel_geek:{name:'刺头技术狂',role:'破盾与反制',plan:'克制护盾和强化，但不封锁对方行动。',ids:[]},
 sincere_beginner:{name:'真诚高潜小白',role:'有限成长与救场',plan:'用有限的局内叠层换取后程输出，恢复帮助弱队友留在场上。',ids:[]}
};
function arch(key,...args){const id=add(...args);archetypes[key].ids.push(id);return id;}
arch('packaging_master','p_jargon','黑话轰炸','product','enemy',2,[D(.65),A('weak',.2)],'造成 65% 伤害，使目标下次攻击伤害降低 20%。','颗粒度还没对齐，气势先对齐了。','word-cloud');
arch('packaging_master','p_pptcar','PPT 造车','execution','self',3,[S(.65,'self'),A('focus',.3,'self')],'获得少量护盾，下次攻击伤害提高 30%。','实车未到，防护先到。','slide');
arch('packaging_master','p_pie','画大饼','product','ally',3,[A('focus',.3),S(.35)],'使一名队友下次攻击提高 30%，并获得少量护盾。','这个饼至少能挡一下。','pie');
arch('packaging_master','p_leading','遥遥领先','product','all-allies',4,[A('focus',.2,'allies')],'全队下次攻击伤害提高 20%；不能与其他攻击强化相加。','领先的不是行动次数。','spotlight');
arch('hidden_genius','g_heavysword','重剑无锋','ai','enemy',2,[D(1.25,'target',{bypass:.25})],'造成 125% 伤害，其中 25% 绕过护盾。','普通光效，硬核结果。','blade');
arch('hidden_genius','g_silent','闷声发大财','ai','self',3,[A('charge',.8,'self'),S(.4,'self')],'获得少量护盾；下次单体攻击提高 80%，有效至自己第二次行动结束。','先不说，等我做出来。','charge');
arch('hidden_genius','g_monk','扫地僧','execution','all-allies',4,[C('allies'),S(.45,'allies')],'全队各清除 1 个减益，并获得少量护盾。','场面很乱，先扫干净。','cleanse');
arch('hidden_genius','g_surprise','不鸣则已','ai','highest-enemy',2,[D(1.4)],'对当前生命比例最高的对手造成 140% 伤害。','先找最难的一道题。','beam');
arch('overachiever','v_blessing','996 是福报','execution','enemy',2,[D(.65,'target',{hits:2}),X(8)],'连续攻击 2 次，每次 65%；随后自己失去 8 生命，最低留 1。','两段输出，一张代价清单。','double');
arch('overachiever','v_deadline','临期爆肝','execution','enemy',2,[D(1.5),X(6)],'造成 150% 伤害；自己失去 6 生命，最低留 1。','截止日期突然有了实体。','clock');
arch('overachiever','v_liver','熬夜冠军','execution','self',2,[A('focus',.4,'self'),X(8)],'下次攻击伤害提高 40%；自己失去 8 生命，最低留 1。','冠军颁奖前先把代价写出来。','coffee');
arch('overachiever','v_burnkpi','燃烧自己照亮 KPI','execution','all-enemies',3,[D(.65,'enemies'),X(12)],'对全体对手造成 65% 伤害；自己失去 12 生命，最低留 1。','报表很亮，血条很诚实。','meteor');
arch('gold_plated_hopper','d_run','润','execution','self',3,[H(.35,'self'),S(.6,'self')],'恢复少量自身生命并获得护盾；消耗 1 次恢复额度。','退半步，也是一步。','bucket');
arch('gold_plated_hopper','d_bucket','提桶跑路','execution','self',3,[C('self'),S(1,'self')],'清除自身 1 个减益并获得护盾；不会退出战斗。','桶里装的是防护，不是退赛按钮。','bucket');
arch('gold_plated_hopper','d_ks','人头收割','execution','enemy',2,[D(.8,'target',{executeAt:.4,executePower:1.6})],'造成 80% 伤害；目标施法前生命不高于 40% 时改为 160%。','先看血线，再决定发言。','slice');
arch('gold_plated_hopper','d_gild','镀金','product','self',3,[A('focus',.3,'self'),S(.4,'self')],'下次攻击伤害提高 30%，并获得少量护盾。','履历闪一下，护盾亮一下。','gold');
arch('rebel_geek','r_cannot','这需求做不了','ai','enemy',2,[R(),D(.65)],'先移除目标 1 个非护盾增益，再造成 65% 伤害。','逻辑不通的部分，到此为止。','terminal');
arch('rebel_geek','r_code','Show Me the Code','ai','enemy',2,[D(1.2,'target',{bypass:.5})],'造成 120% 伤害，其中 50% 绕过护盾。','直接看实现。','code');
arch('rebel_geek','r_counter','硬核反杀','ai','self',3,[S(.5,'self'),A('counter',.35,'self',{cap:10})],'获得少量护盾；下次受到直接攻击后反弹实际失血的 35%，最多 10。','让结果自己说话。','reflect');
arch('rebel_geek','r_works','在我机器上是好的','execution','self',3,[C('self'),S(.8,'self')],'清除自身 1 个减益并获得护盾。','先把环境配好。','window');
arch('sincere_beginner','b_grow','笨鸟先飞','execution','enemy',1,[D(.85),A('growth',.08,'self',{cap:.24})],'造成 85% 伤害；结算后本局攻击永久提高 8%，最多 24%。','这一下，算进步。','feather');
arch('sincere_beginner','b_darkhorse','乾坤未定','execution','enemy',2,[D(1.25,'target',{growthAt:.16,growthPower:1.5})],'造成 125% 伤害；自身成长达到 16% 时改为 150%。','黑马也会先看说明书。','comet');
arch('sincere_beginner','b_progress','每天进步一点点','execution','ally',3,[H(.55),S(.3)],'恢复一名队友少量生命并加少量护盾；消耗 1 次恢复额度。','一点点，也有用。','sprout');
arch('sincere_beginner','b_light','相信光','execution','all-allies',4,[H(.35,'allies'),C('allies')],'全队恢复少量生命，各清除 1 个减益；消耗 1 次恢复额度。','先让队友站稳。','rays');
const common=['strike','burst','guard','heal'];
function profile(id,name,role,type,special,initial,notes){
 assert.equal(special.length,4);profiles[id]={id,name,role,type,skills:[...common,...special],initial:initial||['strike','guard',special[0],special[1]],notes};
}
for(const [id,a]of Object.entries(archetypes))profile('archetype:'+id,a.name,a.role,'archetype',a.ids,null,a.plan);
const spec=(id,name,stat,target,cd,effects,desc,flavor,fx,source)=>add(id,name,stat,target,cd,effects,desc,flavor,fx,source);
// Exactly two new signatures per fixed colleague; two shared type skills keep the rule surface small.
const npcSpecs={
 ceo:{role:'资源调度',shared:['p_pie','g_monk'],a:['战略性失忆','product','self',3,[C('self'),S(.8,'self')],'清除自身 1 个减益并获得护盾。','刚才的困难，先翻篇。','eraser'],b:['预算魔法','product','all-allies',4,[S(.6,'allies')],'全队获得中等护盾；不消耗正式资金。','预算不动，场面撑住。','coins']},
 executive:{role:'全局保护',shared:['p_leading','g_surprise'],a:['这个我来兜底','execution','ally',3,[S(1.2),C()],'为一名队友提供护盾并清除 1 个减益。','先交付，再复盘。','umbrella'],b:['全场节奏我拿捏','product','all-enemies',3,[D(.45,'enemies'),A('weak',.2,'enemies')],'全体对手受到 45% 伤害，下次攻击降低 20%。','节奏拿稳，大家照常出手。','wave']},
 boss:{role:'单体压制',shared:['p_leading','r_cannot'],a:['赏一丈红','product','enemy',2,[D(1.6)],'对一名对手造成 160% 伤害。','红的是伤害数字。','red-stamp','影视梗改编'],b:['这福气给你要不要','data','enemy',3,[{type:'transfer',count:1,scope:'target'},D(.55)],'将自身 1 个可转移减益交给目标，再造成 55% 伤害。','困难转交，签收一下。','parcel','影视梗改编']},
 rd:{role:'火焰破盾',shared:['r_code','v_blessing'],a:['爱如火','ai','enemy',2,[D(1),A('burn',4,'target',{ticks:2})],'造成 100% 伤害；目标接下来 2 次行动开始各失去 4 生命。','测试环境升温。','flame','S1 歌曲名衍生'],b:['臭贝塔冲击','ai','enemy',3,[{type:'break-shield',value:16,scope:'target'},D(.9)],'先削去最多 16 护盾，再造成 90% 伤害。','β 版本带着冲击波来了。','beta','用户指定名称；效果原创']},
 hr:{role:'恢复与鼓舞',shared:['b_light','g_monk'],a:['爱的供养','execution','ally',3,[H(.55),A('regen',5,'target',{ticks:2})],'恢复少量生命，目标接下来 2 次行动开始各恢复 5；消耗 1 次恢复额度。','今天也有人接住你。','heart','S3 翻唱语境；技能演绎原创'],b:['集美们，开团','product','all-allies',4,[A('focus',.2,'allies')],'全队下次攻击伤害提高 20%。','人齐了，就一起上。','megaphone','网络流行语衍生']},
 growth:{role:'揭露与驱散',shared:['p_jargon','r_code'],a:['臣妾要告发','data','enemy',3,[R(),D(.7),A('exposed',.25)],'移除 1 个非护盾增益，造成 70% 伤害，使目标下次受击提高 25%。','证据放在台面上。','evidence','影视梗改编'],b:['打 0 分','data','enemy',3,[{type:'break-shield',value:40,scope:'target'},R()],'清除目标护盾，并移除 1 个非护盾增益；不造成伤害。','先把虚高的分数归零。','zero','原创；不确认人物归属']},
 creative:{role:'出其不意',shared:['g_silent','p_pie'],a:['脑洞大开','product','all-enemies',3,[D(.6,'enemies')],'对全体对手造成 60% 伤害。','开一扇意想不到的窗。','portal'],b:['我有一个大胆的想法','product','ally',3,[A('focus',.3),C()],'清除一名队友 1 个减益，使其下次攻击提高 30%。','想法很大胆，效果很明白。','bulb']},
 enterprise:{role:'稳健交付',shared:['g_heavysword','d_bucket'],a:['成年人全都要','execution','ally',3,[S(.7),H(.4)],'提供护盾并恢复少量生命；消耗 1 次恢复额度。','保护和修复，分项列清。','briefcase'],b:['这单我接了','product','enemy',2,[D(1.25),S(.3,'self')],'造成 125% 伤害，自己获得少量护盾。','承诺有交付凭证。','contract']},
 content:{role:'热度群攻',shared:['p_leading','p_jargon'],a:['大火特火','ai','all-enemies',3,[D(.4,'enemies'),A('burn',4,'enemies',{ticks:1})],'全体受到 40% 伤害，并在下次行动开始失去 4 生命。','热搜不收费，灼烧有上限。','trending','S1 采访语境衍生'],b:['接住这波流量','product','ally',3,[S(.6),A('focus',.2)],'一名队友获得少量护盾，下次攻击提高 20%。','热度给到队友。','traffic']},
 entertainment:{role:'声波与反制',shared:['r_counter','b_light'],a:['银如叫','execution','all-enemies',3,[D(.55,'enemies',{bypass:.35})],'全体受到 55% 伤害，其中 35% 绕过护盾。','银色音浪，正面开麦。','soundwave','S2 那艺娜相关网络二创；不归为胡艺莲原创'],b:['太阳雨','execution','all-allies',4,[H(.45,'allies')],'全队恢复生命；消耗 1 次恢复额度。','太阳升起，雨点是恢复数字。','sun-rain','S4 胡艺莲歌曲名衍生']},
 social:{role:'协同鼓舞',shared:['p_pie','b_progress'],a:['敌蜜也是蜜','product','enemy',3,[D(.65),A('weak',.2)],'造成 65% 伤害，使目标下次攻击降低 20%。','先拆招，再互相点赞。','chat'],b:['爱是你我','execution','ally',3,[S(.6),S(.4,'self')],'自己与一名队友分别获得护盾；不分摊伤害。','并肩站着，各算各的护盾。','two-hearts','歌曲名意象改编；不确认演唱梗归属']},
 cloud:{role:'基础设施保护',shared:['r_works','g_heavysword'],a:['稳如老狗','execution','self',3,[S(1.1,'self'),C('self')],'获得护盾并清除自身 1 个减益。','稳，也要占一个行动。','server'],b:['云端大伞','execution','all-allies',4,[S(.55,'allies')],'全队获得少量护盾。','同一片云，各自撑好。','cloud']},
 aiDirector:{role:'AI 爆发',shared:['g_silent','r_code'],a:['模型突然有了手','ai','enemy',2,[D(.45,'target',{hits:3})],'连续攻击 3 次，每次 45%；同一目标退场后剩余段停止。','这回真能干活了。','hands'],b:['智能涌现','ai','all-enemies',3,[D(.65,'enemies')],'对全体对手造成 65% 伤害。','亮点同时出现。','network']},
 assistant:{role:'精准补位',shared:['b_progress','r_works'],a:['已为你自动补全','execution','ally',3,[H(.65),C()],'恢复生命并清除 1 个减益；消耗 1 次恢复额度。','你的未完待续，我补上。','autocomplete'],b:['别急，我有快捷键','ai','enemy',2,[D(1.2,'target',{bypass:.2})],'造成 120% 伤害，其中 20% 绕过护盾。','快的是演出，不插队。','keyboard']},
 creator:{role:'创作强化',shared:['p_pie','g_surprise'],a:['剪掉废话','data','enemy',2,[R(),D(.65)],'移除 1 个非护盾增益，再造成 65% 伤害。','只留有用的那一段。','scissors'],b:['这条必须出圈','product','ally',3,[A('focus',.4)],'使一名队友下次攻击提高 40%；两次自身行动内失效。','一次出彩，已经够用。','frame']},
 service:{role:'安定与恢复',shared:['b_progress','g_monk'],a:['宁夏·午休模式','execution','ally',3,[H(.6),A('regen',4,'target',{ticks:1})],'恢复生命，下次行动开始再恢复 4；消耗 1 次恢复额度。','短休之后再上场。','moon','歌曲名意象；不归为三梦原创'],b:['我在，你说','execution','ally',3,[C(),S(.8)],'清除 1 个减益并提供护盾。','这次不是自动回复。','headset']},
 collaboration:{role:'团队保护',shared:['p_leading','g_monk'],a:['拉个群对齐一下','product','all-allies',4,[S(.4,'allies'),A('focus',.15,'allies')],'全队获得少量护盾，下次攻击提高 15%。','群有三个成员，规则只有两行。','group'],b:['这锅我们一起端','execution','ally',3,[S(.75),S(.25,'self')],'目标获得护盾，自己获得少量护盾；不改攻击目标。','各自端稳自己的那份。','pot']},
 customer:{role:'应急修复',shared:['d_bucket','b_light'],a:['这边马上处理','execution','ally',3,[H(.7),C()],'恢复生命并清除 1 个减益；消耗 1 次恢复额度。','有进度，也有结果。','repair'],b:['情绪先放一放','data','enemy',2,[D(.7),A('weak',.2)],'造成 70% 伤害，使目标下次攻击降低 20%。','先把音量调低一格。','volume']},
 platform:{role:'工程反制',shared:['r_counter','r_works'],a:['删库警告','ai','all-enemies',4,[{type:'break-shield',value:8,scope:'enemies'},D(.45,'enemies')],'全体各减少最多 8 护盾，再受到 45% 伤害。','删的是赛场护盾缓存。','database'],b:['回滚到能用的版本','execution','ally',3,[C(),S(.8)],'清除目标 1 个减益并提供护盾；不回滚生命或比赛历史。','回滚效果，历史照常。','rollback']},
 dawn:{role:'厚重进攻',shared:['g_silent','v_deadline'],a:['还有最后亿张底牌','ai','enemy',3,[D(1.45,'target',{executeAt:.4,executePower:1.7})],'造成 145% 伤害；低于或等于 40% 生命的目标受到 170%。','最后一张，也写着冷却。','cards'],b:['曙光已经来了','execution','all-allies',4,[S(.45,'allies'),C('allies')],'全队各清除 1 个减益并获得少量护盾。','先亮起的是队友的盾。','sunrise']},
 aurora:{role:'轻快群攻',shared:['d_ks','p_pie'],a:['芜湖起飞','execution','all-enemies',3,[D(.6,'enemies')],'对全体对手造成 60% 伤害；不会额外行动。','飞起来，顺序不变。','rocket'],b:['节目效果拉满','product','enemy',2,[D(.8),A('exposed',.25)],'造成 80% 伤害，使目标下次受击提高 25%。','梗落地，破绽出现。','stage']},
 video:{role:'多段与补刀',shared:['g_surprise','d_ks'],a:['一键三连','execution','enemy',3,[D(.45,'target',{hits:3})],'连续攻击 3 次，每次 45%；总计 135%。','投币不扣正式资金。','triple'],b:['名场面回放','ai','enemy',2,[D(1.2)],'造成 120% 伤害；不复制或重放历史技能。','回放是演出，结算只一次。','replay']},
 industry:{role:'数据破局',shared:['r_cannot','g_monk'],a:['先把场景讲明白','data','enemy',2,[D(.8),A('exposed',.25)],'造成 80% 伤害，使目标下次受击提高 25%。','需求终于有了坐标。','map'],b:['方案落地了','execution','ally',3,[S(.8),A('focus',.15)],'提供护盾，使目标下次攻击提高 15%。','落到地上才算数。','landing']},
 terminal:{role:'单体穿透',shared:['r_code','d_gild'],a:['信号满格','ai','ally',3,[C(),A('focus',.3)],'清除 1 个减益，使目标下次攻击提高 30%。','连接恢复，信心恢复。','signal'],b:['已连接你的设备','ai','enemy',2,[D(1.15,'target',{bypass:.35})],'造成 115% 伤害，其中 35% 绕过护盾。','连接成功，冲击到达。','device']},
 corp:{role:'防守与驱散',shared:['g_monk','p_pie'],a:['报销先走流程','data','enemy',3,[{type:'break-shield',value:20,scope:'target'},R()],'削去最多 20 护盾并移除 1 个非护盾增益；不动正式资金。','附件齐了再放行。','receipt'],b:['这笔账我记住了','execution','self',3,[S(.5,'self'),A('counter',.35,'self',{cap:10})],'获得少量护盾，下次被直接攻击后反弹实际失血 35%，最多 10。','记账一次，反弹一次。','ledger']},
 cloudProduct:{role:'负载与防护',shared:['r_works','g_surprise'],a:['弹性扩容','execution','all-allies',4,[S(.6,'allies')],'全队获得中等护盾。','扩的是盾，不是出场人数。','expand'],b:['压力测试通过','ai','enemy',2,[D(1.3)],'对一名对手造成 130% 伤害。','测过了，真能扛。','gauge']},
 socialProduct:{role:'增益借用',shared:['p_pie','b_progress'],a:['我入什么戏了','product','ally',3,[C(),A('focus',.25)],'清除 1 个减益，使目标下次攻击提高 25%。','戏可以接，负面状态先卸下。','mask','S3 三梦相关传播；效果原创'],b:['只是有点像而已','data','ally',3,[{type:'copy-positive',scope:'target',allowed:['focus','shield'],shieldCap:15}],'从一名有增益的对手复制一项强化给目标队友；盾最多复制 15。','只借一个亮点，不借整个人生。','mirror','S3 三梦相关传播；效果原创']},
 legal:{role:'去伪存真',shared:['r_cannot','d_bucket'],a:['法务函已送达','data','enemy',3,[R(),D(.8)],'移除 1 个非护盾增益，再造成 80% 伤害。','文书送达，效果生效。','document'],b:['请出示证据','data','enemy',2,[D(.7),A('exposed',.25)],'造成 70% 伤害，使目标下次受击提高 25%。','证据清楚，破绽也清楚。','magnifier']}
};
for(const [key,npc]of Object.entries(OrgChart.NPCS)){
 const row=npcSpecs[key];assert.ok(row,key);
 const ids=['a','b'].map(x=>spec('npc_'+key+'_'+x,...row[x]));
 profile('npc:'+key,npc.name,row.role,'npc',[...ids,...row.shared],key==='hr'?['strike','heal',...ids]:null,'身份：'+npc.title+'。战斗定位为本次提案；不改变其正式任职和可招募性。');
 profiles['npc:'+key].portraitId=npc.portraitId;profiles['npc:'+key].npcRef='npc:'+key;
}
const playerSkills=[
 spec('player_align','这会我来开','product','enemy',2,[D(.8),A('exposed',.25)],'造成 80% 伤害，使目标下次受击提高 25%。','先把问题圈出来。','pointer'),
 spec('player_wind','逆风如解意','execution','all-allies',4,[S(.55,'allies')],'全队获得少量护盾。','风大也能站稳。','wind','影视梗改编'),
 spec('player_copy','宛宛类卿','data','ally',3,[{type:'copy-positive',scope:'target',allowed:['focus','shield'],shieldCap:15}],'从一名对手复制 1 项强化给目标队友；盾最多复制 15。','复制的是一项状态。','mirror','影视梗改编'),
 spec('player_reply','收到，马上改','execution','ally',3,[C(),S(.8)],'清除一名队友 1 个减益并提供护盾。','这次真的改。','check')
];
profile('player','你（使用实际玩家姓名）','均衡指挥','player',playerSkills,['strike','guard',playerSkills[0],playerSkills[1]],'不再以赵启航代指玩家；玩家的等级与能力接入须先完成统一成长适配。');
// Keep the previous definitions for live v1.0 saves. New bouts snapshot their own skill book.
const legacySkills=JSON.parse(JSON.stringify(skills));
function revise(id,effects,desc){Object.assign(skills[id],{effects,desc,recoveryCost:effects.some(e=>e.type==='heal'||e.type==='lifesteal'||e.status==='regen')?1:0});}
const poison=()=>A('poison',.03,'target',{ticks:3,cap:8});
const drain=()=>({type:'lifesteal',value:.25,scope:'self'});
revise('p_jargon',[D(.55),A('weak',.2),poison()],'造成 55% 伤害，使目标下次攻击降低 20%，并中毒 3 次自身行动。每次扣最大生命 3%，最多 8；不叠层。');
revise('npc_rd_b',[{type:'break-shield',value:16,scope:'target'},D(.9),poison()],'先削去最多 16 护盾，造成 90% 伤害，并中毒 3 次自身行动。每次扣最大生命 3%，最多 8；不叠层。');
revise('npc_social_a',[D(.55),A('weak',.2),poison()],'造成 55% 伤害，使目标下次攻击降低 20%，并中毒 3 次自身行动。每次扣最大生命 3%，最多 8；不叠层。');
revise('v_blessing',[D(.6,'target',{hits:2}),drain(),X(8)],'连续攻击 2 次，每次 60%；吸取实际生命伤害的 25%，随后自损 8，最低留 1。消耗 1 次恢复额度。');
revise('d_ks',[D(.8,'target',{executeAt:.4,executePower:1.6}),drain()],'造成 80% 伤害；目标生命不高于 40% 时改为 160%。吸取实际生命伤害的 25%；消耗 1 次恢复额度。');
revise('npc_enterprise_b',[D(1.05),drain(),S(.35,'self')],'造成 105% 伤害，吸取实际生命伤害的 25%，自己获得少量护盾；消耗 1 次恢复额度。');
skills.guard.desc='获得护盾，持续到吸收完毕。护盾上限随本场生命提高，最低 40、最高 80。';
for(const id of ['r_counter','npc_corp_b'])skills[id].desc=skills[id].desc.replace('最多 10','上限随本场生命提高（10–18）');
skills.npc_rd_a.desc='造成 100% 伤害；目标接下来 2 次行动开始灼烧，单次扣最大生命 3%，最低 4、最高 8。';
skills.npc_content_a.desc='全体受到 40% 伤害，并在下次行动开始灼烧，单次扣最大生命 3%，最低 4、最高 8。';
skills.npc_hr_a.desc='恢复少量生命，目标接下来 2 次行动开始持续回复（基础 5，随本场生命温和提高）；消耗 1 次恢复额度。';
skills.npc_service_a.desc='恢复生命，下次行动开始持续回复（基础 4，随本场生命温和提高）；消耗 1 次恢复额度。';
const cooldownSkills=JSON.parse(JSON.stringify(skills));
const mana=require('./combat-mana-config.cjs');
assert.deepEqual(Object.keys(mana.costs).sort(),Object.keys(skills).sort());
for(const s of Object.values(skills)){s.manaCost=mana.costs[s.id];s.cooldown=0;s.recoveryCost=0;s.desc=s.desc.replace(/[；。]消耗 1 次恢复额度。?/g,'。').replace('无冷却，固定携带。','耗蓝 0，成功出招后额外回 6 蓝，固定携带。');}
const candidates=Pool.CANDIDATE_PORTRAIT_IDS.map(portraitId=>({key:'candidate-portrait:'+portraitId,portraitId,name:Pool.PORTRAIT_NAME_MAP[portraitId],binding:'按本局真实 archetypeId / archetype.id 选择 archetype:<id>；实际存档身份使用 talent:<id>，不能用 portraitId 替代人才 id。'}));
const data={version:'combat-design-v1.2',date:'2026-10-29',status:'implemented',rules:{maxTeam:3,maxSkills:8,equipped:4,mandatory:'strike',initialSkills:4,resource:'mana',maxRounds:30,random:false,unlocks:'按角色可达到的等级空间等分四档，额外技能也可通过有限战斗学习进度补齐；见落地案。'},
 sourceFiles:['docs/战斗系统技能全案-互联网梗版.md','docs/战斗系统六原型实习生技能池.md'],
 legacySkillAliases:{poke:'strike',align:'burst',leaveonread:'guard',milktea:'heal',n_beta:'npc_rd_b',n_fire:'npc_rd_a',h_yin:'npc_entertainment_a',m_sustain:'npc_hr_a'},
 archetypes,skills,legacySkills,cooldownSkills,mana,profiles,candidates};
const allSkills=Object.values(skills);
assert.equal(Object.keys(profiles).length,35);assert.equal(candidates.length,152);
assert.equal(new Set(candidates.map(p=>p.portraitId)).size,152);
assert.equal(new Set(Object.values(OrgChart.NPCS).map(p=>p.portraitId)).size,28);
assert.ok(candidates.every(p=>p.name&&!Object.values(OrgChart.NPCS).some(n=>n.portraitId===p.portraitId)));
for(const p of Object.values(profiles)){
 assert.equal(new Set(p.skills).size,8,p.id);assert.equal(new Set(p.initial).size,4,p.id);
 assert.ok(p.skills.includes('strike')&&p.initial.includes('strike'));assert.ok(p.initial.every(id=>p.skills.includes(id)));
 assert.ok(p.skills.every(id=>skills[id]),p.id);
}
for(const s of allSkills){assert.ok(s.cooldown>=0&&s.cooldown<=4);assert.ok(s.desc&&s.flavor&&s.fx);assert.ok(!s.effects.some(e=>['stun','mute','chaos','revive','extra-turn'].includes(e.type)));}
const DOCS=path.join(ROOT,'docs');
fs.writeFileSync(path.join(DOCS,'combat-skill-catalog-v1.json'),JSON.stringify(data,null,2)+'\n');
const md=['# 全员战斗技能图鉴 V1','',`2026-10-29 · 已接入正式运行（v1.2 蓝量制、吸血与中毒）。覆盖玩家 1 人、固定同事 28 人、候选人形象 152 个；35 套技能池、${allSkills.length} 个技能定义。`,
'','规则以《战斗蓝量制接入说明-V1.2》为准。每池 8 招、初始 4 招、携带 4 招，普攻固定。治疗、护盾与持续回复数值随本场生命温和提高，实际值以战斗预览为准。候选人的姓名与原型不硬绑，读取当前生涯实际原型。固定同事在此设计对手技能，不会因此变成可招募队友。',
'','## 玩家与固定同事',''];
const row=(s,initial)=>`| ${initial?'初始':'学习'} | ${s.name} | ${s.manaCost} 蓝 | ${s.desc} |`;
for(const p of Object.values(profiles).filter(p=>p.type!=='archetype').sort((a,b)=>a.type==='player'?-1:b.type==='player'?1:0)){
 md.push('### '+p.name+' · '+p.role,'',p.notes,'','| 学习 | 技能 | 耗蓝 | 效果 |','| --- | --- | --- | --- |',...p.skills.map(id=>row(skills[id],p.initial.includes(id))),'');
}
md.push('## 六原型技能池','');
for(const [key,a]of Object.entries(archetypes)){
 const p=profiles['archetype:'+key];md.push('### '+a.name+' · '+a.role,'',a.plan,'','| 学习 | 技能 | 耗蓝 | 效果 |','| --- | --- | --- | --- |',...p.skills.map(id=>row(skills[id],p.initial.includes(id))),'');
}
md.push('## 152 位候选人覆盖清单','','每个条目代表固定人物形象，不固定其本局原型。新档与读档均按其真实 `archetypeId`，从以上六池取八招。旧种子库只有 36 人，不能用它代替全部 152 位候选人。','','| 形象编号 | 姓名 | 技能绑定 |','| --- | --- | --- |',...candidates.map(c=>`| ${c.portraitId} | ${c.name} | 本局真实六原型技能池 |`),'',
'## 数据与维护','','`combat-skill-catalog-v1.json` 与本图鉴由 `node tools/build-combat-design.cjs` 生成；编写源为该策划生成器。本文件不被正式游戏加载。');
fs.writeFileSync(path.join(DOCS,'全员战斗技能图鉴-V1.md'),md.join('\n')+'\n');
const runtime={version:data.version,skills,legacySkills,cooldownSkills,mana,profiles,archetypes};
fs.writeFileSync(path.join(ROOT,'dist/combat-catalog.js'),'/* Generated by tools/build-combat-design.cjs. */\n(function(root){const catalog='+JSON.stringify(runtime)+';root.CombatCatalog=catalog;if(typeof module!==\'undefined\')module.exports=catalog;})(typeof window!==\'undefined\'?window:globalThis);\n');
console.log(JSON.stringify({profiles:Object.keys(profiles).length,skills:allSkills.length,candidates:candidates.length,npcs:Object.keys(OrgChart.NPCS).length,checks:'IDs, eight-skill pools, four initial skills, mandatory attack, roster coverage and disjoint identities passed'},null,2));
