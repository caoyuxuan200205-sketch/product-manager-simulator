const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function setup(unseated=false){
 const ctx={console,URLSearchParams};ctx.window=ctx;ctx.location={search:''};vm.createContext(ctx);
 for(const f of ['career','office','office-walk','office-interaction','office-social','office-3d-floor','office-3d-layout','office-3d-life','office-3d-interaction','office-3d-clock'])vm.runInContext(fs.readFileSync(`dist/${f}.js`,'utf8'),ctx);
 const people=[{id:0,name:'测试员工',state:'已入职',role:'产品实习生',skills:[]}],c=ctx.Career.init(people);c.spine={pressure:30};vm.runInContext(fs.readFileSync('dist/project.js','utf8'),ctx);
 if(!unseated)ctx.Office.assign(c,people,3,'A01','player');ctx.Office.assign(c,people,3,'G04','talent:0');
 const L=ctx.Office3DLayout,actors=[{ref:'player',desk:unseated?null:'A01',name:'玩家'},{ref:'talent:0',desk:'G04',name:'测试员工'}];
 const life=new ctx.Office3DLife.Simulation(L,actors,L.DEFAULT,{auto:false});let saves=0;
 const ctrl=new ctx.Office3DInteraction.Controller(life,{token:()=>JSON.stringify([c.day,c.office.assignments]),reason:(...args)=>ctx.OfficeSocial.actionReason(c,people,...args),complete:(...args)=>ctx.OfficeSocial.complete(c,people,...args),changed:()=>saves++});
 function until(fn){for(let i=0;i<5000&&!fn();i++)ctrl.step(.05);assert.ok(fn(),JSON.stringify({actors:life.snapshot(),session:ctrl.snapshot()}));}
 until(()=>actors.every(a=>['working','idle'].includes(a.state)));
 return {ctx,c,people,life,ctrl,actors,until,saves:()=>saves};
}
test('real chat rules settle only on arrival, once, then both return to their desks',()=>{
 const s=setup();s.ctrl.begin('talent:0','chat','recent');assert.equal(s.c.ap,6);
 s.until(()=>s.ctrl.snapshot()?.state==='talking');assert.equal(s.c.ap,5);assert.equal(s.c.spine.pressure,29);assert.equal(s.saves(),1);
 s.until(()=>!s.ctrl.snapshot()&&s.actors.every(a=>a.state==='working'));
 const r=s.ctx.OfficeSocial.relationship(s.c,'talent:0');assert.equal(r.affection,23);assert.equal(r.history.length,1);
 assert.match(s.ctrl.reason('talent:0','chat','recent'),/今天/);assert.equal(s.saves(),1);
});
test('cancelling during rise or walking restores both actors without a charge',()=>{
 for(const steps of [0,4,40]){const s=setup();s.ctrl.begin('talent:0','chat','recent');for(let i=0;i<steps;i++)s.ctrl.step(.05);s.ctrl.cancel();s.until(()=>s.actors.every(a=>a.state==='working'));assert.equal(s.c.ap,6);assert.equal(s.saves(),0);}
});
test('arrival rechecks AP, and changes of day or seat cancel without settlement',()=>{
 for(const change of ['ap','day','seat']){const s=setup();s.ctrl.begin('talent:0','chat','recent');if(change==='ap')s.c.ap=0;else if(change==='day')s.c.day++;else s.c.office.assignments['3:A01']='different';s.until(()=>!s.ctrl.snapshot());s.until(()=>s.actors.every(a=>a.state==='working'));assert.equal(s.saves(),0);assert.equal(s.ctx.OfficeSocial.relationship(s.c,'talent:0').history.length,0);}
});
test('a player without a desk can chat and returns to the entrance',()=>{
 const s=setup(true);s.ctrl.begin('talent:0','chat','recent');s.until(()=>s.ctrl.snapshot()?.state==='talking');s.until(()=>!s.ctrl.snapshot()&&s.actors[0].state==='idle'&&s.actors[1].state==='working');assert.equal(s.c.ap,5);
});

test('invited water uses the pantry, reserves it, and releases it after dialogue or cancellation',()=>{
 const s=setup();s.ctrl.begin('talent:0','drink','break');assert.equal(s.life.owners.get('water'),-1);
 s.until(()=>s.ctrl.snapshot()?.state==='talking');
 assert.equal(s.actors[0].state,'socialDrinking');assert.equal(s.actors[1].state,'socialDrinking');
 assert.ok(s.life.L.distance(s.actors[1].position,s.life.facilities.water[0].point)<1e-9);
 assert.equal(s.c.ap,5);assert.equal(s.c.spine.pressure,27);
 s.ctrl.cancel();assert.equal(s.life.owners.has('water'),false);
 s.until(()=>s.actors.every(a=>a.state==='working'));
 const fresh=setup();fresh.ctrl.begin('talent:0','drink','break');fresh.ctrl.cancel();assert.equal(fresh.life.owners.has('water'),false);assert.equal(fresh.c.ap,6);
});

