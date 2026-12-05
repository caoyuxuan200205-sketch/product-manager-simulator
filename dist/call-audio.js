(function(root){
  'use strict';
  const RING_SRC='assets/audio/apple-reflection.m4a';
  let ringEl=null,loopTimer=null,mode=null,audioCtx=null,ringBuffer=null,activeSource=null;

  function getAudioContext(){
    if(!audioCtx){
      const AC=root.AudioContext||root.webkitAudioContext;
      if(AC)audioCtx=new AC();
    }
    if(audioCtx&&audioCtx.state==='suspended'){
      audioCtx.resume().catch(()=>{});
    }
    return audioCtx;
  }

  async function preload(){
    if(ringBuffer)return ringBuffer;
    const ctx=getAudioContext();
    if(!ctx)return null;
    try{
      const res=await fetch(RING_SRC);
      const ab=await res.arrayBuffer();
      ringBuffer=await ctx.decodeAudioData(ab);
      return ringBuffer;
    }catch{
      return null;
    }
  }

  function stop(){
    clearTimeout(loopTimer);
    loopTimer=null;
    mode=null;
    if(root.CallVoice)root.CallVoice.stop();
    if(activeSource){
      try{activeSource.stop();}catch{}
      activeSource=null;
    }
    if(ringEl){
      ringEl.pause();
      ringEl.currentTime=0;
    }
  }

  function playRing(){
    if(document.hidden){stop();return;}
    const ctx=getAudioContext();
    if(ctx&&ctx.state!=='suspended'&&ringBuffer){
      try{
        if(activeSource){try{activeSource.stop();}catch{}}
        const src=ctx.createBufferSource();
        const gain=ctx.createGain();
        src.buffer=ringBuffer;
        gain.gain.value=0.55;
        src.connect(gain).connect(ctx.destination);
        src.start(0);
        activeSource=src;
        const dur=ringBuffer.duration||5.06;
        loopTimer=setTimeout(()=>{
          if(mode==='ring')playRing();
        },Math.max(3200,(dur+0.4)*1000));
        return;
      }catch{}
    }

    if(!ringEl){
      ringEl=new Audio(RING_SRC);
      ringEl.preload='auto';
    }
    ringEl.volume=0.55;
    ringEl.currentTime=0;
    ringEl.play().catch(()=>{});
    if(!ringBuffer)preload();
    loopTimer=setTimeout(()=>{
      if(mode==='ring')playRing();
    },5400);
  }

  function note(f,offset,duration,volume){
    const ctx=getAudioContext();
    if(!ctx)return;
    const start=ctx.currentTime+offset;
    [1,2.002].forEach((ratio,i)=>{
      const o=ctx.createOscillator(),g=ctx.createGain();
      o.type='sine';o.frequency.value=f*ratio;
      g.gain.setValueAtTime(0,start);
      g.gain.linearRampToValueAtTime(volume*(i?.13:1),start+.012);
      g.gain.exponentialRampToValueAtTime(.0001,start+duration);
      o.connect(g).connect(ctx.destination);
      o.start(start);
      o.stop(start+duration+.02);
    });
  }

  function play(kind){
    stop();
    if(document.hidden)return;
    mode=kind;
    if(kind==='ring'){
      playRing();
    }else if(kind==='accept'){
      if(root.SFX)root.SFX.play('accept',0.4);
      else note(523.25,0,0.22,0.04);
    }else if(kind==='end'){
      if(root.SFX)root.SFX.play('pop',0.35);
      else note(329.63,0,0.20,0.035);
    }
  }

  document.addEventListener('pointerdown',()=>getAudioContext()?.resume().catch(()=>{}));
  root.addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)stop();
    else root.LeadershipCallsUI?.resumeAudio();
  });

  setTimeout(preload,120);

  root.CallAudio={
    play,
    stop,
    preload,
    get mode(){return mode;},
    get ringTrack(){return RING_SRC;},
    get bufferLoaded(){return !!ringBuffer;}
  };
})(window);
