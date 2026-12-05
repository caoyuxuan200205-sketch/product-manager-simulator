const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const dist=path.join(__dirname,'../dist');
function webpInfo(src){
  const b=fs.readFileSync(path.join(dist,src));
  assert.equal(b.toString('ascii',8,12),'WEBP',src);
  switch(b.toString('ascii',12,16)){
    case 'VP8X':return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3),!!(b[20]&16)];
    case 'VP8 ':return [b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383,false];
    case 'VP8L':{
      const bits=b.readUInt32LE(21);
      return [(bits&16383)+1,((bits>>>14)&16383)+1,!!(bits&0x10000000)];
    }
    default:throw Error('Unknown WebP encoding: '+src);
  }
}
function boot(){
  const images=[],nodes=[];let persisted=0;
  const element=()=>({attrs:{},dataset:{},children:[],isConnected:true,hidden:false,classList:{toggle(){}},
    setAttribute(k,v){this.attrs[k]=v;},appendChild(n){this.children.push(n);},after(n){this.next=n;},focus(){},
    querySelector(k){return this.targets?.[k]||null;},
    set innerHTML(value){this.html=value;if(value.includes('<svg')){this.firstElementChild=element();this.firstElementChild.targets=Object.fromEntries([...value.matchAll(/<image (data-decor-[\w-]+)/g)].map(m=>['['+m[1]+']',element()]));}},
    get innerHTML(){return this.html||'';}});
  const ctx={console,Image:class{constructor(){images.push(this);}},document:{createElement(){const el=element();nodes.push(el);return el;}},persistCareer(){persisted++;},toast(){}};
  ctx.window=ctx;vm.createContext(ctx);
  for(const name of ['career','office','office-decor'])vm.runInContext(fs.readFileSync(path.join(dist,name+'.js'),'utf8'),ctx);
  const shell=()=>{const el=element();el.targets={'.office-toolbar':element(),'.office-background':element()};return el;};
  const c={day:1,ap:6,cash:9999,office:{version:2,assignments:{'3:A01':'player'},social:{relationships:{}}}};
  return {ctx,D:ctx.OfficeDecor,c,images,nodes,shell,persisted:()=>persisted};
}
test('旧档和未知/损坏材质只读回退原始地面，其他楼层隔离',()=>{
  const {D}=boot();
  for(const c of [{},{office:null},{office:{decor:'oops'}},{office:{decor:{lobbyFloor:'unknown'}}}]){
    const before=JSON.stringify(c);assert.equal(D.saved(c),'stone');assert.equal(JSON.stringify(c),before);
  }
  assert.equal(D.saved({office:{decor:{lobbyFloor:'oak'}}}),'oak');
  for(const floor of [1,2,4,5])assert.equal(D.saved({office:{decor:{lobbyFloor:'oak'}}},floor),'stone');
});
test('选择材质和取消不修改任何存档数据',()=>{
  const {D,c}=boot(),before=JSON.stringify(c),p=new D.Preview(c,3);
  assert.ok(p.begin());assert.ok(p.select('oak'));assert.equal(p.current,'oak');assert.equal(JSON.stringify(c),before);
  p.cancel();assert.equal(p.current,'stone');assert.equal(p.open,false);assert.equal(JSON.stringify(c),before);
});
test('仅确认写入材质，保留工位、关系、行动力和现金',()=>{
  const {D,c}=boot(),p=new D.Preview(c,3),before=JSON.stringify(c);
  p.begin();p.select('terrazzo');assert.ok(p.confirm());assert.equal(D.saved(c),'terrazzo');assert.equal(p.open,false);
  const copy=JSON.parse(JSON.stringify(c));delete copy.office.decor;assert.equal(JSON.stringify(copy),before);
  assert.equal(p.confirm(),false);
});
test('恢复原样也须确认；取消恢复上次确认材质',()=>{
  const {D,c}=boot(),p=new D.Preview(c,3);p.begin();p.select('oak');p.confirm();
  p.begin();p.select('stone');p.cancel();assert.equal(p.current,'oak');
  p.begin();p.select('stone');p.confirm();assert.equal(D.saved(c),'stone');
});
test('无效选择和未开放楼层不能写入',()=>{
  const {D,c}=boot(),before=JSON.stringify(c),p=new D.Preview(c,2);
  assert.equal(p.begin(),false);assert.equal(p.select('oak'),false);assert.equal(p.confirm(),false);
  const q=new D.Preview(c,3);q.begin();assert.equal(q.select('../oops'),false);assert.equal(q.current,'stone');
  assert.equal(JSON.stringify(c),before);
});
test('真实 Career.save/load 往返与 Office.ensure 保留已确认装修',()=>{
  const {D,ctx}=boot(),people=[{id:0,name:'测试',portraitId:1,skills:[],state:'待面试'}],c=ctx.Career.init(people);
  ctx.Office.ensure(c,people);const p=new D.Preview(c,3);p.begin();p.select('oak');p.confirm();
  const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
  ctx.Career.save(storage,1,{career:c},people);const restored=ctx.Career.load(storage,1);
  ctx.Office.ensure(restored.state.career,restored.people);assert.equal(D.saved(restored.state.career),'oak');
  // Autosaving while previewing must serialize only the previously confirmed choice.
  p.begin();p.select('terrazzo');ctx.Career.save(storage,1,{career:c},people);
  assert.equal(D.saved(ctx.Career.load(storage,1).state.career),'oak');
});
test('UI 材质加载完成前不能确认，完成后只保存一次',()=>{
  const {D,c,images,shell,persisted}=boot();D.mount(c,3,shell());D.action('open');D.action('select',{material:'oak'});
  D.action('confirm');assert.equal(D.saved(c),'stone');assert.equal(persisted(),0);
  images[0].onload();D.action('confirm');D.action('confirm');assert.equal(D.saved(c),'oak');assert.equal(persisted(),1);
});
test('快速切换的旧图片回调不覆盖当前预览',()=>{
  const {D,c,images,shell}=boot(),host=shell();D.mount(c,3,host);D.action('open');
  D.action('select',{material:'oak'});D.action('select',{material:'terrazzo'});images[0].onload();D.action('confirm');assert.equal(D.saved(c),'stone');
  images[1].onload();D.action('confirm');assert.equal(D.saved(c),'terrazzo');
  const image=host.targets['.office-background'].next.targets['[data-decor-image]'];assert.match(image.attrs.href,/terrazzo/);
});
test('加载失败可重试，恢复原样可立即确认',()=>{
  const {D,c,images,shell}=boot(),host=shell();D.mount(c,3,host);D.action('open');D.action('select',{material:'oak'});
  images[0].onerror();D.action('confirm');assert.equal(D.saved(c),'stone');assert.match(host.children[0].innerHTML,/加载失败/);
  D.action('select',{material:'oak'});images[1].onload();D.action('confirm');assert.equal(D.saved(c),'oak');
  D.action('open');D.action('select',{material:'terrazzo'});images[2].onerror();D.action('reset');D.action('confirm');assert.equal(D.saved(c),'stone');
});
test('取消预览后迟到的图片不改变地面',()=>{
  const {D,c,images,shell}=boot(),host=shell();D.mount(c,3,host);D.action('open');D.action('select',{material:'oak'});D.close();images[0].onload();
  assert.equal(D.saved(c),'stone');assert.equal(D.isOpen(),false);
  assert.equal(host.targets['.office-background'].next.targets['[data-decor-image]'].attrs.visibility,'hidden');
});
test('同楼层重绘保留草稿；切楼、退出、换档丢弃未确认草稿',()=>{
  const {D,c,images,shell}=boot();D.mount(c,3,shell());D.action('open');D.action('select',{material:'oak'});images[0].onload();
  D.mount(c,3,shell());assert.equal(D.isOpen(),true);D.action('confirm');assert.equal(D.saved(c),'oak');
  D.action('open');D.action('select',{material:'stone'});D.mount(c,2,shell());assert.equal(D.isOpen(),false);D.action('open');assert.equal(D.isOpen(),false);
  D.mount(c,3,shell());D.action('open');D.action('select',{material:'stone'});D.unmount();D.mount(c,3,shell());assert.equal(D.isOpen(),false);assert.equal(D.saved(c),'oak');
  D.action('open');D.action('select',{material:'stone'});const other={};D.mount(other,3,shell());assert.equal(D.isOpen(),false);assert.equal(D.saved(other),'stone');assert.equal(D.saved(c),'oak');
});
test('跨楼或离页后图像回调被丢弃，非3F没有材质图层',()=>{
  const {D,c,images,shell}=boot();D.mount(c,3,shell());D.action('open');D.action('select',{material:'oak'});
  const host=shell();D.mount(c,2,host);images[0].onload();D.action('confirm');assert.equal(D.saved(c),'stone');
  assert.equal(host.targets['.office-background'].next,undefined);assert.equal(host.targets['.office-toolbar'].children.length,0);
  D.unmount();images[0].onerror();assert.equal(D.isOpen(),false);
});
test('两个入口都加载装修样式与脚本，保持 UI/退出生命周期接线',()=>{
  const manifest=JSON.parse(fs.readFileSync(path.join(dist,'game-entry.json'),'utf8'));
  const preview=fs.readFileSync(path.join(dist,'office-mvp.html'),'utf8');
  for(const entries of [[...manifest.styles,...manifest.scripts],Array.from(preview.matchAll(/(?:src|href)="([^"]+)"/g),m=>m[1])]){
    const files=entries.map(src=>src.split('?')[0]);
    for(const name of ['office-decor.js','office-decor.css','office-ui.js','app.js'])
      assert.equal(files.filter(file=>file===name).length,1,name);
    assert.ok(files.indexOf('office-decor.js')<files.indexOf('office-ui.js'));
  }
  const ui=fs.readFileSync(path.join(dist,'office-ui.js'),'utf8');assert.match(ui,/OfficeDecor\?\.mount/);assert.match(ui,/OfficeDecor\?\.action/);assert.match(ui,/OfficeDecor.close\(true\)/);
  assert.match(fs.readFileSync(path.join(dist,'app.js'),'utf8'),/OfficeDecor\?\.unmount/);
});
test('正式纹理尺寸与原背景一致，遮罩限制在电梯厅原图坐标范围',()=>{
  const {D}=boot();
  const paths=new Set([...D.MATERIALS,...D.CARPETS,...D.DESK_STYLES,{src:D.DESK_ATLAS}].flatMap(m=>[m.src,m.atlas]).filter(Boolean));
  for(const src of paths){
    assert.deepEqual(webpInfo(src).slice(0,2),[1536,1024]);
    assert.deepEqual(webpInfo('assets/office/pixel/'+path.basename(src)),[1536,1024,true]);
  }
  const points=[...D.FLOOR_PATH.matchAll(/(\d+),(\d+)/g)].map(m=>[+m[1],+m[2]]);
  assert.ok(points.length>5);for(const [x,y]of points){assert.ok(x>=570&&x<=975);assert.ok(y>=150&&y<=245);}
});

test('办公桌独立存档，旧档默认原桌，不接受地板材质或无效分类',()=>{
  const {D,c}=boot(),p=new D.Preview(c,3,'desk'),before=JSON.stringify(c);
  assert.equal(p.current,'standard');p.begin();assert.equal(p.select('oak'),false);assert.equal(p.select('stone'),false);assert.equal(p.select('walnut'),true);
  assert.equal(JSON.stringify(c),before);p.confirm();assert.equal(D.saved(c,3,'desk'),'walnut');assert.equal(D.saved(c),'stone');
  for(const f of [1,2,4,5]){assert.equal(D.saved(c,f,'desk'),'standard');assert.equal(new D.Preview(c,f,'desk').begin(),false);}
  assert.throws(()=>new D.Preview(c,3,'__proto__'),/无效/);
});
test('同时换桌换地板必须等待所有素材，切换分类保留预览',()=>{
  const {D,c,images,shell,persisted}=boot(),host=shell();D.mount(c,3,host);D.action('open');
  D.action('select',{material:'oak'});images[0].onload();
  D.action('category',{category:'desk'});D.action('select',{material:'walnut'});D.action('category',{category:'floor'});
  D.action('confirm');assert.equal(D.saved(c),'stone');assert.equal(D.saved(c,3,'desk'),'standard');assert.equal(persisted(),0);
  images[1].onload();D.action('confirm');assert.equal(D.saved(c),'oak');assert.equal(D.saved(c,3,'desk'),'walnut');assert.equal(persisted(),1);
  const targets=host.targets['.office-background'].next.targets;
  assert.match(targets['[data-decor-image]'].attrs.href,/lobby-oak/);assert.match(targets['[data-decor-desk-image]'].attrs.href,/desks-walnut-transparent-v2/);
  assert.equal(targets['[data-decor-image]'].attrs.visibility,'visible');assert.equal(targets['[data-decor-desk-image]'].attrs.visibility,'visible');
});
test('恢复桌子原样不恢复地板，取消能撤回两项预览',()=>{
  const {D,c,images,shell}=boot();c.office.decor={lobbyFloor:'oak',deskPodD:'walnut',future:'preserve'};
  D.mount(c,3,shell());images[0].onload();images[1].onload();D.action('open');D.action('category',{category:'desk'});D.action('reset');
  D.action('category',{category:'floor'});D.action('reset');D.action('cancel');assert.equal(D.saved(c),'oak');assert.equal(D.saved(c,3,'desk'),'walnut');
  D.action('open');D.action('category',{category:'desk'});D.action('reset');D.action('confirm');
  assert.equal(D.saved(c),'oak');assert.equal(D.saved(c,3,'desk'),'standard');assert.equal(c.office.decor.future,'preserve');
});
test('桌子图片失败时不能从地板页绕过确认，重试后可一起应用',()=>{
  const {D,c,images,shell,persisted}=boot(),host=shell();D.mount(c,3,host);D.action('open');D.action('category',{category:'desk'});D.action('select',{material:'walnut'});images[0].onerror();
  D.action('category',{category:'floor'});D.action('confirm');assert.equal(persisted(),0);assert.match(host.children[0].innerHTML,/D 区办公桌：款式加载失败/);
  D.action('category',{category:'desk'});D.action('select',{material:'walnut'});images[1].onload();D.action('confirm');assert.equal(D.saved(c,3,'desk'),'walnut');
});
test('取消、离开页面与换楼层使迟到桌子回调失效',()=>{
  for(const exit of ['cancel','unmount','floor']){
    const {D,c,images,shell}=boot(),host=shell();D.mount(c,3,host);D.action('open');D.action('category',{category:'desk'});D.action('select',{material:'walnut'});
    if(exit==='cancel')D.close();else if(exit==='unmount')D.unmount();else D.mount(c,2,shell());
    images[0].onload();D.action('confirm');assert.equal(D.saved(c,3,'desk'),'standard');assert.equal(D.isOpen(),false);
    D.mount(c,3,shell());assert.equal(host.targets['.office-background'].next.targets['[data-decor-desk-image]'].attrs.visibility,'hidden');
  }
});
test('桌子真实存档往返保留两项选择及工位，不消耗现金和行动力',()=>{
  const {D,ctx}=boot(),people=[{id:0,name:'测试',portraitId:1,skills:[],state:'待面试'}],c=ctx.Career.init(people);
  ctx.Office.assign(c,people,3,'D01','player');const before={ap:c.ap,cash:c.cash,seats:JSON.stringify(c.office.assignments)};
  for(const [key,id]of [['floor','terrazzo'],['desk','walnut']]){const p=new D.Preview(c,3,key);p.begin();p.select(id);p.confirm();}
  const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};ctx.Career.save(storage,1,{career:c},people);
  const restored=ctx.Career.load(storage,1);ctx.Office.ensure(restored.state.career,restored.people);
  assert.equal(D.saved(restored.state.career),'terrazzo');assert.equal(D.saved(restored.state.career,3,'desk'),'walnut');
  assert.equal(restored.state.career.ap,before.ap);assert.equal(restored.state.career.cash,before.cash);assert.equal(JSON.stringify(restored.state.career.office.assignments),before.seats);
});
test('办公桌遮罩包围 D 四人工位及柜体，不覆盖其他工位和电梯厅',()=>{
  const {D,ctx}=boot();const polygon=[...D.DESK_PATH.matchAll(/(\d+),(\d+)/g)].map(m=>[+m[1],+m[2]]);
  function inside(x,y){let yes=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const [a,b]=polygon[i],[c,d]=polygon[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)yes=!yes;
  }return yes;}
  for(const seat of ctx.Office.DESKS)assert.equal(inside(seat.x*15.36,seat.y*10.24),seat.zone==='D',seat.id);
  assert.ok(inside(732,635),'front cabinet bottom must not be clipped');assert.equal(inside(800,200),false);
});

