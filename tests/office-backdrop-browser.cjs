const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async()=>{
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu']});
  try{
    const page=await browser.newPage({viewport:{width:1600,height:1050}}),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://127.0.0.1:8765/dist/office-mvp.html');
    await page.waitForFunction(()=>document.querySelector('.office-background')?.complete,null,{timeout:60000});
    const colors=await page.evaluate(()=>{
      document.querySelector('.office-canvas').style.width='80%';
      return {outer:getComputedStyle(document.querySelector('.main')).backgroundColor,
        map:getComputedStyle(document.querySelector('.office-map-panel')).backgroundColor};
    });
    assert.equal(colors.outer,'rgb(229, 240, 232)');
    assert.equal(colors.map,colors.outer);
    assert.deepEqual(errors,[]);
    await page.screenshot({path:'.shots/office-matched-backdrop.png',animations:'disabled'});
    console.log(JSON.stringify({colors,errors}));
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
