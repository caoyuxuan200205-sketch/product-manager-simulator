/* One career clock drives the 3D view; rendering never settles project tasks. */
(function(root){
  class Clock {
    constructor(career,controller,hooks={}) {this.career=career;this.controller=controller;this.hooks=hooks;this.lastSave=root.Career.clock(career).minute;}
    step(seconds,holds={}) {
      const c=this.career,t=root.Career.clock(c),session=this.controller.snapshot();
      if(!Number.isFinite(seconds)||seconds<=0)return;
      if(holds.hidden||holds.modal||holds.editing||holds.message||t.paused)return;
      // Dialogue runs in real time while the rest of the office clock is held.
      if(session?.state==='talking'){this.controller.step(seconds);return;}
      if(holds.reading&&!session)return;
      const progress=root.Career.clockTick(c,seconds*1000);
      if(progress.simMs>0)this.controller.step(progress.simMs/1000);
      if(t.minute-this.lastSave>=15||progress.ended){this.lastSave=t.minute;this.hooks.save?.();}
      if(progress.ended){this.controller.cancel('新的一天即将开始');this.hooks.ended?.();}
    }
  }
  root.Office3DClock={Clock};if(typeof module!=='undefined')module.exports=root.Office3DClock;
})(typeof window==='undefined'?globalThis:window);
