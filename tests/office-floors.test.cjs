const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dist=path.join(__dirname,'../dist');

function boot(){
  const c={player:{name:'陈默'},company:{name:'星云集团'}};
  const ctx={console,state:{career:c},people:[],document:{getElementById:()=>null},render(){this.html=this.OfficeUI.page();}};
  ctx.window=ctx;vm.createContext(ctx);
  for(const file of ['office.js','office-ui.js'])vm.runInContext(fs.readFileSync(path.join(dist,file),'utf8'),ctx);
  return ctx;
}

test('1F 大堂、2F 餐厅没有办公工位；原办公布局位于 3–5F',()=>{
  const ctx=boot();let html=ctx.OfficeUI.page();
  assert.match(html,/office-floor-1f-lobby-v1\.png/);assert.match(html,/大堂 · 门厅/);
  assert.doesNotMatch(html,/data-office="seat"/);
  assert.equal((html.match(/data-office="floor"/g)||[]).length,5);
  ctx.OfficeUI.action('floor',{floor:'2'});html=ctx.html;
  assert.match(html,/office-floor-2f-restaurant-v1\.png/);assert.match(html,/员工餐厅/);
  assert.doesNotMatch(html,/data-office="seat"/);
  ctx.OfficeUI.action('floor',{floor:'3'});html=ctx.html;
  assert.match(html,/office-floor-v6-passage-clean\.png/);
  assert.equal((html.match(/data-office="seat"/g)||[]).length,28);
  for(const floor of [4,5]){ctx.OfficeUI.action('floor',{floor:String(floor)});assert.match(ctx.html,/office-floor-v6-passage-clean\.png/);}
});

test('新楼层底图与旧办公底图同为 1536×1024，保持核心位置坐标系',()=>{
  for(const info of Object.values(boot().Office.FLOOR_INFO)){
    const data=fs.readFileSync(path.join(dist,info.art));
    assert.equal(data.subarray(1,4).toString(),'PNG');
    assert.equal(data.readUInt32BE(16),1536);
    assert.equal(data.readUInt32BE(20),1024);
  }
});
