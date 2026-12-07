(function(root){
  'use strict';
  const W=root.OfficeWalk,MAP=W.buildMap(root.Office.DESKS),E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const actors=new Map(),images=new Map();
  let projection=null;
  let attendanceDay=null;
  function attendance(c,members){
    if(!c.office)root.Office.ensure(c,root.people);
    const previous=c.office.attendance;
    if(!previous||previous.day!==c.day||!previous.arrived||typeof previous.arrived!=='object'){
      // Midday saves predating attendance already represent people at work.
      const arrived={};
      if(!previous&&(root.Career?.clock(c)?.minute||540)>555)for(const m of members)if(root.Office.locate(c,m.ref))arrived[m.ref]=true;
      c.office.attendance={day:c.day,arrived};
    }
    return c.office.attendance;
  }
  function recordArrival(a){
    const log=owner?.office?.attendance;
    if(log?.day!==owner?.day||a.routine.phase!=='working'||!a.routine.seatKey||log.arrived[a.member.ref])return false;
    log.arrived[a.member.ref]=true;return true;
  }
  // Buffer resolution follows the on-screen size (CSS width × devicePixelRatio) so sprites are
  // drawn near native detail instead of being minified into a 1536×1024 buffer and stretched back.
  // MAX_RATIO caps memory and per-frame pixel fill cost; PAD is the scratch margin around each sprite in map units.
  const MAX_RATIO=2,PAD=24;
  // Cache currently useful poses. A floor can contain 28 different atlases × multiple walking frames.
  const pixelPoses=new Map(),PIXEL_POSE_LIMIT=512;
  const INDOOR_PHASES=new Set(['closingMensRoom','usingMensRoom','openingMensExit','closingWomensRoom','usingWomensRoom','openingWomensExit']);
  const ELEVATOR_HIDDEN_PHASES=new Set(['boardingWorkElevator','arrivingWorkElevator','boardingDiningElevator','arrivingDiningElevator','boardingReturnElevator','arrivingReturnElevator']);
  let domCache=null;
  const setStylePos=(el,left,top)=>{
    if(el._pmL!==left){el._pmL=left;el.style.left=left;}
    if(el._pmT!==top){el._pmT=top;el.style.top=top;}
  };
  const pct2=v=>(Math.round(v*100)/100)+'%';
  let bufferDpr=1;
  let interactionSession=null;
  let effects=[],effectId=0;
  const effectNodes=new Map();
  let owner=null,host=null,ctx=null,visibleFloor=1,frameId=0,last=0,statusKey='',selected='player',floorImage,scratch,scratchContext,canvasObserver=null,ratio=1,following=false,frameErrorAt=0,simMs=1000000,lastClockSave=540,lastClockHold='';
  const simNow=()=>simMs;
  const ambientSessions=new Map(),ambientBubbles=new Map(),ambientCooldown=new Map();
  let ambientId=0,ambientWait=12000,dramaCooldownUntil=0;
  // Pantry queues per floor: only the person at the front actually drinks, the rest
  // stand in line. From the fourth person on, grumbling bubbles start appearing —
  // and may boil over into a quarrel with the person directly ahead.
  const pantryQueues=new Map(),complaintBubbles=new Map(),queuePairCooldown=new Map();
  const QUEUE_LINES=['还要等多久啊……','前面是在现磨咖啡吗？','我就接杯水，至于吗。','这队伍比评审会还长。','渴死我了，麻烦快点。','茶水间今天搞活动吗？'];
  // Rare one-at-a-time work mumbles above a random busy colleague. Globally rate-limited
  // so a full office does not turn into a chatroom.
  const WORK_MUMBLES=['这个需求……行吧。','先上线，再说。','谁改了我的代码？','这 bug 真不是我写的。','咖啡，我需要咖啡。','怎么又要开会。','需求文档就三行？','老板说这个很简单。','下班倒计时，启动。','这变量名谁起的……','先糊弄过去再说。','甲方又改需求了。','用户真的需要这个吗？','拉通、对齐、闭环。','PRD 写完了，毁灭吧。','这个锅我不背。','啊，没保存！','已读不回是我的温柔。','再催我就出家。','这个方案一稿过，我说的。','想辞职的第 365 天。','摸鱼五分钟，高效两小时。','我头发呢？','中午吃什么……'];
  let workMumble=null,mumbleNextAt=0,mumbleEl=null;
  // Hallway small talk: short, warm exchanges between colleagues who already like
  // each other (affinity >= 55). Deliberately rarer than pantry grumbling.
  const HALLWAY_LINES=[
    [['哎，这么巧，你也起来活动活动？','嗯，坐久了，出来透口气。'],['楼下那棵树都开花了。','走，站窗边看一眼再回去。']],
    [['正想找你呢，中午一起吃饭？','行啊，老地方见。'],['今天可别又一边吃一边回消息。','你盯着我，我把手机扣桌上。']],
    [['上次你推荐的那个剧，我追完了。','怎么样，没烂尾吧。'],['我差点凌晨三点给你发结局吐槽。','还好忍住了，不然我也得跟着失眠。']],
    [['你那个方案我看了，写得很漂亮。','多亏你给的数据够硬。'],['下午评审我帮你补充实验结果。','好，咱们一块把问题讲清楚。']],
    [['周末球局照常，别又鸽了。','放心，这次一定到。'],['上次你也这么说。','那我现在就把闹钟设上，给你看。']],
    [['最近气色不错啊。','哈哈，你也开始养生了？'],['主要是昨天没把电脑带回家。','看来这招比什么保健品都管用。']],
    [['稀客稀客，舍得离开工位了？','出来转转，顺便抓你聊两句。'],['我还以为你被那个需求绑架了。','差一点，幸好你把我拦下来了。']],
    [['晚上一起走？试试新开的那家店。','好啊，就等你这句话了。'],['下班别被会议截胡。','我提前把状态改成勿扰。']]
  ];
  const HALLWAY_MIN_AFFECTION=55;
  let hallwayWait=8000;
  const hallwayPairCooldown=new Map();
  // Queue quarrel scripts: escalating multi-round exchanges, profanity included.
  const QUEUE_FIGHT=[
    [['你能不能快点？','急什么，接水也得按顺序来。'],['催什么催，赶着投胎吗？','你说谁？嘴巴放干净点！'],['就说你，cnm。','你再说一遍试试？'],['说一百遍也是你有病。','你妈没教过你排队吗？']],
    [['后面这么多人等着呢。','那你跟饮水机商量去。'],['你什么态度啊？','我就这态度，看不惯别看。'],['nmd，给你脸了是吧？','来啊，谁怕谁？'],['行，你给我等着。','等着就等着，怕你不成。']],
    [['你这是接水还是泡澡？','我接几杯关你什么事？'],['全公司就你事儿多。','你再BB一句试试？'],['试试就试试，你妈妈有吗？你妈有吗？','cnm，有本事别走！']],
    // Dialect special: a Changsha native vs a Cantonese, ending in mutual profanity.
    [['麻烦快滴咯，后头一堆人等着嘞。','你急咩啊，排队啦。'],['你接个水磨磨唧唧，哦改咯？','我接几杯关你咩事啊？'],['嬲你滴，你蛮嚣张啊？','咩啊咩啊，你想点啊？'],['嬲你妈妈别！','丢你老母！']],
    // Northeastern vs Sichuanese — both famously fierce.
    [['哥们，能不能麻利点？','你催啥子催，排队噻。'],['你搁这接水还是洗车呢？','我接好久关你啥子事？'],['你瞅啥？再瞅削你信不？','瞅你咋地！瓜娃子，老子数到三！'],['削不死你！','来嘛，老子怕你不成！']],
    // Wuhan vs Shaanxi.
    [['师傅，快一点撒，后头都等着在。','急啥急，总得讲个先来后到。'],['你搞么斯啊，一杯水接半天？','额接额的水，你个怂货叫啥呢？'],['个板马，你跟老子翻翘是吧？','额贼，你再叫一声试试？'],['老子信了你的邪，找削！','来，看额不捶死你！']]
  ];
  const supports=m=>!!root.OfficeCharacters?.resolve(m);
  const diningBusy=()=>new Set([...actors.values()].filter(a=>a.routine.diningSeat&&!['toDiningExit','boardingReturnElevator','arrivingReturnElevator'].includes(a.routine.phase)).map(a=>a.routine.diningSeat.id));
  function freeDiningSeat(){const busy=diningBusy();return W.DINING_SEATS.find(seat=>!busy.has(seat.id))||null;}
  function ensure(c){
    if(owner!==c)attendanceDay=null;
    if(interactionSession&&!interactionSession.done){
      const refs=new Set(root.Office.roster(c,root.people).map(m=>m.ref));
      if(owner!==c||!interactionSession.valid(c.day)||!refs.has(interactionSession.ref)||
        root.Office.locate(c,'player')!==interactionSession.saved[0].seatKey||root.Office.locate(c,interactionSession.ref)!==interactionSession.saved[1].seatKey){
        cancelInteraction('人物位置或日期变化，已结束互动');
      }
    }
    if(owner!==c){cancelAllAmbient();ambientCooldown.clear();pantryQueues.clear();complaintBubbles.clear();queuePairCooldown.clear();workMumble=null;mumbleEl=null;temperCache.clear();hallwayPairCooldown.clear();hallwayWait=8000;owner=c;actors.clear();effects=[];effectNodes.clear();selected='player';statusKey='';following=false;simMs=1000000;lastClockSave=root.Career?.clock(c).minute||540;}
    const members=root.Office.roster(c,root.people),valid=new Set(),log=attendance(c,members),newDay=attendanceDay!==c.day;
    if(newDay){
      cancelInteraction();cancelAllAmbient();pantryQueues.clear();complaintBubbles.clear();workMumble=null;
      attendanceDay=c.day;statusKey='';
      if(!log.arrived.player){selected='player';following=true;}
    }
    let arrivalIndex=0;
    for(const m of members){
      const source=root.OfficeCharacters?.resolve(m);if(!source)continue;
      const assignment=root.Office.locate(c,m.ref),existing=actors.get(m.ref);
      // Unassigned colleagues stay offstage until they are given their first desk.
      if(m.ref!=='player'&&!assignment&&!existing)continue;
      valid.add(m.ref);
      if(existing){existing.member=m;existing.source=source;if((newDay||existing.routine.phase==='away'&&root.Career.clock(c).minute<root.Career.WORK_END)&&!log.arrived[m.ref]){existing.routine.seatKey=assignment;existing.routine.beginCommute(arrivalIndex++*750);}else existing.routine.sync(assignment);}
      else{
        const offset=source.id==='player'?0:source.id%7;
        const options=m.ref==='player'?{}:{workTime:75000+offset*13000,repeatWorkTime:150000+offset*17000};
        options.idleJitter=[...m.ref].reduce((s,ch)=>s+ch.charCodeAt(0),0);
        const routine=new W.PlayerRoutine(MAP,assignment,options);
        if(log.arrived[m.ref])routine.restoreAtWork();
        else routine.beginCommute(arrivalIndex++*750);
        const saved=c.office.routines3d,record=saved?.day===c.day?saved.actors?.[m.ref]:null;
        if(record?.assignment===assignment&&record.journey){
          const j=record.journey,seat=W.DINING_SEATS.find(s=>s.id===j.diningSeatId);
          if(j.activity==='commute'||seat){
            for(const k of ['floor','position','phase','route','direction','elapsed','time','visits','entryWait','activity','diningHomeFloor'])if(j[k]!==undefined)routine[k]=JSON.parse(JSON.stringify(j[k]));
            routine.diningSeat=seat||null;
          }
        }
        actors.set(m.ref,{member:m,source,routine});
      }
    }
    for(const ref of actors.keys())if(!valid.has(ref))actors.delete(ref);
    const minute=root.Career.clock(c).minute;
    for(const a of actors.values())if(minute>=root.Career.LIGHTS_OUT)a.routine.restOvernight();else if(minute>=root.Career.departure(c,a.member.ref))a.routine.goHome();
    if(!actors.has(selected))selected='player';
    return actors.get('player')?.routine;
  }
  const FLOOR_ART='assets/office/office-floor-v6-passage-clean.webp';
  const ROOM_DOORS={
    mensRoom:{x:1208,path:'M 1208,165 L 1244,184 L 1244,279 L 1208,260 Z'},
    womensRoom:{x:1301,path:'M 1301,218 L 1340,240 L 1340,337 L 1301,316 Z'}
  };
  function markup(art=FLOOR_ART){
    const doors=Object.entries(ROOM_DOORS).map(([id,door])=>`<clipPath id="office-${id}-door-clip"><path d="${door.path}"/></clipPath>`).join('');
    const leaves=Object.entries(ROOM_DOORS).map(([id,door])=>`<g id="office-${id}-door" visibility="hidden"><path d="${door.path}" fill="#222b2c"/><g class="office-door-leaf"><image href="${art}" x="0" y="0" width="1536" height="1024" clip-path="url(#office-${id}-door-clip)"/></g></g>`).join('');
    return `<svg class="office-restroom-doors" viewBox="0 0 1536 1024" aria-hidden="true"><defs>${doors}</defs>${leaves}</svg><canvas class="office-actor-layer" id="office-actor-layer" width="1536" height="1024" aria-hidden="true"></canvas><div class="office-actor-hits" id="office-actor-hits"><button type="button" class="office-player-hit" id="office-player-hit" data-office="actor-select" data-ref="player" hidden aria-label="查看我的位置"></button></div>`;
  }
  function controls(){return '<div class="office-life" id="office-life" aria-label="办公室人物日常"><span class="office-life-dot"></span><div><select id="office-life-person" aria-label="查看人物活动"></select><span id="office-life-status" role="status"></span></div><div class="office-life-actions"><button type="button" data-office="actor-water" id="office-water">去接水</button><button type="button" data-office="actor-eat" id="office-eat">去 2F 吃饭</button><button type="button" data-office="actor-meeting" id="office-meeting">去开会</button><button type="button" data-office="actor-lounge" id="office-lounge">去休息</button><button type="button" data-office="actor-printer" id="office-printer">去打印</button><button type="button" data-office="actor-reception" id="office-reception">去前台</button><button type="button" data-office="actor-mensRoom" id="office-mensRoom">男洗手间</button><button type="button" data-office="actor-womensRoom" id="office-womensRoom">女洗手间</button><button type="button" data-office="actor-return" id="office-return">回工位</button><button type="button" data-office="actor-pause" id="office-pause" aria-label="暂停当前人物活动">Ⅱ</button><div class="office-dev"><button type="button" data-office="actor-dev" id="office-dev-toggle" aria-label="开发者选项" title="开发者选项">⚙</button><div class="office-dev-menu" id="office-dev-menu" hidden><button type="button" data-office="actor-dev-water">全体接水</button><button type="button" data-office="actor-dev-eat">全体吃饭</button><button type="button" data-office="actor-dev-stroll">全体闲逛</button><button type="button" data-office="actor-dev-return">全体回工位</button>'+ (root.officePreview?'<button type="button" data-office="actor-dev-lab">行为测试面板</button>':'') +'</div></div></div></div>';}
  function imageEntry(src){
    if(images.has(src))return images.get(src);
    const entry={image:new Image(),failed:false};images.set(src,entry);
    entry.image.onload=()=>{statusKey='';};entry.image.onerror=()=>{entry.failed=true;statusKey='';};entry.image.src=src;
    return entry;
  }
  function loadImages(){
    if(!floorImage){floorImage=new Image();floorImage.onload=()=>{statusKey='';};floorImage.src=FLOOR_ART;}
    for(const a of actors.values())imageEntry(a.source.src);
  }
  const voxelAtlas={src:'assets/office/pixel/voxel-actors.webp'};
  const teamAtlases=['m','f'].map(code=>[0,1].map(page=>({src:`assets/office/pixel/voxel-team-${code}${page}.webp`})));
  const playerHeads=[[3,1,8,6,4,10],[5,1,8,3,7,10]];
  const colleagueHeads=new Map([[109,0],[116,2],[94,0],[120,11],[111,7]]);
  // Fixed colleagues predate appearance IDs. Match these portrait hairstyles to the longer-haired sheets.
  const longHairPortraits=new Set([94,112,113,123,125,127,128,133,134,135,178,179]);
  const glassesPortraits=new Set([109,111,116,124,127,129,131,133,135,137]);
  const walkSteps=[0,1,2,1];
  function voxelLook(actor){
    const person=actor.member.person||{};
    const player=actor.member.ref==='player';
    const id=player?Math.max(0,Number(person.appearanceId?.split('-')[1]||1)-1):Number(person.portraitId||0);
    const key=[actor.source.src,person.gender,id].join(':');
    if(actor.voxelLook?.key===key)return actor.voxelLook;
    const female=person.gender==='女'||person.appearanceId?.startsWith('female-')||
      (actor.member.kind==='colleague'&&longHairPortraits.has(person.portraitId));
    const model=female?1+id%2:0;
    const glasses=actor.member.kind==='colleague'?glassesPortraits.has(id):id%4===0||id%7===2;
    // Sample a small patch of the existing standing pose once per character.
    // Similar light, cool and warm outfits can share the same generated artwork.
    const frame=actor.source.frames[1],sample=root.document.createElement('canvas');
    sample.width=8;sample.height=8;
    const sc=sample.getContext('2d',{willReadFrequently:true});
    sc.drawImage(images.get(actor.source.src).image,frame.sx+frame.sw*.29,frame.sy+frame.sh*.34,frame.sw*.40,frame.sh*.20,0,0,8,8);
    const data=sc.getImageData(0,0,8,8).data;
    let r=0,g=0,b=0,n=0;
    for(let i=0;i<data.length;i+=4)if(data[i+3]>190){
      r+=data[i];g+=data[i+1];b+=data[i+2];n++;
    }
    let suit=id%4;
    if(n){
      const light=(.21*r+.72*g+.07*b)/n;
      if(light>155)suit=2;
      else if(b-r>8*n)suit=1;
      else if(r-b>18*n||g-b>12*n)suit=0;
      else suit=light<80?3:1;
    }
    const head=player?(playerHeads[Number(female)][id]??3):
      (actor.member.kind==='colleague'?colleagueHeads.get(id):undefined)??id%14;
    const atlas=head<12?teamAtlases[Number(female)][Math.floor(head/6)]:voxelAtlas;
    const slot=head<12?head%6:model*2+Number(glasses);
    actor.voxelLook={key,model,atlas,slot,suit};
    return actor.voxelLook;
  }
  function voxelFrame(look,index,height){
    const {model,slot,suit}=look;
    let pose,flip;
    if(index<16){
      pose=(index>=8?3:0)+walkSteps[index%4];flip=index<4||index>=12;
    }else if(index<20){
      pose=[6,7,8,8][index-16];flip=index===18;
    }else{
      pose=[9,9,10,11][index-20];flip=index===20||(index>=22&&(model===0?index===23:index===22));
    }
    return {sx:(slot*3+pose%3)*120,sy:(suit*4+Math.floor(pose/3))*160,sw:120,sh:160,anchorX:60,height,flip};
  }
  const ready=a=>{const i=images.get(a.source.src);return !!(i&&!i.failed&&i.image.complete&&i.image.naturalWidth&&floorImage?.complete&&floorImage.naturalWidth);};
  function stateFrame(a,s){
    if(s.phase==='working')return a.routine.getSeat().back?16+Math.floor(s.time/550)%2:18;
    if(s.phase==='eating')return a.routine.diningSeat.face>=2?16+a.routine.diningSeat.face:16+Math.floor(s.elapsed/700)%2;
    if(s.phase==='drinking'||s.phase==='socialDrinking')return 20+s.direction;
    return s.direction*4+(s.remaining?Math.floor(s.time/155)%4:1);
  }
  function clip(ctx,poly){ctx.globalCompositeOperation='destination-out';ctx.beginPath();poly.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fillStyle='#000';ctx.fill();}
  function occludePolys(a,s){
    if(s.floor===2){
      const seat=a.routine.diningSeat;
      if(s.phase==='eating'&&seat?.face<2){
        // Far-side diners sit behind the top and apron; near-side diners remain
        // in front. The meal is drawn separately and is never erased here.
        const [left,back,right,front]=seat.table;
        return [[left,back,right,[right[0],right[1]+7],[front[0],front[1]+7],[left[0],left[1]+7]]];
      }
      return null;
    }
    let polys=null;
    const [u,v]=W.iso(s.position);
    for(const pod of MAP.pods){
      const t=pod.table;
      if(u>t.u0-70&&u<t.u1-10&&v>t.v0-18&&v<t.v1+18){
        const corners=[[t.u0,t.v0],[t.u0,t.v1],[t.u1,t.v1],[t.u1,t.v0]].map(p=>{const [x,y]=W.screen(p);return [x,y-W.DESK_TOP_RISE];});
        const lower=W.screen([t.u1,t.v0]),upper=W.screen([t.u1,t.v1]);
        (polys||=[]).push([corners[0],corners[1],corners[2],[upper[0],upper[1]-9],[lower[0],lower[1]-9],corners[3]]);
      }
    }
    const seat=a.routine.getSeat();
    if(s.phase==='working'&&seat&&!seat.back){const x=seat.x*15.36,y=seat.y*10.24;(polys||=[]).push([[x-7,y-4],[x+8,y-8],[x+12,y+12],[x-4,y+18]]);}
    return polys;
  }
  function applyOcclude(polys,ctx){
    if(!polys)return;
    ctx.save();
    for(const poly of polys)clip(ctx,poly);
    ctx.restore();
  }
  function diningMotion(s){
    const cycle=(s.elapsed%3200)/3200;
    // Reach into the plate, lift a bite, chew, then lower the chopsticks.
    const lift=cycle<.22?0:cycle<.5?(cycle-.22)/.28:cycle<.68?1:Math.max(0,1-(cycle-.68)/.24);
    return {lift:lift*lift*(3-2*lift),lean:Math.sin(Math.PI*cycle)*.025};
  }
  function drawDiningMeal(context,seat){
    const [px,py]=seat.plate;
    context.save();context.shadowBlur=0;
    context.fillStyle='rgba(58,45,31,.18)';context.beginPath();context.ellipse(px+1,py+2,11,4.2,0,0,Math.PI*2);context.fill();
    context.fillStyle='#f8f5ec';context.beginPath();context.ellipse(px,py,10,3.8,0,0,Math.PI*2);context.fill();
    context.strokeStyle='#d2bfa4';context.lineWidth=.8;context.stroke();
    for(const [ox,oy,rx,ry,color] of [[-3,-.5,3.6,2,'#fffdf3'],[3,0,2.8,1.7,'#aa7547'],[1,-1.7,2.6,1.1,'#6e884b']]){
      context.fillStyle=color;context.beginPath();context.ellipse(px+ox,py+oy,rx,ry,0,0,Math.PI*2);context.fill();
    }
    context.restore();
  }
  function drawDiningChopsticks(context,seat,s){
    const {lift}=diningMotion(s),[x,y]=s.position,side=seat.face===0||seat.face===2?-1:1;
    const hand=[x+side*11,y-(seat.face>=2?36:31)],mouth=[x+side*4,y-51];
    const tip=[seat.plate[0]+(mouth[0]-seat.plate[0])*lift,seat.plate[1]+(mouth[1]-seat.plate[1])*lift];
    const length=Math.hypot(tip[0]-hand[0],tip[1]-hand[1])||1,ux=(tip[0]-hand[0])/length,uy=(tip[1]-hand[1])/length;
    context.save();context.shadowBlur=0;context.strokeStyle='#76573d';context.lineWidth=.85;context.lineCap='round';
    for(const offset of [-.85,.85]){context.beginPath();context.moveTo(tip[0]-ux*12-uy*offset,tip[1]-uy*12+ux*offset);context.lineTo(tip[0]-uy*offset*.4,tip[1]+ux*offset*.4);context.stroke();}
    if(lift>.05&&lift<.95){context.fillStyle='#f2e2be';context.beginPath();context.ellipse(tip[0],tip[1],1.4,1,0,0,Math.PI*2);context.fill();}
    context.restore();
  }
  function rebuildDomCache(){
    if(!host){domCache=null;return;}
    const hitsHost=host.querySelector('#office-actor-hits');
    const hitMap=new Map();
    if(hitsHost)for(const el of hitsHost.querySelectorAll('[data-office="actor-select"]'))hitMap.set(el.dataset.ref,el);
    const doors={};
    for(const id of Object.keys(ROOM_DOORS)){
      const group=host.querySelector('#office-'+id+'-door');
      if(group)doors[id]={group,leaf:group.querySelector('.office-door-leaf'),open:-1};
    }
    domCache={
      hitsHost,
      hitMap,
      seats:[...host.querySelectorAll('.office-seat')],
      doors,
      bubblePlayer:host.querySelector('#office-conversation-player'),
      bubbleTarget:host.querySelector('#office-conversation-target'),
      emote:host.querySelector('#office-intimacy-emote'),
      viewport:host.querySelector('#office-viewport'),
      canvasWrap:host.querySelector('.office-canvas')
    };
  }
  function syncControls(){
    const picker=host.querySelector('#office-life-person');
    picker.innerHTML=[...actors.values()].map(a=>'<option value="'+E(a.member.ref)+'">'+E(a.member.name)+(a.member.ref==='player'?'（我）':'')+'</option>').join('');picker.value=selected;
    picker.onchange=()=>select(picker.value);
    const hitsHost=host.querySelector('#office-actor-hits');
    hitsHost.innerHTML=[...actors.values()].map(a=>'<button type="button" class="office-player-hit" '+(a.member.ref==='player'?'id="office-player-hit"':'')+' data-office="actor-select" data-ref="'+E(a.member.ref)+'" hidden aria-label="'+E(a.member.name)+'"></button>').join('');
    for(const id of ['player','target']){const bubble=root.document.createElement('div');bubble.id='office-conversation-'+id;bubble.className='office-conversation-bubble';bubble.hidden=true;hitsHost.appendChild(bubble);}
    const emote=root.document.createElement('div');emote.id='office-intimacy-emote';emote.hidden=true;hitsHost.appendChild(emote);
    effectNodes.clear();ambientBubbles.clear();complaintBubbles.clear();mumbleEl=null;workMumble=null;
    rebuildDomCache();
  }
  function queueEffects(ref,outcome){
    const rows=[];
    if(outcome.delta>0)rows.push([ref,`好感度 +${outcome.delta}`,'affection']);
    if(outcome.growth){
      rows.push([ref,`等级经验 +${outcome.growth.experience}`,'growth']);
      for(const change of outcome.growth.changes)rows.push([ref,change,'growth']);
    }
    if(outcome.pressureDelta)rows.push(['player',`压力 ${outcome.pressureDelta}`,'relief']);
    if(outcome.spent)rows.push(['player',`行动力 −${outcome.spent}`,'cost']);
    const offsets=new Map();
    for(const [target,text,kind] of rows){
      const row=offsets.get(target)||0;offsets.set(target,row+1);
      effects.push({id:++effectId,ref:target,text,kind,row,age:-2300-row*240});
    }
  }
  function drawEffects(){
    const ids=new Set(effects.map(e=>e.id));
    for(const [id,node] of effectNodes)if(!ids.has(id)){node.remove();effectNodes.delete(id);}
    const hitsHost=domCache?.hitsHost||host.querySelector('#office-actor-hits');
    for(const effect of effects){
      const a=actors.get(effect.ref);if(effect.age<0||!a)continue;
      let el=effectNodes.get(effect.id);
      if(!el){
        el=root.document.createElement('div');el.className='office-stat-pop office-stat-'+effect.kind;
        el.textContent=effect.text;el.setAttribute('role','status');el.style.animationDelay=(-effect.age/1000)+'s';
        hitsHost.appendChild(el);effectNodes.set(effect.id,el);
      }
      const hidden=a.routine.floor!==visibleFloor;
      if(el.hidden!==hidden)el.hidden=hidden;
      if(!hidden)setStylePos(el,pct2(a.routine.position[0]/1536*100),pct2((a.routine.position[1]-65-effect.row*18)/1024*100));
    }
  }
  function select(ref){if(!actors.has(ref))return;selected=ref;following=true;statusKey='';const picker=host?.querySelector('#office-life-person');if(picker)picker.value=ref;draw();followScroll();}
  function cancelFollow(){following=false;projection?.onNavigate?.();}
  // Camera follow: smooth-pan the viewport so the tracked actor stays centered.
  // Actors that change floors trigger a one-shot floor switch in office-ui.
  function followScroll(){
    if(root.OnboardingMeeting?.active()||!following||!host?.isConnected)return;
    const a=actors.get(selected);if(!a)return false;
    if(a.routine.floor!==visibleFloor){if(!projection)root.OfficeUI?.action('follow-floor',{floor:String(a.routine.floor)});return true;}
    const vp=host.querySelector('#office-viewport'),canvas=host.querySelector('.office-canvas');
    if(!vp||!canvas)return;
    const [x,y]=a.routine.position,r=canvas.getBoundingClientRect(),vr=vp.getBoundingClientRect();
    if(!r.width)return;
    const displayScale=root.GameDisplay?.scale||1;
    const px=(r.left-vr.left+x/1536*r.width)/displayScale+vp.scrollLeft,py=(r.top-vr.top+y/1024*r.height)/displayScale+vp.scrollTop-40;
    const tx=Math.max(0,Math.min(vp.scrollWidth-vp.clientWidth,px-vp.clientWidth/2));
    const ty=Math.max(0,Math.min(vp.scrollHeight-vp.clientHeight,py-vp.clientHeight/2));
    const dx=tx-vp.scrollLeft,dy=ty-vp.scrollTop;
    if(Math.abs(dx)<.5&&Math.abs(dy)<.5)return;
    vp.scrollLeft+=dx*.16;vp.scrollTop+=dy*.16;
    return false;
  }
  // Ambient NPC-to-NPC socializing. Pairwise affinity between colleagues is deliberately
  // invisible: no panel, no numbers, no toasts. It only steers who seeks out whom.
  const AMBIENT_LINES={
    chat:[
      [['最近忙吗？','老样子，需求排到下个月了。'],['那你怎么还有空站在这里？','我在等电脑更新，正好喘口气。']],
      [['午饭吃了什么？','楼下新开的轻食还不错。'],['能吃饱吗？下午还有评审。','我加了双份鸡肉，评审肯定撑得住。']],
      [['周末去哪儿玩了？','在家补了两天觉，总算缓过来了。'],['听起来比旅游划算。','可不是，周一居然不想请假。']],
      [['这个新功能你怎么看？','方向没问题，先跑个小实验验证一下。'],['我去找几位真实用户聊聊。','好，别只听我们自己在会议室里猜。']],
      [['最近在看什么剧？','在追一部悬疑剧，节奏很不错。'],['下班把名字发我，别剧透。','放心，我连表情包都先替你屏蔽。']]
    ],
    guide:[
      [['这个方案想请教你一下。','先看目标用户是谁，再定验证路径。'],['我写了一堆功能，却没写他们的问题。','那先删掉一半，留下能验证问题的那一步。']],
      [['这个数据口径我不太确定。','从埋点定义对起，待会儿我把文档发你。'],['如果历史数据不一致呢？','把差异标出来，不要悄悄拼成一张图。']],
      [['这个报错卡了我一上午。','先看日志最后一行，多半是依赖版本问题。'],['还真是！我盯着第一行看了半天。','下次先复现，再缩小范围，别跟红字较劲。']],
      [['这版设计稿帮我看一眼？','整体可以，注意下深色模式的对比度。'],['我补一版高对比度状态。','顺手把空状态也画上，开发会感谢你的。']]
    ],
    drink:[
      [['一起去接杯水？','走，正好起来活动一下。'],['你今天喝过水吗？','咖啡不算的话，这确实是第一杯。']],
      [['咖啡还是茶？','咖啡吧，今天得靠它撑着。'],['先喝点水，别空腹灌咖啡。','收到，今天有人盯着我养生了。']],
      [['去茶水区坐坐？','好啊，顺便晒会儿太阳。'],['五分钟后回去开工？','成交，再多一分钟我就不想回了。']]
    ]
  };
  // Disagreements: spoken like ordinary work friction, but they quietly wear a pair down.
  const AMBIENT_ARGUE=[
    [['这个需求的优先级我不能接受。','但这是上周会上定下来的。'],['上周没有这份风险评估。','那我们把风险带回会上，别装作没看见。'],['我整理证据，你来约会？','行，今晚之前给你答复。']],
    [['这个方案的性能风险太大了。','先跑通再优化，别一开始就过度设计。'],['可是上线后才发现扛不住就晚了。','那先定压测门槛，过不了就不发布。'],['这句话写进计划里。','我现在就补，别再口头承诺。']],
    [['排期太紧，测试时间被压缩了。','我理解，但发布窗口已经定了。'],['窗口不能比质量更重要。','那你说最少还需要几天？'],['两天，核心流程必须走完。','好，我去协调，不让你们背锅。']],
    [['设计稿和前端实现对不上。','标注我下午补齐，先按主流场景做。'],['主流场景也有三个状态没定义。','你把清单发我，我一项项补。'],['这次别让我靠猜。','不会，改完我直接拉你验一遍。']],
    [['上次说的接口怎么又改了？','抱歉，需求有变化，最新文档我马上同步你。'],['这已经是第三次，我的联调都白做了。','我知道，变更记录和负责人一起补上。'],['先冻结一天，让大家能干活。','行，我来顶住新的口头需求。']]
  ];
  // Rare absurd workplace drama. Deliberately over the top — players come for this.
  const AMBIENT_DRAMA={
    fight:{cls:'fight',toast:'办公区传来激烈的争吵声……',lines:[
      [['你把我的方案署成了自己的名字？','我只是帮你提交，系统自动填的负责人！'],['领奖的时候怎么没见你纠正？','我连获奖邮件都是刚刚才看见！'],['奖杯现在就在你桌上！','那是我从行政那儿代领的，我正要送过来。'],['你还把合照发朋友圈了！','照片里我举的是写着你名字的证书，你倒是点开看啊！']],
      [['谁把我的辞职信放进了项目路演？','我以为那是你写的反面案例！'],['第一页还写着“团队愿景”。','因为你那句“不想再开会”说中了所有人！'],['投资人给它投了三百万？','他们以为这是减少会议的产品提案。'],['那钱归谁？','归公司。但他们点名要你来带这个项目。']],
      [['你再说一遍，这次事故是谁的锅？','谁把生产环境的按钮写成“点我试试”的？'],['我写的是测试环境！','截图上明明写着正式发布。'],['等等，那个按钮不是我做的。','那是谁把截图贴到群里说“已验证”？'],['……我撤回还来得及吗？','来不及，老板已经把它设成群公告了。']],
      [['你把我的绩效优点写成“情绪稳定地活着”？','我还写了你拯救三次发布！'],['为什么最后只剩第一句？','表格有字数限制，后面被截断了。'],['那你就不会换个顺序？','我以为人力会打开附件。'],['附件呢？','……我忘了上传。今天这顿饭我请。']],
      [['你给全公司发邮件说我被外星人接管了？','我说的是账号疑似被接管！'],['标题里明明有“外星人”三个字。','那是输入法联想，我按了回车。'],['老板还回了“欢迎新同事”。','安全组已经在调查这位“新同事”了。'],['你现在就发澄清！','我发，但你先别用我的电脑回邮件。']]
    ]},
    romance:{cls:'romance',toast:'角落里似乎有点不太对劲……',lines:[
      [['你最近为什么总躲着我？','因为我一看到你，就把准备好的话忘了。'],['你准备说什么？','我练了七遍，还是不会说。'],['那别练了，直接说。','我喜欢你，已经喜欢很久了。'],['……我还以为只有我一个人在犯傻。','那要不要一起犯傻，先从下班吃饭开始？']],
      [['你给我发了三个句号是什么意思？','那不是句号，是我写了半天又全删了。'],['删掉的内容有多难说？','大概比这季度的复盘还难。'],['你可以只说第一句。','明天你有空陪我去看夜景吗？'],['有空。剩下的句子路上慢慢说。','好，我这次不按撤回了。']],
      [['共享日历上为什么写着你明天结婚？','那是婚庆公司的产品演示！'],['新郎姓名明明就是你。','演示账号用了我的名字，已经解释一整天了。'],['我连祝福卡片都写好了。','那能不能把它改成给我的约会邀请？'],['你想约我？','对，真的约会，不用开演示账号。']],
      [['桌上的那张便利贴是你留的吗？','哪张？写着“记得吃饭”的？'],['背面还有一句“我想陪你吃”。','……那确实是我。'],['我保存了一个星期，就等你承认。','那现在补请你吃一顿，还来得及吗？'],['来得及，不过这次要当面邀请。','好。今晚一起吃饭，可以吗？']],
      [['公司群里说我们分手了。','可我们明明还没在一起。'],['他们已经分好了共同财产：两盆绿萝。','我连我们交往的消息都没来得及告诉你。'],['你刚才是不是说了“交往”？','……我本来想在下班后问的。'],['那现在问。','你愿意和我在一起吗？']],
    ]},
    affair:{cls:'fight',toast:'有人在工位当众拍了桌子……',lines:[
      [['说！你跟我爸爸是不是发生了关系？','先别拍桌子！我们昨天确实一起去了民政局。'],['你们都去民政局了，还说没有？','他要再婚，我是去替新娘送材料的！'],['请柬上为什么写的是你的名字？','因为新娘跟我同名，我也刚发现。'],['那我爸为什么说要给我一个惊喜？','因为他把婚礼定在公司年会，还让你主持。'],['……这惊喜能退吗？','你先把拍歪的桌子扶起来，我帮你问问。']],
      [['你和{name}的合照为什么出现在婚纱店？','那家店拍的是企业宣传照！'],['宣传照需要两个人戴戒指？','戒指是道具，主题叫“和客户长相厮守”。'],['那你们手里拿的红本是什么？','是营业执照。摄影师说红色上镜。'],['{name}还给你发了“今晚老地方见”。','老地方是会议室，我们还得改这句广告词。']],
      [['全公司都说你和{name}秘密约会！','全公司还说茶水机闹鬼，你也信？'],['监控拍到你们凌晨两点一起出楼。','我们在抢救第二天的演示，服务器刚恢复。'],['那束花呢？总不是服务器送的吧？','是{name}送给刚退休的保安叔叔的。'],['你为什么知道得这么清楚？','因为卡片是我写的，字丑得全公司都认得。']],
      [['你是不是把我和{name}同时约到餐厅了？','是，我本来想当面把事情说清楚。'],['你把这叫说清楚？菜单上写着“双人纪念日套餐”！','那是餐厅印错了，我订的是三人工作餐。'],['服务员还端来一枚戒指。','那是{name}丢的工牌挂环，圆的。'],['……工牌挂环上为什么刻着我的名字？','因为{name}准备离职，想把你当年的入职礼物还给你。'],['离职？这事你们都瞒着我？','是。比起八卦，我们更怕你难过。']],
      [['你和{name}在一起多久了？','三个月。你问得对，我不该瞒着你。'],['你昨天还说我们有未来。','我说过，但我现在没资格要你相信。'],['你打算让整个项目组替你保密？','不会。我会主动换组，把利益冲突讲清楚。'],['那我呢？','你不用替我的选择承担任何后果。'],['好。从今天起，私事和工作都按边界来。','我接受。对不起。']]
    ]}
  };
  const pairKey=(a,b)=>[a,b].sort().join('|');
  // Pair record: affection plus contact count, conflict history, a makeup flag,
  // friction window, cold-war window and a temporary cap. Seeded deterministically.
  function pairRec(c,a,b){
    const saved=c?.office?.social?.npcPairs?.[pairKey(a,b)];
    if(saved&&Number.isFinite(saved.affection))return saved;
    const key=pairKey(a,b);let h=0;for(let i=0;i<key.length;i++)h=(h*31+key.charCodeAt(i))>>>0;
    return {affection:18+h%18,count:0,conflicts:0,lastDay:null,lastConflictDay:null,makeup:false,frictionUntil:0,coldUntil:0,cap:100};
  }
  function savePair(c,a,b,rec){root.Office.ensure(c,root.people);c.office.social??={version:1,relationships:{}};c.office.social.npcPairs??={};c.office.social.npcPairs[pairKey(a,b)]=rec;}
  function thaw(c,a,b,rec){if(rec.coldUntil&&c.day>=rec.coldUntil){rec.coldUntil=0;rec.cap=100;savePair(c,a,b,rec);}return rec;}
  function shiftAffinity(c,a,b,delta){
    const rec=thaw(c,a,b,pairRec(c,a,b));
    // A pair's floor rises with shared history: old colleagues argue but never truly break.
    const floor=Math.min(60,5+rec.count*.3);
    if(delta>0&&rec.lastConflictDay!=null&&rec.affection>=50){delta*=1.5;rec.lastConflictDay=null;} // making up after a fight bonds harder
    rec.affection=Math.max(delta<0?floor:0,Math.min(rec.coldUntil?40:100,rec.affection+delta));
    rec.count++;rec.lastDay=c.day;savePair(c,a,b,rec);return rec;
  }
  // Hot temper (0-100) per member, resolved once from the same attribute shown on the
  // person detail page; hotheads quarrel and brawl far more often.
  const temperCache=new Map();
  let temperCareer=null;
  function temperOfMember(m,c=owner){
    if(!m)return 50;
    if(temperCareer!==c){temperCache.clear();temperCareer=c;}
    if(temperCache.has(m.ref))return temperCache.get(m.ref);
    let v=m.person?.attributes?.work?.['脾气暴躁'];
    if(!Number.isFinite(v)&&root.League){
      const lp=root.League.anyPerson?.(c,String(m.person?.id??m.ref).replace(/^(npc|talent):/,''),root.people||[]);
      v=lp?.attributes?.work?.['脾气暴躁'];
    }
    if(!Number.isFinite(v))v=root.League?.temperOf?root.League.temperOf(m.ref):50;
    temperCache.set(m.ref,v);return v;
  }
  // One random busy colleague mutters a short work line every 7-16s, shown for ~3.2s.
  function mumbleTick(){
    const now=simNow();
    if(workMumble){
      const a=actors.get(workMumble.ref);
      if(now>=workMumble.until||!a||a.routine.phase!=='working'){workMumble=null;if(mumbleEl)mumbleEl.hidden=true;}
    }
    if(workMumble||now<mumbleNextAt)return;
    mumbleNextAt=now+7000+Math.random()*9000;
    const busy=[...actors.values()].filter(a=>a.member.ref!=='player'&&!a.routine.paused&&a.routine.phase==='working');
    if(!busy.length)return;
    const pick=busy[Math.floor(Math.random()*busy.length)];
    workMumble={ref:pick.member.ref,text:WORK_MUMBLES[Math.floor(Math.random()*WORK_MUMBLES.length)],until:now+3200};
  }
  // A roamer crossing paths with a well-liked colleague may stop for a quick chat.
  // Reuses the rendezvous Session, so both resume their previous activity afterwards.
  function hallwayTick(ms){
    if(!owner||interactionSession)return;
    hallwayWait-=ms;if(hallwayWait>0)return;
    hallwayWait=5000+Math.random()*4000;
    const nowMs=simNow(),engaged=new Set();
    for(const amb of ambientSessions.values()){engaged.add(amb.a);engaged.add(amb.b);}
    const free=a=>a.member.ref!=='player'&&ready(a)&&!a.routine.paused&&!a.routine.error&&!engaged.has(a.member.ref)&&!complaintBubbles.get(a.member.ref)?.conflict;
    const passing=a=>['toPantry','returning','strolling','toMeeting','toLounge','toPrinter','toReception'].includes(a.routine.phase)&&a.routine.route.length>0;
    const roamers=[...actors.values()].filter(a=>free(a)&&a.routine.floor===visibleFloor&&['strolling','loitering'].includes(a.routine.phase));
    if(!roamers.length)return;
    const a=roamers[Math.floor(Math.random()*roamers.length)];
    const friends=[...actors.values()].filter(b=>b!==a&&free(b)&&b.routine.floor===visibleFloor&&(passing(b)||b.routine.phase==='loitering')&&W.distance(a.routine.position,b.routine.position)<150&&pairRec(owner,a.member.ref,b.member.ref).affection>=HALLWAY_MIN_AFFECTION);
    if(!friends.length)return;
    const b=friends[Math.floor(Math.random()*friends.length)],key='hw|'+pairKey(a.member.ref,b.member.ref);
    if(nowMs<(hallwayPairCooldown.get(key)||0))return;
    // Only one hallway chat per floor at a time.
    for(const amb of ambientSessions.values())if(amb.hallway&&actors.get(amb.a)?.routine.floor===visibleFloor)return;
    if(Math.random()>=.55)return; // passers-by are easy to miss
    hallwayPairCooldown.set(key,nowMs+150000);
    const line=HALLWAY_LINES[Math.floor(Math.random()*HALLWAY_LINES.length)],refA=a.member.ref,refB=b.member.ref,day=owner.day;
    try{
      const session=new root.OfficeInteraction.Session({player:a.routine,target:b.routine,ref:refB,kind:'chat',day,
        onBegin:()=>{
          if(owner?.day!==day)throw Error('日期已变化');
          shiftAffinity(owner,refA,refB,2+Math.floor(Math.random()*2));
          if(!root.officePreview)root.persistCareer?.();
          return {line:line[0],reply:line[1],emote:null};
        },
        onEnd:()=>{const until=simNow()+30000;ambientCooldown.set(refA,until);ambientCooldown.set(refB,until);}});
      ambientSessions.set(++ambientId,{id:ambientId,session,a:refA,b:refB,kind:'chat',cls:'',hallway:true});
    }catch{}
  }
  // The queue is a real single-file line: from the water point outward, one slot
  // every 40px along whichever direction has the longest clear run on the floor.
  let queueDir=null;
  function queueSlot(i){
    if(!queueDir){
      let best=[0,1],bestScore=-1;
      for(const d of [[.32,1],[-.45,1],[-1,.35],[1,.55],[.85,-.45],[-.8,-.35],[.1,-1],[-.2,-1]]){
        const len=Math.hypot(d[0],d[1]),dir=[d[0]/len,d[1]/len];
        let score=0;
        for(let s=1;s<=8;s++){if(MAP.walkable([W.PANTRY[0]+dir[0]*40*s,W.PANTRY[1]+dir[1]*40*s]))score++;else break;}
        if(score>bestScore){bestScore=score;best=dir;}
      }
      queueDir=best;
    }
    const p=[W.PANTRY[0]+queueDir[0]*40*i,W.PANTRY[1]+queueDir[1]*40*i];
    return MAP.nearest(p)||p;
  }
  function beginQueueConflict(ref,front,temper=temperOfMember(actors.get(ref)?.member)){
    const r=actors.get(ref)?.routine,frontR=actors.get(front)?.routine;
    if(!r||!frontR||r.phase!=='waterQueue'||frontR.phase!=='waterQueue'||r.floor!==frontR.floor)throw Error('请先让两位同事在同一楼层排队接水');
    const cb=complaintBubbles.get(ref)||{el:null,replyEl:null,nextAt:0,text:'',show:false,argueAt:0,conflict:null};
    complaintBubbles.set(ref,cb);
    const script=QUEUE_FIGHT[Math.floor(Math.random()*QUEUE_FIGHT.length)];
    const rec=shiftAffinity(owner,ref,front,-4-Math.floor(Math.random()*5)-Math.round(temper/50));
    rec.conflicts++;rec.lastConflictDay=owner.day;savePair(owner,ref,front,rec);
    cb.conflict={other:front,script,round:0,roundAt:simNow()};
    const face=(f,t)=>t[1]>=f[1]?(t[0]<f[0]?0:1):(t[0]<f[0]?2:3);
    r.direction=face(r.position,frontR.position);frontR.direction=face(frontR.position,r.position);
    if(!root.officePreview)root.persistCareer?.();
    return true;
  }
  function pantryTick(){
    if(!owner)return;
    const inArea=new Map(); // floor -> refs currently heading to / at the pantry
    for(const a of actors.values()){
      const r=a.routine;
      if(!r.paused&&['toPantry','drinking','waterQueue'].includes(r.phase)){
        if(!inArea.has(r.floor))inArea.set(r.floor,[]);
        inArea.get(r.floor).push(a.member.ref);
      }
    }
    for(const floor of [...pantryQueues.keys()])if(!inArea.has(floor))pantryQueues.delete(floor);
    for(const [floor,refs] of inArea){
      const q=(pantryQueues.get(floor)||[]).filter(ref=>refs.includes(ref));
      for(const ref of refs){
        const r=actors.get(ref)?.routine;
        if(r&&(r.phase==='drinking'||r.phase==='waterQueue')&&!q.includes(ref))q.push(ref);
      }
      pantryQueues.set(floor,q);
      // Refs locked in a queue quarrel stand still (and hold their spot) until it ends.
      const quarrelling=new Set();
      for(const [cr,cb] of complaintBubbles)if(cb.conflict){quarrelling.add(cr);quarrelling.add(cb.conflict.other);}
      q.forEach((ref,i)=>{
        const r=actors.get(ref)?.routine;if(!r)return;
        if(i===0){
          // A quarrelling queuer refuses to move up until the exchange is over.
          if(r.phase==='waterQueue'&&!complaintBubbles.get(ref)?.conflict){try{r.walk(r.position,MAP.nearest(W.PANTRY)||W.PANTRY,'toPantry');}catch{}}
        }else{
          if(r.phase==='drinking'){r.phase='waterQueue';r.elapsed=0;}
          // Shuffle into single file; when the front leaves, everyone steps one slot up.
          if(r.phase==='waterQueue'&&!r.route.length&&!quarrelling.has(ref)){
            const slot=queueSlot(i);
            if(W.distance(r.position,slot)>14){try{r.walk(r.position,slot,'waterQueue');}catch{}}
          }
        }
        if(i>=3&&!complaintBubbles.has(ref))complaintBubbles.set(ref,{el:null,replyEl:null,nextAt:0,text:'',show:false,argueAt:0,conflict:null});
        // A grumbler at the back may lash out at the person directly ahead. Both stop
        // queuing, turn to face each other and trade several escalating rounds —
        // costing both of them some (invisible) affinity.
        const cb=complaintBubbles.get(ref),nowMs=simNow();
        if(i>=3&&cb&&!cb.conflict&&nowMs>=(cb.argueAt||0)){
          cb.argueAt=nowMs+9000+Math.random()*9000;
          const front=q[i-1],frontR=front?actors.get(front)?.routine:null;
          // Only one quarrel per floor at a time, so bubbles never pile up.
          const floorBusy=[...complaintBubbles.values()].some(x=>x.conflict&&actors.get(x.conflict.other)?.routine.floor===r.floor);
          const temper=temperOfMember(actors.get(ref)?.member);
          // Hotheads boil over far more easily: 10% at temper 0, up to 65% at temper 100.
          if(front&&frontR&&front!=='player'&&ref!=='player'&&!floorBusy&&Math.random()<.10+temper/100*.55){
            const key='qc|'+pairKey(ref,front);
            if(nowMs>=(queuePairCooldown.get(key)||0)){
              queuePairCooldown.set(key,nowMs+120000);
              beginQueueConflict(ref,front,temper);
            }
          }
        }
      });
    }
    for(const [ref,cb] of [...complaintBubbles]){
      const a=actors.get(ref);
      // The quarrel ends early if either party leaves the queue.
      if(cb.conflict&&actors.get(cb.conflict.other)?.routine.phase!=='waterQueue'){cb.conflict=null;if(cb.replyEl)cb.replyEl.hidden=true;}
      if(!a||a.routine.phase!=='waterQueue'){cb.el?.remove();cb.replyEl?.remove();complaintBubbles.delete(ref);}
    }
  }
  function endAmbient(id){const amb=ambientSessions.get(id);if(!amb)return;try{amb.session.cancel();}catch{}ambientSessions.delete(id);}
  function cancelAmbientFor(ref){for(const amb of [...ambientSessions.values()])if(amb.a===ref||amb.b===ref)endAmbient(amb.id);}
  function cancelAllAmbient(){for(const id of [...ambientSessions.keys()])endAmbient(id);}
  function startAmbientSession(initiator,target,{kind,cls='',lines,delta,extra=null,toast=null,hallway=false,cooldown=45000,scriptIndex=null,thirdName=null,settle=null}){
    const a=initiator.member.ref,b=target.member.ref,day=owner.day;
    if(scriptIndex!==null&&(!Number.isInteger(scriptIndex)||scriptIndex<0||scriptIndex>=lines.length))throw Error(`剧本编号应在 1–${lines.length} 之间`);
    const selected=lines[scriptIndex===null?Math.floor(Math.random()*lines.length):scriptIndex];
    const mentionsThird=selected.some(pair=>pair.some(text=>text.includes('{name}')));
    const rounds=thirdName===null?selected:selected.map(pair=>pair.map(text=>text.replaceAll('{name}',thirdName)));
    const session=new root.OfficeInteraction.Session({player:initiator.routine,target:target.routine,ref:b,kind,day,
      onBegin:()=>{
        if(owner?.day!==day)throw Error('日期已变化');
        if(settle)settle(mentionsThird);else{shiftAffinity(owner,a,b,delta);extra?.(mentionsThird);}
        if(toast)root.toast?.(toast);
        if(!root.officePreview)root.persistCareer?.();
        return {line:rounds[0][0],reply:rounds[0][1],rounds,emote:null};
      },
      onEnd:()=>{const until=simNow()+cooldown;ambientCooldown.set(a,until);ambientCooldown.set(b,until);}});
    const id=++ambientId;ambientSessions.set(id,{id,session,a,b,kind,cls,hallway});
    return id;
  }
  function chooseAmbient(c,initiator,others,{near=()=>false,now=0,dramaUntil=0,random=Math.random}={}){
    const day=c.day;let nextDrama=dramaUntil;
    // Deadline stress makes the whole floor pricklier.
    const stressed=(c.projects||[]).some(p=>!p.settled&&p.dueDay!=null&&p.dueDay>=day&&p.dueDay-day<=2);
    const argue=random()<(.06+.14*temperOfMember(initiator,c)/100)*(stressed?1.5:1);
    // Friction needs contact: strangers ignore each other; familiar-but-cold pairs flare up.
    const pool=others.map(a=>{
      const rec=thaw(c,initiator.ref,a.ref,pairRec(c,initiator.ref,a.ref));
      if(rec.coldUntil>day)return null; // cold war: no contact at all
      const nearby=near(initiator,a);
      let w;
      if(argue){w=rec.count>0||nearby?rec.count*.6+(100-rec.affection)*.4:0;if(nearby)w*=1.3;w*=.5+(temperOfMember(initiator,c)+temperOfMember(a,c))/200;}
      else{w=rec.affection>=8?(rec.affection+5)*(rec.makeup?3:1)*(rec.frictionUntil>day?.5:1):0;}
      return w>0?{a,w,rec}:null;
    }).filter(Boolean);
    if(!pool.length)return;
    let roll=random()*pool.reduce((s,p)=>s+p.w,0),pick=pool[pool.length-1];
    for(const p of pool){roll-=p.w;if(roll<=0){pick=p;break;}}
    const target=pick.a,rec={...pick.rec},a=initiator.ref,b=target.ref;
    let kind,cls='',lines,delta,extra=null,toast=null,thirdName=null;
    if(argue){
      const r=random(),dramaOk=now>=nextDrama;
      const heat=(temperOfMember(initiator,c)+temperOfMember(target,c))/200; // 0..1 pair heat
      let drama=null;
      if(dramaOk&&r<.08+.22*heat){const opts=['romance'];if(rec.affection<40||heat>=.55)opts.push('fight','affair');drama=opts[Math.floor(random()*opts.length)];}
      if(drama){
        const d=AMBIENT_DRAMA[drama];kind=drama==='romance'?'chat':'argue';cls=d.cls;lines=d.lines;toast=d.toast;
        if(drama==='fight')delta=-15-Math.floor(random()*11)-Math.round(heat*5);
        else if(drama==='affair'){
          delta=-30;
          const third=others.find(o=>o!==target);
          if(third)extra=mentionsThird=>{if(mentionsThird)shiftAffinity(c,a,third.ref,-15);};
          thirdName=third?.name||'那位同事';
        }
        else delta=random()<.5?10:-10;
        nextDrama=now+300000;rec.conflicts++;rec.lastConflictDay=day;
      }else{
        kind='argue';cls='argue';lines=AMBIENT_ARGUE;
        if(rec.affection<20&&r<.32){delta=-8-Math.floor(random()*5);rec.coldUntil=day+3;rec.cap=40;} // falling out
        else if(r<.6){delta=-4-Math.floor(random()*3);rec.frictionUntil=day+1;} // open dispute
        else{delta=-2-Math.floor(random()*2);rec.makeup=random()<.5;} // minor spat
        rec.conflicts++;rec.lastConflictDay=day;
      }
    }else{
      kind=(r=>r<.58?'chat':r<.86?'guide':'drink')(random());lines=AMBIENT_LINES[kind];delta=2+Math.floor(random()*3);
    }
    const patch={};for(const k of ['conflicts','lastConflictDay','coldUntil','cap','frictionUntil','makeup'])if(rec[k]!==pick.rec[k])patch[k]=rec[k];
    return {target,kind,cls,lines,delta,extra,toast,thirdName,patch,nextDrama};
  }
  function settleAmbient(c,a,b,plan,mentionsThird){
    const rec=pairRec(c,a,b);Object.assign(rec,plan.patch||{});savePair(c,a,b,rec);
    shiftAffinity(c,a,b,plan.delta);plan.extra?.(mentionsThird);
  }
  function trySpawnAmbient(){
    if(!owner)return;const now=simNow();
    const idle=[...actors.values()].filter(a=>!root.WorkActivities?.occupied(owner,a.member.ref)&&a.member.ref!=='player'&&a.routine.floor===visibleFloor&&ready(a)&&!a.routine.paused&&!a.routine.error&&a.routine.phase==='working'&&a.routine.seatKey&&(ambientCooldown.get(a.member.ref)||0)<=now);
    if(idle.length<2)return;
    const initiator=idle[Math.floor(Math.random()*idle.length)],others=idle.filter(a=>a!==initiator);
    const plan=chooseAmbient(owner,initiator.member,others.map(a=>a.member),{now,dramaUntil:dramaCooldownUntil,near:(a,b)=>{
      const pa=MAP.inside(actors.get(a.ref).routine.seatKey),pb=MAP.inside(actors.get(b.ref).routine.seatKey);return pa&&pb&&Math.hypot(pa[0]-pb[0],pa[1]-pb[1])<150;
    }});if(!plan)return;
    const target=actors.get(plan.target.ref),c=owner;dramaCooldownUntil=plan.nextDrama;
    try{startAmbientSession(initiator,target,{...plan,settle:mentions=>settleAmbient(c,initiator.member.ref,target.member.ref,plan,mentions)});}catch{}
  }
  function ambientTick(ms){
    for(const amb of [...ambientSessions.values()]){
      if(!owner||!amb.session.valid(owner.day)||!actors.has(amb.a)||!actors.has(amb.b)){endAmbient(amb.id);continue;}
      amb.session.afterTick(ms);
      if(amb.session.done)ambientSessions.delete(amb.id);
    }
    if(interactionSession)return; // the player's own interaction takes the stage
    ambientWait-=ms;
    if(ambientWait>0)return;
    ambientWait=22000+Math.random()*18000;
    if(ambientSessions.size<2)trySpawnAmbient();
  }
  function updateStatus(){
    const a=actors.get(selected);if(!a)return;const s=a.routine.snapshot(),failed=images.get(a.source.src)?.failed,loaded=ready(a);
    const locked=interactionSession&&!interactionSession.done&&(selected==='player'||selected===interactionSession.ref);
    const key=[selected,s.phase,s.paused,s.seatKey,s.floor,visibleFloor,failed,loaded,s.error,locked].join('|');if(key===statusKey)return;statusKey=key;
    const label=failed?'人物素材未加载，请刷新重试':!loaded?'正在加载人物…':s.error||(s.phase==='away'?'已下班':s.paused?'已暂停活动':s.floor!==visibleFloor?'在 '+s.floor+'F · '+s.status:s.status);
    host.querySelector('#office-life-status').textContent=label+(s.seatKey?' · '+s.seatKey.replace(':','F / '):' · 点击＋安排工位');
    const away=['toPoint','atPoint','toPantry','drinking','strolling','loitering','toDiningElevator','boardingDiningElevator','arrivingDiningElevator','toDiningCounter','orderingFood','toDiningSeat','eating','toDiningExit','boardingReturnElevator','arrivingReturnElevator',...Object.values(root.OfficeWalk.SPOTS).flatMap(sp=>[sp.go,sp.stay,sp.opening,sp.entering,sp.closing,sp.openingExit,sp.exiting,sp.closingExit].filter(Boolean))];
    for(const id of ['water','eat','meeting','lounge','printer','reception','mensRoom','womensRoom'])host.querySelector('#office-'+id).disabled=locked||failed||!loaded||!s.seatKey||s.paused||!['working','toPoint','atPoint'].includes(s.phase)||(id==='mensRoom'&&a.member.person?.gender==='女')||(id==='womensRoom'&&a.member.person?.gender==='男');
    host.querySelector('#office-return').disabled=locked||failed||!loaded||!s.seatKey||s.paused||!away.includes(s.phase);
    const pause=host.querySelector('#office-pause');pause.textContent=s.paused?'▶':'Ⅱ';pause.setAttribute('aria-label',s.paused?'继续此人活动':'暂停此人活动');pause.setAttribute('title',s.paused?'继续此人活动':'暂停此人活动');pause.setAttribute('aria-pressed',String(s.paused));
    pause.disabled=!!locked;
    host.querySelector('#office-life').classList.toggle('is-paused',s.paused);
  }
  function fitBuffer(canvas){
    const cssW=canvas.getBoundingClientRect().width;if(!cssW)return;
    bufferDpr=root.devicePixelRatio||1;
    const target=Math.max(1,Math.min(MAX_RATIO,cssW*bufferDpr/1536));
    const w=Math.round(1536*target),h=Math.round(1024*target);
    ratio=w/1536;
    if(canvas.width===w&&canvas.height===h)return;
    canvas.width=w;canvas.height=h;
    ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  }
  function refreshStyle(){
    if(ctx&&host?.isConnected){fitBuffer(ctx.canvas);draw();}
  }
  function pixelPose(source,frame,width,height){
    const key=[source.src,frame.sx,frame.sy,width,height].join(':');
    let pose=pixelPoses.get(key);
    if(pose){pixelPoses.delete(key);pixelPoses.set(key,pose);return pose;}
    pose=root.document.createElement('canvas');pose.width=width;pose.height=height;
    const buffer=pose.getContext('2d',{willReadFrequently:true});
    buffer.imageSmoothingQuality='high';
    buffer.drawImage(images.get(source.src).image,frame.sx,frame.sy,frame.sw,frame.sh,0,0,width,height);
    const pixels=buffer.getImageData(0,0,width,height),data=pixels.data;
    const luminance=new Float32Array(width*height);
    for(let p=0;p<luminance.length;p++){
      const i=p*4;
      luminance[p]=data[i]*0.2126+data[i+1]*0.7152+data[i+2]*0.0722;
    }
    // Sharpen small internal details at final display size. Ignore transparent
    // neighbours so hair and shirt silhouettes keep their antialiased edges.
    for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
      const p=y*width+x,i=p*4;
      const alpha=i+3,stride=width*4;
      if(Math.min(data[alpha],data[alpha-4],data[alpha+4],data[alpha-stride],data[alpha+stride])<224)continue;
      const mean=(luminance[p-1]+luminance[p+1]+luminance[p-width]+luminance[p+width])/4;
      const detail=Math.max(-16,Math.min(16,(luminance[p]-mean)*0.85));
      data[i]+=detail;data[i+1]+=detail;data[i+2]+=detail;
    }
    buffer.putImageData(pixels,0,0);
    if(pixelPoses.size>=PIXEL_POSE_LIMIT)pixelPoses.delete(pixelPoses.keys().next().value);
    pixelPoses.set(key,pose);return pose;
  }
  function ensureScratch(w,h){
    if(!scratch){scratch=root.document.createElement('canvas');scratch.width=w;scratch.height=h;scratchContext=scratch.getContext('2d');}
    else if(scratch.width<w||scratch.height<h){scratch.width=Math.max(w,scratch.width);scratch.height=Math.max(h,scratch.height);scratchContext=scratch.getContext('2d');}
    scratchContext.imageSmoothingEnabled=true;scratchContext.imageSmoothingQuality='high';
  }
  function drawDoors(){
    const doors=domCache?.doors;
    let mensOpen=0,womensOpen=0;
    for(const [id,door] of Object.entries(ROOM_DOORS)){
      const spot=W.SPOTS[id],cached=doors?.[id],group=cached?.group||host.querySelector('#office-'+id+'-door');if(!group)continue;
      let open=0;
      for(const a of actors.values()){
        const r=a.routine;if(r.floor!==visibleFloor||r.activity!==id)continue;
        if(r.phase===spot.opening||r.phase===spot.openingExit)open=Math.max(open,Math.min(1,r.elapsed/500));
        else if(r.phase===spot.entering||r.phase===spot.exiting)open=1;
        else if(r.phase===spot.closing||r.phase===spot.closingExit)open=Math.max(open,Math.max(0,1-r.elapsed/500));
      }
      const qOpen=Math.round(open*1000)/1000;
      if(id==='mensRoom')mensOpen=qOpen;else if(id==='womensRoom')womensOpen=qOpen;
      if(cached&&cached.open===qOpen)continue;
      if(cached)cached.open=qOpen;
      group.setAttribute('visibility',qOpen>0?'visible':'hidden');
      const scale=1-qOpen*.82;
      (cached?.leaf||group.querySelector('.office-door-leaf')).setAttribute('transform',`matrix(${scale} 0 0 1 ${door.x*(1-scale)} 0)`);
    }
    root.OfficePixelBackdrop?.syncDoors?.(mensOpen,womensOpen);
  }
  function draw(){
    if(!ctx||!host?.isConnected)return;
    if((root.devicePixelRatio||1)!==bufferDpr)fitBuffer(ctx.canvas);
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,1536,1024);if(!projection){updateStatus();root.OfficeSocial?.refresh();}drawDoors();
    const indoor=new Set(['closingMensRoom','usingMensRoom','openingMensExit','closingWomensRoom','usingWomensRoom','openingWomensExit']);
    const elevatorHidden=new Set(['boardingWorkElevator','arrivingWorkElevator','boardingDiningElevator','arrivingDiningElevator','boardingReturnElevator','arrivingReturnElevator']);
    const visible=[...actors.values()].filter(a=>a.routine.floor===visibleFloor&&ready(a)&&!(a.routine.entryWait>0)&&!indoor.has(a.routine.phase)&&!elevatorHidden.has(a.routine.phase)&&(a.member.ref==='player'||a.routine.seatKey||a.routine.phase==='leaving')).sort((a,b)=>a.routine.position[1]-b.routine.position[1]);
    const refs=new Set(visible.map(a=>a.member.ref)),hits=new Map([...host.querySelectorAll('[data-office="actor-select"]')].map(el=>[el.dataset.ref,el]));
    for(const [ref,hit] of hits)hit.hidden=!refs.has(ref);
    // Meals belong to the table layer, independent of sprite facing, breathing,
    // selection glow, crop bounds and the diner leaning forward to take a bite.
    for(const a of visible)if(a.routine.phase==='eating')drawDiningMeal(ctx,a.routine.diningSeat);
    const pixelStyle=host.dataset.visualStyle==='pixel';
    for(const a of visible){
      const s=a.routine.snapshot(),index=stateFrame(a,s),original=a.source.frames[index];
      const look=pixelStyle&&voxelLook(a),voxelImage=look&&imageEntry(look.atlas.src).image;
      const voxelReady=voxelImage?.complete&&voxelImage.naturalWidth>0;
      const f=voxelReady?voxelFrame(look,index,original.height):original,scale=f.height/f.sh,[x,y]=s.position;
      const dw=f.sw*scale,dx=x-f.anchorX*scale,dy=y-f.height-2,bw=dw+PAD*2,bh=f.height+8;
      const left=Math.floor((dx-PAD)*ratio),top=Math.floor(dy*ratio);
      const w=Math.ceil((dx-PAD+bw)*ratio)-left,h=Math.ceil((dy+bh)*ratio)-top;
      ensureScratch(w,h);
      const ac=scratchContext;ac.setTransform(1,0,0,1,0,0);ac.clearRect(0,0,w,h);
      ac.setTransform(ratio,0,0,ratio,-left,-top);
      ac.fillStyle='rgba(39,49,40,.19)';ac.beginPath();ac.ellipse(x,y-1,['working','eating'].includes(s.phase)?12:13,5,0,0,Math.PI*2);ac.fill();
      const breath=['working','eating'].includes(s.phase)?Math.sin(s.time/850)*.45:0;
      const session=interactionSession,intimate=session?.state==='talking'&&session.result?.emote&&session.elapsed>=2300&&(a.member.ref==='player'||a.member.ref===session.ref);
      ac.save();
      if(intimate){const partner=a.member.ref==='player'?session.target:session.player,lean=(partner.position[0]>x?1:-1)*.06*Math.sin(Math.min(1,(session.elapsed-2300)/600)*Math.PI/2);ac.translate(x,y);ac.rotate(lean);ac.translate(-x,-y);}
      if(a.member.ref===selected){ac.shadowColor=root.OfficeSocial?.isQuickOpen?.()?'rgba(100,190,255,1)':'rgba(247,202,81,.8)';ac.shadowBlur=13;}
      if(s.phase==='eating'){
        const face=a.routine.diningSeat.face,side=face===0||face===2?-1:1;
        ac.translate(x,y-18);ac.rotate(side*diningMotion(s).lean);ac.translate(-x,-y+18);
        if(face===0){ac.translate(x*2,0);ac.scale(-1,1);}
      }
      if(pixelStyle){
        const pose=pixelPose(voxelReady?look.atlas:a.source,f,Math.max(1,Math.round(dw*ratio)),Math.max(1,Math.round(f.height*ratio)));
        const px=Math.round(dx*ratio)/ratio;
        if(f.flip){ac.translate(2*px+pose.width/ratio,0);ac.scale(-1,1);}
        ac.drawImage(pose,px,Math.round((dy+2+breath)*ratio)/ratio,pose.width/ratio,pose.height/ratio);
      }else{
        ac.drawImage(images.get(a.source.src).image,f.sx,f.sy,f.sw,f.sh,dx,dy+2+breath,dw,f.height);
      }
      ac.restore();
      if(a.member.ref===selected){const pulse=1+Math.sin(performance.now()/320)*.07;ac.strokeStyle='rgba(181,151,85,.95)';ac.lineWidth=2;ac.beginPath();ac.ellipse(x,y-1,16*pulse,7*pulse,0,0,Math.PI*2);ac.stroke();ac.strokeStyle='rgba(251,247,232,.8)';ac.lineWidth=1;ac.beginPath();ac.ellipse(x,y-1,19*pulse,8.6*pulse,0,0,Math.PI*2);ac.stroke();}
      applyOcclude(occludePolys(a,s),ac);
      ctx.drawImage(scratch,0,0,w,h,left/ratio,top/ratio,w/ratio,h/ratio);
      if(s.phase==='eating')drawDiningChopsticks(ctx,a.routine.diningSeat,s);
      const hit=hits.get(a.member.ref);hit.style.left=x/1536*100+'%';hit.style.top=(y-f.height/2)/1024*100+'%';hit.style.width=Math.max(34,dw+12)/1536*100+'%';hit.style.height=(f.height+12)/1024*100+'%';hit.title=a.member.name;hit.setAttribute('aria-label',hit.title);hit.classList.toggle('is-selected',a.member.ref===selected);
      if(hit.dataset.label!==hit.title){hit.dataset.label=hit.title;hit.innerHTML='<span>'+E(a.member.name)+'</span>';}
    }
    for(const marker of host.querySelectorAll('.office-seat')){
      const a=actors.get(marker.dataset.ref);marker.classList.toggle('actor-working',!!(a&&ready(a)&&a.routine.phase==='working'&&a.routine.seatKey===visibleFloor+':'+marker.dataset.desk));
    }
    for(const id of ['player','target']){
      const bubble=host.querySelector('#office-conversation-'+id);if(!bubble)continue;
      const session=interactionSession,a=actors.get(id==='player'?'player':session?.ref);
      const speaking=id==='player'?session?.elapsed<2300:session?.elapsed>=2300;
      bubble.hidden=!session||session.done||session.state!=='talking'||!a||a.routine.floor!==visibleFloor||!speaking;
      if(!bubble.hidden){const [x,y]=a.routine.position;bubble.style.left=x/1536*100+'%';bubble.style.top=(y-90)/1024*100+'%';bubble.textContent=id==='player'?session.result.line:session.result.reply;}
    }
    const emote=host.querySelector('#office-intimacy-emote'),session=interactionSession;
    if(emote){
      const kind=session?.result?.emote;
      emote.hidden=!kind||session.state!=='talking'||session.elapsed<2300||session.player.floor!==visibleFloor;
      if(!emote.hidden){
        if(emote.dataset.kind!==kind){emote.dataset.kind=kind;emote.className='office-intimacy-emote office-emote-'+kind;emote.innerHTML=`<span>${{holdHands:'🤝',hug:'♡',kiss:'♥'}[kind]}</span><i>♥</i><i>♥</i>`;emote.setAttribute('aria-label',{holdHands:'牵手',hug:'拥抱',kiss:'亲吻'}[kind]);}
        emote.style.left=((session.player.position[0]+session.target.position[0])/2/1536*100)+'%';
        emote.style.top=(((session.player.position[1]+session.target.position[1])/2-45)/1024*100)+'%';
      }
    }
    const liveBubbles=new Set();
    for(const amb of ambientSessions.values()){
      const session=amb.session;if(session.done||session.state!=='talking'||!session.result)continue;
      const turn=root.OfficeInteraction.turnAt(session.result,session.elapsed);
      [[amb.a,turn.text,turn.speaker===0],[amb.b,turn.text,turn.speaker===1]].forEach(([ref,text,speaking],slot)=>{
        const a=actors.get(ref);if(!a)return;
        const key=amb.id+':'+slot;liveBubbles.add(key);
        let el=ambientBubbles.get(key);
        if(!el){el=root.document.createElement('div');el.className='office-conversation-bubble'+(amb.cls?' '+amb.cls:'');host.querySelector('#office-actor-hits').appendChild(el);ambientBubbles.set(key,el);}
        el.hidden=!speaking||a.routine.floor!==visibleFloor;
        if(!el.hidden){const [x,y]=a.routine.position;el.style.left=x/1536*100+'%';el.style.top=(y-90)/1024*100+'%';if(el.textContent!==text)el.textContent=text;}
      });
    }
    for(const [key,el] of ambientBubbles)if(!liveBubbles.has(key)){el.remove();ambientBubbles.delete(key);}
    // Queue grumbling bubbles: intermittent, text rotates every few seconds.
    // One speaker per floor at a time; a live quarrel silences ordinary grumbling.
    const nowMs=simNow(),quarrelOthers=new Set(),quarrelFloors=new Set(),spokenFloors=new Set();
    for(const [ref2,cb2] of complaintBubbles)if(cb2.conflict){quarrelOthers.add(cb2.conflict.other);const a2=actors.get(ref2);if(a2)quarrelFloors.add(a2.routine.floor);}
    for(const [ref,cb] of complaintBubbles){
      const actor=actors.get(ref);
      if(!actor)continue;
      if(cb.conflict){
        // Live quarrel: rounds advance every 2.4s; the retort lands 0.9s into each round.
        const cf=cb.conflict,other=actors.get(cf.other);
        while(cf.round<cf.script.length&&nowMs>=cf.roundAt+2400){cf.round++;cf.roundAt+=2400;}
        if(!other||cf.round>=cf.script.length){cb.conflict=null;if(cb.replyEl)cb.replyEl.hidden=true;continue;}
        const [line,reply]=cf.script[cf.round];
        let el=cb.el;
        if(!el){el=root.document.createElement('div');host.querySelector('#office-actor-hits').appendChild(el);cb.el=el;}
        el.className='office-conversation-bubble argue';
        el.hidden=actor.routine.floor!==visibleFloor;
        if(!el.hidden){const [x,y]=actor.routine.position;el.style.left=x/1536*100+'%';el.style.top=(y-90)/1024*100+'%';if(el.textContent!==line)el.textContent=line;}
        let re=cb.replyEl;
        if(!re){re=root.document.createElement('div');re.className='office-conversation-bubble argue';host.querySelector('#office-actor-hits').appendChild(re);cb.replyEl=re;}
        re.hidden=nowMs-cf.roundAt<900||other.routine.floor!==visibleFloor;
        if(!re.hidden){const [x,y]=other.routine.position;re.style.left=x/1536*100+'%';re.style.top=(y-90)/1024*100+'%';if(re.textContent!==reply)re.textContent=reply;}
        continue;
      }
      // The person being yelled at pauses their own grumbling while engaged.
      if(quarrelOthers.has(ref)||quarrelFloors.has(actor.routine.floor)){if(cb.el)cb.el.hidden=true;continue;}
      if(nowMs>=cb.nextAt){cb.show=Math.random()<.65;cb.text=QUEUE_LINES[Math.floor(Math.random()*QUEUE_LINES.length)];cb.nextAt=nowMs+2600+Math.random()*2200;}
      let el=cb.el;
      if(!el){el=root.document.createElement('div');host.querySelector('#office-actor-hits').appendChild(el);cb.el=el;}
      el.className='office-conversation-bubble queue';
      const taken=spokenFloors.has(actor.routine.floor);
      el.hidden=!cb.show||taken||actor.routine.floor!==visibleFloor;
      if(!el.hidden){spokenFloors.add(actor.routine.floor);const [x,y]=actor.routine.position;el.style.left=x/1536*100+'%';el.style.top=(y-90)/1024*100+'%';if(el.textContent!==cb.text)el.textContent=cb.text;}
    }
    // Rare work mumble bubble (one at a time across the whole company).
    if(workMumble){
      const a=actors.get(workMumble.ref);
      if(a){
        if(!mumbleEl){mumbleEl=root.document.createElement('div');mumbleEl.className='office-conversation-bubble mumble';host.querySelector('#office-actor-hits').appendChild(mumbleEl);}
        mumbleEl.hidden=a.routine.floor!==visibleFloor;
        if(!mumbleEl.hidden){const [x,y]=a.routine.position;mumbleEl.style.left=x/1536*100+'%';mumbleEl.style.top=(y-90)/1024*100+'%';if(mumbleEl.textContent!==workMumble.text)mumbleEl.textContent=workMumble.text;}
      }
    }
    drawEffects();
  }
  function tick(ms,realMs=ms){
    simMs+=ms;
    let arrivalsChanged=false;
    if(Number.isFinite(ms)&&ms>0){for(const effect of effects)effect.age+=ms;effects=effects.filter(effect=>effect.age<2400);}
    if(interactionSession&&!interactionSession.valid(owner.day))cancelInteraction('日期或位置已变化，已结束互动');
    for(const a of actors.values()){
      if(!ready(a))continue;
      const shiftMinute=root.Career.clock(owner).minute;
      if(shiftMinute>=root.Career.departure(owner,a.member.ref)){
        if(a.routine.activity!=='home'){cancelInteraction('准备下班');cancelAllAmbient();a.routine.goHome();}
        if(shiftMinute>=root.Career.LIGHTS_OUT&&a.routine.phase!=='away')a.routine.restOvernight();
        a.routine.tick(ms,realMs);if(a.routine.floor===0&&selected===a.member.ref)following=false;continue;
      }
      if(a.routine.phase==='working'&&root.WorkActivities?.occupied(owner,a.member.ref)&&shiftMinute<root.Career.WORK_END){a.routine.time+=ms;continue;}
      // NPCs take staggered lunch breaks around noon; the player chooses theirs.
      const minute=root.Career?.clock(owner)?.minute,offset=[...a.member.ref].reduce((sum,ch)=>sum+ch.charCodeAt(0),0)%60;
      if(a.member.ref!=='player'&&a.lunchDay!==owner.day&&minute>=720+offset&&minute<=810&&a.routine.phase==='working'){
        const seat=freeDiningSeat();if(seat&&a.routine.eat(seat))a.lunchDay=owner.day;
      }
      a.routine.tick(ms,realMs);
      arrivalsChanged=recordArrival(a)||arrivalsChanged;
    }
    if(arrivalsChanged&&!root.officePreview)root.persistCareer?.();
    if(interactionSession){interactionSession.afterTick(ms);if(interactionSession.done)interactionSession=null;}
    if(root.Career.clock(owner).minute<root.Career.WORK_END){ambientTick(ms);pantryTick();mumbleTick();hallwayTick(ms);}
  }
  function frame(now){
    frameId=0;if(!host?.isConnected||root.state?.page!=='office'){stop();return;}
    if(projection){
      const ms=last?Math.min(100,Math.max(0,now-last)):0;last=now;
      projection.step(ms/1000);if(!projection||!host?.isConnected)return;
      syncProjection();const follow=projection.selection?.();if(follow){selected=follow.ref;following=follow.following;}draw();followScroll();frameId=root.requestAnimationFrame(frame);return;
    }
    // A bad frame (exception, or a follow-floor switch that failed to remount) must never
    // kill the loop: catch the error, then reschedule unless a remount already queued one.
    try{
      if(owner&&attendanceDay!==owner.day)ensure(owner);
      const realMs=last?Math.min(100,Math.max(0,now-last)):0;
      const clock=owner&&root.Career?.clock(owner);
      const modalOpen=!!root.document.querySelector('#modal[open],.message-window[open]');
      const reading=root.OfficeMessages?.isOpen?.()||(!interactionSession&&(root.OfficeSocial?.isOpen?.()||root.OfficeDecor?.isOpen?.()||root.document.querySelector('.office-people-panel')));
      const paidDialogue=false;
      const hold=modalOpen?'modal':paidDialogue?'dialogue':reading?'reading':'';
      if(hold!==lastClockHold){lastClockHold=hold;root.refreshOfficeClock?.();}
      if(!document.hidden&&!modalOpen&&realMs>0){
        // Paid professional sessions retain the old reading pause during migration.
        // Free social exchanges advance with the ordinary clock, without an extra time charge.
        if(paidDialogue&&!clock?.paused&&!root.OfficeMessages?.isOpen?.()){
          interactionSession.afterTick(realMs);
          if(interactionSession.done)interactionSession=null;
        }else if(!clock?.paused&&!reading){
          const before=Math.floor(clock.minute),progress=root.Career?.clockTick(owner,realMs)||{simMs:realMs,ended:false};
          if(progress.morning){ensure(owner);lastClockSave=clock.minute;root.persistCareer?.();}
          if(progress.simMs>0)tick(progress.simMs,realMs);
          if(Math.floor(clock.minute)!==before||progress.ended)root.refreshOfficeClock?.();
          if(clock.minute-lastClockSave>=15||progress.ended){lastClockSave=clock.minute;if(!root.officePreview)root.persistCareer?.();}
          if(progress.ended){
            root.advanceOfficeMorning?.();
          }
        }
      }
      if(root.LeagueMatchdayUI?.tick())return;
      last=now;draw();followScroll();root.RevenueUI?.frame(now);root.WorkActivities?.frame(now);root.EquipmentUI?.frame(now);
      root.LeadershipCallsUI?.tick(now);
      root.OfficeMessages?.tick(now,!clock?.paused&&clock.minute<root.Career.LIGHTS_OUT&&!hold&&!document.hidden);
    }catch(e){const t=Date.now();if(t-frameErrorAt>5000){frameErrorAt=t;console.error('[office] frame error',e);}}
    if(!frameId&&host?.isConnected&&root.state?.page==='office')frameId=root.requestAnimationFrame(frame);
  }
  function mount(c,floor){
    stop(false);ensure(c);visibleFloor=floor;host=root.document.querySelector('.office-page');
    lastClockSave=root.Career?.clock(c).minute||540;lastClockHold='';
    const canvas=host?.querySelector('#office-actor-layer');ctx=canvas?.getContext('2d')||null;if(!ctx)return;
    fitBuffer(canvas);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';statusKey='';syncControls();loadImages();draw();
    if(root.ResizeObserver){canvasObserver=new root.ResizeObserver(()=>{fitBuffer(canvas);draw();});canvasObserver.observe(canvas);}
    frameId=root.requestAnimationFrame(frame);
  }
  function stop(endInteraction=true){if(endInteraction){cancelInteraction('离开办公室，已结束互动');cancelAllAmbient();effects=[];effectNodes.clear();ambientBubbles.clear();}if(frameId)root.cancelAnimationFrame(frameId);canvasObserver?.disconnect();canvasObserver=null;frameId=0;last=0;host=null;ctx=null;if(projection){projection=null;actors.clear();owner=null;}}
  function syncProjection(){
    const entries=projection.entries();actors.clear();for(const a of entries)actors.set(a.member.ref,a);
    const hits=host.querySelector('#office-actor-hits');
    for(const a of entries)if(![...hits.querySelectorAll('[data-ref]')].some(b=>b.dataset.ref===a.member.ref)){
      const b=root.document.createElement('button');b.className='office-player-hit';b.dataset.office='actor-select';b.dataset.ref=a.member.ref;b.hidden=true;hits.append(b);
    }
    loadImages();
  }
  function mountProjection(c,floor,view){
    stop();owner=c;projection=view;visibleFloor=floor;host=root.document.querySelector('.office-page');
    const canvas=host.querySelector('#office-actor-layer');ctx=canvas.getContext('2d');fitBuffer(canvas);syncProjection();draw();
    if(root.ResizeObserver){canvasObserver=new root.ResizeObserver(()=>{fitBuffer(canvas);draw();});canvasObserver.observe(canvas);}
    frameId=root.requestAnimationFrame(frame);
  }
  function resumeWorld(world){
    stop();owner=null;ensure(world.c);
    for(const [ref,r] of world.journeys){const a=actors.get(ref);if(a)a.routine=r;}
  }
  function checkpointJourneys(c){
    const saved=c.office?.routines3d;if(owner!==c||saved?.day!==c.day)return;
    for(const [ref,{routine:r}] of actors){
      const entry=saved.actors[ref];if(!entry||entry.assignment!==r.seatKey)continue;
      delete entry.journey;entry.action='return';entry.work=r.phase==='working'?r.elapsed/1000:0;entry.visits=r.visits;
      if(r.activity==='dining'||r.activity==='commute'&&r.floor===1){
        const j={diningSeatId:r.diningSeat?.id};for(const k of ['floor','position','phase','route','direction','elapsed','time','visits','entryWait','activity','diningHomeFloor'])if(r[k]!==undefined)j[k]=JSON.parse(JSON.stringify(r[k]));entry.journey=j;
      }
    }
  }
  function interaction(){return interactionSession&&!interactionSession.done?interactionSession.snapshot():null;}
  function cancelInteraction(reason){
    const session=interactionSession;if(!session)return;
    session.cancel(reason||(session.state==='approaching'?'已取消会合，不另扣时间':'已结束交流，双方恢复原活动'));
    interactionSession=null;statusKey='';
  }
  function beginInteraction(ref,kind,topic){
    if(interaction())throw Error('请先完成或取消当前互动');
    if(kind==='guide')return root.Project.coach(owner,root.people,Number(ref.replace('talent:','')),topic);
    const player=actors.get('player'),target=actors.get(ref),career=owner,day=career.day;
    const reason=root.OfficeSocial.deepReason(career,root.people,ref,kind,player?.routine.snapshot(),target?.routine.snapshot());
    if(reason)throw Error(reason);
    if(!ready(player)||!ready(target))throw Error('请等待双方人物素材加载完成');
    if(!root.OfficeSocial.topicsFor(career,root.people,ref,kind).some(t=>t.id===topic))throw Error('请选择有效话题');
    const blocked=root.OfficeSocial.actionReason(career,root.people,ref,kind,topic);if(blocked)throw Error(blocked);
    interactionSession=new root.OfficeInteraction.Session({player:player.routine,target:target.routine,ref,kind,day,
      onBegin:()=>{
        if(owner!==career||career.day!==day)throw Error('日期已变化，请重新发起互动');
        const outcome=root.OfficeSocial.complete(career,root.people,ref,kind,topic);
        queueEffects(ref,outcome);
        if(outcome.changed&&!root.officePreview)root.persistCareer?.();
        root.OfficeSocial.notify(ref,outcome);
        // Update the existing AP/pressure header after the current animation frame.
        root.queueMicrotask?.(()=>{if(root.state?.career===career&&root.state?.page==='office')root.render?.();});
        return outcome;
      },onEnd:s=>{if(s.reason)root.toast?.(s.reason);root.OfficeSocial?.refresh();}
    });
    selected='player';following=false;statusKey='';const picker=host?.querySelector('#office-life-person');if(picker)picker.value='player';
    return interaction();
  }
  function action(action,ref=selected){
    // Developer options: batch orders for testing queues, strolls and returns.
    if(action==='dev'){const m=host?.querySelector('#office-dev-menu');if(m)m.hidden=!m.hidden;return;}
    if(action==='dev-lab'){const m=host?.querySelector('#office-dev-menu');if(m)m.hidden=true;root.OfficeBehaviorTest?.toggle();return;}
    if(action?.startsWith('dev-')){
      const menu=host?.querySelector('#office-dev-menu');if(menu)menu.hidden=true;
      let n=0;
      for(const a of actors.values()){
        if(a.routine.paused)continue;
        try{
          if(action==='dev-water'&&a.routine.water())n++;
          else if(action==='dev-eat'){const seat=freeDiningSeat();if(seat&&a.routine.eat(seat))n++;}
          else if(action==='dev-stroll'&&a.routine.stroll())n++;
          else if(action==='dev-return'&&a.routine.returnToDesk())n++;
        }catch{}
      }
      root.toast?.(`指令已发送，${n} 人响应`);statusKey='';draw();return;
    }
    if(interaction()&&(ref==='player'||ref===interactionSession.ref)){root.toast?.('请先结束当前互动');return;}
    cancelAmbientFor(ref); // a direct order interrupts that colleague's small talk
    const a=actors.get(ref);if(!a)return;try{if(action==='water')a.routine.water();else if(action==='eat'){const seat=freeDiningSeat();if(!seat)throw Error('餐厅座位已满，请稍后再试');if(!a.routine.eat(seat))throw Error('请等人物回到工位后再去吃饭');following=true;selected=ref;}else if(['meeting','lounge','printer','reception','mensRoom','womensRoom'].includes(action)){if((action==='mensRoom'&&a.member.person?.gender==='女')||(action==='womensRoom'&&a.member.person?.gender==='男'))throw Error('请选择与人物相符的洗手间');a.routine.visit(action);}if(action==='stroll')a.routine.stroll();if(action==='return')a.routine.returnToDesk();if(action==='pause')a.routine.paused=!a.routine.paused;statusKey='';draw();}catch(e){root.toast?.(e.message);}
  }
  function movePlayerTo(point,floor){
    const player=actors.get('player');
    if(projection||!player||player.routine.floor!==floor||!root.Office.OFFICE_FLOORS.includes(floor)||interaction())return false;
    if(!player.routine.moveTo(point))return false;
    selected='player';following=false;statusKey='';
    const picker=host?.querySelector('#office-life-person');if(picker)picker.value='player';
    draw();return true;
  }
  function previewOnly(){if(!root.officePreview||!owner)throw Error('行为测试仅在办公室 MVP 预览中可用');}
  function previewPrepare(refs){
    previewOnly();cancelInteraction();cancelAllAmbient();
    for(const cb of complaintBubbles.values()){cb.el?.remove();cb.replyEl?.remove();}
    complaintBubbles.clear();pantryQueues.clear();
    for(const ref of refs){
      const a=actors.get(ref);if(!a||!ready(a))throw Error('人物尚未入座或图集仍在加载：'+ref);
      const r=a.routine;r.entryWait=0;r.paused=false;
      if(r.phase!=='working'&&r.phase!=='arriving'&&r.phase!=='returning')r.returnToDesk();
      for(let elapsed=0;elapsed<90000&&r.phase!=='working'&&!r.error;elapsed+=100)r.tick(100);
      if(r.error||r.phase!=='working')throw Error(a.member.name+' 尚未回到工位');
      r.elapsed=0;
    }
    statusKey='';draw();
    return refs.map(ref=>actors.get(ref).routine.snapshot());
  }
  function previewPair(refA,refB,type,scriptIndex=null){
    previewOnly();if(refA===refB||refA==='player'||refB==='player')throw Error('请选择两位不同的 NPC');
    previewPrepare([refA,refB]);
    const a=actors.get(refA),b=actors.get(refB);
    if(a.routine.floor!==b.routine.floor)throw Error('两位 NPC 必须位于同一楼层');
    const scenarios={
      chat:{kind:'chat',lines:AMBIENT_LINES.chat,delta:3},
      guide:{kind:'guide',lines:AMBIENT_LINES.guide,delta:3},
      drink:{kind:'drink',lines:AMBIENT_LINES.drink,delta:3},
      argue:{kind:'argue',cls:'argue',lines:AMBIENT_ARGUE,delta:-5},
      fight:{kind:'argue',cls:AMBIENT_DRAMA.fight.cls,lines:AMBIENT_DRAMA.fight.lines,delta:-20,toast:AMBIENT_DRAMA.fight.toast},
      romance:{kind:'chat',cls:AMBIENT_DRAMA.romance.cls,lines:AMBIENT_DRAMA.romance.lines,delta:10,toast:AMBIENT_DRAMA.romance.toast},
      affair:{kind:'argue',cls:AMBIENT_DRAMA.affair.cls,lines:AMBIENT_DRAMA.affair.lines,delta:-30,toast:AMBIENT_DRAMA.affair.toast},
      hallway:{kind:'chat',lines:HALLWAY_LINES,delta:3,hallway:true,cooldown:30000}
    };
    const config=scenarios[type];if(!config)throw Error('未知的双人行为');
    config.scriptIndex=scriptIndex;
    if(type==='affair'){
      const third=[...actors.values()].find(other=>other!==a&&other!==b&&other.member.ref!=='player'&&other.routine.floor===a.routine.floor);
      config.thirdName=third?.member.name||'同事';
      if(third)config.extra=mentionsThird=>{if(mentionsThird)shiftAffinity(owner,refA,third.member.ref,-15);};
    }
    if(type==='hallway'){
      a.routine.stroll();b.routine.stroll();
      a.routine.tick(2500);b.routine.tick(2500);
    }
    const id=startAmbientSession(a,b,config);
    if(['argue','fight','romance','affair'].includes(type)){
      const rec=pairRec(owner,refA,refB);rec.conflicts++;rec.lastConflictDay=owner.day;savePair(owner,refA,refB,rec);
    }
    statusKey='';draw();return {id,a:refA,b:refB,type,script:scriptIndex===null?'随机':scriptIndex+1,state:'approaching'};
  }
  function previewQueueSetup(refA,refB){
    previewOnly();if(refA===refB||refA==='player'||refB==='player')throw Error('请选择两位不同的 NPC');
    const first=actors.get(refA),second=actors.get(refB);
    if(!first||!second||first.routine.floor!==second.routine.floor)throw Error('两位 NPC 必须位于同一楼层');
    const helpers=[...actors.values()].filter(a=>a.member.ref!=='player'&&a!==first&&a!==second&&a.routine.floor===first.routine.floor&&ready(a)).slice(0,2);
    if(helpers.length<2)throw Error('排队争执至少需要另外两位同楼层 NPC');
    const refs=[helpers[0].member.ref,helpers[1].member.ref,refA,refB];previewPrepare(refs);
    refs.forEach((ref,index)=>{
      const r=actors.get(ref).routine;r.route=[];r.position=[...(index?queueSlot(index):MAP.nearest(W.PANTRY)||W.PANTRY)];
      r.phaseTo(index?'waterQueue':'drinking');if(index===0)r.elapsed=-60000;
    });
    pantryQueues.set(first.routine.floor,refs);
    return refs;
  }
  function previewQueueConflict(refA,refB){
    previewQueueSetup(refA,refB);
    beginQueueConflict(refB,refA);
    statusKey='';draw();return {a:refA,b:refB,type:'queue',state:'talking'};
  }
  function previewQueueComplaint(refA,refB){
    previewQueueSetup(refA,refB);
    complaintBubbles.set(refB,{el:null,replyEl:null,nextAt:simNow()+6000,text:QUEUE_LINES[0],show:true,argueAt:simNow()+60000,conflict:null});
    statusKey='';draw();return {a:refA,b:refB,type:'complaint',state:'talking'};
  }
  function previewMumble(ref){
    previewPrepare([ref]);if(ref==='player')throw Error('工作碎碎念仅适用于 NPC');
    workMumble={ref,text:WORK_MUMBLES[Math.floor(Math.random()*WORK_MUMBLES.length)],until:simNow()+4000};
    mumbleNextAt=simNow()+9000;draw();return workMumble.text;
  }
  function previewCommand(ref,command){
    previewOnly();const a=actors.get(ref);if(!a||!ready(a))throw Error('人物尚未就绪');
    if(command==='pause'){a.routine.paused=!a.routine.paused;draw();return a.routine.paused?'已暂停':'已继续';}
    if(command==='return'){
      cancelAmbientFor(ref);if(!a.routine.returnToDesk())throw Error('人物当前不需要返回工位');
      draw();return '正在回工位';
    }
    previewPrepare([ref]);
    if(command==='commute'){a.routine.beginCommute();selected=ref;following=true;statusKey='';draw();return '从 1F 大门重新播放上班入场';}
    if((command==='mensRoom'&&a.member.person?.gender==='女')||(command==='womensRoom'&&a.member.person?.gender==='男'))throw Error('请选择与人物相符的洗手间');
    const r=a.routine,seat=command==='eat'?freeDiningSeat():null;
    const ok=command==='water'?r.water():command==='eat'&&seat?r.eat(seat):command==='stroll'?r.stroll():['meeting','lounge','printer','reception','mensRoom','womensRoom'].includes(command)?r.visit(command):false;
    if(!ok)throw Error('该行为目前无法开始');draw();return r.snapshot().status;
  }
  function previewPlayerInteraction(ref,kind){
    previewOnly();if(ref==='player')throw Error('请选择一位同事');
    const a=actors.get(ref),config=root.OfficeSocial?.KINDS?.[kind];if(!a||!config)throw Error('人物或互动类型无效');
    if(config.internOnly&&a.member.kind!=='intern')throw Error('这项互动仅适用于实习生，请选择带教成员');
    previewPrepare(['player',ref]);
    const c=owner;c.office.social??={version:1,relationships:{}};c.office.social.relationships??={};
    const record=root.OfficeSocial.relationship(c,ref);record.affection=Math.max(record.affection,config.threshold||0);
    delete record.completedDays[kind];c.office.social.relationships[ref]=record;
    if(config.threshold)a.member.person.socialPreferences={...a.member.person.socialPreferences,[kind]:true};
    if(kind==='guide'&&a.member.person.development)a.member.person.development.guidedDay=null;
    c.ap=Math.max(c.ap||0,10);
    const topics=root.OfficeSocial.topicsFor(c,root.people,ref,kind);
    const topic=topics.find(item=>!root.OfficeSocial.actionReason(c,root.people,ref,kind,item.id));
    if(!topic)throw Error(root.OfficeSocial.actionReason(c,root.people,ref,kind,topics[0]?.id)||'没有可用话题');
    return beginInteraction(ref,kind,topic.id);
  }
  function previewStatus(){
    previewOnly();return {ambient:[...ambientSessions.values()].map(a=>({a:a.a,b:a.b,kind:a.kind,cls:a.cls,hallway:!!a.hallway,state:a.session.state,
      round:a.session.state==='talking'?root.OfficeInteraction.turnAt(a.session.result,a.session.elapsed).round+1:0,
      rounds:a.session.result?.rounds?.length||0})),
      queue:[...complaintBubbles].filter(([,cb])=>cb.conflict).map(([ref,cb])=>({a:ref,b:cb.conflict.other,round:cb.conflict.round})),
      complaints:[...complaintBubbles].filter(([,cb])=>cb.show&&!cb.conflict).map(([ref,cb])=>({ref,text:cb.text})),
      mumble:workMumble?{ref:workMumble.ref,text:workMumble.text}:null,
      player:interaction()};
  }
  function advance(ms,ref='player'){const a=actors.get(ref);if(!a)return;for(let n=0;n<ms;n+=100)a.routine.tick(Math.min(100,ms-n));if(recordArrival(a)&&!root.officePreview)root.persistCareer?.();draw();return a.routine.snapshot();}
  root.OfficeActor={markup,controls,mount,stop,action,select,cancelFollow,supports,ensure,advance,interaction,beginInteraction,cancelInteraction,effects:()=>effects.map(e=>({...e})),ambient:()=>[...ambientSessions.values()].map(amb=>({a:amb.a,b:amb.b,kind:amb.kind,state:amb.session.state})),selection:()=>({ref:selected,following}),snapshot:(ref='player')=>actors.get(ref)?.routine.snapshot(),snapshots:()=>[...actors.values()].map(a=>({ref:a.member.ref,name:a.member.name,source:a.source.src,ready:ready(a),...a.routine.snapshot()})),previewTest:{prepare:previewPrepare,pair:previewPair,queue:previewQueueConflict,complaint:previewQueueComplaint,mumble:previewMumble,command:previewCommand,player:previewPlayerInteraction,status:previewStatus,scripts:()=>({chat:AMBIENT_LINES.chat.length,guide:AMBIENT_LINES.guide.length,drink:AMBIENT_LINES.drink.length,argue:AMBIENT_ARGUE.length,fight:AMBIENT_DRAMA.fight.lines.length,romance:AMBIENT_DRAMA.romance.lines.length,affair:AMBIENT_DRAMA.affair.lines.length,hallway:HALLWAY_LINES.length})},map:MAP};
  root.OfficeAmbientRules={choose:chooseAmbient,settle:settleAmbient,pair:pairRec,shift:shiftAffinity,thaw,temper:(c,m)=>temperOfMember(m,c),lines:AMBIENT_LINES,argue:AMBIENT_ARGUE,drama:AMBIENT_DRAMA,hallway:HALLWAY_LINES,queue:QUEUE_FIGHT,mumbles:WORK_MUMBLES};
  Object.assign(root.OfficeActor,{movePlayerTo,mountProjection,resumeWorld,checkpointJourneys,refreshStyle,entries:()=>[...actors.values()]});
})(window);