test('七个桌组均能单独保存和恢复，桌组之间以及地板不互相覆盖',()=>{
  const {D,c}=boot();c.office.decor={lobbyFloor:'oak',future:'keep'};
  for(const {id}of D.PODS){const p=new D.Preview(c,3,'desk',id);p.begin();p.select('walnut');p.confirm();assert.equal(D.saved(c,3,'desk',id),'walnut');}
  for(const {id}of D.PODS){const p=new D.Preview(c,3,'desk',id);p.begin();p.select('standard');p.confirm();assert.equal(D.saved(c,3,'desk',id),'standard');}
  assert.equal(D.saved(c),'oak');assert.equal(c.office.decor.future,'keep');
  assert.throws(()=>new D.Preview(c,3,'desk','__proto__'),/无效/);assert.throws(()=>new D.Preview(c,3,'desk','H'),/无效/);
});
test('旧版 D 桌存档无损兼容，新版显式原样覆盖旧款式，不影响其他组',()=>{
  const {D,c}=boot();c.office.decor={deskPodD:'walnut'};const before=JSON.stringify(c);
  assert.equal(D.saved(c,3,'desk','D'),'walnut');assert.equal(D.saved(c,3,'desk','A'),'standard');assert.equal(JSON.stringify(c),before);
  const p=new D.Preview(c,3,'desk','D');p.begin();p.select('standard');p.confirm();assert.equal(D.saved(c,3,'desk','D'),'standard');
  assert.equal(c.office.decor.deskPodD,'walnut');assert.equal(c.office.decor.desks.D,'standard');
  c.office.decor.desks.A='invalid';assert.equal(D.saved(c,3,'desk','A'),'standard');
});
test('地图与面板都提供 A–G 点选，点击桌组不安排工位也不退出装修',()=>{
  const {D,c,ctx,shell}=boot(),host=shell();ctx.state={career:c};ctx.people=[];
  ctx.document.querySelector=()=>host;vm.runInContext(fs.readFileSync(path.join(dist,'office-ui.js'),'utf8'),ctx);
  const before=JSON.stringify(c.office.assignments);D.mount(c,3,host);ctx.OfficeUI.action('decor-open');
  const picker=host.targets['.office-background'].next.next;
  for(const {id}of D.PODS){
    ctx.OfficeUI.action('decor-pod',{pod:id});assert.ok(D.isOpen());
    assert.match(picker.innerHTML,new RegExp('data-pod="'+id+'"'));assert.match(host.children[0].innerHTML,new RegExp('正在编辑：'+id+'01'));
  }
  assert.equal(JSON.stringify(c.office.assignments),before);D.close();assert.equal(picker.hidden,true);
});
test('选 A 再选 G 保留各自草稿，确认时只替换这两组，不使用 D 贴图平移',()=>{
  const {D,c,images,shell}=boot(),host=shell();D.mount(c,3,host);D.action('open');D.action('pod',{pod:'A'});D.action('select',{material:'walnut'});images[0].onload();
  D.action('pod',{pod:'G'});D.action('select',{material:'walnut'});D.action('confirm');
  const targets=host.targets['.office-background'].next.targets;
  for(const {id}of D.PODS){
    const changed=['A','G'].includes(id);assert.equal(D.saved(c,3,'desk',id),changed?'walnut':'standard');
    const node=targets[id==='D'?'[data-decor-desk-image]':`[data-decor-desk-${id.toLowerCase()}]`];assert.equal(node.attrs.visibility,changed?'visible':'hidden');
    if(changed)assert.equal(node.attrs.href,D.DESK_ATLAS);
  }
});
test('全部换桌共享透明图集，只加载一次且只保存一次',()=>{
  const {D,c,images,shell,persisted}=boot();D.mount(c,3,shell());D.action('open');D.action('pod',{pod:'D'});D.action('select',{material:'walnut'});images[0].onload();
  D.action('apply-all');assert.equal(images.length,1,'all seven pods reuse the loaded transparent atlas');assert.equal(images[0].src,D.DESK_ATLAS);
  D.action('confirm');D.action('confirm');assert.equal(persisted(),1);
  for(const {id}of D.PODS)assert.equal(D.saved(c,3,'desk',id),'walnut');
});
test('未确认多组草稿可全部取消，单组恢复不会恢复其他桌组',()=>{
  const {D,c,images,shell}=boot();D.mount(c,3,shell());D.action('open');D.action('pod',{pod:'A'});D.action('select',{material:'walnut'});images[0].onload();D.action('apply-all');D.action('cancel');
  for(const {id}of D.PODS)assert.equal(D.saved(c,3,'desk',id),'standard');
  D.action('open');D.action('select',{material:'walnut'});D.action('apply-all');D.action('confirm');
  D.action('open');D.action('pod',{pod:'C'});D.action('reset');D.action('confirm');
  for(const {id}of D.PODS)assert.equal(D.saved(c,3,'desk',id),id==='C'?'standard':'walnut');
});
test('共享图集失败不允许确认，重试恢复所有相关组，取消后的旧回调不污染',()=>{
  const {D,c,images,shell,persisted}=boot();D.mount(c,3,shell());D.action('open');D.action('pod',{pod:'A'});D.action('select',{material:'walnut'});images[0].onerror();D.action('pod',{pod:'G'});D.action('select',{material:'walnut'});
  images[1].onerror();D.action('confirm');assert.equal(persisted(),0);
  D.action('select',{material:'walnut'});images[2].onload();D.action('confirm');assert.equal(D.saved(c,3,'desk','A'),'walnut');assert.equal(D.saved(c,3,'desk','G'),'walnut');
  D.action('open');D.action('pod',{pod:'D'});D.action('select',{material:'nordic'});D.unmount();images[3].onload();D.mount(c,3,shell());D.action('confirm');assert.equal(D.saved(c,3,'desk','D'),'standard');
});
test('七组遮罩各自仅包含自己的四个座位，保留前侧柜体底部',()=>{
  const {D,ctx}=boot();
  const bottoms={A:[639,515],B:[930,518],C:[425,624],D:[732,635],E:[1048,641],F:[541,745],G:[853,755]};
  for(const pod of D.PODS){
    const points=[...pod.path.matchAll(/(\d+),(\d+)/g)].map(m=>[+m[1],+m[2]]);
    const inside=(x,y)=>{let yes=false;for(let i=0,j=points.length-1;i<points.length;j=i++){
      const [a,b]=points[i],[c,d]=points[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)yes=!yes;
    }return yes;};
    for(const seat of ctx.Office.DESKS)assert.equal(inside(seat.x*15.36,seat.y*10.24),seat.zone===pod.id,`${pod.id} mask / ${seat.id}`);
    assert.ok(inside(...bottoms[pod.id]),pod.id+' cabinet');assert.equal(inside(800,200),false);
  }
});
test('多个桌组真实存档往返，1F/2F/4F/5F 和工位安排保持不变',()=>{
  const {D,ctx}=boot(),people=[{id:0,name:'测试',portraitId:1,skills:[],state:'待面试'}],c=ctx.Career.init(people);
  ctx.Office.assign(c,people,3,'A01','player');
  for(const id of ['A','C','E','G']){const p=new D.Preview(c,3,'desk',id);p.begin();p.select('walnut');p.confirm();}
  const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};ctx.Career.save(storage,1,{career:c},people);
  const restored=ctx.Career.load(storage,1);ctx.Office.ensure(restored.state.career,restored.people);
  for(const {id}of D.PODS){assert.equal(D.saved(restored.state.career,3,'desk',id),['A','C','E','G'].includes(id)?'walnut':'standard');for(const f of [1,2,4,5])assert.equal(D.saved(restored.state.career,f,'desk',id),'standard');}
  assert.equal(ctx.Office.locate(restored.state.career,'player'),'3:A01');
});

