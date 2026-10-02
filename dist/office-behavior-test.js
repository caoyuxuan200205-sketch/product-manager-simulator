(function(root){
  'use strict';
  if(!root.officePreview||!root.OfficePreviewStage||!root.OfficeActor?.previewTest)return;
  const catalog=root.OfficePreviewStage.characters(),byId=new Map(catalog.map(person=>[String(person.id),person]));
  const panel=root.document.createElement('aside');panel.id='behavior-test-panel';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','办公室行为测试面板');
  panel.innerHTML=`<header><div><small>OFFICE / BEHAVIOR QA</small><h2>行为测试面板</h2><p>仅在 MVP 预览中使用，不写入存档。</p></div><button type="button" data-test="close" aria-label="关闭行为测试面板">×</button></header>
    <div class="behavior-test-body">
      <section><h3>选择测试人物</h3><p>从已接入图集中选 A、B。测试时自动安排到 3F 的 A04、B04 工位。</p>
        <label>A <select id="test-person-a" aria-label="人物 A"></select></label>
        <label>B <select id="test-person-b" aria-label="人物 B"></select></label>
        <button type="button" class="primary" data-test="stage">安排两人并就绪</button></section>
      <section><h3>单人活动</h3><p>对象可以选 A、B 或玩家；命令走游戏原有的活动路径。</p>
        <label>对象 <select id="test-single-target"><option value="a">人物 A</option><option value="b">人物 B</option><option value="player">玩家</option></select></label>
        <button type="button" data-single="commute">重放上班入场（1F → 工位）</button>
        <div class="test-buttons"><button type="button" data-single="water">接水</button><button type="button" data-single="eat">去 2F 吃饭</button><button type="button" data-single="meeting">开会</button><button type="button" data-single="lounge">休息</button><button type="button" data-single="printer">打印</button><button type="button" data-single="reception">前台</button><button type="button" data-single="mensRoom">男洗手间</button><button type="button" data-single="womensRoom">女洗手间</button><button type="button" data-single="stroll">闲逛</button><button type="button" data-single="return">回工位</button><button type="button" data-single="pause">暂停 / 继续</button></div></section>
      <section><h3>两位 NPC 的互动</h3><p>指定 A 与 B，完整播放多回合剧本；可以固定编号逐条检查。</p>
        <label>剧本 <select id="test-pair-script" aria-label="双人互动剧本"><option value="random">随机</option></select></label>
        <div class="test-buttons"><button type="button" data-pair="chat">闲聊</button><button type="button" data-pair="guide">指导</button><button type="button" data-pair="drink">一起喝水</button><button type="button" data-pair="argue">发生争论</button><button type="button" data-pair="fight">激烈吵架</button><button type="button" data-pair="romance">情感对话</button><button type="button" data-pair="affair">情感纠纷</button><button type="button" data-pair="hallway">走廊偶遇</button></div></section>
      <section><h3>现场事件</h3><div class="test-buttons"><button type="button" data-event="complaint">B 排队抱怨</button><button type="button" data-event="queue">A、B 排队争执</button><button type="button" data-event="mumble">A 工作碎碎念</button></div><p>排队事件会临时安排两位同事排在前面，结束后可点“全体回工位”。</p></section>
      <section><h3>玩家与 B 互动</h3><p>亲密互动和指导仅限实习生，“请教”仅限同事。预览会临时补足条件并清除当日冷却，以便复测。</p>
        <div class="test-buttons"><button type="button" data-player="greet">打招呼</button><button type="button" data-player="chat">聊天</button><button type="button" data-player="advice">请教</button><button type="button" data-player="drink">邀请喝水</button><button type="button" data-player="guide">一对一指导</button><button type="button" data-player="holdHands">牵手</button><button type="button" data-player="hug">拥抱</button><button type="button" data-player="kiss">亲吻</button></div></section>
      <section><h3>全体与重置</h3><div class="test-buttons"><button type="button" data-all="water">全体接水</button><button type="button" data-all="eat">全体吃饭</button><button type="button" data-all="stroll">全体闲逛</button><button type="button" data-all="return">全体回工位</button><button type="button" data-test="reset">重置预览</button></div></section>
      <section class="test-output"><h3>运行状态</h3><p id="behavior-test-message" role="status" aria-live="polite">请选择两位人物，或使用默认的赵启航与钟子昂。</p><pre id="behavior-test-state"></pre><a href="office-character-test.html">查看全员 24 帧测试台 ↗</a></section>
    </div>`;
  root.document.body.append(panel);
  const selectA=panel.querySelector('#test-person-a'),selectB=panel.querySelector('#test-person-b');
  for(const person of catalog){
    const label=`#${person.id} ${person.name}`;
    selectA.add(new Option(label,String(person.id)));selectB.add(new Option(label,String(person.id)));
  }
  selectA.value='85';selectB.value='119';
  let stagedIds=null,stagedRefs=null,busy=false;
  const test=root.OfficeActor.previewTest;
  const scriptCounts=test.scripts(),scriptSelect=panel.querySelector('#test-pair-script');
  for(let index=1;index<=Math.max(...Object.values(scriptCounts));index++)scriptSelect.add(new Option(`第 ${index} 套`,String(index)));
  const name=id=>byId.get(String(id))?.name||String(id);
  const sleep=ms=>new Promise(resolve=>root.setTimeout(resolve,ms));
  function message(text,isError=false){const el=panel.querySelector('#behavior-test-message');el.textContent=text;el.classList.toggle('error',isError);}
  function toggle(force){const open=force??panel.hidden;panel.hidden=!open;if(open){refresh();panel.querySelector('header button').focus();}}
  async function waitReady(refs){
    for(let attempt=0;attempt<120;attempt++){
      const snapshots=root.OfficeActor.snapshots();
      if(refs.every(ref=>snapshots.some(actor=>actor.ref===ref&&actor.ready)))return;
      await sleep(100);
    }
    throw Error('人物素材加载超时，请检查图集文件');
  }
  async function stage(){
    const ids=[selectA.value,selectB.value];if(ids[0]===ids[1])throw Error('请选择两位不同的人物');
    const actors=root.OfficeActor.snapshots();
    if(stagedIds?.every((value,index)=>value===ids[index])&&stagedRefs?.every((ref,index)=>actors.some(actor=>actor.ref===ref&&actor.ready)&&root.Office.locate(root.state.career,ref)==='3:'+['A04','B04'][index]))return stagedRefs;
    message(`正在安排 ${name(ids[0])} 与 ${name(ids[1])}…`);
    stagedRefs=root.OfficePreviewStage.pair(...ids);stagedIds=ids;
    await waitReady(stagedRefs);test.prepare(stagedRefs);
    message(`${name(ids[0])} 与 ${name(ids[1])} 已在 3F 就绪。`);refresh();return stagedRefs;
  }
  async function run(label,callback){
    if(busy)return;busy=true;panel.classList.add('is-busy');
    for(const select of panel.querySelectorAll('select'))select.disabled=true;
    try{const result=await callback();message(`${label}：已触发${typeof result==='string'?' · '+result:''}`);refresh();}
    catch(error){message(`${label}：${error.message||error}`,true);refresh();}
    finally{busy=false;panel.classList.remove('is-busy');for(const select of panel.querySelectorAll('select'))select.disabled=false;}
  }
  function refresh(){
    if(panel.hidden)return;
    const rows=root.OfficeActor.snapshots(),refs=stagedRefs||[],status=test.status();
    const lines=refs.map((ref,index)=>{
      const actor=rows.find(row=>row.ref===ref);
      return `${index?'B':'A'} ${actor?.name||name(stagedIds?.[index])}: ${actor?.status||'尚未安排'}${actor?.paused?'（暂停）':''}`;
    });
    if(status.ambient.length)lines.push('NPC 互动：'+status.ambient.map(item=>`${rows.find(row=>row.ref===item.a)?.name||item.a} ↔ ${rows.find(row=>row.ref===item.b)?.name||item.b} · ${item.cls||item.kind} · ${item.state}${item.rounds?` · 第 ${item.round}/${item.rounds} 回合`:''}`).join('；'));
    if(status.queue.length)lines.push('排队争执：'+status.queue.map(item=>`第 ${item.round+1} 回合`).join('；'));
    if(status.complaints.length)lines.push('排队抱怨：'+status.complaints.map(item=>item.text).join('；'));
    if(status.mumble)lines.push('工作碎碎念：'+status.mumble.text);
    if(status.player)lines.push('玩家互动：'+status.player.kind+' · '+status.player.state);
    panel.querySelector('#behavior-test-state').textContent=lines.join('\n')||'暂无活动';
  }
  panel.addEventListener('click',event=>{
    const target=event.target.closest('button');if(!target||busy)return;
    if(target.dataset.test==='close'){toggle(false);return;}
    if(target.dataset.test==='reset'){root.location.reload();return;}
    if(target.dataset.test==='stage'){run('安排测试人物',stage);return;}
    if(target.dataset.single)run('单人活动',async()=>{
      const refs=await stage(),who=panel.querySelector('#test-single-target').value;
      return test.command(who==='player'?'player':refs[who==='a'?0:1],target.dataset.single);
    });
    if(target.dataset.pair)run('双人互动',async()=>{
      const kind=target.dataset.pair,selected=scriptSelect.value,index=selected==='random'?null:Number(selected)-1;
      if(index!==null&&index>=scriptCounts[kind])throw Error(`${target.textContent}共有 ${scriptCounts[kind]} 套剧本，请选择 1–${scriptCounts[kind]} 或随机`);
      const refs=await stage();return test.pair(refs[0],refs[1],kind,index);
    });
    if(target.dataset.event==='queue')run('排队争执',async()=>{const refs=await stage();return test.queue(refs[0],refs[1]);});
    if(target.dataset.event==='complaint')run('排队抱怨',async()=>{const refs=await stage();return test.complaint(refs[0],refs[1]);});
    if(target.dataset.event==='mumble')run('工作碎碎念',async()=>{const refs=await stage();return test.mumble(refs[0]);});
    if(target.dataset.player)run('玩家互动',async()=>{const refs=await stage();return test.player(refs[1],target.dataset.player);});
    if(target.dataset.all)run('全体活动',()=>{root.OfficeActor.action('dev-'+target.dataset.all);return '命令已发送';});
  });
  for(const select of [selectA,selectB])select.addEventListener('change',()=>{stagedIds=null;stagedRefs=null;message('人物已更换，下一条命令会先安排测试工位。');refresh();});
  root.setInterval(refresh,500);
  root.OfficeBehaviorTest={toggle,stage,selected:()=>({ids:[selectA.value,selectB.value],refs:stagedRefs})};
  if(new URLSearchParams(root.location.search).has('behavior'))toggle(true);
})(window);
