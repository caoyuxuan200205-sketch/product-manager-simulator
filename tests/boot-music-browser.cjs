// 回归：加载页同样播放封面背景音乐，并在进入正式入口后无缝续播。
const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1672,height:941},serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const base=process.env.GAME_URL||'http://127.0.0.1:8765/dist/index.html';
  // 拖慢一个资源，让加载界面停留足够久，便于观察加载阶段的音乐状态。
  await page.route('**/dist/assets/office/lu-mingzhe/atlas-v2.webp',async route=>{await new Promise(r=>setTimeout(r,6000));await route.continue();});
  await page.goto(base,{waitUntil:'domcontentloaded'});

  // 加载界面存在，音乐控制器随外壳脚本一起启动
  assert.equal(await page.locator('#game-loading').isVisible(),true);
  assert.equal(await page.locator('.boot-music-toggle').count(),1);
  assert.equal(await page.evaluate(()=>!!window.BGM),true);
  // 未交互前浏览器拦截有声自动播放，此时不应有声音
  assert.equal(await page.evaluate(()=>window.BGM.audible),false);

  // 用户手势后加载页开始出声
  await page.mouse.click(840,150);
  await page.waitForTimeout(1500);
  assert.equal(await page.evaluate(()=>window.BGM.playing),true);
  assert.equal(await page.evaluate(()=>window.BGM.audible),true);
  assert.ok(await page.evaluate(()=>window.BGM.currentTime>0));
  const loadingTime=await page.evaluate(()=>window.BGM.currentTime);

  // 加载页上的开关可以静音，并写入同一份记忆
  await page.locator('.boot-music-toggle').click();
  assert.equal(await page.evaluate(()=>window.BGM.muted),true);
  assert.equal(await page.evaluate(()=>localStorage.getItem('pm-simulator-music-v1')),'muted');
  assert.equal(await page.locator('.boot-music-toggle').getAttribute('aria-pressed'),'false');
  await page.waitForTimeout(1200);
  assert.equal(await page.evaluate(()=>window.BGM.playing),false);

  // 重新开启，等待正式入口就绪，音乐应无缝续播而不是从头开始
  await page.locator('.boot-music-toggle').click();
  assert.equal(await page.evaluate(()=>window.BGM.muted),false);
  await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:90000});
  await page.waitForTimeout(1500);
  assert.equal(await page.evaluate(()=>window.BGM.audible),true);
  assert.ok(await page.evaluate(t=>window.BGM.currentTime>=t,loadingTime),'music restarted instead of continuing');
  assert.equal(await page.locator('[data-action="toggle-music"]').getAttribute('aria-pressed'),'true');

  assert.deepEqual(errors,[]);
  console.log('PASS boot music: loading screen plays cover BGM after gesture, toggle works and persists, music continues into the game entry');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
