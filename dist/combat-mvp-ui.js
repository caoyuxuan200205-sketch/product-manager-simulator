(function(){
  'use strict';
  const root=document.getElementById('combat-app');if(!root)return;
  const H=window.CombatMVP,P=window.Project,storeKey='pm-combat-mvp-v1',E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let people=H.demoPeople(),m,count=3,selected=null,busy=false,auto=false,fast=false,epoch=0,modal=null,timer,assets={},error='',saved=false;
  try{const old=JSON.parse(sessionStorage.getItem(storeKey));if(old?.m?.version===1&&Array.isArray(old.people)&&old.people.length===6){people=old.people;m=old.m;count=m.count;saved=true;}}catch{}
  m??=H.create(people,count);
  const persist=()=>{try{sessionStorage.setItem(storeKey,JSON.stringify({people,m}));}catch{}};
  let frameSequence=0;
  const btn=(action,label,cls='quiet',attrs='')=>`<button class="${cls}" data-combat="${action}" ${attrs}>${window.GameChrome?.frame?.('combat-control-'+(++frameSequence),cls==='main-btn')||''}<span>${label}</span></button>`;
  const iconCells={strike:0,heal:1,guard:2,rally:3,burst:4,wave:5,break:6,drain:7,team:8,help:9,back:10,attack:11};
  const artIcon=(id,cls='')=>{const n=iconCells[id]??0;return `<i class="combat-art-icon ${cls}" style="--icon-x:${n%4*100/3}%;--icon-y:${Math.floor(n/4)*50}%" aria-hidden="true"></i>`;};
  async function load(){
    await Promise.all(['assets/combat-arena-v1.webp','assets/combat-icons-v1.webp'].map(async src=>{const img=new Image();img.src=src;await img.decode();}));
    await Promise.all(people.map(async p=>{const base=`assets/office/${p.asset}/`,meta=await fetch(base+'atlas.json').then(r=>{if(!r.ok)throw Error('角色数据加载失败');return r.json();}),img=new Image();img.src=base+meta.image.replace(/\.png$/,'.webp');await img.decode();assets[p.id]={meta,img};}));
    render();if(saved&&m.phase==='live'&&H.actor(m).side==='enemy')schedule();
  }
  function draw(){for(const c of root.querySelectorAll('canvas[data-sprite]')){const p=m.fighters.find(p=>p.id===Number(c.dataset.sprite)),a=assets[p.id];if(!a)continue;const f=a.meta.frames.find(f=>f.row===(p.side==='ally'?1:0)&&f.col===1)||a.meta.frames[0],ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);const height=280,width=f.sw/f.sh*height;ctx.drawImage(a.img,f.sx,f.sy,f.sw,f.sh,(c.width-width)/2,c.height-height,width,height);}}
  function layoutFighters(){
    const arena=root.querySelector('.arena');if(!arena)return;
    const w=arena.clientWidth,h=arena.clientHeight-(arena.querySelector('.battle-footer')?.offsetHeight||0)-24,compact=h<235;
    arena.classList.toggle('compact-formation',compact);
    const reference=w>=1100&&h>=370;arena.classList.toggle('reference-formation',reference);
    const cardWidth=reference?Math.min(174,w*.116):Math.min(145,Math.max(62,compact?w/7:(w-24)/4-10));
    const elements=[...arena.querySelectorAll('.fighter')];
    for(const el of elements)el.style.width=cardWidth+'px';
    const labelHeight=Math.max(...elements.map(el=>el.querySelector('.fighter-label').offsetHeight));
    const picture=Math.min(160,cardWidth*1.3,Math.max(12,(h-2*(labelHeight+16)-44)/1.84));
    const outer=Math.max(cardWidth/2+12,w*.14),inner=Math.min(w/2-cardWidth/2-8,Math.max(outer+cardWidth+12,w*.34));
    for(const side of ['ally','enemy']){
      const team=m.fighters.filter(p=>p.side===side);
      team.forEach((p,slot)=>{
        const el=elements.find(el=>Number(el.dataset.target)===p.id),depth=reference?[.86,1,1.08][slot]:team.length===3&&slot===0?.72:1.12;
        const imageHeight=(reference?Math.min(165,h*.31):picture)*depth,boxHeight=labelHeight+imageHeight+16;
        let x,y;
        if(team.length===1){x=w*.26;y=h*.78;}
        else if(team.length===2){x=slot===0?outer:inner;y=h-24;}
        else{
          x=slot===0?(outer+inner)/2:slot===1?outer:inner;
          const frontTop=h-24-(labelHeight+picture*1.12+16);
          y=slot===0?Math.max(boxHeight+12,Math.min(h*.55,frontTop-12)):h-24;
        }
        if(reference&&team.length===3){x=w*[.23,.36,.13][slot];y=h*[.58,.78,.94][slot];}
        if(side==='enemy')x=w-x;
        el.style.left=x+'px';el.style.top=y+'px';el.style.height=boxHeight+'px';el.style.zIndex=String(1+Math.round(y/h*6));
        el.style.setProperty('--figure-height',imageHeight+'px');el.style.setProperty('--label-height',labelHeight+'px');el.dataset.depth=depth;
      });
    }
  }
  function fighter(p){
    const a=H.actor(m),valid=selected&&H.targets(m,a,selected).some(t=>t.id===p.id)&&m.phase==='live'&&!busy;
    return `<button class="fighter ${p.side} ${a.id===p.id&&m.phase==='live'?'active':''} ${p.hp<=0?'out':''} ${valid?'targetable':''}" data-combat="target" data-target="${p.id}" aria-label="${E(p.name)}，生命 ${p.hp}，${valid?'选择为目标':'角色'}" ${valid?'':'disabled'}><canvas class="sprite" data-sprite="${p.id}" width="200" height="300"></canvas><span class="fighter-label">${artIcon(p.role==='支援'?'guard':p.role==='分析'?'attack':'strike','role-art')}<span class="health-heading"><strong>${E(p.name)}</strong><small class="unit-level">Lv.${p.level}</small></span><span class="hp-track" role="progressbar" aria-label="${E(p.name)}生命" aria-valuemin="0" aria-valuemax="${p.maxHp}" aria-valuenow="${p.hp}"><i style="width:${p.hp/p.maxHp*100}%"></i></span><span class="health-footer"><span class="health-value">${p.hp} / ${p.maxHp}</span><span class="unit-role">${E(p.role)}</span></span></span><span class="status-tags">${p.hp<=0?'<span>已退场</span>':''}${p.weak?'<span>破绽</span>':''}${p.buff?'<span>攻击 ↑</span>':''}${p.shield?'<span class="shield-text">护盾 '+p.shield+'</span>':''}</span></button>`;
  }
  function skillButton(id){
    const s=H.SKILLS[id],a=H.actor(m),cd=Math.max(0,(a.ready[id]||0)-m.round),disabled=m.phase!=='live'||busy||a.side!=='ally'||!H.legal(m,a,id);
    const group=s.kind==='all'?'全体攻击':['guard','heal','buff'].includes(s.kind)?'队友支援':'单体攻击';
    return `<button class="skill ${selected===id?'selected':''}" data-combat="skill" data-skill="${id}" ${disabled?'disabled':''} title="${E(s.desc)}">${window.GameChrome?.frame?.('combat-skill-'+id)||''}${artIcon(id,'skill-art')}<strong>${s.name}</strong><small>${group}</small><span class="skill-description">${E(s.desc)}</span><span class="cooldown">${cd?'冷却 '+cd:id==='heal'&&a.heals>=2?'已用完':s.cd?'CD '+s.cd:'无冷却'}</span></button>`;
  }
  function render(){
    const a=H.actor(m),s=selected&&H.SKILLS[selected],hint=m.phase==='ready'?'准备好就开始吧':m.phase==='done'?'本场比赛已结束':busy||a.side==='enemy'?'对手正在行动…':s?'等待选择目标…':'选择一个技能，再点击目标';
    root.innerHTML=`<header class="battle-header"><div class="brand-mark"><img src="assets/title-logo-v1.webp" alt="燃烧吧！产品经理"></div><div class="battle-title"><h1>部门友谊赛</h1><p class="battle-status" aria-live="polite">第 ${String(Math.min(30,m.round)).padStart(2,'0')} 回合 · ${m.phase==='ready'?'准备出发':m.phase==='done'?'比赛结束':E(a.name)+'行动'}</p></div><div class="header-tools">${btn('setup',artIcon('team')+'队伍 / 技能')}${btn('help',artIcon('help')+'玩法说明')}<a href="index.html" class="quiet back-game">${window.GameChrome?.frame?.('combat-back')||''}<span>${artIcon('back')}返回游戏</span></a></div></header>
    <section class="arena" aria-label="对战场地"><span class="arena-badge">${m.count} VS ${m.count} · 友谊赛</span><div class="center-emblem">VS</div>${m.fighters.map(fighter).join('')}<div class="action-banner" role="status"></div><span class="team-caption">OUR TEAM / 逐光小队</span><span class="team-caption foe">RIVAL TEAM / 突破小队</span><div class="battle-footer" role="group" aria-label="战斗操作"><div>${m.phase==='ready'?btn('start','开始战斗  »','main-btn'):m.phase==='done'?btn('result','查看战果','main-btn'):btn('auto',auto?'停止自动  »':'自动战斗  »','main-btn')}${m.phase==='live'?btn('speed',fast?'速度 2×':'速度 1×'):''}</div></div></section>
    <section class="command-panel">${window.GameChrome?.dockFrame?.()||''}<div class="commander"><span class="commander-heading">当前行动</span><div class="commander-info"><h2>${E(a.name)} <small>Lv.${a.level}</small></h2><p>${E(a.role)} · ${a.side==='ally'?'我方队员':'对方队员'}</p><span class="commander-hp"><i style="width:${a.hp}%"></i></span><span class="commander-health">${a.hp} / ${a.maxHp}</span></div></div><div class="skill-grid">${a.skills.map(skillButton).join('')}</div><aside class="battle-feed"><span class="eyebrow">BATTLE LOG <b>▸</b></span>${m.log.slice(0,2).map(e=>`<p>${E(m.fighters.find(p=>p.id===e.actor).name)}：${H.SKILLS[e.skill].name}</p>`).join('')||'<p>角色已经就位，等你发出第一道指令。</p>'}${selected?`<p class="feed-selected">${E(a.name)} 选择了技能「${s.name}」</p>`:''}<p class="feed-hint" id="skill-hint">—— ${E(hint)}</p></aside></section>
    ${modalHTML()}`;
    draw();layoutFighters();
  }
  function modalHTML(){
    if(!modal)return '';
    let body='';
    if(modal==='setup')body=`<span class="eyebrow">YOUR SQUAD</span><h2>带上队友，准备出发。</h2><p>自己占一个位置，最多带两名队友。每人带 4 个技能，精准一击固定携带。调整后开始一场新比赛。</p><div class="setup-count">${[1,2,3].map(n=>btn('count',n+' 人队','quiet '+(count===n?'selected':''),`data-count="${n}"`)).join('')}</div>${people.slice(0,count).map(p=>`<section class="loadout-person"><h3>${E(p.name)} · ${E(p.role)} <small>已选 ${p.loadout.length}/4</small></h3><div class="loadout-list">${Object.entries(H.SKILLS).map(([id,s])=>btn('equip',`${artIcon(id)} ${s.name}`,'quiet '+(p.loadout.includes(id)?'on':''),`data-person="${p.id}" data-skill="${id}" ${id==='strike'?'disabled':''} title="${E(s.desc)}"`)).join('')}</div></section>`).join('')}<div class="loadout-hint" role="status">${E(error||'先取消一个已选技能，再选择新技能。')}</div><div class="sheet-actions">${btn('close','返回')}${btn('new','开始新比赛','main-btn')}</div>`;
    if(modal==='help')body=`<span class="eyebrow">HOW TO PLAY</span><h2>选一招，轮流出手。</h2><div class="help-list">① 轮到自己人时，选择下方一个技能。<br>② 点击带虚线圆圈的目标，角色就会出招。<br>③ 对方全员血量归零，就赢了。<br>④ 每人可从 8 个技能里选 4 个带上场。<br>⑤ 经验攒满才升级，升级后基础能力才增加。</div><p>护盾抵挡伤害；破绽让下一次受伤增加 35%；强化让下一次攻击增加 40%。恢复技能每人每局最多两次。战斗最多 30 回合，之后比较剩余生命比例。</p><p>本页使用演示队伍，展示玩家成长效果所需的等级数据也独立于正式生涯。</p><div class="sheet-actions">${btn('close','知道了','main-btn')}</div>`;
    if(modal==='result')body=`<span class="result-symbol">${m.result==='win'?'✦':m.result==='draw'?'◇':'↗'}</span><span class="eyebrow"> MATCH COMPLETE</span><h2>${m.result==='win'?'配合得漂亮，我们赢了！':m.result==='draw'?'势均力敌，下次再见。':'这次差一点，再试一次。'}</h2><p>第 ${Math.min(30,m.round)} 回合结束 · ${m.result==='win'?'胜利经验 +10':'完赛经验 +8'} · 本次成长仅属于试玩队伍</p>${m.receipts.map(r=>{const status=P.levelStatus(people.find(p=>p.id===r.id)),attrs=r.rows.filter(x=>x.type==='attribute');return `<div class="xp-person"><strong>${E(r.name)} <span>${r.after.level>r.before.level?'✦ 升级！ ':''}Lv.${r.before.level}${r.after.level>r.before.level?' → '+r.after.level:''}</span></strong><p>${attrs.length?attrs.map(x=>`${E(x.label)} ${x.before} → ${x.after}`).join('　'):'经验已累积，下次升级后提升能力'}</p><div class="xp-bar"><i style="width:${status.xp/status.threshold*100}%"></i></div><p>等级经验 ${status.xp.toFixed(1)} / ${status.threshold}</p></div>`;}).join('')}<div class="sheet-actions">${btn('close','查看赛场')}${btn('rematch','再来一场','main-btn')}</div>`;
    return `<div class="veil"><section class="sheet" role="dialog" aria-modal="true" aria-label="${modal==='setup'?'队伍与技能':modal==='result'?'比赛结果':'玩法说明'}">${body}</section></div>`;
  }
  function schedule(){clearTimeout(timer);if(m.phase!=='live'||modal||document.hidden||busy)return;if(H.actor(m).side==='enemy'||auto){const token=epoch;timer=setTimeout(()=>{if(token!==epoch)return;const choice=H.choose(m);void perform(choice.id,choice.target);},fast?240:650);}}
  async function perform(id,target){
    if(busy||m.phase!=='live')return;busy=true;selected=null;
    const token=epoch,source=H.actor(m).id,event=H.act(m,id,target);
    if(m.phase==='done')H.settle(m,people,P);
    persist();render();
    const banner=root.querySelector('.action-banner');banner.textContent=`${m.fighters.find(p=>p.id===source).name} · ${H.SKILLS[id].name}`;
    const origin=root.querySelector(`[data-target="${source}"]`);origin?.classList.add('acting');
    const arena=root.querySelector('.arena'),ar=arena.getBoundingClientRect(),start=origin?.getBoundingClientRect();
    for(const e of event.events){const el=root.querySelector(`[data-target="${e.id}"]`);if(!el)continue;el.classList.add('hit');const n=document.createElement('span');n.className='float-number '+e.type;n.textContent=(e.type==='damage'?'−':'+')+e.value+(e.type==='shield'?' 盾':e.type==='buff'?'%':'');el.append(n);
      if(start&&e.id!==source){const dest=el.getBoundingClientRect(),dx=dest.x+dest.width/2-(start.x+start.width/2),dy=dest.y+dest.height/2-(start.y+start.height/2),beam=document.createElement('i');beam.className='beam';beam.style.cssText=`left:${start.x+start.width/2-ar.x}px;top:${start.y+start.height/2-ar.y}px;width:${Math.hypot(dx,dy)}px;transform:rotate(${Math.atan2(dy,dx)}rad)`;arena.append(beam);}}
    await new Promise(resolve=>setTimeout(resolve,matchMedia('(prefers-reduced-motion: reduce)').matches?80:fast?360:850));
    if(token!==epoch)return;busy=false;if(m.phase==='done'){auto=false;modal='result';}render();schedule();
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-combat]');if(!b||b.disabled)return;const a=b.dataset.combat;
    if(a==='skill'){if(busy||m.phase!=='live'||H.actor(m).side!=='ally')return;selected=b.dataset.skill;render();}
    if(a==='target'&&selected)void perform(selected,Number(b.dataset.target));
    if(a==='start'){m.phase='live';persist();render();schedule();}
    if(a==='auto'){auto=!auto;selected=null;render();schedule();}
    if(a==='speed'){fast=!fast;render();schedule();}
    if(a==='setup'||a==='help'||a==='result'){if(busy)return;auto=false;clearTimeout(timer);modal=a;error='';render();focusDialog();}
    if(a==='close'){modal=null;render();schedule();}
    if(a==='count'){count=Number(b.dataset.count);error='';render();}
    if(a==='equip'){const p=people.find(p=>p.id===Number(b.dataset.person)),id=b.dataset.skill;if(p.loadout.includes(id))p.loadout=p.loadout.filter(x=>x!==id);else if(p.loadout.length<4)p.loadout.push(id);else error='四个技能格已满，请先取消一个技能。';render();}
    if(a==='new'||a==='rematch'){
      if(a==='new'&&people.slice(0,count).some(p=>p.loadout.length!==4)){error='每位出场角色都需要选满 4 个技能。';render();return;}
      epoch++;clearTimeout(timer);busy=false;auto=false;selected=null;modal=null;m=H.create(people,a==='rematch'?m.count:count);m.phase='live';persist();render();schedule();
    }
  });
  function focusDialog(){root.querySelector('.sheet button:not(:disabled)')?.focus();}
  document.addEventListener('keydown',e=>{if(!modal)return;if(e.key==='Escape'){modal=null;render();schedule();}if(e.key==='Tab'){const els=[...root.querySelectorAll('.sheet button:not(:disabled),.sheet a')];if(!els.length)return;const first=els[0],last=els.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer);else schedule();});
  window.addEventListener('resize',layoutFighters);
  window.CombatPreview={get match(){return m;},get people(){return people;},get assets(){return assets;}};
  load().catch(e=>{root.innerHTML=`<section class="sheet"><h2>战斗页面加载失败</h2><p>${E(e.message)}</p><button onclick="location.reload()">重新加载</button></section>`;});
})();
