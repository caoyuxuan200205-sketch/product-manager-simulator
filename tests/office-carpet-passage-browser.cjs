const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async()=>{
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu']});
  try{
    const page=await browser.newPage({viewport:{width:1600,height:1050}}),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://127.0.0.1:8765/dist/office-mvp.html');
    await page.waitForFunction(()=>window.OfficeDecor&&document.querySelector('.office-decor-floor'),null,{timeout:60000});
    await page.evaluate(()=>{OfficeDecor.action('open');OfficeDecor.action('category',{category:'carpet'});});
    await page.addStyleTag({content:'.office-decor-panel,.office-decor-picker { visibility:hidden !important; }'});
    for(const id of ['warm-greige','charcoal-module','bluegray-herringbone']){
      await page.evaluate(id=>OfficeDecor.action('select',{material:id}),id);
      await page.waitForFunction(id=>{
        const image=document.querySelector('[data-decor-carpet-image]');
        return image?.getAttribute('visibility')==='visible'&&image.getAttribute('href').includes(id);
      },id,{timeout:60000});
      const state=await page.evaluate(()=>{
        const image=document.querySelector('[data-decor-carpet-image]');
        const mask=document.querySelector('#office-carpet-passage-mask');
        return {mask:image.getAttribute('mask'),hole:mask?.querySelector('path')?.getAttribute('d'),background:document.querySelector('.office-background')?.getAttribute('src')};
      });
      assert.equal(state.mask,'url(#office-carpet-passage-mask)');
      assert.equal(state.hole,await page.evaluate(()=>OfficeDecor.CARPET_PASSAGE_PATH));
      assert.match(state.background,/office-floor-v6-passage-clean/);
      await page.screenshot({path:`.shots/carpet-${id}-passage.png`,animations:'disabled'});
    }
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({carpets:3,errors}));
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
