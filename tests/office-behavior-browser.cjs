const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async()=>{
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu']});
  try{
    const page=await browser.newPage({viewport:{width:1600,height:1050}}),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://127.0.0.1:8765/dist/office-mvp.html');
    await page.waitForFunction(()=>window.OfficeBehaviorTest&&OfficeActor.snapshots().some(actor=>actor.ref==='player'&&actor.ready));
    assert.match(await page.locator('.office-background').getAttribute('src'),/office-floor-v6-passage-clean\.png/);
    assert.equal(await page.evaluate(()=>OfficePreviewStage.characters().length),127);
    assert.equal(await page.locator('#behavior-test-toggle').count(),0);
    await page.locator('#office-dev-toggle').click();
    await page.locator('[data-office="actor-dev-lab"]').click();
    assert.equal(await page.locator('#behavior-test-panel').isVisible(),true);
    assert.equal(await page.locator('[data-single="mensRoom"], [data-single="womensRoom"]').count(),2);
    await page.locator('[data-test="stage"]').click();
    await page.waitForFunction(()=>document.querySelector('#behavior-test-message').textContent.includes('已触发'),null,{timeout:30000});
    const refs=await page.evaluate(()=>OfficeBehaviorTest.selected().refs);
    assert.equal(refs.length,2);
    assert.deepEqual(await page.evaluate(()=>OfficeActor.previewTest.scripts()),{chat:5,guide:4,drink:3,argue:5,fight:5,romance:5,affair:5,hallway:8});
    await page.locator('#test-pair-script').selectOption('1');
    await page.locator('[data-pair="affair"]').click();
    await page.waitForFunction(()=>OfficeActor.previewTest.status().ambient.some(item=>item.cls==='fight'&&item.rounds===5&&item.round===1),null,{timeout:30000});
    await page.waitForFunction(()=>OfficeActor.previewTest.status().ambient.some(item=>item.round===2),null,{timeout:15000});
    await page.waitForFunction(()=>document.querySelector('#behavior-test-state').textContent.includes('第 2/5 回合'));
    assert.match(await page.locator('#behavior-test-state').textContent(),/第 2\/5 回合/);
    await page.locator('#test-pair-script').selectOption('2');
    await page.locator('[data-pair="affair"]').click();
    await page.waitForFunction(()=>OfficeActor.previewTest.status().ambient.some(item=>item.cls==='fight'&&item.rounds===4&&item.round===1),null,{timeout:30000});
    await page.waitForFunction(()=>[...document.querySelectorAll('.office-conversation-bubble.fight:not([hidden])')].some(el=>el.textContent.includes('合照')),null,{timeout:5000});
    assert.equal((await page.locator('.office-conversation-bubble.fight:not([hidden])').first().textContent()).includes('{name}'),false);
    await page.locator('[data-pair="argue"]').click();
    await page.waitForFunction(()=>OfficeActor.previewTest.status().ambient.some(item=>item.kind==='argue'),null,{timeout:30000});
    await page.waitForFunction(()=>OfficeActor.previewTest.status().ambient.some(item=>item.state==='talking'),null,{timeout:30000});
    await page.locator('[data-pair="fight"]').click();
    await page.waitForFunction(()=>OfficeActor.previewTest.status().ambient.some(item=>item.cls==='fight'),null,{timeout:30000});
    await page.locator('[data-event="complaint"]').click();
    await page.waitForFunction(()=>!!document.querySelector('.office-conversation-bubble.queue:not([hidden])'),null,{timeout:30000});
    assert.equal(await page.evaluate(()=>OfficeActor.previewTest.status().complaints.length),1);
    await page.locator('[data-event="queue"]').click();
    await page.waitForFunction(()=>OfficeActor.previewTest.status().queue.length===1,null,{timeout:30000});
    await page.locator('[data-event="mumble"]').click();
    await page.waitForFunction(()=>!!OfficeActor.previewTest.status().mumble,null,{timeout:30000});
    await page.locator('[data-player="greet"]').click();
    await page.waitForFunction(()=>OfficeActor.previewTest.status().player?.kind==='greet',null,{timeout:30000});
    for(const kind of ['chat','guide','drink','romance','affair','hallway']){
      const result=await page.evaluate(kind=>{
        const refs=OfficeBehaviorTest.selected().refs;
        return OfficeActor.previewTest.pair(refs[0],refs[1],kind);
      },kind);
      assert.equal(result.type,kind);
    }
    for(const command of ['water','return','meeting','lounge','printer','reception','mensRoom','stroll','pause','pause']){
      assert.equal(typeof await page.evaluate(command=>OfficeActor.previewTest.command(OfficeBehaviorTest.selected().refs[0],command),command),'string');
    }
    for(const kind of ['chat','drink','guide','holdHands','hug','kiss']){
      const session=await page.evaluate(kind=>OfficeActor.previewTest.player(OfficeBehaviorTest.selected().refs[1],kind),kind);
      assert.equal(session.kind,kind);
    }
    await page.locator('#test-person-b').selectOption('178');
    await page.locator('[data-test="stage"]').click();
    await page.waitForFunction(()=>document.querySelector('#behavior-test-message').textContent.includes('已触发'),null,{timeout:30000});
    const special=await page.evaluate(()=>{
      const ref=OfficeBehaviorTest.selected().refs[1],actor=OfficeActor.snapshots().find(item=>item.ref===ref);
      return {ref,source:actor?.source,ready:actor?.ready};
    });
    assert.equal(special.ready,true);assert.ok(special.source.includes('wen-qing'));
    assert.equal(typeof await page.evaluate(()=>OfficeActor.previewTest.command(OfficeBehaviorTest.selected().refs[1],'womensRoom')),'string');
    const advice=await page.evaluate(()=>OfficeActor.previewTest.player(OfficeBehaviorTest.selected().refs[1],'advice'));
    assert.equal(advice.kind,'advice');
    for(const command of ['water','stroll','return']){
      await page.locator(`[data-all="${command}"]`).click();
      await page.waitForFunction(()=>document.querySelector('#behavior-test-message').textContent.includes('全体活动：已触发'));
    }
    assert.equal(await page.evaluate(()=>Object.keys(localStorage).some(key=>key.startsWith('pm-simulator-career'))),false);
    assert.deepEqual(errors,[]);
    await page.screenshot({path:'.shots/office-behavior-test.png',animations:'disabled'});
    await page.goto('http://127.0.0.1:8765/dist/office-mvp.html?behavior=1');
    await page.waitForFunction(()=>window.OfficeBehaviorTest&&document.querySelector('#behavior-test-panel')&&!document.querySelector('#behavior-test-panel').hidden);
    console.log(JSON.stringify({characters:127,refs,special,errors}));
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1);});
