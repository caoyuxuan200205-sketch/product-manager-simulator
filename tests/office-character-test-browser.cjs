const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async()=>{
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu']});
  try{
    const page=await browser.newPage({viewport:{width:1500,height:1050}});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    const target=process.argv.includes('--file')?pathToFileURL(path.join(__dirname,'../dist/office-character-test.html')).href:'http://127.0.0.1:8765/dist/office-character-test.html';
    await page.goto(target);
    await page.waitForFunction(()=>window.OfficeCharacterTest?.rows.every(row=>row.status!=='pending'),null,{timeout:120000});
    const result=await page.evaluate(()=>({
      total:OfficeCharacterTest.rows.length,
      ready:OfficeCharacterTest.rows.filter(row=>row.status==='ready').length,
      failed:OfficeCharacterTest.rows.filter(row=>row.status==='error').map(row=>({id:row.id,error:row.error}))
    }));
    assert.equal(result.total,127);assert.equal(result.ready,127);assert.deepEqual(result.failed,[]);
    await page.locator('#character-search').fill('顾子辰');
    assert.equal(await page.locator('.character-card:visible').count(),1);
    await page.locator('.character-card:visible').click();
    await page.waitForFunction(()=>document.querySelector('#selected-id').textContent.includes('#98')&&document.querySelector('#stage').dataset.frame!==undefined);
    await page.locator('[data-mode="drink"]').click();
    await page.locator('[data-direction="northeast"]').click();
    assert.equal(await page.locator('#stage').getAttribute('data-frame'),'23');
    const pixels=target.startsWith('file:')?null:await page.evaluate(()=>{
      const canvas=document.querySelector('#all-frames'),data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
      let opaque=0;for(let i=3;i<data.length;i+=4)if(data[i])opaque++;
      return opaque;
    });
    if(pixels!==null)assert.ok(pixels>100000);
    assert.deepEqual(errors,[]);
    await page.screenshot({path:'.shots/office-character-test.png',animations:'disabled',fullPage:true});
    console.log(JSON.stringify({...result,errors,frame:23,pixels}));
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
