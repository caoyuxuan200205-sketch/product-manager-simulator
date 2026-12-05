const test = require('node:test'), assert = require('node:assert/strict');
const L = require('../dist/office-3d-layout.js').create(require('../dist/office-3d-floor.js'));
const { Simulation } = require('../dist/office-3d-life.js');
const roster = () => ['A01', 'B01', 'C01', 'D01', 'E01', 'F01', 'G01', 'A04'].map((desk, i) => ({ name: `同事${i}`, desk, gender: i % 2 ? '女' : '男' }));
function create() { return new Simulation(L, roster(), L.copy(L.DEFAULT), { auto: false }); }
function until(s, predicate, seconds = 180) {
  for (let t = 0; t < seconds; t += .05) { s.step(.05); if (predicate()) return; }
  assert.fail(`timed out: ${JSON.stringify(s.snapshot())}`);
}
function settled(s) { until(s, () => s.actors.every(a => a.state === 'working')); }

test('eight distinct people arrive through elevators and sit without route failures', () => {
  const s = create(); let open = false, exiting = false;
  until(s, () => { open ||= Object.values(s.doors).some(v => v > .5); exiting ||= s.actors.some(a => a.state === 'exiting'); return s.actors.every(a => a.state === 'working'); });
  assert.ok(open && exiting); assert.equal(s.owners.size, 0); assert.ok(s.actors.every(a => !a.hidden && !a.error));
});
test('every spatial action returns to the desk; restroom and lunch visibility follows portals', () => {
  const s = create(); settled(s);
  const cases = [['water', 'drinking'], ['meeting', 'meeting'], ['lounge', 'resting'], ['printer', 'printing'], ['reception', 'receiving'], ['restroom', 'using'], ['stroll', 'strolling'], ['eat', 'eating'], ['commute', 'riding']];
  for (const [command, state] of cases) {
    assert.ok(s.command(0, command)); until(s, () => s.actors[0].state === state);
    assert.equal(s.actors[0].hidden, ['using', 'eating', 'riding'].includes(state), command);
    until(s, () => s.actors[0].state === 'working'); assert.equal(s.owners.size, 0, `${command} releases reservations`);
  }
  s.command(1, 'restroom'); until(s, () => s.actors[1].state === 'using'); assert.equal(s.actors[1].slot.id, 'womensRoom');
  s.command(1, 'return'); until(s, () => s.actors[1].state === 'working');
  s.command(0, 'leave'); until(s, () => s.actors[0].state === 'away'); assert.ok(s.actors[0].hidden);
  s.command(0, 'return'); until(s, () => s.actors[0].state === 'working');
});
test('water queue is exclusive, cancellable and drains back to work', () => {
  const s = create(); settled(s); for (let i = 0; i < 8; i++) s.command(i, 'water');
  let queued = false; const served = new Set();
  until(s, () => {
    const drinking = s.actors.filter(a => a.state === 'drinking'); assert.ok(drinking.length <= 1); drinking.forEach(a => served.add(a.index));
    queued ||= s.actors.some(a => a.state === 'queued');
    return served.size === 8 && s.actors.every(a => a.state === 'working');
  }, 360);
  assert.ok(queued); assert.equal(s.owners.size, 0); assert.equal(s.waiters.length, 0);
  s.command(0, 'water'); s.command(1, 'water'); until(s, () => s.waiters.length > 0);
  s.command(1, 'return'); until(s, () => s.actors.every(a => a.state === 'working'));
  assert.equal(s.waiters.length, 0);
});

test('both washrooms use visible interiors and sinks, and pending commands wait for exit', () => {
  const s = create(); settled(s);
  for (const index of [0, 1]) {
    const a = s.actors[index]; s.command(index, 'restroom');
    until(s, () => a.state === 'openingStall');
    assert.equal(a.hidden, false); assert.equal(a.inRestroom, true);
    assert.ok(a.position.z < -12); assert.equal(s.doors[a.slot.id], 0);
    const id = a.slot.id;
    until(s, () => a.state === 'using');
    assert.equal(a.hidden, true); assert.equal(s.doors[`${id}-stall`], 0);
    s.command(index, 'water'); assert.equal(a.activity, 'restroom');
    until(s, () => a.state === 'washing');
    assert.equal(a.hidden, false); assert.deepEqual(a.position, a.slot.sink);
    assert.equal(a.pending, 'water'); assert.equal(s.owners.get(id), index);
    until(s, () => a.state === 'drinking');
    assert.equal(a.inRestroom, false); assert.equal(s.owners.has(id), false);
    assert.equal(s.doors[id], 0); assert.equal(s.doors[`${id}-stall`], 0);
    until(s, () => a.state === 'working');
  }
});
test('meeting seats are exclusive and editing reset releases all facilities', () => {
  const s = create(); settled(s); for (let i = 0; i < 4; i++) s.command(i, 'meeting');
  const attended = new Set();
  until(s, () => { const present = s.actors.filter(a => a.state === 'meeting'); assert.equal(new Set(present.map(a => a.slot.id)).size, present.length); present.forEach(a => attended.add(a.index)); return attended.size === 4 && s.actors.every(a => a.state === 'working'); }, 300);
  s.command(0, 'restroom'); until(s, () => s.actors[0].state === 'using'); s.reset();
  assert.equal(s.owners.size, 0); assert.equal(s.waiters.length, 0); assert.ok(Object.values(s.doors).every(v => v === 0)); settled(s);
});
test('invited colleagues wait for one another before the meeting starts', () => {
  const s = create(); settled(s); assert.equal(s.gather([0, 5, 6]), true);
  until(s, () => s.actors[0].state === 'meeting');
  assert.equal(s.meeting.end, null); assert.equal(s.status(s.actors[0]), '等候同事入座');
  until(s, () => !!s.meeting?.end);
  assert.ok([0, 5, 6].every(i => s.actors[i].state === 'meeting'));
  settled(s); assert.equal(s.owners.size, 0); assert.equal(s.meeting, null);
});
test('autonomous routines remain live during a ten-minute simulation', () => {
  const s = create(); s.auto = true; const visited = s.actors.map(() => new Set()), workCounts = s.actors.map(() => 0), previous = [];
  for (let i = 0; i < 6000; i++) {
    s.step(.1);
    s.actors.forEach((a, n) => { visited[n].add(a.state); if (a.state === 'working' && previous[n] !== 'working') workCounts[n]++; previous[n] = a.state; assert.equal(a.error, null); if (a.state === 'moving') assert.ok(L.walkable(a.position, s.layout), `${a.name} crosses furniture`); if (a.state === 'leaving') assert.equal(a.seated, false); });
  }
  assert.ok(workCounts.every(n => n >= 6), JSON.stringify({ workCounts, snapshot: s.snapshot() }));
  assert.ok(visited.every(states => states.has('drinking') && states.has('using') && states.has('meeting') && states.has('eating')), JSON.stringify(visited.map(v => [...v])));
});
