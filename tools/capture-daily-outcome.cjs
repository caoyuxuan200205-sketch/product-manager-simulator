const fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=path.resolve(__dirname,'..'),output=path.join(root,'.shots/outcomes/daily-current.png');
fs.mkdirSync(path.dirname(output),{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
  await require('../tests/local-game-route.cjs')(page);
  await page.route('**/game-assets.json',async route=>{
   const manifest=JSON.parse(fs.readFileSync(path.join(root,'dist/game-assets.json'),'utf8'));
   manifest.resources=manifest.resources.filter(r=>/\.(?:js|css)(?:\?|$)/.test(r.url));
   manifest.totalBytes=manifest.resources.reduce((n,r)=>n+r.bytes,0);
   await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(manifest)});
  });
  await page.goto('http://127.0.0.1:8765/dist/index.html');
  await page.locator('[data-action="start-game"]').click({timeout:90000});
  await page.locator('[data-action="setup-next"]').click();
  await page.locator('[data-action="setup-confirm"]').click();
  await page.locator('[data-onboarding="skip"]').click();
  await page.evaluate(()=>{
   const c=state.career;
   for(const m of c.spine?.messages||[])if(m.kind==='decision'&&m.resolved==null)m.resolved=0;
   document.getElementById('modal')?.close();state.page='office';render();handleCareerAction('career-next',{});
   OfficeUI.showFloor(3);render();renderDayAdvance();document.getElementById('toast')?.classList.remove('show');
  });
  await page.locator('.daily-outcome').waitFor();
  await page.waitForTimeout(800);
  await page.screenshot({path:output});
  console.log(output);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
