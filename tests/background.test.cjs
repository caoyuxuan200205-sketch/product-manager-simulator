const test = require('node:test');
const assert = require('node:assert/strict');
const Pool = require('../dist/internPool.js');
const Career = require('../dist/career.js');

test('COMPANY_TIERS export and definitions', () => {
  assert.ok(Pool.COMPANY_TIERS, 'COMPANY_TIERS should be exported');
  assert.ok(Pool.COMPANY_TIERS.startup, 'startup should exist');
  assert.ok(Pool.COMPANY_TIERS.unicorn, 'unicorn should exist');
  assert.ok(Pool.COMPANY_TIERS.bigtech, 'bigtech should exist');
  assert.equal(Pool.COMPANY_TIERS.startup.cash, 7000);
  assert.equal(Pool.COMPANY_TIERS.unicorn.cash, 10000);
  assert.equal(Pool.COMPANY_TIERS.bigtech.cash, 16000);
});

test('buildTalentPool adjusts school tier distribution based on company tier', () => {
  // 生成初创团队人才库
  const startupPool = Pool.buildTalentPool(true, 'startup');
  const startupT0 = startupPool.filter(p => p.schoolTier === 'T0').length;
  const startupT2 = startupPool.filter(p => p.schoolTier === 'T2').length;

  // 生成大厂核心团队人才库
  const bigtechPool = Pool.buildTalentPool(true, 'bigtech');
  const bigtechT0 = bigtechPool.filter(p => p.schoolTier === 'T0').length;
  const bigtechT2 = bigtechPool.filter(p => p.schoolTier === 'T2').length;

  // 大厂的 T0 名校比例应该显著高于初创
  assert.ok(bigtechT0 > startupT0, `Bigtech T0 (${bigtechT0}) should be greater than startup T0 (${startupT0})`);
  // 初创的 T2 院校比例应该显著高于大厂
  assert.ok(startupT2 > bigtechT2, `Startup T2 (${startupT2}) should be greater than bigtech T2 (${bigtechT2})`);
});

test('Career.init supports company and player profiles', () => {
  const comp = Pool.COMPANY_TIERS.bigtech;
  const player = {
    name: '林舒',
    gender: '女',
    school: '卡耐基梅隆大学',
    major: '人工智能与人机交互',
    schoolTier: 'T0',
    traitTitle: '前沿人脉'
  };
  const people = Pool.buildTalentPool(true, 'bigtech');
  const c = Career.init(people, { company: comp, player });

  assert.equal(c.cash, 16000, 'Bigtech cash should be 16000');
  assert.equal(c.dailyCap, 900, 'Bigtech dailyCap should be 900');
  assert.equal(c.company.id, 'bigtech');
  assert.equal(c.player.name, '林舒');
  assert.equal(c.player.gender, '女');
  assert.equal(c.player.traitTitle, '前沿人脉');
});

test('Career save and load preserves company and player profiles', () => {
  const memory = new Map();
  const storage = { setItem: (k, v) => memory.set(k, v), getItem: k => memory.get(k) || null };
  const comp = Pool.COMPANY_TIERS.startup;
  const player = {
    name: '陈默',
    gender: '男',
    school: '同济大学',
    major: '交互设计',
    schoolTier: 'T1',
    traitTitle: '敏捷推进'
  };
  const people = Pool.buildTalentPool(true, 'startup');
  const c = Career.init(people, { company: comp, player });
  const state = { career: c, playerName: '陈默' };

  Career.save(storage, 1, state, people);
  const loaded = Career.load(storage, 1);

  assert.equal(loaded.state.career.company.id, 'startup');
  assert.equal(loaded.state.career.player.name, '陈默');
  assert.equal(loaded.state.career.player.traitTitle, '敏捷推进');
  assert.equal(loaded.state.career.cash, 7000);
});
