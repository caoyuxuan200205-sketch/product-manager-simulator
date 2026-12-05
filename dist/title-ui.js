/* Title artwork and live controls are separate so saves and accessibility stay real. */
(function(root){
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon=(name)=>{
    const paths={play:'M8 4 25 15 8 26Z',plus:'M15 7v16M7 15h16',folder:'M3 10V5h9l3 4h12v17H3V10Zm0 3h24',edit:'m6 20 1-6L21 0l5 5-14 14-6 1Zm11-16 5 5M3 9v17h17v-8',check:'m5 15 6 6L26 6',music:'M12 25V6l12-2v15M12 25a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-6a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',volume:'M11 5L6 9H2v6h4l5 4V5Zm4.5 3.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14'};
    return `<svg class="title-icon title-icon-${name}" viewBox="0 0 30 30" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
  };
  const {frame,dockFrame}=root.GameChrome;
  const BACKDROPS=[
    'assets/title-real-cast-v1.webp',
    'assets/title-real-cast-v2.webp',
    'assets/title-real-cast-v3.webp',
    'assets/title-real-cast-v4.webp'
  ];
  // 图片每张 5 秒；前三个视频 10 秒，最后一个视频播完后切换。
  const VIDEOS=[
    'assets/title-video.mp4',
    'assets/title-video-2.mp4',
    'assets/title-video-3.mp4',
    'assets/title-video-4.mp4'
  ];
  const MEDIA=BACKDROPS.map(src=>({src,video:false})).concat(VIDEOS.map(src=>({src,video:true,untilEnded:src==='assets/title-video-4.mp4'})));
  const SLIDES=[5,3,7,1,6,2,8,4].map(number=>MEDIA[number-1]);
  const slideDuration=()=>SLIDES[activeIndex].untilEnded?null:SLIDES[activeIndex].video?10000:5000;
  const TRANSITION_MS=1650;
  let activeIndex=0;
  let carouselTimer=null;
  let cleanupTimer=null;
  let cancelVideoEnd=null;

  function prefersReducedMotion(){
    return !!(root.matchMedia&&root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function stopCarousel(){
    if(cancelVideoEnd){cancelVideoEnd();cancelVideoEnd=null;}
    if(carouselTimer){
      clearTimeout(carouselTimer);
      carouselTimer=null;
    }
    if(cleanupTimer){
      clearTimeout(cleanupTimer);
      cleanupTimer=null;
    }
    const stage=document.querySelector('.title-lobby .title-backdrop');
    stage?.classList.remove('is-transitioning');
    stage?.querySelectorAll('.is-leaving').forEach(img=>img.classList.remove('is-leaving'));
  }

  function applySlide(nextIdx,animate=true){
    const total=SLIDES.length;
    const target=((nextIdx%total)+total)%total;
    const prev=activeIndex;
    activeIndex=target;
    const stage=document.querySelector('.title-lobby .title-backdrop');
    if(!stage)return activeIndex;
    const slides=stage.querySelectorAll('.title-backdrop-slide');
    if(!slides.length)return activeIndex;
    if(cleanupTimer){
      clearTimeout(cleanupTimer);
      cleanupTimer=null;
    }
    const shouldAnimate=animate&&prev!==target&&!prefersReducedMotion();
    stage.dataset.backdropIndex=String(target);
    stage.classList.remove('is-transitioning');
    if(shouldAnimate){
      void stage.offsetWidth;
      stage.classList.add('is-transitioning');
    }
    slides.forEach((node,idx)=>{
      const isTarget=idx===target;
      const isPrev=shouldAnimate&&idx===prev;
      node.classList.toggle('is-active',isTarget);
      node.classList.toggle('is-entering',shouldAnimate&&isTarget);
      node.classList.toggle('is-leaving',isPrev);
      // 视频幻灯片：轮到它时静音自动播放；切走时等淡出结束再暂停。
      if(node.tagName==='VIDEO'){
        if(isTarget){
          if(SLIDES[idx].untilEnded&&prev!==target)node.currentTime=0;
          const p=node.play();if(p&&p.catch)p.catch(()=>{});
        }
      }
    });
    if(shouldAnimate){
      cleanupTimer=setTimeout(()=>{
        cleanupTimer=null;
        stage.classList.remove('is-transitioning');
        // Preserve the entering camera drift across transition cleanup.
        // Keep it running until the next slide instead of restarting at 1.65s.
        slides.forEach(img=>img.classList.remove('is-leaving'));
        // 淡出完成后暂停非当前视频，避免后台继续播放。
        slides.forEach(node=>{if(node.tagName==='VIDEO'&&!node.classList.contains('is-active'))node.pause();});
      },TRANSITION_MS);
    }
    return activeIndex;
  }

  function startCarousel(){
    stopCarousel();
    const stage=document.querySelector('.title-lobby .title-backdrop');
    if(!stage||document.hidden||(root.GameLoader&&!root.GameLoader.status.presented))return;
    const video=stage.querySelector('video.is-active');
    if(video&&!video.ended){const p=video.play();if(p&&p.catch)p.catch(()=>{});}
    scheduleNextSlide();
  }

  function scheduleNextSlide(){
    if(SLIDES[activeIndex].untilEnded){
      const video=document.querySelector('.title-lobby video.title-backdrop-slide.is-active');
      if(!video)return;
      const onEnded=()=>{
        if(document.hidden||!video.isConnected||!video.classList.contains('is-active'))return;
        cancelVideoEnd?.();cancelVideoEnd=null;
        applySlide(activeIndex+1,true);
        scheduleNextSlide();
      };
      video.addEventListener('ended',onEnded);
      cancelVideoEnd=()=>video.removeEventListener('ended',onEnded);
      if(video.ended)onEnded();
      return;
    }
    carouselTimer=setTimeout(()=>{
      carouselTimer=null;
      if(document.hidden)return;
      if(!document.querySelector('.title-lobby .title-backdrop')){
        stopCarousel();
        return;
      }
      applySlide(activeIndex+1,true);
      scheduleNextSlide();
    },slideDuration());
  }

  root.addEventListener('game-presented',()=>{
    if(!document.querySelector('.title-lobby .title-backdrop'))return;
    const video=document.querySelector('.title-lobby video.is-active');
    if(video)video.currentTime=0;
    startCarousel();
  });

  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      stopCarousel();
    }else if(document.querySelector('.title-lobby .title-backdrop')&&!carouselTimer){
      startCarousel();
    }
  });

  function contactChannels(forActivation=false){
    return `<div class="contact-content">
      <section class="audio-setting-row contact-channel"><h3>小红书</h3><p>${forActivation?'扫码私信，获取游戏激活码':'游戏动态与开发日常'}</p><div class="contact-qr"><img src="assets/contact-xiaohongshu.png" alt="小红书账号「新时代中国青年」二维码" width="805" height="805"></div><strong>新时代中国青年</strong><p class="contact-scan">使用小红书扫一扫</p></section>
      <section class="audio-setting-row contact-channel"><h3>联系客服</h3><p>${forActivation?'咨询购买与激活，获取游戏激活码':'问题反馈与合作交流'}</p><div class="contact-qr"><img src="assets/contact-support.png" alt="联系客服二维码，请使用微信扫码" width="1052" height="1064"></div><strong>${forActivation?'联系客服获取激活码':'期待你的反馈'}</strong><p class="contact-scan">使用微信扫一扫</p></section>
    </div>`;
  }
  root.TitleScreen={
    contactChannels,
    openContact(){
      const settingsInner=document.querySelector('#modal.audio-settings-dialog .save-dialog-inner');
      const settingsHeight=settingsInner?.offsetHeight;
      root.modal('','','',{cls:'save-load-dialog audio-settings-dialog contact-dialog',customContent:`
        <div class="save-dialog-shell"><div class="save-header-backdrop" aria-hidden="true"></div><div class="save-dialog-inner">
          <div class="save-header-row"><div class="save-header-title-wrap"><span class="save-eyebrow"><span class="save-slash">//</span> CONTACT</span><h2>联系我们</h2></div><button class="modal-close-icon-btn save-modal-close" data-action="close" aria-label="关闭">✕</button></div>
          <div class="save-header-divider" aria-hidden="true"><div class="save-divider-notch"></div><div class="save-divider-line"></div></div>
          <div class="save-tip-row"><p>关注游戏动态，或与我们反馈问题、交流建议。</p></div>
          ${contactChannels()}
          <div class="save-footer-row"><div class="save-footer-brand"><span class="save-brand-slashes">/////</span><span class="save-brand-text">KEEP IN TOUCH</span></div><div class="actions"><button type="button" class="secondary save-footer-close" data-contact-back>返回设置</button></div></div>
        </div></div>`});
      if(settingsHeight)document.querySelector('#modal .save-dialog-inner').style.height=settingsHeight+'px';
      document.querySelector('[data-contact-back]').addEventListener('click',()=>{root.TitleScreen.openSettings();document.querySelector('.audio-contact-card')?.focus();});
    },
    openPrivacy(){
      window.open('https://37lw7xgrjmuqb3ce1iy.traesite.cn','_blank','noopener,noreferrer');
    },
    openSettings(){
      const row=(key,label,api)=>`<section class="audio-setting-row"><div class="audio-setting-heading"><label for="audio-${key}-volume">${label}</label><label class="audio-setting-switch"><input type="checkbox" data-audio-enabled="${key}" aria-label="开启${label}" ${api.muted?'':'checked'}><span>开启</span></label></div><div class="audio-setting-volume"><input id="audio-${key}-volume" type="range" min="0" max="100" step="1" style="--audio-level:${Math.round(api.volume*100)}%" value="${Math.round(api.volume*100)}" data-audio-volume="${key}" aria-label="${label}音量"><output for="audio-${key}-volume">${Math.round(api.volume*100)}%</output></div></section>`;
      const fsSupported=!!(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen);
      const fullscreenRow=fsSupported?`<section class="audio-setting-row"><div class="audio-setting-heading"><label for="audio-fullscreen-toggle">全屏显示</label><label class="audio-setting-switch"><input type="checkbox" id="audio-fullscreen-toggle" data-fullscreen-toggle ${document.fullscreenElement||document.webkitFullscreenElement?'checked':''} aria-label="开启全屏显示"><span>开启</span></label></div><p class="audio-setting-note fullscreen-note">开启后铺满整块屏幕；按 Esc 或再次关闭开关即可退出全屏。</p></section>`:'';
      const contactCard=`<button type="button" class="audio-setting-row audio-contact-card"><span class="audio-setting-heading"><span class="audio-setting-title">联系我们</span></span><span class="audio-setting-note">关注小红书 · 联系客服</span></button>`;
      const privacyCard=`<button type="button" class="audio-setting-row audio-contact-card audio-privacy-card"><span class="audio-setting-heading"><span class="audio-setting-title">隐私政策</span></span><span class="audio-setting-note">查看信息保存与保护说明</span></button>`;
      const supportRow=(fsSupported?`<div class="audio-settings-duo">${fullscreenRow}${contactCard}</div>`:contactCard)+privacyCard;
      root.modal('','','',{cls:'save-load-dialog audio-settings-dialog',customContent:`
        <div class="save-dialog-shell"><div class="save-header-backdrop" aria-hidden="true"></div><div class="save-dialog-inner">
          <div class="save-header-row"><div class="save-header-title-wrap"><span class="save-eyebrow"><span class="save-slash">//</span> SETTINGS</span><h2>设置</h2></div><button class="modal-close-icon-btn save-modal-close" data-action="close" aria-label="关闭">✕</button></div>
          <div class="save-header-divider" aria-hidden="true"><div class="save-divider-notch"></div><div class="save-divider-line"></div></div>
          <div class="save-tip-row"><p>调整即时生效，设置会自动保存。</p></div>
          <div class="audio-settings-content">${row('music','背景音乐',root.BGM)}${row('sfx','游戏音效',root.SFX)}${supportRow}</div>
          <div class="save-footer-row"><div class="save-footer-brand"><span class="save-brand-slashes">/////</span><span class="save-brand-text">AUDIO CONTROL</span></div><div class="actions"><button class="secondary save-footer-close" data-action="close">完成</button></div></div>
        </div></div>`});
      const dialog=document.getElementById('modal');
      dialog.querySelector('.audio-contact-card').addEventListener('click',()=>root.TitleScreen.openContact());
      dialog.querySelector('.audio-privacy-card').addEventListener('click',()=>root.TitleScreen.openPrivacy());
      dialog.querySelectorAll('[data-audio-volume]').forEach(input=>input.addEventListener('input',()=>{
        const api=input.dataset.audioVolume==='music'?root.BGM:root.SFX;
        api.setVolume(Number(input.value)/100);input.style.setProperty('--audio-level',input.value+'%');input.nextElementSibling.value=input.value+'%';
      }));
      dialog.querySelectorAll('[data-audio-enabled]').forEach(input=>input.addEventListener('change',()=>{
        (input.dataset.audioEnabled==='music'?root.BGM:root.SFX).setMuted(!input.checked);
      }));
      dialog.querySelector('[data-audio-volume="sfx"]').addEventListener('change',()=>root.SFX.play('tap'));
      const fullscreenInput=dialog.querySelector('[data-fullscreen-toggle]');
      if(fullscreenInput){
        const fullscreenElement=()=>document.fullscreenElement||document.webkitFullscreenElement;
        const syncFullscreen=()=>{fullscreenInput.checked=!!fullscreenElement();};
        fullscreenInput.addEventListener('change',()=>{
          let op;
          if(fullscreenElement()){
            op=document.exitFullscreen?document.exitFullscreen():document.webkitExitFullscreen&&document.webkitExitFullscreen();
          }else{
            const el=document.documentElement;
            op=el.requestFullscreen?el.requestFullscreen():el.webkitRequestFullscreen&&el.webkitRequestFullscreen();
          }
          if(op&&op.catch)op.catch(()=>{syncFullscreen();});
        });
        // Esc 退出全屏或 F11 状态变化时，回写开关状态（弹窗关闭后自动解绑）
        document.addEventListener('fullscreenchange',syncFullscreen);
        document.addEventListener('webkitfullscreenchange',syncFullscreen);
        dialog.addEventListener('close',()=>{
          document.removeEventListener('fullscreenchange',syncFullscreen);
          document.removeEventListener('webkitfullscreenchange',syncFullscreen);
        },{once:true});
      }
    },
    render({hasSave,name,day,gender}){
      const muted=!!root.BGM?.muted;
      const sfxMuted=!!root.SFX?.muted;
      return `<main class="title-screen title-lobby" aria-label="游戏开始主页">
        <div class="title-backdrop" data-backdrop-index="${activeIndex}" aria-hidden="true">
          ${SLIDES.map((s,i)=>s.video
            ?`<video class="title-backdrop-slide title-backdrop-video ${i===activeIndex?'is-active':''}" data-slide-index="${i}" src="${s.src}" muted ${s.untilEnded?'':'loop'} playsinline preload="auto" aria-hidden="true" tabindex="-1"></video>`
            :`<img class="title-backdrop-slide ${i===activeIndex?'is-active':''}" data-slide-index="${i}" src="${s.src}" alt="" ${i===0?'fetchpriority="high"':''} draggable="false">`).join('')}
          <i class="title-backdrop-sweep"></i>
        </div>
        <div class="title-audio-controls">
        <button class="title-music-toggle" data-action="toggle-music" data-music-toggle data-label-on="背景音乐" data-label-off="音乐已关" data-muted="${muted?'1':'0'}" aria-pressed="${muted?'false':'true'}" aria-label="${muted?'开启背景音乐':'关闭背景音乐'}" title="${muted?'开启背景音乐':'关闭背景音乐'}">${icon('music')}<span>${muted?'音乐已关':'背景音乐'}</span></button>
        <button class="title-sfx-toggle" data-action="toggle-sfx" data-sfx-toggle data-label-on="游戏音效" data-label-off="音效已关" data-muted="${sfxMuted?'1':'0'}" aria-pressed="${sfxMuted?'false':'true'}" aria-label="${sfxMuted?'开启音效':'关闭音效'}" title="${sfxMuted?'开启音效':'关闭音效'}">${icon('volume')}<span>${sfxMuted?'音效已关':'游戏音效'}</span></button>
        <button type="button" class="title-settings-button" data-action="audio-settings" aria-label="声音设置" title="声音设置"><svg class="title-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m9 3-1 3-3 1-2 3 2 2-1 3 3 2 3-1 2 2 3-1 1-3 3-1 2-3-2-2 1-3-3-2-3 1-2-2Z"/><circle cx="12" cy="11" r="3"/></svg><span>设置</span></button>
        </div>
        <header class="title-brand">
          <div class="title-brand-label">LIGHTECH <span></span></div>
          <h1 class="title-logo"><img src="assets/title-logo-v1.webp" alt="燃烧吧！产品经理" draggable="false"></h1>
          <p class="title-tagline">招募伙伴<span>·</span>打磨产品<span>·</span>带队成长</p>
        </header>
        <section class="title-command-area" aria-label="开始游戏">
          <div class="title-dock ${hasSave?'':'title-dock-fresh'}">
            ${dockFrame()}
            <div class="title-profile">
              <span class="title-portrait">${root.avatar({isPlayer:true,gender,name})}</span>
              <div class="title-profile-copy">${hasSave?`<strong title="第 ${day} 天 · ${esc(name)}"><span>第 ${day} 天</span><span class="title-profile-dot">·</span><span class="title-player-name">${esc(name)}</span></strong>`:'<strong>你的故事，即将开始</strong><small>向光科技 · 产品经理生涯</small>'}</div>
              ${hasSave?`<button class="title-edit-name" data-action="title-edit-name" aria-label="修改角色姓名" title="修改角色姓名">${icon('edit')}</button>`:''}
            </div>
            <button class="title-game-button title-game-primary" data-action="${hasSave?'resume-game':'start-game'}">${frame('title-primary',true)}<span class="title-button-content">${icon('play')}<span>${hasSave?'继续游戏':'开始游戏'}</span></span></button>
            ${hasSave?`<button class="title-game-button title-game-secondary" data-action="new-game">${frame('title-new')}<span class="title-button-content"><span class="title-plus-ring">${icon('plus')}</span><span>开启新生涯</span></span></button>`:''}
            <button class="title-game-button title-game-secondary" data-action="view-saves">${frame('title-saves')}<span class="title-button-content">${icon('folder')}<span>读取存档</span></span></button>
          </div>
          <p class="title-local-status"><span>${icon('check')}</span>本地存档 · 自动保存</p>
        </section>
      </main>`;
    },
    nextSlide(animate=true){return applySlide(activeIndex+1,animate);},
    setSlide(index,animate=true){return applySlide(index,animate);},
    startCarousel,
    stopCarousel,
    get currentIndex(){return activeIndex;},
    get slides(){return SLIDES.map(s=>s.src);},
    get intervalMs(){return slideDuration();}
  };
})(window);
