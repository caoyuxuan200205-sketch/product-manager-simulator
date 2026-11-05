/* Career-owned routines shared by office renderers and the existing public-floor art. */
(function(root){
  const W=root.OfficeWalk;
  const copy=x=>JSON.parse(JSON.stringify(x));
  const journeyFields=['floor','position','phase','route','direction','elapsed','time','visits','entryWait','activity','diningHomeFloor'];
  class World {
    constructor(c,people){
      this.c=c;this.people=people;this.day=c.day;this.floors=new Map();this.journeys=new Map();this.meals=new Map();this.records=new Map();this.auto=true;
      const resumes=[];
      this.map=W.buildMap(root.Office.DESKS);
      const members=root.Office.ensure(c,people).members,old=c.office.routines3d;
      const saved=old?.version===1&&old.day===c.day?old.actors:{};
      const previous=c.office.attendance;
      if(!previous||previous.day!==c.day||!previous.arrived){
        const arrived={};
        if(!previous&&root.Career.clock(c).minute>555)for(const m of members)if(root.Office.locate(c,m.ref))arrived[m.ref]=true;
        c.office.attendance={day:c.day,arrived};
      }
      for(const floor of root.Office.OFFICE_FLOORS){
        const L=root.Office3DLayout.create(root.Office3DFloor),stored=c.office.layouts3d?.[floor];
        const layout=stored&&L.validate(stored).ok?L.restored(stored):L.copy(L.DEFAULT);
        const actors=members.filter(m=>root.Office.locate(c,m.ref)?.startsWith(floor+':')||m.ref==='player'&&!root.Office.locate(c,m.ref)&&floor===3).map(m=>{
          const source=root.OfficeCharacters?.resolve(m)||root.OfficeCharacters?.resolve({ref:'player'});
          const assignment=root.Office.locate(c,m.ref),hash=[...m.ref].reduce((s,ch)=>s+ch.charCodeAt(0),0),offset=(Number.isFinite(Number(source?.id))?Number(source.id):hash)%7;
          const a={ref:m.ref,name:m.name,role:m.role,gender:m.person.gender,desk:assignment?.split(':')[1]||null,homeFloor:floor,facing:2};
          this.records.set(m.ref,{a,member:m,source,assignment,work:0,visits:0,lunched:false,first:m.ref==='player'?45:75+offset*13,repeat:150+offset*17});return a;
        });
        const life=new root.Office3DLife.Simulation(L,actors,layout,{auto:false,floor});this.floors.set(floor,life);
        for(const a of actors){
          const rec=this.records.get(a.ref),s=saved?.[a.ref];
          if(s?.assignment===rec.assignment){rec.work=s.work||0;rec.visits=s.visits||0;rec.lunched=!!s.lunched;}
          if(s?.assignment===rec.assignment&&s.journey){
            if(this.restoreJourney(rec,s.journey))this.external(a);else this.atDesk(rec);
          }else if(c.office.attendance.arrived[a.ref]||!a.desk){
            this.atDesk(rec);
            if(s?.assignment===rec.assignment&&s.action&&s.action!=='return'&&root.Office3DLife.ACTIONS[s.action]){
              a.resumeStay={stay:s.stay,remaining:Math.max(.1,s.remaining||0)};resumes.push([a.ref,s.action]);
            }
          }else{
            const r=new W.PlayerRoutine(this.map,rec.assignment);r.beginCommute(a.index*750);
            this.journeys.set(a.ref,r);this.external(a);
          }
        }
      }
      for(const [ref,action] of resumes)this.command(ref,action);
      this.ambient=root.Office3DAmbient?new root.Office3DAmbient.Ambient(this):null;
      this.applyShifts();
    }
    life(ref){return this.floors.get(this.records.get(ref)?.a.homeFloor);}
    adopt(entries){
      for(const {member,routine:r} of entries){
        const rec=this.records.get(member.ref);if(!rec||!rec.assignment||rec.assignment!==r.seatKey)continue;
        if(r.activity==='dining'||r.activity==='commute'&&r.floor===1){
          this.journeys.set(member.ref,r);if(r.diningSeat){this.meals.set(member.ref,r.diningSeat);rec.lunched=true;}this.external(rec.a);
        }else{
          this.journeys.delete(member.ref);this.meals.delete(member.ref);this.atDesk(rec);rec.work=r.phase==='working'?r.elapsed/1000:0;rec.visits=r.visits;
          const action=r.phase==='toPantry'||r.phase==='drinking'?'water':r.phase==='strolling'||r.phase==='loitering'?'stroll':r.activity;
          if(action!=='commute'&&root.Office3DLife.ACTIONS[action])this.command(member.ref,action);
        }
      }
      this.applyShifts();
    }
    external(a){a.state='travelling';a.hidden=true;a.routePoints=[];a.transition=null;a.seated=false;a.slot=null;a.remaining=Infinity;}
    atDesk(rec){
      const {a}=rec,life=this.life(a.ref),d=life.layout.find(d=>d.id===a.desk);
      life.release(a);a.hidden=false;a.activity='return';a.routePoints=[];a.transition=null;a.seatTarget=null;a.pending=null;
      a.position=d?life.L.anchor(d,'seat'):{...life.L.ENTRY};a.seated=!!d;life.state(a,d?'working':'idle');
    }
    restoreJourney(rec,s){
      const r=new W.PlayerRoutine(this.map,rec.assignment);
      for(const k of journeyFields)if(s[k]!==undefined)r[k]=copy(s[k]);
      r.diningSeat=W.DINING_SEATS.find(x=>x.id===s.diningSeatId)||null;r.paused=false;
      if(r.activity==='dining'&&!r.diningSeat)return false;
      this.journeys.set(rec.a.ref,r);if(r.diningSeat)this.meals.set(rec.a.ref,r.diningSeat);return true;
    }
    startMeal(rec){
      const seat=this.meals.get(rec.a.ref);
      if(!seat||rec.a.pending==='return'){this.meals.delete(rec.a.ref);this.life(rec.a.ref).state(rec.a,'offsite',0);return;}
      const r=new W.PlayerRoutine(this.map,rec.assignment);r.restoreAtWork();r.activity='dining';r.diningHomeFloor=rec.a.homeFloor;r.position=[...W.ENTRY];r.route=[];
      r.diningSeat=seat;r.phaseTo('boardingDiningElevator');
      this.journeys.set(rec.a.ref,r);rec.lunched=true;this.external(rec.a);
    }
    command(ref,action){
      const rec=this.records.get(ref);if(!rec)return false;
      if(root.Career.clock(this.c).minute>=root.Career.departure(this.c,ref)&&action!=='leave')return false;
      this.ambient?.cancel(ref);
      const r=this.journeys.get(ref);
      if(r){
        if(action!=='return')return false;
        if(r.activity==='dining')r.leaveMeal();
        return true;
      }
      if(action==='eat'){
        if(rec.a.state!=='working')return false;
        const busy=new Set([...this.meals.values()].map(s=>s.id)),seat=W.DINING_SEATS.find(s=>!busy.has(s.id));
        if(!seat)return false;this.meals.set(ref,seat);rec.lunched=true;
      }else if(action==='return')this.meals.delete(ref);
      rec.work=0;
      return this.life(ref).command(rec.a.index,action);
    }
    applyShifts(control=null){
      const minute=root.Career.clock(this.c).minute;if(minute<root.Career.WORK_END)return;
      for(const rec of this.records.values()){
        const {a}=rec;if(minute<root.Career.departure(this.c,a.ref))continue;
        const life=this.life(a.ref);
        if(!rec.departing||a.state==='working'&&a.activity!=='leave'){
          if(control?.session&&(control.session.p.ref===a.ref||control.session.t.ref===a.ref))control.cancel('同事准备下班');
          this.ambient?.cancel(a.ref);rec.departing=true;
          const r=this.journeys.get(a.ref);if(r)r.goHome();else life.command(a.index,'leave');
        }
        if(minute>=root.Career.LIGHTS_OUT){
          this.journeys.delete(a.ref);this.meals.delete(a.ref);life.release(a);
          a.hidden=true;a.seated=false;a.pending=null;a.transition=null;a.routePoints=[];a.activity='leave';life.state(a,'away');
        }
      }
    }
    step(dt,control=null){
      this.applyShifts(control);
      // Player conversations hold the shared world, just as in the 2.5D runtime.
      if(control?.snapshot()?.state==='talking'){control.step(dt);return;}
      const engaged=control?.session?[control.session.p.ref,control.session.t.ref]:[];
      for(const life of this.floors.values()){
        if(control?.life===life)control.step(dt);else life.step(dt);
      }
      this.ambient?.step(dt,this.auto&&!control?.snapshot()&&root.Career.clock(this.c).minute<root.Career.WORK_END);
      for(const [ref,r] of [...this.journeys]){
        const rec=this.records.get(ref),life=this.life(ref);
        r.tick(dt*1000);
        if(r.floor===rec.a.homeFloor&&['arrivingWorkElevator','arrivingReturnElevator'].includes(r.phase)){
          this.journeys.delete(ref);this.meals.delete(ref);life.state(rec.a,'offsite',0);rec.a.activity='return';rec.work=0;
        }
      }
      for(const rec of this.records.values()){
        const {a}=rec,life=this.life(a.ref);
        if(a.state==='eating'&&!this.journeys.has(a.ref)){this.startMeal(rec);continue;}
        if(a.state!=='working'||engaged.includes(a.ref))continue;
        this.c.office.attendance.arrived[a.ref]=true;
        if(!this.auto||a.ref==='player'||rec.departing)continue;
        rec.work+=dt;
        const minute=root.Career.clock(this.c).minute;
        if(!rec.lunched&&minute>=720&&minute<840){this.command(a.ref,'eat');continue;}
        if(rec.work>=(rec.visits?rec.repeat:rec.first)){
          // Match the original staggered work intervals and occasional walk.
          this.command(a.ref,(rec.visits++%6===5)?'stroll':'water');
        }
      }
    }
    status(ref){
      const rec=this.records.get(ref);if(!rec)return null;
      const r=this.journeys.get(ref),a=rec.a;
      return {ref,name:a.name,floor:r?.floor||a.homeFloor,homeFloor:a.homeFloor,state:r?.phase||a.state,status:r?(r.phase==='waitingDiningSeat'?'等候餐厅空位':r.snapshot().status):this.life(ref).status(a),hidden:r?['boardingWorkElevator','arrivingWorkElevator','boardingDiningElevator','arrivingDiningElevator','boardingReturnElevator','arrivingReturnElevator'].includes(r.phase):a.hidden};
    }
    publicEntries(){return [...this.journeys].map(([ref,routine])=>({...this.records.get(ref),routine})).filter(x=>x.source);}
    checkpoint(){
      if(this.c.day!==this.day)return;
      this.ambient?.checkpoint();
      const actors={};
      for(const [ref,rec] of this.records){
        const {a}=rec,r=this.journeys.get(ref);let journey;
        if(r){journey={diningSeatId:r.diningSeat?.id};for(const k of journeyFields)if(r[k]!==undefined)journey[k]=copy(r[k]);}
        const social=a.state.startsWith('social');
        actors[ref]={assignment:rec.assignment,work:rec.work,visits:rec.visits,lunched:rec.lunched,action:social?'return':a.pending||a.activity,stay:a.state,remaining:Number.isFinite(a.remaining)?a.remaining:0,journey};
      }
      this.c.office.routines3d={version:1,day:this.day,actors};
    }
    resetFloor(floor,layout){
      for(const a of this.floors.get(floor).actors)this.ambient?.cancel(a.ref);
      const life=this.floors.get(floor);life.reset(layout);
      for(const a of life.actors){if(this.journeys.has(a.ref))this.external(a);else{this.meals.delete(a.ref);this.atDesk(this.records.get(a.ref));}}
      this.applyShifts();
    }
  }
  root.Office3DWorld={World};if(typeof module!=='undefined')module.exports=root.Office3DWorld;
})(typeof window==='undefined'?globalThis:window);
