/* First-entry battle coaching; presentation reuses the onboarding meeting. */
(function(root){
 'use strict';
 const VERSION=1,who={name:'周砚',title:'产品总监 · 赛前指导',portraitId:116},E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const prep=[
  {label:'赛前碰头会',title:'先组好队，再一起上场。',text:'比赛用的是你和已入职队友的真实能力，成长也会存回生涯。我先带你认一下备战页，开打后再陪你实际出一招。',hint:'这段指导不扣资金，也不会替你报名或修改阵容。',intro:true},
  {label:'挑选上场队友',title:'你是队长，再带最多两位队友。',target:'.cb-prep-bench',text:'右侧是已经入职的候选队友。指导结束后，可以把人物拖到上场位，也可以点击「上场」。拖到已有队友的位置可以替换；点角色右上角 × 可以让他下场。',hint:'队长固定上场，允许一至三人出战。联赛对手固定三人，少员时会提示；部门切磋按我方人数匹配。'},
  {label:'配置携带技能',title:'每人八招，挑四招带上场。',target:'.cb-prep-skills',text:'点击角色下方四个技能，打开携带配置。只能选择已经学会的招式，「在吗？」普攻固定保留。升级与完赛会逐步学会新招，不需要在这里一次看完所有说明。',hint:'确认出战后锁定这场的阵容与四招；下场比赛前还能调整。'},
  {label:'血量与蓝量',title:'血条下面，更细的一条是蓝量。',target:'.cb-prep-vitals',text:'每人有自己的血量和蓝量，升级后还会提升。技能按蓝量消耗，不用等冷却。普攻不耗蓝，还会额外回蓝；轮到自己行动时，也会按规则恢复蓝量。',hint:'不用记数值。开打后，每个技能会显示所需蓝量，蓝不够会明确提示。'},
  {label:'准备出战',title:'准备好了，再确认出战。',target:'.cb-prep-footer',text:'联赛对手由本轮赛程决定，在比赛日的游戏时间 15:00 开赛。可以提前配好阵容，到点确认出战。部门切磋则可以选择对手。',hint:'返回游戏会暂停并保留比赛；联赛退赛直接记负，无奖金和经验，不能重赛。正常完赛自动保存奖励。',finish:true}
 ];
 const battle=[
  {label:'第一次实战',title:'现在轮到你发出第一道指令。',target:'.command-panel',text:'双方按顺序轮流行动。当前行动者和可用技能都在下方；角色头顶的高亮也会告诉你，现在轮到谁。先别急着自动战斗，我陪你走一遍。',hint:'阅读期间，对手和自动战斗都会等待，不会抢先出招。'},
  {label:'观察状态',title:'先看血蓝，再决定怎么出手。',target:'.fighter.ally .fighter-label',text:'上方是生命，下方细条是蓝量。角色受到中毒、灼烧、虚弱等效果时，会出现专门的状态图标；以后点击角色或状态标签，就能查看具体规则。',hint:'生命归零会退场；用恢复、护盾或净化，也能帮队友争取机会。'},
  {label:'技能与预览',title:'先选技能，再选目标。',target:'.skill-grid',text:'下方每张技能卡都会说明用途与蓝量消耗。选中技能后，可选目标会亮起，并显示这次施放的数值预览。群体技能和自保技能还需要再确认一次。',hint:'蓝量不足时技能不可用；普攻始终是你的保底选择。'},
  {label:'实战练习 · 选招',title:'先点击「在吗？」普攻。',target:'[data-cb="skill"][data-skill="strike"]',text:'这次先试试不耗蓝的普攻。点击下方高亮的「在吗？」，看看哪些对手可以被选中。',hint:'只有你点击，才会选招；本步骤不会自动帮你消耗蓝量或行动。',practice:'skill'},
  {label:'实战练习 · 选目标',title:'再点击一位高亮的对手。',target:'.fighter.enemy.targetable',text:'现在选一个对手，完成这次真实攻击。人物会出招，战报会记录实际伤害，普攻回蓝也会按正常规则计算。',hint:'这是本场正式行动，不是预演；选目标前请先看看数值预览。',practice:'target'},
  {label:'接下来交给你',title:'第一招完成，继续带队吧。',target:'.battle-footer',text:'你已经学会了选招和选目标。需要时可以开启自动战斗或切换速度；返回办公室会保留比赛进度。战后会展示奖金、经验和升级变化。',hint:'首次升级只需 8 经验；仍有成长空间的队员，第一场完赛就能升到 Lv.2。',finish:true}
 ];
 let surface=null,layer=null,resizeObserver=null;
 const career=()=>root.state?.career,record=()=>career()?.combat?.tutorial,steps=()=>record()?.phase==='battle'?battle:prep,current=()=>steps()[record()?.step||0];
 const active=()=>root.state?.page==='combat'&&record()?.status==='active';
 const save=()=>root.persistCareer?.();
 function prepare(c,onField,selected){
  const h=root.CareerCombat.ensure(c);let changed=false,p=h.tutorial;
  if(!p||p.version!==VERSION){p=h.tutorial={version:VERSION,status:h.active||h.history.length?'completed':'active',phase:'prep',step:0};changed=true;}
  if(onField&&h.active?.phase==='done'&&p.status==='active'){p.status='completed';changed=true;}
  else if(onField&&h.active?.phase==='live'&&(p.status==='pending-battle'||p.status==='active'&&p.phase==='prep')){Object.assign(p,{status:'active',phase:'battle',step:0,practice:root.CombatEngine.actor(h.active).side==='ally'});changed=true;}
  if(p.status==='active'&&p.phase==='battle'&&p.step===4&&selected!=='strike'){p.step=3;changed=true;}
  if(changed)save();
 }
 function unmount(){resizeObserver?.disconnect();resizeObserver=null;layer?.remove();layer=null;if(surface)surface.querySelector('#combat-app')?.removeAttribute('inert');surface=null;}
 function dismiss(){const p=record();if(!p)return;Object.assign(p,{status:'skipped',finishedDay:career().day});save();root.render?.();}
 function replay(onField){const h=root.CareerCombat.ensure(career()),m=h.active;h.tutorial={version:VERSION,status:'active',phase:onField&&m?.phase==='live'?'battle':'prep',step:0,practice:!!m&&m.phase==='live'&&root.CombatEngine.actor(m).side==='ally'};save();}
 function allow(action){if(!active())return true;const s=current();return record().phase==='battle'&&record().practice&&((s.practice==='skill'&&action==='skill')||(s.practice==='target'&&action==='target'));}
 function action(kind,detail){
  const p=record();if(!active()||p.phase!=='battle'||!p.practice)return;
  if(p.step===3&&kind==='skill'&&detail==='strike')p.step=4;
  else if(p.step===4&&kind==='cast'){if(root.CareerCombat.active(career())?.phase==='done')p.status='completed';else p.step=5;}
  else return;save();
 }
 function avatar(){
  if(root.avatar)return root.avatar(who,'om-avatar');
  const id=who.portraitId,sheet=root.InternPool.PORTRAIT_SHEETS[Math.floor(id/6)],local=id%6;
  return `<span class="avatar om-avatar cb-guide-avatar" role="img" aria-label="周砚"><span style="background-image:url('assets/portraits_${sheet}.webp');background-position:${local%3*50}% ${local<3?0:100}%"></span></span>`;
 }
 function mount(nextSurface){
  unmount();surface=nextSurface;if(!active())return;
  const p=record(),s=current(),list=steps(),practice=!!s.practice&&p.practice;
  layer=document.createElement('div');layer.className='cb-tutorial';layer.innerHTML=`<svg class="om-shade" aria-hidden="true"><path fill-rule="evenodd"></path></svg><div class="om-focus" aria-hidden="true"></div><section class="om-card ${s.intro?'om-welcome':''}" role="dialog" aria-modal="true" aria-labelledby="cb-guide-title" aria-describedby="cb-guide-copy" tabindex="-1"><div class="om-frame" aria-hidden="true">${root.CareerSetup?.panelFrame('combat-guide-frame',s.intro?600:432)||''}</div><header><span><i></i> ${p.phase==='prep'?'赛前碰头会':'实战指导进行中'}</span><button type="button" data-combat-guide="skip">跳过教程 ×</button></header><div class="om-speaker">${avatar()}<div><b>${who.name}</b><small>${who.title}</small></div><span>${p.step+1} / ${list.length}</span></div><div class="om-step-label">${E(s.label)}</div><h2 id="cb-guide-title">${E(s.title)}</h2><div id="cb-guide-copy" class="om-copy"><p>${E(!p.practice&&s.practice?'轮到你行动时，点击「在吗？」再点击高亮对手，就能完成一次普攻。这里先认识位置，教程结束后可以亲自尝试。':s.text)}</p><div class="om-hint">${E(s.hint)}</div></div><footer><div class="om-progress" aria-label="第 ${p.step+1} 步，共 ${list.length} 步">${list.map((_,i)=>`<i class="${i===p.step?'current':i<p.step?'done':''}"></i>`).join('')}</div><div>${p.step&&!practice?'<button type="button" class="om-prev" data-combat-guide="prev">上一步</button>':''}<button type="button" class="om-next" data-combat-guide="next" ${practice?'disabled':''}>${s.finish?p.phase==='prep'?'开始备战':'开始自主战斗':practice?s.practice==='skill'?'等待你选择普攻':'等待你选择目标':'下一步'} <span>→</span></button></div></footer></section>`;
  surface.append(layer);surface.querySelector('#combat-app').inert=!practice;
  layer.addEventListener('click',e=>{const b=e.target.closest('[data-combat-guide]');if(!b||b.disabled)return;e.preventDefault();e.stopPropagation();if(b.dataset.combatGuide==='skip'){dismiss();return;}if(b.dataset.combatGuide==='prev')p.step=Math.max(0,p.step-1);else if(s.finish){p.status=p.phase==='prep'?'pending-battle':'completed';p.finishedDay=career().day;}else p.step++;save();root.render();});
  place();resizeObserver=new ResizeObserver(place);resizeObserver.observe(layer.querySelector('.om-card'));
  layer.querySelector('.om-card').focus({preventScroll:true});
 }
 function place(){
  if(!layer||!active())return;const s=current(),card=layer.querySelector('.om-card'),w=root.innerWidth,h=root.innerHeight,pad=12,gap=16;
  const target=s.target&&surface.querySelector(s.target),r=target?.getBoundingClientRect();let hole=null;
  if(r&&r.width&&r.height){const x=Math.max(5,r.left-5),y=Math.max(5,r.top-5),right=Math.min(w-5,r.right+5),bottom=Math.min(h-5,r.bottom+5);if(right>x&&bottom>y)hole={x,y,width:right-x,height:bottom-y};}
  layer.querySelector('.om-shade path').setAttribute('d',`M0 0H${w}V${h}H0Z${hole?` M${hole.x} ${hole.y}v${hole.height}h${hole.width}v-${hole.height}Z`:''}`);
  const ring=layer.querySelector('.om-focus');ring.hidden=!hole;if(hole)Object.assign(ring.style,{left:hole.x+'px',top:hole.y+'px',width:hole.width+'px',height:hole.height+'px'});
  card.style.maxHeight=(h-pad*2)+'px';let cw=card.offsetWidth,ch=card.offsetHeight,x=(w-cw)/2,y=(h-ch)/2;
  if(hole&&!s.intro){
   const spaces=[{x:pad,y:pad,width:hole.x-gap-pad,height:h-pad*2},{x:hole.x+hole.width+gap,y:pad,width:w-hole.x-hole.width-gap-pad,height:h-pad*2},{x:pad,y:pad,width:w-pad*2,height:hole.y-gap-pad},{x:pad,y:hole.y+hole.height+gap,width:w-pad*2,height:h-hole.y-hole.height-gap-pad}];
   const region=spaces.filter(r=>r.width>=Math.min(cw,w-24)&&r.height>=Math.min(ch,220)).sort((a,b)=>Math.min(b.height,ch)-Math.min(a.height,ch)||b.width-a.width)[0];
   if(region){card.style.maxHeight=region.height+'px';ch=card.offsetHeight;x=region.width===w-pad*2?Math.max(pad,Math.min(hole.x,w-cw-pad)):region.x;y=region.y+Math.max(0,(region.height-ch)/2);}
  }
  card.style.left=Math.max(pad,Math.min(w-cw-pad,x))+'px';card.style.top=Math.max(pad,Math.min(h-ch-pad,y))+'px';
 }
 function key(event){
  if(!active())return false;
  if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();dismiss();return true;}
  if(event.key==='Tab'){
   const s=current(),practice=record().practice&&s.practice,targets=practice?[...surface.querySelectorAll(s.target)].filter(el=>!el.disabled):[],items=[...targets,...layer.querySelectorAll('button:not(:disabled)')],index=items.indexOf(surface.activeElement);event.preventDefault();items[index<0?(event.shiftKey?items.length-1:0):(index+(event.shiftKey?-1:1)+items.length)%items.length]?.focus({preventScroll:true});return true;
  }
  return false;
 }
 root.addEventListener('resize',place);
 root.CombatTutorial={prepare,mount,unmount,active,dismiss,replay,allow,action,key,prepSteps:prep,battleSteps:battle};
})(window);
