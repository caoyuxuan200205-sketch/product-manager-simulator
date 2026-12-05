const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../.shots/game-purchase');fs.mkdirSync(out,{recursive:true});
const url=process.env.GAME_TEST_URL||'http://127.0.0.1:8765/dist/index.html';
async function ready(page){await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:90000});await page.locator('#game-loading').waitFor({state:'detached'});}
async function fit(page){
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const viewport=page.viewportSize();
  for(const selector of ['#modal.purchase-dialog','#modal.purchase-dialog .modal-header-row','#modal.purchase-dialog .actions']){
    const box=await page.locator(selector).boundingBox();
    assert.ok(box&&box.x>=-1&&box.y>=-1&&box.x+box.width<=viewport.width+2&&box.y+box.height<=viewport.height+2,`${selector} fits ${viewport.width}x${viewport.height}: ${JSON.stringify(box)}`);
  }
  assert.ok(await page.locator('#modal').evaluate(el=>el.scrollWidth<=el.clientWidth+2),'no horizontal modal overflow');
  for(const selector of ['#modal','.modal-default-inner','#modal .modal-body-content']){
    assert.ok(await page.locator(selector).evaluate(el=>el.scrollHeight<=el.clientHeight+2),`${selector} does not require vertical scrolling`);
  }
  for(const item of await page.locator('#modal .purchase-benefits li').all()){
    const box=await item.boundingBox();assert.ok(box.y>=0&&box.y+box.height<=viewport.height,'all benefit rows stay visible');
  }
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try{
    const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.clock.install({time:new Date('2026-10-30T04:00:00Z')});
    await page.goto(url);await ready(page);
    assert.equal(await page.evaluate(()=>state.page),'title');assert.equal(await page.locator('#modal[open]').count(),0,'homepage is visible before purchase');
    assert.equal(await page.locator('.title-lobby').count(),1);
    await page.screenshot({path:path.join(out,'home-before-purchase.png')});
    await page.evaluate(()=>{
      localStorage.setItem('pm-purchase-save-sentinel','keep-my-save');
      localStorage.setItem('pm-game-offer-ends-at-v1',String(Date.now()+3*86400000));
    });
    await page.locator('[data-action="start-game"]').click();
    assert.equal(await page.evaluate(()=>state.page),'title','opening purchase does not start a career');
    assert.equal(await page.locator('#modal').getAttribute('class'),'purchase-dialog event-surface');
    assert.equal(await page.locator('.purchase-preview-collage img').count(),3);
    assert.doesNotMatch(await page.locator("#modal").innerText(),/演示|模拟|体验激活码|PM-DEMO/);
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await page.evaluate(()=>document.fonts.check('700 18px "PM UI Sans"','立即购买')),true,'bundled Chinese font loaded');
    assert.equal(await page.locator('.purchase-original del').innerText(),'¥199.00');
    assert.match(await page.locator('.purchase-discount').innerText(),/90% OFF/);
    assert.match(await page.locator('.purchase-saving').innerText(),/179.10/);
    assert.equal(await page.locator('[data-countdown-value]').count(),3);
    const offerEnds=await page.evaluate(()=>Number(localStorage.getItem('pm-game-offer-ends-at-v1')));
    const initialRemaining=offerEnds-await page.evaluate(()=>Date.now());
    assert.ok(initialRemaining>590000&&initialRemaining<=600000,'old long offer is capped to ten minutes');
    const fractions=await page.evaluate(async()=>{
      const read=()=>[...document.querySelectorAll('[data-countdown-value]')].map(el=>Number(el.textContent)).reduce((total,value,index)=>total+value*[6000,100,1][index],0);
      const before=read();await new Promise(resolve=>setTimeout(resolve,55));return {before,after:read()};
    });
    assert.ok(fractions.after<fractions.before&&fractions.before-fractions.after<100,'fractional digits move within one second');
    const remainingBefore=Number(await page.locator('.purchase-countdown').getAttribute('data-remaining'));
    await page.clock.fastForward(2100);
    assert.ok(Number(await page.locator('.purchase-countdown').getAttribute('data-remaining'))<remainingBefore,'countdown actually ticks');
    const primary=await page.locator('#modal [data-purchase="buy"]').boundingBox(),secondary=await page.getByRole('button',{name:'暂不购买',exact:true}).boundingBox();
    assert.ok(primary.width>secondary.width*1.9&&primary.height>secondary.height*1.2,'purchase action is wider and taller than cancel');
    await page.mouse.move(0,0);
    const ctaStyle=await page.locator('#modal [data-purchase="buy"]').evaluate(button=>({background:getComputedStyle(button).backgroundColor,image:getComputedStyle(button).backgroundImage}));
    assert.equal(ctaStyle.background,'rgb(255, 216, 77)');assert.equal(ctaStyle.image,'none','purchase button is solid yellow');
    for(const [width,height] of [[1440,900],[1920,1080],[1366,768],[1280,720],[790,770],[390,844],[360,640],[320,568],[844,390],[667,375],[568,320]]){
      await page.setViewportSize({width,height});await fit(page);
      const currentPrice=await page.locator('.purchase-price').boundingBox(),originalPrice=await page.locator('.purchase-original del').boundingBox();
      assert.ok(originalPrice.x>=currentPrice.x+currentPrice.width-1&&originalPrice.y<currentPrice.y+currentPrice.height,'original price stays to the right on the same line');
      await page.screenshot({path:path.join(out,`modal-${width}x${height}.png`)});
      if(width===1440)await page.locator('.purchase-price-stack').screenshot({path:path.join(out,'price-desktop.png')});
      if(width===1440)await page.locator('#modal .actions').screenshot({path:path.join(out,'footer-desktop.png')});
    }
    await page.reload();await ready(page);await page.locator('[data-action="start-game"]').click();
    assert.equal(await page.evaluate(()=>Number(localStorage.getItem('pm-game-offer-ends-at-v1'))),offerEnds,'reload does not reset the offer deadline');
    await page.keyboard.press('Escape');await page.locator('#modal').waitFor({state:'hidden'});
    assert.equal(await page.evaluate(()=>state.page),'title');
    assert.equal(await page.evaluate(()=>localStorage.getItem('pm-game-access-v1')),null);
    await page.locator('[data-action="start-game"]').click();await page.getByRole('button',{name:'暂不购买',exact:true}).click();
    assert.equal(await page.evaluate(()=>state.page),'title');
    await page.locator('[data-action="start-game"]').click();await page.getByRole('button',{name:'立即购买'}).click();
    assert.equal(await page.locator('#purchase-title').innerText(),'确认购买');
    assert.equal(await page.locator('.contact-qr').count(),0,'buy opens checkout, not code acquisition');
    assert.equal(await page.locator('[data-checkout-price]').innerText(),'¥19.90');
    await page.getByRole('button',{name:'支付宝',exact:true}).click();
    assert.equal(await page.getByRole('button',{name:'支付宝',exact:true}).getAttribute('aria-pressed'),'true');
    for(const [width,height] of [[1440,900],[390,844],[320,568],[844,390],[568,320]]){
      await page.setViewportSize({width,height});await fit(page);
      assert.doesNotMatch(await page.locator('#modal').innerText(),/演示|模拟|激活码/);
      await page.screenshot({path:path.join(out,`checkout-${width}x${height}.png`)});
    }
    await page.getByRole('button',{name:'返回',exact:true}).click();
    await page.getByRole('button',{name:'立即购买'}).click();
    assert.equal(await page.getByRole('button',{name:'支付宝',exact:true}).getAttribute('aria-pressed'),'true');
    await page.locator('[data-purchase="confirm"]').click();
    assert.equal(await page.locator('#purchase-title').innerText(),'购买成功');
    assert.equal(await page.evaluate(()=>localStorage.getItem('pm-game-access-v1')),null);
    await page.locator('[data-purchase="back"]').click();
    await page.getByRole('button',{name:'已有激活码'}).click();
    await page.getByRole('button',{name:'获取激活码',exact:true}).click();
    assert.equal(await page.locator('#purchase-title').innerText(),'获取激活码');
    assert.equal(await page.locator('.contact-content .contact-qr img').count(),2);
    assert.ok((await page.locator('.contact-qr img').first().getAttribute('src')).endsWith('contact-xiaohongshu.png'));
    assert.ok((await page.locator('.contact-qr img').last().getAttribute('src')).endsWith('contact-support.png'));
    assert.equal(await page.locator('[data-purchase="confirm"]').count(),0,'no self-confirmed payment button');
    for(const [width,height] of [[1440,900],[790,770],[390,844],[320,568],[844,390],[568,320]]){
      await page.setViewportSize({width,height});await fit(page);
      for(const qr of await page.locator('.contact-qr img').all())assert.ok(await qr.evaluate(image=>image.complete&&image.naturalWidth>0),'existing contact QR loads');
      assert.doesNotMatch(await page.locator('#modal').innerText(),/演示|模拟|体验激活码|PM-DEMO/);
      await page.screenshot({path:path.join(out,`get-code-${width}x${height}.png`)});
    }
    await page.getByRole('button',{name:'返回',exact:true}).click();
    await page.getByRole('button',{name:'购买游戏',exact:true}).click();
    // Crossing the actual deadline changes the current price and the buy action together.
    await page.clock.fastForward(Math.max(1,offerEnds-await page.evaluate(()=>Date.now())+1100));
    assert.equal(await page.locator('[data-offer-price]').innerText(),'199.00');
    assert.equal(await page.locator('[data-offer-buy-label]').innerText(),'立即购买 · ¥199.00');
    assert.equal(await page.locator('.purchase-original').isVisible(),false);
    assert.equal(await page.locator('.purchase-countdown').getAttribute('data-remaining'),'0');
    assert.match(await page.locator('[data-offer-caption]').innerText(),/优惠已结束/);
    await page.getByRole('button',{name:'立即购买'}).click();
    assert.equal(await page.locator('[data-checkout-price]').innerText(),'¥199.00','checkout receives the restored price');
    await page.getByRole('button',{name:'返回',exact:true}).click();
    await page.setViewportSize({width:1440,height:900});await fit(page);
    await page.screenshot({path:path.join(out,'offer-expired.png')});
    await page.reload();await ready(page);await page.locator('[data-action="start-game"]').click();
    assert.equal(await page.locator('[data-offer-price]').innerText(),'199.00','expired offer stays expired after reload');
    await page.getByRole('button',{name:'已有激活码'}).click();
    const input=page.getByLabel('输入你的激活码'),sample='保留输入 <&" 任意内容';
    assert.equal(await input.inputValue(),'');assert.equal(await input.getAttribute('placeholder'),'请输入激活码');
    assert.doesNotMatch(await page.locator('#modal').innerText(),/PM-DEMO|体验激活码/);
    await input.fill(sample);await page.getByRole('button',{name:'获取激活码',exact:true}).click();
    assert.equal(await page.locator('#purchase-title').innerText(),'获取激活码');
    await page.getByRole('button',{name:'返回',exact:true}).click();assert.equal(await page.getByLabel('输入你的激活码').inputValue(),sample);
    await page.getByRole('button',{name:'获取激活码',exact:true}).click();await page.getByRole('button',{name:'我已有激活码',exact:true}).click();
    assert.equal(await page.getByLabel('输入你的激活码').inputValue(),sample);
    await page.getByLabel('输入你的激活码').fill('   ');await page.getByRole('button',{name:'激活并解锁'}).click();
    assert.equal(await page.getByLabel('输入你的激活码').getAttribute('aria-invalid'),'true');assert.match(await page.locator('#purchase-code-error').innerText(),/请输入激活码/);
    await page.setViewportSize({width:390,height:844});await fit(page);await page.screenshot({path:path.join(out,'activation-modal-mobile.png')});
    await page.getByLabel('输入你的激活码').fill(sample);await page.getByLabel('输入你的激活码').press('Enter');
    assert.equal(await page.locator('#purchase-title').innerText(),'激活成功');assert.equal(await page.locator('#modal input').count(),0);
    assert.equal(await page.evaluate(()=>localStorage.getItem('pm-game-access-v1')),null);
    assert.doesNotMatch(await page.locator('#modal').innerText(),/演示|模拟|体验授权/);
    await fit(page);await page.screenshot({path:path.join(out,'activation-success.png')});
    await page.locator('#modal [data-purchase="enter"]').click();await page.waitForFunction(()=>state.page==='setup');
    await page.reload();await ready(page);assert.equal(await page.evaluate(()=>state.page),'title');assert.equal(await page.locator('#modal[open]').count(),0);
    await page.locator('[data-action="start-game"]').click();await page.waitForFunction(()=>state.page==='setup');
    await page.goto(url+'?purchase=1');await ready(page);await page.locator('[data-action="start-game"]').click();
    await page.getByRole('button',{name:'已有激活码'}).click();await page.getByLabel('输入你的激活码').fill('anything works');await page.getByRole('button',{name:'激活并解锁'}).click();
    await page.locator('#modal [data-purchase="enter"]').click();await page.waitForFunction(()=>state.page==='setup');
    assert.ok(!new URL(page.url()).searchParams.has('purchase'));
    assert.equal(await page.evaluate(()=>localStorage.getItem('pm-purchase-save-sentinel')),'keep-my-save');
    await context.setOffline(true);await page.reload();await ready(page);await page.locator('[data-action="start-game"]').click();await page.waitForFunction(()=>state.page==='setup');await context.setOffline(false);
    // The existing settings/contact window still uses its original navigation and copy.
    await page.evaluate(()=>TitleScreen.openSettings());await page.locator('.audio-contact-card').click();
    assert.equal(await page.locator('#modal.contact-dialog[open]').count(),1);assert.equal(await page.locator('#modal h2').innerText(),'联系我们');
    await page.locator('[data-contact-back]').click();assert.equal(await page.locator('#modal.audio-settings-dialog:not(.contact-dialog)[open]').count(),1);
    assert.deepEqual(errors,[]);await context.close();
    const blocked=await browser.newContext({reducedMotion:'reduce',serviceWorkers:'block'}),blockedPage=await blocked.newPage();
    await blockedPage.addInitScript(()=>{
      const get=Storage.prototype.getItem,set=Storage.prototype.setItem;
      Storage.prototype.getItem=function(key){if(key==='pm-game-access-v1')throw Error('storage disabled');return get.call(this,key);};
      Storage.prototype.setItem=function(key,value){if(key==='pm-game-access-v1')throw Error('storage disabled');return set.call(this,key,value);};
    });
    await blockedPage.goto(url);await ready(blockedPage);await blockedPage.locator('[data-action="start-game"]').click();
    await blockedPage.getByRole('button',{name:'立即购买'}).click();await blockedPage.locator('[data-purchase="confirm"]').click();
    assert.equal(await blockedPage.locator('#purchase-title').innerText(),'购买成功');
    await blockedPage.locator('#modal [data-purchase="enter"]').click();await blockedPage.waitForFunction(()=>state.page==='setup');await blocked.close();
    console.log('PASS: separate checkout and code acquisition; purchase and activation both enter; current/expired checkout prices, fractional countdown, refresh, offline and non-scrolling layouts');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
