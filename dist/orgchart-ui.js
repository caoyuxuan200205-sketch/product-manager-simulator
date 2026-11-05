(function(root){
  'use strict';
  const O=root.OrgChart,E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const B=(action,label,attrs='',cls='')=>`<button type="button" class="org-button ${cls}" data-org="${action}" ${attrs}>${label}</button>`;
  let owner=null,v,graph,all=[];
  function view(c){if(owner!==c){owner=c;v={scope:'mine',selected:'player',tab:'org',collapsed:[],collapseSeeded:false,x:0,y:0,z:1,initialized:false,query:'',fullscreen:false};}if(['intro','org','team'].includes(root.state.companyTab))v.tab=root.state.companyTab;if(v.tab!=='org')v.fullscreen=false;return v;}
  function portrait(p){
    const draw=typeof avatar==='function'?avatar:root.avatar;
    const fallbackText = E((p?.name||'').length>2?p.name.slice(-2):p?.name||'');
    if(p?.npcId&&Number.isInteger(p.portraitId)&&draw){
      const rendered = draw(p,'org-portrait');
      if(rendered && fallbackText){
        return rendered.replace(/<span class="portrait-art"/, `<span class="org-portrait-fallback" aria-hidden="true">${fallbackText}</span><span class="portrait-art"`);
      }
      return rendered;
    }
    if(p?.npcId)return `<span class="org-monogram" aria-hidden="true">${fallbackText||'待定'}</span>`;
    return draw?draw(p,'org-portrait'):`<span class="org-monogram">${E((p?.name||'').slice(0,1))}</span>`;
  }
  function subset(){
    if(v.scope==='all')return all;
    return all.filter(n=>n.onPlayerPath);
  }
  function nodeCard(n){const count=subset().filter(ch=>ch.parentId===n.id).length,selected=v.selected===n.id;
    const family=n.jobFamilyId&&O.JOB_FAMILIES[n.jobFamilyId];
    const copy=n.kind==='unit'?`<small>${E(O.TYPE_NAMES[n.unit.type]||'组织单元')}</small><strong>${E(n.unit.name)}</strong><span>${E(n.person.name)} · ${E(n.title)}</span>`:`<small>${family?E(family.name):E(n.unit.name)}</small><strong>${E(n.person.name)}${n.id==='player'?'<em>你</em>':''}</strong><span>${E(n.title)}</span>`;
    return `<article class="org-node ${n.kind==='unit'?'is-unit type-'+E(n.unit.type):''} ${n.id==='player'?'is-player':''} ${selected?'is-selected':''}" style="left:${n.x}px;top:${n.y}px" data-node="${E(n.id)}"><button type="button" class="org-person" data-org="select" data-id="${E(n.id)}" aria-pressed="${selected}" aria-label="查看${E(n.kind==='unit'?n.unit.name:n.person.name)}"><span class="org-node-avatar">${portrait(n.person)}</span><span class="org-node-copy">${copy}</span></button>${count?`<button type="button" class="org-branch" data-org="branch" data-id="${E(n.id)}" aria-expanded="${!v.collapsed.includes(n.id)}" aria-label="${v.collapsed.includes(n.id)?'展开':'收起'}${E(n.kind==='unit'?n.unit.name:n.person.name)}的分支">${v.collapsed.includes(n.id)?'+':'−'} <span>${count}</span></button>`:''}</article>`;
  }
  function unitDetail(c,n){
    const parent=all.find(x=>x.id===n.formalParentId),children=all.filter(x=>x.kind==='unit'&&x.parentId===n.id),members=all.filter(x=>x.kind==='person'&&x.unitId===n.unitId),cover=O.coverage(c,root.people||[],n.unitId),trust=c.spine?.boss?.trust;
    return `<aside class="org-detail org-unit-profile" aria-label="组织单元详情"><div class="org-detail-top"><span>${E(O.TYPE_NAMES[n.unit.type]||'ORGANIZATION')}</span><span class="org-live-dot">组织单元</span></div><div class="org-detail-avatar">${portrait(n.person)}</div><h2>${E(n.unit.name)}</h2><p class="org-detail-role">${E(n.person.name)} · ${E(n.title)}</p><span class="org-unit-tag">${E(O.TYPE_NAMES[n.unit.type]||'组织单元')}</span><dl><dt>上级组织</dt><dd>${parent?B('select',E(parent.unit.name)+' ↗',`data-id="${E(parent.id)}"`):'公司最高层'}</dd><dt>下级组织</dt><dd>${children.length?`${children.length} 个已建档组织单元`:'当前为末级团队'}</dd><dt>已建档成员</dt><dd>${members.length} 人</dd></dl>${n.unit.leaderRef==='npc:boss'?`<section class="org-trust"><span>负责人与你的信任 <b>${trust==null?'—':Math.round(trust)+' / 100'}</b></span><i><em style="width:${Math.max(0,Math.min(100,trust||0))}%"></em></i><p>与现有直属上级关系同步。</p></section>`:''}<p class="org-bio">${E(n.unit.about)}</p>${cover.rows.length?`<section class="org-family-section"><div><small>PROFESSIONAL MIX</small><h3>岗位构成</h3></div><div class="org-family-grid">${cover.rows.map(r=>`<span class="${r.missing?'missing':''}" style="--family:${E(r.color)}"><i></i>${E(r.name)}<b>${r.count}</b>${r.missing?'<em>缺</em>':''}</span>`).join('')}</div><p>安排到项目席位的岗位组合，会实时影响任务效率、质量与上线表现。</p></section>`:''}<section class="org-unit-detail"><small>BUSINESS PURPOSE</small><h3>${E(n.unit.name)}</h3><p>${E(n.unit.about)}</p>${n.unit.team?B('team','查看部门代表队 ↗',`data-team="${E(n.unit.team)}"`):''}</section><div class="org-detail-actions">${n.unitId===c.org.playerUnitId?B('members','进入团队管理 →','','primary'):''}</div><p class="org-future">组织架构 P1<br>专业岗位已接入项目推进、交付质量与上线增长；跨部门借调将在下一阶段开放。</p></aside>`;
  }
  function detail(c){
    const n=all.find(n=>n.id===v.selected)||all.find(n=>n.id==='player');if(!n)return '';
    if(n.kind==='unit')return unitDetail(c,n);
    const p=n.person,leader=all.find(x=>x.id===n.formalParentId),members=all.filter(x=>x.unitId===n.unitId),abilities=p.archetype?.realAbilities,trust=c.spine?.boss?.trust;
    const family=n.jobFamilyId&&O.JOB_FAMILIES[n.jobFamilyId];
    return `<aside class="org-detail" aria-label="人物与部门详情"><div class="org-detail-top"><span>PEOPLE & PURPOSE</span><span class="org-live-dot">${p.orgEmployee?'内部员工':'在岗'}</span></div><div class="org-detail-avatar">${portrait(p)}</div><h2>${E(p.name)}${p.isPlayer?'<small>这是你</small>':''}</h2><p class="org-detail-role">${E(n.title)}</p><span class="org-unit-tag">${family?E(family.name)+' · ':''}${E(n.unit.name)}</span><dl><dt>正式归属</dt><dd>${B('select',E(n.unit.name)+' ↗',`data-id="unit:${E(n.unitId)}"`)}</dd><dt>正式负责人</dt><dd>${E(leader?.person?.name||'负责人待定')}</dd><dt>当前职责</dt><dd>${n.id==='player'?'项目负责 · 实习生带教':n.mentored?'AI 产品项目协作':p.orgEmployee?'部门正式岗位 · 赛事代表':'团队成员'}</dd>${n.mentored?'<dt>项目带教</dt><dd>由你指导，虚线表示带教关系</dd>':''}${n.id==='player'?`<dt>专业职称</dt><dd>${E(c.player?.rank||'产品经理')}</dd><dt>团队日薪基准</dt><dd>¥${Number(c.dailyCap||0).toLocaleString()} / 天</dd>`:''}</dl>${n.id==='player'?`<section class="org-trust"><span>直属负责人信任 <b>${trust==null?'—':Math.round(trust)+' / 100'}</b></span><i><em style="width:${Math.max(0,Math.min(100,trust||0))}%"></em></i><p>与当前上级周砚的关系同步，浏览不会改变信任。</p></section>`:''}${abilities?`<section class="org-abilities">${Object.entries({product:'产品',ai:'技术',data:'分析',execution:'执行'}).map(([k,label])=>`<div><span>${label}</span><b>${Math.round(abilities[k]||0)}</b></div>`).join('')}</section>`:''}<p class="org-bio">${E(p.note||p.intro||(p.isPlayer?'用作品赢得认可，带领伙伴完成下一次交付。':'能力与经历来自现有的同一份人才档案。'))}</p><section class="org-unit-detail"><small>DEPARTMENT</small><h3>${E(n.unit.name)}</h3><p>${E(n.unit.about)}</p><div class="org-unit-count"><b>${members.length}</b><span>当前已建档成员<br>不代表公司全部编制</span></div>${n.unit.team?B('team','查看部门代表队 ↗',`data-team="${E(n.unit.team)}"`):''}</section><div class="org-detail-actions">${n.ref.startsWith('talent:')?B('talent','打开完整人物档案 →',`data-person="${p.id}"`,'primary'):''}${n.unitId===c.org.playerUnitId?B('members','进入团队管理 →'):''}</div><p class="org-future">职业发展 · 后续开放<br>本期不改变职级、预算或用人权限。</p></aside>`;
  }
  function companyNav(c){return `<nav class="company-tabs" aria-label="公司页面"><button type="button" data-org="company-tab" data-tab="intro" aria-current="${v.tab==='intro'?'page':'false'}">公司介绍</button><button type="button" data-org="company-tab" data-tab="org" aria-current="${v.tab==='org'?'page':'false'}">组织架构</button><button type="button" data-org="company-tab" data-tab="team" aria-current="${v.tab==='team'?'page':'false'}">团队</button><span>${E(c.org?.contextLabel||c.company?.name||'公司')}</span></nav>`;}
  function companyIntro(c){const word=c.company?.id==='startup'?'BOUNDLESS LAB':c.company?.id==='bigtech'?'NEBULA GROUP':'XIANGGUANG';return `<section class="company-intro-placeholder"><div class="company-intro-mark">${word}<br><span>COMPANY PROFILE</span></div><div><span class="org-eyebrow">COMPANY INTRODUCTION</span><h1>认识我们正在创造的公司。</h1><p>公司介绍正在建设中。之后这里将呈现公司愿景、发展历程、业务版图与关键文化，不会影响现有游戏进度。</p><div class="company-intro-meta"><span>${E(c.company?.tierName||'成长中的团队')}</span><span>${E(c.org?.contextLabel||c.company?.name||'公司')}</span></div></div></section>`;}
  function page(){
    const c=root.state.career;if(!c)return '<p>请先开始游戏，再查看组织架构。</p>';
    view(c);all=O.nodes(c,root.people||[]);if(!all.some(n=>n.id===v.selected))v.selected='player';if(!v.collapseSeeded){v.collapsed=all.filter(n=>n.kind==='unit'&&!n.onPlayerPath&&all.some(ch=>ch.parentId===n.id)).map(n=>n.id);v.collapseSeeded=true;}graph=O.layout(subset(),v.collapsed);
    const edges=graph.edges.map(e=>`<path class="${e.dashed?'mentor':''}" d="M ${e.x1} ${e.y1} V ${e.y1+35} Q ${e.x1} ${e.y1+45} ${e.x1+(e.x2===e.x1?0:Math.sign(e.x2-e.x1)*12)} ${e.y1+45} H ${e.x2} V ${e.y2}"/>`).join('');
    const fs=Boolean(v.fullscreen&&v.tab==='org');
    const fsBtn=B('fullscreen',fs?'🗗 退出全屏':'⛶ 全屏',`aria-pressed="${fs}" aria-label="${fs?'退出全屏查看画布':'全屏查看组织架构画布'}" title="${fs?'退出全屏 (Esc)':'全屏查看画布'}"`,'org-fullscreen-toggle'+(fs?' active':''));
    const chart=`<div class="org-content"><div class="org-workspace"><section class="org-chart-panel${fs?' is-fullscreen':''}" aria-label="公司组织树"><div class="org-toolbar"><div class="org-segment" aria-label="组织视图">${B('scope','我的汇报链','data-scope="mine"',v.scope==='mine'?'active':'')}${B('scope','全公司','data-scope="all"',v.scope==='all'?'active':'')}</div><div class="org-toolbar-actions"><div class="org-search-wrap"><label class="org-search"><span aria-hidden="true">⌕</span><input id="org-search" type="search" value="${E(v.query)}" placeholder="搜索姓名、部门或职务" aria-label="搜索组织人物" autocomplete="off"></label><div class="org-search-results" id="org-search-results" aria-live="polite"></div></div>${fsBtn}</div></div><div class="org-viewport" id="org-viewport" tabindex="0" role="region" aria-label="可拖动的组织架构图，方向键平移，加减键缩放，Home 定位自己"><div class="org-canvas" id="org-canvas" style="width:${graph.width}px;height:${graph.height}px"><svg class="org-connectors" width="${graph.width}" height="${graph.height}" aria-hidden="true">${edges}</svg>${graph.nodes.map(nodeCard).join('')}</div><div class="org-canvas-label">${E(c.company?.name||'公司')}<small>ORGANIZATION / PEOPLE MAP</small></div></div><footer class="org-map-footer"><div class="org-legend"><span><i></i>正式汇报</span><span><i class="dashed"></i>项目带教</span></div><div class="org-map-tools">${B('locate','◎ 定位我')}${B('fit','适应全图')}${B('zoom-out','−','aria-label="缩小组织图"')}<output id="org-zoom">100%</output>${B('zoom-in','+','aria-label="放大组织图"')}${fsBtn}</div></footer><p class="org-hint">拖动画布探索 · 点击人物查看档案 · 点击卡片下方 ± 展开分支 · Ctrl / ⌘ + 滚轮缩放${fs?' · 按 Esc 退出全屏':''}</p></section>${detail(c)}</div></div>`;
    return `<section class="org-page${fs?' is-canvas-fullscreen':''}">${companyNav(c)}${v.tab==='team'?`<div class="company-team-page">${root.teamPage()}</div>`:v.tab==='intro'?companyIntro(c):chart}</section>`;
  }
  function paint(){const canvas=root.document.getElementById('org-canvas');if(canvas)canvas.style.transform=`translate(${v.x}px, ${v.y}px) scale(${v.z})`;const output=root.document.getElementById('org-zoom');if(output)output.textContent=Math.round(v.z*100)+'%';}
  function bounds(){const el=root.document.getElementById('org-viewport');return {el,w:el?.clientWidth||800,h:el?.clientHeight||620};}
  function fit(){const {w,h}=bounds();v.z=Math.max(.32,Math.min(1,(w-64)/graph.width,(h-64)/graph.height));v.x=(w-graph.width*v.z)/2;v.y=(h-graph.height*v.z)/2;v.initialized=true;paint();}
  function center(id){const n=graph.nodes.find(n=>n.id===id);if(!n)return;const {w,h}=bounds();v.z=Math.max(.9,v.z);v.x=w/2-(n.x+122)*v.z;v.y=h/2-(n.y+54)*v.z;v.initialized=true;paint();}
  function zoom(factor,x,y){const {w,h}=bounds();x??=w/2;y??=h/2;const old=v.z;v.z=Math.max(.32,Math.min(1.8,old*factor));v.x=x-(x-v.x)*v.z/old;v.y=y-(y-v.y)*v.z/old;paint();}
  function reveal(id){v.scope='all';let n=all.find(n=>n.id===id);while(n){v.collapsed=v.collapsed.filter(x=>x!==n.parentId);n=all.find(x=>x.id===n.parentId);}}
  function action(a,d={}){
    if(!v)return;
    if(a==='company-tab'){if(!['intro','org','team'].includes(d.tab))return;v.tab=d.tab;v.fullscreen=false;root.state.companyTab=d.tab;root.render();root.persistCareer?.();return;}
    if(a==='fullscreen'){v.fullscreen=d.value!=null?Boolean(d.value):!v.fullscreen;v.initialized=false;root.render();return;}
    if(a==='zoom-in'||a==='zoom-out'){zoom(a==='zoom-in'?1.18:1/1.18);return;}
    if(a==='fit'){fit();return;}
    if(a==='locate'){v.selected='player';reveal('player');root.render();center('player');return;}
    if(a==='scope'){if(!['mine','all'].includes(d.scope))return;v.scope=d.scope;v.initialized=false;root.render();return;}
    if(a==='branch'){if(!all.some(n=>n.id===d.id))return;v.collapsed=v.collapsed.includes(d.id)?v.collapsed.filter(x=>x!==d.id):[...v.collapsed,d.id];root.render();return;}
    if(a==='select'||a==='search-result'){if(!all.some(n=>n.id===d.id))return;v.selected=d.id;if(a==='search-result'){v.query='';reveal(d.id);}root.render();if(a==='search-result')center(d.id);return;}
    const s=root.state;
    if(a==='members'){v.fullscreen=false;s.page='orgchart';s.companyTab='team';v.tab='team';}
    else if(a==='talent'){const p=(root.people||[]).find(p=>p.id===Number(d.person));if(!p)return;v.fullscreen=false;s.page='catalog';s.catalogPersonId=p.id;s.catalogArchFilter='all';s.catalogChannelFilter='all';}
    else if(a==='team'){if(!['player','platform','growth','creative'].includes(d.team))return;v.fullscreen=false;s.page='hackathon';s.hackView='squad';s.hackTeamId=d.team;delete s.hackReviewId;}
    else return;
    s.lastGamePage=s.page;root.render();root.persistCareer?.();
  }
  function mount(){
    const shell=root.document.querySelector('.org-page');if(!shell)return;
    shell.addEventListener('click',e=>{const b=e.target.closest('[data-org]');if(!b)return;e.stopPropagation();action(b.dataset.org,b.dataset);});
    const {el}=bounds();if(!el)return;
    if(!v.initialized)fit();else paint();
    const input=shell.querySelector('#org-search'),results=shell.querySelector('#org-search-results');
    input.addEventListener('input',()=>{v.query=input.value;const q=v.query.trim().toLowerCase(),matches=q?all.filter(n=>`${n.person.name} ${n.title} ${n.unit.name}`.toLowerCase().includes(q)):[];results.innerHTML=q?(matches.length?matches.map(n=>B('search-result',`${E(n.person.name)}<small>${E(n.unit.name)} · ${E(n.title)}</small>`,`data-id="${E(n.id)}"`)).join(''):'<p>没有找到匹配的人物或部门</p>'):'';});
    input.addEventListener('keydown',e=>{if(e.key==='Escape'){if(input.value){e.stopPropagation();input.value='';v.query='';results.innerHTML='';}else if(v.fullscreen){e.preventDefault();e.stopPropagation();action('fullscreen',{value:false});}}if(e.key==='Enter'){e.preventDefault();results.querySelector('button')?.click();}});
    shell.addEventListener('keydown',e=>{if(e.key==='Escape'&&v.fullscreen){e.preventDefault();e.stopPropagation();action('fullscreen',{value:false});}});
    let drag=null,suppressClick=false;
    el.addEventListener('pointerdown',e=>{suppressClick=false;if(e.target.closest('button')||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,ox:v.x,oy:v.y};el.setPointerCapture(e.pointerId);el.classList.add('dragging');});
    el.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;v.x=drag.ox+dx/(root.GameDisplay?.scale||1);v.y=drag.oy+dy/(root.GameDisplay?.scale||1);if(Math.abs(dx)+Math.abs(dy)>5)suppressClick=true;paint();});
    const end=e=>{if(drag&&e.pointerId===drag.id){drag=null;el.classList.remove('dragging');if(el.hasPointerCapture(e.pointerId))el.releasePointerCapture(e.pointerId);}};
    el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('lostpointercapture',()=>{drag=null;el.classList.remove('dragging');});
    el.addEventListener('click',e=>{if(suppressClick){e.stopPropagation();suppressClick=false;}},true);
    el.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey))return;e.preventDefault();const r=el.getBoundingClientRect();zoom(Math.exp(-e.deltaY*.002),(e.clientX-r.left)/(root.GameDisplay?.scale||1),(e.clientY-r.top)/(root.GameDisplay?.scale||1));},{passive:false});
    el.addEventListener('keydown',e=>{if(e.target!==el)return;const shifts={ArrowLeft:[50,0],ArrowRight:[-50,0],ArrowUp:[0,50],ArrowDown:[0,-50]};if(shifts[e.key]){e.preventDefault();v.x+=shifts[e.key][0];v.y+=shifts[e.key][1];paint();}else if(['+','=','-','Home'].includes(e.key)){e.preventDefault();action(e.key==='Home'?'locate':e.key==='-'?'zoom-out':'zoom-in');}});
  }
  root.OrgChartUI={page,mount,action};
})(window);
