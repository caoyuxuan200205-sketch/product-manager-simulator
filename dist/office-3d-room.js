/* Code-built 3F architecture. Coordinates and footprints are in office-3d-floor.js. */
import { buildServiceCore } from './office-3d-core.js?v=core-3';
export function buildOfficeFloor(kit) {
  const { THREE, room, scene, mats, box, cylinder, ball, mesh, material, textTexture, floorText, config } = kit;
  const carpet = material('#c5c9c3'), tile = material('#dedfd4'), metal = material('#8e9c92'), darkGlass = material('#73938b', { transparent: true, opacity: .18, depthWrite: false });
  const sage = material('#8faaa0'), rust = material('#bda482'), seam = material('#b4bcb3');
  const doors = new Map();
  box(room, 28.2, .38, 24.2, 0, -.22, 0, mats.edge);
  box(room, 28, .07, 24, 0, -.035, 0, carpet, false);
  // Carpet tile weave is geometry with shared materials, merged once after construction.
  for (let z = -11.5; z < 12; z += .5) box(room, 27.96, .004, .012, 0, .003, z, seam, false);
  for (let x = -13; x < 14; x += 1) box(room, .012, .004, 23.96, x, .003, 0, seam, false);
  box(room, 8.45, 2.85, .18, -9.825, 1.38, -12.03, mats.wall);
  box(room, .18, 1.2, 24.1, -14.03, .55, 0, mats.wall);
  box(room, 8.35, .08, .05, -9.825, .055, -11.91, mats.trim);
  box(room, .05, .08, 23.95, -13.91, .055, 0, mats.trim);
  // Rear shared circulation uses pale stone instead of carpet.
  box(room, 18.05, .022, 5.2, 4.85, .016, -9.35, tile, false);
  for (let x = -4; x < 14; x += 1.5) box(room, .009, .004, 5.15, x, .03, -9.35, seam, false);
  function plaque(text, x, y, z, width, parent = room, rotation = 0) {
    const p = mesh(new THREE.PlaneGeometry(width, width / 4), new THREE.MeshBasicMaterial({ map: textTexture(text), transparent: true, depthWrite: false }), parent, x, y, z, false); p.rotation.y = rotation; return p;
  }
  function plant(x, z, scale = 1, y = 0) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(scale); room.add(g);
    cylinder(g, .27, .21, .5, 0, .25, 0, mats.pot); cylinder(g, .24, .24, .025, 0, .51, 0, mats.soil);
    cylinder(g, .018, .025, .8, 0, .85, 0, mats.trim, 6);
    for (let i = 0; i < 8; i++) { const a = i * 2.4, leaf = ball(g, Math.cos(a) * .2, .8 + i * .085, Math.sin(a) * .2, .11, .29, .065, i % 2 ? mats.leaf : mats.leafLight); leaf.rotation.set(Math.sin(a) * .7, -a, Math.cos(a) * .65); }
  }
  function chair(x, z, rotation = 0, parent = room, color = sage) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotation; parent.add(g);
    box(g, .52, .1, .5, 0, .5, 0, color); box(g, .52, .52, .07, 0, .79, .22, color);
    for (const xx of [-.21, .21]) for (const zz of [-.19, .19]) box(g, .035, .46, .035, xx, .25, zz, mats.trim);
    return g;
  }
  function glassWall(x, z, length, alongZ = false) {
    const g = new THREE.Group(); g.position.set(x, 0, z); if (alongZ) g.rotation.y = Math.PI / 2; room.add(g);
    const count = Math.ceil(length / 1.45), cell = length / count;
    for (let i = 0; i <= count; i++) {
      const xx = -length / 2 + cell * i;
      box(g, .045, 2.55, .065, xx, 1.275, 0, mats.trim);
      if (i < count) { box(g, cell - .05, 2.44, .027, xx + cell / 2, 1.3, 0, mats.glass, false); box(g, cell - .05, .085, .03, xx + cell / 2, 1.13, 0, darkGlass, false); }
    }
    box(g, length, .045, .065, 0, 2.55, 0, mats.trim); box(g, length, .055, .08, 0, .05, 0, mats.trim);
  }
  // A door-sized opening is shared by the glass model and navigation footprint.
  glassWall(-11.35, -6.8, 4.3); glassWall(-6.85, -6.8, 1.5); glassWall(-6.1, -9.2, 4.8, true);
  box(room, 7.3, .023, 4.55, -9.85, .016, -9.38, material('#d6d2be'), false);
  box(room, 3.8, .09, 1.25, -10.1, .79, -9.4, mats.desk);
  for (const x of [-11.5, -8.7]) box(room, .1, .75, .9, x, .4, -9.4, mats.leg);
  for (const x of [-11.25, -10.1, -8.95]) { chair(x, -10.55, Math.PI); chair(x, -8.25); }
  chair(-12.45, -9.4, -Math.PI / 2); chair(-7.75, -9.4, Math.PI / 2);
  for (const x of [-11.25, -10.1, -8.95]) { box(room, .25, .012, .32, x, .846, -9.1, mats.paper); cylinder(room, .055, .04, .09, x + .25, .888, -9.52, mats.paper); }
  box(room, 2.5, 1.3, .09, -10.1, 1.75, -11.87, mats.dark);
  box(room, 2.36, 1.16, .025, -10.1, 1.75, -11.81, mats.screen, false);
  plaque('NEXT / PRODUCT', -10.1, 1.75, -11.79, 2.1);
  floorText('MEETING / 08', -10.6, -7.2, 3.2, '#728474');
  plant(-13.1, -11.1, 1.1);
  const core = buildServiceCore({ ...kit, plaque, doors });
  floorText('03 / PRODUCT & COLLABORATION', -2.1, -9.25, 5.8, '#778674');
  // Pantry shifted forward to keep the washroom corridor clear.
  const pantry = new THREE.Group(); pantry.position.z = config.pantryOffsetZ; room.add(pantry);
  box(pantry, 5.6, .85, .9, 10.2, .43, -11, mats.wood); box(pantry, 5.74, .075, 1, 10.2, .89, -11, mats.paper);
  for (let x = 7.9; x <= 12.5; x += .75) { box(pantry, .012, .66, .02, x, .45, -10.54, mats.trim); box(pantry, .13, .025, .02, x + .25, .74, -10.52, mats.gold); }
  box(pantry, .8, .025, .5, 8.15, .935, -11, metal); cylinder(pantry, .018, .018, .3, 8.2, 1.07, -11.23, mats.trim, 8);
  box(pantry, .035, .035, .22, 8.2, 1.21, -11.13, mats.trim);
  box(pantry, .6, .6, .46, 10.8, 1.23, -10.96, mats.dark); box(pantry, .43, .17, .02, 10.8, 1.4, -10.72, mats.screen);
  cylinder(pantry, .055, .04, .1, 10.8, 1, -10.64, mats.paper);
  box(pantry, .68, 1.78, .66, 12.55, .91, -11.02, metal); box(pantry, .025, .5, .04, 12.8, 1.05, -10.65, mats.dark);
  box(pantry, 4.2, .83, 1, 10.2, .44, -7.4, mats.wall); box(pantry, 4.45, .09, 1.15, 10.2, .9, -7.4, mats.desk);
  for (const x of [8.8, 9.75, 10.7, 11.65]) { const c = chair(x, -6.25, 0, pantry, rust); c.scale.set(.85, 1.2, .85); cylinder(pantry, .06, .045, .1, x, 1, -7.25, mats.paper); }
  plant(9.3, -11 + config.pantryOffsetZ, .35, .93); plant(11.65, -11 + config.pantryOffsetZ, .4, .93);
  floorText('PANTRY / COFFEE & IDEAS', 10.1, -5.6 + config.pantryOffsetZ, 4.4, '#75816a');
  // Lounge: sofa, table, armchair and a soft rug by the right edge.
  box(room, 3.4, .02, 6, 11.95, .018, 4.1, material('#d2c6a6'), false);
  box(room, 1.1, .36, 3.15, 12.45, .34, 3.8, mats.sofa); box(room, .2, .75, 3.25, 12.96, .67, 3.8, mats.sofa);
  for (const z of [2.3, 5.3]) box(room, 1.2, .58, .2, 12.45, .6, z, mats.sofa);
  for (const z of [2.85, 3.8, 4.75]) { box(room, .88, .17, .87, 12.39, .61, z, mats.cushion); box(room, .15, .36, .58, 12.74, .94, z, sage).rotation.z = .16; }
  box(room, .75, .07, 1.7, 10.85, .44, 3.8, mats.desk); for (const z of [3.2, 4.4]) box(room, .05, .41, .05, 10.85, .22, z, mats.trim);
  box(room, .26, .026, .36, 10.85, .49, 3.9, sage).rotation.y = .1; plant(10.9, 3.3, .22, .48);
  const loungeChair = chair(12.1, 6.4, 0, room, sage); loungeChair.scale.set(1.6, 1, 1.6);
  floorText('LOUNGE', 11.5, 7.3, 2.6, '#858974');
  // Three phone booths on the left. Opaque sides, glass fronts and a tiny stool.
  for (const z of [-5.2, -3.7, -2.2]) {
    box(room, 1.5, .08, 1.3, -12.5, .06, z, mats.wood); box(room, 1.55, .1, 1.35, -12.5, 2.15, z, mats.trim);
    box(room, .08, 2.1, 1.3, -13.2, 1.1, z, mats.wood);
    for (const zz of [z - .64, z + .64]) box(room, 1.48, 2.1, .07, -12.5, 1.1, zz, mats.wood);
    box(room, .028, 1.96, 1.19, -11.76, 1.1, z, darkGlass, false);
    box(room, .035, .25, .035, -11.7, 1.02, z + .38, mats.gold);
    cylinder(room, .19, .19, .09, -12.5, .58, z, mats.desk); cylinder(room, .035, .035, .52, -12.5, .3, z, mats.trim, 8);
  }
  // Printer and storage on the left, low reception console near the front corner.
  box(room, 1.1, .9, 2.8, -12.55, .46, 7, mats.wood); box(room, 1.16, .06, 2.88, -12.55, .94, 7, mats.paper);
  box(room, .72, .42, .85, -12.5, 1.18, 6.7, mats.dark); box(room, .65, .04, .72, -12.5, 1.4, 6.7, mats.leg);
  box(room, .15, .15, .025, -12.11, 1.31, 6.55, mats.screen).rotation.y = Math.PI / 2;
  plant(-12.55, 7.9, .4, .98); floorText('PRINT / SHARE', -11.3, 8.5, 2.8, '#778674');
  box(room, 3.4, .95, 1.2, 11, .48, 10.5, mats.wood); box(room, 3.5, .08, 1.25, 11, 1, 10.5, mats.paper);
  plaque('PRODUCT STUDIO / 03', 11, .64, 11.115, 2.7); plant(12.15, 10.5, .5, 1.05);
  plant(-13.15, .15, 1.15); plant(12.9, -.2, 1.25); plant(12.7, 8, 1.1);
  // Group identifiers are on the floor, keeping the overview legible at scale.
  for (const p of config.pods) {
    floorText(`${p.id} / ${p.name}`, p.x, p.z + 2.65, 3, '#738471');
  }
  floorText('03 / PRODUCT TEAM', -.7, 11.65, 5, '#7b8677');
  return { zones: config.zones, doors, core };
}
