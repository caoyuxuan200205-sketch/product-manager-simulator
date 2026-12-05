const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await require('./local-game-route.cjs')(page);
  await page.goto('http://127.0.0.1:8765/dist/index.html');
  await page.waitForFunction(()=>window.GameLoader?.status.presented);
  await page.locator('[data-action="audio-settings"]').click();
  assert.equal(await page.locator('#modal.audio-settings-dialog[open]').count(),1);
  assert.match(await page.locator('[data-audio-volume=music]').evaluate(el=>getComputedStyle(el).backgroundImage),/repeating-linear-gradient/);
  assert.equal(await page.locator('#modal.save-load-dialog .save-header-backdrop').count(),1);
  assert.equal(await page.locator('[data-fullscreen-toggle]').count(),1);
  const contact=page.locator('.audio-contact-card');
  assert.equal(await contact.count(),1);
  assert.equal((await contact.locator('.audio-setting-title').textContent()).trim(),'联系我们');
  const duo=await page.locator('.audio-settings-duo').evaluate(el=>[...el.children].map(c=>{const r=c.getBoundingClientRect();return{x:r.x,top:r.top,width:r.width,height:r.height}}));
  assert.equal(duo.length,2,'fullscreen and contact cards share one row');
  assert.ok(Math.abs(duo[0].top-duo[1].top)<1,'cards align on the same row');
  assert.ok(duo[1].x>duo[0].x&&Math.abs(duo[0].height-duo[1].height)<1,'contact card sits to the right at equal height');
  const doneBounds=await page.locator('#modal .save-footer-close').boundingBox();
  const settingsBounds=await page.locator('#modal').boundingBox();
  await contact.click();
  const contactBounds=await page.locator('#modal').boundingBox();
  const backBounds=await page.locator('[data-contact-back]').boundingBox();
  assert.ok(Math.abs(doneBounds.y-backBounds.y)<=1&&Math.abs(doneBounds.x+doneBounds.width-backBounds.x-backBounds.width)<=1,'return button shares the settings footer position');
  assert.ok(Math.abs(settingsBounds.width-contactBounds.width)<=1&&Math.abs(settingsBounds.height-contactBounds.height)<=1,'contact preserves settings dimensions');
  assert.equal(await page.locator('#modal.contact-dialog[open]').count(),1);
  assert.equal(await page.locator('.contact-channel small').count(),0);
  assert.ok(await page.locator('.contact-content').evaluate(el=>el.scrollHeight<=el.clientHeight+1),'desktop contact fits without scrolling');
  fs.mkdirSync('.shots/contact',{recursive:true});
  for(const size of [{width:1440,height:900},{width:390,height:700},{width:844,height:390}]){
   await page.setViewportSize(size);
   await page.locator('.contact-qr img').first().waitFor();
   assert.equal(await page.locator('.contact-qr img').count(),2);
   await page.waitForFunction(()=>[...document.querySelectorAll('.contact-qr img')].every(i=>i.complete&&i.naturalWidth>0));
   const r=await page.locator('#modal').boundingBox();assert(r.x>=0&&r.y>=0&&r.x+r.width<=size.width+1&&r.y+r.height<=size.height+1,JSON.stringify(r));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.screenshot({path:`.shots/contact/${size.width}x${size.height}.png`});
  }
  await page.setViewportSize({width:1440,height:900});
  await page.locator('[data-contact-back]').click();
  assert.equal(await page.locator('#modal.audio-settings-dialog[open]:not(.contact-dialog)').count(),1);
  await contact.click();await page.keyboard.press('Escape');assert.equal(await page.locator('#modal[open]').count(),0);
  await page.locator('[data-action="audio-settings"]').click();
  await page.locator('[data-fullscreen-toggle]').check();
  await page.waitForFunction(()=>!!(document.fullscreenElement||document.webkitFullscreenElement));
  assert.equal(await page.locator('[data-fullscreen-toggle]').isChecked(),true);
  await page.locator('[data-fullscreen-toggle]').uncheck();
  await page.waitForFunction(()=>!(document.fullscreenElement||document.webkitFullscreenElement));
  assert.equal(await page.locator('[data-fullscreen-toggle]').isChecked(),false);
  for(const [key,value] of [['music','45'],['sfx','25']]){
   await page.locator(`[data-audio-volume="${key}"]`).fill(value);
   assert.equal(await page.locator(`[data-audio-volume="${key}"] + output`).textContent(),value+'%');
   await page.locator(`[data-audio-enabled="${key}"]`).uncheck();
  }
  assert.deepEqual(await page.evaluate(()=>[BGM.volume,SFX.volume,BGM.muted,SFX.muted]),[.45,.25,true,true]);
  fs.mkdirSync('.shots/audio-settings',{recursive:true});await page.screenshot({path:'.shots/audio-settings/desktop.png'});
  await page.keyboard.press('Escape');assert.equal(await page.locator('#modal[open]').count(),0);
  await page.reload();await page.waitForFunction(()=>window.GameLoader?.status.presented);
  assert.deepEqual(await page.evaluate(()=>[BGM.volume,SFX.volume,BGM.muted,SFX.muted]),[.45,.25,true,true]);
  await page.locator('[data-action="audio-settings"]').click();
  await page.locator('[data-audio-enabled="music"]').check();await page.locator('[data-audio-enabled="sfx"]').check();
  assert.deepEqual(await page.evaluate(()=>[BGM.muted,SFX.muted]),[false,false]);
  for(const size of [{width:1440,height:900},{width:390,height:700}]){
   await page.setViewportSize(size);
   const r=await page.locator('#modal').boundingBox();assert(r.x>=0&&r.y>=0&&r.x+r.width<=size.width+1&&r.y+r.height<=size.height+1,JSON.stringify(r));
  }
  await page.locator('#modal .actions [data-action="close"]').click();
  const buttons=await page.locator('.title-audio-controls>button').evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right};}));
  assert(buttons.every(b=>b.left>=0&&b.right<=390));
  assert(buttons[2].right<=buttons[1].left&&buttons[1].right<=buttons[0].left);
  assert.deepEqual(errors,[]);console.log('PASS audio settings: modal, independent volume/mute, persistence, keyboard close, desktop/mobile fit');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
