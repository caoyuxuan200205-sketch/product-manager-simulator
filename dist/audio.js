/* 产品经理模拟器 · 背景音乐控制器
   - 封面页 / 加载页 / 建档页：轻快阳光的《Feeling Happy》（原声木吉他、轻松愉悦开启新征程）
   - 2.5D 办公楼层 / 任务 / 项目工位：轻松日常 Lo-Fi《Serene View》（耐听舒适、低干扰专注）
   - 双音轨交叉淡入淡出（Cross-fade），全局记忆静音状态，遵守浏览器手势解锁策略。 */
(function(root){
  'use strict';
  if(root.BGM)return;

  const TRACKS={
    title:'assets/audio/feeling-happy.mp3',
    office:'assets/audio/serene-view.mp3'
  };
  const STORE='pm-simulator-music-v1';
  const clampVolume=value=>Math.min(1,Math.max(0,Number(value)||0));
  const readVolume=(key,fallback)=>{try{const value=localStorage.getItem(key);return value!==null&&Number.isFinite(Number(value))?clampVolume(value):fallback;}catch{return fallback;}};
  let musicVolume=readVolume(STORE+'-volume',.30);

  let titleEl=null,officeEl=null;
  let titleTimer=null,officeTimer=null;
  let muted=false,blocked=false;
  let duckLevel=0,duckTimer=null;
  let currentPage='loading',activeTrack='title';

  try{muted=localStorage.getItem(STORE)==='muted';}catch{}

  function createAudio(src){
    const a=new Audio(src);
    a.loop=true;
    a.preload='auto';
    a.volume=0;
    a.addEventListener('error',()=>{});
    return a;
  }

  function getAudio(track){
    if(track==='title'){
      if(!titleEl)titleEl=createAudio(TRACKS.title);
      return titleEl;
    }
    if(!officeEl)officeEl=createAudio(TRACKS.office);
    return officeEl;
  }

  function persist(){
    try{localStorage.setItem(STORE,muted?'muted':'playing');}catch{}
  }

  function fadeTo(track,targetVol,callback){
    const a=getAudio(track);
    const isTitle=track==='title';
    if(isTitle){clearInterval(titleTimer);titleTimer=null;}
    else{clearInterval(officeTimer);officeTimer=null;}

    if(targetVol>0&&a.paused){
      const p=a.play();
      if(p&&p.then){
        p.catch(()=>{blocked=true;});
      }
    }

    const timer=setInterval(()=>{
      const current=a.volume;
      const diff=targetVol-current;
      const step=Math.max(0.015,Math.abs(diff)/16);
      if(Math.abs(diff)<=step){
        a.volume=targetVol;
        if(isTitle){clearInterval(titleTimer);titleTimer=null;}
        else{clearInterval(officeTimer);officeTimer=null;}
        if(targetVol===0&&!a.paused){a.pause();}
        if(callback)callback();
      }else{
        a.volume=Math.min(1,Math.max(0,current+Math.sign(diff)*step));
      }
    },40);

    if(isTitle)titleTimer=timer;else officeTimer=timer;
  }

  function resolveTrack(page){
    return (page==='loading'||page==='title'||page==='setup')?'title':'office';
  }

  function applyState(){
    const target=resolveTrack(currentPage);
    activeTrack=target;
    const otherTrack=target==='title'?'office':'title';

    if(muted){
      fadeTo('title',0);
      fadeTo('office',0);
    }else{
      fadeTo(target,duckLevel>0?Math.min(duckLevel,musicVolume):musicVolume);
      fadeTo(otherTrack,0);
    }
    paint();
  }

  // 临时压低背景音乐（厂标音效等场景），到期后自动恢复。
  function duck(level=0.06,ms=3000){
    duckLevel=level;
    applyState();
    clearTimeout(duckTimer);
    duckTimer=setTimeout(()=>{duckLevel=0;applyState();},ms);
  }

  function sync(page){
    currentPage=page||currentPage;
    applyState();
  }

  function toggle(){
    muted=!muted;
    persist();
    applyState();
    return muted;
  }

  function paint(){
    for(const btn of document.querySelectorAll('[data-music-toggle],[data-action="toggle-music"]')){
      btn.setAttribute('aria-pressed',String(!muted));
      const label=muted?'开启背景音乐':'关闭背景音乐';
      btn.setAttribute('aria-label',label);
      btn.title=label;
      btn.dataset.muted=muted?'1':'0';
      const text=btn.querySelector('span');
      if(text){
        text.textContent=muted?(btn.dataset.labelOff||'静音'):(btn.dataset.labelOn||'音乐');
      }
    }
  }

  // 浏览器首次用户交互解锁
  const unlock=()=>{
    if(muted)return;
    const currentAudio=getAudio(activeTrack);
    if(currentAudio&&currentAudio.paused){
      applyState();
    }
  };

  document.addEventListener('pointerdown',unlock);
  document.addEventListener('keydown',unlock);

  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      if(titleEl&&!titleEl.paused)titleEl.pause();
      if(officeEl&&!officeEl.paused)officeEl.pause();
    }else if(!muted){
      applyState();
    }
  });

  root.addEventListener('pagehide',()=>{
    if(titleEl&&!titleEl.paused)titleEl.pause();
    if(officeEl&&!officeEl.paused)officeEl.pause();
  });

  root.BGM={
    sync,
    toggle,
    paint,
    duck,
    setVolume(value){musicVolume=clampVolume(value);try{localStorage.setItem(STORE+'-volume',String(musicVolume));}catch{}applyState();},
    setMuted(value){if(!!value!==muted)toggle();},
    get volume(){return musicVolume;},
    get muted(){return muted;},
    get playing(){
      return (titleEl&&!titleEl.paused)||(officeEl&&!officeEl.paused);
    },
    get audible(){
      const tAud=titleEl&&!titleEl.paused&&!titleEl.muted&&titleEl.volume>0;
      const oAud=officeEl&&!officeEl.paused&&!officeEl.muted&&officeEl.volume>0;
      return !!(tAud||oAud);
    },
    get currentTrack(){return activeTrack;},
    get currentTime(){
      const a=getAudio(activeTrack);
      return a?a.currentTime:0;
    },
    get blocked(){return blocked;},
    get tracks(){return TRACKS;}
  };

  /* ---------------- SFX 音效系统 ---------------- */
  const SFX_FILES={
    'btn-click':'assets/audio/sfx/tap.mp3',
    'tap':'assets/audio/sfx/tap.mp3',
    'success':'assets/audio/sfx/success.mp3',
    'error':'assets/audio/sfx/error.mp3',
    'sparkle':'assets/audio/sfx/sparkle.mp3',
    'pop':'assets/audio/sfx/pop.mp3',
    'warning':'assets/audio/sfx/warning.mp3',
    'accept':'assets/audio/sfx/accept.mp3',
    'win-bell':'assets/audio/sfx/win-bell.mp3',
    'brand-reveal':'assets/sfx/transition-riser-01.mp3'
  };
  const STORE_SFX='pm-simulator-sfx-v1';
  let sfxMuted=false;
  let sfxVolume=readVolume(STORE_SFX+'-volume',1),sfxMaster=null;
  try{sfxMuted=localStorage.getItem(STORE_SFX)==='muted';}catch{}

  let audioCtx=null;
  const bufferCache=new Map();
  const lastPlayed=new Map();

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

  async function loadBuffer(name){
    const src=SFX_FILES[name];
    if(!src||bufferCache.has(name))return bufferCache.get(name);
    try{
      const ctx=getAudioContext();
      if(!ctx)return null;
      const res=await fetch(src);
      const ab=await res.arrayBuffer();
      const buf=await ctx.decodeAudioData(ab);
      bufferCache.set(name,buf);
      return buf;
    }catch{
      return null;
    }
  }

  function playSFX(name,vol=0.32){
    if(sfxMuted||!sfxVolume||!SFX_FILES[name])return;
    const now=performance.now();
    const last=lastPlayed.get(name)||0;
    if(now-last<45)return; // 45ms 节流防连点爆音
    lastPlayed.set(name,now);

    const ctx=getAudioContext();
    if(ctx&&ctx.state!=='suspended'&&bufferCache.has(name)){
      try{
        const src=ctx.createBufferSource();
        const gain=ctx.createGain();
        src.buffer=bufferCache.get(name);
        gain.gain.value=vol;
        if(!sfxMaster){sfxMaster=ctx.createGain();sfxMaster.connect(ctx.destination);}
        sfxMaster.gain.value=sfxVolume;
        src.connect(gain).connect(sfxMaster);
        src.start(0);
        return;
      }catch{}
    }
    // WebAudio 异步预载未就绪或降级模式：复用已预载的 <audio> 元素，避免临时 new Audio 的取流+解码延迟
    if(ctx&&!bufferCache.has(name))loadBuffer(name);
    try{
      const a=primeAudio(name);
      if(a.readyState<3)a.load();
      a.currentTime=0;a.dataset.baseVolume=vol;a.volume=clampVolume(vol*sfxVolume);
      const p=a.play();if(p&&p.catch)p.catch(()=>{});
    }catch{}
  }

  // 常驻 <audio> 元素池：预载后 play() 即时出声，作为 WebAudio 未就绪时的兜底。
  const audioEls=new Map();
  function primeAudio(name){
    const src=SFX_FILES[name];
    let el=audioEls.get(name);
    if(!el){el=new Audio(src);el.preload='auto';audioEls.set(name,el);}
    return el;
  }

  function toggleSFX(){
    sfxMuted=!sfxMuted;
    applySFXVolume();
    try{localStorage.setItem(STORE_SFX,sfxMuted?'muted':'playing');}catch{}
    paintSFX();
    return sfxMuted;
  }

  function applySFXVolume(){
    if(sfxMaster)sfxMaster.gain.value=sfxMuted?0:sfxVolume;
    for(const el of audioEls.values())el.volume=sfxMuted?0:clampVolume(Number(el.dataset.baseVolume||.32)*sfxVolume);
  }

  function paintSFX(){
    for(const btn of document.querySelectorAll('[data-sfx-toggle],[data-action="toggle-sfx"]')){
      btn.setAttribute('aria-pressed',String(!sfxMuted));
      const label=sfxMuted?'开启音效':'关闭音效';
      btn.setAttribute('aria-label',label);
      btn.title=label;
      btn.dataset.muted=sfxMuted?'1':'0';
      const text=btn.querySelector('span');
      if(text){
        text.textContent=sfxMuted?(btn.dataset.labelOff||'静音'):(btn.dataset.labelOn||'音效');
      }
    }
  }

  // 全局交互点击音效委托（主按钮与次要按钮/页签统一使用轻触音 tap.mp3）
  document.addEventListener('click',e=>{
    const el=e.target.closest('button, [data-action], .nav, [role="button"], [role="tab"], .task-card, .desk-message-card, .company-card, .recruit-flip-card');
    if(!el||el.disabled||el.getAttribute('aria-disabled')==='true')return;
    if(el.dataset.sfx){
      root.SFX?.play(el.dataset.sfx);
      return;
    }
    const a=el.dataset.action;
    if(a==='toggle-music'||a==='toggle-sfx'||el.hasAttribute('data-music-toggle')||el.hasAttribute('data-sfx-toggle'))return;

    root.SFX?.play('tap');
  },true);

  // 预解码常用交互音效
  ['tap','pop'].forEach(name=>setTimeout(()=>loadBuffer(name),100));

  root.SFX={
    play:playSFX,
    toggle:toggleSFX,
    setMuted(value){if(!!value!==sfxMuted)toggleSFX();},
    setVolume(value){sfxVolume=clampVolume(value);try{localStorage.setItem(STORE_SFX+'-volume',String(sfxVolume));}catch{}applySFXVolume();},
    get volume(){return sfxVolume;},
    paint:paintSFX,
    preload:function(name){loadBuffer(name);primeAudio(name).load();},
    get muted(){return sfxMuted;},
    get manifest(){return SFX_FILES;},
    get tracks(){return SFX_FILES;},
    get hasWebAudio(){return !!(root.AudioContext||root.webkitAudioContext);}
  };
})(window);
