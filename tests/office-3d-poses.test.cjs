const test = require('node:test'), assert = require('node:assert/strict');
const P = require('../dist/office-3d-poses.js'), L = require('../dist/office-3d-layout.js');
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);
test('all seated drawings pin cushion contact and floor contact independently', () => {
  for (const person of ['player', 'lin']) for (let rotation = 0; rotation < 4; rotation++) for (const time of [0, .55]) {
    const frame = P.seatedFrame(rotation, time), spec = P.calibration(person, frame.index);
    const floor = { x: rotation === 0 || rotation === 3 ? .31 : -.31, y: -.28, z: -.51 };
    const hip = P.seatedVertex(...spec.hip, spec, frame.mirror, floor, .65);
    const foot = P.seatedVertex(...spec.foot, spec, frame.mirror, floor, .65);
    for (const axis of ['x', 'y', 'z']) { close(hip[axis], 0); close(foot[axis], floor[axis]); }
    const crown = P.seatedVertex(spec.hip[0], 0, spec, frame.mirror, floor, .65);
    close(crown.y, spec.torso); close(crown.z, spec.torso * .65);
  }
});
test('four orientations retain usable side entry without crossing the chair', () => {
  for (let r = 0; r < 4; r++) {
    const desks = [{ id: 'A01', x: -3, z: 0, rotation: r }, { id: 'A02', x: 1, z: 0, rotation: r }];
    assert.equal(L.validate(desks).ok, true);
    const local = L.accessPath(desks[0]).map(p => L.rotate(p.x + 3, p.z, 4 - r));
    assert.equal(local.length, 3);
    close(local[1].x, .78); close(local[2].x, .78); close(local[2].z, P.SEAT_Z);
  }
});
test('sit and stand easing lands exactly without overshoot', () => {
  close(P.ease(0), 0); close(P.ease(1), 1); close(P.ease(-2), 0); close(P.ease(2), 1);
  let previous = 0;
  for (let t = 0; t <= 1; t += .01) { const q = P.ease(t); assert.ok(q >= previous && q <= 1); previous = q; }
});
