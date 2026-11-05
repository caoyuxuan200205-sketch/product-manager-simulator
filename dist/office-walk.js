/* Isometric aisle navigation and the player's local ambient state machine.
 * Coordinates use the 1536 x 1024 floor asset. No game time/AP/task mutations.
 */
(function(root){
  'use strict';
  const SLOPE=.55,GRID=8,DESK_TOP_RISE=39,POD_VISUAL_RISE=15;
  const iso=([x,y])=>[(x+y/SLOPE)/2,(x-y/SLOPE)/2];
  const screen=([u,v])=>[u+v,(u-v)*SLOPE];
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const ENTRY=[807,216],PANTRY=[1110,423.5];
  // 1F: revolving entrance → reception aisle → access-gate lane → lifts.
  // This corridor belongs to the lobby art, not the office-floor furniture map.
  const LOBBY_ENTRANCE=[280,666];
  const LOBBY_ROUTE=[[329,604],[415,548],[502,480],[615,420],[713,376],[768,326],[812,270],ENTRY,[817,179]];
  // All anchors are feet on the floor, not furniture/image centres.
  const MEETING_ROOM=[[318,382],[519,271],[650,343],[431,463]];
  const DOOR=[[573,385],[608,366]];
  const WALLS=[[MEETING_ROOM[0],MEETING_ROOM[1]],[MEETING_ROOM[1],MEETING_ROOM[2]],
    [MEETING_ROOM[2],DOOR[1]],[DOOR[0],MEETING_ROOM[3]],[MEETING_ROOM[3],MEETING_ROOM[0]]];
  const SPOTS={
    meeting:{point:[530,390.5],via:[[590,379.5]],go:'toMeeting',stay:'meeting',dwell:9000,face:2},
    lounge:{point:[1240,605],via:[[1200,627]],go:'toLounge',stay:'resting',dwell:8000,face:3},
    printer:{point:[390,698.5],via:[[420,682]],go:'toPrinter',stay:'printing',dwell:5000,face:2},
    reception:{point:[840,880],via:[[890,819.5],[830,852.5]],go:'toReception',stay:'receiving',dwell:7000,face:0},
    // The only access to the rear restroom corridor is the short new opening
    // immediately right of the pantry; the remaining glazing is impassable.
    mensRoom:{point:[1219,262],portal:[1230,423],corridor:[[1234,357],[1220,298]],inside:[1224,231],via:[],go:'toMensRoom',opening:'openingMensRoom',entering:'enteringMensRoom',closing:'closingMensRoom',stay:'usingMensRoom',openingExit:'openingMensExit',exiting:'exitingMensRoom',closingExit:'closingMensExit',dwell:9000,face:3},
    womensRoom:{point:[1320,327],portal:[1230,423],corridor:[[1234,357],[1290,345]],inside:[1325,294],via:[],go:'toWomensRoom',opening:'openingWomensRoom',entering:'enteringWomensRoom',closing:'closingWomensRoom',stay:'usingWomensRoom',openingExit:'openingWomensExit',exiting:'exitingWomensRoom',closingExit:'closingWomensExit',dwell:9000,face:3}
  };
  const FLOOR=[[94,556],[668,245],[807,185],[987,274],[1424,532],[1406,606],[773,949]];
  const FIXTURES=[
    [[423,333],[512,285],[577,320],[484,373]], // meeting table and chairs, room itself is accessible
    [[358,407],[402,382],[450,407],[414,442]], // meeting-room lounge furniture
    [[970,311],[1002,294],[1191,397],[1159,416]], // pantry back counter
    [[790,286],[856,248],[1009,335],[943,385]], // entire pantry island, including its white end cap
    [[1275,502],[1335,470],[1420,517],[1390,578],[1350,581]], // sofa
    [[1265,547],[1310,521],[1347,544],[1325,579],[1285,581]], // coffee table
    [[1260,578],[1284,565],[1310,581],[1290,612]], // lounge chair
    [[687,881],[718,863],[818,918],[791,958]], // reception desk
    [[785,814],[816,802],[849,824],[824,857]], // reception chair
    [[847,850],[882,831],[915,851],[891,878]], // reception coffee table
    [[855,891],[885,875],[914,894],[886,930]], // reception chair
    [[249,657],[282,639],[365,685],[331,723]] // printer cabinet
  ];
  // Visible furniture extends above its floor contact polygon in the backdrop.
  // These rises keep feet off tabletops and counters without blocking the aisle.
  const FIXTURE_TOP_RISES=[25,20,35,35,25,20,20,30,20,0,20,30];
  // Raised furniture and pillars occupy visible space above their floor
  // contacts. Keep each footprint tight so the surrounding aisles connect.
  const SCENE_BLOCKERS=[
    [[608,294],[632,278],[657,297],[654,347],[628,362],[607,344]], // meeting-room glass post
    [[630,242],[654,221],[708,244],[712,300],[675,326],[631,304]], // meeting-room planter
    [[78,445],[270,354],[307,373],[307,494],[114,585],[78,562]], // phone booths along the left wall
    [[617,789],[744,739],[762,856],[705,910],[619,891]], // lower divider and its planters
    [[691,857],[808,878],[824,924],[824,964],[711,974],[691,936]], // counter in front of the divider
    [[1090,642],[1118,625],[1148,644],[1148,765],[1117,782],[1090,763]], // right-edge pillar
    [[1130,689],[1255,619],[1291,639],[1291,710],[1148,783],[1130,758]], // planter bookshelf
    [[1063,715],[1101,681],[1137,717],[1141,778],[1081,809],[1063,789]], // plant by that shelf
    [[220,623],[241,587],[280,593],[297,650],[268,686],[220,667]], // plant beside printer cabinet
    [[455,732],[476,713],[505,731],[505,803],[477,823],[455,810]], // lower-edge pillar
    [[477,775],[499,752],[538,775],[538,819],[497,840],[477,823]] // plant beside that pillar
  ];
  // The restaurant uses the same 1536×1024 shell, but has its own furniture map.
  // A seat has a walkable approach and a final chair anchor for the sitting sprite.
  // Enter the serving aisle from the front. Walking straight from the lifts to
  // the old end-cap point made the sprite appear to stand on the buffet.
  const DINING_SERVICE_VIA=[[750,310],[755,395]],DINING_COUNTER=[610,455];
  const DINING_FIXTURES=[
    [[80,515],[494,286],[685,348],[687,394],[340,550]], // kitchen, buffet and white end cap
    [[780,328],[832,300],[888,329],[836,359]],
    [[637,425],[690,399],[741,428],[689,455]],
    [[923,417],[975,389],[1028,419],[976,447]],
    [[1031,482],[1083,455],[1139,485],[1087,514]],
    [[475,544],[527,516],[584,545],[532,576]],
    [[633,539],[807,443],[930,505],[758,605]], // communal table
    [[915,583],[969,558],[1024,588],[970,617]],
    [[442,663],[493,635],[548,666],[496,694]],
    [[795,675],[846,648],[901,680],[850,706]],
    [[1110,591],[1264,516],[1307,548],[1154,627]], // tray return
    [[1230,470],[1394,388],[1480,433],[1320,530]] // window booths
  ];
  // Visible tabletop surfaces are separate from floor collision footprints.
  const DINING_TABLES=Object.freeze([
    [[648,431],[692,408],[736,432],[691,458]],
    [[787,352],[831,328],[880,352],[834,378]],
    [[931,416],[973,392],[1021,417],[975,446]],
    [[1052,498],[1094,474],[1137,499],[1096,525]],
    [[489,521],[537,495],[583,522],[534,551]],
    [[935,594],[980,570],[1026,596],[981,625]],
    [[450,663],[496,639],[542,665],[498,692]],
    [[804,688],[849,662],[892,688],[849,715]]
  ]);
  const DINING_SEATS=Object.freeze([
    {id:'C01',pickup:[610,455],approach:[720,490],foot:[720,464],plate:[696,434],face:2},
    {id:'C02',pickup:[575,473],approach:[779,429],foot:[808,405],plate:[825,361],face:3},
    {id:'C03',pickup:[540,490],approach:[905,458],foot:[933,443],plate:[951,417],face:1},
    {id:'C04',pickup:[505,508],approach:[1140,554],foot:[1115,528],plate:[1090,497],face:2},
    {id:'C05',pickup:[470,525],approach:[595,608],foot:[567,578],plate:[552,531],face:2},
    {id:'C06',pickup:[435,543],approach:[1040,660],foot:[1002,636],plate:[995,604],face:2},
    {id:'C07',pickup:[400,560],approach:[535,751],foot:[522,718],plate:[500,676],face:2},
    {id:'C08',pickup:[645,438],approach:[895,760],foot:[867,730],plate:[866,698],face:2}
  ].map((seat,index)=>Object.freeze({...seat,table:DINING_TABLES[index]})));
  const inside=(p,poly)=>{
    let yes=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const a=poly[i],b=poly[j];
      if(((a[1]>p[1])!==(b[1]>p[1]))&&(p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]))yes=!yes;
    }
    return yes;
  };
  function segmentDistance(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)));return distance(p,[a[0]+t*dx,a[1]+t*dy]);}
  function buildMap(desks,options={}){
    const pods=[];
    for(const zone of [...new Set(desks.map(d=>d.zone))]){
      const seats=desks.filter(d=>d.zone===zone).map(d=>{const foot=[d.x*15.36,d.y*10.24+28];return {...d,foot,uv:iso(foot),back:Number(d.id.slice(1))<=2};});
      const us=seats.map(d=>d.uv[0]),vs=seats.map(d=>d.uv[1]);
      const box={u0:Math.min(...us)-12,u1:Math.max(...us)+12,v0:Math.min(...vs)-24,v1:Math.max(...vs)+24};
      const mid=(box.u0+box.u1)/2;
      for(const seat of seats){
        seat.approach=screen([seat.uv[0]<mid?box.u0-20:box.u1+20,seat.uv[1]]);
        // The ordinary right-side approach to E03 lands on the lower-edge
        // pillar; its chair can instead be reached from the open left aisle.
        if(seat.id==='E03')seat.approach=[1060,660];
      }
      // Footprint includes chairs. The short final approach is allowed only into one's own chair.
      pods.push({zone,...box,seats,table:{u0:box.u0+29,u1:box.u1-29,v0:box.v0+7,v1:box.v1-7}});
    }
    const blockedUV=([u,v])=>pods.some(b=>u>=b.u0-6&&u<=b.u1+6&&v>=b.v0-6&&v<=b.v1+6);
    // Tabletop art rises above the chair footprints. Keep routes off those
    // visible surfaces as well, or actors appear to walk across the desks.
    const deskTops=pods.map(({table:t})=>[[t.u0,t.v0],[t.u0,t.v1],[t.u1,t.v1],[t.u1,t.v0]].map(uv=>{
      const [x,y]=screen(uv);return [x,y-DESK_TOP_RISE];
    }));
    const podSilhouettes=pods.map(p=>[[p.u0-6,p.v0-6],[p.u1+6,p.v0-6],[p.u1+6,p.v1+6],[p.u0-6,p.v1+6]].map(uv=>{
      const [x,y]=screen(uv);return [x,y-POD_VISUAL_RISE];
    }));
    // Every four-seat pod has a tall cabinet at its upper-right end. Its top
    // and front face sit above the chair-foot polygon and must stay out of the
    // walking mask as well as the route planner.
    const podCabinets=pods.map(p=>{
      const [x,y]=p.seats[3].foot;
      return [[x-23,y-86],[x+1,y-106],[x+47,y-82],[x+47,y-27],[x+17,y-9],[x-23,y-32]];
    });
    // The raised planter shelf behind the far pair of desks is another visible
    // surface above the chair-foot polygon, shared by all seven pods.
    const podPlanters=pods.map(p=>{
      const [x,y]=p.seats[1].foot;
      return [[x+28,y-76],[x+48,y-90],[x+87,y-62],[x+87,y-24],[x+46,y-15],[x+28,y-38]];
    });
    const outline=options.floor||FLOOR,fixtures=options.fixtures||FIXTURES,walls=options.walls||WALLS;
    const fixtureTops=options.fixtures?[]:fixtures.map((poly,i)=>poly.map(([x,y])=>[x,y-FIXTURE_TOP_RISES[i]]));
    const sceneBlockers=options.fixtures?[]:SCENE_BLOCKERS;
    const walkable=p=>inside(p,outline)&&!fixtures.some(poly=>inside(p,poly))&&!fixtureTops.some(poly=>inside(p,poly))&&!sceneBlockers.some(poly=>inside(p,poly))&&!deskTops.some(poly=>inside(p,poly))&&!podSilhouettes.some(poly=>inside(p,poly))&&!podCabinets.some(poly=>inside(p,poly))&&!podPlanters.some(poly=>inside(p,poly))&&!walls.some(([a,b])=>segmentDistance(p,a,b)<6)&&!blockedUV(iso(p));
    const clear=(a,b)=>{const n=Math.max(1,Math.ceil(distance(a,b)/2));for(let i=0;i<=n;i++)if(!walkable([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]))return false;return true;};
    const seat=id=>pods.flatMap(p=>p.seats).find(d=>d.id===id);
    const cellKey=(u,v)=>u+','+v;
    const fromKey=k=>screen(k.split(',').slice(0,2).map(n=>Number(n)*GRID));
    const nodeCache=new Map(),edgeCache=new Map(),clearanceCache=new Map();
    const nodeFree=k=>{if(!nodeCache.has(k))nodeCache.set(k,walkable(fromKey(k)));return nodeCache.get(k);};
    const edgeFree=(a,b)=>{const k=[a,b].sort().join('|');if(!edgeCache.has(k))edgeCache.set(k,clear(fromKey(a),fromKey(b)));return edgeCache.get(k);};
    // Prefer the middle of desk aisles when several equally short grid routes
    // exist, instead of following a table edge. Seat approaches remain legal.
    const clearanceCost=k=>{
      if(!pods.length)return 0;
      if(!clearanceCache.has(k)){
        const point=fromKey(k);
        let nearest=Infinity;
        for(const poly of podSilhouettes)for(let i=0;i<poly.length;i++)nearest=Math.min(nearest,segmentDistance(point,poly[i],poly[(i+1)%poly.length]));
        const deficit=Math.max(0,18-nearest)/18;
        clearanceCache.set(k,.1*deficit*deficit);
      }
      return clearanceCache.get(k);
    };
    const nearest=p=>{
      if(!walkable(p))return null;
      const [u,v]=iso(p).map(n=>Math.round(n/GRID)),candidates=[];
      for(let du=-3;du<=3;du++)for(let dv=-3;dv<=3;dv++){const k=cellKey(u+du,v+dv);if(nodeFree(k))candidates.push(k);}
      candidates.sort((a,b)=>distance(p,fromKey(a))-distance(p,fromKey(b)));
      return candidates.find(k=>clear(p,fromKey(k)))||null;
    };
    // A* state includes heading. Turns have a small cost, preventing staircase zigzags.
    function path(start,end){
      const first=nearest(start),last=nearest(end);
      if(!first||!last)throw Error('目的地或当前位置不在可通行区域');
      if(distance(start,end)<20&&clear(start,end))return [start,end];
      const target=last.split(',').map(Number),parent=new Map(),cost=new Map(),heap=[];
      const h=k=>{const [u,v]=k.split(',').map(Number);return Math.abs(u-target[0])+Math.abs(v-target[1]);};
      const push=item=>{heap.push(item);let i=heap.length-1;while(i){const p=(i-1)>>1;if(heap[p].f<=item.f)break;heap[i]=heap[p];i=p;}heap[i]=item;};
      const pop=()=>{const top=heap[0],tail=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let child=i*2+1;if(child+1<heap.length&&heap[child+1].f<heap[child].f)child++;if(heap[child].f>=tail.f)break;heap[i]=heap[child];i=child;}heap[i]=tail;}return top;};
      const initial=first+',4';cost.set(initial,0);push({key:initial,g:0,f:h(initial)});
      while(heap.length){
        const item=pop(),current=item.key;if(item.g!==cost.get(current))continue;
        const [u,v,heading]=current.split(',').map(Number),cell=cellKey(u,v);
        if(cell===last){
          const keys=[current];while(parent.has(keys[0]))keys.unshift(parent.get(keys[0]));
          const raw=[start,...keys.map(fromKey),end].filter((p,i,a)=>i===0||distance(p,a[i-1])>.01),turns=[];
          for(let i=0;i<raw.length;i++){if(i>0&&i<raw.length-1){const a=turns[turns.length-1],b=raw[i],c=raw[i+1];if(Math.abs((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))<.01&&clear(a,c))continue;}turns.push(raw[i]);}
          turns[0]=start;turns[turns.length-1]=end;return turns;
        }
        for(const [direction,[du,dv]] of [[1,0],[-1,0],[0,1],[0,-1]].entries()){
          const nextCell=cellKey(u+du,v+dv),next=nextCell+','+direction;
          if(!nodeFree(nextCell)||!edgeFree(cell,nextCell))continue;
          const g=item.g+1+(heading!==4&&heading!==direction?.3:0)+clearanceCost(nextCell);
          if(g>=(cost.get(next)??Infinity))continue;
          parent.set(next,current);cost.set(next,g);push({key:next,g,f:g+h(next)});
        }
      }
      throw Error('没有找到通往目的地的过道');
    }
    // A random walkable spot, used for aimless strolls; null if sampling keeps failing.
    const randomPoint=(from,minDist=0)=>{
      for(let i=0;i<48;i++){
        const p=[150+Math.random()*1210,250+Math.random()*620];
        if(!walkable(p))continue;
        if(from&&distance(p,from)<minDist)continue;
        return p;
      }
      return null;
    };
    return {pods,deskTops,podSilhouettes,podCabinets,podPlanters,fixtureTops,sceneBlockers,seat,path,walkable,clear,nearest:p=>{const k=nearest(p);return k?fromKey(k):null;},inside,randomPoint};
  }
  const DINING_MAP=buildMap([],{fixtures:DINING_FIXTURES,walls:[]});
  const STATUS={toWorkElevator:'从 1F 大堂入场，走向电梯',boardingWorkElevator:'乘电梯前往办公层',arrivingWorkElevator:'走出办公层电梯',toWorkTransfer:'走向电梯，前往新工位楼层',waitingForDesk:'在 1F 电梯厅等候安排工位',waiting:'在电梯厅等候',arriving:'走向工位',working:'在工位工作',toPoint:'走向指定位置',atPoint:'停在指定位置',toPantry:'去茶水区接水',drinking:'在茶水区喝水',waterQueue:'排队等接水',returning:'返回工位',leaving:'返回电梯厅',strolling:'随便转转',loitering:'站着发会儿呆',
    toDiningElevator:'走向电梯，准备下楼吃饭',boardingDiningElevator:'乘电梯前往 2F',arrivingDiningElevator:'走出 2F 电梯',toDiningCounter:'前往餐台取餐',orderingFood:'正在取餐',toDiningSeat:'走向餐厅座位',eating:'坐着吃饭',toDiningExit:'离开餐厅，走向电梯',boardingReturnElevator:'乘电梯返回办公层',arrivingReturnElevator:'走出办公层电梯',
    toMeeting:'去会议室开会',meeting:'在会议室讨论',toLounge:'去休息区放松',resting:'在休息区小憩',toPrinter:'去打印区取件',printing:'在打印区取文件',toReception:'去前台看看',receiving:'在前台接待区',
    toMensRoom:'去男洗手间',openingMensRoom:'男洗手间开门',enteringMensRoom:'走进男洗手间',closingMensRoom:'男洗手间关门',usingMensRoom:'在男洗手间',openingMensExit:'男洗手间开门',exitingMensRoom:'走出男洗手间',closingMensExit:'男洗手间关门',
    toWomensRoom:'去女洗手间',openingWomensRoom:'女洗手间开门',enteringWomensRoom:'走进女洗手间',closingWomensRoom:'女洗手间关门',usingWomensRoom:'在女洗手间',openingWomensExit:'女洗手间开门',exitingWomensRoom:'走出女洗手间',closingWomensExit:'女洗手间关门',
    socialWalking:'正在赴约',socialWaiting:'等待对方',socialTalking:'正在交谈',socialArguing:'正在争论',socialDrinking:'一起喝一杯',socialReturning:'返回原来的活动',
    socialGreeting:'面对面打招呼',socialGuiding:'一对一指导',socialHoldingHands:'轻轻牵手',socialHugging:'温柔拥抱',socialKissing:'轻轻亲吻'};
  Object.assign(STATUS,{goingHome:'收拾完毕，准备下班',boardingHome:'乘电梯下楼',leavingBuilding:'离开办公楼',away:'已下班'});
  class PlayerRoutine{
    constructor(map,assignment=null,options={}){
      this.map=map;this.floor=1;this.position=[...ENTRY];this.phase='waiting';this.route=[];this.direction=1;this.elapsed=0;this.time=0;this.visits=0;this.paused=false;this.seatKey=null;this.workTime=45000;this.error=null;this.activity=null;this.restroomPortalPassed=false;this.idleJitter=options.idleJitter||0;this.diningSeat=null;this.diningHomeFloor=null;
      this.workTime=options.workTime??45000;this.repeatWorkTime=options.repeatWorkTime??150000;
      this.sync(assignment);
    }
    snapshot(){return {floor:this.floor,position:[...this.position],phase:this.phase,status:STATUS[this.phase],seatKey:this.seatKey,diningSeatId:this.diningSeat?.id||null,direction:this.direction,elapsed:this.elapsed,time:this.time,visits:this.visits,paused:this.paused,error:this.error,entryWait:this.entryWait||0,remaining:this.route.length};}
    beginCommute(delay=0){
      this.homePending=false;
      this.floor=1;this.position=[...LOBBY_ENTRANCE];this.route=LOBBY_ROUTE.map(p=>[...p]);
      this.activity='commute';this.diningSeat=null;this.diningHomeFloor=null;this.socialResume=null;
      this.error=null;this.paused=false;this.entryWait=Math.max(0,delay);this.direction=3;this.phaseTo('toWorkElevator');
    }
    restoreAtWork(){
      const seat=this.getSeat();if(!seat)return;
      this.floor=Number(this.seatKey.split(':')[0]);this.position=[...seat.foot];this.route=[];
      this.entryWait=0;this.activity=null;this.direction=seat.back?1:2;this.phaseTo('working');
    }
    goHome(){
      if(this.activity==='home')return;
      if(this.homePending&&this.phase!=='working')return;
      if(SPOTS[this.activity]?.portal||this.activity==='dining'||this.activity==='commute'){
        this.homePending=true;this.paused=false;if(this.activity!=='commute')this.returnToDesk();return;
      }
      this.homePending=false;
      this.paused=false;this.socialResume=null;this.entryWait=0;this.diningSeat=null;
      const {start,prefix}=this.leaveChair();this.activity='home';
      if(this.floor===1){this.route=LOBBY_ROUTE.slice().reverse().map(p=>[...p]);this.route.push([...LOBBY_ENTRANCE]);this.phaseTo('leavingBuilding');}
      else if(this.floor===2){this.route=DINING_MAP.path(this.position,ENTRY);this.phaseTo('goingHome');}
      else {this.walk(start,ENTRY,'goingHome');this.route.unshift(...prefix);}
    }
    restOvernight(){this.homePending=false;this.activity='home';this.floor=0;this.route=[];this.paused=false;this.entryWait=0;this.phaseTo('away');}
    phaseTo(phase){this.phase=phase;this.elapsed=0;}
    getSeat(){return this.seatKey?this.map.seat(this.seatKey.split(':')[1]):null;}
    walk(start,end,phase,lastPoint=null){
      const route=this.map.path(start,end);if(lastPoint)route.push(lastPoint);
      this.route=route.filter(p=>distance(p,this.position)>.5);this.phaseTo(phase);
    }
    leaveChair(){const seat=this.getSeat(),atChair=seat&&(this.phase==='working'||!this.map.walkable(this.position)&&distance(this.position,seat.foot)<=distance(seat.foot,seat.approach)+1);return atChair?{start:seat.approach,prefix:[seat.approach]}:{start:this.position,prefix:[]};}
    moveTo(point){
      if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite)||!this.map.walkable(point))return false;
      if(this.floor<3||this.floor>5||['away','goingHome','leavingBuilding','boardingHome','toWorkElevator','boardingWorkElevator','arrivingWorkElevator','toWorkTransfer','toDiningElevator','boardingDiningElevator','arrivingDiningElevator','toDiningCounter','orderingFood','toDiningSeat','eating','toDiningExit','boardingReturnElevator','arrivingReturnElevator'].includes(this.phase)||SPOTS[this.activity]?.portal||this.activity==='commute'||this.activity==='dining'||this.activity==='home')return false;
      const {start,prefix}=this.leaveChair();
      let route;
      try{route=this.map.path(start,point);}catch{return false;}
      this.route=[...prefix,...route.slice(1)].filter(p=>distance(p,this.position)>.5);
      this.activity='manual';this.socialResume=null;this.paused=false;
      this.phaseTo(this.route.length?'toPoint':'atPoint');
      return true;
    }
    sync(assignment){
      if(assignment===this.seatKey)return;
      this.socialResume=null;
      if(this.activity==='commute'){
        this.seatKey=assignment;this.error=null;
        if(this.floor===1){
          if(!assignment&&this.phase==='boardingWorkElevator')this.phaseTo('waitingForDesk');
          else if(assignment&&this.phase==='waitingForDesk')this.phaseTo('boardingWorkElevator');
          return;
        }
        if(['boardingWorkElevator','arrivingWorkElevator','toWorkTransfer'].includes(this.phase))return;
        const seat=this.getSeat();
        if(!seat){this.activity=null;this.walk(this.position,ENTRY,'leaving');}
        else if(this.floor!==Number(assignment.split(':')[0]))this.walk(this.position,ENTRY,'toWorkTransfer');
        else this.walk(this.position,seat.approach,'arriving',seat.foot);
        return;
      }
      if(this.activity==='dining'){
        const previousSeat=this.getSeat();
        this.seatKey=assignment;this.error=null;
        if(assignment)this.diningHomeFloor=Number(assignment.split(':')[0]);
        this.leaveMeal(previousSeat);return;
      }
      const old=this.getSeat(),wasWorking=this.leaveChair().prefix.length>0,oldFloor=this.floor;
      this.seatKey=assignment;this.error=null;this.elapsed=0;
      try{
        if(!assignment){
          const start=wasWorking&&old?old.approach:this.position;
          this.walk(start,ENTRY,'leaving');if(wasWorking&&old)this.route.unshift(old.approach);return;
        }
        const [floor,id]=assignment.split(':');const seat=this.map.seat(id);
        if(!seat)throw Error('没有找到这个工位');
        this.floor=Number(floor);
        if(oldFloor!==this.floor){this.position=[...ENTRY];this.phase='waiting';}
        const start=wasWorking&&old&&oldFloor===this.floor?old.approach:this.position;
        this.walk(start,seat.approach,'arriving',seat.foot);
        if(wasWorking&&old&&oldFloor===this.floor)this.route.unshift(old.approach);
      }catch(e){this.error=e.message;this.route=[];this.phaseTo('waiting');}
    }
    // Shared amenity spots get a per-person ring offset so colleagues never stand inside each other.
    spread(base){const ring=[[0,0],[30,10],[-30,-10],[14,30],[-14,-30],[44,-12],[-44,12],[30,34],[-30,-34]];const start=((this.idleJitter%ring.length)+ring.length)%ring.length;for(let i=0;i<ring.length;i++){const o=ring[(start+i)%ring.length],target=[base[0]+o[0],base[1]+o[1]];if(this.map.walkable(target))return target;const p=this.map.nearest(target);if(p)return p;}return base;}
    water(){
      if(!this.seatKey||!['working','toPoint','atPoint'].includes(this.phase))return false;
      const {start,prefix}=this.leaveChair();this.walk(start,this.spread(PANTRY),'toPantry');this.route.unshift(...prefix);return true;
    }
    eat(seat){
      if(!this.seatKey||!['working','toPoint','atPoint'].includes(this.phase)||!seat||!DINING_SEATS.some(s=>s.id===seat.id))return false;
      const {start,prefix}=this.leaveChair();
      this.walk(start,ENTRY,'toDiningElevator');this.route.unshift(...prefix);
      this.diningSeat=seat;this.diningHomeFloor=this.floor;this.activity='dining';
      return true;
    }
    leaveMeal(previousSeat=null){
      if(this.activity!=='dining')return false;
      if(['toDiningExit','boardingReturnElevator','arrivingReturnElevator'].includes(this.phase))return true;
      const seat=this.getSeat();
      if(this.floor===2){
        const sitting=this.phase==='eating',start=sitting?this.diningSeat.approach:this.position;
        this.route=[...(sitting?[this.diningSeat.approach]:[]),...DINING_MAP.path(start,ENTRY).slice(1)];
        this.phaseTo('toDiningExit');return true;
      }
      const old=previousSeat||seat,start=!this.map.walkable(this.position)&&old?old.approach:this.position;
      const prefix=start===this.position?[]:[start];
      if(this.floor!==this.diningHomeFloor){
        this.route=[...prefix,...this.map.path(start,ENTRY).slice(1)];this.phaseTo('toDiningExit');return true;
      }
      this.diningSeat=null;this.diningHomeFloor=null;this.activity=null;
      if(!seat){this.walk(start,ENTRY,'leaving');this.route.unshift(...prefix);return true;}
      this.walk(start,seat.approach,'returning',seat.foot);this.route.unshift(...prefix);return true;
    }
    visit(name){
      const spot=SPOTS[name];if(!spot||!this.seatKey||!['working','toPoint','atPoint'].includes(this.phase))return false;
      if(spot.portal){
        const {start,prefix}=this.leaveChair();
        this.route=[...prefix,...this.map.path(start,spot.portal).slice(1),...spot.corridor,spot.point];
        this.activity=name;this.restroomPortalPassed=false;this.phaseTo(spot.go);return true;
      }
      const {start,prefix}=this.leaveChair(),points=[start,...(spot.via||[]),this.spread(spot.point)],route=[...prefix];
      for(let i=1;i<points.length;i++)route.push(...this.map.path(points[i-1],points[i]).slice(1));
      this.route=route;this.activity=name;this.phaseTo(spot.go);return true;
    }
    // Aimless wander: get up, drift to a random corner of the floor and just stand there.
    stroll(){
      if(!this.seatKey||!['working','toPoint','atPoint'].includes(this.phase))return false;
      const target=this.map.randomPoint(this.position,160);
      if(!target)return false;
      const {start,prefix}=this.leaveChair();
      try{this.walk(start,target,'strolling');}catch{return false;}
      this.route.unshift(...prefix);
      this.strollsLeft=Math.random()<.5?1:0; // maybe one more stop before heading back
      return true;
    }
    returnToDesk(){
      if(this.activity==='dining')return this.leaveMeal();
      const seat=this.getSeat();if(!seat)return false;
      const room=SPOTS[this.activity];
      if(room?.portal){
        if([room.openingExit,room.exiting,room.closingExit].includes(this.phase))return true;
        if([room.entering,room.closing,room.stay].includes(this.phase)){this.route=[];this.phaseTo(room.openingExit);return true;}
        if(this.phase===room.opening){this.route=[];this.phaseTo(room.closingExit);return true;}
        if(this.phase===room.go){
          let back;
          if(this.restroomPortalPassed){
            const trail=[room.portal,...room.corridor,room.point];
            const index=trail.reduce((best,p,i)=>distance(p,this.position)<distance(trail[best],this.position)?i:best,0);
            back=[...trail.slice(0,index+1).reverse(),...this.map.path(room.portal,seat.approach).slice(1),seat.foot];
          }else back=[...this.map.path(this.position,seat.approach).slice(1),seat.foot];
          this.route=back;this.activity=null;this.phaseTo('returning');return true;
        }
      }
      const away=['toPoint','atPoint','toPantry','waterQueue','drinking','strolling','loitering',...Object.values(SPOTS).flatMap(s=>[s.go,s.stay])];
      if(!away.includes(this.phase))return false;
      const {start,prefix}=this.leaveChair();this.walk(start,seat.approach,'returning',seat.foot);this.route.unshift(...prefix);return true;
    }
    captureSocial(){
      return {...this.snapshot(),route:this.route.map(p=>[...p]),activity:this.activity};
    }
    planSocial(point){
      const {start,prefix}=this.leaveChair();
      return [...prefix,...this.map.path(start,point).slice(1)].filter(p=>distance(p,this.position)>.5);
    }
    enterSocial(route){
      this.socialResume=null;this.route=route.map(p=>[...p]);this.phaseTo(this.route.length?'socialWalking':'socialWaiting');
    }
    resumeSocial(saved){
      if(this.seatKey!==saved.seatKey||this.floor!==saved.floor)return;
      // Walk back to the previous activity; never teleport to its saved position.
      const seat=this.getSeat(),{start,prefix}=this.leaveChair();
      if(saved.phase==='working'||(['arriving','returning'].includes(saved.phase)&&seat)){
        this.walk(start,seat.approach,'returning',seat.foot);this.route.unshift(...prefix);return;
      }
      const end=saved.route[0]||saved.position;
      this.route=[...prefix,...this.map.path(start,end).slice(1)];
      this.socialResume={...saved,route:saved.route.slice(1).map(p=>[...p])};
      this.phaseTo('socialReturning');
      if(!this.route.length)this.arrive();
    }
    arrive(){
      if(this.phase==='goingHome'){this.phaseTo('boardingHome');return;}
      if(this.phase==='leavingBuilding'){this.restOvernight();return;}
      if(this.phase==='toWorkElevator'||this.phase==='toWorkTransfer'){this.phaseTo(this.seatKey?'boardingWorkElevator':'waitingForDesk');return;}
      if(this.phase==='toDiningElevator'){this.phaseTo('boardingDiningElevator');return;}
      if(this.phase==='toDiningCounter'){this.phaseTo('orderingFood');this.direction=2;return;}
      if(this.phase==='toDiningSeat'){this.phaseTo('eating');this.direction=this.diningSeat.face;return;}
      if(this.phase==='toDiningExit'){this.phaseTo('boardingReturnElevator');return;}
      const room=SPOTS[this.activity];
      if(room?.portal){
        if(this.phase===room.entering){this.phaseTo(room.closing);return;}
        if(this.phase===room.exiting){this.phaseTo(room.closingExit);return;}
      }
      if(this.phase==='socialWalking'){this.phaseTo('socialWaiting');return;}
      if(this.phase==='socialReturning'&&this.socialResume){
        const saved=this.socialResume;this.socialResume=null;
        this.route=saved.route;this.phaseTo(saved.phase);this.elapsed=saved.phase==='atPoint'?0:saved.elapsed;this.direction=saved.direction;this.activity=saved.activity;
        if(saved.remaining&&!this.route.length)this.arrive();
        return;
      }
      if(this.phase==='toPoint'){this.phaseTo('atPoint');return;}
      if(this.phase==='toPantry'){this.phaseTo('drinking');this.direction=3;return;}
      if(this.phase==='waterQueue')return; // reached my spot in the queue line; just stand there
      // Reached a random spot: stop and space out for a while, facing a random way.
      if(this.phase==='strolling'){this.phaseTo('loitering');this.direction=Math.floor(Math.random()*4);this.loiterUntil=4500+Math.random()*8500;return;}
      const spot=Object.values(SPOTS).find(s=>s.go===this.phase);
      if(spot){this.phaseTo(spot.portal?spot.opening:spot.stay);this.direction=spot.face;return;}
      if(this.phase==='leaving'){this.phaseTo('waiting');return;}
      this.phaseTo('working');this.activity=null;this.position=[...this.getSeat().foot];this.direction=this.getSeat().back?1:2;
    }
    tick(dt,realDt=dt){
      if(this.paused||!Number.isFinite(dt)||dt<=0)return;
      if(this.entryWait>0){const wait=Math.min(dt,this.entryWait);this.entryWait-=wait;dt-=wait;if(!dt)return;}
      // Manual idle is a real five-second pause, independent of animation/game speed.
      this.time+=dt;this.elapsed+=this.phase==='atPoint'&&Number.isFinite(realDt)&&realDt>=0?realDt:dt;
      if(this.phase==='away')return;
      if(this.phase==='boardingHome'&&this.elapsed>=800){this.floor=1;this.position=[...LOBBY_ROUTE[LOBBY_ROUTE.length-1]];this.route=LOBBY_ROUTE.slice().reverse().map(p=>[...p]);this.route.push([...LOBBY_ENTRANCE]);this.phaseTo('leavingBuilding');}
      if(this.route.length){
        let remaining=dt*.065; // constant speed in floor coordinates; unaffected by zoom
        while(this.route.length&&remaining>0){
          const goal=this.route[0],dx=goal[0]-this.position[0],dy=goal[1]-this.position[1],d=Math.hypot(dx,dy);
          if(d>.01)this.direction=dy>=0?(dx<0?0:1):(dx<0?2:3);
          if(d<=remaining){this.position=[...goal];this.route.shift();if(SPOTS[this.activity]?.portal&&distance(goal,SPOTS[this.activity].portal)<1)this.restroomPortalPassed=true;remaining-=d;}else{this.position[0]+=dx/d*remaining;this.position[1]+=dy/d*remaining;remaining=0;}
        }
        if(!this.route.length)this.arrive();
      }else if(this.phase==='boardingWorkElevator'&&this.elapsed>=1400){
        if(!this.seatKey){this.phaseTo('waitingForDesk');return;}
        this.floor=Number(this.seatKey.split(':')[0]);this.position=[...ENTRY];this.phaseTo('arrivingWorkElevator');
      }else if(this.phase==='arrivingWorkElevator'&&this.elapsed>=600){
        const seat=this.getSeat();
        if(!seat){this.activity=null;this.phaseTo('waiting');return;}
        if(this.floor!==Number(this.seatKey.split(':')[0])){this.phaseTo('boardingWorkElevator');return;}
        this.walk(ENTRY,seat.approach,'arriving',seat.foot);
      }else if(this.phase==='boardingDiningElevator'&&this.elapsed>=700){
        this.floor=2;this.position=[...ENTRY];this.phaseTo('arrivingDiningElevator');
      }else if(this.phase==='arrivingDiningElevator'&&this.elapsed>=650){
        this.route=[...DINING_MAP.path(ENTRY,DINING_SERVICE_VIA[0]).slice(1),DINING_SERVICE_VIA[1],...DINING_MAP.path(DINING_SERVICE_VIA[1],this.diningSeat.pickup).slice(1)];
        this.phaseTo('toDiningCounter');
      }else if(this.phase==='orderingFood'&&this.elapsed>=2400){
        this.route=[...DINING_MAP.path(this.position,this.diningSeat.approach).slice(1),this.diningSeat.foot];this.phaseTo('toDiningSeat');
      }else if(this.phase==='eating'&&this.elapsed>=11000){
        this.visits++;this.workTime=this.repeatWorkTime;this.leaveMeal();
      }else if(this.phase==='boardingReturnElevator'&&this.elapsed>=700){
        this.floor=this.diningHomeFloor;this.position=[...ENTRY];this.phaseTo('arrivingReturnElevator');
      }else if(this.phase==='arrivingReturnElevator'&&this.elapsed>=650){
        if(this.floor!==this.diningHomeFloor){this.phaseTo('boardingReturnElevator');return;}
        this.diningSeat=null;this.diningHomeFloor=null;this.activity=null;
        const seat=this.getSeat();
        if(seat)this.walk(ENTRY,seat.approach,'arriving',seat.foot);
        else this.phaseTo('waiting');
      // Kept rare on purpose: with a full office even a small chance reads as lively.
      }else if(SPOTS[this.activity]?.portal&&this.phase===SPOTS[this.activity].opening&&this.elapsed>=500){
        const room=SPOTS[this.activity];this.route=[[...room.inside]];this.phaseTo(room.entering);
      }else if(SPOTS[this.activity]?.portal&&this.phase===SPOTS[this.activity].closing&&this.elapsed>=500){
        this.phaseTo(SPOTS[this.activity].stay);
      }else if(SPOTS[this.activity]?.portal&&this.phase===SPOTS[this.activity].openingExit&&this.elapsed>=500){
        const room=SPOTS[this.activity];this.position=[...room.inside];this.route=[[...room.point]];this.phaseTo(room.exiting);
      }else if(SPOTS[this.activity]?.portal&&this.phase===SPOTS[this.activity].closingExit&&this.elapsed>=500){
        const room=SPOTS[this.activity],seat=this.getSeat();
        this.route=[...room.corridor.slice().reverse(),room.portal,...this.map.path(room.portal,seat.approach).slice(1),seat.foot];
        this.phaseTo('returning');this.activity=null;
      }else if(this.phase==='atPoint'&&this.seatKey&&this.elapsed>=5000){this.returnToDesk();}
      else if(this.phase==='working'&&this.elapsed>=this.workTime){if(!(Math.random()<.16&&this.stroll()))this.water();}
      else if(this.phase==='loitering'&&this.elapsed>=(this.loiterUntil||8000)){
        if(this.strollsLeft>0){
          this.strollsLeft--;
          const target=this.map.randomPoint(this.position,110);
          if(target){try{this.walk(this.position,target,'strolling');}catch{this.returnToDesk();}return;}
        }
        this.returnToDesk();
      }
      else if(this.phase==='drinking'&&this.elapsed>=5500){this.visits++;this.workTime=this.repeatWorkTime;this.returnToDesk();}
      else{const spot=Object.values(SPOTS).find(s=>s.stay===this.phase);if(spot&&this.elapsed>=spot.dwell)this.returnToDesk();}
    }
  }
  const api={buildMap,PlayerRoutine,iso,screen,inside,distance,ENTRY,LOBBY_ENTRANCE,LOBBY_ROUTE,PANTRY,SPOTS,FLOOR,FIXTURES,WALLS,DOOR,MEETING_ROOM,DESK_TOP_RISE,STATUS,DINING_SERVICE_VIA,DINING_COUNTER,DINING_FIXTURES,DINING_SEATS,DINING_MAP};
  root.OfficeWalk=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
