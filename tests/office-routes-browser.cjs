const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu']});try{
 const p=await b.newPage({viewport:{width:1760,height:1160}}),errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message);});p.on('requestfailed',r=>console.error('REQUEST FAILED',r.url(),r.failure()));
 await p.goto('http://127.0.0.1:8765/dist/office-routes.html');await p.waitForFunction(()=>document.querySelectorAll('#routes .line').length===7);await p.screenshot({path:'.shots/office-routes-overview.png',fullPage:true});
 for(const id of ['meeting','water','lounge','printer','reception','mensRoom','womensRoom']){await p.locator('[data-route="'+id+'"]').click();assert.equal(await p.locator('#routes .line').count(),1);}
 await p.locator('#desk').selectOption('G04');assert.ok((await p.locator('#status').textContent()).includes('G04'));
 await p.goto('http://127.0.0.1:8765/dist/office-mvp.html');await p.waitForFunction(()=>OfficeActor.snapshots().every(a=>a.ready));
 const results=await p.evaluate(()=>{
  const out=[];OfficeActor.advance(30000);
  for(const name of ['meeting','lounge','printer','reception','mensRoom']){
   OfficeActor.action(name,'player');const target=OfficeWalk.SPOTS[name];
   for(let i=0;i<600&&OfficeActor.snapshot().phase!==target.stay;i++)OfficeActor.advance(100);
   out.push({name,phase:OfficeActor.snapshot().phase,point:OfficeActor.snapshot().position});
   OfficeActor.action('return','player');for(let i=0;i<600&&OfficeActor.snapshot().phase!=='working';i++)OfficeActor.advance(100);
  }
  return out;
 });
 assert.deepEqual(results.map(r=>r.phase),['meeting','resting','printing','receiving','usingMensRoom']);assert.deepEqual(errors,[]);console.log(JSON.stringify({results,errors}));
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
