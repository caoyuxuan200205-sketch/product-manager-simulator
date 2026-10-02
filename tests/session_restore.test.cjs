const test = require('node:test');
const assert = require('node:assert/strict');
const Career = require('../dist/career.js');
const InternPool = require('../dist/internPool.js');

const CAREER_KEY_PREFIX = 'pm-simulator-career-v1-';

// Mock localStorage
function createMockStorage() {
  const store = {};
  return {
    getItem(k) { return store[k] ?? null; },
    setItem(k, v) { store[k] = String(v); },
    removeItem(k) { delete store[k]; },
    clear() { for (const k in store) delete store[k]; },
    _store: store
  };
}

test('Career.save and Career.load with active session persistence', () => {
  const storage = createMockStorage();
  const people = InternPool.buildTalentPool(true, 'unicorn');
  const career = Career.init(people, {
    company: { name: '向光科技', tierName: 'B轮明星独角兽', cash: 10000, dailyCap: 600 },
    player: { name: '陈默', gender: '男', school: '清华大学', major: '计算机科学与技术' }
  });

  const state = {
    page: 'projects',
    lastGamePage: 'projects',
    playerName: '陈默',
    career
  };

  // Save to slot 1
  Career.save(storage, 1, state, people);
  storage.setItem('pm_active_slot', '1');

  // Verify stored
  assert.equal(storage.getItem('pm_active_slot'), '1');
  const raw = storage.getItem(CAREER_KEY_PREFIX + '1');
  assert.ok(raw);
  const parsed = JSON.parse(raw);
  assert.equal(parsed.state.page, 'projects');
  assert.equal(parsed.state.lastGamePage, 'projects');
  assert.equal(parsed.state.career.player.name, '陈默');

  // Load back
  const loaded = Career.load(storage, 1);
  assert.ok(loaded);
  assert.equal(loaded.state.playerName, '陈默');
  assert.equal(loaded.state.page, 'projects');
});

test('Session restore selects correct active slot and prevents jumping back to title', () => {
  const storage = createMockStorage();
  const people = InternPool.buildTalentPool(true, 'unicorn');
  const career = Career.init(people);
  const state = {
    page: 'title', // Suppose save was touched on title
    lastGamePage: 'projects',
    playerName: '林舒',
    career
  };

  Career.save(storage, 2, state, people);
  storage.setItem('pm_active_slot', '2');

  // Simulate restore logic
  const activeSlot = +storage.getItem('pm_active_slot');
  assert.equal(activeSlot, 2);
  const loaded = Career.load(storage, activeSlot);
  assert.ok(loaded);

  // Apply fallback logic
  let restoredPage = loaded.state.page;
  if (!restoredPage || restoredPage === 'title' || restoredPage === 'setup') {
    restoredPage = loaded.state.lastGamePage || 'projects';
  }

  // Must not jump back to title!
  assert.equal(restoredPage, 'projects');
});

test('Session restore fallback to latest save if pm_active_slot was not set', () => {
  const storage = createMockStorage();
  const people = InternPool.buildTalentPool(true, 'unicorn');
  const career1 = Career.init(people);
  const career2 = Career.init(people);

  Career.save(storage, 1, { page: 'interns', lastGamePage: 'interns', career: career1 }, people);
  
  // Save slot 3 with slightly newer timestamp
  Career.save(storage, 3, { page: 'projects', lastGamePage: 'projects', career: career2 }, people);
  const raw3 = JSON.parse(storage.getItem(CAREER_KEY_PREFIX + '3'));
  raw3.savedAt = new Date(Date.now() + 5000).toISOString();
  storage.setItem(CAREER_KEY_PREFIX + '3', JSON.stringify(raw3));

  // No pm_active_slot is set
  assert.equal(storage.getItem('pm_active_slot'), null);

  // Scan slots
  let bestSlot = null, bestTime = 0;
  for (const s of [1, 2, 3]) {
    const raw = storage.getItem(CAREER_KEY_PREFIX + s);
    if (raw) {
      const d = JSON.parse(raw);
      const t = new Date(d.savedAt || 0).getTime();
      if (t > bestTime) {
        bestTime = t;
        bestSlot = s;
      }
    }
  }

  assert.equal(bestSlot, 3);
  const loadedBest = Career.load(storage, bestSlot);
  assert.ok(loadedBest);
  assert.equal(loadedBest.state.page, 'projects');
});
