/* Spatial rendezvous only. OfficeSocial remains the authority for all costs/results. */
(function(root) {
  class Controller {
    constructor(life, hooks) { this.life = life; this.hooks = hooks; this.session = null; }
    actor(ref) { return this.life.actors.find(a => a.ref === ref); }
    reason(ref, kind, topic) {
      if (this.session) return '请先完成或取消当前互动';
      const p = this.actor(this.hooks.initiatorRef||'player'), t = this.actor(ref);
      if (!p || !t || p === t) return '请将自己与同事安排在同一办公楼层';
      if([p,t].some(a=>a.socialOwner))return '正在与同事交流，请稍后再试';
      if ([p,t].some(a => a.hidden || a.error || a.inRestroom || !['working','idle','moving','drinking','resting','printing','receiving','strolling','queued'].includes(a.state))) return '请等待双方结束当前进出或入座动作';
      if ([p,t].some(a => a.activity==='meeting')) return '会议进行中，稍后再交流';
      if(kind==='drink'&&this.life.owners.has('water')&&![p.index,t.index].includes(this.life.owners.get('water')))return '接水处有人使用，请稍后再邀请';
      return this.hooks.reason(ref, kind, topic) || '';
    }
    begin(ref, kind, topic) {
      const reason = this.reason(ref, kind, topic); if (reason) throw Error(reason);
      const life = this.life, L = life.L, p = this.actor(this.hooks.initiatorRef||'player'), t = this.actor(ref);
      const origin = a => a.seated ? (a.seatTarget ? a.slot.point : L.anchor(life.layout.find(d => d.id === a.desk))) : a.position;
      const target = kind==='drink' ? life.facilities.water[0].point : origin(t), start = origin(p), candidates = [];
      const radii=['holdHands','hug','kiss'].includes(kind)?[.48,.58,.7]:[.85,1.1,1.4];
      for (const radius of radii) for (let n=0;n<16;n++) {
        const angle=n*Math.PI/8, end={x:target.x+Math.cos(angle)*radius,z:target.z+Math.sin(angle)*radius};
        if(L.clear(end,target,life.layout)) candidates.push(end);
      }
      candidates.sort((a,b)=>L.distance(start,a)-L.distance(start,b));
      const meetingPoint=candidates.find(end=>L.path(start,end,life.layout));
      if (!meetingPoint || !L.path(origin(t),target,life.layout)) throw Error('附近没有双方都能到达的交谈位置');
      const saved=[p,t].map(a=>({action:['working','idle'].includes(a.state)?'return':a.activity,remaining:a.remaining,stay:a.state}));
      const session = {ref,kind,topic,state:'approaching',elapsed:0,total:0,result:null,token:this.hooks.token(),p,t,saved};
      if(kind==='drink')life.owners.set('water',-1);
      this.session=session;
      p.socialOwner=t.socialOwner=this;
      for (const [a,end] of [[p,meetingPoint],[t,target]]) {
        if(this.hooks.queue){life.state(a,'socialWaiting');continue;}
        const walk=()=>{if(this.session===session) {life.release(a);life.go(a,end,'social');} else life.work(a);};
        a.pending=null; if(a.seated) life.depart(a,walk); else walk();
      }
      return this.snapshot();
    }
    step(dt,advanceLife=true) {
      const s=this.session; if(!s) {if(advanceLife)this.life.step(dt); return;}
      if(this.hooks.token()!==s.token) {this.cancel('日期、人员或工位已变化，互动已取消'); return;}
      s.total+=dt;
      if(s.total>90 || [s.p,s.t].some(a=>a.error)) {this.cancel('会合未能完成，已取消');return;}
      if(s.state==='approaching') {
        if(advanceLife)this.life.step(dt);
        if([s.p,s.t].every(a=>a.state==='socialWaiting')) {
          try { s.result=this.hooks.complete(s.ref,s.kind,s.topic); }
          catch(e) {this.cancel(e.message);return;}
          s.state='talking';s.elapsed=0;
          for(const [a,b] of [[s.p,s.t],[s.t,s.p]]) {
            a.state={drink:'socialDrinking',guide:'socialGuiding',holdHands:'socialHoldingHands',hug:'socialHugging',kiss:'socialKissing'}[s.kind]||'socialTalking';const dx=b.position.x-a.position.x,dz=b.position.z-a.position.z;
            a.facing=dx+dz>=0?(dx-dz>=0?1:0):(dx-dz>=0?3:2);
          }
          this.hooks.changed?.(s.result);
        }
      } else {
        s.elapsed+=dt;
        const turn=root.OfficeInteraction.turnAt(s.result,s.elapsed*1000);
        s.p.bubble=turn.speaker===0?turn.text:'';s.t.bubble=turn.speaker===1?turn.text:'';
        s.p.emote=s.t.emote=s.elapsed>=2.3?s.result?.emote:null;
        if(s.elapsed*1000>=root.OfficeInteraction.duration(s.result)) this.finish();
      }
    }
    finish(reason='') {
      const s=this.session;if(!s)return;this.session=null;
      if(s.kind==='drink'&&this.life.owners.get('water')===-1)this.life.owners.delete('water');
      for(const [index,a] of [s.p,s.t].entries()) {
        a.bubble='';a.emote=null;a.pending=null;
        if(a.socialOwner===this)a.socialOwner=null;
        if(this.hooks.queue){a.state='queued';a.next='queue';continue;}
        const restore=()=>{a.pending=s.saved[index].action||'return';a.resumeStay=s.saved[index];this.life.dispatch(a);};
        if(a.transition || a.state==='leaving') a.afterStand=restore;
        else restore();
      }
      this.hooks.ended?.(reason,s.result);
    }
    cancel(reason='已取消互动') {this.finish(reason);}
    snapshot() {const s=this.session;return s?{ref:s.ref,kind:s.kind,state:s.state,result:s.result,elapsed:s.elapsed}:null;}
  }
  root.Office3DInteraction={Controller};
  if(typeof module!=='undefined')module.exports=root.Office3DInteraction;
})(typeof window==='undefined'?globalThis:window);
