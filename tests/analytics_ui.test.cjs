const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
global.window=global;global.addEventListener=()=>{};
global.document={addEventListener(){},getElementById(){return null;}};
global.esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
global.heading=(title,sub)=>`<header><h1>${title}</h1><p>${sub}</p></header>`;
global.avatar=()=>'';
require('../dist/analytics.js');
vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../dist/career-ui.js'),'utf8'));

function product(id,name,total,dau,newUsers){
  return {id,name,category:{id:'work'},audience:{id:'sales',name:'销售'},latestLaunch:{day:10,version:'V1.0 正式上线',users:total-10,retention:45,satisfaction:78},dailyStats:[{day:12,totalUsers:total,dau,newUsers,retention7d:45,satisfaction:78}],milestones:{users_100:{day:11}},voices:[{day:12,text:'很好用',sentiment:'positive'}],voiceEvents:[]};
}

test('数据总览汇总全部产品，并支持切换单项目',()=>{
  const p1=product('p1','展语',1000,300,40),p2=product('p2','星途',2000,650,75),p3=product('p3','剧场',500,120,20);
  global.state={career:{day:12,products:[p1,p2,p3],product:p3},analyticsProductId:'all'};
  const all=analyticsPage();
  assert.match(all,/全部产品数据总览/);
  assert.match(all,/>3,500</,'累计用户按三个产品求和');
  assert.match(all,/>1,070</,'DAU 按三个产品求和');
  assert.match(all,/>\+135</,'今日新增按三个产品求和');
  assert.equal((all.match(/data-analytics-product-id="p\d"/g)||[]).length,3,'总览页签内含三个产品入口');
  assert.match(all,/data-analytics-product-id="p2"/);
  assert.doesNotMatch(all,/analytics-product-card/,'下钻卡片已合并进范围页签');

  global.state.analyticsProductId='p2';
  const single=analyticsPage();
  assert.match(single,/<strong>星途<\/strong>/);
  assert.match(single,/V1.0 正式上线 · 第 2 个运营日/,'工具栏meta展示单产品版本与运营日');
  assert.match(single,/>2,000</);
  assert.doesNotMatch(single,/analytics-product-grid/,'单项目页不重复展示组合卡片');
});
