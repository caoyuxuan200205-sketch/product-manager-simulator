(function(root){
  'use strict';
  const SKILLS={
    strike:{name:'精准一击',icon:'➶',kind:'attack',stat:'product',power:1,cd:0,desc:'对一名对手造成伤害。随时可用。'},
    burst:{name:'火力全开',icon:'✦',kind:'attack',stat:'ai',power:1.7,cd:2,desc:'对一名对手造成大量伤害。冷却 2 回合。'},
    guard:{name:'稳住阵脚',icon:'⬡',kind:'guard',stat:'execution',cd:2,desc:'为一名队友提供护盾，最多 40 点。冷却 2 回合。'},
    heal:{name:'打起精神',icon:'✚',kind:'heal',stat:'execution',cd:3,desc:'恢复一名队友的生命。冷却 3 回合，每人每局 2 次。'},
    wave:{name:'全场聚焦',icon:'◎',kind:'all',stat:'ai',power:.72,cd:3,desc:'攻击全体对手。冷却 3 回合。'},
    break:{name:'看穿弱点',icon:'⌖',kind:'break',stat:'data',power:.65,cd:2,desc:'攻击一名对手，使其下一次受到的伤害增加 35%。'},
    rally:{name:'默契配合',icon:'↟',kind:'buff',stat:'product',cd:3,desc:'使一名队友的下一次攻击伤害提高 40%。'},
    drain:{name:'乘胜追击',icon:'ϟ',kind:'drain',stat:'execution',power:1.05,cd:2,desc:'攻击一名对手，并恢复本次伤害一半的生命。'}
  };
  const definitions=[
    ['zhao-qihang','赵启航','你 · 队长',{product:74,ai:64,data:66,execution:72},['strike','burst','break','guard']],
    ['lin-yue','林悦','支援',{product:70,ai:56,data:73,execution:82},['strike','heal','guard','rally']],
    ['zhou-yan','周砚','主攻',{product:65,ai:84,data:70,execution:67},['strike','burst','wave','drain']],
    ['qin-feng','秦锋','主攻',{product:65,ai:78,data:68,execution:74},['strike','burst','wave','drain']],
    ['xu-zhixing','许知行','分析',{product:73,ai:64,data:80,execution:65},['strike','break','burst','rally']],
    ['he-chuan','何川','支援',{product:65,ai:61,data:68,execution:79},['strike','guard','heal','rally']]
  ];
  function demoPeople(){return definitions.map((d,i)=>({id:i,name:d[1],asset:d[0],role:d[2],state:'已入职',archetype:{realAbilities:{...d[3]}},development:{version:2,level:1,levelXp:44,totalXp:44,initial:{...d[3]},caps:{product:96,ai:96,data:96,execution:96},xp:{product:16,ai:12,data:8,execution:8},log:[]},loadout:[...d[4]]}));}
  function create(people,count=3){
    count=Math.max(1,Math.min(3,Math.floor(Number(count)||3)));
    const fighters=[...people.slice(0,count),...people.slice(3,3+count)].map(p=>({id:p.id,name:p.name,asset:p.asset,role:p.role,side:p.id<3?'ally':'enemy',level:p.development.level,abilities:{...p.archetype.realAbilities},skills:[...p.loadout],hp:100,maxHp:100,shield:0,weak:false,buff:false,ready:{},heals:0}));
    const order=[];for(let i=0;i<count;i++)order.push(fighters[i].id,fighters[count+i].id);
    return {version:1,fighters,order,cursor:0,round:1,phase:'ready',result:null,settled:false,receipts:[],log:[],count};
  }
  const actor=m=>m.fighters.find(p=>p.id===m.order[m.cursor]);
  const legal=(m,a,id)=>{const s=SKILLS[id];return !!s&&a.hp>0&&a.skills.includes(id)&&(a.ready[id]||0)<=m.round&&!(id==='heal'&&a.heals>=2);};
  function targets(m,a,id){const s=SKILLS[id];if(!s)return [];const friendly=['guard','heal','buff'].includes(s.kind);return m.fighters.filter(p=>p.hp>0&&(friendly?p.side===a.side:p.side!==a.side));}
  function finish(m){
    const ally=m.fighters.filter(p=>p.side==='ally'),enemy=m.fighters.filter(p=>p.side==='enemy');
    if(!ally.some(p=>p.hp>0)||!enemy.some(p=>p.hp>0)||m.round>30){
      const a=ally.reduce((v,p)=>v+p.hp,0),b=enemy.reduce((v,p)=>v+p.hp,0);
      m.result=a===b?'draw':a>b?'win':'loss';m.phase='done';return true;
    }return false;
  }
  function act(m,id,targetId){
    if(m.phase!=='live')throw Error('当前不在战斗中');
    const a=actor(m),s=SKILLS[id];if(!legal(m,a,id))throw Error('技能不可用');
    const possible=targets(m,a,id),t=possible.find(p=>p.id===Number(targetId));if(!t)throw Error('请选择有效目标');
    const events=[],strength=a.abilities[s.stat],base=12+strength*.17;
    const victims=s.kind==='all'?possible:[t];
    for(const v of victims){
      if(s.kind==='heal'){const n=Math.min(100-v.hp,Math.round(14+strength*.23));v.hp+=n;events.push({id:v.id,value:n,type:'heal'});}
      else if(s.kind==='guard'){const n=Math.min(40-v.shield,Math.round(10+strength*.22));v.shield+=n;events.push({id:v.id,value:n,type:'shield'});}
      else if(s.kind==='buff'){v.buff=true;events.push({id:v.id,value:40,type:'buff'});}
      else{
        const raw=Math.round(base*s.power*(v.weak?1.35:1)*(a.buff?1.4:1)*10)/10,absorbed=Math.min(v.shield,raw),damage=Math.min(v.hp,raw-absorbed);
        v.shield=Math.max(0,v.shield-absorbed);v.hp=Math.max(0,Math.round((v.hp-damage)*10)/10);v.weak=s.kind==='break';
        events.push({id:v.id,value:Math.round(damage*10)/10,absorbed,type:'damage'});
        if(s.kind==='drain'){const n=Math.min(100-a.hp,Math.round(damage/2));a.hp+=n;events.push({id:a.id,value:n,type:'heal'});}
      }
    }
    if(!['heal','guard','buff'].includes(s.kind))a.buff=false;
    if(id==='heal')a.heals++;
    a.ready[id]=m.round+s.cd+1;
    if(!s.cd)a.ready[id]=m.round;
    const event={actor:a.id,skill:id,events,round:m.round};
    m.log.unshift(event);m.log=m.log.slice(0,180);
    if(!finish(m)){
      do{m.cursor++;if(m.cursor===m.order.length){m.cursor=0;m.round++;if(finish(m))break;}}while(actor(m).hp<=0);
    }
    return event;
  }
  function choose(m){
    const a=actor(m),available=a.skills.filter(id=>legal(m,a,id)),friends=targets(m,a,'heal').sort((x,y)=>x.hp-y.hp),enemies=targets(m,a,'strike').sort((x,y)=>x.hp-y.hp);
    let id=available.includes('heal')&&friends[0].hp<48?'heal':available.includes('wave')&&enemies.length>1?'wave':available.includes('burst')?'burst':available.includes('break')?'break':available.includes('drain')?'drain':'strike';
    return {id,target:['heal','guard','rally'].includes(id)?friends[0].id:enemies[0].id};
  }
  function settle(m,people,P){
    if(m.phase!=='done'||m.settled)return m.receipts;
    const receipts=m.fighters.filter(p=>p.side==='ally').map(f=>{
      const p=people.find(p=>p.id===f.id),before=P.growthSnapshot(p),weights={};
      for(const e of m.log.filter(e=>e.actor===f.id)){const k=SKILLS[e.skill].stat;weights[k]=(weights[k]||0)+1;}
      const sum=Object.values(weights).reduce((a,b)=>a+b,0);if(!sum)weights.execution=1;else for(const k in weights)weights[k]/=sum;
      P.grow(p,weights,m.result==='win'?10:8,1,'赛事试玩');
      return {id:p.id,name:p.name,before,after:P.growthSnapshot(p),rows:P.levelRows(p,before)};
    });m.receipts=receipts;m.settled=true;return receipts;
  }
  const api={SKILLS,demoPeople,create,actor,legal,targets,act,choose,settle};root.CombatMVP=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
