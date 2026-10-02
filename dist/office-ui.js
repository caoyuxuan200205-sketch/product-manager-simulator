(function(root){
  'use strict';
  const O=root.Office,E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let owner,v,members=[];
  function view(c){if(owner!==c){owner=c;v={floor:root.officePreview?3:1,selected:null,person:null,filter:'all',query:'',zoom:1,labels:true,panel:false,scrollX:0,scrollY:0};}return v;}
  const B=(a,text,attrs='',cls='')=>`<button type="button" data-office="${a}" class="${cls}" ${attrs}>${text}</button>`;
  const seatLabel=k=>k?k.replace(':','F · '):'待安排';
  function face(m){return root.avatar?root.avatar({...m.person,isPlayer:m.kind==='player'},'office-avatar'):`<span class="office-initial">${E(m.name.slice(-2))}</span>`;}
  function list(c){
    const q=v.query.trim().toLowerCase();
    const matches=members.filter(m=>(v.filter==='all'||v.filter==='waiting'&&!O.locate(c,m.ref)||m.kind===v.filter)&&`${m.name} ${m.department} ${m.role}`.toLowerCase().includes(q));
    return matches.length?matches.map(m=>{const loc=O.locate(c,m.ref);return B('person',`${face(m)}<span><strong>${E(m.name)}${m.kind==='player'?'<em>你</em>':''}</strong><small>${E(m.role)}</small><small>${E(m.department)}</small></span><b class="${loc?'seated':''}">${E(seatLabel(loc))}</b>`,`data-ref="${E(m.ref)}" aria-pressed="${v.person===m.ref}"`,'office-person');}).join(''):'<p class="office-empty">没有符合条件的成员<br><small>实习生入职后会出现在这里</small></p>';
  }
  function page(){
    const c=root.state.career;if(!c)return '<p>请先开始游戏，再安排工位。</p>';
    view(c);({members}=O.ensure(c,root.people));
    if(!members.some(m=>m.ref===v.person))v.person=null;
    const info=O.FLOOR_INFO[v.floor],isOffice=info.type==='office';
    if(!isOffice){v.panel=false;v.selected=null;}
    const assigned=c.office.assignments,count=isOffice?O.DESKS.filter(d=>assigned[O.key(v.floor,d.id)]).length:0,waiting=members.filter(m=>!O.locate(c,m.ref)).length;
    const chosen=members.find(m=>m.ref===v.person),occupant=members.find(m=>m.ref===assigned[O.key(v.floor,v.selected)]);
    const markers=isOffice?O.DESKS.map(d=>{const m=members.find(m=>m.ref===assigned[O.key(v.floor,d.id)]);return B('seat',`${m?(root.OfficeActor?.supports(m)?'<span class="office-player-desk-anchor">◇</span>':face(m)):'<span class="office-seat-plus">+</span>'}<span class="office-seat-label">${E(m?m.name:d.id)}</span>`,`data-desk="${d.id}" data-ref="${E(m?.ref||'')}" style="left:${d.x}%;top:${d.y}%" aria-label="${v.floor}楼 ${d.id} ${E(m?m.name:'空工位')}" aria-pressed="${v.selected===d.id}" title="${d.id} · ${E(m?m.name:'空工位，点击安排')}"`,`office-seat ${m?'occupied '+m.kind:'vacant'} ${v.selected===d.id?'selected':''}`);}).join(''):'';
    return `<section class="office-page ${v.panel?'panel-open':''} ${isOffice?'':'public-floor'} ${info.type}-floor"><header class="office-heading"><div><span class="office-eyebrow">WORKPLACE / 公司空间</span><h1>办公楼层<span>一起工作的地方</span></h1><p>${E(c.company?.name||'公司')} · ${E(c.org?.contextLabel||'产品与研发办公区')}</p>${root.officePreview?'<div class="office-preview-badge">日常预览 · 不写入存档</div>':''}</div><div class="office-summary"><div><b>${count}<small> / ${O.DESKS.length}</small></b><span>本层已入座</span></div><div><b>${waiting}</b><span>待安排成员</span></div>${B('locate','◎ 找到我的工位','','office-soft')}</div></header><div class="office-workspace"><section class="office-map-panel" aria-label="办公室轴测图"><div class="office-toolbar"><div class="office-floor-tabs" aria-label="切换楼层">${O.FLOORS.map(f=>B('floor',`${f}F`,`data-floor="${f}" aria-pressed="${v.floor===f}"`,v.floor===f?'active':'')).join('')}</div><span class="office-floor-name">${E(info.name)}</span>${isOffice?B('labels',v.labels?'隐藏姓名':'显示姓名',`aria-pressed="${v.labels}"`,'office-soft'):''}${isOffice?B('clear-floor','清空本层',`title="清空 ${v.floor}F 的全部座位安排" ${count?'':'disabled'}`,'office-clear'):''}</div><div class="office-viewport" id="office-viewport" tabindex="0" aria-label="可滚动的办公地图，使用加减键缩放，Home 恢复全图"><div class="office-canvas ${v.labels?'':'hide-labels'}" style="width:${v.zoom*100}%"><img class="office-background" src="${info.art}" alt="${E(info.alt||'正交轴测办公楼层：开放工位、玻璃会议室、茶水区、休息区，后方有电梯、楼梯间及男女洗手间')}" draggable="false">${root.OfficeActor?.markup()||''}${markers}${B('elevator','⇅ <span>电梯厅</span>',`style="left:53%;top:20%" aria-label="乘电梯前往下一层"`,'office-elevator')}${B('stairs','↟ <span>楼梯间</span>',`style="left:72%;top:18%" aria-label="走楼梯前往下一层"`,'office-elevator office-stairs')}</div></div><footer class="office-map-footer"><span class="office-legend"><i></i>空闲<i class="taken"></i>已入座<i class="mine"></i>我的工位</span><div class="office-map-tools">${B('zoom-out','−','aria-label="缩小地图"')}<output>${Math.round(v.zoom*100)}%</output>${B('zoom-in','+','aria-label="放大地图"')}${B('fit','全图')}</div></footer>${root.OfficeActor?.controls()||''}</section>${v.panel?`<aside class="office-people-panel" aria-label="安排座位窗口"><div class="office-panel-title"><span>安排工位</span><small>${members.length} 位成员</small>${B('close-panel','×','aria-label="关闭安排座位窗口"','office-close')}</div><section class="office-selection" aria-live="polite"><span>${v.selected?`${v.floor}F / ${E(v.selected)} 工位`:chosen?'已选择成员':'从一个工位开始'}</span><h2>${E(occupant?occupant.name:chosen?chosen.name:v.selected?'空闲，等待伙伴入座':'让团队在这里相聚')}</h2><p>${occupant?E(occupant.role)+' · 点击其他空位即可移动':chosen?'点击地图中的空工位，安排到这里。':'选择下方成员，或先点击地图上的空工位。'}</p>${occupant?B('remove','移出这个工位','','office-remove'):''}${chosen||v.selected?B('cancel','取消选择','','office-cancel'):''}</section><label class="office-search"><span>⌕</span><input id="office-search" type="search" value="${E(v.query)}" placeholder="搜索姓名、部门或岗位" aria-label="搜索办公成员"></label><div class="office-filters">${[['all','全部'],['intern','实习生'],['colleague','同事'],['waiting','待安排']].map(([id,label])=>B('filter',label,`data-filter="${id}" aria-pressed="${v.filter===id}"`,v.filter===id?'active':'')).join('')}</div><div class="office-roster" id="office-roster">${list(c)}</div><div class="office-panel-bottom">${B('auto','将待安排成员依次入座',waiting&&count<O.DESKS.length?'':'disabled','office-primary')}<small>填入本层空位 · 工位安排随游戏存档保存</small></div></aside>`:''}</div></section>`;
  }
  function redraw(){const p=root.document.getElementById('office-viewport');if(p){v.scrollX=p.scrollLeft;v.scrollY=p.scrollTop;}root.render();}
  function commit(){root.persistCareer?.();redraw();}
  function action(a,d={}){
    const c=root.state.career;view(c);O.ensure(c,root.people);
    try{
      if(a.startsWith('decor-')){root.OfficeDecor?.action(a.slice(6),d);return;}
      if(!['zoom-in','zoom-out','fit','labels'].includes(a)&&root.OfficeDecor?.isOpen())root.OfficeDecor.close();
      if(a==='actor-select'){if(root.OfficeActor?.devPick?.(d.ref))return;v.panel=false;v.selected=v.person=null;root.document.querySelector('.office-people-panel')?.remove();root.OfficeActor?.select(d.ref);root.OfficeSocial?.show(d.ref);return;}
      if(a==='social-seat-target'){
        const loc=O.locate(c,d.ref);v.person=d.ref;v.selected=loc?.split(':')[1]||null;
        if(loc)v.floor=Number(loc.split(':')[0]);v.panel=true;redraw();return;
      }
      if(a.startsWith('social-')){root.OfficeSocial?.action(a.slice(7),d);return;}
      root.OfficeSocial?.close(false);
      if(a.startsWith('actor-')){root.OfficeActor?.action(a.slice(6));return;}
      if(a==='player-character'){v.person='player';v.selected=O.locate(c,'player')?.split(':')[1]||null;v.panel=true;redraw();return;}
      if(a==='floor'||a==='elevator'||a==='stairs'){
        root.OfficeActor?.cancelFollow();
        const next=a==='floor'?Number(d.floor):a==='stairs'?(v.floor===5?4:v.floor+1):v.floor%O.FLOORS.length+1;
        if(!O.FLOORS.includes(next))return;
        v.floor=next;v.panel=O.OFFICE_FLOORS.includes(next)&&v.panel;v.selected=null;v.scrollX=v.scrollY=0;redraw();return;
      }
      if(a==='follow-floor'){v.floor=Number(d.floor);v.selected=null;v.scrollX=v.scrollY=0;redraw();return;}
      if(a==='close-panel'){v.panel=false;v.selected=v.person=null;redraw();return;}
      if(a==='filter'){v.filter=d.filter;redraw();return;}
      if(a==='labels'){v.labels=!v.labels;redraw();return;}
      if(a==='cancel'){v.person=v.selected=null;redraw();return;}
      if(a==='person'){
        v.person=d.ref;
        if(v.selected&&!c.office.assignments[O.key(v.floor,v.selected)]){O.assign(c,root.people,v.floor,v.selected,v.person);root.toast?.('已安排到 '+v.floor+'F · '+v.selected);commit();return;}
        v.selected=null;redraw();return;
      }
      if(a==='seat'){
        v.panel=true;
        const occupant=c.office.assignments[O.key(v.floor,d.desk)];v.selected=d.desk;
        if(occupant){v.person=occupant;redraw();return;}
        if(v.person){O.assign(c,root.people,v.floor,d.desk,v.person);root.toast?.('已安排到 '+v.floor+'F · '+d.desk);commit();return;}
        redraw();return;
      }
      if(a==='remove'){O.unassign(c,root.people,v.floor,v.selected);v.person=null;commit();return;}
      if(a==='clear-floor'){const n=O.clearFloor(c,root.people,v.floor);v.person=v.selected=null;commit();root.toast?.(`已清空 ${v.floor}F 的 ${n} 个工位`);return;}
      if(a==='auto'){const n=O.autoArrange(c,root.people,v.floor);root.toast?.(`已为 ${n} 位成员安排工位`);commit();return;}
      if(a==='locate'){
        const k=O.locate(c,'player');v.person='player';
        if(!k){v.floor=O.OFFICE_FLOORS[0];v.selected=null;v.panel=true;root.toast?.('已选中你，点击空工位即可入座');redraw();return;}
        const [f,id]=k.split(':');v.floor=+f;v.selected=id;v.zoom=1;v.scrollX=v.scrollY=0;redraw();root.OfficeActor?.select('player');root.document.querySelector(`[data-office="seat"][data-desk="${id}"]`)?.focus({preventScroll:true});return;
      }
      if(a==='message-desk'){
        const loc=O.locate(c,'player');if(!loc)return;
        root.OfficeActor?.cancelFollow();v.floor=+loc.split(':')[0];v.panel=false;v.selected=v.person=null;v.zoom=1;v.scrollX=v.scrollY=0;redraw();return;
      }
      if(['zoom-in','zoom-out','fit'].includes(a)){v.zoom=a==='fit'?1:Math.max(1,Math.min(2.5,+(v.zoom+(a==='zoom-in'?.25:-.25)).toFixed(2)));redraw();}
    }catch(e){root.toast?.(e.message);}
  }
  function mount(){
    const shell=root.document.querySelector('.office-page');if(!shell)return;
    shell.addEventListener('click',e=>{const b=e.target.closest('[data-office]');if(b){e.stopPropagation();if(!b.disabled)action(b.dataset.office,b.dataset);}});
    const input=shell.querySelector('#office-search');input?.addEventListener('input',()=>{v.query=input.value;shell.querySelector('#office-roster').innerHTML=list(root.state.career);});
    const viewport=shell.querySelector('#office-viewport'),canvas=shell.querySelector('.office-canvas');
    root.OfficeActor?.mount(root.state.career,v.floor);
    root.OfficeSocial?.mount(root.state.career,shell);
    root.OfficeDecor?.mount(root.state.career,v.floor,shell);
    shell.style.height=`calc(100dvh - ${shell.getBoundingClientRect().top}px)`;
    const fitCanvas=()=>{const width=Math.min(viewport.clientWidth,viewport.clientHeight*1.5)*v.zoom;canvas.style.width=width+'px';canvas.style.marginTop=Math.max(0,(viewport.clientHeight-width/1.5)/2)+'px';};
    fitCanvas();viewport.scrollLeft=v.scrollX;viewport.scrollTop=v.scrollY;
    root.OfficeMessages?.mount(root.state.career,shell);
    root.OfficeUI.resizeObserver?.disconnect();
    if(root.ResizeObserver){root.OfficeUI.resizeObserver=new root.ResizeObserver(fitCanvas);root.OfficeUI.resizeObserver.observe(viewport);}
    shell.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(root.OfficeDecor?.isOpen()){e.preventDefault();root.OfficeDecor.close(true);}else if(root.OfficeSocial?.isOpen()){e.preventDefault();root.OfficeSocial.close();}else if(v.panel){e.preventDefault();action('close-panel');}});
    viewport.addEventListener('keydown',e=>{if(e.target!==viewport)return;if(['+','=','-','Home'].includes(e.key)){e.preventDefault();action(e.key==='Home'?'fit':e.key==='-'?'zoom-out':'zoom-in');}});
    let drag=null,suppressClick=false;
    viewport.addEventListener('pointerdown',e=>{
      if(e.pointerType!=='mouse'||e.button!==0)return;
      drag={x:e.clientX,y:e.clientY,left:viewport.scrollLeft,top:viewport.scrollTop,moved:false};
      const move=e=>{
        if(!drag)return;
        const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
        if(!drag.moved&&Math.abs(dx)+Math.abs(dy)>5){drag.moved=true;viewport.classList.add('dragging');root.OfficeActor?.cancelFollow();}
        if(drag.moved){viewport.scrollLeft=drag.left-dx;viewport.scrollTop=drag.top-dy;}
      };
      const up=()=>{
        window.removeEventListener('pointermove',move);
        viewport.classList.remove('dragging');
        if(drag?.moved)suppressClick=true;
        drag=null;
      };
      window.addEventListener('pointermove',move);
      window.addEventListener('pointerup',up,{once:true});
    });
    viewport.addEventListener('click',e=>{if(suppressClick){suppressClick=false;e.stopPropagation();e.preventDefault();}},true);
    viewport.addEventListener('wheel',()=>root.OfficeActor?.cancelFollow(),{passive:true});
  }
  root.OfficeUI={page,mount,action};
})(window);
