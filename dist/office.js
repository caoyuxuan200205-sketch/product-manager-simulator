/* Physical desks are independent of project task seats; stored with the career. */
(function(root){
  'use strict';
  const FLOORS=[1,2,3,4,5],OFFICE_FLOORS=[3,4,5];
  const FLOOR_INFO=Object.freeze({
    1:{name:'大堂 · 门厅',type:'lobby',art:'assets/office/office-floor-1f-lobby-v1.png',alt:'一楼公司大堂：玻璃入口、接待前台和访客等候区，后方有电梯、楼梯间和男女洗手间'},
    2:{name:'员工餐厅',type:'restaurant',art:'assets/office/office-floor-2f-restaurant-v1.png',alt:'二楼员工餐厅：自助餐台、用餐座位和饮品区，后方电梯、楼梯间和男女洗手间与其他楼层对齐'},
    3:{name:'产品 · 协作空间',type:'office',art:'assets/office/office-floor-v6-passage-clean.png'},
    4:{name:'研发 · 工程空间',type:'office',art:'assets/office/office-floor-v6-passage-clean.png'},
    5:{name:'创新 · 共享空间',type:'office',art:'assets/office/office-floor-v6-passage-clean.png'}
  });
  // Chair anchors on office-floor-v6-passage-clean.png (1536 × 1024), shared by every floor.
  const PODS=[[[618,420],[671,393],[684,476],[752,442]],[[908,426],[961,398],[980,476],[1048,444]],[[397,527],[450,497],[462,582],[536,548]],[[707,544],[762,514],[772,598],[840,559]],[[1023,547],[1078,517],[1088,604],[1158,563]],[[513,649],[569,619],[581,708],[651,668]],[[829,664],[880,630],[896,718],[967,677]]];
  const DESKS=PODS.flatMap((pod,i)=>pod.map(([x,y],j)=>({id:String.fromCharCode(65+i)+'0'+(j+1),x:x/1536*100,y:y/1024*100,zone:String.fromCharCode(65+i)})));
  function roster(c,people=[]){
    const seen=new Set();
    const nodes=root.OrgChart?.nodes(c,people)||[{ref:'player',person:{...c.player,name:c.player?.name||'你',isPlayer:true},title:'产品经理',unit:{name:'我的团队'}},...people.filter(p=>p.state==='已入职').map(p=>({ref:'talent:'+p.id,person:p,title:p.role,mentored:true,unit:{name:'我的团队'}}))];
    return nodes.filter(n=>n.ref&&n.person&&!seen.has(n.ref)&&seen.add(n.ref)).map(n=>({ref:n.ref,person:n.person,name:n.person.name,role:n.title||'同事',department:n.unit?.name||'公司',kind:n.ref==='player'?'player':n.mentored?'intern':'colleague'})).sort((a,b)=>({player:0,intern:1,colleague:2}[a.kind]-{player:0,intern:1,colleague:2}[b.kind]));
  }
  const key=(floor,desk)=>floor+':'+desk;
  function ensure(c,people=[]){
    const members=roster(c,people),valid=new Set(members.map(p=>p.ref));
    if(!c.office||typeof c.office!=='object')c.office={version:2,assignments:{}};
    // v1 stored the three office floors as 1–3. Migrate once, leaving decor/social
    // data intact; later ensure calls must never shift the assignments again.
    const legacy=c.office.version===1,old=c.office.assignments||{},clean={},used=new Set();
    for(const floor of OFFICE_FLOORS)for(const desk of DESKS){
      const k=key(floor,desk.id),ref=old[key(legacy?floor-2:floor,desk.id)];
      if(valid.has(ref)&&!used.has(ref)){clean[k]=ref;used.add(ref);}
    }
    c.office.version=2;
    c.office.assignments=clean;
    return {office:c.office,members};
  }
  function locate(c,ref){return Object.keys(c.office?.assignments||{}).find(k=>c.office.assignments[k]===ref)||null;}
  function assign(c,people,floor,desk,ref){
    const {office,members}=ensure(c,people);
    if(!OFFICE_FLOORS.includes(floor)||!DESKS.some(d=>d.id===desk))throw Error('请选择有效工位');
    if(!members.some(m=>m.ref===ref))throw Error('该成员已不在公司，请重新选择');
    const target=key(floor,desk),previous=locate(c,ref),occupant=office.assignments[target];
    if(occupant&&occupant!==ref)throw Error('这个工位已有人，请先移出原成员');
    if(previous)delete office.assignments[previous];
    office.assignments[target]=ref;
    return target;
  }
  function unassign(c,people,floor,desk){ensure(c,people);delete c.office.assignments[key(floor,desk)];}
  function clearFloor(c,people,floor){
    if(!OFFICE_FLOORS.includes(floor))throw Error('该楼层没有办公工位');
    const {office}=ensure(c,people);let count=0;
    for(const desk of DESKS){const k=key(floor,desk.id);if(office.assignments[k]){delete office.assignments[k];count++;}}
    return count;
  }
  function autoArrange(c,people,floor){
    if(!OFFICE_FLOORS.includes(floor))throw Error('该楼层没有办公工位');
    const {office,members}=ensure(c,people),waiting=members.filter(m=>!locate(c,m.ref));let count=0;
    for(const d of DESKS){const k=key(floor,d.id);if(!office.assignments[k]&&waiting.length){office.assignments[k]=waiting.shift().ref;count++;}}
    return count;
  }
  const api={FLOORS,OFFICE_FLOORS,FLOOR_INFO,DESKS,roster,ensure,locate,assign,unassign,clearFloor,autoArrange,key};
  root.Office=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
