/* Two-person rendezvous, independent of the DOM and economic settlement. */
(function(root){
  'use strict';
  const W=root.OfficeWalk;
  const face=(from,to)=>to[1]>=from[1]?(to[0]<from[0]?0:1):(to[0]<from[0]?2:3);
  const ROUND_MS=6000;
  function duration(result){return Array.isArray(result?.rounds)&&result.rounds.length>1?result.rounds.length*ROUND_MS:6500;}
  function turnAt(result,elapsed){
    const rounds=Array.isArray(result?.rounds)&&result.rounds.length?result.rounds:[[result?.line,result?.reply]];
    const round=Math.min(rounds.length-1,Math.floor(Math.max(0,elapsed)/ROUND_MS));
    const speaker=rounds.length===1?(elapsed<2300?0:1):(Math.max(0,elapsed)%ROUND_MS<ROUND_MS/2?0:1);
    return {round,total:rounds.length,speaker,text:rounds[round][speaker]};
  }
  class Session{
    constructor({player,target,ref,kind,day,onBegin,onEnd}){
      if(player===target||player.floor!==target.floor)throw Error('请在同一楼层选择一位同事');
      this.player=player;this.target=target;this.ref=ref;this.kind=kind;this.day=day;
      this.onBegin=onBegin;this.onEnd=onEnd;this.state='approaching';this.elapsed=0;this.total=0;this.result=null;
      this.saved=[player.captureSocial(),target.captureSocial()];
      const map=player.map,base=kind==='drink'?W.PANTRY:target.leaveChair().start;
      const targetPoint=map.walkable(base)?base:map.nearest(base);
      if(!targetPoint)throw Error('附近没有合适的交谈位置');
      const candidates=[];
      const radii=['holdHands','hug','kiss'].includes(kind)?[24,28,32]:[36,48,64];
      for(const radius of radii)for(let i=0;i<12;i++){
        const angle=i*Math.PI/6,p=[targetPoint[0]+Math.cos(angle)*radius,targetPoint[1]+Math.sin(angle)*radius];
        if(map.walkable(p)&&map.clear(p,targetPoint))candidates.push(p);
      }
      candidates.sort((a,b)=>W.distance(a,player.position)-W.distance(b,player.position));
      let routes;
      for(const p of candidates){try{routes=[player.planSocial(p),target.planSocial(targetPoint)];break;}catch{}}
      if(!routes)throw Error('暂时找不到双方都能到达的位置');
      // Both paths must succeed before either routine changes.
      player.enterSocial(routes[0]);target.enterSocial(routes[1]);
    }
    valid(day){
      return day===this.day&&[this.player,this.target].every((r,i)=>r.floor===this.saved[i].floor&&r.seatKey===this.saved[i].seatKey&&!r.error);
    }
    afterTick(dt){
      if(this.done||!Number.isFinite(dt)||dt<=0)return;
      if(this.player.paused||this.target.paused)return;
      this.total+=dt;if(this.total>90000){this.cancel('会合等待过久，已取消');return;}
      if(this.state==='approaching'){
        if(this.player.phase!=='socialWaiting'||this.target.phase!=='socialWaiting')return;
        try{this.result=this.onBegin();}catch(e){this.cancel(e.message);return;}
        this.state='talking';this.elapsed=0;
        this.player.direction=face(this.player.position,this.target.position);
        this.target.direction=face(this.target.position,this.player.position);
        const phase={greet:'socialGreeting',guide:'socialGuiding',drink:'socialDrinking',argue:'socialArguing',holdHands:'socialHoldingHands',hug:'socialHugging',kiss:'socialKissing'}[this.kind]||'socialTalking';
        for(const r of [this.player,this.target])r.phaseTo(phase);
      }else{
        this.elapsed+=dt;if(this.elapsed>=duration(this.result))this.finish('completed');
      }
    }
    finish(state,reason=''){
      if(this.done)return;
      this.state=state;this.done=true;this.reason=reason;
      for(const [i,r] of [this.player,this.target].entries()){
        try{r.resumeSocial(this.saved[i]);}catch(e){r.route=[];r.phaseTo('waiting');r.error=e.message;}
      }
      this.onEnd?.(this.snapshot());
    }
    cancel(reason='已取消互动'){this.finish('cancelled',reason);}
    snapshot(){return {ref:this.ref,kind:this.kind,state:this.state,day:this.day,result:this.result,elapsed:this.elapsed,reason:this.reason};}
  }
  root.OfficeInteraction={Session,duration,turnAt};
  if(typeof module!=='undefined')module.exports=root.OfficeInteraction;
})(typeof window!=='undefined'?window:globalThis);
