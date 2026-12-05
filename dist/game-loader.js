(function(){
  'use strict';
  if(window.__PM_MOBILE)return; // 移动端已由 h5-runtime.js 拦截，跳过资源加载。
  // Match a 90% browser layout while keeping the browser's own zoom at 100%.
  const displayScale=.9,scaledSheets=new WeakSet();
  window.GameDisplay={scale:displayScale,rect:r=>r&&Object.fromEntries(['x','y','left','right','top','bottom','width','height'].map(k=>[k,r[k]/displayScale]))};
  document.documentElement.style.zoom=displayScale;
  function scaleSheet(sheet){
    if(!sheet||scaledSheets.has(sheet))return;
    scaledSheets.add(sheet);
    const walk=rules=>{for(const rule of rules){
      if(rule.style)for(const name of [...rule.style]){
        const value=rule.style.getPropertyValue(name);
        const scaled=value.replace(/(-?\d*\.?\d+)(dvh|svh|lvh|dvw|svw|lvw|vmin|vmax|vh|vw)\b/g,(_,n,unit)=>`calc(${n}${unit} / ${displayScale})`);
        if(scaled!==value)rule.style.setProperty(name,scaled,rule.style.getPropertyPriority(name));
      }
      if(rule.media)rule.media.mediaText=rule.media.mediaText.replace(/((?:min-|max-)?(?:width|height)\s*:\s*)([\d.]+)px/g,(_,prefix,n)=>prefix+(Number(n)*displayScale)+'px');
      if(rule.cssRules)walk(rule.cssRules);
    }};
    walk(sheet.cssRules);
  }
  for(const sheet of document.styleSheets)scaleSheet(sheet);
  const host=document.getElementById('game-loading'),bar=host.querySelector('[role="progressbar"]'),fill=host.querySelector('.boot-progress-fill'),percent=host.querySelector('.boot-percent'),status=host.querySelector('.boot-status'),detail=host.querySelector('.boot-detail'),retry=host.querySelector('.boot-retry'),music=host.querySelector('.boot-music-toggle');
  // 加载页同样播放封面背景音乐，进入正式入口后无缝续播。
  window.BGM?.sync('loading');
  // 尽早预载厂标音效，为光扫那一刻留足取流+解码时间。
  window.SFX?.preload('brand-reveal');
  const base=new URL('./',location.href),cacheName='pm-game-assets-v1';
  let manifest,cache,displayed=0,running=false,initialized=false,presented=false,phase='loading',cached=0,downloaded=0;
  const prepared=new Set(),received=new Map(),failures=new Map();
  // 浏览器自动播放策略：加载期内的任何交互都算手势，可用于解锁厂标音效。
  let userGestured=false;
  const markGesture=()=>{userGestured=true;};
  addEventListener('pointerdown',markGesture,{capture:true,passive:true,once:true});
  addEventListener('keydown',markGesture,{capture:true,once:true});
  let resolveReady;const ready=new Promise(resolve=>resolveReady=resolve);
  window.GameLoader={ready,get status(){return {phase,presented,progress:displayed,prepared:prepared.size,total:manifest?.resources.length||0,cached,downloaded,failures:[...failures.keys()]};}};
  function revealComplete(){presented=true;window.dispatchEvent(new Event('game-presented'));}
  function progress(value,text){
    displayed=Math.max(displayed,Math.min(100,Math.floor(value)));bar.setAttribute('aria-valuenow',displayed);fill.style.width=displayed+'%';percent.textContent=displayed+'%';if(text)status.textContent=text;
  }
  function resourceProgress(){
    const bytes=[...received.values()].reduce((a,b)=>a+b,0),total=manifest.totalBytes;
    progress(Math.min(90,bytes/total*90),'正在准备你的职场世界');
    detail.textContent=`${prepared.size} / ${manifest.resources.length} 项资源已就绪 · ${(bytes/1048576).toFixed(1)} / ${(total/1048576).toFixed(1)} MB`;
    host.querySelectorAll('.boot-step').forEach((step,i)=>step.classList.toggle('active',displayed>=[0,35,70][i]));
  }
  async function serviceWorker(){
    if(!('serviceWorker' in navigator))return;
    try{
      await navigator.serviceWorker.register(new URL('game-sw.js',base),{scope:base.pathname,updateViaCache:'none'});
      await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('worker timeout')),5000))]);
      if(!navigator.serviceWorker.controller)await new Promise(resolve=>{const onChange=()=>{clearTimeout(timer);navigator.serviceWorker.removeEventListener('controllerchange',onChange);resolve();};const timer=setTimeout(onChange,2500);navigator.serviceWorker.addEventListener('controllerchange',onChange);});
      if(navigator.serviceWorker.controller)await new Promise(resolve=>{const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();resolve();},2500);channel.port1.onmessage=()=>{clearTimeout(timer);channel.port1.close();resolve();};navigator.serviceWorker.controller.postMessage({type:'PM_MANIFEST',manifest},[channel.port2]);});
      // Cache only the entry shell for reload/offline recovery; saves are never touched.
      for(const url of ['index.html','game-loader.js','game-loader.css','game-assets.json'])fetch(new URL(url,base),{cache:'no-cache'}).catch(()=>{});
    }catch{/* Ordinary HTTP caching remains available when workers are disabled. */}
  }
  const cacheKey=r=>new URL(r.url.split('?')[0]+'?__pm_hash='+r.hash,base).href;
  async function prepare(resource){
    const url=resource.url;if(prepared.has(url))return;
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),60000);
    try{
      let response=cache&&await cache.match(cacheKey(resource)),storing;const fromCache=!!response;
      if(!response){
        response=await fetch(new URL(url,base),{cache:'no-cache',signal:controller.signal});
        if(!response.ok)throw Error(`HTTP ${response.status}`);
        if(cache)storing=cache.put(cacheKey(resource),response.clone()).catch(()=>{});
      }
      let bytes=0;
      if(response.body){const reader=response.body.getReader();while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;received.set(url,Math.min(bytes,resource.bytes));resourceProgress();}}
      else bytes=(await response.arrayBuffer()).byteLength;
      await storing;
      if(bytes!==resource.bytes){if(cache)await cache.delete(cacheKey(resource));throw Error('incomplete resource');}
      received.set(url,resource.bytes);prepared.add(url);failures.delete(url);if(fromCache)cached++;else downloaded++;resourceProgress();
    }catch(error){failures.set(url,error.message);received.set(url,0);}
    finally{clearTimeout(timer);}
  }
  async function preload(){
    let index=0;const queue=manifest.resources.filter(r=>!prepared.has(r.url));
    await Promise.all(Array.from({length:Math.min(6,queue.length)},async()=>{while(index<queue.length)await prepare(queue[index++]);}));
    if(failures.size)throw Error('resources');
  }
  function attach(tag,url){return new Promise((resolve,reject)=>{
    const node=document.createElement(tag),timer=setTimeout(()=>{node.remove();reject(Error('init timeout'));},30000);
    if(tag==='link'){node.rel='stylesheet';node.href=url;}else{node.src=url;node.async=false;}
    node.onload=()=>{clearTimeout(timer);if(tag==='link')scaleSheet(node.sheet);resolve();};node.onerror=()=>{clearTimeout(timer);node.remove();reject(Error('init failed'));};document.head.append(node);
  });}
  async function enter(){
    phase='initializing';
    status.textContent='正在打开你的办公楼层';detail.textContent='所有资源已就绪 · 正在准备界面';
    await Promise.all(manifest.styles.map(url=>attach('link',url)));
    let runtimeError=false;const onError=e=>{if(e.error)runtimeError=true;};window.addEventListener('error',onError);
    try{for(const [i,url] of manifest.scripts.entries()){await attach('script',url);if(runtimeError)throw Error('runtime initialization');progress(90+(i+1)/manifest.scripts.length*9);}}
    finally{window.removeEventListener('error',onError);}
    if(!document.getElementById('app').firstElementChild)throw Error('empty game');
    progress(100,'准备就绪，欢迎加入');detail.textContent='你的下一段职场故事，即将开始';
    initialized=true;phase='ready';resolveReady();
    // Brief completion transition, never artificial download progress or a forced wait.
    setTimeout(()=>{
      const app=document.getElementById('app'),splash=document.getElementById('boot-splash');
      const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      host.classList.add('boot-leaving');setTimeout(()=>host.remove(),380);
      // 厂标动画：logo 渐显 → 光扫停留 → logo 渐隐 → 黑场渐隐进入首页。
      if(splash&&!reduced){
        requestAnimationFrame(()=>splash.classList.add('active'));
        // 厂标期间压低 BGM，突出上扬音效，动画结束后自动恢复。
        window.BGM?.duck(0.05,4200);
        // 方案 B：上扬光扫音效，1.5s 起播为光带蓄力。无手势时浏览器会拦截自动播放，
        // 此时挂起等待首次交互补播（厂标仍在场时），避免「进游戏却从没听见过」。
        let brandPlayed=false;
        const playBrand=()=>{if(brandPlayed)return;brandPlayed=true;window.SFX?.play('brand-reveal',0.65);};
        const brandAlive=()=>document.getElementById('boot-splash')===splash&&splash.classList.contains('active');
        if(userGestured){setTimeout(()=>{if(brandAlive())playBrand();},1500);}
        else{
          const onGesture=()=>{removeEventListener('pointerdown',onGesture,true);removeEventListener('keydown',onGesture,true);if(brandAlive())playBrand();};
          addEventListener('pointerdown',onGesture,true);
          addEventListener('keydown',onGesture,true);
        }
        setTimeout(()=>{app.removeAttribute('inert');document.body.classList.remove('boot-loading');splash.classList.add('leaving');},3380);
        setTimeout(()=>{splash.remove();revealComplete();},5050);
      }else{
        app.removeAttribute('inert');document.body.classList.remove('boot-loading');if(splash)splash.remove();
        setTimeout(revealComplete,380);
      }
    },300);
  }
  async function start(){
    if(running||initialized)return;running=true;phase='loading';retry.hidden=true;host.classList.remove('boot-error');
    try{
      if(!manifest){
        const response=await fetch(new URL('game-assets.json',base),{cache:'no-store'});if(!response.ok)throw Error('manifest');manifest=await response.json();
        if(!Array.isArray(manifest.resources)||!manifest.totalBytes)throw Error('manifest');
        try{cache=await caches.open(cacheName);}catch{}
        await serviceWorker();
      }
      await preload();await enter();
    }catch(error){
      phase='error';
      host.classList.add('boot-error');status.textContent='加载暂时中断';detail.textContent=failures.size?`${failures.size} 项资源未能准备好，请检查网络后重试。`:'暂时无法进入游戏，请检查网络后重新加载。';retry.hidden=false;
      // Failed downloads can retry individually. Script initialization must reload to avoid duplicate listeners.
      if(prepared.size===manifest?.resources.length)retry.dataset.reload='true';
    }finally{running=false;}
  }
  retry.addEventListener('click',()=>{if(retry.dataset.reload)location.reload();else start();});
  music?.addEventListener('click',()=>{window.BGM?.toggle();});
  host.querySelector('.boot-poster').addEventListener('error',()=>host.classList.add('boot-poster-missing'));
  start();
})();
