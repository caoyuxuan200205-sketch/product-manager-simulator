/* 产品经理模拟器 · 来电人物对话语音（TTS）
   - 使用「那艺娜音色」批量合成的同事/领导台词，随来电弹窗播放。
   - 资源为静态预生成文件，路径清单同步给预加载脚本（build-game-assets.py）。
   - 播放策略：WebAudio 解码缓存优先，未就绪时降级到常驻 <audio> 元素；
     受来电开关 s.sound 与页面可见性控制，关闭/切换时立即停止。 */
(function(root){
  'use strict';
  const VOICE_MAP={
    'deadline':['assets/audio/voice/call-deadline-line.mp3','assets/audio/voice/call-deadline-opt1.mp3','assets/audio/voice/call-deadline-opt2.mp3','assets/audio/voice/call-deadline-opt3.mp3'],
    'resources':['assets/audio/voice/call-resources-line.mp3','assets/audio/voice/call-resources-opt1.mp3','assets/audio/voice/call-resources-opt2.mp3','assets/audio/voice/call-resources-opt3.mp3'],
    'comparison':['assets/audio/voice/call-comparison-line.mp3','assets/audio/voice/call-comparison-opt1.mp3','assets/audio/voice/call-comparison-opt2.mp3','assets/audio/voice/call-comparison-opt3.mp3'],
    'denial':['assets/audio/voice/call-denial-line.mp3','assets/audio/voice/call-denial-opt1.mp3','assets/audio/voice/call-denial-opt2.mp3','assets/audio/voice/call-denial-opt3.mp3'],
    'public':['assets/audio/voice/call-public-line.mp3','assets/audio/voice/call-public-opt1.mp3','assets/audio/voice/call-public-opt2.mp3','assets/audio/voice/call-public-opt3.mp3'],
    'blame':['assets/audio/voice/call-blame-line.mp3','assets/audio/voice/call-blame-opt1.mp3','assets/audio/voice/call-blame-opt2.mp3','assets/audio/voice/call-blame-opt3.mp3'],
    'promotion':['assets/audio/voice/call-promotion-line.mp3','assets/audio/voice/call-promotion-opt1.mp3','assets/audio/voice/call-promotion-opt2.mp3','assets/audio/voice/call-promotion-opt3.mp3'],
    'late':['assets/audio/voice/call-late-line.mp3','assets/audio/voice/call-late-opt1.mp3','assets/audio/voice/call-late-opt2.mp3','assets/audio/voice/call-late-opt3.mp3'],
    'offer-approval':['assets/audio/voice/call-offer-approval-line.mp3','assets/audio/voice/call-offer-approval-opt1.mp3','assets/audio/voice/call-offer-approval-opt2.mp3','assets/audio/voice/call-offer-approval-opt3.mp3'],
    'background-check':['assets/audio/voice/call-background-check-line.mp3','assets/audio/voice/call-background-check-opt1.mp3','assets/audio/voice/call-background-check-opt2.mp3','assets/audio/voice/call-background-check-opt3.mp3'],
    'headcount-freeze':['assets/audio/voice/call-headcount-freeze-line.mp3','assets/audio/voice/call-headcount-freeze-opt1.mp3','assets/audio/voice/call-headcount-freeze-opt2.mp3','assets/audio/voice/call-headcount-freeze-opt3.mp3'],
    'intern-blocked':['assets/audio/voice/call-intern-blocked-line.mp3','assets/audio/voice/call-intern-blocked-opt1.mp3','assets/audio/voice/call-intern-blocked-opt2.mp3','assets/audio/voice/call-intern-blocked-opt3.mp3'],
    'intern-credit':['assets/audio/voice/call-intern-credit-line.mp3','assets/audio/voice/call-intern-credit-opt1.mp3','assets/audio/voice/call-intern-credit-opt2.mp3','assets/audio/voice/call-intern-credit-opt3.mp3'],
    'intern-burnout':['assets/audio/voice/call-intern-burnout-line.mp3','assets/audio/voice/call-intern-burnout-opt1.mp3','assets/audio/voice/call-intern-burnout-opt2.mp3','assets/audio/voice/call-intern-burnout-opt3.mp3'],
    'dev-ambiguity':['assets/audio/voice/call-dev-ambiguity-line.mp3','assets/audio/voice/call-dev-ambiguity-opt1.mp3','assets/audio/voice/call-dev-ambiguity-opt2.mp3','assets/audio/voice/call-dev-ambiguity-opt3.mp3'],
    'dev-dependency':['assets/audio/voice/call-dev-dependency-line.mp3','assets/audio/voice/call-dev-dependency-opt1.mp3','assets/audio/voice/call-dev-dependency-opt2.mp3','assets/audio/voice/call-dev-dependency-opt3.mp3'],
    'dev-review':['assets/audio/voice/call-dev-review-line.mp3','assets/audio/voice/call-dev-review-opt1.mp3','assets/audio/voice/call-dev-review-opt2.mp3','assets/audio/voice/call-dev-review-opt3.mp3'],
    'ops-conversion':['assets/audio/voice/call-ops-conversion-line.mp3','assets/audio/voice/call-ops-conversion-opt1.mp3','assets/audio/voice/call-ops-conversion-opt2.mp3','assets/audio/voice/call-ops-conversion-opt3.mp3'],
    'ops-payment':['assets/audio/voice/call-ops-payment-line.mp3','assets/audio/voice/call-ops-payment-opt1.mp3','assets/audio/voice/call-ops-payment-opt2.mp3','assets/audio/voice/call-ops-payment-opt3.mp3'],
    'ops-promotion':['assets/audio/voice/call-ops-promotion-line.mp3','assets/audio/voice/call-ops-promotion-opt1.mp3','assets/audio/voice/call-ops-promotion-opt2.mp3','assets/audio/voice/call-ops-promotion-opt3.mp3'],
    'weekly-review':['assets/audio/voice/call-weekly-review-line.mp3','assets/audio/voice/call-weekly-review-opt1.mp3','assets/audio/voice/call-weekly-review-opt2.mp3','assets/audio/voice/call-weekly-review-opt3.mp3'],
    'good-intern':['assets/audio/voice/call-good-intern-line.mp3','assets/audio/voice/call-good-intern-opt1.mp3','assets/audio/voice/call-good-intern-opt2.mp3','assets/audio/voice/call-good-intern-opt3.mp3'],
    'good-user':['assets/audio/voice/call-good-user-line.mp3','assets/audio/voice/call-good-user-opt1.mp3','assets/audio/voice/call-good-user-opt2.mp3','assets/audio/voice/call-good-user-opt3.mp3'],
    'good-reuse':['assets/audio/voice/call-good-reuse-line.mp3','assets/audio/voice/call-good-reuse-opt1.mp3','assets/audio/voice/call-good-reuse-opt2.mp3','assets/audio/voice/call-good-reuse-opt3.mp3'],
    'good-shield':['assets/audio/voice/call-good-shield-line.mp3','assets/audio/voice/call-good-shield-opt1.mp3','assets/audio/voice/call-good-shield-opt2.mp3','assets/audio/voice/call-good-shield-opt3.mp3'],
    'good-budget':['assets/audio/voice/call-good-budget-line.mp3','assets/audio/voice/call-good-budget-opt1.mp3','assets/audio/voice/call-good-budget-opt2.mp3','assets/audio/voice/call-good-budget-opt3.mp3'],
    'good-team':['assets/audio/voice/call-good-team-line.mp3','assets/audio/voice/call-good-team-opt1.mp3','assets/audio/voice/call-good-team-opt2.mp3','assets/audio/voice/call-good-team-opt3.mp3']
  };
  const AUDIO_VOLUME=1.0;

  let audioCtx=null;
  const bufferCache=new Map();
  const audioEls=new Map();
  let activeSource=null,activeKey=null;

  function getAudioContext(){
    if(!audioCtx){
      const AC=root.AudioContext||root.webkitAudioContext;
      if(AC)audioCtx=new AC();
    }
    if(audioCtx&&audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
    return audioCtx;
  }

  function soundsEnabled(){
    const c=root.state?.career;
    const s=c&&root.LeadershipCalls?.ensure?.(c);
    return !!s?.sound;
  }

  function primeAudio(src){
    let el=audioEls.get(src);
    if(!el){el=new Audio(src);el.preload='auto';audioEls.set(src,el);}
    return el;
  }

  async function loadBuffer(src){
    if(bufferCache.has(src))return bufferCache.get(src);
    try{
      const ctx=getAudioContext();
      if(!ctx)return null;
      const res=await fetch(src);
      const ab=await res.arrayBuffer();
      const buf=await ctx.decodeAudioData(ab);
      bufferCache.set(src,buf);
      return buf;
    }catch{
      return null;
    }
  }

  function stop(){
    if(activeSource){
      try{activeSource.stop();}catch{}
      activeSource=null;
    }
    activeKey=null;
    for(const el of audioEls.values()){
      el.pause();
      if(el.currentTime)el.currentTime=0;
    }
    root.BGM?.duck?.(0);
  }

  function playEl(src){
    try{
      const el=primeAudio(src);
      if(el.readyState<3)el.load();
      el.currentTime=0;
      el.dataset.baseVolume=String(AUDIO_VOLUME);
      el.volume=AUDIO_VOLUME;
      const p=el.play();
      if(p&&p.catch)p.catch(()=>{});
    }catch{}
  }

  // part: 'line' | 'opt1' | 'opt2' | 'opt3'
  function play(eventId,part){
    const list=VOICE_MAP[eventId];
    if(!list)return;
    const src=list[part==='line'?0:Number(String(part).replace('opt',''))-1];
    if(!src){return;}
    if(document.hidden)return;
    if(!soundsEnabled())return;
    if(src===activeKey&&activeSource!==null){return;}
    stop();
    // 压低背景音乐，台词播完（stop/播完）自动恢复
    root.BGM?.duck?.(0.06,20000);
    const ctx=getAudioContext();
    const cached=bufferCache.get(src);
    if(ctx&&cached){
      try{
        const source=ctx.createBufferSource();
        const gain=ctx.createGain();
        source.buffer=cached;
        gain.gain.value=AUDIO_VOLUME;
        source.connect(gain).connect(ctx.destination);
        source.onended=()=>{if(activeSource===source)activeSource=null;};
        source.start(0);
        activeSource=source;activeKey=src;
        return;
      }catch{}
    }
    playEl(src);
    activeKey=src;
    if(ctx&&!cached)loadBuffer(src);
  }

  function preload(eventId){
    const list=VOICE_MAP[eventId];
    if(!list)return;
    list.forEach(src=>{loadBuffer(src);primeAudio(src).load();});
  }

  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)stop();
  });
  root.addEventListener('pagehide',stop);
  document.addEventListener('pointerdown',()=>getAudioContext()?.resume().catch(()=>{}));

  root.CallVoice={
    play,
    stop,
    preload,
    has:eventId=>!!VOICE_MAP[eventId],
    get playing(){return activeKey;},
    get manifest(){return VOICE_MAP;}
  };
})(window);