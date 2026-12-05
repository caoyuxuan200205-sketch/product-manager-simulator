const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=path.resolve(__dirname,'../.shots/office-3d-integration');fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader']});
 try {
  const page=await browser.newPage({viewport:{width:1600,height:1100}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8765/dist/office-mvp.html?v=game-2');
  await page.evaluate(()=>{state.career.spine.messages=[];officePreview=false;setStoredActiveSlot(1);persistCareer();});
  await page.locator('[data-office="renderer"]').click();await page.waitForFunction(()=>Office3DGame.current?.clock,{timeout:45000});
  await page.locator('[data-office="floor"][data-floor="3"]').click();await page.waitForFunction(()=>Office3DGame.current?.floor===3&&Office3DGame.current?.clock);
  // This suite isolates player/business interactions; world-browser covers autonomy.
  await page.evaluate(()=>Office3DGame.world.auto=false);
  const advance=async(seconds)=>page.evaluate(seconds=>Office3DGame.current.api.advance(seconds),seconds);
  const until=async(condition)=>page.evaluate(condition=>{
   const e=Office3DGame.current;
   for(let n=0;n<2400;n++){
    const s=e.control.snapshot();
    if(condition==='talking'?s?.state==='talking':condition==='done'?!s:!s&&e.api.actors.every(a=>['working','idle'].includes(a.state)))return;
    e.api.advance(.1);
   }
   throw Error(JSON.stringify({time:Career.clock(e.c),holds:Office3DGame.isOpen(),session:e.control.snapshot(),actors:e.api.life()}));
  },condition);
  await until('all');
  const refs=await page.evaluate(()=>{
   const roster=Office.roster(state.career,people),actors=Office3DGame.current.api.actors;
   return {intern:actors.find(a=>roster.find(m=>m.ref===a.ref)?.kind==='intern').ref,colleague:actors.find(a=>roster.find(m=>m.ref===a.ref)?.kind==='colleague').ref};
  });
  const select=async(ref)=>{
   const name=await page.evaluate(ref=>{const e=Office3DGame.current,a=e.api.actors.find(a=>a.ref===ref);e.api.focus(a.position.x,a.position.z,3);e.api.advance(0);return a.name;},ref);
   await page.locator('.person-label').filter({hasText:name}).click();
  };
  const run=async(ref,kind,topic)=>{
   await select(ref);await page.locator(`[data-kind-category="${kind}"]`).click();await page.locator(`[data-chat-kind="${kind}"][data-topic="${topic}"]`).click();await until('talking');
   const minute=await page.evaluate(()=>Career.clock(state.career).minute);await advance(1);assert.equal(await page.evaluate(()=>Career.clock(state.career).minute),minute,'dialogue holds workday time');
   await page.screenshot({path:path.join(out,kind+'.png')});await until('done');await page.locator('[data-close-person]').click();await until('all');
  };
  await select(refs.intern);
  const held=await page.evaluate(()=>Career.clock(state.career).minute);await advance(5);assert.equal(await page.evaluate(()=>Career.clock(state.career).minute),held,'profile reading holds clock');
  assert.equal(await page.locator('[data-kind-category="hug"]').isDisabled(),true);
  await page.locator('[data-close-person]').click();
  const beforeGuide=await page.evaluate(ref=>{const p=people.find(p=>'talent:'+p.id===ref);return {ap:state.career.ap,xp:p.development.xp.product,ability:p.archetype.realAbilities.product};},refs.intern);
  await run(refs.intern,'guide','product');
  const guided=await page.evaluate(ref=>{const p=people.find(p=>'talent:'+p.id===ref);return {ap:state.career.ap,xp:p.development.xp.product,ability:p.archetype.realAbilities.product,day:p.development.guidedDay};},refs.intern);
  assert.equal(guided.ap,beforeGuide.ap-1);assert.equal(guided.day,1);assert.ok(guided.xp!==beforeGuide.xp||guided.ability>beforeGuide.ability);
  await select(refs.intern);assert.equal(await page.locator('[data-kind-category="guide"]').isDisabled(),true);await page.locator('[data-close-person]').click();
  await run(refs.intern,'drink','break');assert.equal(await page.evaluate(()=>Office3DGame.current.api.simulation.owners.has('water')),false);
  await run(refs.colleague,'advice','professional');
  await page.evaluate(ref=>{const c=state.career,r=OfficeSocial.relationship(c,ref);r.affection=90;c.office.social.relationships[ref]=r;},refs.intern);
  await run(refs.intern,'hug','invite');
  assert.equal(await page.evaluate(()=>state.career.ap),beforeGuide.ap-4);
  // Pause is shared with the career clock; drafts and readers preserve it.
  await page.locator('#office-clock-pause').click();
  const frozen=await page.evaluate(()=>({minute:Career.clock(state.career).minute,time:Office3DGame.current.api.simulation.time}));await advance(10);
  assert.deepEqual(await page.evaluate(()=>({minute:Career.clock(state.career).minute,time:Office3DGame.current.api.simulation.time})),frozen);
  await page.locator('#office-clock-speed').click();assert.equal(await page.evaluate(()=>Career.clock(state.career).speed),2);
  await page.locator('#office-clock-pause').click();await advance(2);assert.ok(await page.evaluate(()=>Career.clock(state.career).minute)>frozen.minute+2.9);
  await page.locator('#start-edit').click();const editMinute=await page.evaluate(()=>Career.clock(state.career).minute);await advance(5);assert.equal(await page.evaluate(()=>Career.clock(state.career).minute),editMinute);await page.locator('#cancel').click();
  // Real message renderer and decision handler, anchored at the projected desk.
  await page.evaluate(()=>{
   const c=state.career;c.spine.messages=[{id:99001,day:c.day,from:'hr',kind:'decision',subject:'确认你的选择',text:'请确认本次安排。',read:false,resolved:null,options:[{label:'收到，我来处理',trust:1,pressure:0,wellbeing:0}]}];c.spine.msgSeq=99001;
   Office3DGame.locateDesk();OfficeMessages.tick(performance.now(),true);
  });
  await page.locator('dialog.meeting-dialog[open]').waitFor();assert.equal(await page.evaluate(()=>OfficeMessages.isOpen()),false);
  const readMinute=await page.evaluate(()=>Career.clock(state.career).minute);await advance(10);assert.equal(await page.evaluate(()=>Career.clock(state.career).minute),readMinute);
  await page.screenshot({path:path.join(out,'message.png')});
  await page.locator('dialog.meeting-dialog [data-meeting="choose"]').click();assert.equal(await page.evaluate(()=>state.career.spine.messages.find(m=>m.id===99001).resolved),0);
  assert.equal(await page.locator('dialog.meeting-dialog .wm-response').count(),1);
  await page.locator('.wm-footer [data-meeting="leave"]').click();assert.equal(await page.evaluate(()=>Career.clock(state.career).paused),false);await advance(1);assert.ok(await page.evaluate(()=>Career.clock(state.career).minute)>readMinute);
  // A completed task notification follows the existing task and review handlers.
  const task=await page.evaluate(()=>{
   const c=state.career;if(!c.product)Project.createProduct(c,people,{name:'集成验收产品'});
   const pr=c.projects.find(p=>p.kind==='main'&&!p.settled),t=pr.tasks[0];t.status='待验收';t.progress=t.effort;t.contributed=t.effort;t.qualityTotal=t.effort*90;
   const m={id:++c.spine.msgSeq,day:c.day,from:'boss',kind:'alert',subject:'任务待验收',text:'请查看任务成果。',read:false,projectTarget:{projectId:pr.id,productId:pr.productId,taskId:t.id}};c.spine.messages.push(m);OfficeMessages.open(m.id);
   return {project:pr.id,id:t.id,ap:c.ap};
  });
  await page.locator('.desk-message [data-action="message-open-project"]').click();assert.equal(await page.evaluate(()=>state.page),'projects');assert.equal(await page.evaluate(()=>Office3DGame.current),null);
  const taskCard=page.locator(`[id="project-task-${encodeURIComponent(task.project)}-${encodeURIComponent(task.id)}"]`);await taskCard.waitFor();
  await taskCard.locator('[data-action="project-review"]').click();
  assert.equal(await page.evaluate(id=>Project.task(state.career,id).status,task.id),'已验收');assert.equal(await page.evaluate(()=>state.career.ap),task.ap-1);
  await page.locator('[data-page="office"]').click();await page.waitForFunction(()=>Office3DGame.current?.clock);assert.equal(await page.locator('.desk-message.expanded').count(),0,'returning from task review does not replay the handled notification');
  assert.equal(await page.evaluate(id=>Project.task(state.career,id).status,task.id),'已验收');
  // 18:00 continues into the evening without settling the day.
  await page.evaluate(()=>{const t=Career.clock(state.career);t.minute=1079.8;t.paused=false;});await advance(1);
  assert.ok(await page.evaluate(()=>Career.clock(state.career).minute>1080));assert.equal(await page.evaluate(()=>state.career.day),1);assert.equal(await page.locator('#modal').isVisible(),false);
  await page.screenshot({path:path.join(out,'day-end.png')});
  const persisted=await page.evaluate(()=>{persistCareer();const c=Career.load(localStorage,1).state.career;return {minute:Career.clock(c).minute,ap:c.ap};});assert.ok(persisted.minute>1080);
  await page.evaluate(()=>document.querySelector('#modal').close());await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.screenshot({path:path.join(out,'mobile.png'),fullPage:true});assert.deepEqual(errors,[]);
  console.log(JSON.stringify({ok:true,checks:['guidance','pantry rendezvous','advice','intimacy gates','clock holds and speed','message decision','task review round trip','18:00 and save','mobile'],screenshots:out}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
