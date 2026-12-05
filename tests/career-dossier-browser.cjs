const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1672,height:941}}),errors=[];
  await require('./local-game-route.cjs')(page);page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.GAME_URL||'http://127.0.0.1:8765/dist/index.html');await page.waitForFunction(()=>window.GameLoader?.status.phase==='ready',null,{timeout:60000});await page.locator('#game-loading').waitFor({state:'detached'});
  await page.locator('[data-action="start-game"]').click();await page.locator('[data-company-tier="startup"]').click();await page.locator('[data-action="setup-next"]').click();await page.locator('[data-bg-id="cross_grassroots"]').click();
  fs.mkdirSync('.shots/career-dossier',{recursive:true});
  for(const [width,height] of [[1672,941],[1440,900],[1280,720],[1920,1080]]){
   await page.setViewportSize({width,height});
   await page.screenshot({path:`.shots/career-dossier/reference-${width}.png`});
   const sizes=await page.evaluate(()=>Object.fromEntries(['.creation-character','.creation-appearance','.creation-character-copy','.creation-trait-preview','.creation-form','.creation-section-title','.creation-identity-row','.creation-origins','.creation-education','.creation-form-note'].map(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return [s,{height:r.height,y:r.y,client:e.clientHeight,scroll:e.scrollHeight}];})));
   for(const selector of ['.creation-character','.creation-form'])assert.ok(sizes[selector].scroll<=sizes[selector].client+1,`${width}: ${selector} should fit its panel: ${JSON.stringify(sizes[selector])}`);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth+1));
  }
  await page.setViewportSize({width:1280,height:720});
  for(const [name,expected] of [['曹宇轩','Cao Yuxuan'],['陈默','Chen Mo'],['司马光','Sima Guang'],['曹许凌彦','Cao Xulingyan'],['单明','Shan Ming'],['曾乐','Zeng Le'],['欧阳娜娜','Ouyang Nana'],['陳默','Chen Mo'],['Alex Chen','Alex Chen'],['陈Alex','Chen Alex'],['','Your Story'],['曹许凌彦陈默林舒王明','Cao Xulingyanchenmolinshuwangming']]){
   await page.locator('#wizard-name-input').fill(name);
   assert.equal(await page.locator('[data-creation-signature]').textContent(),expected);
   assert.equal(await page.locator('[data-creation-name]').textContent(),name||'未命名角色');
   assert.ok(await page.locator('[data-creation-signature]').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'signature must not clip: '+name+' '+JSON.stringify(await page.locator('[data-creation-signature]').evaluate(el=>({scroll:el.scrollWidth,client:el.clientWidth,font:getComputedStyle(el).fontSize}))));
  }
  await page.locator('#wizard-name-input').fill('曹许凌彦');
  await page.locator('[data-action="setup-look-next"]').click();
  assert.equal(await page.locator('[data-creation-signature]').textContent(),'Cao Xulingyan');
  await page.locator('[data-action="setup-prev"]').click();await page.locator('[data-action="setup-next"]').click();
  assert.equal(await page.locator('[data-creation-signature]').textContent(),'Cao Xulingyan');
  await page.screenshot({path:'.shots/career-dossier/pinyin-signature.png'});
  assert.deepEqual(errors,[]);
  console.log('PASS: four desktop layouts; live pinyin signature, surname/traditional/Latin/mixed/empty names, long signature fit, Chinese name preserved, step and portrait switch retention');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

