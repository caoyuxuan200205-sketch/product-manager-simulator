const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict');

(async()=>{
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu']});
  try{
    const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://127.0.0.1:8765/dist/index.html');
    await page.evaluate(()=>{
      state.career=Career.init(people);
      state.career.company={id:'bigtech',name:'星云集团'};
      state.career.player={name:'陈默',gender:'男'};
      state.page=state.lastGamePage='office';render();
    });
    for(const [floor,art,name] of [[1,'office-floor-1f-lobby-v1.png','大堂'],[2,'office-floor-2f-restaurant-v1.png','员工餐厅'],[3,'office-floor-v6-passage-clean.png','产品']]){
      await page.locator(`[data-office="floor"][data-floor="${floor}"]`).click();
      await page.locator('.office-background').evaluate(image=>image.decode());
      assert.match(await page.locator('.office-background').getAttribute('src'),new RegExp(art.replaceAll('.','\\.')));
      assert.match(await page.locator('.office-floor-name').textContent(),new RegExp(name));
      assert.equal(await page.locator('.office-seat').count(),floor<3?0:28);
      assert.equal(await page.locator('.office-stairs').count(),1);
      assert.equal(await page.locator('.office-map-footer #office-clock-label').count(),1);
      await page.screenshot({path:`.shots/office-floor-${floor}.png`,animations:'disabled'});
    }
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({checks:'lobby, restaurant, office artwork; seats; stairs; clock',errors}));
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
