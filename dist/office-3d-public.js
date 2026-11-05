import * as THREE from './vendor/three/three.module.js';

// Public floors render the existing journey coordinates. Movement, seat ownership,
// clock and save data remain owned by Office3DWorld.
export async function mountPublic3D(host,{world,floor,step,selection,onTrack,onNavigate}) {
  const W=window.OfficeWalk,P=window.Office3DPose,$=s=>host.querySelector(s),viewport=$('#viewport');
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-14,14,10,-10,.1,120);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-label',`${floor}F ${floor===1?'大堂':'餐厅'} 3D 场景`);viewport.prepend(renderer.domElement);
  const point=([x,y],height=0)=>{const [u,v]=W.iso([x,y]);return new THREE.Vector3((u-850)/50,height,(-v-80)/50);};
  const target=new THREE.Vector3(0,0,0),pan=new THREE.Vector3(),offset=new THREE.Vector3(24,22,24);
  function place(){camera.position.copy(target).add(pan).add(offset);camera.lookAt(target.clone().add(pan));camera.updateMatrixWorld();}
  function focus(x,z,zoom=2.2,keep=false){if(!keep)onNavigate();pan.set(x-target.x,0,z-target.z);camera.zoom=zoom;resize();}
  function resize(){const width=viewport.clientWidth,height=viewport.clientHeight;if(!width||!height)return;const aspect=width/height,half=Math.max(8,10/aspect);camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();renderer.setSize(width,height);place();}
  scene.add(new THREE.HemisphereLight('#fffdf5','#89948a',2.6));
  const sun=new THREE.DirectionalLight('#fff1d8',3);sun.position.set(-10,22,12);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:1,far:65});sun.shadow.normalBias=.03;scene.add(sun);
  const mats=new Map();
  function mat(color){if(!mats.has(color))mats.set(color,new THREE.MeshStandardMaterial({color,roughness:.85}));return mats.get(color);}
  function mesh(geometry,material,parent=scene){const m=new THREE.Mesh(geometry,material);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  function box(x,y,z,w,h,d,color,parent=scene){const m=mesh(new THREE.BoxGeometry(w,h,d),mat(color),parent);m.position.set(x,y,z);return m;}
  function cyl(x,y,z,r,h,color,parent=scene){const m=mesh(new THREE.CylinderGeometry(r,r,h,20),mat(color),parent);m.position.set(x,y,z);return m;}
  function polygon(coords,y,h,color){
    const shape=new THREE.Shape(),ps=coords.map(p=>point(p));ps.forEach((p,i)=>i?shape.lineTo(p.x,-p.z):shape.moveTo(p.x,-p.z));shape.closePath();
    const m=mesh(new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false}),mat(color));m.rotation.x=-Math.PI/2;m.position.y=y;return m;
  }
  function beam(a,b,y,height,width,color){const m=box((a.x+b.x)/2,y,(a.z+b.z)/2,a.distanceTo(b),height,width,color);m.rotation.y=-Math.atan2(b.z-a.z,b.x-a.x);return m;}
  function label(text,p,cls='zone'){const el=document.createElement('div');el.className=cls;el.textContent=text;$('#labels').append(el);return {el,p};}
  const signs=[];
  function sign(text,xy){signs.push(label(text,point(xy,.06)));}
  function plant(xy){const p=point(xy);cyl(p.x,.25,p.z,.28,.5,'#d9d1bd');for(let i=0;i<5;i++){const m=mesh(new THREE.SphereGeometry(.29,9,7),mat(i%2?'#778f62':'#54745b'));m.scale.set(.7,1.7,.7);m.position.set(p.x+Math.sin(i*2.4)*.18,.75+(i%2)*.15,p.z+Math.cos(i*2.4)*.18);}}
  const outline=[[115,553],[668,245],[807,175],[1010,279],[1470,532],[1420,625],[773,970]];
  polygon(outline,-.25,.25,'#d9d9ce');polygon(outline,0,.035,floor===1?'#f2f0e7':'#ecefe4');
  const outline3=outline.map(p=>point(p));
  for(const [a,b] of [[0,1],[1,2],[2,3],[3,4]]){
    const start=outline3[a],end=outline3[b];beam(start,end,.55,1.1,.13,'#d5d9cc');beam(start,end,1.12,.06,.18,'#93a694');
  }
  // Floor inlays and short front edges keep the entire interior visible.
  for(let i=0;i<outline3.length;i++)beam(outline3[i],outline3[(i+1)%outline3.length],.035,.025,.035,'#bfc9bc');
  // Clip the grid by drawing only line segments whose ends lie on the floor.
  const pts=[];for(let x=-12;x<=14;x++)for(let z=-12;z<=14;z++){
    const screen=(x,z)=>W.screen([x*50+850,-z*50-80]);
    for(const [dx,dz] of [[1,0],[0,1]])if(W.inside(screen(x,z),outline)&&W.inside(screen(x+dx,z+dz),outline))pts.push(new THREE.Vector3(x,.04,z),new THREE.Vector3(x+dx,.04,z+dz));
  }
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:'#dce0d5',transparent:true,opacity:.65})));
  const lift=point(W.ENTRY),doors=[];
  for(let n=-1;n<=1;n++){
    const x=lift.x+n*1.65,z=lift.z-.35;
    box(x,1.22,z,1.58,2.44,.42,'#bec8be');box(x,1.13,z+.24,1.3,2.17,.05,'#344a44');
    const pair=[];for(const side of [-1,1]){const d=box(x+side*.315,1.1,z+.29,.62,2.1,.055,'#91a7a1');pair.push({d,x:d.position.x,side});}
    doors.push(pair);box(x,2.3,z+.28,.5,.15,.06,'#315b4a');
  }
  sign('电梯厅 · 1—5F',[800,305]);
  const zones=[{name:'电梯厅',point:W.ENTRY}];
  if(floor===1){
    // Keep reception and furniture beside the original entrance-to-lift route.
    const r=point([580,590]);box(r.x,.5,r.z,3.8,1,1.05,'#bba485');box(r.x,1.04,r.z,4,.13,1.18,'#f6f3e9');box(r.x,.55,r.z+.55,3.5,.28,.025,'#315f4b');
    box(r.x+.65,1.31,r.z-.2,.6,.4,.05,'#46534d');box(r.x+.65,1.12,r.z-.2,.06,.2,.12,'#677870');
    sign('RECEPTION · 访客接待',[610,660]);plant([440,600]);plant([660,540]);
    const entry=point(W.LOBBY_ENTRANCE);box(entry.x,.065,entry.z,2.8,.05,1.7,'#859886');
    for(const dx of [-1.5,1.5])box(entry.x+dx,1.1,entry.z,.08,2.2,.09,'#698679');
    box(entry.x,2.2,entry.z,3.08,.1,.1,'#698679');sign('WELCOME · 公司入口',[330,718]);
    for(const xy of [[1040,590],[1200,560]]){const p=point(xy);box(p.x,.31,p.z,2.2,.52,.83,'#8ba394');box(p.x,.66,p.z-.36,2.2,.55,.18,'#6c8977');box(p.x-1.05,.53,p.z,.16,.38,.85,'#6c8977');box(p.x+1.05,.53,p.z,.16,.38,.85,'#6c8977');}
    const t=point([1120,650]);cyl(t.x,.38,t.z,.7,.13,'#c0aa8a');cyl(t.x,.18,t.z,.08,.36,'#566c5d');plant([1310,595]);plant([960,425]);
    sign('等候休息区',[1150,743]);
    // Open security lanes beside the turn in the commuting path.
    const gate=point([720,380]);for(const dx of [-.85,.85,2.5])box(gate.x+dx,.5,gate.z,.24,1,.95,'#a2b2a8');
    sign('员工通道',[755,440]);zones.push({name:'公司入口',point:W.LOBBY_ENTRANCE},{name:'访客接待',point:[580,590]},{name:'等候区',point:[1120,650]});
  }else{
    const kitchen=W.DINING_FIXTURES[0];polygon(kitchen,.04,.87,'#ae9774');polygon(kitchen,.91,.09,'#f5f1e5');
    for(let i=0;i<6;i++){const p=point([410+i*37,414-i*19]);box(p.x,1.03,p.z,.5,.065,.45,'#687f71');cyl(p.x,1.08,p.z,.13,.08,i%2?'#c29e4f':'#759653');}
    sign('取餐区 · 今日午餐',[380,595]);
    for(const s of W.DINING_SEATS){
      polygon(s.table,.79,.10,'#d7c39f');const middle=point(s.table.reduce((a,p)=>[a[0]+p[0]/4,a[1]+p[1]/4],[0,0]));cyl(middle.x,.4,middle.z,.08,.8,'#637d69');
      const c=point(s.foot),toward=middle.clone().sub(c).normalize(),back=c.clone().addScaledVector(toward,-.28);
      const seat=box(c.x,.5,c.z,.64,.12,.64,'#809c7f');seat.rotation.y=Math.atan2(toward.x,toward.z);
      const b=box(back.x,.77,back.z,.64,.47,.09,'#66876b');b.rotation.y=seat.rotation.y;
      for(const dx of [-.23,.23])for(const dz of [-.23,.23])box(c.x+dx,.24,c.z+dz,.045,.48,.045,'#627460');
      const plate=point(s.plate);cyl(plate.x,.91,plate.z,.18,.03,'#fffdf2');cyl(plate.x,.94,plate.z,.105,.025,'#bfa05f');
    }
    polygon(W.DINING_FIXTURES[6],.8,.10,'#d7c39f');
    for(const xy of [[760,520],[815,491]]){const p=point(xy);box(p.x,.42,p.z,.12,.84,.12,'#6a806a');}
    polygon(W.DINING_FIXTURES[10],.04,.88,'#8eaa91');polygon(W.DINING_FIXTURES[10],.92,.07,'#edf0e6');
    polygon(W.DINING_FIXTURES[11],.05,.43,'#8da383');plant([1390,525]);plant([680,870]);
    sign('共享餐桌',[795,627]);sign('餐盘回收',[1210,665]);
    zones.push({name:'取餐区',point:W.DINING_COUNTER},{name:'用餐区',point:[850,590]},{name:'餐盘回收',point:[1210,610]});
  }
  const ring=mesh(new THREE.RingGeometry(.36,.43,48),new THREE.MeshBasicMaterial({color:'#dfb451',side:THREE.DoubleSide,depthTest:false,transparent:true,opacity:.95}));ring.rotation.x=-Math.PI/2;ring.renderOrder=5;ring.visible=false;
  const loader=new THREE.TextureLoader(),actors=[],records=[...world.records.values()].filter(r=>r.source);
  const loaded=await Promise.all(records.map(r=>loader.loadAsync(r.source.src)));
  for(const [i,rec] of records.entries()){
    const texture=loaded[i];texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;
    const visual=mesh(new THREE.PlaneGeometry(1,1,1,3),new THREE.MeshBasicMaterial({map:texture,alphaTest:.28,side:THREE.DoubleSide}));visual.castShadow=false;visual.receiveShadow=false;
    const {el}=label(rec.a.name,new THREE.Vector3(),'person-label');el.setAttribute('role','button');el.tabIndex=0;el.onclick=()=>onTrack(rec.a.ref);el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onTrack(rec.a.ref);}};
    actors.push({ref:rec.a.ref,source:rec.source,visual,texture,label:el,position:new THREE.Vector3(),hidden:true,state:''});
  }
  function project(p){const q=p.clone().project(camera);return {x:(q.x+1)/2*viewport.clientWidth,y:(1-q.y)/2*viewport.clientHeight,z:q.z};}
  function draw(){
    const selected=selection(),follow=world.journeys.get(selected.ref);
    if(selected.following&&follow?.floor===floor){const p=point(follow.position);pan.lerp(p.clone().sub(target),.14);place();}
    const up=new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion),normal=new THREE.Vector3(0,0,1).applyQuaternion(camera.quaternion),tangent=normal.y/up.y;
    ring.visible=false;
    for(const a of actors){
      const r=world.journeys.get(a.ref);a.hidden=!r||r.floor!==floor||r.entryWait>0||['boardingWorkElevator','boardingDiningElevator','arrivingDiningElevator','boardingReturnElevator'].includes(r.phase);
      a.visual.visible=!a.hidden;a.label.hidden=a.hidden;if(a.hidden)continue;
      const seated=r.phase==='eating',dir=r.direction,index=seated?(dir===2?18:dir===3?19:16+Math.floor(r.time/500)%2):dir*4+(r.route.length?Math.floor(r.time/155)%4:0),f=a.source.frames[index];
      a.state=r.phase;a.position.copy(point(r.position));a.texture.repeat.set(f.sw/a.texture.image.width,f.sh/a.texture.image.height);a.texture.offset.set(f.sx/a.texture.image.width,1-(f.sy+f.sh)/a.texture.image.height);
      const root=a.position.clone();root.y=seated?P.SEAT_TOP:.05;
      let spec;if(seated){spec=P.calibration(a.ref==='player'?'player':'lin',index);if(a.ref!=='player'){const ref=window.LinZihanSprite.frames[index];spec={torso:spec.torso,hip:[spec.hip[0]*f.sw/ref.sw,spec.hip[1]*f.sh/ref.sh],foot:[spec.foot[0]*f.sw/ref.sw,spec.foot[1]*f.sh/ref.sh]};}}
      const center=seated?point(r.diningSeat.plate):root,foot=a.position.clone().addScaledVector(center.clone().sub(a.position).normalize(),seated?.35:0);foot.y=.05;
      const delta=foot.clone().sub(root).applyQuaternion(camera.quaternion.clone().invert());
      const bands=seated?[0,spec.hip[1],(spec.hip[1]+spec.foot[1])/2,f.sh]:[0,f.sh/3,f.sh*2/3,f.sh],pos=a.visual.geometry.attributes.position,uv=a.visual.geometry.attributes.uv;
      for(let row=0;row<4;row++)for(let col=0;col<2;col++){
        const py=bands[row],px=col*f.sw,y=(f.sh-py)*P.STANDING_HEIGHT/f.sh,p=seated?P.seatedVertex(px,py,spec,dir===0?-1:1,delta,tangent):{x:(px-f.anchorX)*P.STANDING_HEIGHT/f.sh,y,z:y*tangent};pos.setXYZ(row*2+col,p.x,p.y,p.z);uv.setXY(row*2+col,col,1-py/f.sh);
      }
      pos.needsUpdate=true;uv.needsUpdate=true;a.visual.geometry.computeBoundingSphere();a.visual.position.copy(root);a.visual.quaternion.copy(camera.quaternion);
      const chosen=selected.ref===a.ref;a.visual.material.color.set(chosen?'#fff2cd':'#ffffff');a.label.classList.toggle('is-selected',chosen);a.label.textContent=`${world.records.get(a.ref).a.name} · ${r.snapshot().status}`;
      if(chosen){ring.visible=true;ring.position.copy(foot);ring.position.y=.07;}
      const head=root.clone();head.y+=(seated?spec.torso:P.STANDING_HEIGHT)/up.y+.16;const q=project(head);a.label.style.left=q.x+'px';a.label.style.top=q.y+'px';a.label.hidden=q.z<-1||q.z>1||q.x<0||q.x>viewport.clientWidth||q.y<0||q.y>viewport.clientHeight;
    }
    const open=[...world.journeys.values()].some(r=>r.floor===floor&&/Elevator/.test(r.phase));for(const [i,pair]of doors.entries())for(const d of pair)d.d.position.x=THREE.MathUtils.lerp(d.d.position.x,d.x+(i===1&&open?d.side*.5:0),.2);
    for(const s of signs){const q=project(s.p);s.el.style.left=q.x+'px';s.el.style.top=q.y+'px';s.el.hidden=q.x<0||q.x>viewport.clientWidth||q.y<0||q.y>viewport.clientHeight;}
    $('#zoom-value').textContent=Math.round(camera.zoom*100)+'%';renderer.render(scene,camera);
  }
  $('#zones').replaceChildren(...zones.map(z=>{const b=document.createElement('button');b.textContent=z.name;b.onclick=()=>{const p=point(z.point);focus(p.x,p.z);};return b;}));
  let drag=null;
  renderer.domElement.oncontextmenu=e=>e.preventDefault();
  renderer.domElement.onpointerdown=e=>{if(e.button===0&&!e.shiftKey){drag={x:e.clientX,y:e.clientY,click:true};return;}onNavigate();drag={x:e.clientX,y:e.clientY,pan:pan.clone()};renderer.domElement.setPointerCapture(e.pointerId);};
  renderer.domElement.onpointermove=e=>{if(!drag?.pan)return;const scale=(camera.top-camera.bottom)/(viewport.clientHeight*camera.zoom),dx=(e.clientX-drag.x)*scale,dy=(e.clientY-drag.y)*scale;pan.copy(drag.pan).add(new THREE.Vector3(-dx*.707+dy*.77,0,dx*.707+dy*.77));place();};
  renderer.domElement.onpointerup=e=>{if(drag?.click&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5){const rect=renderer.domElement.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera);const hit=ray.intersectObjects(actors.filter(a=>!a.hidden).map(a=>a.visual))[0];if(hit)onTrack(actors.find(a=>a.visual===hit.object).ref);}drag=null;};
  renderer.domElement.onpointercancel=()=>{drag=null;};
  viewport.addEventListener('wheel',e=>{e.preventDefault();camera.zoom=THREE.MathUtils.clamp(camera.zoom*Math.exp(-e.deltaY*.001),.6,4);camera.updateProjectionMatrix();},{passive:false});
  $('#fit').onclick=()=>{onNavigate();pan.set(0,0,0);camera.zoom=1;resize();};
  for(const [id,delta]of [['zoom-in',.2],['zoom-out',-.2]])$('#'+id).onclick=()=>{camera.zoom=THREE.MathUtils.clamp(camera.zoom+delta,.6,4);camera.updateProjectionMatrix();};
  const observer=new ResizeObserver(resize);observer.observe(viewport);resize();draw();let disposed=false,last=0,raf;
  function frame(now){if(disposed)return;const dt=last?Math.min(.1,(now-last)/1000):0;last=now;step(dt);draw();raf=requestAnimationFrame(frame);}raf=requestAnimationFrame(frame);
  return {actors,focus,resize,isEditing:()=>false,advance(seconds){for(let t=0;t<seconds;t+=.025)step(Math.min(.025,seconds-t));draw();},selection:()=>({...selection(),highlight:ring.visible,pan:{x:pan.x,z:pan.z}}),snapshot:()=>({floor,renderer:'3d',actors:actors.map(a=>({ref:a.ref,hidden:a.hidden,state:a.state,position:a.position.toArray()}))}),dispose(){disposed=true;cancelAnimationFrame(raf);observer.disconnect();scene.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material]){m.map?.dispose();m.dispose();}}});renderer.dispose();renderer.domElement.remove();host.querySelectorAll('.person-label,.zone').forEach(e=>e.remove());}};
}