test('桌椅款式扩展为五套，名称、简称和图集都完整',()=>{
  const {D}=boot(),expected={standard:'原始',walnut:'臻木',nordic:'奶油',tech:'黑银',taupe:'暖灰'};
  assert.deepEqual([...D.DESK_STYLES].map(s=>s.id),Object.keys(expected));
  for(const style of D.DESK_STYLES){assert.equal(style.short,expected[style.id]);assert.match(style.name,/桌椅/);assert.ok(style.detail.length>5);if(style.id!=='standard')assert.ok(D.source(style.id,'desk','A'));}
  for(const id of ['walnut','nordic','tech','taupe']){assert.match(D.source(id,'desk','A'),/transparent-v2/);assert.equal(D.source(id,'desk','D'),D.source(id,'desk','A'),'all replacement styles use one transparent atlas for every pod');}
});
test('不同桌组可混用五套桌椅并完整存档',()=>{
  const {D,c,ctx}=boot(),styles=['standard','walnut','nordic','tech','taupe','nordic','tech'];
  D.PODS.forEach((pod,i)=>{const p=new D.Preview(c,3,'desk',pod.id);p.begin();p.select(styles[i]);p.confirm();});
  D.PODS.forEach((pod,i)=>assert.equal(D.saved(c,3,'desk',pod.id),styles[i]));
  const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},people=[{id:0,name:'测试',portraitId:1,skills:[],state:'待面试'}];
  c.order=[0];ctx.Career.save(storage,1,{career:c},people);const restored=ctx.Career.load(storage,1).state.career;
  D.PODS.forEach((pod,i)=>assert.equal(D.saved(restored,3,'desk',pod.id),styles[i]));
});
test('面板展示新增桌椅，三种新图集可同时加载后一次确认',()=>{
  const {D,c,images,shell,persisted}=boot(),host=shell();D.mount(c,3,host);D.action('open');D.action('pod',{pod:'A'});
  assert.match(host.children[0].innerHTML,/北欧奶油桌椅/);assert.match(host.children[0].innerHTML,/曜石科技桌椅/);assert.match(host.children[0].innerHTML,/暖灰行政桌椅/);
  for(const [pod,style]of [['A','nordic'],['B','tech'],['C','taupe']]){D.action('pod',{pod});D.action('select',{material:style});}
  assert.equal(images.length,3);assert.deepEqual(images.map(i=>i.src),['assets/office/decor/desks-nordic-cream-transparent-v2.webp','assets/office/decor/desks-obsidian-tech-transparent-v2.webp','assets/office/decor/desks-warm-taupe-transparent-v2.webp']);
  D.action('confirm');assert.equal(persisted(),0);images.forEach(i=>i.onload());D.action('confirm');assert.equal(persisted(),1);
  assert.equal(D.saved(c,3,'desk','A'),'nordic');assert.equal(D.saved(c,3,'desk','B'),'tech');assert.equal(D.saved(c,3,'desk','C'),'taupe');
});
test('全部应用支持任一新增风格，单组恢复不影响其他风格',()=>{
  const {D,c,images,shell}=boot();D.mount(c,3,shell());D.action('open');D.action('pod',{pod:'E'});D.action('select',{material:'tech'});D.action('apply-all');
  assert.equal(images.length,1);images[0].onload();D.action('confirm');for(const pod of D.PODS)assert.equal(D.saved(c,3,'desk',pod.id),'tech');
  D.action('open');D.action('pod',{pod:'B'});D.action('select',{material:'nordic'});images[1].onload();D.action('pod',{pod:'F'});D.action('select',{material:'taupe'});images[2].onload();D.action('confirm');
  for(const pod of D.PODS)assert.equal(D.saved(c,3,'desk',pod.id),pod.id==='B'?'nordic':pod.id==='F'?'taupe':'tech');
  D.action('open');D.action('pod',{pod:'B'});D.action('reset');D.action('confirm');assert.equal(D.saved(c,3,'desk','B'),'standard');assert.equal(D.saved(c,3,'desk','F'),'taupe');
});

