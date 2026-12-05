const test = require('node:test'), assert = require('node:assert/strict');
const config = require('../dist/office-3d-floor.js');
const L = require('../dist/office-3d-layout.js').create(config);

test('3F retains all 28 A01–G04 workstations with reachable seating and public areas', () => {
  assert.deepEqual(L.DEFAULT.map(d => d.id), [...'ABCDEFG'].flatMap(g => [1, 2, 3, 4].map(n => `${g}0${n}`)));
  assert.equal(L.validate(L.DEFAULT).ok, true);
  const ends = [...L.DEFAULT.map(d => L.anchor(d)), L.COFFEE, L.GLASS_SPOT, ...config.destinations];
  for (const end of ends) {
    const route = L.path(L.ENTRY, end, L.DEFAULT);
    assert.ok(route, `reachable ${JSON.stringify(end)}`);
    for (let i = 1; i < route.length; i++) assert.ok(L.clear(route[i - 1], route[i], L.DEFAULT));
  }
});

test('3F rejects missing desks, collisions, boundary overflow and blocked seating', () => {
  assert.equal(L.validate(L.DEFAULT.slice(1)).ok, false);
  let desks = L.copy(L.DEFAULT); Object.assign(desks[0], desks[1], { id: 'A01' });
  assert.match(L.validate(desks).reason, /重叠/);
  desks = L.copy(L.DEFAULT); desks[0].x = 14;
  assert.match(L.validate(desks).reason, /边界/);
  desks = L.copy(L.DEFAULT); desks[0].rotation = 0;
  assert.equal(L.validate(desks).ok, false, 'opposing desk blocks the reversed seat approach');
});
test('all fourteen default pairs have touching tabletop edges with no collision', () => {
  for (const desk of L.DEFAULT) {
    const joint = L.snap(desk, L.DEFAULT, 1e-8); assert.ok(joint, desk.id);
    assert.ok(joint.distance < 1e-8);
  }
  const old = L.copy(config.previousDesks); assert.deepEqual(L.restored(old), L.DEFAULT);
  old[0].x -= .25; assert.deepEqual(L.restored(old), old, 'custom layouts are preserved');
});

test('cutaway service wing has connected washroom interiors and excludes desks', () => {
  assert.equal(L.walkable({ x: -10, z: -15 }, L.DEFAULT), false, 'no walking outside the L-shaped slab');
  for (const room of config.restrooms) {
    const points = [L.ENTRY, room.point, room.inside, room.stallApproach, room.stallInside, room.stallApproach, room.sink, room.inside, room.point];
    for (let i = 1; i < points.length; i++) {
      const route = L.path(points[i - 1], points[i], L.DEFAULT); assert.ok(route);
      for (let j = 1; j < route.length; j++) assert.ok(L.clear(route[j - 1], route[j], L.DEFAULT));
    }
    const desks = L.copy(L.DEFAULT); Object.assign(desks[0], { x: room.minX + 2.5, z: -13.5 });
    assert.match(L.validate(desks).reason, /公共设施区/);
  }
});
test('table-edge snapping works in four directions without accepting furniture penetration', () => {
  for (let rotation = 0; rotation < 4; rotation++) {
    for (const type of ['facing', 'side']) {
      const first = { id: 'A01', x: 0, z: 0, rotation };
      const offset = L.rotate(type === 'side' ? 2.13 : 0, type === 'facing' ? -1.55 : 0, rotation);
      const second = { id: 'A02', ...offset, rotation: type === 'side' ? rotation : (rotation + 2) % 4 };
      const pair = [first, second], rules = L.create({ ...config, desks: pair, fixed: [], destinations: [], entry: { x: 0, z: 10 }, coffee: { x: 10, z: 10 }, glass: { x: -10, z: 10 } });
      assert.equal(rules.validate(pair).ok, true, `${type}/${rotation}`);
      const near = { ...first, x: .1, z: .1 }, snapped = rules.snap(near, pair);
      assert.ok(snapped); assert.ok(Math.hypot(snapped.x, snapped.z) < 1e-8);
      const bad = [{ ...first, x: offset.x * .015, z: offset.z * .015 }, second];
      assert.match(rules.validate(bad).reason, /重叠/);
    }
  }
});
