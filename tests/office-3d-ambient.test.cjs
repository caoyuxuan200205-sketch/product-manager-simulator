const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function setup(){
 const x={console,URLSearchParams,location:{search:''}};x.window=x;vm.createContext(x);
 for(const f of ['career','office','office-walk','office-interaction','office-social','office-3d-floor','office-3d-layout','office-3d-life','office-3d-interaction','office-actor','office-3d-ambient','office-3d-world'])vm.runInContext(fs.readFileSync(`dist/${f}.js`,'utf8'),x);
 x.OfficeCharacters={resolve:()=>({id:2})};
 const people=Array.from({length:3},(_,id)=>({id,name:'同事'+id,state:'已入职',role:'产品实习生'})),c=x.Career.init(people);c.spine={pressure:30};
 for(const [desk,ref] of [['A01','player'],['A02','talent:0'],['B01','talent:1'],['C01','talent:2']])x.Office.assign(c,people,3,desk,ref);
 c.office.attendance={day:1,arrived:{player:true,'talent:0':true,'talent:1':true,'talent:2':true}};
 const w=new x.Office3DWorld.World(c,people);w.auto=false;
 const until=fn=>{for(let n=0;n<6000&&!fn();n++)w.step(.025);assert.ok(fn(),JSON.stringify(w.ambient.snapshot()));};
 return {x,c,people,w,until,rules:x.OfficeAmbientRules};
}
test('NPC dialogue settles original pair rules only on arrival, once, without player rewards',()=>{
 const {c,w,until,rules}=setup(),before=rules.pair(c,'talent:0','talent:1').affection;
 const s=w.ambient.begin('talent:0','talent:1',{kind:'chat',lines:rules.lines.chat,delta:3});assert.equal(rules.pair(c,s.a,s.b).count,0);
 until(()=>s.control.snapshot()?.state==='talking');assert.equal(rules.pair(c,s.a,s.b).affection,before+3);
 until(()=>w.ambient.sessions.size===0);assert.equal(rules.pair(c,s.a,s.b).count,1);assert.equal(c.office.social.npcEvents.length,1);assert.equal(c.ap,6);assert.equal(c.spine.pressure,30);
 until(()=>w.records.get(s.a).a.state==='working'&&w.records.get(s.b).a.state==='working');
});
test('shared conflict plan defers cold/friction state until arrival and respects cold-war exclusion',()=>{
 const {c,w,until,rules}=setup(),a=w.records.get('talent:0'),b=w.records.get('talent:1');
 const draws=[.01,.1,.4,.1];const plan=rules.choose(c,a.member,[b.member],{near:()=>true,random:()=>draws.shift()??.5});
 assert.equal(plan.kind,'argue');assert.equal(rules.pair(c,a.a.ref,b.a.ref).conflicts,0);
 const s=w.ambient.begin(a.a.ref,b.a.ref,plan);until(()=>s.control.snapshot()?.state==='talking');
 assert.equal(rules.pair(c,a.a.ref,b.a.ref).conflicts,1);assert.equal(rules.pair(c,a.a.ref,b.a.ref).frictionUntil,2);
 const rec=rules.pair(c,a.a.ref,b.a.ref);rec.coldUntil=4;assert.equal(rules.choose(c,a.member,[b.member],{near:()=>true,random:()=>.9}),undefined);
});
test('cancelled rendezvous does not charge, unlocks both people, and releases pantry reservations',()=>{
 const {x,c,w,until,rules}=setup();
 const s=w.ambient.begin('talent:0','talent:1',{kind:'drink',lines:rules.lines.drink,delta:3});assert.equal(w.life(s.a).owners.get('water'),-1);
 const p=new x.Office3DInteraction.Controller(w.life(s.a),{reason:()=>''});assert.match(p.reason(s.a,'chat'),/正在与同事/);
 w.ambient.cancel(s.a);assert.equal(w.life(s.a).owners.has('water'),false);assert.equal(rules.pair(c,s.a,s.b).count,0);
 until(()=>w.records.get(s.a).a.state==='working'&&w.records.get(s.b).a.state==='working');assert.equal(w.records.get(s.a).a.socialOwner,null);
});
test('autonomous scheduler excludes the player and persists cooldowns across reload',()=>{
 const {x,c,people,w,until}=setup();w.auto=true;w.ambient.random=()=>.7;
 until(()=>w.ambient.sessions.size>0);const s=[...w.ambient.sessions][0];assert.notEqual(s.a,'player');assert.notEqual(s.b,'player');
 until(()=>s.control.snapshot()?.state==='talking');w.checkpoint();
 const loaded=new x.Office3DWorld.World(c,people);assert.ok(loaded.ambient.schedule.cooldowns[s.a]>loaded.ambient.schedule.time);
 assert.equal(loaded.ambient.sessions.size,0);assert.equal(c.office.social.npcEvents.length,1);
});
test('queue quarrels preserve FIFO positions and resume the existing water queue',()=>{
 const {w,until,rules}=setup(),life=w.life('talent:0');
 life.owners.set('water',-99);w.command('talent:0','water');w.command('talent:1','water');until(()=>['talent:0','talent:1'].every(ref=>w.records.get(ref).a.state==='queued'));
 const order=life.waiters.map(q=>q.actor),s=w.ambient.begin('talent:0','talent:1',{kind:'argue',cls:'argue',lines:rules.queue,delta:-5},{queue:true});
 until(()=>s.control.snapshot()?.state==='talking');assert.deepEqual(life.waiters.map(q=>q.actor),order);
 until(()=>!w.ambient.sessions.size);assert.deepEqual(life.waiters.map(q=>q.actor),order);life.owners.delete('water');
 until(()=>['talent:0','talent:1'].every(ref=>w.records.get(ref).a.state==='working'));
});
