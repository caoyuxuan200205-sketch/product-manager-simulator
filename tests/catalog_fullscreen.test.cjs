// 实习生图鉴全屏人员档案入口自动化测试
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');

const listeners = {};
global.window = global;
global.window.addEventListener = (evt, fn) => { listeners[evt] = fn; };
global.window.scrollTo = () => {};
global.addEventListener = (evt, fn) => { listeners[evt] = fn; };
global.state = { page: 'catalog', lastGamePage: 'catalog', catalogArchFilter: 'all', catalogChannelFilter: 'all' };
global.document = {
  getElementById(id) {
    return {
      innerHTML: '',
      scrollTop: 0,
      classList: { add() {}, remove() {} },
      close() {}
    };
  },
  addEventListener(evt, fn) { listeners[evt] = fn; },
  querySelector() { return null; }
};
global.location = { protocol: 'http:' };
global.requestAnimationFrame = fn => fn();
// This suite exercises profiles; the real title screen is mounted in browser tests.
global.TitleScreen = {render:()=>'',stopCarousel(){},startCarousel(){}};

const Pool = require('../dist/internPool.js');
global.InternPool = Pool;
global.people = Pool.buildTalentPool();

const Career = require('../dist/career.js');
global.Career = Career;

const League = require('../dist/league.js');
global.League = League;

vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../dist/career-ui.js'), 'utf8'));
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../dist/league-ui.js'), 'utf8'));
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../dist/app.js'), 'utf8'));

const readabilityCSS = fs.readFileSync(path.join(__dirname, '../dist/readability.css'), 'utf8');

test('图鉴收进招聘页按钮，侧栏不再单列图鉴', () => {
  const previousCareer = global.state.career;
  const previousPage = global.state.page;
  const previousChannels = global.state.showRecruitChannels;
  const activeCandidates = Career.activeCandidates;
  global.state.career = Career.init(global.people);
  global.state.page = 'interns';
  global.state.showRecruitChannels = false;
  try {
    assert.doesNotMatch(navs.map(item => item[0]).join(','), /catalog/);
    assert.match(recruitment(), /class="recruit-catalog-link" data-page="catalog"/);
    Career.activeCandidates = () => [global.people[0]];
    assert.match(recruitment(), /class="recruit-catalog-link" data-page="catalog"/);
  } finally {
    Career.activeCandidates = activeCandidates;
    global.state.career = previousCareer;
    global.state.page = previousPage;
    global.state.showRecruitChannels = previousChannels;
  }
});

function simulateClick(dataset, disabled = false) {
  const handler = listeners['click'];
  assert.ok(handler, 'Click handler must be registered');
  handler({
    target: {
      closest: () => ({ dataset, disabled })
    }
  });
}

test('实习生图鉴卡片不显示冗余的“全屏档案 ↗”按钮，直接点击名字即可进入', () => {
  const html = catalogPage();
  assert.ok(!html.includes('全屏档案 ↗'), '卡片头部和底部不应出现多余的「全屏档案 ↗」文本按钮');
  assert.ok(html.includes('class="catalog-name-link" data-action="open-intern-fullscreen"'), '姓名具备直接点击进入全屏档案的链接入口');
  assert.ok(html.includes('class="catalog-portrait-wrap" data-action="open-intern-fullscreen"'), '头像外层保留自然点击入口');
  assert.match(html,/class="catalog-card" data-rarity="(?:gold|purple|red|white)"/);
  assert.match(html,/aria-label="稀有度：(金卡|紫卡|红卡|白卡)"/);
});

test('CSS 样式表中包含图鉴姓名与头像直接点击进入全屏档案的样式', () => {
  assert.match(readabilityCSS, /\.catalog-name-link/, '包含姓名链接悬浮样式');
  assert.match(readabilityCSS, /\.catalog-portrait-wrap/, '包含头像全屏包装样式');
});

test('从图鉴点击进入全屏人员档案，无活跃生涯存档时依然安全渲染并可返回图鉴', () => {
  global.state.page = 'catalog';
  global.state.career = null;
  delete global.state.fullscreenPersonId;

  const testIntern = global.people[0];
  assert.ok(testIntern, '存在首位候选人');

  // 模拟从图鉴触发 open-intern-fullscreen
  simulateClick({ action: 'open-intern-fullscreen', id: testIntern.id });

  assert.equal(global.state.fullscreenPersonId, testIntern.id, '记录 fullscreenPersonId');
  assert.equal(global.state.previousPage, 'catalog', '记录来自实习生图鉴页');
  assert.equal(global.state.leaguePersonId, `talent_${testIntern.id}`, '转化人员 ID 为 talent_ 格式');

  // 渲染全屏人员档案
  const profileHtml = LeagueUI.page(global.state.career, 'league-person');
  assert.ok(profileHtml.includes('fm-fullscreen-page'), '生成全屏人员档案根节点');
  assert.ok(profileHtml.includes(testIntern.name), '展示对应实习生姓名');
  assert.ok(profileHtml.includes(`class="fm-person-hero" data-rarity="${Pool.rarityOf(testIntern).id}"`));
  assert.ok(profileHtml.includes(`aria-label="稀有度：${Pool.rarityOf(testIntern).label}"`));
  assert.ok(profileHtml.includes('核心心智 (FM基准)'), '纯数值展示 6 维 FM 心智');
  assert.ok(profileHtml.includes('fm-person-traits') || profileHtml.includes('行为偏好与习惯特质'), '展示职场习惯特质');

  // 模拟点击返回
  simulateClick({ action: 'hack-league-back' });
  assert.equal(global.state.page, 'catalog', '安全返回实习生图鉴页面');
  assert.equal(global.state.fullscreenPersonId, undefined, '清除 fullscreenPersonId');
});

test('战术人物详情支持玩家本人，并可返回战术页', () => {
  global.state.page = 'tactics';
  global.state.career = null;
  simulateClick({ action: 'open-intern-fullscreen', id: 'player_manager' });
  assert.equal(global.state.leaguePersonId, 'player_manager');
  assert.equal(global.state.previousPage, 'tactics');
  const markup=LeagueUI.page(null,'league-person');
  assert.match(markup, /fm-fullscreen-page/);
  assert.doesNotMatch(markup,/talent-rarity-badge/,'玩家本人不使用实习生稀有度');
  simulateClick({ action: 'hack-league-back' });
  assert.equal(global.state.page, 'tactics');
  assert.equal(global.state.fullscreenPersonId, undefined);
});

test('所有候选人进入详情后沿用列表相同的图集和裁切坐标，覆盖跳过第 12 套的映射', () => {
  const portraitStyle = html => html.match(/background-image:url\('[^']+'\);--px:\d+%;--py:\d+%/)?.[0];
  for(const person of global.people){
    global.state.leaguePersonId=`talent_${person.id}`;
    const profile=LeagueUI.page(global.state.career,'league-person');
    const expected=portraitStyle(avatar(person));
    assert.ok(expected,`${person.name} 应有列表立绘`);
    assert.equal(portraitStyle(profile),expected,`${person.name}（portraitId=${person.portraitId}）详情立绘应与列表一致`);
  }
  const zhao=global.people.find(p=>p.name==='赵启航');
  assert.ok(zhao);
  simulateClick({action:'open-intern-fullscreen',id:zhao.id});
  const html=LeagueUI.page(global.state.career,'league-person');
  assert.match(portraitStyle(html),/portraits_16\.webp.*--px:50%;--py:0%/);
  simulateClick({action:'hack-league-back'});
});
