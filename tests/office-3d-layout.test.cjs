const test = require('node:test'), assert = require('node:assert/strict');
const L = require('../dist/office-3d-layout.js');
test('default furniture leaves reachable workstations, coffee and the glass passage', () => {
  assert.equal(L.validate(L.DEFAULT).ok, true);
  for (const end of [...L.DEFAULT.map(d => L.anchor(d)), L.COFFEE, L.GLASS_SPOT]) {
    const points = L.path(L.ENTRY, end, L.DEFAULT); assert.ok(points);
    for (let i = 1; i < points.length; i++) assert.ok(L.clear(points[i - 1], points[i], L.DEFAULT));
  }
});
test('rotation transforms the seat and its approach together', () => {
  const d = { id: 'A01', x: 1, z: 2, rotation: 1 };
  assert.deepEqual(L.anchor(d), { x: 2.6, z: 2 });
  assert.deepEqual(L.anchor(d, 'seat'), { x: 1.48, z: 2 });
});
test('invalid, overlapping, outside and inaccessible arrangements are rejected', () => {
  for (const bad of [null, [], [{}], [null, L.DEFAULT[1]], [{ ...L.DEFAULT[0], x: NaN }, L.DEFAULT[1]], [L.DEFAULT[0], L.DEFAULT[0]]]) assert.equal(L.validate(bad).ok, false);
  let data = L.copy(L.DEFAULT); data[0].x = data[1].x; assert.match(L.validate(data).reason, /重叠/);
  data = L.copy(L.DEFAULT); data[0].x = -6; assert.match(L.validate(data).reason, /边界/);
  data = L.copy(L.DEFAULT); data[0].z = -2.7; assert.match(L.validate(data).reason, /重叠/);
  data = L.copy(L.DEFAULT); data[0].rotation = 1; assert.match(L.validate(data).reason, /入座通道/);
});
test('paths never cut across glass or inflate through furniture corners', () => {
  const start = { x: -1.75, z: -1.6 }, end = { x: -1.75, z: -3.65 };
  assert.equal(L.clear(start, end, L.DEFAULT), false);
  const points = L.path(start, end, L.DEFAULT); assert.ok(points?.length > 2);
  for (let i = 1; i < points.length; i++) assert.ok(L.clear(points[i - 1], points[i], L.DEFAULT));
  assert.equal(L.path(L.ENTRY, { x: -2.65, z: 0 }, L.DEFAULT), null);
});
