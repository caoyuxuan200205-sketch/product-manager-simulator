/* Shared school pools. Legacy catalog entries remain untouched for saved matches. */
(function(root){
 'use strict';
 const C=root.CombatCatalog||(typeof require==='function'?require('./combat-catalog.js'):null),clone=x=>JSON.parse(JSON.stringify(x));
 const common=['strike','burst','guard','heal'];
 const D=(power,extra={})=>({type:'damage',power,scope:'target',...extra});
 const S=(factor,scope='self')=>({type:'shield',factor,scope});
 const A=(status,value,scope='target',extra={})=>({type:'apply',status,value,scope,...extra});
 const dispel={type:'dispel',scope:'target',count:1},cleanse={type:'cleanse',scope:'self',count:1};
 function add(id,name,stat,target,manaCost,effects,desc,fx='burst'){
  C.skills[id]={id,name,stat,target,manaCost,effects,desc,fx,cooldown:0,recoveryCost:0,source:'五系共享池 · 用户主题',flavor:''};C.mana.costs[id]=manaCost;return id;
 }
 const skills={
  bang:add('school_bang','砰砰砰','ai','enemy',28,[D(.45,{hits:3})],'连续攻击 3 次，每次 45% 伤害；目标退场后停止。','hands'),
  ice:add('school_ice','恨如冰','ai','enemy',24,[D(.8),A('weak',.2)],'造成 80% 伤害，目标下次攻击降低 20%。','snow'),
  apology:add('school_apology','给朴彩英道歉','product','enemy',26,[dispel,D(.95)],'先移除目标 1 项增益，再造成 95% 伤害。','zero'),
  apple:add('school_apple','苹果香童声','execution','ally',24,[S(.45,'target'),A('focus',.2)],'为一名队友提供护盾，并使其下次攻击提高 20%。','heart'),
  copy:add('school_copy','新乡分幂','data','ally',24,[{type:'copy-positive',scope:'target',allowed:['focus','shield'],shieldCap:15}],'从对手复制 1 项强化给一名队友；护盾最多复制 15。','mirror'),
  face:add('school_face','三生三世换脸','data','enemy',24,[D(.85),S(.45)],'造成 85% 伤害，同时为自己提供护盾。','mirror'),
  divorce:add('school_divorce','离婚小剧场','product','enemy',24,[dispel,A('weak',.25)],'移除目标 1 项增益，使其下次攻击降低 25%。','zero'),
  dream:add('school_dream','三梦催眠','execution','enemy',22,[A('weak',.25),S(.5)],'目标下次攻击降低 25%，自己获得护盾；不跳过行动。','heart'),
  yodel:add('school_yodel','约德尔撕裂','execution','enemy',28,[D(1.15,{bypass:.65})],'造成 115% 伤害，其中 65% 绕过护盾。','soundwave'),
  yes:add('school_yes','耶斯莫拉','product','enemy',24,[D(.9),S(.4)],'造成 90% 伤害，同时为自己提供少量护盾。','megaphone'),
  hotel:add('school_hotel','猕 hotel','execution','enemy',24,[D(.8),A('weak',.2)],'造成 80% 伤害，使目标下次攻击降低 20%。','megaphone'),
  bamboo:add('school_bamboo','夺笋呐','data','enemy',24,[D(.85),A('exposed',.25)],'造成 85% 伤害，使目标下次受到的攻击提高 25%。','beta'),
  trick:add('school_trick','无中生有暗度陈仓','data','self',24,[S(.7),A('focus',.25,'self')],'自己获得护盾，下次攻击提高 25%。','mirror'),
  karma:add('school_karma','你的报应就是我','execution','self',26,[S(.6),A('counter',.35,'self',{cap:10})],'自己获得护盾与反伤，下次受攻击反弹实际失血的 35%，最多 10。','guard'),
  fruit:add('school_fruit','3D 水果捞','execution','ally',30,[{type:'heal',factor:.8,scope:'target'},{type:'cleanse',scope:'target',count:1}],'治疗一名队友，并净化 1 项负面状态。','heart'),
  drama:add('school_drama','贱人就是矫情','product','enemy',24,[D(.85),A('weak',.2)],'造成 85% 伤害，使目标下次攻击降低 20%。','red-stamp'),
  kneel:add('school_kneel','跪下','product','enemy',24,[D(.8),A('exposed',.3)],'造成 80% 伤害，使目标下次受到的攻击提高 30%。','red-stamp'),
  incense:add('school_incense','欢宜香','data','all-enemies',34,[D(.4,{scope:'enemies'}),A('burn',4,'enemies',{ticks:2})],'对全体造成 40% 伤害，并灼烧 2 次自身行动；每次扣最大生命 3%，最低 4、最高 8。','flame'),
  slap:add('school_slap','翠果打烂她的嘴','execution','enemy',26,[dispel,D(1)],'先移除目标 1 项增益，再造成 100% 伤害。','red-stamp'),
  blood:add('school_blood','滴血认亲','data','enemy',26,[D(1,{exposedPower:1.35})],'造成 100% 伤害；若目标已有破绽，基础倍率提高至 135%，并享受破绽加成。','red-stamp'),
  cannot:add('school_cannot','臣妾做不到','execution','self',24,[S(.85),cleanse],'自己获得护盾，并净化 1 项负面状态。','guard'),
  chorus:add('school_chorus','和爸爸妈妈一起大合唱','execution','all-allies',30,[A('focus',.2,'allies')],'全队下次攻击提高 20%。','megaphone')
 };
 const schools={
  nayina:{id:'nayina',name:'那艺娜系',theme:'火焰 · 热度',role:'灼烧与连击',skills:['npc_rd_a',skills.bang,'npc_rd_b','npc_content_a',skills.ice,skills.apology,skills.apple]},
  sanmeng:{id:'sanmeng',name:'三梦奇缘系',theme:'模仿 · 供养',role:'治疗与复制',skills:['npc_hr_a',skills.face,skills.copy,skills.divorce,skills.dream]},
  huyilian:{id:'huyilian',name:'胡艺莲系',theme:'魔音 · 穿透',role:'穿盾与驱散',skills:['npc_entertainment_a','npc_social_b',skills.yodel,'npc_growth_b']},
  guolaoshi:{id:'guolaoshi',name:'郭老师系',theme:'郭言郭语 · 反转',role:'护盾与反击',skills:[skills.yes,'npc_hr_b',skills.hotel,skills.bamboo,skills.trick,skills.karma,skills.fruit]},
  zhenhuan:{id:'zhenhuan',name:'甄嬛传系',theme:'宫斗 · 威压',role:'破绽与压制',skills:['npc_boss_a',skills.kneel,skills.drama,skills.incense,skills.slap,'npc_growth_a',skills.blood,skills.cannot,'player_copy',skills.chorus]}
 };
 const ids=Object.keys(schools),npcSchools={rd:'nayina',content:'nayina',hr:'sanmeng',service:'sanmeng',assistant:'sanmeng',entertainment:'huyilian',social:'huyilian',growth:'guolaoshi',creator:'guolaoshi',boss:'zhenhuan',ceo:'zhenhuan',executive:'zhenhuan',legal:'zhenhuan'};
 const hash=s=>{let n=2166136261;for(const ch of s)n=Math.imul(n^ch.charCodeAt(0),16777619);return n>>>0;};
 function assigned(ref,p){return npcSchools[ref.replace(/^npc:/,'')]||ids[hash(String(p?.id??ref)+':school')%ids.length];}
 function resolve(c,ref,p){
  const h=c?.combat;if(!h)return null;h.schools??={};
  if(h.schools[ref])return schools[h.schools[ref]]||null;
  if(h.schoolVersion!==1&&!(h.schoolOpponentsVersion===1&&ref.startsWith('npc:')))return null;
  const id=ref==='player'?'nayina':assigned(ref,p);h.schools[ref]=id;return schools[id];
 }
 function profile(base,school){return {...base,school:school.id,role:school.name,schoolRole:school.role,skills:[...common,...school.skills],initial:['strike','guard',...school.skills.slice(0,2)]};}
 function stage(l,level){
  const room=l.levelCap-l.originLevel;let count=l.schoolStage||0;
  for(let i=0;i<4;i++)if((room>0&&level>=l.originLevel+Math.ceil(room*(i+1)/4))||l.matches>=[3,6,10,15][i])count=Math.max(count,i+1);
  return Math.min(4,count);
 }
 function learn(l,pool,level){
  const school=schools[pool.school],n=stage(l,level),count=2+Number(n>=2)+Number(n>=4);
  l.schoolStage=n;l.schoolChoices=[...new Set(l.schoolChoices||[])].filter(id=>school.skills.includes(id)).slice(0,count);
  for(const id of school.skills)if(l.schoolChoices.length<count&&!l.schoolChoices.includes(id))l.schoolChoices.push(id);
  l.learned=['strike','guard',...(n>=1?['burst']:[]),...(n>=3?['heal']:[]),...l.schoolChoices];
  l.equipped=[...new Set(l.equipped||[])].filter(id=>l.learned.includes(id));
  if(!l.equipped.includes('strike'))l.equipped.unshift('strike');
  for(const id of l.learned)if(l.equipped.length<4&&!l.equipped.includes(id))l.equipped.push(id);
  l.equipped=l.equipped.slice(0,4);return l;
 }
 const api={VERSION:1,common,schools,ids,assigned,resolve,profile,learn,clone};root.CombatSchools=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
