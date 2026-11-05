/* Opt-in 3D office view. Uses the active career, never reads another save slot. */
(function(root) {
  let current=null, generation=0, resources, world=null, worldSig='', handoff=null,trackedRef=null,following=false;
  const selection=()=>({ref:trackedRef,following});
  function cancelFollow(){following=false;}
  function track(ref){
    if(!world?.records.has(ref))return;trackedRef=ref;following=true;
    if(current?.travel)current.travel.querySelector('select').value=ref;
    const a=world.records.get(ref).a;if(current?.floor===a.homeFloor&&!a.hidden)current.api?.focus?.(a.position.x,a.position.z,3,true);
    if(current?.public){const visible=current.api?.actors.find(a=>a.ref===ref&&!a.hidden);if(visible)current.api.focus(visible.position.x,visible.position.z,3,true);}
    updateFollow(current);
  }
  function updateFollow(e){
    if(!e||!following||e.api?.isEditing())return;
    const s=world.status(trackedRef);if(!s){following=false;return;}
    if(s.floor!==e.floor&&!e.followQueued){e.followQueued=true;queueMicrotask(()=>{if(current===e&&following)root.OfficeUI.action('follow-floor',{floor:String(world.status(trackedRef).floor)});e.followQueued=false;});}
  }
  const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const save=()=>{if(!root.officePreview)root.persistCareer?.();};
  function signature(c,floor) {
    return JSON.stringify([c.day,floor,root.Office.roster(c,root.people).map(m=>[m.ref,m.name,m.role,m.person.portraitId,m.person.gender,root.Office.locate(c,m.ref)])]);
  }
  function script(src) {return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=()=>{s.remove();reject(Error('无法加载 '+src));};document.head.append(s);});}
  function load() {
    if(!resources) resources=(async()=>{
      await Promise.all(['office-3d-floor.js','office-3d-poses.js','office-3d-life.js','office-3d-interaction.js','office-3d-clock.js'].map(s=>script(s+'?v=game-4')));
      await script('office-3d-layout.js?v=game-4');await script('office-3d-ambient.js?v=game-4');await script('office-3d-world.js?v=game-4');
      const [html,module,publicModule]=await Promise.all([fetch('office-3d.html?v=game-5').then(r=>{if(!r.ok)throw Error('无法加载 3D 界面');return r.text();}),import('./office-3d.js?v=game-5'),import('./office-3d-public.js?v=game-5')]);
      return {html,module,publicModule};
    })().catch(e=>{resources=null;throw e;});
    return resources;
  }
  function park() {current?.host.remove();}
  function stop() {generation++;const old=current;current=null;if(old){old.control?.cancel('已离开当前 3D 办公室');old.api?.dispose?.();if(old.public)root.OfficeActor.stop();else old.host.remove();}checkpoint();}
  function checkpoint(){if(world&&world.c===root.state.career)world.checkpoint();else if(root.state.career)root.OfficeActor.checkpointJourneys(root.state.career);}
  function prepare3D(){handoff=root.OfficeActor.entries();const selected=root.OfficeActor.selection();trackedRef=selected.ref;following=false;world=null;}
  function use2D(){world?.ambient?.cancel();stop();if(world){root.OfficeActor.resumeWorld(world);if(trackedRef&&following)root.OfficeActor.select(trackedRef);world=null;}handoff=null;}
  function ensureWorld(c){
    const sig=signature(c,0);
    if(!world||world.c!==c||worldSig!==sig){
      if(world&&world.c!==c){trackedRef=null;following=false;}world?.ambient?.cancel();checkpoint();world=new root.Office3DWorld.World(c,root.people);worldSig=sig;
      if(handoff){world.adopt(handoff);handoff=null;}
    }
    return world;
  }
  function clockFor(e){
    return new root.Office3DClock.Clock(e.c,{snapshot:()=>e.control?.snapshot(),step:dt=>world.step(dt,e.control),cancel:reason=>e.control?.cancel(reason)},
      {save,ended:()=>root.advanceOfficeMorning?.()});
  }
  async function mount(c,floor,shell) {
    shell.classList.add('office-3d-active');
    root.OfficeActor.stop();root.OfficeSocial?.close(false);root.OfficeDecor?.unmount();
    const viewport=shell.querySelector('#office-viewport');
    viewport.replaceChildren();viewport.style.cssText='height:720px;overflow:hidden;display:block';
    shell.querySelector('.office-map-footer').hidden=false;
    shell.querySelector('.office-life')?.remove();
    const sig=signature(c,floor);
    if(current && current.c===c && current.sig===sig) {viewport.append(current.host);current.api?.resize();return;}
    stop();const ticket=generation,host=document.createElement('div'),shadow=host.attachShadow({mode:'open'});
    host.style.cssText='display:block;width:100%;height:100%';host.setAttribute('data-office-3d-host','');viewport.append(host);
    const entry=current={host,shadow,c,floor,sig,selected:null,category:null,control:null,clock:null,api:null,lastMinute:-1,lastHold:''};
    shadow.innerHTML='<p style="padding:32px">正在载入正式人物与 3D 办公室…</p>';
    try {
      const {html,module}=await load();if(ticket!==generation)return;
      const parsed=new DOMParser().parseFromString(html,'text/html');
      shadow.innerHTML='<link rel="stylesheet" href="office-3d.css?v=game-4"><link rel="stylesheet" href="office-3d-game.css?v=game-4">'+parsed.querySelector('main').outerHTML+`<style>
        :host{font:13px "Segoe UI","Microsoft YaHei",sans-serif;color:#263b34;--green:#315f4b;--muted:#8b948b;--line:#e3e7df;--paper:#fcfcf8}
        .workspace{display:grid;grid-template-columns:minmax(0,1fr) 280px;height:calc(100dvh - 226px)}.floor3 .scene-panel{height:calc(100dvh - 226px);min-height:0}.floor3 .sidebar{max-height:calc(100dvh - 226px);min-height:0;padding:18px;display:flex}.scene-heading{padding:20px}.scene-heading h1{font-size:22px!important}.floor3 #viewport{height:auto;min-height:300px;flex:1}.scene-footer{font-size:9px}
        .mode-switch,.sidebar-bottom,.intro,.view-caption,.life-settings,#life-actions,#life-meeting,#life-clock,#life-panel #pause,.people-panel .toggle-row,#demo{display:none!important}.people-panel{display:none!important}.person-label{cursor:pointer}.person-label:focus-visible{outline:2px solid #315f4b}
        #game-social{border:1px solid #c6d6c4;border-radius:8px;padding:14px;background:#fcfdf8}#game-social h3{margin:0 0 8px}#game-social p{line-height:1.7;font-size:12px}#game-social button{padding:9px;border-radius:5px;background:#e5edde;color:#315f4b;margin:3px}#game-social .topics{display:flex;flex-direction:column}#game-social small{display:block;color:#71846c;margin:8px 0}#game-result{white-space:pre-wrap;line-height:1.7}#game-session{padding:10px;background:#f1edcf;border-radius:6px;margin-bottom:12px}
        @media(max-width:900px){.workspace{grid-template-columns:minmax(0,1fr) 230px}.sidebar{padding:10px!important}.scene-heading{padding:12px}.scene-heading h1{font-size:17px!important}}
        @media(max-width:600px){.workspace{display:flex;flex-direction:column;height:auto}.floor3 .scene-panel{height:500px;min-height:500px}.floor3 #viewport{min-height:350px}.floor3 .sidebar{max-height:none;min-height:0}.scene-heading p{display:none}}
      </style>`;
      const runtime=ensureWorld(c),simulation=runtime.floors.get(floor);
      const sources=simulation.actors.map(a=>{
        const sprite=runtime.records.get(a.ref).source;
        return {ref:a.ref,name:a.name,role:a.role,gender:a.gender,desk:a.desk,poseId:a.ref==='player'?'player':'normalized',src:sprite.src,frames:sprite.frames,color:'#608857'};
      });
      const card=document.createElement('section');card.id='game-social';card.className='panel';shadow.querySelector('.sidebar').prepend(card);
      const status=document.createElement('div');status.id='game-session';status.hidden=true;card.before(status);
      entry.card=card;entry.status=status;
      const show=ref=>{root.OfficeMessages?.close();track(ref);entry.selected=ref;entry.category=null;entry.result=null;paint(entry);};
      const api=await module.mountOffice3D(shadow,{
        game:true,sources,simulation,layoutAPI:simulation.L,savedLayout:simulation.layout,resetLife:layout=>runtime.resetFloor(floor,layout),
        onPerson:show,onDesk:desk=>root.OfficeUI.action('seat',{desk}),
        selection,onTrack:track,onNavigate:cancelFollow,
        saveLayout:desks=>{c.office.layouts3d??={};c.office.layouts3d[floor]=desks;save();},
        beforeEdit:()=>entry.control?.cancel('布局调整，已结束互动'),
        step:dt=>tick(entry,dt),
        ready:api=>{
          entry.api=api;
          entry.control=new root.Office3DInteraction.Controller(api.simulation,{
            token:()=>root.state.career===c?signature(c,floor):'changed',
            reason:(ref,kind,topic)=>root.OfficeSocial.actionReason(c,root.people,ref,kind,topic),
            complete:(ref,kind,topic)=>root.OfficeSocial.complete(c,root.people,ref,kind,topic),
            changed:outcome=>{entry.result=outcome;save();paint(entry);root.render();},
            ended:(reason,result)=>{if(reason)root.toast?.(reason);entry.result=result||entry.result;paint(entry);}
          });
          entry.clock=clockFor(entry);
        }
      });
      if(ticket!==generation){api.dispose();return;}
      shadow.querySelector('h1').textContent=`${floor}F · ${c.company?.name||'公司办公室'}`;
      shadow.querySelector('.scene-heading .eyebrow').textContent=`OFFICE / ${floor}F`;
      shadow.querySelector('.scene-heading p').textContent='点击人物互动，点击桌子安排成员 · 消息和时间与游戏同步';
      shadow.querySelector('#labels').removeAttribute('aria-hidden');
      shadow.querySelector('.floor-badge b').textContent=String(floor).padStart(2,'0');
      shadow.querySelector('.floor-badge span').textContent='办公空间';
      shadow.querySelector('#floor-navigation .section-label span').textContent=floor+'F';
      shadow.querySelector('#life-panel h3').textContent='人物位置';
      shadow.querySelector('#pause').onclick=()=>{root.Career.clockToggle(c);save();root.refreshOfficeClock?.();};
      shadow.querySelector('#start-edit').textContent='调整桌子布局';
      shadow.querySelector('#life-note').textContent='';
      card.addEventListener('click',e=>handle(entry,e));
      status.addEventListener('click',e=>{if(e.target.closest('button'))entry.control.cancel();});
      mountTravel(entry,shadow.querySelector('.sidebar'));
      if(following&&trackedRef)track(trackedRef);
      paint(entry);api.resize();
    } catch(e) {if(ticket!==generation)return;shadow.innerHTML='<p style="padding:30px">'+E(e.message)+'。可切回 2.5D 继续游戏。</p>';console.error(e);}
  }
  function holds(e) {
    return {hidden:document.hidden,modal:!!document.querySelector('#modal')?.open,editing:!!e.api?.isEditing(),message:!!root.OfficeMessages?.isOpen(),reading:!!e.selected||!!document.querySelector('.office-people-panel')};
  }
  function tick(e,dt) {
    if(!e.clock||!e.host.isConnected)return;
    const h=holds(e);e.clock.step(dt,h);refresh(e);refreshTravel(e);updateFollow(e);
    const t=root.Career.clock(e.c),hold=JSON.stringify([h,e.control?.snapshot()?.state]);
    if(Math.floor(t.minute)!==e.lastMinute||hold!==e.lastHold){e.lastMinute=Math.floor(t.minute);e.lastHold=hold;root.refreshOfficeClock?.();}
    root.OfficeMessages?.tick(performance.now(),!t.paused&&t.minute<root.Career.LIGHTS_OUT&&!h.hidden&&!h.modal&&!h.editing&&!h.message&&!h.reading&&!e.control?.snapshot());
  }
  function paint(e) {
    if(!e.card)return;
    const m=root.Office.roster(e.c,root.people).find(m=>m.ref===e.selected);
    if(!m){e.card.innerHTML='<h3>人物互动</h3><p>点击场景中的人物或姓名，查看资料、选择话题。工作日结束后可继续处理消息，再确认日结。</p>';refresh(e);return;}
    const r=root.OfficeSocial.relationship(e.c,m.ref),self=m.ref==='player',kinds=root.OfficeSocial.kindsFor(m),category=e.category;
    e.card.innerHTML=`<h3>${E(m.name)}${self?' · 我':''}</h3><p>${E(m.role)} · ${E(m.department)}</p><p>${E(root.Office.locate(e.c,m.ref)?.replace(':','F · ')||'尚未安排工位')}</p>${self?`<div>${[['water','去接水'],['lounge','去休息'],['restroom','去洗手间'],['printer','去打印'],['meeting','去会议室'],['reception','去前台'],['stroll','散步'],['return','回工位']].map(([id,label])=>`<button data-self-action="${id}">${label}</button>`).join('')}</div>`:`<p>好感度 ${r.affection} / 100 · ${E(root.OfficeSocial.label(r.affection))}<br>工作信任 ${Math.round(r.trust)} / 100</p><p>行动力 ${e.c.ap} · 压力 ${e.c.spine?.pressure??'—'}</p><button data-chat-kind="greet" data-topic="hello">打招呼</button>${kinds.map(id=>{const k=root.OfficeSocial.KINDS[id];return `<button data-kind-category="${id}" ${id==='chat'?'data-chat-menu':''}>${E(k.label)} · ${k.cost} 点</button>`;}).join('')}<div class="topics" ${category?'':'hidden'}>${category?root.OfficeSocial.topicsFor(e.c,root.people,m.ref,category).map(t=>`<button data-chat-kind="${E(category)}" data-topic="${E(t.id)}">${E(t.label)}</button>`).join(''):''}</div><small data-chat-reason></small>`}<div id="game-result">${e.result?E(e.result.reply)+`<small>好感度 +${e.result.delta} · 行动力 −${e.result.spent}${e.result.pressureDelta?' · 压力 '+e.result.pressureDelta:''}${e.result.growth?' · '+E(e.result.growth.focus)+'经验 +'+e.result.growth.experience+' '+E(e.result.growth.changes.join('、')):''}</small>`:''}</div>${!self&&r.history.length?'<details><summary>最近互动</summary>'+r.history.slice(0,3).map(h=>`<p>第 ${h.day} 天 · ${E(h.text)}<small>${E(h.reply)}</small></p>`).join('')+'</details>':''}<button data-seat-person>查看／调整工位</button><button data-close-person>关闭</button>`;
    refresh(e);
  }
  function refresh(e) {
    if(!e.control || !e.card)return;
    const s=e.control.snapshot();e.status.hidden=!s;
    if(s){const text=s.state==='approaching'?'双方正在会合 · 尚未扣费':`正在${root.OfficeSocial.KINDS[s.kind]?.label||'交流'} · 已按原规则结算`;if(e.status.dataset.state!==text){e.status.dataset.state=text;e.status.innerHTML=E(text)+' <button>结束互动</button>';}}
    const reason=e.card.querySelector('[data-chat-reason]');if(reason)reason.textContent=e.control.reason(e.selected,e.category||'chat');
    for(const b of e.card.querySelectorAll('[data-chat-kind],[data-kind-category]')){const why=e.control.reason(e.selected,b.dataset.chatKind||b.dataset.kindCategory,b.dataset.topic);b.disabled=!!why;b.title=why;}
    const a=e.api?.actors.find(a=>a.ref==='player');
    for(const b of e.card.querySelectorAll('[data-self-action]'))b.disabled=!!s||!a||!!a.hidden||!!a.error||e.api.isEditing();
  }
  function handle(e,event) {
    const b=event.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-close-person')){e.selected=null;e.result=null;e.category=null;paint(e);}
    else if(b.hasAttribute('data-seat-person'))root.OfficeUI.action('social-seat-target',{ref:e.selected});
    else if(b.dataset.kindCategory){e.category=b.dataset.kindCategory;e.result=null;paint(e);}
    else if(b.dataset.selfAction){const a=e.api.actors.find(a=>a.ref==='player');if(a&&!e.control.snapshot()){world.command('player',b.dataset.selfAction);e.selected=null;paint(e);}}
    else if(b.dataset.chatKind){try{e.control.begin(e.selected,b.dataset.chatKind,b.dataset.topic);refresh(e);}catch(err){root.toast?.(err.message);}}
    root.refreshOfficeClock?.();
  }
  function deskRect() {
    const e=current;if(!e?.api)return null;
    const location=root.Office.locate(e.c,'player');if(!location?.startsWith(e.floor+':'))return null;
    const d=e.api.snapshot().layout.find(d=>d.id===location.split(':')[1]);if(!d)return null;
    const p=e.api.project(d.x,.8,d.z);return {left:p.x-12,right:p.x+12,top:p.y-12,bottom:p.y+12};
  }
  function locateDesk() {
    cancelFollow();root.OfficeUI.action('message-desk');const e=current,loc=e&&root.Office.locate(e.c,'player');
    const d=e?.api?.snapshot().layout.find(d=>d.id===loc?.split(':')[1]);if(d)e.api.focus(d.x,d.z,2.2);
  }
  function closeSelection() {if(current){current.selected=null;current.category=null;paint(current);}}
  function mountTravel(e,parent){
    const panel=document.createElement('section');panel.className='office-travel';
    panel.innerHTML='<strong>楼内活动</strong><select aria-label="查看楼内成员">'+[...world.records.values()].map(r=>`<option value="${E(r.a.ref)}">${E(r.a.name)}</option>`).join('')+'</select><p role="status"></p><button data-travel="locate">定位并跟随</button><button data-travel="follow" aria-pressed="false">开始跟随</button><button data-travel="eat">我去 2F 用餐</button><button data-travel="return">我回工位</button><button data-travel="meeting">召集本层会议</button>';
    panel.querySelector('select').value=trackedRef||'player';e.travel=panel;parent.prepend(panel);panel.querySelector('select').addEventListener('change',event=>track(event.target.value));
    panel.addEventListener('click',event=>{
      const action=event.target.closest('[data-travel]')?.dataset.travel;if(!action)return;
      if(action==='locate')track(panel.querySelector('select').value);
      else if(action==='follow'){if(following)cancelFollow();else track(panel.querySelector('select').value);}
      else if(action==='meeting'){const life=world.floors.get(e.floor),free=life?.actors.filter(a=>a.ref!=='player'&&a.state==='working').map(a=>a.index)||[];if(!life?.gather(free))root.toast?.('需要至少两位空闲同事');}
      else if(!world.command('player',action))root.toast?.(action==='eat'?'餐厅暂时没有空位，稍后再去':'请等待当前楼层移动完成');
      if(!['locate','follow'].includes(action)){e.selected=null;paint(e);}
      refreshTravel(e);
    });
  }
  function refreshTravel(e){
    if(!e.travel)return;const button=e.travel.querySelector('[data-travel="follow"]');button.textContent=following?'停止跟随':'开始跟随';button.setAttribute('aria-pressed',String(following));const ref=e.travel.querySelector('select').value,s=world.status(ref),p=world.status('player');
    e.travel.querySelector('p').textContent=s?`${s.name} · ${s.floor}F · ${s.status}`:'尚未安排工位';
    e.travel.querySelector('[data-travel="eat"]').disabled=!!e.control?.snapshot()||p?.state!=='working';
    e.travel.querySelector('[data-travel="return"]').disabled=!!e.control?.snapshot()||!p||['working','idle'].includes(p.state);
    e.travel.querySelector('[data-travel="meeting"]').disabled=!!e.control?.snapshot()||!world.floors.has(e.floor);
  }
  async function mountPublic(c,floor,shell){
    root.OfficeActor.stop();root.OfficeSocial.close(false);root.OfficeDecor.unmount();shell.classList.add('office-3d-active');
    const viewport=shell.querySelector('#office-viewport'),sig=signature(c,floor);viewport.replaceChildren();
    if(current?.public&&current.c===c&&current.sig===sig){viewport.append(current.host);current.api?.resize();return;}
    stop();const ticket=generation,host=document.createElement('div'),shadow=host.attachShadow({mode:'open'});
    host.setAttribute('data-office-3d-host','');host.style.cssText='display:block;height:100%;width:100%';viewport.append(host);
    const e=current={public:true,host,shadow,c,floor,sig,selected:null,clock:null,control:null,api:null,lastMinute:-1,lastHold:''};
    shadow.innerHTML='<p style="padding:30px">正在载入 3D 公共楼层…</p>';
    try{
      const {publicModule}=await load();if(ticket!==generation)return;ensureWorld(c);
      const lobby=floor===1;
      shadow.innerHTML=`<link rel="stylesheet" href="office-3d-game.css?v=game-5"><style>
        :host{font:13px "Segoe UI","Microsoft YaHei",sans-serif;color:#315445}.public-layout{display:grid;grid-template-columns:minmax(0,1fr) 270px;height:100%;background:#eeefe7}.public-scene{display:flex;flex-direction:column;min-width:0;min-height:0}header{padding:22px 24px 8px}header small{letter-spacing:3px;color:#89988a}h1{font-size:24px;margin:12px 0}header p{font-size:12px;color:#82917e}#viewport{position:relative;flex:1;min-height:300px;overflow:hidden;touch-action:none}canvas{display:block}#labels{position:absolute;inset:0;pointer-events:none;overflow:hidden}.zone{position:absolute;transform:translate(-50%,-50%);font-size:10px;letter-spacing:1px;color:#708974;white-space:nowrap}.person-label{position:absolute;transform:translate(-50%,-100%);border:1px solid #d2dcca;background:#fffff1ed;padding:5px 8px;border-radius:7px;white-space:nowrap;font-size:11px;color:#365240;pointer-events:auto;cursor:pointer;box-shadow:0 2px 7px #31422b1a}.person-label.is-selected{background:#fff0b8;border-color:#d7ad48;color:#654719;box-shadow:0 0 0 2px #eac96266}.person-label[hidden],.zone[hidden]{display:none}.public-sidebar{padding:18px;background:#fcfcf7;border-left:1px solid #dfe5d9;overflow:auto}.public-sidebar h3{font-size:13px}.public-sidebar p{font-size:12px;line-height:1.8;color:#7a8b79}.public-sidebar button,footer button{border:0;border-radius:5px;padding:9px;background:#e3ebdf;color:#315f4b;cursor:pointer}#zones{display:flex;gap:6px;flex-wrap:wrap}footer{padding:12px 20px;display:flex;align-items:center;gap:12px;font-size:11px;color:#7e8d79}footer span:first-child{flex:1}button:focus-visible,.person-label:focus-visible{outline:2px solid #315f4b}
        @media(max-width:650px){.public-layout{display:flex;flex-direction:column;height:auto}.public-scene{height:520px}.public-sidebar{overflow:visible;padding:14px}header{padding:18px}h1{font-size:21px}footer{padding:10px;gap:6px}}
      </style><main class="public-layout"><section class="public-scene"><header><small>OFFICE / ${floor}F</small><h1>${floor}F · ${lobby?'公司大堂':'员工餐厅'}</h1><p>${lobby?'从公司入口出发，经过接待区与员工通道进入电梯。':'取餐、入座，和同事一起休息片刻。'}</p></header><div id="viewport"><div id="labels"></div></div><footer><span>固定轴测 · 右键 / Shift 拖动平移</span><button id="zoom-out" aria-label="缩小">−</button><b id="zoom-value">100%</b><button id="zoom-in" aria-label="放大">+</button><button id="fit">全景</button></footer></section><aside class="public-sidebar"><h3>楼层导览</h3><div id="zones"></div><p>${lobby?'同事上班时会从大门进入，穿过大厅前往各自工位。':'餐厅共有 8 个预约座位。可在楼内活动中安排用餐或提前回工位。'}</p></aside></main>`;
      mountTravel(e,shadow.querySelector('.public-sidebar'));
      const api=await publicModule.mountPublic3D(shadow,{world,floor,step:dt=>tick(e,dt),selection,onTrack:track,onNavigate:cancelFollow});
      if(ticket!==generation){api.dispose();return;}e.api=api;e.clock=clockFor(e);if(following&&trackedRef)track(trackedRef);refreshTravel(e);
    }catch(err){if(ticket!==generation)return;shadow.innerHTML='<p style="padding:30px">'+E(err.message)+'。可切回 2.5D 继续游戏。</p>';console.error(err);}
  }
  root.Office3DGame={track,cancelFollow,selection,mount,mountPublic,park,stop,prepare3D,use2D,checkpoint,deskRect,locateDesk,closeSelection,isOpen:()=>!!current?.selected,editing:()=>!!current?.api?.isEditing(),interaction:()=>current?.control?.snapshot(),get current(){return current;},get world(){return world;}};
})(window);
