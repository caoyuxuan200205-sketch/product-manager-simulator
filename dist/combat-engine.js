/* Deterministic formal combat. All state is serializable; animation never mutates rules. */
(function(root){
 'use strict';
 const C=root.CombatCatalog||(typeof require==='function'?require('./combat-catalog.js'):null),SKILLS=C.skills;
 const Health=root.CombatHealth||(typeof require==='function'?require('./combat-health.js'):null);
 const Mana=root.CombatMana||(typeof require==='function'?require('./combat-mana.js'):null);
 const clone=x=>JSON.parse(JSON.stringify(x)),q=x=>Math.round((x+Number.EPSILON)*10)/10;
 const ints=x=>Math.round(x*10),from=x=>x/10;
 const negative=['poison','burn','weak','exposed'],positive=['charge','focus','counter','regen'];
 const modern=m=>m.effectVersion>=2;
 const skill=(m,id)=>m.skillBook?.[id]||(!modern(m)?C.legacySkills?.[id]:!Mana.uses(m)?C.cooldownSkills?.[id]:null)||SKILLS[id];
 const supportScale=(m,f)=>modern(m)?Math.min(1.5,Math.max(1,Math.sqrt(f.maxHp/100))):1;
 const shieldLimit=(m,f)=>modern(m)?Math.min(80,Math.max(40,Math.round(f.maxHp*.3))):40;
 const tickValue=(f,key,s=f.statuses[key])=>key==='poison'?q(Math.min(s.cap||8,f.maxHp*s.value)):s?.value||0;
 const actor=m=>m.fighters.find(f=>f.ref===m.order[m.cursor]);
 const alive=f=>f.hp>0;
 const side=(m,a,friendly)=>m.fighters.filter(f=>alive(f)&&(friendly?f.side===a.side:f.side!==a.side));
 const decisive=m=>m.decisiveVersion===1;
 function recordDamage(m,target,amount,sourceRef){
  if(m.damageVersion!==1||!m.damageStats||amount<=0)return;
  const source=m.fighters.find(f=>f.ref===sourceRef);if(!source||source.side===target.side)return;
  const stats=m.damageStats;stats[source.side].dealt=q(stats[source.side].dealt+amount);stats[target.side].taken=q(stats[target.side].taken+amount);
  stats.fighters[source.ref].dealt=q(stats.fighters[source.ref].dealt+amount);stats.fighters[target.ref].taken=q(stats.fighters[target.ref].taken+amount);
 }
 function decisionSeed(value){let n=2166136261;for(const ch of String(value)){n^=ch.charCodeAt(0);n=Math.imul(n,16777619);}return n>>>0;}
 function recordKnockouts(m){if(!decisive(m))return;m.knockoutRefs=[...new Set([...(m.knockoutRefs||[]),...m.fighters.filter(f=>!alive(f)).map(f=>f.ref)])];}
 function startOvertime(m){
  const regulationRound=Math.min(30,m.round),allies=m.fighters.filter(f=>f.side==='ally'),enemies=m.fighters.filter(f=>f.side==='enemy'),revived=[];
  // A simultaneous knockout needs one representative per side. Count each
  // original member only once, including representatives defeated again.
  if(!allies.some(alive)&&!enemies.some(alive))for(const team of [allies,enemies]){team[0].hp=team[0].maxHp;revived.push(team[0].ref);}
  for(const f of m.fighters){f.shield=0;f.statuses={};}
  const firstSide=m.tiebreakSeed%2?'enemy':'ally',first=firstSide==='ally'?allies:enemies,second=firstSide==='ally'?enemies:allies;
  m.overtime={version:1,regulationRound,firstSide,revived};m.round=31;m.cursor=0;m.order=[];
  for(let i=0;i<Math.max(first.length,second.length);i++){if(first[i])m.order.push(first[i].ref);if(second[i])m.order.push(second[i].ref);}
 }
 function create(allies,enemies,extra={}){
  if(!allies.length||allies.length>3||!enemies.length||enemies.length>3)throw Error('双方必须各有 1–3 位成员。');
  const fighters=[...allies.map(f=>({...clone(f),side:'ally'})),...enemies.map(f=>({...clone(f),side:'enemy'}))];
  if(new Set(fighters.map(f=>f.ref)).size!==fighters.length)throw Error('成员不能重复出场。');
  for(const f of fighters){if(f.skills.length!==4||new Set(f.skills).size!==4||!f.skills.includes('strike')||f.skills.some(id=>!SKILLS[id]))throw Error('每人须带四招，且必须包含「在吗？」。');
   if(['product','ai','data','execution'].some(k=>!Number.isFinite(f.abilities[k])||f.abilities[k]<0||f.abilities[k]>100))throw Error('人物能力数据无效。');
   const health=f.health||Health.calculate(f),maxHp=f.maxHp??health.maxHp;
   if(!Number.isInteger(maxHp)||maxHp<1||maxHp>10000)throw Error('生命上限数据无效。');
   const initShield=Number.isFinite(f.startShield)&&f.startShield>0?Math.min(shieldLimit({effectVersion:2},{maxHp}),q(f.startShield)):0;
   const initStatuses=f.startFocus>0?{focus:{value:Number(f.startFocus),expires:f.startFocusTurns||1}}:{};
   Object.assign(f,{hp:maxHp,maxHp,health,shield:initShield,statuses:initStatuses,turn:0,ready:{},recoveryUses:0});
   const mana=f.mana||Mana.calculate(f),maxMp=f.maxMp??mana.maxMp;
   if(!Number.isInteger(maxMp)||maxMp<1||maxMp>240)throw Error('蓝量上限数据无效。');
   const initMp=Number.isInteger(f.startMp)?Math.max(1,Math.min(maxMp,f.startMp)):maxMp;
   Object.assign(f,{mana,maxMp,mp:initMp,manaTurn:0});
  }
  const order=[];for(let i=0;i<Math.max(allies.length,enemies.length);i++){if(allies[i])order.push(allies[i].ref);if(enemies[i])order.push(enemies[i].ref);}
  const skillBook=Object.fromEntries([...new Set(fighters.flatMap(f=>f.skills))].map(id=>[id,clone(SKILLS[id])]));
  const m={...clone(extra),version:1,effectVersion:2,manaVersion:Mana.VERSION,manaRules:clone(Mana.RULES),skillBook,rulesVersion:C.version,healthVersion:Health.VERSION,phase:'live',round:1,cursor:0,fighters,order,log:[],actionCount:0,settled:false,result:null};
  if(decisive(m)){m.knockoutRefs=[];m.tiebreakSeed=decisionSeed(extra.fixtureId||extra.id||fighters.map(f=>f.ref).join('|'));}
  if(m.damageVersion===1)m.damageStats={version:1,ally:{dealt:0,taken:0},enemy:{dealt:0,taken:0},fighters:Object.fromEntries(fighters.map(f=>[f.ref,{dealt:0,taken:0}]))};
  prepare(m,[]);return m;
 }
 function finish(m,limit=false){
  const allies=m.fighters.filter(f=>f.side==='ally'),enemies=m.fighters.filter(f=>f.side==='enemy');
  recordKnockouts(m);
  if(!limit&&allies.some(alive)&&enemies.some(alive))return false;
  if(decisive(m)){
   const a=allies.filter(alive).length,b=enemies.filter(alive).length;
   const hp=team=>team.reduce((n,f)=>n+ints(f.hp),0),max=team=>team.reduce((n,f)=>n+ints(f.maxHp),0),health=hp(allies)*max(enemies)-hp(enemies)*max(allies),difference=a-b||health;
   if(!difference){startOvertime(m);return false;}
   m.result=difference>0?'win':'loss';m.phase='done';m.decision={kind:m.overtime?'overtime':!limit?'elimination':a!==b?'survivors':'health',allyAlive:a,enemyAlive:b};return true;
  }
  const ratio=a=>a.reduce((n,f)=>n+ints(f.hp),0)/a.reduce((n,f)=>n+ints(f.maxHp),0),a=ratio(allies),b=ratio(enemies);
  m.result=a===b?'draw':a>b?'win':'loss';m.phase='done';return true;
 }
 function event(events,f,type,value,extra={}){events.push({ref:f.ref,type,value:type==='status'?value:q(value),...extra});}
 function cleanDead(f){if(!alive(f)){f.statuses={};f.shield=0;}}
 function prepare(m,events){
  for(let n=0;n<m.order.length&&m.phase==='live';n++){
   const f=actor(m);if(alive(f)){
    f.turn++;
    for(const key of ['burn','poison','regen']){const s=f.statuses[key];if(!s)continue;
     if(key!=='regen'){const amount=Math.min(f.hp,tickValue(f,key,s));f.hp=from(ints(f.hp)-ints(amount));recordDamage(m,f,amount,s.source);event(events,f,key,amount,{cause:'turn-start'});}
     else{const amount=Math.min(f.maxHp-f.hp,s.value);f.hp=from(ints(f.hp)+ints(amount));event(events,f,'heal',amount,{cause:'turn-start'});}
     if(--s.ticks<=0)delete f.statuses[key];
     if(!alive(f)){cleanDead(f);break;}
    }
    const overtimeBefore=m.overtime;if(finish(m))return;if(m.overtime!==overtimeBefore){n=-1;continue;}if(alive(f)){
     if(Mana.uses(m)&&f.manaTurn!==f.turn){if(f.turn>1){const amount=Math.min(f.maxMp-f.mp,Mana.regen(m,f));f.mp+=amount;if(amount)event(events,f,'mana-restore',amount,{cause:'turn-start'});}f.manaTurn=f.turn;}
     return;
    }
   }
   nextSlot(m);if(!m.overtime&&m.round>30){if(finish(m,true))return;if(m.overtime)n=-1;}
  }
 }
 function nextSlot(m){m.cursor++;if(m.cursor>=m.order.length){m.cursor=0;m.round++;}}
 function cooldown(f,id){return Math.max(0,(f.ready[id]||0)-f.turn);}
 function copySource(m,a){return side(m,a,false).filter(f=>f.statuses.focus||f.shield>0).sort((x,y)=>Number(!!y.statuses.focus)-Number(!!x.statuses.focus)||y.shield-x.shield||m.order.indexOf(x.ref)-m.order.indexOf(y.ref))[0];}
 function effectTargets(m,a,t,e){return e.scope==='self'?[a]:e.scope==='allies'?side(m,a,true):e.scope==='enemies'?side(m,a,false):[t];}
 function beneficial(m,a,t,s){
  return s.effects.some(e=>effectTargets(m,a,t,e).some(f=>{
   if(e.type==='damage')return true;
   if(e.type==='heal')return f.hp<f.maxHp;
   if(e.type==='shield')return f.shield<shieldLimit(m,f);
   if(e.type==='cleanse')return negative.some(k=>f.statuses[k]);
   if(e.type==='dispel')return positive.some(k=>f.statuses[k]);
   if(e.type==='break-shield')return f.shield>0;
   if(e.type==='copy-positive'){const source=copySource(m,a);return !!source&&(source.statuses.focus?(f.statuses.focus?.value||0)<source.statuses.focus.value:f.shield<shieldLimit(m,f));}
   if(e.type==='transfer')return negative.some(k=>a.statuses[k]);
   if(e.type==='apply'){const old=f.statuses[e.status];return e.status==='growth'?(old?.value||0)<(e.cap||.24):!old||old.value<e.value||old.ticks<(e.ticks||0);}
   return false;
  }));
 }
 function targets(m,a,id){
  const s=skill(m,id);if(!s||!a)return [];
  let list=s.target==='self'?[a]:side(m,a,['ally','all-allies'].includes(s.target));
  if(s.target==='highest-enemy'){const highest=Math.max(...list.map(f=>f.hp/f.maxHp));list=list.filter(f=>f.hp/f.maxHp===highest).slice(0,1);}
  return list.filter(f=>alive(f)&&beneficial(m,a,f,s));
 }
 function reason(m,a,id){
  const s=skill(m,id);if(!s||!a?.skills.includes(id))return '未携带这个技能';
  if(m.phase!=='live'||!alive(a)||a!==actor(m))return '还没轮到这位成员';
  if(m.overtime&&id!=='strike')return '决胜加赛仅可普攻，伤害逐回合翻倍';
  if(Mana.uses(m)){
   if(!Number.isInteger(a.mp)||a.mp<0||a.mp>a.maxMp)return '本场蓝量数据无效';
   if(a.mp<s.manaCost)return `缺 ${s.manaCost-a.mp} 蓝`;
  }else{
   if(s.recoveryCost&&a.recoveryUses>=2)return '本场两次恢复额度已用完';
   if(cooldown(a,id)>0)return `还需自己行动 ${cooldown(a,id)} 次`;
  }
  if(!targets(m,a,id).length)return '当前没有能生效的目标';return '';
 }
 const legal=(m,a,id)=>!reason(m,a,id);
 function stat(f,s){return s.stat==='best'?Math.max(...Object.values(f.abilities)):f.abilities[s.stat];}
 function applyStatus(m,f,e){
  const old=f.statuses[e.status],s={value:e.value};
  if(m.damageVersion===1&&['poison','burn'].includes(e.status))s.source=e.caster.ref;
  if(e.status==='growth'){s.value=q(Math.min(e.cap||.24,(old?.value||0)+e.value)*100)/100;}
  else if(e.status==='poison'){s.value=Math.max(old?.value||0,e.value);s.cap=e.cap||8;s.ticks=3;}
  else if(e.status==='burn'||e.status==='regen'){s.value=e.status==='burn'?(modern(m)?Math.min(8,Math.max(4,q(f.maxHp*.03))):4):Math.max(old?.value||0,e.resolved?e.value:q(e.value*supportScale(m,f)));s.ticks=Math.min(2,Math.max(old?.ticks||0,e.ticks||1));}
  else{s.value=Math.max(old?.value||0,e.value);s.expires=f.turn+2;if(e.cap)s.cap=e.cap;}
  f.statuses[e.status]=s;
 }
 function transferStatus(a,f,key){
  const src=clone(a.statuses[key]),old=f.statuses[key];delete a.statuses[key];
  if(src.source)src.source=a.ref;
  if(src.expires)src.expires=f.turn+Math.max(1,src.expires-a.turn);
  if(old){src.value=Math.max(old.value,src.value);if(src.ticks)src.ticks=Math.max(old.ticks||0,src.ticks);if(src.expires)src.expires=Math.max(old.expires||0,src.expires);}
  f.statuses[key]=src;
 }
 function execute(m,id,targetRef,advance=true){
  const a=actor(m),s=skill(m,id),why=reason(m,a,id);if(why)throw Error(why);
  const t=targets(m,a,id).find(f=>f.ref===targetRef);if(!t)throw Error('请选择有效目标。');
  const events=[],ability=stat(a,s),base=q(12+ability*.17),single=!s.effects.some(e=>e.type==='damage'&&e.scope==='enemies');
  const boost=Math.max(a.statuses.focus?.value||0,single?(a.statuses.charge?.value||0):0),growth=a.statuses.growth?.value||0;
  const attackModifier=Math.max(.5,1+Math.min(.8,growth+boost-(a.statuses.weak?.value||0)));
  const snapshots=new Map(m.fighters.map(f=>[f.ref,clone(f.statuses)])),losses=new Map(),hitTargets=new Set();
  if(Mana.uses(m)&&s.manaCost){a.mp-=s.manaCost;event(events,a,'mana-spend',s.manaCost);}
  let damaged=false;
  // Damage always precedes newly applied statuses, but explicit dispels/break-shield run in table order.
  const delayed=s.effects.filter(e=>e.type==='apply'||e.type==='recoil'),immediate=s.effects.filter(e=>!delayed.includes(e));
  for(const e of immediate)for(const f of effectTargets(m,a,t,e)){
   if(!alive(f))continue;
   if(e.type==='damage'){
    damaged=true;hitTargets.add(f.ref);
    const snapshot=snapshots.get(f.ref);let power=e.power;
    if(e.executeAt!=null&&snapshots.has(f.ref)&&f.hp/f.maxHp<=e.executeAt)power=e.executePower;
    if(e.growthAt!=null&&growth>=e.growthAt)power=e.growthPower;
    if(e.exposedPower!=null&&snapshot.exposed)power=e.exposedPower;
    const exposed=snapshot.exposed?1+snapshot.exposed.value:1;
    for(let i=0;i<(e.hits||1)&&alive(f);i++){
     const overtimePower=m.overtime?2**Math.min(12,Math.max(1,m.round-30)):1;
     const raw=ints(q(base*power*attackModifier*exposed*overtimePower)),bypass=Math.round(raw*(e.bypass||0)),absorbed=Math.min(ints(f.shield),raw-bypass),amount=Math.min(ints(f.hp),raw-absorbed);
     f.shield=from(ints(f.shield)-absorbed);f.hp=from(ints(f.hp)-amount);
     recordDamage(m,f,from(amount),a.ref);
     losses.set(f.ref,(losses.get(f.ref)||0)+amount);event(events,f,'damage',from(amount),{absorbed:from(absorbed)});
    }
   }else if(e.type==='shield'){const amount=Math.max(0,Math.min(shieldLimit(m,f)-f.shield,q((10+ability*.22)*e.factor*supportScale(m,f))));f.shield=from(ints(f.shield)+ints(amount));event(events,f,'shield',amount);}
   else if(e.type==='heal'){const amount=Math.min(f.maxHp-f.hp,q((14+ability*.23)*e.factor*supportScale(m,f)));f.hp=from(ints(f.hp)+ints(amount));event(events,f,'heal',amount);}
   else if(e.type==='break-shield'){const amount=Math.min(f.shield,e.value);f.shield=from(ints(f.shield)-ints(amount));event(events,f,'break-shield',amount);}
   else if(e.type==='cleanse'||e.type==='dispel'){const key=(e.type==='cleanse'?negative:positive).find(k=>f.statuses[k]);if(key){delete f.statuses[key];event(events,f,e.type,0,{status:key});}}
   else if(e.type==='transfer'){const key=negative.find(k=>a.statuses[k]);if(key){transferStatus(a,f,key);event(events,f,'transfer',0,{status:key});}}
   else if(e.type==='copy-positive'){
    const source=copySource(m,a);if(source){if(source.statuses.focus)applyStatus(m,f,{status:'focus',value:source.statuses.focus.value,caster:a});else f.shield=q(Math.min(shieldLimit(m,f),f.shield+Math.min(e.shieldCap,source.shield)));event(events,f,'copy',0,{source:source.ref});}
   }
  }
  if(damaged){delete a.statuses.focus;delete a.statuses.weak;if(single)delete a.statuses.charge;for(const ref of hitTargets)delete m.fighters.find(f=>f.ref===ref).statuses.exposed;}
  const drain=s.effects.find(e=>e.type==='lifesteal');if(drain&&alive(a)){const amount=Math.min(ints(a.maxHp-a.hp),Math.round([...losses.values()].reduce((n,v)=>n+v,0)*drain.value));a.hp=from(ints(a.hp)+amount);event(events,a,'lifesteal',from(amount));}
  for(const [ref,amount]of losses){const f=m.fighters.find(f=>f.ref===ref),counter=f.statuses.counter&&snapshots.get(ref).counter;if(counter){delete f.statuses.counter;const n=Math.min(ints(a.hp),Math.round(amount*counter.value),ints(counter.cap||10));a.hp=from(ints(a.hp)-n);recordDamage(m,a,from(n),f.ref);event(events,a,'counter',from(n));}}
  for(const e of delayed)for(const f of effectTargets(m,a,t,e)){
   if(!alive(f))continue;
   if(e.type==='recoil'){const n=Math.max(0,Math.min(f.hp-1,e.value));f.hp=q(f.hp-n);event(events,f,'recoil',n);}
   else{const effect={...e,caster:a};if(e.status==='counter'&&modern(m))effect.cap=Math.min(18,Math.max(e.cap||10,Math.round(f.maxHp*.08)));applyStatus(m,f,effect);event(events,f,'status',f.statuses[e.status].value,{status:e.status});}
  }
  if(Mana.uses(m)){if(id==='strike'&&alive(a)){const amount=Math.min(a.maxMp-a.mp,m.manaRules.basicBonus);a.mp+=amount;if(amount)event(events,a,'mana-restore',amount,{cause:'basic'});}}
  else{a.ready[id]=a.turn+s.cooldown+1;if(s.recoveryCost)a.recoveryUses++;}
  for(const [key,value]of Object.entries(a.statuses))if(value.expires!=null&&value.expires<=a.turn)delete a.statuses[key];
  for(const f of m.fighters)cleanDead(f);
  const log={actor:a.ref,skill:id,round:m.round,events};m.actionCount++;m.log.unshift(log);m.log=m.log.slice(0,200);
  const overtimeBefore=m.overtime;
  if(!finish(m)&&advance){if(m.overtime===overtimeBefore)nextSlot(m);if(!m.overtime&&m.round>30)finish(m,true);if(m.phase==='live')prepare(m,events);}
  return log;
 }
 function act(m,id,ref){const draft=clone(m),result=execute(draft,id,ref);Object.assign(m,draft);return result;}
 function preview(m,id,ref){const draft=clone(m),log=execute(draft,id,ref,false);return {events:log.events,fighters:draft.fighters,result:draft.result};}
 function choose(m){
  const a=actor(m),options=[];
  // Preferences are frozen on league fighters. Old saves and player auto keep
  // the original utility; survival and decisive-result bonuses stay dominant.
  const preference={burst:{damage:1.12,heal:.9,shield:.85,status:.95},protect:{damage:.95,heal:1.05,shield:1.25,status:1.1},sustain:{damage:.95,heal:1.2,shield:1.1,status:1.1},control:{damage:1,heal:1,shield:1,status:1.2},attrition:{damage:.95,heal:1,shield:1.05,status:1.25}}[a.aiStyle]||{damage:1,heal:1,shield:1,status:1};
  const danger=x=>['burn','poison'].reduce((n,key)=>n+(x.statuses[key]?tickValue(x,key):0),0);
  const reserve=Mana.uses(m)?Math.max(0,...a.skills.filter(id=>skill(m,id).effects.some(e=>e.type==='heal'||e.type==='cleanse')).map(id=>skill(m,id).manaCost)):0;
  for(const id of a.skills)if(legal(m,a,id))for(const t of targets(m,a,id)){
   const trial=clone(m),before=clone(m.fighters);execute(trial,id,t.ref,false);let score=0;
   for(const f of trial.fighters){const old=before.find(o=>o.ref===f.ref),friend=f.side===a.side;
    score+=(old.hp-f.hp)*(friend?(f.hp>old.hp?-1.1*preference.heal:-1.1):preference.damage)+(f.shield-old.shield)*(friend?.35*preference.shield:-.45*preference.status);
    if(old.hp>0&&f.hp<=0)score+=friend?-120:100;
    for(const [key,s]of Object.entries(f.statuses)){const prev=old.statuses[key]?.value||0;if(key==='burn'||key==='poison')score+=(s.ticks*tickValue(f,key,s)-(old.statuses[key]?.ticks||0)*(old.statuses[key]?tickValue(old,key):0))*(friend?-.85:.85)*preference.status;
     else if(key==='regen')score+=(s.ticks-(old.statuses[key]?.ticks||0))*s.value*(friend?.7:-.7);
     else if(key==='growth')score+=(s.value-prev)*50*(friend?1:-1);
     else if(key==='weak'||key==='exposed')score+=(s.value-prev)*35*(friend?-1:1)*preference.status;
     else score+=(s.value-prev)*40*(friend?1:-1)*preference.status;
    }
    for(const [key,s]of Object.entries(old.statuses))if(!f.statuses[key]){
     if(friend&&negative.includes(key))score+=['burn','poison'].includes(key)?s.ticks*tickValue(old,key,s)*.85:s.value*35;
     if(!friend&&positive.includes(key))score+=key==='regen'?s.ticks*s.value*.7:s.value*40;
    }
    if(friend&&f.hp>0&&old.hp<=danger(old)&&f.hp>danger(f))score+=90;
   }
   if(Mana.uses(m)){
    const after=trial.fighters.find(f=>f.ref===a.ref),cost=skill(m,id).manaCost;
    score+=(after.mp-a.mp)*.18;
    const rescue=before.some(f=>f.side===a.side&&f.hp>0&&(f.hp<=danger(f)||f.hp/f.maxHp<.3)&&trial.fighters.some(n=>n.ref===f.ref&&(n.hp>f.hp||danger(n)<danger(f))));
    const kill=before.some(f=>f.side!==a.side&&f.hp>0&&trial.fighters.some(n=>n.ref===f.ref&&n.hp<=0));
    if(cost&&!kill&&!rescue&&after.mp+Mana.regen(m,after)<reserve)score-=10;
   }
   if(trial.phase==='done')score+=trial.result===(a.side==='ally'?'win':'loss')?1000:trial.result==='draw'?0:-1000;
   options.push({id,target:t.ref,score});
  }
  options.sort((a,b)=>b.score-a.score);if(!options.length)throw Error('没有合法行动。');return options[0];
 }
 const api={create,actor,targets,legal,reason,cooldown,act,preview,choose,skill,shieldLimit,tickValue,SKILLS,negative,positive};root.CombatEngine=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
