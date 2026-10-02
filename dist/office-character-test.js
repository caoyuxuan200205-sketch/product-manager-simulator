(function(root){
  'use strict';

  const manifest=root.OfficeCharacters?.manifest;
  const list=root.document.getElementById('character-list');
  const stage=root.document.getElementById('stage');
  const sheet=root.document.getElementById('all-frames');
  const stageContext=stage.getContext('2d');
  const sheetContext=sheet.getContext('2d');
  const rows=(manifest||[]).map(({id,slug})=>({id,slug,name:'',status:'pending',data:null,error:''})).sort((a,b)=>a.id-b.id);
  let selected=null,detailImage=null,detailToken=0,mode='walk',direction='southwest';
  let paused=root.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;
  let elapsed=0,lastTick=0,filter='all';

  function statusText(row){return row.status==='ready'?'图集正常':row.status==='error'?'加载异常':'检查中…';}
  function updateSummary(){
    const ready=rows.filter(row=>row.status==='ready').length;
    const failed=rows.filter(row=>row.status==='error').length;
    root.document.getElementById('total-count').textContent=String(rows.length);
    root.document.getElementById('ready-count').textContent=String(ready);
    root.document.getElementById('error-count').textContent=String(failed);
    root.document.getElementById('progress-text').textContent=`已检查 ${ready+failed} / ${rows.length}${failed?' · '+failed+' 项需复核':''}`;
    root.document.getElementById('progress-bar').style.width=(rows.length?(ready+failed)/rows.length*100:0)+'%';
  }

  function updateVisibility(){
    const query=root.document.getElementById('character-search').value.trim().toLowerCase();
    let visible=0;
    for(const row of rows){
      const matches=(!query||`${row.name} ${row.id} ${row.slug}`.toLowerCase().includes(query))&&(filter==='all'||row.status===filter);
      row.button.hidden=!matches;
      if(matches)visible++;
    }
    root.document.getElementById('visible-count').textContent=`显示 ${visible} / ${rows.length} 位人物`;
  }

  function updateCard(row){
    row.button.dataset.status=row.status;
    row.button.querySelector('.card-name').textContent=row.name||row.slug;
    row.button.querySelector('.card-status').textContent=statusText(row);
    row.button.title=row.error||`${row.name||row.slug} · ${statusText(row)}`;
    updateSummary();updateVisibility();
    if(selected===row){
      root.document.getElementById('selected-name').textContent=row.name||row.slug;
      root.document.getElementById('selected-status').textContent=row.error||statusText(row);
    }
  }

  function buildCards(){
    for(const row of rows){
      const button=root.document.createElement('button');
      button.type='button';button.className='character-card';button.dataset.status='pending';button.dataset.id=String(row.id);
      button.setAttribute('aria-current','false');
      const thumb=root.document.createElement('canvas');thumb.width=102;thumb.height=117;
      const info=root.document.createElement('span');info.className='card-info';
      const name=root.document.createElement('strong');name.className='card-name';name.textContent=row.slug;
      const id=root.document.createElement('small');id.textContent=`#${row.id} · ${row.slug}`;
      const status=root.document.createElement('span');status.className='card-status';status.textContent='检查中…';
      info.append(name,id,status);button.append(thumb,info);
      button.addEventListener('click',()=>select(row));list.append(button);row.button=button;row.thumb=thumb;
    }
    updateSummary();updateVisibility();
  }

  function loadScript(url){
    return new Promise((resolve,reject)=>{
      const script=root.document.createElement('script');script.async=true;
      const timeout=root.setTimeout(()=>{script.remove();reject(new Error('角色脚本加载超时'));},20000);
      script.onload=()=>{root.clearTimeout(timeout);script.remove();resolve();};
      script.onerror=()=>{root.clearTimeout(timeout);script.remove();reject(new Error('角色脚本未找到'));};
      script.src=url;root.document.head.append(script);
    });
  }

  function findSprite(row){
    const globalName=row.slug.split('-').map(part=>part[0].toUpperCase()+part.slice(1)).join('')+'Sprite';
    const direct=root[globalName];
    if(direct?.portraitId===row.id)return direct;
    for(const key of Object.keys(root)){
      let value;try{value=root[key];}catch{continue;}
      if(value&&typeof value==='object'&&value.portraitId===row.id&&Array.isArray(value.frames)&&value.image==='atlas-v2.png')return value;
    }
    throw new Error('角色脚本没有注册对应的立绘编号');
  }

  function validate(row,data){
    if(data.portraitId!==row.id||!data.name||data.version!==2||data.image!=='atlas-v2.png')throw new Error('角色元数据与目录不一致');
    if(data.width!==1024||data.height!==2016||data.frames?.length!==24)throw new Error('图集尺寸或帧数不正确');
    for(const [index,frame] of data.frames.entries()){
      if(frame.row!==Math.floor(index/4)||frame.col!==index%4||!Number.isFinite(frame.anchorX)||frame.anchorX<0||frame.anchorX>frame.sw||
        !Number.isFinite(frame.sx)||!Number.isFinite(frame.sy)||!Number.isFinite(frame.sw)||!Number.isFinite(frame.sh)||
        frame.sw<=0||frame.sh<=0||frame.sx<0||frame.sy<0||frame.sx+frame.sw>data.width||frame.sy+frame.sh>data.height){
        throw new Error(`第 ${index+1} 帧坐标无效`);
      }
    }
    for(const [kind,directions] of Object.entries({walk:['southwest','southeast','northwest','northeast'],seated:['southeast','northwest','northeast'],drink:['southwest','southeast','northwest','northeast']})){
      for(const facing of directions){
        const frames=data.animations?.[kind]?.[facing];
        if(!Array.isArray(frames)||!frames.length||frames.some(index=>!Number.isInteger(index)||index<0||index>=24))throw new Error(`${kind} / ${facing} 动画配置无效`);
      }
    }
  }

  function loadImage(url){
    return new Promise((resolve,reject)=>{
      const image=new Image();
      const timeout=root.setTimeout(()=>{image.src='';reject(new Error('图集图片加载超时'));},30000);
      image.onload=()=>{root.clearTimeout(timeout);resolve(image);};
      image.onerror=()=>{root.clearTimeout(timeout);reject(new Error('图集图片未找到或无法解码'));};
      image.src=url;
    });
  }

  function drawThumbnail(row,image){
    const canvas=row.thumb,ctx=canvas.getContext('2d'),frame=row.data.frames[1];
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#d7e2d1';ctx.beginPath();ctx.ellipse(51,105,20,5,0,0,Math.PI*2);ctx.fill();
    const scale=96/frame.sh;
    ctx.drawImage(image,frame.sx,frame.sy,frame.sw,frame.sh,51-frame.anchorX*scale,105-frame.sh*scale,frame.sw*scale,frame.sh*scale);
  }

  async function scan(row){
    try{
      await loadScript(`assets/office/${row.slug}/sprite-data.js?v=2.1.0`);
      const data=findSprite(row);validate(row,data);
      row.data=data;row.name=data.name;
      const image=await loadImage(`assets/office/${row.slug}/${data.image}?v=2.1.0`);
      if(image.naturalWidth!==data.width||image.naturalHeight!==data.height)throw new Error('实际图片尺寸与帧数据不一致');
      drawThumbnail(row,image);row.status='ready';updateCard(row);
      if(selected===row){root.document.getElementById('stage-placeholder').hidden=true;detailImage=image;updateDirections();paint();paintAllFrames();showLinks(row);}
    }catch(error){row.status='error';row.error=error.message||String(error);updateCard(row);}
  }

  function showLinks(row){
    for(const [id,filename] of [['preview-link','preview.html'],['atlas-link','atlas-v2.png']]){
      const link=root.document.getElementById(id);
      link.href=`assets/office/${row.slug}/${filename}`;link.hidden=false;
    }
  }

  function updateDirections(){
    const available=selected?.data?.animations?.[mode]||{};
    if(!Array.isArray(available[direction]))direction=Object.keys(available).find(key=>Array.isArray(available[key]))||'southwest';
    for(const button of root.document.querySelectorAll('[data-direction]')){
      button.disabled=!Array.isArray(available[button.dataset.direction]);
      button.setAttribute('aria-pressed',String(button.dataset.direction===direction));
    }
    for(const button of root.document.querySelectorAll('[data-mode]'))button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
  }

  async function select(row){
    const token=++detailToken;selected=row;detailImage=null;elapsed=0;
    for(const item of rows)item.button.setAttribute('aria-current',String(item===row));
    root.document.getElementById('selected-id').textContent=`立绘 #${row.id}`;
    root.document.getElementById('selected-name').textContent=row.name||row.slug;
    root.document.getElementById('selected-status').textContent=row.error||statusText(row);
    root.document.getElementById('preview-link').hidden=true;
    root.document.getElementById('atlas-link').hidden=true;
    root.document.getElementById('stage-placeholder').hidden=row.status==='ready';
    stageContext.clearRect(0,0,stage.width,stage.height);delete stage.dataset.frame;
    sheetContext.clearRect(0,0,sheet.width,sheet.height);
    updateDirections();
    if(row.status!=='ready')return;
    try{
      const image=await loadImage(`assets/office/${row.slug}/${row.data.image}?v=2.1.0`);
      if(token!==detailToken)return;
      detailImage=image;paint();paintAllFrames();showLinks(row);
    }catch(error){
      if(token===detailToken){root.document.getElementById('selected-status').textContent=error.message||String(error);root.document.getElementById('stage-placeholder').hidden=false;}
    }
  }

  function frameIds(){return selected?.data?.animations?.[mode]?.[direction]||[];}
  function paint(){
    if(!selected?.data||!detailImage)return;
    const ids=frameIds();if(!ids.length)return;
    const frameIndex=Math.floor(elapsed/(selected.data.animations[mode].frameMs||500))%ids.length;
    const frame=selected.data.frames[ids[frameIndex]],maxHeight=Math.max(...ids.map(index=>selected.data.frames[index].sh));
    const scale=(mode==='seated'?245:300)/maxHeight;
    stageContext.clearRect(0,0,stage.width,stage.height);
    stageContext.fillStyle='#d8e3d1';stageContext.beginPath();stageContext.ellipse(240,338,42,12,0,0,Math.PI*2);stageContext.fill();
    stageContext.drawImage(detailImage,frame.sx,frame.sy,frame.sw,frame.sh,240-frame.anchorX*scale,338-frame.sh*scale,frame.sw*scale,frame.sh*scale);
    stage.dataset.frame=String(ids[frameIndex]);
  }

  function paintAllFrames(){
    if(!selected?.data||!detailImage)return;
    const ctx=sheetContext,data=selected.data;
    ctx.clearRect(0,0,sheet.width,sheet.height);
    const labels=['行走 ↙','行走 ↘','行走 ↖','行走 ↗','坐姿','喝水'];
    for(let row=0;row<6;row++){
      const top=row*182,maxHeight=Math.max(...data.frames.slice(row*4,row*4+4).map(frame=>frame.sh));
      ctx.fillStyle=row%2?'#f2f7ef':'#fbfdf9';ctx.fillRect(0,top,960,182);
      ctx.fillStyle='#55715c';ctx.font='15px Microsoft YaHei';ctx.textAlign='left';ctx.fillText(labels[row],12,25+top);
      for(let col=0;col<4;col++){
        const index=row*4+col,frame=data.frames[index],center=120+col*240,baseline=top+164,scale=127/maxHeight;
        ctx.fillStyle='#d8e3d1';ctx.beginPath();ctx.ellipse(center,baseline,22,6,0,0,Math.PI*2);ctx.fill();
        ctx.drawImage(detailImage,frame.sx,frame.sy,frame.sw,frame.sh,center-frame.anchorX*scale,baseline-frame.sh*scale,frame.sw*scale,frame.sh*scale);
        ctx.fillStyle='#7f8e7e';ctx.font='12px Microsoft YaHei';ctx.textAlign='right';ctx.fillText(String(index+1).padStart(2,'0'),center+106,top+25);
      }
    }
  }

  function tick(now){
    if(lastTick&&!paused&&!root.document.hidden)elapsed+=Math.min(100,now-lastTick);
    lastTick=now;paint();root.requestAnimationFrame(tick);
  }

  function setupControls(){
    root.document.getElementById('character-search').addEventListener('input',updateVisibility);
    for(const button of root.document.querySelectorAll('[data-filter]'))button.addEventListener('click',()=>{
      filter=button.dataset.filter;
      for(const item of root.document.querySelectorAll('[data-filter]'))item.setAttribute('aria-pressed',String(item===button));
      updateVisibility();
    });
    for(const button of root.document.querySelectorAll('[data-mode]'))button.addEventListener('click',()=>{mode=button.dataset.mode;elapsed=0;updateDirections();paint();});
    for(const button of root.document.querySelectorAll('[data-direction]'))button.addEventListener('click',()=>{direction=button.dataset.direction;elapsed=0;updateDirections();paint();});
    const pause=root.document.getElementById('pause-button');
    const syncPause=()=>{pause.setAttribute('aria-pressed',String(paused));pause.textContent=paused?'继续':'暂停';};
    pause.addEventListener('click',()=>{paused=!paused;syncPause();});syncPause();
    root.document.getElementById('step-button').addEventListener('click',()=>{paused=true;syncPause();elapsed+=(selected?.data?.animations?.[mode]?.frameMs||155);paint();});
  }

  if(!rows.length){
    root.document.getElementById('selected-name').textContent='角色目录未加载';
    root.document.getElementById('selected-status').textContent='请检查 office-characters.js。';
    return;
  }
  buildCards();setupControls();select(rows[0]);
  let next=0;
  async function worker(){while(next<rows.length)await scan(rows[next++]);}
  Promise.all(Array.from({length:4},worker)).then(()=>{
    root.document.getElementById('progress-text').textContent=`检查完成 · ${rows.filter(row=>row.status==='ready').length} / ${rows.length} 张图集正常`;
  });
  root.requestAnimationFrame(tick);
  root.OfficeCharacterTest={rows,select};
})(window);
