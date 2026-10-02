const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu']});const p=await b.newPage({viewport:{width:1600,height:1050}});const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.goto('http://127.0.0.1:8765/dist/office-mvp.html');await p.waitForFunction(()=>!document.querySelector('#office-player-hit').hidden);
await p.evaluate(()=>{OfficeActor.advance(20000);OfficeActor.action('pause');});
await p.locator('[data-office="seat"][data-desk="A03"]').click();await p.locator('[data-office="person"][data-ref="player"]').click();await p.locator('[data-office="close-panel"]').click();
await p.evaluate(()=>{OfficeActor.action('pause');OfficeActor.advance(20000);OfficeActor.action('pause');});
await p.screenshot({path:'.shots/player-near-seat.png',animations:'disabled'});
if(await p.locator('.office-preview-badge').count()!==1)throw Error('preview label missing');
if(await p.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('pm-simulator-career'))))throw Error('preview wrote a save');
console.log(JSON.stringify({errors,preview:true,seat:await p.evaluate(()=>OfficeActor.snapshot().seatKey)}));await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