test('主要工作区提供原样与三套办公室地毯，不混入硬质地面',()=>{
  const {D}=boot();assert.deepEqual([...D.CARPETS].map(s=>s.id),['office-gray','warm-greige','charcoal-module','bluegray-herringbone']);
  for(const carpet of D.CARPETS){assert.match(carpet.name,/毯/);assert.match(carpet.detail,/低绒/);assert.doesNotMatch(carpet.name+carpet.detail,/大理石|瓷砖|木地板|水磨石/);}
  assert.equal(D.CATEGORIES.carpet.key,'workspaceCarpet');assert.equal(D.CATEGORIES.carpet.original,'office-gray');
});
test('工作区地毯与电梯厅、桌组独立预览和存档',()=>{
  const {D,c}=boot();c.office.decor={lobbyFloor:'oak',desks:{A:'tech'},future:'keep'};
  const p=new D.Preview(c,3,'carpet');assert.equal(p.current,'office-gray');p.begin();p.select('charcoal-module');p.confirm();
  assert.equal(D.saved(c,3,'carpet'),'charcoal-module');assert.equal(D.saved(c),'oak');assert.equal(D.saved(c,3,'desk','A'),'tech');assert.equal(c.office.decor.future,'keep');
  for(const floor of [1,2,4,5])assert.equal(D.saved(c,floor,'carpet'),'office-gray');
  const before=JSON.stringify(c);p.begin();p.select('bluegray-herringbone');p.cancel();assert.equal(JSON.stringify(c),before);assert.equal(p.current,'charcoal-module');
});
test('地毯素材加载后可和其他装修一次确认，图层位于电梯厅与桌椅之下',()=>{
  const {D,c,images,shell,persisted}=boot(),host=shell();D.mount(c,3,host);D.action('open');D.action('category',{category:'carpet'});
  assert.match(host.children[0].innerHTML,/暖灰细纹地毯/);assert.match(host.children[0].innerHTML,/深灰模块地毯/);assert.match(host.children[0].innerHTML,/灰蓝人字地毯/);
  D.action('select',{material:'warm-greige'});D.action('confirm');assert.equal(persisted(),0);images[0].onload();D.action('confirm');
  assert.equal(persisted(),1);assert.equal(D.saved(c,3,'carpet'),'warm-greige');
  const targets=host.targets['.office-background'].next.targets,order=Object.keys(targets);assert.ok(order.indexOf('[data-decor-carpet-image]')<order.indexOf('[data-decor-image]'));assert.ok(order.indexOf('[data-decor-image]')<order.indexOf('[data-decor-desk-image]'));
  const target=targets['[data-decor-carpet-image]'];assert.equal(target.attrs.visibility,'visible');assert.match(target.attrs.href,/workspace-carpet-warm-greige/);
});
test('旧版整图地毯避开新版洗手间通道，所有款式共用遮罩',()=>{
  const {D,c,nodes,shell}=boot();D.mount(c,3,shell());
  const svg=nodes.find(node=>node.innerHTML?.includes('class="office-decor-floor"'))?.innerHTML;
  assert.ok(svg);
  assert.match(svg,/id="office-carpet-passage-mask"/);
  assert.match(svg,/mask="url\(#office-carpet-passage-mask\)"/);
  assert.ok(svg.includes(D.CARPET_PASSAGE_PATH));
  assert.deepEqual([...D.CARPETS].filter(choice=>choice.src).map(choice=>choice.id),['warm-greige','charcoal-module','bluegray-herringbone']);
});
test('工作区地毯真实存档往返且恢复原样不影响其他装修',()=>{
  const {D,ctx}=boot(),people=[{id:0,name:'测试',portraitId:1,skills:[],state:'待面试'}],c=ctx.Career.init(people);ctx.Office.ensure(c,people);
  for(const [category,id,pod]of [['floor','terrazzo'],['carpet','bluegray-herringbone'],['desk','taupe','G']]){const p=new D.Preview(c,3,category,pod);p.begin();p.select(id);p.confirm();}
  const data=new Map(),storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};ctx.Career.save(storage,1,{career:c},people);const restored=ctx.Career.load(storage,1).state.career;
  assert.equal(D.saved(restored,3,'carpet'),'bluegray-herringbone');assert.equal(D.saved(restored),'terrazzo');assert.equal(D.saved(restored,3,'desk','G'),'taupe');
  const p=new D.Preview(restored,3,'carpet');p.begin();p.select('office-gray');p.confirm();assert.equal(D.saved(restored,3,'carpet'),'office-gray');assert.equal(D.saved(restored),'terrazzo');assert.equal(D.saved(restored,3,'desk','G'),'taupe');
});
test('四套替换桌椅均使用带 Alpha 的透明图层',()=>{
  const {D}=boot();for(const id of ['walnut','nordic','tech','taupe']){const src=D.source(id,'desk','D');
    assert.match(src,/transparent-v2/);assert.deepEqual(webpInfo(src),[1536,1024,true]);}
});
