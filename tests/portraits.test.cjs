const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

global.window = global;
const Pool = require('../dist/internPool.js');
require('../dist/orgchart.js');
const Career = require('../dist/career.js');

const mature = [94, 109, 110, 111, 112, 113, 116, 178, 179];

test('新增图集存在，23 位新人进入候选池，成熟角色不进入招聘池', () => {
  for (let sheet = 17; sheet <= 21; sheet++) {
    const file = path.join(__dirname, `../dist/assets/portraits_${sheet}.png`);
    assert.ok(fs.existsSync(file), `缺少 portraits_${sheet}.png`);
    assert.ok(fs.statSync(file).size > 2_000_000, `portraits_${sheet}.png 不是完整图集`);
  }
  const people = Pool.buildTalentPool();
  assert.equal(people.length, 152);
  assert.deepEqual(people.map(p => p.id), Array.from({ length: 152 }, (_, i) => i));
  assert.equal(people.filter(p => p.portraitId >= 90 && p.portraitId <= 119).length, 23);
  assert.deepEqual(mature.filter(id => people.some(p => p.portraitId === id)), []);
});

test('18 位新增组织角色图集完整且不会进入候选池', () => {
  for (let sheet = 22; sheet <= 24; sheet++) {
    const file = path.join(__dirname, `../dist/assets/portraits_${sheet}.png`);
    assert.ok(fs.existsSync(file), `缺少 portraits_${sheet}.png`);
    assert.ok(fs.statSync(file).size > 2_000_000, `portraits_${sheet}.png 不是完整图集`);
  }
  const people = Pool.buildTalentPool();
  assert.equal(Pool.PORTRAIT_GENDERS.length, 180);
  assert.equal(people.length, 152);
  assert.equal(people.some(p => p.portraitId >= 120 && p.portraitId <= 137), false);
});

test('第二十五、二十六组分流为 11 位实习生和 1 位内容同事', () => {
  for (let sheet = 25; sheet <= 26; sheet++) {
    const file = path.join(__dirname, `../dist/assets/portraits_${sheet}.png`);
    assert.ok(fs.existsSync(file), `缺少 portraits_${sheet}.png`);
    assert.ok(fs.statSync(file).size > 2_000_000, `portraits_${sheet}.png 不是完整图集`);
  }
  const people = Pool.buildTalentPool();
  assert.equal(people.filter(p => p.portraitId >= 138 && p.portraitId <= 149).length, 11);
  assert.equal(people.some(p => p.portraitId === 148), false);
  assert.equal(global.OrgChart.NPCS.content.portraitId, 148);
});

test('第二十七组六位女生全部进入实习生候选池', () => {
  const file = path.join(__dirname, '../dist/assets/portraits_27.png');
  assert.ok(fs.existsSync(file));
  assert.ok(fs.statSync(file).size > 2_000_000);
  const people = Pool.buildTalentPool();
  const added = people.filter(p => p.portraitId >= 150 && p.portraitId <= 155);
  assert.equal(added.length, 6);
  assert.equal(added.every(p => p.gender === '女'), true);
});

test('第二十八组六位男生全部进入实习生候选池', () => {
  const file = path.join(__dirname, '../dist/assets/portraits_28.png');
  assert.ok(fs.existsSync(file));
  assert.ok(fs.statSync(file).size > 2_000_000);
  const people = Pool.buildTalentPool();
  const added = people.filter(p => p.portraitId >= 156 && p.portraitId <= 161);
  assert.equal(added.length, 6);
  assert.equal(added.every(p => p.gender === '男'), true);
});

test('第二十九组六位男生全部进入实习生候选池', () => {
  const file = path.join(__dirname, '../dist/assets/portraits_29.png');
  assert.ok(fs.existsSync(file));
  assert.ok(fs.statSync(file).size > 2_000_000);
  const people = Pool.buildTalentPool();
  const added = people.filter(p => p.portraitId >= 162 && p.portraitId <= 167);
  assert.equal(added.length, 6);
  assert.equal(added.every(p => p.gender === '男'), true);
});

test('第三十组六位男生全部进入实习生候选池', () => {
  const file = path.join(__dirname, '../dist/assets/portraits_30.png');
  assert.ok(fs.existsSync(file));
  assert.ok(fs.statSync(file).size > 2_000_000);
  const people = Pool.buildTalentPool();
  const added = people.filter(p => p.portraitId >= 168 && p.portraitId <= 173);
  assert.equal(added.length, 6);
  assert.equal(added.every(p => p.gender === '男'), true);
});

