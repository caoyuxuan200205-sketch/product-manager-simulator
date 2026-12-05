const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../dist/product-revenue.js'),Career=require('../dist/career.js');
function fixture(){
  const people=[{id:0,name:'测试',portraitId:1,skills:[],state:'待面试',channel:'hr'}],c=Career.init(people);
  const p={id:'p1',name:'测试产品',latestLaunch:{day:1,version:'V1.0 正式上线',users:2000,retention:50,quality:70,satisfaction:60},dailyStats:[{day:1,dau:1000,satisfaction:60}]};
  c.product=p;c.products=[p];c.cash=1000;return {c,p,people};
}
test('DAU × daily conversion × 20; quality and satisfaction increase conversion within limits',()=>{
  const {p}=fixture();assert.equal(R.quote(p,1).rate,800);assert.equal(R.quote(p,1).conversion,4);
  p.latestLaunch.quality=90;p.dailyStats[0].satisfaction=85;assert.equal(R.quote(p,1).conversion,6.5);
  p.latestLaunch.quality=1000;assert.equal(R.quote(p,1).conversion,10);
  p.latestLaunch.quality=-1000;assert.equal(R.quote(p,1).conversion,.5);
});
test('eight-second batches credit once; pause, speed and post-work hours conserve daily total',()=>{
  const {c,p}=fixture();Career.clockTick(c,4000);assert.equal(c.cash,1008);
  const paused=c.cash;Career.clockPause(c);Career.clockTick(c,60000);assert.equal(c.cash,paused);
  Career.clockToggle(c);Career.clockSpeed(c);Career.clockTick(c,178000);
  assert.equal(c.officeClock.minute,1080);assert.equal(c.cash,1800);assert.equal(p.monetization.totalRevenue,800);
  Career.clockTick(c,90000);R.advance(c,1080,{flush:true});assert.equal(c.cash,1800);
});
test('manual day-end and chronological clock produce identical money; next day starts fresh',()=>{
  const a=fixture(),b=fixture();Career.clockTick(a.c,360000);
  Career.next(a.c,a.people);Career.next(b.c,b.people);
  assert.equal(a.c.cash,b.c.cash);assert.equal(a.c.revenueSummary.revenue,800);
  assert.equal(a.c.product.monetization.day.paid,0);assert.equal(a.c.day,2);
  assert.equal(a.c.product.monetization.history[0].revenue,800);
});
test('legacy saves start now, save/load preserves paid cursor, no offline or refresh reward',()=>{
  const {c,p,people}=fixture();c.officeClock.minute=810;R.ensure(c);assert.equal(R.summary(c).expected,400);
  Career.clockTick(c,4000);const cash=c.cash;
  const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  Career.save(storage,1,{career:c},people);const restored=Career.load(storage,1).state.career;
  assert.equal(restored.cash,cash);assert.equal(restored.officeClock.paused,true);
  R.advance(restored,restored.officeClock.minute);R.summary(restored);assert.equal(restored.cash,cash);
  R.advance(restored,1080,{flush:true});assert.equal(restored.cash,1400);assert.equal(p.monetization.totalRevenue,cash-1000);
});
test('midday new launch and version upgrade prorate without double payout or resetting lifetime income',()=>{
  const {c,p}=fixture();p.latestLaunch.version='MVP 内测';R.ensure(c);
  Career.clockTick(c,180000);assert.equal(c.cash,1200);
  p.latestLaunch.version='V1.0 正式上线';R.release(c,p);
  R.advance(c,1080,{flush:true});assert.equal(c.cash,1600);assert.equal(R.summary(c).expected,600);
  const fresh=fixture();fresh.c.officeClock.minute=810;R.release(fresh.c,fresh.p);R.advance(fresh.c,1080,{flush:true});assert.equal(fresh.c.cash,1400);
});
test('multi-product sum deduplicates current alias and old statistics never create cash',()=>{
  const {c,p}=fixture();c.products.push({...p,id:'p2'},p);R.advance(c,1080,{flush:true});
  assert.equal(c.cash,2600);assert.equal(R.summary(c).total,1600);
  require('../dist/analytics.js');globalThis.Analytics.ensure(c);assert.equal(c.cash,2600);
});
test('day-end income can pay wages; failed settlement retries cannot duplicate income',()=>{
  const {c,people}=fixture();c.cash=0;people[0].state='已入职';people[0].offer={salary:1000};
  assert.throws(()=>Career.next(c,people),/余额不足/);assert.equal(c.cash,800);
  assert.throws(()=>Career.next(c,people),/余额不足/);assert.equal(c.cash,800);
  people[0].offer.salary=100;Career.next(c,people);assert.equal(c.cash,700);assert.equal(c.revenueSummary.net,700);
});
test('post-midnight night animation cannot prepay the next working day',()=>{
  const {c,people}=fixture();Career.next(c,people);const cash=c.cash;
  c.officeClock={minute:1440,settled:true,paused:false,speed:1};Career.clockTick(c,20000);
  assert.equal(c.cash,cash);assert.equal(c.product.monetization.day.paid,0);
});
