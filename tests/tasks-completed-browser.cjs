const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium}=require('C:/Users/24203/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});try{
 const p=await b.newPage({serviceWorkers:'block'}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',r=>r.abort());await require('./local-game-route.cjs')(p);
 await p.goto('http://127.0.0.1:8765/dist/index.html');await p.locator('[data-action="start-game"]').click({timeout:90000});await p.locator('[data-action="setup-next"]').click();await p.locator('[data-action="setup-confirm"]').click();await p.locator('[data-onboarding="skip"]').click();
 await p.evaluate(()=>{const t=Tasks.ensure(state.career);t.completed.M01={day:1};t.claimed.M01=true;t.completed.M02={day:1};delete t.claimed.M02;state.page='tasks';state.taskChapter=0;state.taskTab='main';render();});
 fs.mkdirSync('.shots/tasks-completed',{recursive:true});
 for(const width of [1440,390]){
  await p.setViewportSize({width,height:900});
  const cards=await p.locator('.task-list .task-card').evaluateAll(es=>es.map(e=>({id:e.dataset.taskCard,done:e.classList.contains('task-done'),height:e.getBoundingClientRect().height})));
  let seen=false;for(const c of cards){if(c.done)seen=true;else assert.equal(seen,false,'unfinished cards must precede completed');}
  assert.equal(cards.at(-1).id,'M01');assert.ok(cards.filter(c=>c.done).every(c=>c.height<115));
  assert.equal(await p.locator('.task-compact :is(.task-progress,.task-numbers,p)').count(),0);
  assert.equal(await p.locator('[data-task-card="M02"] [data-task-action="claim"]').count(),1);
  await p.locator('[data-task-card="M01"]').scrollIntoViewIfNeeded();await p.screenshot({path:`.shots/tasks-completed/main-${width}.png`});
 }
 const cash=await p.evaluate(()=>state.career.cash);await p.locator('[data-task-card="M02"] [data-task-action="claim"]').click();
 assert.equal(await p.evaluate(()=>state.career.cash),cash+60);assert.equal(await p.locator('[data-task-card="M02"] [data-task-action="claim"]').count(),0);
 if(await p.locator('.reward-continue').count())await p.locator('.reward-continue').click();
 await p.evaluate(()=>{const t=Tasks.ensure(state.career);for(let i=1;i<=6;i++){t.completed['S-days-'+i]={day:1};t.claimed['S-days-'+i]=true;}state.taskTab='side';render();});
 assert.equal(await p.locator('.task-grid .task-card').last().getAttribute('data-task-chain'),'days');assert.equal(await p.locator('[data-task-chain="days"].task-compact').count(),1);
 assert.deepEqual(errors,[]);console.log('Passed: completed tasks sorted last, compact desktop/mobile, pending rewards claimable once, fully completed side chains compacted');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
