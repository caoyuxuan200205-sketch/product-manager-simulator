/* NPC conversations share the 2D scripts and pair rules; no player AP or task rewards. */
(function(root){
  class Ambient {
    constructor(world,random=Math.random){
      this.world=world;this.random=random;this.sessions=new Set();
      const saved=world.c.office.ambient3d;
      this.schedule=saved?.day===world.day?saved:{day:world.day,time:0,next:12000,hallway:8000,queue:9000,mumble:7000,drama:0,cooldowns:{},pairs:{}};
      this.mumble=null;
    }
    get rules(){return root.OfficeAmbientRules;}
    pick(xs){return xs[Math.floor(this.random()*xs.length)];}
    free(rec,states=['working']){
      const a=rec.a;return a.ref!=='player'&&a.desk&&!a.hidden&&!a.error&&!a.socialOwner&&!a.inRestroom&&a.activity!=='meeting'&&states.includes(a.state)&&(this.schedule.cooldowns[a.ref]||0)<=this.schedule.time;
    }
    begin(aRef,bRef,plan,{queue=false,hallway=false}={}){
      const w=this.world,a=w.records.get(aRef),b=w.records.get(bRef);
      if(!a||!b||aRef==='player'||bRef==='player'||a.a.homeFloor!==b.a.homeFloor||a.a.socialOwner||b.a.socialOwner)throw Error('同事当前不能会合');
      const life=w.life(aRef),day=w.day;
      const chosen=this.pick(plan.lines),mentions=chosen.some(pair=>pair.some(text=>text.includes('{name}')));
      const rounds=chosen.map(pair=>pair.map(text=>text.replaceAll('{name}',plan.thirdName||'那位同事')));
      const entry={a:aRef,b:bRef,kind:plan.kind,cls:plan.cls||'',hallway,queue,control:null};
      const control=entry.control=new root.Office3DInteraction.Controller(life,{
        initiatorRef:aRef,queue,token:()=>JSON.stringify([w.c.day,a.assignment,b.assignment]),
        reason:()=>w.c.day!==day?'日期已变化':'',
        complete:()=>{
          if(w.c.day!==day)throw Error('日期已变化');
          this.rules.settle(w.c,aRef,bRef,plan,mentions);
          if(plan.toast&&root.Office3DGame?.current?.floor===a.a.homeFloor)root.toast?.(plan.toast);
          w.c.office.social.npcEvents??=[];
          const label=queue?'排队争执':hallway?'路过寒暄':({chat:'聊天',guide:'交流工作',drink:'一起喝水',argue:'争执'}[plan.kind]||'交流');
          w.c.office.social.npcEvents.unshift({day,minute:Math.floor(root.Career.clock(w.c).minute),a:aRef,b:bRef,kind:plan.kind,text:`${a.a.name}与${b.a.name}：${label}`});
          w.c.office.social.npcEvents.length=Math.min(40,w.c.office.social.npcEvents.length);
          life.log(a.a,`与${b.a.name}${label}`);
          return {line:rounds[0][0],reply:rounds[0][1],rounds,emote:null};
        },
        changed:()=>{if(!root.officePreview)root.persistCareer?.();},
        ended:()=>{
          for(const r of [a,b]){r.a.ambientClass='';this.schedule.cooldowns[r.a.ref]=this.schedule.time+(hallway?30000:45000);}
          this.sessions.delete(entry);
        }
      });
      control.begin(bRef,plan.kind);a.a.ambientClass=b.a.ambientClass=entry.cls;
      this.sessions.add(entry);this.schedule.drama=Math.max(this.schedule.drama,plan.nextDrama||0);return entry;
    }
    cancel(ref){for(const s of [...this.sessions])if(!ref||s.a===ref||s.b===ref)s.control.cancel('');}
    spawn(){
      const w=this.world,all=[...w.records.values()].filter(r=>this.free(r));
      const eligible=all.filter(a=>all.some(b=>b!==a&&a.a.homeFloor===b.a.homeFloor));if(!eligible.length)return;
      const a=this.pick(eligible),others=all.filter(b=>b!==a&&b.a.homeFloor===a.a.homeFloor);
      const plan=this.rules.choose(w.c,a.member,others.map(b=>b.member),{now:this.schedule.time,dramaUntil:this.schedule.drama,random:this.random,near:(a,b)=>w.life(a.ref).L.distance(w.records.get(a.ref).a.position,w.records.get(b.ref).a.position)<3});
      if(plan)try{this.begin(a.a.ref,plan.target.ref,plan);}catch{}
    }
    hallway(){
      const w=this.world,all=[...w.records.values()].filter(r=>this.free(r,['moving','strolling']));
      const a=this.pick(all.filter(r=>r.a.activity==='stroll'));if(!a)return;
      if([...this.sessions].some(s=>s.hallway&&w.records.get(s.a).a.homeFloor===a.a.homeFloor))return;
      const b=this.pick(all.filter(b=>b!==a&&b.a.homeFloor===a.a.homeFloor&&w.life(a.a.ref).L.distance(a.a.position,b.a.position)<3&&this.rules.pair(w.c,a.a.ref,b.a.ref).affection>=55));if(!b)return;
      const key=[a.a.ref,b.a.ref].sort().join('|');if((this.schedule.pairs[key]||0)>this.schedule.time||this.random()>=.55)return;
      try{this.begin(a.a.ref,b.a.ref,{kind:'chat',lines:this.rules.hallway,delta:2+Math.floor(this.random()*2)},{hallway:true});this.schedule.pairs[key]=this.schedule.time+150000;}catch{}
    }
    queue(){
      const w=this.world;
      for(const life of w.floors.values()){
        if(this.sessions.size>=2)return;
        const line=life.waiters.filter(q=>q.kind==='water').map(q=>w.records.get(life.actors[q.actor].ref));
        if([...this.sessions].some(s=>s.queue&&w.records.get(s.a).a.homeFloor===life.floor))continue;
        for(let i=3;i<line.length;i++){
          const a=line[i],b=line[i-1];if(!this.free(a,['queued'])||!this.free(b,['queued']))continue;
          const key='queue|'+[a.a.ref,b.a.ref].sort().join('|'),temper=this.rules.temper(w.c,a.member);
          if((this.schedule.pairs[key]||0)>this.schedule.time||this.random()>=.10+temper/100*.55)continue;
          const rec=this.rules.pair(w.c,a.a.ref,b.a.ref);
          try{this.begin(a.a.ref,b.a.ref,{kind:'argue',cls:'argue',lines:this.rules.queue,delta:-4-Math.floor(this.random()*5)-Math.round(temper/50),patch:{conflicts:rec.conflicts+1,lastConflictDay:w.c.day}},{queue:true});this.schedule.pairs[key]=this.schedule.time+120000;}catch{}
          break;
        }
      }
    }
    step(dt,spawn=true){
      const s=this.schedule;s.time+=dt*1000;
      for(const entry of [...this.sessions])entry.control.step(dt,false);
      if(this.mumble&&(s.time>=this.mumble.until||this.mumble.a.state!=='working')){if(!this.mumble.a.socialOwner)this.mumble.a.bubble='';this.mumble=null;}
      if(!spawn)return;
      if(s.time>=s.next){s.next=s.time+22000+this.random()*18000;if(this.sessions.size<2)this.spawn();}
      if(s.time>=s.hallway){s.hallway=s.time+5000+this.random()*4000;if(this.sessions.size<2)this.hallway();}
      if(s.time>=s.queue){s.queue=s.time+9000+this.random()*9000;this.queue();}
      if(s.time>=s.mumble){
        s.mumble=s.time+7000+this.random()*9000;
        const rec=this.pick([...this.world.records.values()].filter(r=>this.free(r)));
        if(rec&&!this.mumble){rec.a.bubble=this.pick(this.rules.mumbles);this.mumble={a:rec.a,until:s.time+3200};}
      }
    }
    checkpoint(){
      const saved=JSON.parse(JSON.stringify(this.schedule));
      for(const s of this.sessions)for(const ref of [s.a,s.b])saved.cooldowns[ref]=Math.max(saved.cooldowns[ref]||0,saved.time+45000);
      this.world.c.office.ambient3d=saved;
    }
    snapshot(){return [...this.sessions].map(s=>({a:s.a,b:s.b,kind:s.kind,cls:s.cls,queue:s.queue,hallway:s.hallway,...s.control.snapshot()}));}
  }
  root.Office3DAmbient={Ambient};
})(typeof window==='undefined'?globalThis:window);
