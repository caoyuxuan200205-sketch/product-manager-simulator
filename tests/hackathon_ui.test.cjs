const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function boot(){const timers=new Map(),listeners={},messages=[],holder={outerHTML:'',closest:()=>null};let seq=0,saves=0;const ctx={console,setTimeout:fn=>{const id=++seq;timers.set(id,fn);return id;},clearTimeout:id=>timers.delete(id),document:{hidden:false,addEventListener:(k,fn)=>listeners[k]=fn,getElementById:()=>holder,querySelector:()=>null,querySelectorAll:()=>[]},state:{page:'tactics',career:{day:1,ap:6,cash:1000,player:{name:'测试经理'},company:{name:'向光科技'}}},people:[{id:0,name:'林舟',state:'已入职',archetype:{realAbilities:{product:85,ai:88,data:82,execution:88}}},{id:1,name:'许宁',state:'已入职',archetype:{realAbilities:{product:80,ai:78,data:86,execution:83}}}],toast:s=>messages.push(s),persistCareer:()=>saves++};ctx.window=ctx;vm.createContext(ctx);for(const file of ['hackathon.js','hackathon-hub.js','hackathon-ui.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../dist',file),'utf8'),ctx);ctx.render=()=>holder.outerHTML=ctx.HackathonUI.tacticsPage();return {ctx,timers,listeners,messages,holder,saves:()=>saves,flush(){const [id,fn]=timers.entries().next().value||[];if(fn){timers.delete(id);fn();}},action(a,d={}){ctx.HackathonUI.handleAction('hack-'+a,d);}};}
test('战术页不重复显示赛事导航，赛事首页仍保留导航',()=>{const x=boot();assert.doesNotMatch(x.ctx.HackathonUI.tacticsPage(),/hh-hub-tabs/);assert.match(x.ctx.HackathonUI.page(),/hh-hub-tabs/);});
test('详情按钮只让姓名区域伸展，头像保持固定宽高',()=>{
  const css=fs.readFileSync(path.join(__dirname,'../dist/hackathon.css'),'utf8');
  assert.match(css,/\.hh-person-detail>\.hh-portrait\{flex-grow:0!important;flex-shrink:0!important\}/);
  assert.match(css,/\.hh-slot-person \.hh-person-detail>span:not\(\.hh-portrait\)\{flex:1;min-width:0\}/);
  assert.doesNotMatch(css,/\.hh-slot-person \.hh-person-detail>span\{flex:1/);
});
test('名单显示五岗适配，并可从头像姓名进入本人或员工详情',()=>{
  const x=boot(),html=x.ctx.HackathonUI.tacticsPage();
  for(const role of ['路演','产品策划','用户研究','竞品调研','技术开发'])assert.match(html,new RegExp(role));
  assert.equal((html.match(/class="hh-roster-attrs"/g)||[]).length,3);
  assert.match(html,/data-action="open-intern-fullscreen" data-id="player_manager"/);
  assert.match(html,/data-action="open-intern-fullscreen" data-id="0"/);
  assert.match(html,/岗位适配如何计算/);
  const before=x.ctx.Hackathon.draft(x.ctx.state.career,x.ctx.people).assignments.dev;
  const other=['player','0','1'].find(id=>id!==before);
  x.listeners.click({target:{closest:s=>s==='[data-hh-drag]'?{dataset:{hhDrag:other}}:null}});
  x.listeners.click({target:{closest:s=>s==='[data-hh-detail]'?{}:s==='[data-hh-drag]'?{dataset:{hhDrag:other}}:null}});
  x.listeners.click({target:{closest:s=>s==='[data-hh-slot]'?{dataset:{hhSlot:'dev'}}:null}});
  assert.equal(x.ctx.Hackathon.draft(x.ctx.state.career,x.ctx.people).assignments.dev,before,'点击详情不能误触点选上岗');
});
test('比赛中的岗位人物也可查看详情，打开时暂停推进',()=>{
  const x=boot();x.action('start');x.action('play');
  assert.match(x.holder.outerHTML,/data-hh-detail data-action="open-intern-fullscreen"/);
  assert.equal(x.timers.size,1);
  x.listeners.click({target:{closest:s=>s==='[data-hh-detail]'?{}:null}});
  assert.equal(x.timers.size,0);
});
test('战术页为拖拽阵型板，报名开赛在赛事首页完成并保存自定义名称',()=>{const x=boot();let html=x.ctx.HackathonUI.tacticsPage();assert.equal((html.match(/data-hh-slot=/g)||[]).length,5);assert.ok((html.match(/data-hh-drag=/g)||[]).length>=3);assert.doesNotMatch(html,/hack-start|data-hack-role=/);html=x.ctx.HackathonUI.page();assert.match(html,/hack-start/);assert.match(html,/data-hack-name/);assert.equal((html.match(/data-hack-field=/g)||[]).length,3);x.listeners.input({target:{matches:()=>true,value:'我拍的故事'}});assert.equal(x.ctx.Hackathon.draft(x.ctx.state.career,x.ctx.people).name,'我拍的故事');assert.ok(x.saves()>0);x.action('start');assert.equal(x.ctx.Hackathon.active(x.ctx.state.career).name,'我拍的故事');assert.equal(x.ctx.state.page,'tactics');assert.match(x.holder.outerHTML,/hack-play/);});
test('拖放上岗与撤下通过真实事件处理器更新草拟分工',()=>{const x=boot();x.ctx.HackathonUI.tacticsPage();x.listeners.drop({target:{closest:s=>s==='[data-hh-slot]'?{dataset:{hhSlot:'dev'}}:null},preventDefault(){},dataTransfer:{getData:()=>'1'}});assert.equal(x.ctx.Hackathon.draft(x.ctx.state.career,x.ctx.people).assignments.dev,'1');assert.ok(x.saves()>0);x.listeners.click({target:{closest:s=>s==='[data-hh-clear]'?{dataset:{hhClear:'dev'}}:null}});assert.equal(x.ctx.Hackathon.draft(x.ctx.state.career,x.ctx.people).assignments.dev,undefined);});
test('实时推进到决策自动停止，选择后需要主动恢复，退出页面不会后台推进',()=>{const x=boot();x.action('start');x.action('play');for(let i=0;i<12;i++)x.flush();const m=x.ctx.Hackathon.active(x.ctx.state.career);assert.equal(m.hour,12);assert.ok(m.pending);assert.equal(x.timers.size,0);assert.match(x.holder.outerHTML,/等待你的判断/);x.action('decide',{id:m.pending.options[0].id});assert.equal(x.timers.size,0);x.action('play');x.ctx.state.page='projects';x.flush();assert.equal(m.hour,12);assert.equal(x.timers.size,0);});
test('连续点击播放不会创建多个时钟，隐藏页面即时停止',()=>{const x=boot();x.action('start');x.action('play');assert.equal(x.timers.size,1);x.action('play');assert.equal(x.timers.size,0);x.action('play');x.action('speed');assert.equal(x.timers.size,1);x.ctx.document.hidden=true;x.listeners.visibilitychange();assert.equal(x.timers.size,0);assert.equal(x.ctx.Hackathon.active(x.ctx.state.career).hour,0);});
test('战术下拉会暂停并改变真实比赛参数，原型功能随进度解锁',()=>{const x=boot();x.action('start');x.action('play');x.listeners.change({target:{dataset:{hackField:'pace'},value:'sprint'}});const m=x.ctx.Hackathon.active(x.ctx.state.career);assert.equal(m.pace,'sprint');assert.equal(x.timers.size,0);x.action('preview',{step:'1',choice:'0'});assert.equal(m.preview.step,0);assert.match(x.messages.at(-1),/还在开发/);m.work=80;x.action('preview',{step:'1',choice:'0'});assert.equal(m.preview.step,1);assert.match(x.holder.outerHTML,/青铜器的纹样/);x.action('preview',{step:'2',choice:'0'});assert.equal(m.preview.step,2);});
test('路演与倒序揭晓可完全通过点击完成，可回到赛事中心并打开复盘',()=>{const x=boot();x.action('start');const m=x.ctx.Hackathon.active(x.ctx.state.career);while(m.phase==='live'){if(m.pending)x.action('decide',{id:m.pending.options[0].id});else x.action('step');}assert.match(x.holder.outerHTML,/THE FINAL DEMO/);x.action('pitch',{id:'honest'});assert.equal((x.holder.outerHTML.match(/席位封存/g)||[]).length,4);x.action('reveal');assert.equal((x.holder.outerHTML.match(/席位封存/g)||[]).length,3);for(let i=0;i<3;i++)x.action('reveal');assert.equal(m.phase,'done');assert.match(x.holder.outerHTML,/已自动入账/);x.action('lobby');assert.equal(x.ctx.state.page,'hackathon');assert.equal(x.ctx.state.hackView,'details');x.ctx.state.page='tactics';x.action('review',{id:m.id});assert.match(x.holder.outerHTML,/YOUR DECISIONS MATTERED/);});
