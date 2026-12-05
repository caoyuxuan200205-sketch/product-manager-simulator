const fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=path.resolve(__dirname,'..'),output=path.join(root,'.shots/outcomes/daily-debug.png');
fs.mkdirSync(path.dirname(output),{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
  const logs=[];
  page.on('console',m=>{const t=m.type();if(t==='error'||t==='warning')logs.push(`[console.${t}] ${m.text()}\n${m.location().url}:${m.location().lineNumber}`);});
  page.on('pageerror',e=>logs.push(`[pageerror] ${e.message}\n${e.stack||''}`));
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
  logs.length=0; // 只关注日结流程期间的报错
  await page.evaluate(()=>{
   const orig=window.toast;
   window.toast=function(msg,...rest){
     if(String(msg).includes("'type'")&&!window.__traceDone){window.__traceDone=true;const tr=new Error('TOAST TRACE');console.error('[toast-trace] msg='+msg+'\n'+tr.stack);
       try{const Actor=root.OfficeActor;console.error('[state] following/selected/floors=',JSON.stringify({
         actionArgs:window.__lastFollowArgs||null,
       }));}catch(e){}
     }
     return orig.call(this,msg,...rest);
   };
   const ui=window.OfficeUI,origAction=ui.action.bind(ui);
   ui.action=function(a,d,...r){if(a==='follow-floor'&&!window.__followLogged){window.__followLogged=true;console.error('[follow-floor] d='+JSON.stringify(d));}return origAction(a,d,...r);};
   const c=state.career;
   for(const m of c.spine?.messages||[])if(m.kind==='decision'&&m.resolved==null)m.resolved=0;
   document.getElementById('modal')?.close();state.page='office';render();
   // 直接把时钟推到午夜前一瞬并恢复走时，让 office-actor 帧循环真实触发 advanceOfficeMorning
   const t=Career.clock(c);t.minute=1439.5;t.paused=false;t.settled=false;t.speed=8;
   render();
  });
  await page.locator('.daily-outcome').waitFor({timeout:30000});
  console.log('instrumented:',await page.evaluate(()=>window.handleCareerAction?.toString().includes('daily-debug')));
  // 轮询 toast 是否弹出（报错 toast 会在弹窗打开期间出现）
  let toastHit='';
  for(let i=0;i<20;i++){
    await page.waitForTimeout(300);
    const s=await page.evaluate(()=>{const el=document.getElementById('toast');return el&&el.classList.contains('show')?el.textContent:'';});
    if(s&&s!=='已跳过引导，开始你的第一个工作日。'){toastHit=s;break;}
  }
  await page.waitForTimeout(800);
  const toastText=toastHit||await page.evaluate(()=>{const el=document.getElementById('toast');return el&&el.classList.contains('show')?el.textContent:'';});
  const toastShown=!!toastText;
  await page.screenshot({path:output});
  console.log('=== toast ===');
  console.log('shown:',toastShown,'text:',JSON.stringify(toastText));
  console.log('=== logs ===');
  console.log(logs.join('\n\n')||'(no errors captured)');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
