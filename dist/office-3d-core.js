/* Rear service wing, shown as an architectural cutaway at the fixed camera angle. */
export function buildServiceCore(kit) {
  const { THREE, room, mats, box, cylinder, mesh, material, floorText, config, plaque, doors } = kit;
  const tile = material('#d7ded6'), grout = material('#bac8bf'), ceramic = material('#f7f4e9'), chrome = material('#91aaa3', { metalness: .35, roughness: .25 });
  const mirror = material('#bdd4d3', { metalness: .5, roughness: .18 }), dark = material('#61756c');
  // The building footprint extends only behind the service core, preserving the
  // existing office and its saved workstation coordinates.
  box(room, 19.8, .38, 5.8, 4.2, -.22, -14.8, mats.edge);
  box(room, 19.6, .07, 5.6, 4.2, -.035, -14.8, tile, false);
  box(room, 19.8, 2.5, .16, 4.2, 1.22, -17.64, mats.wall);
  for (const x of [-5.65, 14.04]) box(room, .14, .65, 5.65, x, .31, -14.8, mats.wall);
  for (let x = -5.5; x < 14; x += .5) box(room, .01, .004, 5.5, x, .007, -14.8, grout, false);
  for (let z = -17.5; z < -12; z += .5) box(room, 19.5, .004, .01, 4.2, .007, z, grout, false);
  // Open-top cabins sit behind real sliding-door openings.
  for (const [i, x] of [-4.1, -2.4, -.7].entries()) {
    box(room, 1.45, .045, 1.85, x, .025, -12.72, chrome, false);
    box(room, 1.5, 1.85, .08, x, .95, -13.62, dark);
    for (const xx of [x - .74, x + .74]) {
      box(room, .075, .7, 1.85, xx, .36, -12.72, chrome);
      box(room, .065, 2.42, .14, xx, 1.22, -11.87, mats.trim);
    }
    box(room, 1.55, .1, .14, x, 2.42, -11.87, mats.trim);
    box(room, 1.12, .035, .055, x, 1.04, -13.55, chrome);
    box(room, .16, .45, .035, x + .48, 1.35, -13.56, chrome);
    for (let n = 0; n < 3; n++) box(room, .025, .025, .025, x + .48, 1.23 + n * .1, -13.53, mats.gold);
    const leaves = new THREE.Group(); leaves.userData.dynamic = true; room.add(leaves);
    const left = box(leaves, .645, 2.26, .05, x - .33, 1.18, -11.72, chrome), right = box(leaves, .645, 2.26, .05, x + .33, 1.18, -11.72, chrome);
    doors.set(`lift${i}`, value => { left.scale.x = right.scale.x = 1 - value; left.position.x = x - .33 - value * .3225; right.position.x = x + .33 + value * .3225; left.visible = right.visible = value < .999; });
    box(room, .36, .18, .025, x, 2.6, -11.82, dark); plaque('03 ↑', x, 2.6, -11.8, .34);
    box(room, .075, .18, .03, x + .82, 1.08, -11.76, mats.gold);
    floorText(`LIFT 0${i + 1}`, x, -12.7, 1.15, '#586f62');
  }
  // Service risers behind the lift bank; they give the rear wall an actual use.
  for (const x of [-4.65, -3.1, -1.55]) {
    box(room, 1.28, 1.7, .55, x, .87, -17.15, mats.trim);
    box(room, 1.18, 1.58, .035, x, .89, -16.86, material('#b7c4b8'));
    for (let n = 0; n < 5; n++) box(room, .8, .018, .02, x, 1.28 + n * .065, -16.835, dark);
    box(room, .035, .2, .025, x + .4, .85, -16.82, mats.gold);
  }
  floorText('BUILDING SERVICES', -2.8, -15.55, 4, '#7d8c7d');
  // Two flights and a landing, with the near wall cut down to expose the steps.
  box(room, .12, .7, 5.6, .03, .34, -14.8, mats.wall);
  for (let i = 0; i < 7; i++) {
    const z = -12.6 - i * .32, h = .16 * (i + 1);
    box(room, 1.03, h, .32, .75, h / 2, z, mats.wall);
    box(room, 1.03, .025, .045, .75, h + .014, z + .135, mats.trim);
    const up = 1.28 + .16 * (7 - i);
    box(room, 1.03, .14, .32, 2.2, up, z, mats.wall);
    box(room, 1.03, .025, .045, 2.2, up + .084, z - .135, mats.trim);
  }
  box(room, 2.56, .16, .8, 1.48, 1.2, -15.25, mats.wall);
  for (let i = 0; i < 4; i++) {
    const z = -12.6 - i * .6, h = .2 + i * .3;
    cylinder(room, .025, .025, .75, 1.31, h + .375, z, mats.trim, 8);
  }
  const rail = box(room, .045, .045, 2.2, 1.31, 1.28, -13.57, mats.trim); rail.rotation.x = .46;
  box(room, 2.55, .04, .04, 1.48, 1.93, -15.56, mats.trim);
  for (const x of [.25, 2.7]) cylinder(room, .025, .025, .7, x, 1.58, -15.56, mats.trim, 8);
  plaque('STAIRS / 03 → 04', 1.5, 1.78, -17.53, 2.3);
  box(room, .6, .24, .05, 1.5, 2.25, -17.52, material('#658d75')); plaque('EXIT', 1.5, 2.25, -17.48, .5);
  floorText('STAIRS', 1.5, -11.65, 2.15, '#6e8673');
  // Both washrooms share the same geometry/nav data. The front and dividing
  // walls are deliberately low; furniture is visible without rotating the view.
  for (const f of config.fixed.filter(f => f.id.startsWith('wc-wall-'))) {
    box(room, f.w, .72, f.d, f.x, .35, f.z, mats.wall);
    box(room, f.w + .025, .025, f.d, f.x, .72, f.z, grout);
  }
  for (const r of config.restrooms) {
    const accent = material(r.color);
    box(room, r.maxX - r.minX - .14, .02, 5.4, (r.minX + r.maxX) / 2, .014, -14.8, material(r.id === 'mensRoom' ? '#e0e8e0' : '#eee3d8'), false);
    for (const f of config.fixed.filter(f => f.id.startsWith(`${r.id}-front-`) || f.id.startsWith(`${r.id}-partition-`))) {
      const height = f.kind === 'wall' ? .5 : f.id.includes('partition') ? .92 : .72;
      box(room, f.w, height, f.d, f.x, height / 2, f.z, accent);
      box(room, f.w + .01, .025, f.d + .015, f.x, height + .01, f.z, grout);
    }
    // A low, operable entrance leaf is part of the cutaway, not a hidden portal.
    function door(id, x, z, width, height, moving) {
      const hinge = new THREE.Group(); hinge.position.set(x - width / 2, 0, z); hinge.userData.dynamic = moving; room.add(hinge);
      box(hinge, width, height, .045, width / 2, height / 2 + .04, 0, accent);
      box(hinge, .055, .035, .04, width - .12, height * .7, .04, mats.gold);
      if (moving) doors.set(id, value => { hinge.rotation.y = -value * Math.PI * .48; });
      return hinge;
    }
    door(r.id, r.doorX, -12, 1.18, .62, true);
    r.stalls.forEach((s, i) => {
      door(`${r.id}-stall`, s.x, -15.4, .78, .72, i === 0);
      // Tank, pedestal, bowl and a visible seat ring.
      box(room, .42, .62, .22, s.x, .34, -17.18, ceramic);
      box(room, .19, .025, .075, s.x, .665, -17.18, chrome);
      cylinder(room, .17, .12, .3, s.x, .18, -16.82, ceramic);
      const bowl = mesh(new THREE.SphereGeometry(1, 16, 10), ceramic, room, s.x, .36, -16.82); bowl.scale.set(.25, .18, .34);
      const seat = mesh(new THREE.TorusGeometry(.19, .035, 8, 24), ceramic, room, s.x, .515, -16.79); seat.rotation.x = Math.PI / 2; seat.scale.y = 1.35;
      const water = cylinder(room, .155, .155, .014, s.x, .49, -16.79, material('#a8c7c7')); water.scale.z = 1.3;
      box(room, .09, .12, .11, s.x - .58, .57, -16.38, ceramic);
      floorText(`0${i + 1}`, s.x, -15.12, .7, '#8a9785');
    });
    // Double vanity with two basins, taps, mirrors, soap and a hand dryer.
    const x = r.maxX - .35;
    box(room, .6, .73, 1.9, x, .38, -13.45, mats.wood); box(room, .65, .07, 2, x, .79, -13.45, ceramic);
    for (const z of [-13, -13.9]) {
      const inset = cylinder(room, .2, .17, .026, x, .835, z, mirror); inset.scale.x = .78;
      const rim = mesh(new THREE.TorusGeometry(.19, .025, 8, 24), ceramic, room, x, .86, z); rim.rotation.x = Math.PI / 2; rim.scale.x = .8;
      cylinder(room, .018, .018, .21, x + .19, .94, z, chrome, 8); box(room, .17, .025, .025, x + .12, 1.04, z, chrome);
      box(room, .07, .75, .69, r.maxX - .1, 1.47, z, ceramic); box(room, .079, .65, .59, r.maxX - .1, 1.47, z, mirror);
    }
    cylinder(room, .04, .04, .12, x - .12, .9, -13.43, accent, 8);
    box(room, .18, .26, .22, r.maxX - .17, .98, -12.3, ceramic);
    box(room, .26, .44, .26, r.maxX - .27, .23, -14.65, dark);
    plaque(r.label, (r.minX + r.maxX) / 2, 1.96, -17.53, 3.2);
    floorText(r.label, r.minX + 2.15, -13.5, 2.65, '#788d80');
    floorText(r.name, r.doorX, -11.45, 1.8, '#6c8273');
  }
  // Janitorial cupboard at the end of the corridor, open at the top as well.
  box(room, .8, 1.5, .55, 13.5, .77, -17.1, mats.trim);
  cylinder(room, .19, .16, .3, 13.5, .17, -15.7, material('#b4c8bd'));
  cylinder(room, .023, .023, 1.4, 13.55, .75, -15.7, mats.wood, 8);
  box(room, .32, .09, .16, 13.55, .14, -15.7, ceramic);
  plaque('CLEAN', 13.5, 1.8, -17.53, .85);
  return { restrooms: config.restrooms.length, cubicles: config.restrooms.reduce((n, r) => n + r.stalls.length, 0), sinks: 4, lifts: 3, stairs: true };
}
