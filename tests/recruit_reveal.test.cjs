const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

global.window = global;
global.addEventListener = () => {};
global.document = { addEventListener() {}, getElementById() { return null; } };
global.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
global.avatar = p => `<span class="avatar">${p.name[0]}</span>`;
const Pool = require('../dist/internPool.js');
const Career = require('../dist/career.js'); global.Career = Career;
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../dist/career-ui.js'), 'utf8'));

test('新一轮招聘以翻卡形式逐张揭晓，并明确本轮有效规则', () => {
  const people = Pool.buildTalentPool();
  const c = Career.init(people);
  let markup = '';
  global.modal = (...args) => { markup = args[3].customContent; };
  global.people = people;
  global.state = { career: c, page: 'interns', channel: 'all', filter: '全部', query: '' };
  Career.recruit(c, people, 'hr');
  const ids = Career.activeCandidates(c, people).map(p => p.id);
  startRecruitmentReveal('hr', ids);
  assert.match(markup, /候选人档案/, '首帧展示卡背');
  assert.match(markup, /data-action="career-reveal-next"/, '翻卡动作直接绑在卡牌本身');
  assert.match(markup, /档案交错中/, '开场提示正在洗牌');
  assert.doesNotMatch(markup, /data-rarity|talent-rarity-badge|稀有度：/, '洗牌首帧不透露任何品质信息');
  assert.match(markup, /aria-disabled="true"/, '洗牌中不可翻开');
  const originalIds=state.recruitReveal.ids.slice();
  handleCareerAction('career-reveal-next',{});
  assert.equal(state.recruitReveal.flipped,false,'提前点击不揭晓');
  assert.deepEqual(state.recruitReveal.ids,originalIds,'洗牌不改变候选人');
  assert.match(markup, /第 1 张 \/ 共 4 张/);
  assert.equal((markup.match(/recruit-flip-card single/g) || []).length, 1, '界面一次只渲染一张可见翻卡');
  state.recruitReveal.intro=false;
  handleCareerAction('career-reveal-next',{});
  assert.match(markup, /is-open/, '翻开后卡片切换到正面');
  assert.match(markup, /is-open" data-action="career-reveal-next" role="button"/,'正面本身可点击，且支持键盘');
  assert.match(markup, /候选人只在本轮有效/, '明确候选人不会跨轮累积');
  handleCareerAction('career-reveal-next',{});
  assert.equal(state.recruitReveal.index,1);
  assert.equal(state.recruitReveal.flipped,false);
  assert.doesNotMatch(markup,/recruit-entrance-deck/,'第二张不重复洗牌');
  assert.match(markup,/点击中间卡牌翻开简历/);
});

test('两段转场期间防连点，下一张保持卡背，末张进入完成页',()=>{
  const oldDocument=global.document,oldTimeout=global.setTimeout,oldClear=global.clearTimeout;
  const oldOpen=openRecruitmentReveal;
  const ids=Career.activeCandidates(state.career,people).map(p=>p.id);
  const reveal=state.recruitReveal={ids,index:0,flipped:true,intro:false};
  const queue=[],listeners={};
  let focused=false;
  const makeRoot=()=>({inert:false,classList:{add(){},remove(){}},querySelector:()=>({focus(){focused=true;}})});
  let root=makeRoot();
  const dialog={open:true,contains:node=>node===root,querySelector:()=>root,addEventListener(k,fn){listeners[k]=fn;},removeEventListener(k){delete listeners[k];}};
  global.document={getElementById:()=>dialog};
  global.setTimeout=fn=>{queue.push(fn);return queue.length;};
  global.clearTimeout=()=>{};
  openRecruitmentReveal=()=>{root=makeRoot();};
  try{
    handleCareerAction('career-reveal-next',{});
    assert.equal(root.inert,true);
    assert.equal(reveal.transitioning,true);
    handleCareerAction('career-reveal-next',{});
    assert.equal(queue.length,1,'连点不重复启动转场');
    listeners.close();
    assert.equal(reveal.transitioning,true,'旧 close 不取消转场');
    queue.shift()();
    assert.equal(reveal.index,1);
    assert.equal(reveal.flipped,false,'下一张不自动揭晓');
    assert.equal(root.inert,true);
    handleCareerAction('career-reveal-next',{});
    assert.equal(reveal.flipped,false,'入场期间点击不揭晓');
    queue.shift()();
    assert.equal(root.inert,false);
    assert.equal(reveal.transitioning,false);
    assert.equal(focused,true);
    handleCareerAction('career-reveal-next',{});
    assert.equal(reveal.flipped,true,'入场完成可手动翻开');
    reveal.index=ids.length-1;
    handleCareerAction('career-reveal-next',{});
    queue.shift()();queue.shift()();
    assert.equal(reveal.index,ids.length,'最后一张推进到完成页，不越界');
    assert.equal(reveal.transitioning,false);
    reveal.index=0;reveal.flipped=true;
    handleCareerAction('career-reveal-next',{});
    dialog.open=false;
    queue.shift()();
    assert.equal(reveal.index,0,'弹窗关闭后不得推进或重新弹出');
    assert.equal(reveal.transitioning,false);
  }finally{
    global.document=oldDocument;global.setTimeout=oldTimeout;global.clearTimeout=oldClear;
    openRecruitmentReveal=oldOpen;
  }
});

test('减少动态效果设置跳过洗牌，首张仍需用户主动翻开',()=>{
  global.matchMedia=()=>({matches:true});
  try{
    startRecruitmentReveal('hr',state.recruitReveal.ids);
    assert.equal(state.recruitReveal.intro,false);
    assert.equal(state.recruitReveal.flipped,false);
  }finally{delete global.matchMedia;}
});

test('全部揭晓后陈列本轮卡牌，超过四张提供横向浏览',()=>{
  let markup='';
  global.modal=(...args)=>{markup=args[3].customContent;};
  const galleryIds=people.slice(0,6).map(p=>{p.revealed=true;p.state='人才池';return p.id;});
  state.recruitReveal={channel:'social',ids:galleryIds,index:galleryIds.length,flipped:false,intro:false};
  openRecruitmentReveal();
  assert.equal((markup.match(/class="recruit-summary-card"/g)||[]).length,6,'全部候选人均出现在卡册');
  assert.match(markup,/class="recruit-summary-rail"/);
  assert.match(markup,/data-direction="-1"/);
  assert.match(markup,/data-direction="1"/);
  assert.doesNotMatch(markup,/recruit-finish/,'不再展示空白完成占位');
  const oldDocument=global.document;
  let scrollOptions;
  global.document={querySelector:()=>({clientWidth:1000,scrollBy:opts=>{scrollOptions=opts;}})};
  try{
    handleCareerAction('career-gallery-scroll',{direction:'1'});
    assert.deepEqual(scrollOptions,{left:820,behavior:'smooth'});
    handleCareerAction('career-gallery-scroll',{direction:'-1'});
    assert.deepEqual(scrollOptions,{left:-820,behavior:'smooth'});
  }finally{global.document=oldDocument;}
});

test('动画完成解锁、关闭清理、过期回调不会影响新弹窗',()=>{
  const originalDocument=global.document,originalSetTimeout=global.setTimeout,originalClearTimeout=global.clearTimeout;
  let callback,cleared=false,removed=false;
  const listeners={};
  const card={setAttribute(k,v){this[k]=v;},addEventListener(k,fn){listeners[k]=fn;},removeEventListener(k){delete listeners[k];},querySelector(){return {};}};
  const root={classList:{remove(){removed=true;},add(){}},querySelector(s){return s==='.recruit-flip-card'?card:{remove(){}};}};
  const dialog={open:true,contains:()=>true,querySelector:()=>root,addEventListener(k,fn){listeners[k]=fn;},removeEventListener(k){delete listeners[k];}};
  global.document={getElementById:()=>dialog};
  global.setTimeout=fn=>{callback=fn;return 42;};
  global.clearTimeout=()=>{cleared=true;};
  try{
    const reveal=state.recruitReveal;reveal.intro=true;
    scheduleRecruitmentEntrance(reveal);
    listeners.close(); // Queued close event from the previous day-advance dialog.
    assert.equal(reveal.intro,true,'旧弹窗的延迟 close 不得打断新洗牌');
    assert.equal(cleared,false,'保留动画结束监听和超时兜底');
    listeners.animationend({target:card,animationName:'talent-deck-lead'});
    assert.equal(reveal.intro,false);
    assert.equal(card['aria-disabled'],'false');
    assert.equal(card.tabIndex,0);
    assert.equal(removed,true);
    assert.equal(cleared,true);
    reveal.intro=true;removed=false;
    scheduleRecruitmentEntrance(reveal);
    state.recruitReveal={intro:true};
    callback();
    assert.equal(state.recruitReveal.intro,true,'新一轮不受旧回调影响');
    assert.equal(removed,false);
    scheduleRecruitmentEntrance(state.recruitReveal);
    dialog.open=false;
    listeners.close();
    assert.equal(state.recruitReveal.intro,false);
    assert.equal(removed,false,'关闭后不修改弹窗 DOM');
  }finally{
    global.document=originalDocument;global.setTimeout=originalSetTimeout;global.clearTimeout=originalClearTimeout;
  }
});
