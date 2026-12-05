const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const localRoute=require('./local-game-route.cjs');
const out=path.resolve(__dirname,'../.shots/game-loader-title');fs.mkdirSync(out,{recursive:true});
const sizes=[[3072,1574],[1440,900],[1366,768],[390,844],[360,640],[844,390]];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const context=await browser.newContext({serviceWorkers:'block'}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await localRoute(page);
  // Model an existing browser that can still reuse the previous bootstrap URL.
  let staleRequests=0;
  await page.route('**/game-loader.css?v=1.0.0',async route=>{
   staleRequests++;await route.fulfill({contentType:'text/css',body:'.boot-copy{position:absolute;left:5.5%;bottom:225px}'});
  });
  let releaseImage,releaseScript;
  const imageGate=new Promise(resolve=>releaseImage=resolve),scriptGate=new Promise(resolve=>releaseScript=resolve);
  await page.route('**/assets/office.webp*',async route=>{await imageGate;await route.fallback();});
  await page.route('**/app.js*',async route=>{if(route.request().resourceType()==='script')await scriptGate;await route.fallback();});
  await page.goto('http://127.0.0.1:8765/dist/index.html');
  await page.waitForFunction(()=>document.querySelector('.boot-title-art')?.naturalWidth>0);
  await page.emulateMedia({reducedMotion:'reduce'});
  async function check(phase){
   for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    const info=await page.evaluate(()=>{
     const rect=sel=>{const r=document.querySelector(sel).getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
     return {title:rect('.boot-title-art'),dock:rect('.boot-dock'),brand:rect('.boot-brand'),kicker:rect('.boot-kicker'),copy:rect('.boot-copy')};
    });
    assert.ok(info.title.width>100&&info.title.width<=480,JSON.stringify({phase,width,height,info}));
    for(const r of [info.title,info.dock,info.copy])assert.ok(r.x>=0&&r.y>=0&&r.right<=width+1&&r.bottom<=height+1,JSON.stringify({phase,width,height,r}));
    assert.ok(info.brand.bottom<=info.kicker.y+1,'brand must remain above title copy');
    assert.ok(info.copy.bottom<info.dock.y,'title copy must remain above progress controls');
    await page.screenshot({path:path.join(out,`${phase}-${width}x${height}.png`)});
   }
  }
  await check('preload');releaseImage();
  await page.waitForFunction(()=>GameLoader.status.phase==='initializing'&&GameLoader.status.progress>=98,null,{timeout:60000});
  assert.equal(await page.locator('link[rel="stylesheet"]').count(),1+JSON.parse(fs.readFileSync(path.resolve(__dirname,'../dist/game-assets.json'),'utf8')).styles.length);
  await check('initializing-98');releaseScript();
  await page.waitForFunction(()=>GameLoader.status.phase==='ready',null,{timeout:60000});
  await page.locator('#game-loading').waitFor({state:'detached'});
  assert.equal(await page.locator('.title-logo img').getAttribute('src'),'assets/title-logo-v1.webp');
  assert.equal(staleRequests,0);assert.deepEqual(errors,[]);
  console.log('PASS: title fits six sizes before and after game styles initialize at 98%; old bootstrap URL avoided; homepage uses same artwork');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