test('guidance uses the original growth and shared daily guidance limit',()=>{
 const s=setup(),p=s.people[0];p.archetype={realAbilities:{product:50,ai:50,data:50,execution:50}};
 p.development={initial:{...p.archetype.realAbilities},caps:{product:90,ai:90,data:90,execution:90},xp:{product:3,ai:0,data:0,execution:0},log:[],guidedDay:0};
 s.ctrl.begin('talent:0','guide','product');s.until(()=>s.ctrl.snapshot()?.state==='talking');
 assert.equal(p.archetype.realAbilities.product,51);assert.equal(p.development.guidedDay,s.c.day);assert.equal(s.c.ap,5);
 s.until(()=>!s.ctrl.snapshot()&&s.actors.every(a=>a.state==='working'));
 assert.match(s.ctrl.reason('talent:0','guide','ai'),/今天/);
});

test('intimacy enforces affinity and consent both before walking and on arrival',()=>{
 for(const kind of ['holdHands','hug','kiss']) {
  const s=setup();assert.match(s.ctrl.reason('talent:0',kind,'invite'),/好感/);
  s.c.office.social={version:1,relationships:{'talent:0':{affection:90}}};
  s.people[0].socialPreferences={[kind]:false};assert.match(s.ctrl.reason('talent:0',kind,'invite'),/不愿意/);
  s.people[0].socialPreferences[kind]=true;s.ctrl.begin('talent:0',kind,'invite');
  s.until(()=>s.ctrl.snapshot()?.state==='talking');assert.equal(s.ctrl.snapshot().result.emote,kind);assert.equal(s.c.ap,5);
  s.ctrl.step(2.4);assert.equal(s.actors[0].emote,kind);s.ctrl.cancel();assert.equal(s.actors[0].emote,null);
 }
 const s=setup();s.c.office.social={version:1,relationships:{'talent:0':{affection:90}}};s.ctrl.begin('talent:0','kiss','invite');s.people[0].socialPreferences={kiss:false};s.until(()=>!s.ctrl.snapshot());assert.equal(s.c.ap,6);assert.equal(s.saves(),0);
});

test('interrupting a rest resumes that activity with its remaining duration',()=>{
 const s=setup();s.life.command(1,'lounge');s.until(()=>s.actors[1].state==='resting');s.ctrl.step(1);
 const remaining=s.actors[1].remaining;s.ctrl.begin('talent:0','chat','recent');
 s.until(()=>s.ctrl.snapshot()?.state==='talking');s.until(()=>!s.ctrl.snapshot());s.until(()=>s.actors[1].state==='resting');
 assert.ok(Math.abs(s.actors[1].remaining-remaining)<.1);
});

test('career clock honors reading, pause, speed, dialogue and reaches the following morning',()=>{
 const s=setup();let saves=0,ends=0;const clock=new s.ctx.Office3DClock.Clock(s.c,s.ctrl,{save:()=>saves++,ended:()=>ends++});
 const t=s.ctx.Career.clock(s.c),before=t.minute,life=s.life.time;
 for(const hold of ['hidden','modal','editing','message','reading'])clock.step(1,{[hold]:true});
 assert.equal(t.minute,before);assert.equal(s.life.time,life);
 clock.step(1);assert.equal(t.minute,before+.75);t.paused=true;clock.step(1);assert.equal(t.minute,before+.75);
 t.paused=false;t.speed=2;clock.step(1);assert.equal(t.minute,before+2.25);
 s.ctrl.begin('talent:0','chat','recent');s.until(()=>s.ctrl.snapshot()?.state==='talking');const talkTime=t.minute;
 clock.step(1,{reading:true});assert.equal(t.minute,talkTime);assert.equal(s.ctrl.snapshot().elapsed,1);
 clock.step(1,{message:true});assert.equal(s.ctrl.snapshot().elapsed,1);
 s.ctrl.cancel();t.minute=1079.5;t.paused=false;clock.step(1);
 assert.equal(t.minute,1081);assert.equal(t.paused,false);assert.equal(ends,0);assert.equal(s.c.day,1);assert.equal(saves,1);
 t.minute=s.ctx.Career.NEXT_MORNING-.5;clock.step(1);assert.equal(t.minute,s.ctx.Career.NEXT_MORNING);assert.equal(t.paused,true);assert.equal(ends,1);
 clock.step(1);assert.equal(ends,1);
});
