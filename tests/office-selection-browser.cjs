const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async()=>{
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu']});
  try{
    const page=await browser.newPage({viewport:{width:1600,height:1050}}),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://127.0.0.1:8765/dist/office-mvp.html');
    await page.waitForFunction(()=>window.OfficeActor?.snapshots().some(a=>a.ref!=='player'&&a.seatKey&&a.ready&&!document.querySelector(`[data-office="actor-select"][data-ref="${a.ref}"]`)?.hidden),null,{timeout:60000});
    const target=await page.evaluate(()=>OfficeActor.snapshots().find(a=>a.ref!=='player'&&a.seatKey&&a.ready&&!document.querySelector(`[data-office="actor-select"][data-ref="${a.ref}"]`)?.hidden));
    await page.locator(`[data-office="actor-select"][data-ref="${target.ref}"]`).click();
    assert.equal(await page.locator('#office-life-person').inputValue(),target.ref);
    assert.match(await page.locator('#office-life-status').textContent(),new RegExp(target.seatKey.replace(':','F / ')));
    assert.deepEqual(await page.evaluate(()=>OfficeActor.selection()),{ref:target.ref,following:true});
    assert.equal(await page.locator(`[data-office="actor-select"][data-ref="${target.ref}"]`).evaluate(el=>el.classList.contains('is-selected')),true);
    assert.equal(await page.locator('.office-social-card').isVisible(),true);
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({selected:target.ref,following:true,errors}));
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
