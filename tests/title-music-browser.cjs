// 回归：双场景背景音乐（封面 Feeling Happy，办公工位 Serene View）真实接入。
// 校验音频文件可解码、封面播放 title 轨、工位平滑切至 office 轨、顶栏与封面开关状态一致且记忆同步。
const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1672,height:941}});
  const errors=[],audio=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(/\.mp3(\?|$)/.test(r.url()))audio.push({url:r.url(),status:r.status()});});
  const base=process.env.GAME_URL||'http://127.0.0.1:8765/dist/index.html';
  async function ready(){await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:90000});await page.locator('#game-loading').waitFor({state:'detached'});}
  await page.goto(base);await ready();

  // 1) 音频资源真实存在且浏览器可解码
  assert.ok(audio.length>0&&audio.every(r=>r.status===200),JSON.stringify(audio));
  assert.equal(await page.evaluate(()=>new Audio('assets/audio/feeling-happy.mp3').canPlayType('audio/mpeg')),'probably');
  assert.equal(await page.evaluate(()=>new Audio('assets/audio/serene-view.mp3').canPlayType('audio/mpeg')),'probably');

  // 2) 封面页提供音乐开关，默认开启，指向 title 曲目
  assert.equal(await page.evaluate(()=>!!window.BGM),true);
  assert.equal(await page.evaluate(()=>window.BGM.muted),false);
  assert.equal(await page.evaluate(()=>window.BGM.currentTrack),'title');
  const toggle=page.locator('.title-screen [data-action="toggle-music"]');
  assert.equal(await toggle.count(),1);
  assert.equal(await toggle.getAttribute('aria-pressed'),'true');
  assert.equal(await toggle.getAttribute('data-muted'),'0');

  // 3) 用户手势后封面页开始播放 title 音乐
  await page.mouse.click(840,470);
  await page.waitForTimeout(1200);
  assert.equal(await page.evaluate(()=>window.BGM.playing),true);
  assert.equal(await page.evaluate(()=>window.BGM.currentTrack),'title');

  // 4) 封面页关闭音乐：状态、按钮与本地记忆同步
  await toggle.click();
  assert.equal(await page.evaluate(()=>window.BGM.muted),true);
  assert.equal(await page.evaluate(()=>localStorage.getItem('pm-simulator-music-v1')),'muted');
  assert.equal(await toggle.getAttribute('aria-pressed'),'false');
  assert.equal(await toggle.getAttribute('data-muted'),'1');
  await page.waitForTimeout(1200);
  assert.equal(await page.evaluate(()=>window.BGM.playing),false);

  // 5) 重新开启后恢复播放
  await toggle.click();
  assert.equal(await page.evaluate(()=>window.BGM.muted),false);
  assert.equal(await page.evaluate(()=>localStorage.getItem('pm-simulator-music-v1')),'playing');
  assert.equal(await toggle.getAttribute('aria-pressed'),'true');
  await page.waitForTimeout(1200);
  assert.equal(await page.evaluate(()=>window.BGM.playing),true);

  // 6) 离开封面页进入工位：平滑切至 office 音乐（Serene View）且继续播放
  await page.locator('[data-action="start-game"]').click();
  await page.locator('[data-action="setup-next"]').click();
  await page.locator('[data-action="setup-confirm"]').click();
  assert.equal(await page.locator('.title-screen').count(),0);
  assert.equal(await page.locator('.creation-shell').count(),0);
  await page.waitForTimeout(1500);
  assert.equal(await page.evaluate(()=>window.BGM.playing),true);
  assert.equal(await page.evaluate(()=>window.BGM.currentTrack),'office');

  // 若弹出新手入职引导，先跳过引导使工位顶栏可正常交互
  if(await page.locator('[data-onboarding="skip"]').count()){
    await page.locator('[data-onboarding="skip"]').click();
    await page.waitForTimeout(600);
  }

  // 7) 顶栏包含音乐开关，可直接在办公层静音/恢复，且不影响主要操作
  const topbarMusic=page.locator('.topbar .tb-music-toggle');
  assert.equal(await topbarMusic.count(),1);
  assert.equal(await topbarMusic.getAttribute('aria-pressed'),'true');
  await topbarMusic.click();
  assert.equal(await page.evaluate(()=>window.BGM.muted),true);
  assert.equal(await topbarMusic.getAttribute('aria-pressed'),'false');
  await page.waitForTimeout(1200);
  assert.equal(await page.evaluate(()=>window.BGM.playing),false);
  await topbarMusic.click();
  assert.equal(await page.evaluate(()=>window.BGM.muted),false);
  await page.waitForTimeout(1200);
  assert.equal(await page.evaluate(()=>window.BGM.playing),true);

  // 8) 回到封面页后平滑切回 title 音乐
  await page.evaluate(()=>{state.page='title';render();});
  await page.waitForTimeout(1500);
  assert.equal(await page.evaluate(()=>window.BGM.playing),true);
  assert.equal(await page.evaluate(()=>window.BGM.currentTrack),'title');

  // 9) 静音偏好跨刷新保留
  await page.locator('.title-screen [data-action="toggle-music"]').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('pm-simulator-music-v1')),'muted');
  await page.reload();await ready();
  assert.equal(await page.evaluate(()=>window.BGM.muted),true);
  assert.equal(await page.locator('.title-screen [data-action="toggle-music"]').getAttribute('aria-pressed'),'false');
  await page.waitForTimeout(800);
  assert.equal(await page.evaluate(()=>window.BGM.playing),false);

  assert.deepEqual(errors,[]);
  console.log('PASS dual-scene music: title Feeling Happy & office Serene View crossfade, topbar toggle syncs and persists across reload');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

