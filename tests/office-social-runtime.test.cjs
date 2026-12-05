// No browser: exercise the real actor frame loop with a minimal canvas/DOM adapter.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function boot(){
  const context=new Proxy({},{get:(obj,key)=>obj[key]??(()=>{}),set:(obj,key,value)=>(obj[key]=value,true)});
  const element=()=>({isConnected:true,style:{},dataset:{},classList:{toggle(){}},setAttribute(){},appendChild(){},remove(){this.isConnected=false;},getContext:()=>context,clientWidth:1536,width:1536,height:1024});
  const elements=new Map(),hits=['player','talent:0'].map(ref=>({...element(),dataset:{ref}}));
  const host={...element(),querySelector:key=>{if(key.endsWith('-door'))return null;if(!elements.has(key))elements.set(key,element());return elements.get(key);},
    querySelectorAll:key=>key==='[data-office="actor-select"]'?hits:[]};
  const callbacks=new Map(),microtasks=[];let seq=0,time=0,persisted=0,renders=0;
  const ctx={console,performance:{now:()=>time},Image:class{constructor(){this.complete=true;this.naturalWidth=1024;}},
    document:{hidden:false,querySelector:selector=>selector==='.office-page'?host:null,createElement:element},
    requestAnimationFrame:fn=>{callbacks.set(++seq,fn);return seq;},cancelAnimationFrame:id=>callbacks.delete(id),
    queueMicrotask:fn=>microtasks.push(fn),persistCareer:()=>persisted++,toast:()=>{}};
  ctx.window=ctx;vm.createContext(ctx);
  for(const name of ['career','office','office-walk','office-interaction','office-social','office-actor'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',name+'.js'),'utf8'),ctx);
  ctx.people=[{id:0,name:'测试同事',portraitId:1,state:'已入职',role:'算法工程师',channel:'hr',skills:[]}];
  const c=ctx.Career.init(ctx.people);c.spine={pressure:30};ctx.state={career:c,page:'office'};
  ctx.OfficeCharacters={resolve:m=>({id:m.ref==='player'?'player':1,src:m.ref+'.png',frames:Array.from({length:24},()=>({sx:0,sy:0,sw:50,sh:100,height:80,anchorX:25}))})};
  ctx.Office.assign(c,ctx.people,3,'A01','player');ctx.Office.assign(c,ctx.people,3,'G04','talent:0');
  c.office.attendance={day:c.day,arrived:{player:true,'talent:0':true}};
  ctx.render=()=>{renders++;ctx.OfficeActor.mount(c,3);};ctx.OfficeActor.mount(c,3);
  function step(){
    const entry=callbacks.entries().next().value;assert.ok(entry,'frame must remain scheduled');callbacks.delete(entry[0]);time+=100;entry[1](time);
    while(microtasks.length)microtasks.shift()();assert.equal(callbacks.size,1,'only one animation loop after redraw');
  }
  function until(condition){for(let i=0;i<1000&&!condition();i++)step();assert.ok(condition());}
  until(()=>ctx.OfficeActor.snapshot().phase==='working'&&ctx.OfficeActor.snapshot('talent:0').phase==='working');
  return {ctx,c,step,until,counts:()=>({persisted,renders})};
}
test('手动移动后实际停留 5 秒再回工位，常速和四倍速一致',()=>{
  for(const speed of [1,4]){
    const {ctx,c,step,until}=boot(),A=ctx.OfficeActor;c.officeClock.speed=speed;
    assert.equal(A.movePlayerTo([850,800],3),true);
    until(()=>A.snapshot().phase==='atPoint');
    for(let i=0;i<49;i++)step();
    assert.equal(A.snapshot().phase,'atPoint');assert.equal(A.snapshot().elapsed,4900);
    step();assert.equal(A.snapshot().phase,'returning');
    until(()=>A.snapshot().phase==='working');
  }
});

test('工作中直接接水会自动挂起产出，回工位后续上且不改手动暂停状态',()=>{
  const {ctx,c,step,until}=boot(),A=ctx.OfficeActor;
  ctx.document.addEventListener=()=>{};
  for(const name of ['project','work-activities'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',name+'.js'),'utf8'),ctx);
  ctx.people.forEach(p=>p.archetype={realAbilities:{product:75,ai:75,data:75,execution:75}});
  ctx.Project.createProduct(c,ctx.people,{name:'自动恢复验证',category:'work',audience:'sales',job:'followup',scope:'focus'});const t=c.project.tasks[0];
  ctx.Project.assignSeat(c,ctx.people,t.id,1,'player');t.effort=100000;
  until(()=>t.progress>0);const before=t.progress,a=ctx.WorkActivities.sync(c).find(a=>a.actors.includes('player'));
  A.action('water','player');assert.equal(A.snapshot().phase,'toPantry');
  until(()=>A.snapshot().phase==='working');assert.equal(t.progress,before);assert.equal(a.paused,false);
  step();assert.ok(t.progress>before);
  A.entries().find(a=>a.member.ref==='talent:0').routine.restoreAtWork();const chatting=t.progress;
  A.beginInteraction('talent:0','chat','recent');until(()=>!A.interaction());until(()=>A.snapshot().phase==='working');
  assert.equal(t.progress,chatting);step();assert.ok(t.progress>chatting);
  a.paused=true;const paused=t.progress;A.action('water','player');until(()=>A.snapshot().phase==='working');
  step();assert.equal(t.progress,paused);assert.equal(a.paused,true);
});

test('轻社交动画不扣行动力且时钟自然推进，刷新资源栏后继续交谈并恢复工位',()=>{
  const {ctx,c,until,counts}=boot(),A=ctx.OfficeActor;
  A.beginInteraction('talent:0','chat','recent');assert.equal(c.ap,6);
  until(()=>A.interaction()?.state==='talking');assert.equal(c.ap,6);
  assert.equal(counts().persisted,1);assert.equal(counts().renders,1);
  assert.equal(ctx.OfficeSocial.relationship(c,'talent:0').history.length,1);
  const minute=c.officeClock.minute;
  until(()=>!A.interaction());assert.ok(c.officeClock.minute>minute,'轻社交不能冻结工作时钟');
  until(()=>A.snapshot().phase==='working'&&A.snapshot('talent:0').phase==='working');assert.equal(c.ap,6);
});
test('打招呼先走近再对话，零行动力可用，属性气泡延时上浮且刷新后不重复结算',()=>{
  const {ctx,c,step,until,counts}=boot(),A=ctx.OfficeActor;c.ap=0;
  const before=A.snapshot().position.slice();A.beginInteraction('talent:0','greet','hello');
  assert.equal(ctx.OfficeSocial.relationship(c,'talent:0').affection,20);assert.equal(A.effects().length,0);
  until(()=>A.snapshot().position.some((v,i)=>v!==before[i]));assert.notDeepEqual(A.snapshot().position,before);
  until(()=>A.interaction()?.state==='talking');assert.equal(A.snapshot().phase,'socialGreeting');assert.equal(c.ap,0);
  assert.equal(ctx.OfficeSocial.relationship(c,'talent:0').affection,21);assert.equal(A.effects().length,1);
  const effect=A.effects()[0];assert.equal(effect.text,'好感度 +1');assert.ok(effect.age<0);
  until(()=>A.effects().some(e=>e.age>=0));
  const age=A.effects()[0].age;A.mount(c,3);assert.equal(A.effects()[0].age,age);
  until(()=>!A.interaction());until(()=>A.snapshot().phase==='working'&&A.snapshot('talent:0').phase==='working');
  assert.equal(A.effects().length,0);assert.ok(counts().persisted>=1);
  assert.equal(ctx.OfficeSocial.relationship(c,'talent:0').history.length,1);
  A.beginInteraction('talent:0','greet','hello');until(()=>A.interaction()?.state==='talking');
  assert.equal(A.effects().length,0);assert.equal(ctx.OfficeSocial.relationship(c,'talent:0').affection,21);
});
test('亲密互动靠近后进入专属状态、记录好感收益，限制在会合时再次校验',()=>{
  for(const [kind,phase,affection] of [['holdHands','socialHoldingHands',45],['hug','socialHugging',65],['kiss','socialKissing',85]]){
    const {ctx,c,until}=boot(),A=ctx.OfficeActor;
    c.office.social={version:1,relationships:{'talent:0':{affection}}};
    A.beginInteraction('talent:0',kind,'invite');until(()=>A.interaction()?.state==='talking');
    assert.equal(A.snapshot().phase,phase);assert.equal(A.interaction().result.emote,kind);assert.equal(c.ap,6);
    until(()=>!A.interaction());
  }
  const {ctx,c,until}=boot(),A=ctx.OfficeActor;
  c.office.social={version:1,relationships:{'talent:0':{affection:90}}};
  A.beginInteraction('talent:0','kiss','invite');ctx.people[0].socialPreferences={kiss:false};
  until(()=>!A.interaction());assert.equal(c.ap,6);assert.equal(A.effects().length,0);
});
test('取消、离开页面、改工位和跨日都能中断尚未开始的互动，不扣行动力',()=>{
  for(const mode of ['cancel','leave','move','day']){
    const {ctx,c,step}=boot(),A=ctx.OfficeActor;A.beginInteraction('talent:0','drink','break');step();
    if(mode==='cancel')A.cancelInteraction();
    if(mode==='leave')A.stop();
    if(mode==='move'){ctx.Office.assign(c,ctx.people,4,'B01','talent:0');A.mount(c,3);}
    if(mode==='day'){c.day++;step();}
    assert.equal(A.interaction(),null);assert.equal(c.ap,6);assert.equal(ctx.OfficeSocial.relationship(c,'talent:0').history.length,0);
  }
});
