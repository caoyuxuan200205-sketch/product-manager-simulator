const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1672,height:941},serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await require('./local-game-route.cjs')(page);
  await page.goto('http://127.0.0.1:8765/dist/index.html');
  await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready');
  // Runtime initialization must not consume video time behind the brand splash.
  assert.ok(await page.locator('video.title-backdrop-slide.is-active').evaluate(el=>el.paused&&el.currentTime===0));
  await page.evaluate(()=>{
   window.addEventListener('game-presented',()=>{
    const video=document.querySelector('video.title-backdrop-slide.is-active');
    window.firstVideoRevealTime=video.currentTime;
   },{once:true});
  });
  await page.waitForFunction(()=>window.GameLoader.status.presented);
  assert.ok(await page.evaluate(()=>firstVideoRevealTime<.2));
  assert.ok(await page.locator('video.title-backdrop-slide.is-active').evaluate(el=>!el.paused));
  await page.locator('#game-loading').waitFor({state:'detached'});
  await page.clock.install({time:new Date('2026-10-27T00:00:00Z')});
  await page.clock.pauseAt(new Date('2026-10-27T01:00:00Z'));
  await page.evaluate(()=>{
   TitleScreen.stopCarousel();
   const create=window.setTimeout,clear=window.clearTimeout;
   window.carouselIntervals=new Set();
   window.setTimeout=(fn,ms,...args)=>{
    const id=create(()=>{carouselIntervals.delete(id);fn(...args);},ms);
    if(ms===5000||ms===10000)carouselIntervals.add(id);
    return id;
   };
   window.clearTimeout=id=>{carouselIntervals.delete(id);clear(id);};
   TitleScreen.setSlide(0,false);
   render();
  });
  const index=()=>page.evaluate(()=>TitleScreen.currentIndex);
  const timers=()=>page.evaluate(()=>carouselIntervals.size);
  assert.equal(await page.locator('.title-backdrop img').count(),4);
  assert.equal(await page.locator('.title-backdrop video').count(),4);
  assert.deepEqual(await page.evaluate(()=>TitleScreen.slides),[
   'assets/title-video.mp4','assets/title-real-cast-v3.webp','assets/title-video-3.mp4',
   'assets/title-real-cast-v1.webp','assets/title-video-2.mp4','assets/title-real-cast-v2.webp',
   'assets/title-video-4.mp4','assets/title-real-cast-v4.webp'
  ]);
  const durations=[10000,5000,10000,5000,10000,5000,null,5000];
  for(let slide=0;slide<8;slide++){
   assert.equal(await index(),slide);
   const active=page.locator('.title-backdrop-slide.is-active');
   if(await active.evaluate(el=>el.tagName==='VIDEO')){
    await page.waitForFunction(()=>document.querySelector('video.is-active').readyState>=2,null,{polling:100,timeout:15000});
    assert.ok(await active.evaluate(el=>el.videoWidth>0&&el.muted&&!el.paused));
   }else assert.ok(await active.evaluate(el=>el.complete&&el.naturalWidth>0));
   if(durations[slide]===null){
    assert.equal(await timers(),0);
    assert.equal(await active.evaluate(el=>el.loop),false);
    await active.evaluate(el=>{el.currentTime=Math.max(0,el.duration-.15);});
    await page.waitForFunction(()=>TitleScreen.currentIndex===7,null,{polling:100,timeout:10000});
   }else{
    assert.equal(await timers(),1);
    await page.clock.fastForward(durations[slide]-1);assert.equal(await index(),slide);
    await page.clock.fastForward(1);
   }
   assert.equal(await index(),(slide+1)%8);
  }
  await page.evaluate(()=>{render();render();render();});assert.equal(await timers(),1);
  // A background tab suspends scheduling; returning gives the artwork a full interval.
  await page.evaluate(()=>{
   Object.defineProperty(document,'hidden',{configurable:true,value:true});
   document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal(await timers(),0);
  await page.clock.fastForward(30000);assert.equal(await index(),0);
  await page.evaluate(()=>{
   Object.defineProperty(document,'hidden',{configurable:true,value:false});
   document.dispatchEvent(new Event('visibilitychange'));
  });
  assert.equal(await timers(),1);
  await page.clock.fastForward(9999);assert.equal(await index(),0);
  await page.clock.fastForward(1);assert.equal(await index(),1);
  await page.evaluate(()=>{state.page='setup';render();});assert.equal(await timers(),0);
  await page.clock.fastForward(30000);assert.equal(await index(),1);
  await page.evaluate(()=>{state.page='title';render();});assert.equal(await timers(),1);
  await page.clock.fastForward(5000);assert.equal(await index(),2);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.clock.fastForward(10000);assert.equal(await index(),3);
  assert.equal(await page.locator('.is-entering,.is-leaving,.is-transitioning').count(),0);
  assert.equal(await page.locator('.title-backdrop-slide.is-active').evaluate(el=>getComputedStyle(el).animationName),'none');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>{TitleScreen.stopCarousel();TitleScreen.setSlide(3,false);});
  await page.clock.resume();
  await page.waitForTimeout(1900);
  fs.mkdirSync('.shots/title-carousel',{recursive:true});
  await page.screenshot({path:'.shots/title-carousel/slide-4-settled.png'});
  assert.deepEqual(errors,[]);
  console.log('PASS title carousel: images at 5s, first 3 videos at 10s, video 8 advances on actual playback end, order 53716284, full cycle, hidden/resume, exit/reentry');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
