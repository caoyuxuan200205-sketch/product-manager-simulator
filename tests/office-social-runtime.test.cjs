// No browser: exercise the real actor frame loop with a minimal canvas/DOM adapter.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function boot(){
  const context=new Proxy({},{get:(obj,key)=>obj[key]??(()=>{}),set:(obj,key,value)=>(obj[key]=value,true)});
  const element=()=>({isConnected:true,style:{},dataset:{},classList:{toggle(){}},setAttribute(){},appendChild(){},remove(){this.isConnected=false;},getContext:()=>context,clientWidth:1536,width:1536,height:1024});
  const elements=new Map(),hits=['player','talent:0'].map(ref=>({...element(),dataset:{ref}}));
  const host={...element(),querySelector:key=>{if(!elements.has(key))elements.set(key,element());return elements.get(key);},
    querySelectorAll:key=>key==='[data-office="actor-select"]'?hits:[]};
  const callbacks=new Map(),microtasks=[];let seq=0,time=0,persisted=0,renders=0;
  const ctx={console,performance:{now:()=>time},Image:class{constructor(){this.complete=true;this.naturalWidth=1024;}},
    document:{hidden:false,querySelector:()=>host,createElement:element},
    requestAnimationFrame:fn=>{callbacks.set(++seq,fn);return seq;},cancelAnimationFrame:id=>callbacks.delete(id),
    queueMicrotask:fn=>microtasks.push(fn),persistCareer:()=>persisted++,toast:()=>{}};
  ctx.window=ctx;vm.createContext(ctx);
  for(const name of ['career','office','office-walk','office-interaction','office-social','office-actor'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',name+'.js'),'utf8'),ctx);
  ctx.people=[{id:0,name:'测试同事',portraitId:1,state:'已入职',role:'算法工程师',channel:'hr',skills:[]}];
  const c=ctx.Career.init(ctx.people);c.spine={pressure:30};ctx.state={career:c,page:'office'};
  ctx.OfficeCharacters={resolve:m=>({id:m.ref==='player'?'player':1,src:m.ref+'.png',frames:Array.from({length:24},()=>({sx:0,sy:0,sw:50,sh:100,height:80,anchorX:25}))})};
  ctx.Office.assign(c,ctx.people,1,'A01','player');ctx.Office.assign(c,ctx.people,1,'G04','talent:0');
  ctx.render=()=>{renders++;ctx.OfficeActor.mount(c,1);};ctx.OfficeActor.mount(c,1);
  function step(){
    const entry=callbacks.entries().next().value;assert.ok(entry,'frame must remain scheduled');callbacks.delete(entry[0]);time+=100;entry[1](time);
    while(microtasks.length)microtasks.shift()();assert.equal(callbacks.size,1,'only one animation loop after redraw');
  }
  function until(condition){for(let i=0;i<1000&&!condition();i++)step();assert.ok(condition());}
  until(()=>ctx.OfficeActor.snapshot().phase==='working'&&ctx.OfficeActor.snapshot('talent:0').phase==='working');
  return {ctx,c,step,until,counts:()=>({persisted,renders})};
}
test('真实人物动画循环在会合后仅扣费一次，刷新资源栏后继续交谈并恢复工位',()=>{
  const {ctx,c,until,counts}=boot(),A=ctx.OfficeActor;
  A.beginInteraction('talent:0','chat','recent');assert.equal(c.ap,6);
  until(()=>A.interaction()?.state==='talking');assert.equal(c.ap,5);
  assert.equal(counts().persisted,1);assert.equal(counts().renders,1);
  assert.equal(ctx.OfficeSocial.relationship(c,'talent:0').history.length,1);
  until(()=>!A.interaction());
  until(()=>A.snapshot().phase==='working'&&A.snapshot('talent:0').phase==='working');assert.equal(c.ap,5);
});
test('打招呼先走近再对话，零行动力可用，属性气泡延时上浮且刷新后不重复结算',()=>{
  const {ctx,c,step,until,counts}=boot(),A=ctx.OfficeActor;c.ap=0;
  const before=A.snapshot().position.slice();A.beginInteraction('talent:0','greet','hello');
  assert.equal(ctx.OfficeSocial.relationship(c,'talent:0').affection,20);assert.equal(A.effects().length,0);
  step();assert.notDeepEqual(A.snapshot().position,before);
  until(()=>A.interaction()?.state==='talking');assert.equal(A.snapshot().phase,'socialGreeting');assert.equal(c.ap,0);
  assert.equal(ctx.OfficeSocial.relationship(c,'talent:0').affection,21);assert.equal(A.effects().length,1);
  const effect=A.effects()[0];assert.equal(effect.text,'好感度 +1');assert.ok(effect.age<0);
  until(()=>A.effects().some(e=>e.age>=0));
  const age=A.effects()[0].age;A.mount(c,1);assert.equal(A.effects()[0].age,age);
  until(()=>!A.interaction());until(()=>A.snapshot().phase==='working'&&A.snapshot('talent:0').phase==='working');
  assert.equal(A.effects().length,0);assert.equal(counts().persisted,1);
  A.beginInteraction('talent:0','greet','hello');until(()=>A.interaction()?.state==='talking');
  assert.equal(A.effects().length,0);assert.equal(ctx.OfficeSocial.relationship(c,'talent:0').affection,21);
});
test('亲密互动靠近后进入专属状态、记录好感收益，限制在会合时再次校验',()=>{
  for(const [kind,phase,affection] of [['holdHands','socialHoldingHands',45],['hug','socialHugging',65],['kiss','socialKissing',85]]){
    const {ctx,c,until}=boot(),A=ctx.OfficeActor;
    c.office.social={version:1,relationships:{'talent:0':{affection}}};
    A.beginInteraction('talent:0',kind,'invite');until(()=>A.interaction()?.state==='talking');
    assert.equal(A.snapshot().phase,phase);assert.equal(A.interaction().result.emote,kind);assert.equal(c.ap,5);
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
    if(mode==='move'){ctx.Office.assign(c,ctx.people,2,'B01','talent:0');A.mount(c,1);}
    if(mode==='day'){c.day++;step();}
    assert.equal(A.interaction(),null);assert.equal(c.ap,6);assert.equal(ctx.OfficeSocial.relationship(c,'talent:0').history.length,0);
  }
});
