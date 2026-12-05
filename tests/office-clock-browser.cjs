const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async()=>{
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu']});
  try{
    const page=await browser.newPage({viewport:{width:1600,height:1050}}),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://127.0.0.1:8765/dist/office-mvp.html');
    await page.waitForFunction(()=>window.OfficeActor?.snapshot()?.phase==='working',null,{timeout:60000});
    assert.equal(await page.locator('.office-map-footer .office-legend').count(),0);
    assert.equal(await page.locator('.office-map-footer .office-time').count(),1);
    await page.evaluate(()=>{
      const dialog=document.querySelector('#modal');if(dialog?.open)dialog.close();OfficeSocial.close(false);
      if(OfficeDecor.isOpen())OfficeDecor.close(false);
      document.querySelector('.office-people-panel')?.remove();
      if(Career.clock(state.career).paused)Career.clockToggle(state.career);
    });
    const start=await page.evaluate(()=>({minute:Career.clock(state.career).minute,label:document.querySelector('#office-clock-label')?.textContent}));
    assert.match(start.label,/^09:[0-5]\d$/);
    await page.waitForTimeout(1500);
    const running=await page.evaluate(()=>({minute:Career.clock(state.career).minute,paused:Career.clock(state.career).paused,decor:OfficeDecor.isOpen(),social:OfficeSocial.isOpen(),people:!!document.querySelector('.office-people-panel'),modal:document.querySelector('#modal')?.open,clock:document.querySelector('#office-clock-label')?.textContent}));
    assert.ok(running.minute>start.minute,JSON.stringify({start,running}));
    await page.locator('#office-clock-pause').click();
    const paused=await page.evaluate(()=>({minute:Career.clock(state.career).minute,routine:OfficeActor.snapshot().time}));
    await page.waitForTimeout(650);
    const frozen=await page.evaluate(()=>({minute:Career.clock(state.career).minute,routine:OfficeActor.snapshot().time}));
    assert.deepEqual(frozen,paused);
    await page.locator('#office-clock-speed').click();
    assert.equal(await page.evaluate(()=>Career.clock(state.career).speed),2);
    await page.locator('#office-clock-pause').click();
    await page.waitForTimeout(700);
    assert.ok(await page.evaluate(before=>Career.clock(state.career).minute>before,paused.minute));
    await page.evaluate(()=>OfficeSocial.show('talent:25'));
    await page.waitForTimeout(150);
    const reading=await page.evaluate(()=>Career.clock(state.career).minute);
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(()=>Career.clock(state.career).minute),reading,'reading social card holds clock');
    await page.evaluate(()=>OfficeSocial.close(false));
    await page.waitForTimeout(500);
    assert.ok(await page.evaluate(before=>Career.clock(state.career).minute>before,reading));
    await page.evaluate(()=>{const t=Career.clock(state.career);t.minute=1079.5;t.paused=false;});
    await page.waitForFunction(()=>Career.clock(state.career).minute>1080,null,{timeout:5000});
    assert.equal(await page.evaluate(()=>state.career.day),1,'18:00 must not auto-settle the day');
    assert.equal(await page.evaluate(()=>Career.clock(state.career).paused),false);
    assert.equal(await page.evaluate(()=>document.querySelector('#modal').open),false);
    assert.deepEqual(errors,[]);
    await page.screenshot({path:'.shots/office-clock-end-of-day.png',animations:'disabled'});
    console.log(JSON.stringify({start:start.label,end:'18:00后继续流动',paused:false,speed:2,day:1,errors}));
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