test('第三十一组前四位进入候选池，两位成年女性保留为组织角色资产', () => {
  const file = path.join(__dirname, '../dist/assets/portraits_31.png');
  assert.ok(fs.existsSync(file));
  assert.ok(fs.statSync(file).size > 2_000_000);
  const people = Pool.buildTalentPool();
  const added = people.filter(p => p.portraitId >= 174 && p.portraitId <= 179);
  assert.equal(added.length, 4);
  assert.deepEqual(added.map(p => p.portraitId), [174, 175, 176, 177]);
  assert.equal(added.every(p => p.gender === '男'), true);
  assert.equal(people.some(p => p.portraitId === 178 || p.portraitId === 179), false);
});

test('关键成熟角色映射到组织上司与跨部门同事', () => {
  const portraits = Object.fromEntries(Object.entries(global.OrgChart.NPCS).map(([id, p]) => [id, p.portraitId]));
  assert.equal(portraits.boss, 116);
  assert.equal(portraits.ceo, 109);
  assert.equal(portraits.executive, 94);
  assert.equal(portraits.hr, 110);
  assert.equal(portraits.rd, 111);
  assert.equal(portraits.creative, 112);
  assert.equal(portraits.growth, 113);
  assert.equal(portraits.cloudProduct, 121);
  assert.equal(portraits.socialProduct, 178);
  assert.equal(portraits.legal, 179);
  assert.equal(Object.values(portraits).filter(Number.isInteger).length, Object.keys(global.OrgChart.NPCS).length);
  assert.equal(new Set(Object.values(portraits)).size, Object.keys(global.OrgChart.NPCS).length);
  assert.deepEqual(Object.values(portraits).filter(id => id >= 120).sort((a,b) => a-b), [
    ...Array.from({ length: 18 }, (_, i) => 120 + i),
    148,
    178,
    179
  ]);
});

test('180 个物理立绘槽位实现 152 位实习生与 28 位组织角色无缝全覆盖', () => {
  const people = Pool.buildTalentPool();
  const candSet = new Set(people.map(p => p.portraitId));
  const npcSet = new Set(Object.values(global.OrgChart.NPCS).map(n => n.portraitId));
  assert.equal(candSet.size, 152);
  assert.equal(npcSet.size, 28);
  const intersection = [...candSet].filter(id => npcSet.has(id));
  assert.deepEqual(intersection, []);
  const allCovered = Array.from({ length: 180 }, (_, i) => i);
  assert.equal(allCovered.every(id => candSet.has(id) || npcSet.has(id)), true);
});

test('90 人旧存档增量补入 62 位新人且不改变既有人物', () => {
  const current = Pool.buildTalentPool();
  const people = current.slice(0, 90).map(p => ({ ...p }));
  const first = JSON.stringify(people[0]);
  const c = { company: { id: 'unicorn' }, order: people.map(p => p.id) };
  assert.equal(Career.upgradeTalentPool(c, people), 62);
  assert.equal(people.length, 152);
  assert.equal(c.order.length, 152);
  assert.equal(JSON.stringify(people[0]), first);
  assert.deepEqual(mature.filter(id => people.some(p => p.portraitId === id)), []);
});

test('152 位实习生立绘与姓名 100% 严格一一对应，全员唯一且无任何数字编号', () => {
  const people = Pool.buildTalentPool();
  const map = Pool.PORTRAIT_NAME_MAP;
  assert.ok(map, '应导出 PORTRAIT_NAME_MAP 映射表');
  assert.equal(Object.keys(map).length, 152);
  assert.equal(people.length, 152);
  
  // 验证每个实习生姓名严格等于对应槽位映射的名字
  people.forEach(p => {
    assert.equal(p.name, map[p.portraitId], `槽位 ${p.portraitId} 姓名与映射不一致`);
  });

  // 验证全员姓名唯一
  const names = people.map(p => p.name);
  assert.equal(new Set(names).size, 152, '实习生候选人姓名应全部唯一');

  // 验证全员无任何数字后缀
  assert.equal(names.some(n => /\d/.test(n)), false, '实习生姓名不应包含任何数字编号');

  // 验证与 28 位高管零重名
  const npcNames = new Set(Object.values(global.OrgChart.NPCS).map(n => n.name));
  assert.equal(names.some(n => npcNames.has(n)), false, '实习生姓名不应与高管 NPC 重名');
});
