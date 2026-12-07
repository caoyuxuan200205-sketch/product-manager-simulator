/* Original office-layout decoration pilots now live on 3F. Drafts never enter the save. */
(function(root){
  'use strict';
  const MATERIALS=Object.freeze([
    {id:'stone',name:'原始浅灰石材',detail:'明亮、克制 · 还原当前办公室',src:null},
    {id:'oak',name:'浅橡木地板',detail:'温暖木纹 · 更有生活感',src:'assets/office/decor/lobby-oak-v1.webp'},
    {id:'terrazzo',name:'深灰水磨石',detail:'细碎石纹 · 沉稳的现代感',src:'assets/office/decor/lobby-terrazzo-v1.webp'}
  ]);
  const CARPETS=Object.freeze([
    {id:'office-gray',name:'原始办公灰毯',detail:'浅灰低绒 · 还原当前工作区',src:null},
    {id:'warm-greige',name:'暖灰细纹地毯',detail:'暖灰褐低绒 · 细密线性纹理',src:'assets/office/decor/workspace-carpet-warm-greige-v1.webp'},
    {id:'charcoal-module',name:'深灰模块地毯',detail:'炭灰低绒 · 克制拼向纹理',src:'assets/office/decor/workspace-carpet-charcoal-module-v1.webp'},
    {id:'bluegray-herringbone',name:'灰蓝人字地毯',detail:'静谧灰蓝低绒 · 低对比人字细纹',src:'assets/office/decor/workspace-carpet-bluegray-herringbone-v1.webp'}
  ]);
  const DESK_STYLES=Object.freeze([
    {id:'standard',short:'原始',name:'原始桌椅',detail:'白色桌面 · 浅木柜体 · 黑色办公椅'},
    {id:'walnut',short:'臻木',name:'臻木协作桌椅',detail:'胡桃木 · 石墨灰 · 精细金属收边',atlas:'assets/office/decor/desks-walnut-transparent-v2.webp'},
    {id:'nordic',short:'奶油',name:'北欧奶油桌椅',detail:'白橡木 · 暖象牙白 · 燕麦软包椅',atlas:'assets/office/decor/desks-nordic-cream-transparent-v2.webp'},
    {id:'tech',short:'黑银',name:'曜石科技桌椅',detail:'超哑光石墨 · 冷银细节 · 黑色网椅',atlas:'assets/office/decor/desks-obsidian-tech-transparent-v2.webp'},
    {id:'taupe',short:'暖灰',name:'暖灰行政桌椅',detail:'暖灰台面 · 深古铜 · 焦糖皮椅',atlas:'assets/office/decor/desks-warm-taupe-transparent-v2.webp'}
  ]);
  const CATEGORIES=Object.freeze({
    floor:{key:'lobbyFloor',original:'stone',label:'电梯厅地板',title:'电梯厅 · 换地板',intro:'只更换电梯前方地面。人物、家具和通行路线保持不变。',choices:MATERIALS,selector:'[data-decor-image]'},
    carpet:{key:'workspaceCarpet',original:'office-gray',label:'工作区地毯',title:'主要工作区 · 换地毯',intro:'只更换开放办公区的低绒商用地毯。电梯厅石材、家具和人物活动保持不变。',choices:CARPETS,selector:'[data-decor-carpet-image]'},
    desk:{original:'standard',label:'办公桌',title:'办公桌 · 选择桌组',intro:'在地图点选桌组，或从下方选择 A–G 区。每组包含 4 个工位；款式只更换当前桌组，不改变座位和人物活动。',choices:DESK_STYLES}
  });
  const material=(id,category='floor')=>Object.hasOwn(CATEGORIES,category)?CATEGORIES[category].choices.find(m=>m.id===id):undefined;
  const record=value=>value&&typeof value==='object'&&!Array.isArray(value);
  function saved(c,floor=3,category='floor',pod='D'){
    if(!Object.hasOwn(CATEGORIES,category))throw Error('无效的装修区域');const config=CATEGORIES[category];
    if(category==='desk'&&!PODS.some(p=>p.id===pod))throw Error('无效的办公桌组');
    if(floor!==3)return config.original;
    const decor=c?.office?.decor;
    // Read legacy D-only saves without mutating them. An explicit new D value
    // takes precedence, including standard when an old walnut table is restored.
    const id=category==='floor'?decor?.lobbyFloor:category==='carpet'?decor?.workspaceCarpet:
      record(decor?.desks)&&Object.hasOwn(decor.desks,pod)?decor.desks[pod]:pod==='D'?decor?.deskPodD:undefined;
    return material(id,category)?id:config.original;
  }
  function save(c,id,category,pod){
    if(!c||!material(id,category))throw Error('无效的装修款式');
    if(!record(c.office))c.office={version:2,assignments:{}};
    if(!record(c.office.decor))c.office.decor={};
    if(category==='floor')c.office.decor.lobbyFloor=id;
    else if(category==='carpet')c.office.decor.workspaceCarpet=id;
    else{if(!record(c.office.decor.desks))c.office.decor.desks={};c.office.decor.desks[pod]=id;}
  }
  class Preview {
    constructor(c,floor,category='floor',pod='D'){this.c=c;this.floor=floor;this.category=category;this.pod=pod;this.open=false;this.draft=saved(c,floor,category,pod);}
    begin(){if(this.floor!==3)return false;this.draft=saved(this.c,3,this.category,this.pod);this.open=true;return true;}
    select(id){if(!this.open||!material(id,this.category))return false;this.draft=id;return true;}
    cancel(){this.open=false;this.draft=saved(this.c,this.floor,this.category,this.pod);}
    confirm(){if(!this.open||this.floor!==3)return false;if(this.draft!==saved(this.c,3,this.category,this.pod))save(this.c,this.draft,this.category,this.pod);this.cancel();return true;}
    get current(){return this.open?this.draft:saved(this.c,this.floor,this.category,this.pod);}
  }
  // Native coordinates of office-floor-v6-passage-clean.png. Trace only the exposed lobby floor;
  // plant/planter silhouettes and the glass meeting-room edge remain in the original.
  const FLOOR_PATH='M 574,203 L 618,179 L 619,187 L 631,194 L 644,188 L 644,175 L 679,155 L 679,171 L 692,179 L 704,173 L 704,168 L 916,168 L 949,187 L 949,198 L 961,205 L 971,200 L 971,198 L 974,199 L 971,209 L 932,229 L 932,242 L 925,242 L 923,236 L 916,238 L 914,227 L 910,238 L 904,232 L 902,241 L 896,238 L 892,244 L 701,244 L 695,237 L 688,238 L 685,228 L 680,235 L 678,224 L 673,238 L 668,233 L 665,239 L 659,231 L 654,238 L 647,230 L 641,235 Z';
  // Alternate carpet images are full-frame copies of the old floor. Clip them to
  // the original office footprint, then clear the rebuilt restroom passage. The
  // soft edge blends carpet colours back into the current floor without restoring
  // the obsolete pantry pillar / curtain wall baked into those old images.
  const CARPET_PATH='M 94,556 L 668,245 L 807,185 L 987,274 L 1424,532 L 1406,606 L 773,949 Z';
  const CARPET_PASSAGE_PATH='M 1120,300 L 1330,300 L 1330,493 L 1285,480 L 1240,462 L 1190,440 L 1150,422 L 1120,410 Z';
  // D pod only. A narrow carpet margin lets the same-footprint replacement keep
  // contact shadows. It does not overlap any other pod, the lobby or walking data.
  const DESK_PATH='M 665,533 L 799,464 L 899,516 L 899,579 L 785,647 L 733,647 L 665,612 Z';
  const PODS=Object.freeze([
    {id:'A',path:'M 574,410 L 718,340 L 805,390 L 805,461 L 692,526 L 638,526 L 574,490 Z'},
    {id:'B',path:'M 865,413 L 1007,354 L 1094,398 L 1094,472 L 987,535 L 929,529 L 865,498 Z'},
    {id:'C',path:'M 355,522 L 500,447 L 591,492 L 591,562 L 479,638 L 420,629 L 355,594 Z'},
    {id:'D',path:DESK_PATH},
    {id:'E',path:'M 982,538 L 1120,468 L 1212,511 L 1212,583 L 1100,653 L 1046,645 L 982,608 Z'},
    {id:'F',path:'M 472,645 L 612,574 L 706,619 L 706,685 L 596,762 L 539,754 L 472,716 Z'},
    {id:'G',path:'M 785,657 L 929,583 L 1021,630 L 1021,697 L 908,771 L 850,763 L 785,730 Z'}
  ]);
  const DESK_ATLAS='assets/office/decor/desks-walnut-transparent-v2.webp';
  const source=(id,category,pod)=>{
    const choice=material(id,category);if(category!=='desk'||!choice)return choice?.src;
    return choice.atlas;
  };
  const selector=key=>key==='floor'?'[data-decor-image]':key==='carpet'?'[data-decor-carpet-image]':key==='D'?'[data-decor-desk-image]':`[data-decor-desk-${key.toLowerCase()}]`;
  const itemLabel=key=>key==='floor'?'电梯厅地板':key==='carpet'?'工作区地毯':`${key} 区办公桌`;
  let session=null,carpetSession=null,deskSessions={},selectedPod='D',category='floor',host=null,layer=null,picker=null,card=null,trigger=null,loadSerial=0,ready=false,status='';
  let loadStates={};
  const loaded=new Set();
  const loading=new Map();
  const sessions=()=>({floor:session,carpet:carpetSession,...deskSessions});
  const currentSession=()=>category==='floor'?session:category==='carpet'?carpetSession:deskSessions[selectedPod];
  const B=(a,text,attrs='')=>`<button type="button" data-office="decor-${a}" ${attrs}>${text}</button>`;
  function isOpen(){return !!session?.open;}
  function renderPicker(){
    if(!picker)return;picker.hidden=!isOpen();if(!isOpen())return;
    const active=root.document.activeElement,focus=picker.contains?.(active)?active?.dataset.pod:null;
    picker.innerHTML=PODS.map(p=>{
      const points=[...p.path.matchAll(/(\d+),(\d+)/g)].map(m=>[+m[1],+m[2]]),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
      const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
      const clip=points.map(([a,b])=>`${(a-x)/w*100}% ${(b-y)/h*100}%`).join(',');
      return B('pod',`<span>${p.id} 区<small>${material(deskSessions[p.id].current,'desk').short}</small></span>`,
        `class="office-decor-pod-hit" data-pod="${p.id}" style="left:${x/15.36}%;top:${y/10.24}%;width:${w/15.36}%;height:${h/10.24}%;clip-path:polygon(${clip})" aria-label="选择 ${p.id} 区办公桌，${p.id}01 至 ${p.id}04" aria-pressed="${category==='desk'&&selectedPod===p.id}"`);
    }).join('');
    if(focus)picker.querySelector(`[data-pod="${focus}"]`)?.focus({preventScroll:true});
  }
  function renderPanel(){
    if(!card)return;
    card.hidden=!isOpen();trigger?.setAttribute('aria-expanded',String(isOpen()));
    host?.classList.toggle('office-decorating',isOpen());
    layer?.classList.toggle('is-editing',isOpen());layer?.setAttribute('data-category',category);renderPicker();
    root.OfficePixelBackdrop?.syncDecor?.();
    if(!isOpen())return;
    const config=CATEGORIES[category],current=currentSession().current;
    const pending=Object.entries(sessions()).filter(([,s])=>s.current!==saved(s.c,1,s.category,s.pod));
    const active=root.document.activeElement,focus=card.contains?.(active)?active?.dataset:null;
    card.innerHTML=`<div class="office-decor-heading"><div><small>空间装修 · 3F</small><h2 id="office-decor-title">${config.title}</h2></div>${B('cancel','×','aria-label="取消全部预览并关闭"')}</div>
      <div class="office-decor-tabs" role="group" aria-label="选择装修区域">${Object.entries(CATEGORIES).map(([id,c])=>B('category',c.label,`data-category="${id}" aria-pressed="${category===id}"`)).join('')}</div>
      <p class="office-decor-intro">${config.intro}</p>
      ${category==='desk'?`<div class="office-decor-pods" role="group" aria-label="第一步：选择办公桌">${PODS.map(p=>B('pod',`${p.id} 区<small>${material(deskSessions[p.id].current,'desk').short}</small>`,`data-pod="${p.id}" aria-pressed="${p.id===selectedPod}"`)).join('')}</div><p class="office-decor-target">正在编辑：${selectedPod}01–${selectedPod}04 · 四人桌组</p>`:'<p class="office-decor-target">也可以直接点击地图中的 A–G 桌组进行换桌。</p>'}
      <div class="office-decor-materials" role="group" aria-label="选择装修款式">${config.choices.map(m=>B('select',`<span class="office-decor-swatch ${m.id}" aria-hidden="true"></span><span><strong>${m.name}</strong><small>${m.detail}</small></span><span class="office-decor-check" aria-hidden="true">${current===m.id?'✓':''}</span>`,`data-material="${m.id}" aria-pressed="${current===m.id}"`)).join('')}</div>
      <p class="office-decor-status" role="status" aria-live="polite">${status}</p>
      ${category==='desk'?B('apply-all','本层全部桌组使用当前款式','class="office-decor-apply-all" title="预览应用到 A–G 七组桌子，仍需确认"'):''}
      <p class="office-decor-changes">${pending.length?'待应用：'+pending.map(([key])=>itemLabel(key)).join('、'):'与当前已应用的装修一致'}</p>
      <p class="office-decor-note">免费试装 · 不额外扣时<br>确认应用本次全部预览；恢复原样仅还原当前${category==='desk'?'桌组':category==='carpet'?'地毯':'地板'}。<br>${root.officePreview?'日常预览页不会写入游戏存档。':'确认后随当前游戏自动存档；取消不保留预览。'}</p>
      <div class="office-decor-footer">${B('reset','恢复原样',`title="仅预览${config.label}原样，确认后生效"`)}${B('cancel','取消')}${B('confirm','确认应用',`class="office-decor-confirm" ${ready?'':'disabled'}`)}</div>`;
    if(focus?.office)card.querySelector(`[data-office="${focus.office}"]${focus.material?`[data-material="${focus.material}"]`:focus.pod?`[data-pod="${focus.pod}"]`:focus.category?`[data-category="${focus.category}"]`:''}`)?.focus({preventScroll:true});
  }
  function refreshStatus(){
    ready=Object.keys(sessions()).every(key=>loadStates[key]?.ready);
    const blocked=Object.entries(loadStates).find(([,s])=>!s.ready);
    status=blocked?`${itemLabel(blocked[0])}：${blocked[1].message}`:`正在预览：${category==='desk'?selectedPod+' 区 · ':''}${material(currentSession().current,category).name} · 确认后生效`;
    renderPanel();
  }
  function paint(){
    if(!layer||!session)return;
    const serial=++loadSerial,activeLayer=layer,requests=new Map(),native3d=!!root.OfficePixelBackdrop?.isReady?.();loadStates={};ready=false;
    for(const [key,s]of Object.entries(sessions())){
      const id=s.current,m=material(id,s.category),original=source(id,s.category,s.pod),target=layer.querySelector(selector(key));
      const src=root.OfficeUI?.artForStyle?.(original)??original;
      target.setAttribute('visibility','hidden');loadStates[key]={ready:native3d||!src||loaded.has(src),message:`正在加载${m.name}…`};
      const done=()=>{
        if(serial!==loadSerial||layer!==activeLayer||sessions()[key]?.current!==id)return;
        if(src){target.setAttribute('href',src);target.setAttribute('visibility','visible');}
        loadStates[key]={ready:true};refreshStatus();
      };
      if(!src||loaded.has(src)){done();continue;}
      const fail=()=>{
        if(serial!==loadSerial||layer!==activeLayer)return;
        if(root.OfficePixelBackdrop?.isReady?.()){loadStates[key]={ready:true};refreshStatus();return;}
        loadStates[key]={ready:false,message:'款式加载失败，暂时显示原样。请重新选择重试，或恢复原样。'};refreshStatus();
        if(!isOpen())root.toast?.(`${itemLabel(key)}加载失败，已暂时显示原样；存档选择未改变。`);
      };
      if(!requests.has(src))requests.set(src,[]);requests.get(src).push({done,fail});
    }
    // One atlas request serves all six new pods, with independent visibility.
    for(const [src,callbacks]of requests){
      if(loading.has(src)){loading.get(src).push(...callbacks);continue;}
      loading.set(src,callbacks);const img=new root.Image();
      img.onload=()=>{const waiters=loading.get(src)||[];loading.delete(src);loaded.add(src);waiters.forEach(c=>c.done());};
      img.onerror=()=>{const waiters=loading.get(src)||[];loading.delete(src);waiters.forEach(c=>c.fail());};img.src=src;
    }
    refreshStatus();
    root.OfficePixelBackdrop?.syncDecor?.();
  }
  function currentState(){
    if(!session)return null;
    return {floor:session.current,carpet:carpetSession.current,desks:Object.fromEntries(Object.entries(deskSessions).map(([k,s])=>[k,s.current])),editing:isOpen(),category,selectedPod};
  }
  function close(restoreFocus=false){
    if(!session)return;
    Object.values(sessions()).forEach(s=>s.cancel());paint();renderPanel();
    if(restoreFocus)trigger?.focus({preventScroll:true});
  }
  function unmount(){
    ++loadSerial;Object.values(sessions()).forEach(s=>s?.cancel());session=carpetSession=null;deskSessions={};host=layer=picker=card=trigger=null;ready=false;loadStates={};
  }
  function mount(c,floor,shell){
    if(session?.c!==c||session?.floor!==floor){session=new Preview(c,floor);carpetSession=new Preview(c,floor,'carpet');deskSessions=Object.fromEntries(PODS.map(p=>[p.id,new Preview(c,floor,'desk',p.id)]));category='floor';selectedPod='D';}
    host=shell;
    if(floor<3){trigger=layer=picker=card=null;++loadSerial;return;}
    trigger=root.document.createElement('button');trigger.type='button';trigger.className='office-soft office-decor-toggle';
    trigger.dataset.office='decor-open';trigger.textContent=floor===3?'空间装修':'装修 · 仅 3F';trigger.disabled=floor!==3;
    trigger.title=floor===3?'更换工作区地毯、电梯厅地板和 A–G 任一桌组':'空间装修只开放 3 楼';
    trigger.setAttribute('aria-controls','office-decor-panel');trigger.setAttribute('aria-expanded','false');
    shell.querySelector('.office-toolbar').appendChild(trigger);
    layer=picker=card=null;++loadSerial;
    if(floor!==3)return;
    const wrap=root.document.createElement('div');
    wrap.innerHTML=`<svg class="office-decor-floor" viewBox="0 0 1536 1024" aria-hidden="true" focusable="false"><defs><clipPath id="office-original-carpet-clip"><path d="${CARPET_PATH}"/></clipPath><filter id="office-carpet-passage-soft-edge" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="5"/></filter><mask id="office-carpet-passage-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1536" height="1024"><rect width="1536" height="1024" fill="white"/><path d="${CARPET_PASSAGE_PATH}" fill="black" filter="url(#office-carpet-passage-soft-edge)"/></mask><clipPath id="office-lobby-floor-clip"><path d="${FLOOR_PATH}"/></clipPath>${PODS.map(p=>`<clipPath id="office-desk-${p.id}-clip"><path d="${p.path}"/></clipPath>`).join('')}</defs><image data-decor-carpet-image x="0" y="0" width="1536" height="1024" preserveAspectRatio="none" clip-path="url(#office-original-carpet-clip)" mask="url(#office-carpet-passage-mask)" visibility="hidden"/><image data-decor-image x="0" y="0" width="1536" height="1024" preserveAspectRatio="none" clip-path="url(#office-lobby-floor-clip)" visibility="hidden"/>${PODS.map(p=>`<image ${p.id==='D'?'data-decor-desk-image':'data-decor-desk-'+p.id.toLowerCase()} x="0" y="0" width="1536" height="1024" preserveAspectRatio="none" clip-path="url(#office-desk-${p.id}-clip)" visibility="hidden"/>`).join('')}<path class="office-decor-outline office-decor-floor-outline" d="${FLOOR_PATH}"/></svg>`;
    layer=wrap.firstElementChild;shell.querySelector('.office-background').after(layer);
    picker=root.document.createElement('div');picker.className='office-decor-picker';picker.hidden=true;picker.setAttribute('role','group');picker.setAttribute('aria-label','点选需要装修的办公桌组');layer.after(picker);
    card=root.document.createElement('aside');card.id='office-decor-panel';card.className='office-decor-panel';
    card.setAttribute('aria-labelledby','office-decor-title');card.hidden=true;shell.appendChild(card);
    paint();renderPanel();
  }
  function action(name,data={}){
    if(!host?.isConnected||!session||session.floor!==3)return;
    if(name==='open'){
      if(isOpen()){close(true);return;}
      root.OfficeSocial?.close(false);root.OfficeActor?.cancelFollow();Object.values(sessions()).forEach(s=>s.begin());paint();
      card.querySelector('[data-office="decor-select"][aria-pressed="true"]')?.focus({preventScroll:true});return;
    }
    if(name==='cancel'){close(true);return;}
    if(!isOpen())return;
    if(name==='pod'){
      if(!PODS.some(p=>p.id===data.pod))return;
      selectedPod=data.pod;category='desk';refreshStatus();card.querySelector(`[data-office="decor-pod"][data-pod="${selectedPod}"]`)?.focus({preventScroll:true});return;
    }
    if(name==='category'){
      if(Object.hasOwn(CATEGORIES,data.category)){category=data.category;refreshStatus();card.querySelector(`[data-category="${category}"]`)?.focus({preventScroll:true});}return;
    }
    if(name==='select'||name==='reset'){
      const id=name==='reset'?CATEGORIES[category].original:data.material;
      if(currentSession().select(id)){paint();card.querySelector(`[data-material="${id}"]`)?.focus({preventScroll:true});}return;
    }
    if(name==='apply-all'&&category==='desk'){const id=currentSession().current;Object.values(deskSessions).forEach(s=>s.select(id));paint();return;}
    if(name==='confirm'&&ready){
      Object.values(sessions()).forEach(s=>s.confirm());root.persistCareer?.();paint();renderPanel();
      root.toast?.(`装修已应用${root.officePreview?'（仅本次预览）':''}`);trigger?.focus({preventScroll:true});
    }
  }
  root.OfficeDecor={MATERIALS,CARPETS,DESK_STYLES,CATEGORIES,FLOOR_PATH,CARPET_PASSAGE_PATH,DESK_PATH,PODS,DESK_ATLAS,source,saved,Preview,mount,unmount,action,close,isOpen,currentState,refreshStyle:paint};
})(typeof window!=='undefined'?window:globalThis);
