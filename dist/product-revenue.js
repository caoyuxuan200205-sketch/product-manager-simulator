(function(root){
  'use strict';
  const START=540,END=1080,STEP=6,PRICE=20;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function products(c){
    const seen=new Set();return [...(c.products||[]),c.product].filter(p=>{
      if(!p?.latestLaunch)return false;const key=p.id??p;if(seen.has(key))return false;seen.add(key);return true;
    });
  }
  function quote(p,day){
    const l=p.latestLaunch,stats=(p.dailyStats||[]).filter(s=>s.day<=day&&s.day>=l.day).at(-1);
    const dau=Math.max(0,stats?.dau??Math.ceil((l.users||0)*(l.retention||0)/100*.6));
    const satisfaction=stats?.satisfaction??l.satisfaction??60;
    const base=l.version==='MVP 内测'?2:4;
    const eventBonus=(p.workplaceEffects||[]).filter(e=>e.untilDay>=day).reduce((n,e)=>n+e.conversion,0);
    const conversion=Math.round(clamp(base+eventBonus+((l.quality??70)-70)*.05+(satisfaction-60)*.06,.5,10)*10)/10;
    return {dau,conversion,price:PRICE,rate:dau*conversion/100*PRICE,version:l.version};
  }
  function minute(c){return c.officeClock?.settled?START:clamp(c.officeClock?.minute??START,START,END);}
  function ensure(c){
    for(const p of products(c)){
      const m=p.monetization??={totalRevenue:0,history:[]};
      if(m.day?.day===c.day)continue;
      if(m.day){m.history.push({day:m.day.day,revenue:m.day.paid});m.history=m.history.slice(-30);}
      // Legacy saves begin at the saved clock: no historical cash windfall.
      const start=m.day?START:minute(c);
      m.day={day:c.day,paid:0,segments:[{start,end:END,...quote(p,c.day)}]};
    }
  }
  function entitlement(d,to){
    return Math.floor(d.segments.reduce((n,s)=>n+s.rate*Math.max(0,Math.min(to,s.end)-s.start)/(END-START),0)+1e-7);
  }
  function advance(c,to,{flush=false,notify=false}={}){
    ensure(c);const until=clamp(flush?to:START+Math.floor((to-START+1e-7)/STEP)*STEP,START,END),receipts=[];
    for(const p of products(c)){
      const m=p.monetization,d=m.day,amount=Math.max(0,entitlement(d,until)-d.paid);
      if(!amount)continue;
      d.paid+=amount;m.totalRevenue+=amount;c.cash+=amount;
      receipts.push({productId:p.id,name:p.name,amount});
    }
    if(notify&&receipts.length)root.RevenueUI?.receive(c,receipts);
    return receipts;
  }
  function release(c,p){
    if(p.monetization?.day?.day===c.day){
      const at=minute(c);advance(c,at,{flush:true});
      const d=p.monetization.day;d.segments.at(-1).end=at;
      d.segments.push({start:at,end:END,...quote(p,c.day)});
    }else ensure(c);
  }
  function summary(c,scope=products(c)){
    ensure(c);const rows=scope.map(p=>({p,q:quote(p,c.day),d:p.monetization.day}));
    const dau=rows.reduce((n,r)=>n+r.q.dau,0);
    return {count:rows.length,conversion:dau?rows.reduce((n,r)=>n+r.q.dau*r.q.conversion,0)/dau:0,
      expected:rows.reduce((n,r)=>n+entitlement(r.d,END),0),paid:rows.reduce((n,r)=>n+r.d.paid,0),
      total:rows.reduce((n,r)=>n+r.p.monetization.totalRevenue,0)};
  }
  function settle(c,wage,ops){
    advance(c,END,{flush:true});const s=summary(c);
    return c.revenueSummary={day:c.day,revenue:s.paid,wage,ops,net:s.paid-wage-ops};
  }
  root.ProductRevenue={products,quote,ensure,advance,release,summary,settle};
  if(typeof module!=='undefined')module.exports=root.ProductRevenue;
})(typeof window!=='undefined'?window:globalThis);
