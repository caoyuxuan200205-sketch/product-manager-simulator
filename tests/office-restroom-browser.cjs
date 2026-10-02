const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async()=>{
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu']});
  try{
    const page=await browser.newPage({viewport:{width:1600,height:1050}}),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://127.0.0.1:8765/dist/office-mvp.html');
    await page.waitForFunction(()=>window.OfficeActor?.snapshot()?.phase==='working',null,{timeout:60000});
    const result=await page.evaluate(()=>{
      const actor=OfficeActor,walk=OfficeWalk,states=[];
      actor.action('mensRoom','player');
      for(let i=0;i<900&&actor.snapshot().phase!=='openingMensRoom';i++)actor.advance(100);
      states.push(actor.snapshot().phase);
      actor.advance(250);
      const door=document.querySelector('#office-mensRoom-door');
      const opening={visibility:door.getAttribute('visibility'),transform:door.querySelector('.office-door-leaf').getAttribute('transform')};
      for(let i=0;i<100&&actor.snapshot().phase!=='usingMensRoom';i++)actor.advance(100);
      states.push(actor.snapshot().phase);
      const inside={point:actor.snapshot().position,hidden:document.querySelector('#office-player-hit').hidden};
      for(let i=0;i<200&&actor.snapshot().phase!=='returning';i++)actor.advance(100);
      states.push(actor.snapshot().phase);
      for(let i=0;i<900&&actor.snapshot().phase!=='working';i++)actor.advance(100);
      states.push(actor.snapshot().phase);
      return {states,opening,inside,finish:actor.snapshot().position,room:walk.SPOTS.mensRoom,
        foreground:document.querySelector('.office-furniture-foreground')};
    });
    assert.deepEqual(result.states,['openingMensRoom','usingMensRoom','returning','working']);
    assert.equal(result.opening.visibility,'visible');
    assert.notEqual(result.opening.transform,'matrix(1 0 0 1 0 0)');
    assert.deepEqual(result.inside.point,result.room.inside);
    assert.equal(result.inside.hidden,true);
    assert.equal(result.foreground,null);
    assert.deepEqual(errors,[]);
    await page.evaluate(()=>{OfficeActor.action('water','player');for(let i=0;i<900&&OfficeActor.snapshot().phase!=='drinking';i++)OfficeActor.advance(100);});
    await page.screenshot({path:'.shots/pantry-occlusion.png',animations:'disabled'});
    await page.evaluate(()=>{OfficeActor.action('return','player');for(let i=0;i<900&&OfficeActor.snapshot().phase!=='working';i++)OfficeActor.advance(100);OfficeActor.action('mensRoom','player');for(let i=0;i<900&&OfficeWalk.distance(OfficeActor.snapshot().position,[1280,365])>6;i++)OfficeActor.advance(100);});
    await page.screenshot({path:'.shots/restroom-corridor-crossing.png',animations:'disabled'});
    await page.evaluate(()=>{for(let i=0;i<900&&OfficeActor.snapshot().phase!=='openingMensRoom';i++)OfficeActor.advance(100);OfficeActor.advance(250);});
    await page.screenshot({path:'.shots/restroom-door-open.png',animations:'disabled'});
    console.log(JSON.stringify({states:result.states,door:result.opening,errors}));
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
