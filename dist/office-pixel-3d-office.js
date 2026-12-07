/* 3F–5F Office Floor 3D Voxel Scene:
 * Phone booths, glass meeting room, pantry & island, pods A–G (with 3F live decor styles),
 * right lounge, bookshelves, printer credenza, and front reception corner.
 */
import { SLOPE } from './office-pixel-3d-kit.js';
import { applyGrain } from './office-pixel-3d-grain.js';

const iso = ([x, y]) => [(x + y / SLOPE) / 2, (x - y / SLOPE) / 2];
const screen = ([u, v]) => [u + v, (u - v) * SLOPE];
const DESK_TOP_H = 39;

// Exact chair coordinates from Office.PODS (1536 × 1024)
const POD_CHAIRS = [
  ['A', [[618, 420], [671, 393], [684, 476], [752, 442]]],
  ['B', [[908, 426], [961, 398], [980, 476], [1048, 444]]],
  ['C', [[397, 527], [450, 497], [462, 582], [536, 548]]],
  ['D', [[707, 544], [762, 514], [772, 598], [840, 559]]],
  ['E', [[1023, 547], [1078, 517], [1088, 604], [1158, 563]]],
  ['F', [[513, 649], [569, 619], [581, 708], [651, 668]]],
  ['G', [[829, 664], [880, 630], [896, 718], [967, 677]]]
];

// 5 Desk Style Themes matching OfficeDecor.DESK_STYLES on 3F
const DESK_THEMES = {
  standard: { top: '#f5f3ec', side: '#c89862', drawer: '#efece3', divider: '#6d757d', chair: '#3b4048', base: '#262b31', trim: '#8a929a' },
  walnut:   { top: '#785139', side: '#5a3b28', drawer: '#43484f', divider: '#383d44', chair: '#353940', base: '#23272d', trim: '#9aa0a6' },
  nordic:   { top: '#f7f1e3', side: '#dbc39f', drawer: '#f3ede0', divider: '#cfc5b4', chair: '#d6cbb8', base: '#8c8376', trim: '#dfd6c5' },
  tech:     { top: '#3c424b', side: '#2b3038', drawer: '#343a43', divider: '#545d68', chair: '#262b32', base: '#8d96a0', trim: '#aab4bf' },
  taupe:    { top: '#b8a898', side: '#856e5b', drawer: '#a69686', divider: '#6c5a4b', chair: '#9e6b43', base: '#4a3c31', trim: '#8b735c' }
};

export function buildOfficeInterior(kit, shared, floorNum) {
  const { THREE, palette, textures, mat, polySlab, isoBox, segBox, archWall, archColumn, curtainWall, cyl, voxelPlant, planterTrough } = kit;
  const group = new THREE.Group();
  kit.scene.add(group);

  // 1. Left Exterior Wall: Corner Column + 6-Bay Window + 4 Soundproof Phone Booths + Locker Cabinet
  archColumn(group, 48, 548, 18, 18, 0, 114);
  voxelPlant(group, 72, 566, 1.2, { scale: 1.0, potH: 18 });
  curtainWall(group, [58, 536], [308, 400], 0, 110, 6, { coping: true });

  // 4 Soundproof Phone Booths along left wall
  const boothWarmWood = mat('#d9a86c', { roughness: 0.78, emissive: '#b87d38', emissiveIntensity: 0.22 });
  for (let i = 0; i < 4; i++) {
    const bx = 112 + i * 48;
    const by = 528 - i * 26.2;
    // Floor base, warm-lit oak interior liner, sage-olive outer casing, roof cap
    isoBox(group, bx, by, 21, 21, 1.2, 5, palette.woodWarm);
    isoBox(group, bx - 8, by - 4.5, 20, 3, 5, 86, boothWarmWood);
    isoBox(group, bx - 9.5, by - 5.5, 21, 2.5, 1.2, 88, palette.boothGreen);
    // Side walls of booth
    isoBox(group, bx - 9, by + 6, 3, 20, 1.2, 88, palette.boothGreen);
    isoBox(group, bx + 9, by - 4, 3, 20, 1.2, 88, palette.boothGreen);
    // Roof cap + warm interior downlight
    isoBox(group, bx, by, 22, 22, 86, 92, palette.boothGreen);
    isoBox(group, bx, by, 7, 7, 84.5, 86.2, palette.lampGlow, { cast: false, receive: false });
    // Small round café table + stool inside booth
    cyl(group, bx + 1, by + 2, 7.2, 26, 29, palette.woodOak);
    cyl(group, bx + 1, by + 2, 1.8, 4, 26, palette.frameSlate);
    cyl(group, bx - 3, by + 6, 4.5, 16, 19, palette.deskWhite);
    cyl(group, bx - 3, by + 6, 1.4, 4, 16, palette.frameSlate);
    // Front glass door frame + glass + gold handle
    segBox(group, [bx - 6, by + 16], [bx + 15, by + 4], 2.2, 4, 85, palette.glassClear, { cast: false, receive: false });
    segBox(group, [bx - 7, by + 16.5], [bx + 16, by + 3.5], 2.8, 83, 86, palette.frameSlate);
    isoBox(group, bx + 11, by + 7, 1.8, 1.8, 38, 46, palette.goldBrass, { cast: false });
  }

  // Tall 2-door storage locker cabinet next to phone booths + 2 plants on top
  isoBox(group, 298, 422, 22, 17, 1.2, 74, palette.wallCreamBright);
  isoBox(group, 298, 422, 23, 18, 74, 78, palette.woodOak);
  segBox(group, [298, 430], [298, 430], 2, 6, 72, palette.copingDark, { cast: false });
  isoBox(group, 304, 429, 1.5, 3, 36, 42, palette.steelDark, { cast: false });
  voxelPlant(group, 291, 425, 78, { scale: 0.56, potH: 10 });
  voxelPlant(group, 306, 417, 78, { scale: 0.58, potH: 10 });

  // Structural column between lockers and glass meeting room
  archColumn(group, 316, 396, 18, 18, 0, 114);

  // 2. Glass Meeting Room (exact MEETING_ROOM = [[318,382],[519,271],[650,343],[431,463]])
  // Subtle teal-tinted conference zone floor pad
  polySlab(group, [[322, 382], [519, 273], [648, 343], [431, 461]], 1.2, 2.0, mat('#b4cbc6', { roughness: 0.86 }), { cast: false });
  // Solid cream rear wall behind TV (322,382 -> 516,274) + wall-mounted conference TV offset forward into room!
  archWall(group, [322, 382], [516, 274], 8, 0, 108);
  segBox(group, [414, 336], [464, 308], 3.5, 50, 86, palette.monitorDark);
  segBox(group, [417, 335.5], [461, 310.8], 4.2, 53, 83, palette.monitorScreen, { cast: false });

  // Glass walls: back-right (519,271 -> 650,343), front-right with doorway DOOR=[[573,385],[608,366]], front-left (318,382 -> 431,463)
  curtainWall(group, [519, 271], [650, 343], 2, 102, 3, { glassMat: palette.glassPartition, transomRatio: 0 });
  curtainWall(group, [650, 343], [608, 366], 2, 102, 1, { glassMat: palette.glassPartition, transomRatio: 0 });
  // Door header beam across [608,366] -> [573,385]
  segBox(group, [608, 366], [573, 385], 5.5, 96, 102, palette.frameSlate);
  curtainWall(group, [573, 385], [431, 463], 2, 102, 3, { glassMat: palette.glassPartition, transomRatio: 0 });
  curtainWall(group, [322, 384], [431, 463], 2, 102, 3, { glassMat: palette.glassPartition, transomRatio: 0 });

  // Long oak conference table + 8 sage conference chairs + centerpiece plant
  polySlab(group, [[428, 334], [514, 287], [568, 317], [482, 364]], 27, 32, palette.woodOak);
  isoBox(group, 468, 332, 8, 16, 2, 27, palette.frameSlate);
  isoBox(group, 528, 299, 8, 16, 2, 27, palette.frameSlate);
  voxelPlant(group, 498, 325, 32, { scale: 0.48, potH: 9, potRound: true });
  for (let i = 0; i < 4; i++) {
    const t = (i + 0.5) / 4;
    // Back-left 4 chairs
    const bx = 432 + 80 * t - 10, by = 328 - 44 * t - 6;
    isoBox(group, bx, by, 10, 10, 15, 19, palette.sageChair);
    isoBox(group, bx - 4, by - 3, 10, 3, 19, 31, palette.sageDark);
    isoBox(group, bx, by, 3, 3, 2, 15, palette.chairBase);
    // Front-right 4 chairs
    const fx = 486 + 80 * t + 10, fy = 358 - 44 * t + 6;
    isoBox(group, fx, fy, 10, 10, 15, 19, palette.sageChair);
    isoBox(group, fx + 4, fy + 3, 10, 3, 19, 31, palette.sageDark);
    isoBox(group, fx, fy, 3, 3, 2, 15, palette.chairBase);
  }
  // Meeting room plants + front breakout table, 2 terracotta chairs & glowing globe floor lamp!
  voxelPlant(group, 502, 278, 2, { scale: 0.78, potH: 15 });
  voxelPlant(group, 616, 348, 2, { scale: 0.82, potH: 16 });
  voxelPlant(group, 346, 392, 2, { scale: 0.85, potH: 16, tall: true });
  cyl(group, 405, 412, 16, 23, 27, palette.woodOak);
  cyl(group, 405, 412, 3, 2, 23, palette.frameSlate);
  for (const [cx, cy, backDx, backDy] of [[382, 422, -4, 3], [428, 414, 4, -2]]) {
    isoBox(group, cx, cy, 11, 11, 14, 19, palette.terracotta);
    isoBox(group, cx + backDx, cy + backDy, 11, 3.5, 19, 32, palette.terracotta);
    isoBox(group, cx, cy, 7, 7, 2, 14, palette.woodWarm);
  }
  // Glowing globe floor lamp in breakout corner
  cyl(group, 406, 398, 1.5, 27, 56, palette.frameSlate, { cast: false });
  cyl(group, 406, 398, 8.5, 54, 66, palette.lampGlow, { cast: false, receive: false });

  // L-shaped wood planter outside upper-right of meeting room
  planterTrough(group, [646, 278], [682, 298], 18, 1.2, 34, palette.woodOak, 2, 0.95);
  isoBox(group, 696, 286, 16, 16, 1.2, 36, palette.wallCreamBright);

  // 3. Pantry, Espresso Counter & Waterfall Island (x: 790..1180, y: 225..420)
  // Cheek wall & column behind fridge
  archWall(group, [934, 258], [982, 232], 9, 0, 96);
  // Low glass/slate backsplash wall behind counter (988,242 -> 1168,342) + herb shelf
  curtainWall(group, [988, 242], [1168, 342], 2, 86, 4, { glassMat: palette.glassWindow, transomRatio: 0.45, coping: true });
  segBox(group, [996, 252], [1158, 342], 9, 54, 57, palette.woodOak);
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.5) / 6;
    voxelPlant(group, 1002 + 150 * t, 255 + 84 * t, 57, { scale: 0.42, potH: 8, potMat: palette.potWood });
  }

  // Brushed stainless double-door refrigerator
  isoBox(group, 962, 292, 20, 22, 1.2, 74, palette.brushedFridge);
  segBox(group, [954, 298], [970, 307], 21, 30, 31.5, palette.copingDark, { cast: false });
  isoBox(group, 960, 302, 1.6, 1.6, 36, 62, palette.steelBright, { cast: false });
  isoBox(group, 965, 305, 1.6, 1.6, 36, 62, palette.steelBright, { cast: false });

  // Long oak pantry cabinet + cream stone countertop (986,312 -> 1160,408)
  segBox(group, [986, 312], [1160, 408], 24, 1.2, 33, palette.woodOak);
  segBox(group, [985, 311.5], [1161, 408.5], 26, 33, 37, palette.counterCream);
  // Built-in stainless dishwasher front
  segBox(group, [1082, 369], [1106, 382], 24.8, 3, 32, palette.brushedFridge);
  // 2 dark espresso / coffee machines on left of counter
  for (const [mx, my] of [[1002, 321], [1024, 333]]) {
    isoBox(group, mx, my, 12, 13, 37, 58, palette.monitorDark);
    isoBox(group, mx + 2, my + 2, 8, 4, 49, 55, palette.steelBright, { cast: false });
    cyl(group, mx + 2, my + 3, 2.2, 37, 42, palette.ceramicWhite, { cast: false });
  }
  // Recessed dark kitchen sink + gooseneck chrome tap
  segBox(group, [1066, 356], [1092, 371], 14, 35.5, 37.4, palette.frameSlate, { cast: false });
  isoBox(group, 1082, 358, 2, 2, 37, 49, palette.steelBright, { cast: false });
  isoBox(group, 1079, 361, 2, 5, 47, 49.5, palette.steelBright, { cast: false });
  // Tall plant at right end of pantry counter + plant behind island
  voxelPlant(group, 1164, 412, 1.2, { scale: 0.92, potH: 17 });
  voxelPlant(group, 906, 282, 1.2, { scale: 0.95, potH: 17, tall: true });

  // White waterfall Pantry Island (792,286 -> 940,378) + wood inner apron + 4 bar stools + orange bowl & boxes
  polySlab(group, [[792, 286], [848, 255], [964, 319], [908, 352]], 32, 37, palette.counterCream);
  polySlab(group, [[792, 286], [848, 255], [858, 261], [802, 292]], 1.2, 32, palette.counterCream);
  polySlab(group, [[898, 346], [954, 313], [964, 319], [908, 352]], 1.2, 32, palette.counterCream);
  segBox(group, [804, 286], [904, 342], 24, 1.2, 32, palette.woodOak);
  // Stacked parcel boxes & fruit bowl of oranges on island
  isoBox(group, 862, 286, 12, 12, 37, 45, palette.woodLight);
  isoBox(group, 862, 286, 10, 10, 45, 51, palette.woodOak);
  cyl(group, 912, 316, 8.5, 37, 40.5, palette.frameSlate);
  for (const [ox, oy, oz] of [[-2, -1, 41], [3, 0, 41], [0, 2, 41], [0, 0, 43.5]]) {
    isoBox(group, 912 + ox, 316 + oy, 3.2, 3.2, oz - 1.5, oz + 2, palette.terracotta, { cast: false });
  }
  // 4 green bar stools along front-left of island
  for (let i = 0; i < 4; i++) {
    const sx = 804 + i * 26, sy = 304 + i * 14.5;
    isoBox(group, sx, sy, 10, 10, 22, 25.5, palette.sageChair);
    isoBox(group, sx - 3, sy + 2, 10, 2.5, 25.5, 32, palette.sageDark);
    isoBox(group, sx, sy, 8, 8, 1.2, 22, palette.chairBase);
  }

  // 4. Seven 4-Person Workstation Pods (A–G) — exact geometry matching Office.PODS & OfficeWalk!
  const podStylers = new Map();

  for (const [podId, chairs] of POD_CHAIRS) {
    const podGroup = new THREE.Group();
    podGroup.userData.dynamic = floorNum === 3; // allow per-pod live decor swap on 3F!
    group.add(podGroup);

    const podMat = (color, grainKind, strength, extra = {}) => {
      if (floorNum !== 3) return mat(color, { roughness: 0.76, grainKind, grainStrength: strength, ...extra });
      const m = new THREE.MeshStandardMaterial({ color, roughness: 0.76, metalness: 0.02, ...extra });
      return applyGrain(m, { kind: grainKind, strength });
    };
    const topMat = podMat(DESK_THEMES.standard.top, 'stone', 0.07, { roughness: 0.72 });
    const sideMat = podMat(DESK_THEMES.standard.side, 'wood', 0.12, { roughness: 0.78 });
    const drawerMat = podMat(DESK_THEMES.standard.drawer, 'stone', 0.075, { roughness: 0.76 });
    const dividerMat = podMat(DESK_THEMES.standard.divider, 'fabric', 0.105, { roughness: 0.84 });
    const chairMat = podMat(DESK_THEMES.standard.chair, 'fabric', 0.11, { roughness: 0.76 });
    const chairBaseMat = podMat(DESK_THEMES.standard.base, 'metal', 0.07, { roughness: 0.6, metalness: 0.22 });
    const trimMat = podMat(DESK_THEMES.standard.trim, 'metal', 0.065, { roughness: 0.65, metalness: 0.18 });

    // Compute exact pod table UV box identical to OfficeWalk.buildMap!
    const seats = chairs.map(([cx, cy], idx) => {
      const foot = [cx, cy + 28];
      return { cx, cy, foot, uv: iso(foot), back: idx < 2 };
    });
    const us = seats.map(s => s.uv[0]), vs = seats.map(s => s.uv[1]);
    const box = { u0: Math.min(...us) - 12, u1: Math.max(...us) + 12, v0: Math.min(...vs) - 24, v1: Math.max(...vs) + 24 };
    const t = { u0: box.u0 + 29, u1: box.u1 - 29, v0: box.v0 + 7, v1: box.v1 - 7 };
    const uMid = (t.u0 + t.u1) / 2;
    const vMid = (t.v0 + t.v1) / 2;

    // 4-desk tabletop slab at exact DESK_TOP_H = 39!
    const tablePoly = [
      screen([t.u0, t.v0]),
      screen([t.u0, t.v1]),
      screen([t.u1, t.v1]),
      screen([t.u1, t.v0])
    ];
    polySlab(podGroup, tablePoly, DESK_TOP_H - 4.5, DESK_TOP_H, topMat);

    // Warm oak outer gable side panels at lower-left (v0) and upper-right (v1) ends + center support
    const leftEnd0 = screen([t.u0, t.v0]), leftEnd1 = screen([t.u1, t.v0]);
    const rightEnd0 = screen([t.u0, t.v1]), rightEnd1 = screen([t.u1, t.v1]);
    segBox(podGroup, leftEnd0, leftEnd1, 4.5, 1.2, DESK_TOP_H - 4.5, sideMat);
    segBox(podGroup, rightEnd0, rightEnd1, 4.5, 1.2, DESK_TOP_H - 4.5, sideMat);

    // Center privacy divider screen along uMid from v0 to v1
    const div0 = screen([uMid, t.v0 + 2]), div1 = screen([uMid, t.v1 - 2]);
    segBox(podGroup, div0, div1, 3.2, DESK_TOP_H, DESK_TOP_H + 12, dividerMat);
    segBox(podGroup, div0, div1, 3.8, DESK_TOP_H + 12, DESK_TOP_H + 13.2, trimMat, { cast: false });

    // Under-desk 2-drawer white pedestals (front-side center & right)
    for (const vPos of [vMid, t.v1 - 9]) {
      const [dx, dy] = screen([t.u1 - 11, vPos]);
      isoBox(podGroup, dx, dy, 13, 14, 1.2, DESK_TOP_H - 5, drawerMat);
      isoBox(podGroup, dx + 3, dy + 2, 1.5, 6, 18, 20, trimMat, { cast: false });
      isoBox(podGroup, dx + 3, dy + 2, 1.5, 6, 9, 11, trimMat, { cast: false });
    }

    // Upper-right raised end cabinet & rear-right planter spine (matching OfficeWalk podCabinets / podPlanters!)
    const [cabX, cabY] = screen([uMid + 14, t.v1 + 10]);
    isoBox(podGroup, cabX, cabY, 22, 16, 1.2, DESK_TOP_H - 1, sideMat);
    isoBox(podGroup, cabX, cabY, 22.5, 16.5, DESK_TOP_H - 1, DESK_TOP_H + 2, topMat);
    voxelPlant(podGroup, cabX + 2, cabY - 1, DESK_TOP_H + 2, { scale: 0.44, potH: 8, potMat: sideMat });

    const [plX, plY] = screen([uMid - 12, t.v1 + 9]);
    isoBox(podGroup, plX, plY, 20, 15, 1.2, DESK_TOP_H + 6, sideMat);
    voxelPlant(podGroup, plX, plY, DESK_TOP_H + 6, { scale: 0.48, potH: 8, potMat: drawerMat });

    // Per-workstation Monitor, Keyboard, Desk Plant / Mug, AND Ergonomic Swivel Chair!
    seats.forEach((s, idx) => {
      const vDesk = idx % 2 === 0 ? (t.v0 + vMid) / 2 : (vMid + t.v1) / 2;
      const uMon = s.back ? uMid - 6.5 : uMid + 6.5;
      const uKbd = s.back ? uMid - 16 : uMid + 16;
      const [mx, my] = screen([uMon, vDesk]);
      const [kx, ky] = screen([uKbd, vDesk]);

      // Monitor stand + widescreen panel (aligned parallel to desk spine along U!)
      isoBox(podGroup, mx, my, 3.2, 3.2, DESK_TOP_H, DESK_TOP_H + 5, palette.monitorDark, { cast: false });
      isoBox(podGroup, mx, my, 19, 2.5, DESK_TOP_H + 4, DESK_TOP_H + 17, palette.monitorDark);
      isoBox(podGroup, mx + (s.back ? -0.6 : 0.6), my + (s.back ? -0.5 : 0.5), 17, 2.2, DESK_TOP_H + 5.2, DESK_TOP_H + 15.8, palette.monitorScreen, { cast: false });

      // Keyboard & mouse (aligned parallel to desk spine along U!)
      isoBox(podGroup, kx, ky, 11, 4.8, DESK_TOP_H, DESK_TOP_H + 1.4, palette.monitorDark, { cast: false });
      isoBox(podGroup, kx + 7, ky - 3.5, 2.5, 3.2, DESK_TOP_H, DESK_TOP_H + 1.3, trimMat, { cast: false });

      // Small desk accent (potted succulent on outer corner / mug)
      if (idx === 2 || idx === 1) {
        const [ax, ay] = screen([s.back ? t.u0 + 6 : t.u1 - 6, vDesk + (idx === 2 ? -10 : 8)]);
        voxelPlant(podGroup, ax, ay, DESK_TOP_H, { scale: 0.36, potH: 7, potMat: palette.potWood });
      } else {
        const [ax, ay] = screen([s.back ? t.u0 + 8 : t.u1 - 8, vDesk + 7]);
        cyl(podGroup, ax, ay, 2.2, DESK_TOP_H, DESK_TOP_H + 4.5, palette.ceramicWhite, { cast: false });
      }

      // 3D Swivel Office Chair at exact [s.cx, s.cy] / foot = [s.cx, s.cy + 28]!
      const fx = s.cx, fy = s.cy + 25;
      // 5-star caster base + pneumatic stem
      isoBox(podGroup, fx, fy, 13, 3, 1.2, 3.2, chairBaseMat, { cast: false });
      isoBox(podGroup, fx, fy, 3, 13, 1.2, 3.2, chairBaseMat, { cast: false });
      cyl(podGroup, fx, fy, 2.2, 3, 18, chairBaseMat, { cast: false });
      // Seat cushion
      isoBox(podGroup, fx, fy, 13, 13, 18, 22.5, chairMat);
      // Armrests (running perpendicular to desk along V)
      isoBox(podGroup, fx - 5, fy + 2.8, 2.2, 9, 22.5, 28, chairBaseMat, { cast: false });
      isoBox(podGroup, fx + 5, fy - 2.8, 2.2, 9, 22.5, 28, chairBaseMat, { cast: false });
      // Backrest (running parallel to desk along U!): upper-left for back-row, lower-right for front-row
      const bx = s.back ? fx - 5.5 : fx + 5.5;
      const by = s.back ? fy - 3.2 : fy + 3.2;
      isoBox(podGroup, bx, by, 12, 3.5, 21, 37, chairMat);
    });

    podStylers.set(podId, styleId => {
      const theme = DESK_THEMES[styleId] || DESK_THEMES.standard;
      topMat.color.set(theme.top);
      sideMat.color.set(theme.side);
      drawerMat.color.set(theme.drawer);
      dividerMat.color.set(theme.divider);
      chairMat.color.set(theme.chair);
      chairBaseMat.color.set(theme.base);
      trimMat.color.set(theme.trim);
    });
  }

  // 5. Right Lounge Zone (x: 1205..1435, y: 440..620)
  // Low bookshelf with plants on top (1210,492 -> 1286,448)
  segBox(group, [1210, 492], [1286, 448], 16, 1.2, 32, palette.woodOak);
  const bookColors = [palette.terracotta, palette.sageChair, palette.deskWhite, palette.woodWalnut];
  for (let b = 0; b < 8; b++) {
    const t = (b + 0.5) / 8;
    isoBox(group, 1214 + 68 * t, 490 - 40 * t, 4, 6, 8, 26, bookColors[b % bookColors.length], { cast: false });
  }
  planterTrough(group, [1214, 490], [1282, 450], 13, 32, 4, palette.woodLight, 3, 0.55);

  // Round terracotta-orange rug + round coffee table + curved sage 3-seater sofa + armchair + pouf + planter
  cyl(group, 1326, 536, 42, 1.2, 2.2, palette.rugOrange, { cast: false, scaleZ: 0.92 });
  // Sage 3-seater sofa along right window (1316,478 -> 1416,536)
  segBox(group, [1316, 478], [1416, 536], 24, 2.2, 19, palette.sageSofa);
  segBox(group, [1322, 474], [1422, 532], 7, 19, 38, palette.sageDark);
  isoBox(group, 1314, 480, 22, 7, 14, 29, palette.sageDark);
  isoBox(group, 1414, 538, 22, 7, 14, 29, palette.sageDark);
  isoBox(group, 1324, 482, 8, 8, 19, 29, palette.terracotta); // accent pillow!
  // Round coffee table + centerpiece plant
  cyl(group, 1334, 530, 16, 16, 20, palette.woodLight);
  cyl(group, 1334, 530, 10, 2.2, 16, palette.frameSlate);
  voxelPlant(group, 1334, 530, 20, { scale: 0.42, potH: 7, potRound: true });
  // Terracotta lounge armchair + cream pouf + wood planter box
  isoBox(group, 1296, 578, 15, 15, 12, 18, palette.terracotta);
  isoBox(group, 1290, 582, 15, 4, 18, 33, palette.terracotta);
  isoBox(group, 1296, 578, 11, 11, 2, 12, palette.woodWarm);
  cyl(group, 1358, 566, 8.5, 2, 16, palette.counterCream);
  planterTrough(group, [1366, 608], [1410, 582], 17, 1.2, 24, palette.woodOak, 2, 0.72);

  // 6. Lower-Right Long Planter Bookshelf (1150,764 -> 1284,686)
  segBox(group, [1150, 764], [1284, 686], 18, 1.2, 44, palette.woodOak);
  for (let b = 0; b < 12; b++) {
    const t = (b + 0.5) / 12;
    isoBox(group, 1156 + 122 * t, 760 - 71 * t, 4.5, 7, 10, 36, bookColors[b % bookColors.length], { cast: false });
  }
  planterTrough(group, [1154, 762], [1280, 688], 15, 44, 5, palette.woodLight, 4, 0.65);

  // 7. Lower-Left Printer Credenza, Bin, Planter & Structural Column (x: 235..535, y: 615..835)
  isoBox(group, 238, 636, 12, 12, 1.2, 28, palette.steelDoor); // waste/shredder bin
  voxelPlant(group, 256, 650, 1.2, { scale: 0.96, potH: 18, tall: true });
  // 4-door oak printer cabinet (274,668 -> 352,714)
  segBox(group, [274, 668], [352, 714], 22, 1.2, 34, palette.woodLight);
  segBox(group, [273, 667.5], [353, 714.5], 23.5, 34, 37.5, palette.woodOak);
  // Dark multifunction laser printer + paper stack on top
  isoBox(group, 302, 682, 16, 18, 37.5, 56, palette.monitorDark);
  isoBox(group, 314, 690, 11, 11, 37.5, 42, palette.frameSlate);
  isoBox(group, 336, 702, 9, 11, 37.5, 41, palette.ceramicWhite, { cast: false });
  // White planter box beside printer + lower-left structural column & plant
  planterTrough(group, [368, 728], [404, 750], 17, 1.2, 28, palette.wallCreamBright, 2, 0.78);
  archColumn(group, 478, 808, 18, 18, 0, 96);
  voxelPlant(group, 506, 826, 1.2, { scale: 0.92, potH: 17 });

  // 8. Bottom Front Reception Counter & Waiting Lounge (x: 645..925, y: 805..965)
  planterTrough(group, [656, 896], [738, 848], 16, 1.2, 24, palette.woodOak, 3, 0.85);
  // L-shaped white & oak reception counter (704,888 -> 808,948)
  segBox(group, [704, 888], [808, 948], 20, 1.2, 36, palette.woodOak);
  segBox(group, [708, 885], [812, 945], 10, 36, 46, palette.wallCreamBright);
  isoBox(group, 804, 944, 20, 12, 1.2, 46, palette.wallCreamBright);
  voxelPlant(group, 784, 932, 46, { scale: 0.46, potH: 8, potRound: true });

  // Circular cream waiting rug + 2 sage armchairs + round wood table & plant
  cyl(group, 858, 868, 44, 1.2, 2.2, palette.rugCream, { cast: false, scaleZ: 0.92 });
  for (const [cx, cy, backDx, backDy] of [[818, 826, -4, -3], [886, 896, 4, 3]]) {
    isoBox(group, cx, cy, 16, 16, 11, 18, palette.sageChair);
    isoBox(group, cx + backDx, cy + backDy, 16, 4.5, 18, 32, palette.sageDark);
    isoBox(group, cx - 5, cy + 4, 14, 3.5, 15, 25, palette.sageDark);
    isoBox(group, cx + 5, cy - 4, 14, 3.5, 15, 25, palette.sageDark);
    isoBox(group, cx, cy, 12, 12, 2, 11, palette.woodWarm);
  }
  cyl(group, 866, 856, 13, 15, 19, palette.woodOak);
  cyl(group, 866, 856, 3, 2, 15, palette.frameSlate);
  voxelPlant(group, 866, 856, 19, { scale: 0.36, potH: 6, potRound: true });
  voxelPlant(group, 898, 852, 2.2, { scale: 0.56, potH: 11, potMat: palette.potWood });

  // 9. Native 3D Selection Frames for 3F Space Decoration Mode (replaces legacy 2D SVG dashed paths!)
  let floorHighlight = null;
  let carpetHighlight = null;
  const podHighlights = new Map();

  if (floorNum === 3) {
    const hlGroup = new THREE.Group();
    hlGroup.userData.dynamic = true;
    group.add(hlGroup);

    const goldCase = new THREE.MeshBasicMaterial({ color: '#152f3d', transparent: true, opacity: 0.82, depthWrite: false });
    const goldBright = new THREE.MeshBasicMaterial({ color: '#ffd768', transparent: true, opacity: 0.96, depthWrite: false });
    const cyanCase = new THREE.MeshBasicMaterial({ color: '#183645', transparent: true, opacity: 0.36, depthWrite: false });
    const cyanSoft = new THREE.MeshBasicMaterial({ color: '#7ee0e6', transparent: true, opacity: 0.72, depthWrite: false });
    const padActive = new THREE.MeshBasicMaterial({ color: '#ffd768', transparent: true, opacity: 0.14, depthWrite: false });
    const padIdle = new THREE.MeshBasicMaterial({ color: '#78d4d6', transparent: true, opacity: 0.06, depthWrite: false });

    const borderLoop = (parent, pts, widthPx, h0, h1, m, caseMat = null) => {
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if (caseMat) {
          segBox(parent, a, b, widthPx + 2.4, h0 - 0.15, h0 + 0.45, caseMat, { cast: false, receive: false });
        }
        segBox(parent, a, b, widthPx, h0, h1, m, { cast: false, receive: false });
      }
    };

    // Elevator lobby floor highlight frame
    floorHighlight = new THREE.Group();
    floorHighlight.visible = false;
    hlGroup.add(floorHighlight);
    const lobbyPts = [[588, 198], [668, 157], [898, 157], [968, 198], [925, 237], [649, 237]];
    borderLoop(floorHighlight, lobbyPts, 2.8, 2.2, 3.8, goldBright, goldCase);

    // Workspace carpet highlight frame
    carpetHighlight = new THREE.Group();
    carpetHighlight.visible = false;
    hlGroup.add(carpetHighlight);
    const carpetPts = [[646, 242], [930, 242], [1476, 554], [774, 984], [52, 548], [434, 464]];
    borderLoop(carpetHighlight, carpetPts, 3.0, 1.4, 3.0, goldBright, goldCase);

    // Per-pod 3D floor bracket & plinth highlights (A–G)
    for (const [podId, chairs] of POD_CHAIRS) {
      const seats = chairs.map(([cx, cy]) => iso([cx, cy + 28]));
      const us = seats.map(u => u[0]), vs = seats.map(u => u[1]);
      const u0 = Math.min(...us) - 24, u1 = Math.max(...us) + 24;
      const v0 = Math.min(...vs) - 30, v1 = Math.max(...vs) + 34;
      const corners = [screen([u0, v0]), screen([u0, v1]), screen([u1, v1]), screen([u1, v0])];

      const pg = new THREE.Group();
      pg.visible = false;
      hlGroup.add(pg);

      const activeGroup = new THREE.Group();
      polySlab(activeGroup, corners, 1.25, 1.9, padActive, { cast: false, receive: false });
      borderLoop(activeGroup, corners, 2.8, 1.9, 3.7, goldBright, goldCase);
      pg.add(activeGroup);

      const idleGroup = new THREE.Group();
      polySlab(idleGroup, corners, 1.25, 1.7, padIdle, { cast: false, receive: false });
      borderLoop(idleGroup, corners, 1.6, 1.7, 2.5, cyanSoft, cyanCase);
      pg.add(idleGroup);

      podHighlights.set(podId, { group: pg, activeGroup, idleGroup });
    }
  }

  // Live 3F Decor controller (carpet, elevator lobby floor, pods A–G, and 3D editing highlights)
  function applyDecor(decorState = {}) {
    if (floorNum !== 3) return;
    const floorMap = {
      stone: textures.lobbyStone,
      oak: textures.oakPlanks,
      terrazzo: textures.terrazzoDark
    };
    const carpetMap = {
      'office-gray': textures.carpetGray,
      'warm-greige': textures.carpetGreige,
      'charcoal-module': textures.carpetCharcoal,
      'bluegray-herringbone': textures.carpetHerringbone
    };
    const nextFloorTex = floorMap[decorState.floor] || textures.lobbyStone;
    if (shared.elevatorFloorMesh && shared.elevatorFloorMesh.material.map !== nextFloorTex) {
      shared.elevatorFloorMesh.material.map = nextFloorTex;
      shared.elevatorFloorMesh.material.needsUpdate = true;
    }
    const nextCarpetTex = carpetMap[decorState.carpet] || textures.carpetGray;
    if (shared.mainFloorMesh.material.map !== nextCarpetTex) {
      shared.mainFloorMesh.material.map = nextCarpetTex;
      shared.mainFloorMesh.material.needsUpdate = true;
    }
    const desks = decorState.desks || {};
    for (const [podId, styler] of podStylers) {
      styler(desks[podId] || 'standard');
    }

    // Toggle 3D native editing highlights
    const editing = !!decorState.editing;
    const cat = decorState.category || 'floor';
    const selPod = decorState.selectedPod || 'D';
    if (floorHighlight) floorHighlight.visible = editing && cat === 'floor';
    if (carpetHighlight) carpetHighlight.visible = editing && cat === 'carpet';
    for (const [podId, item] of podHighlights) {
      item.group.visible = editing;
      if (editing) {
        const isSelected = cat === 'desk' && podId === selPod;
        item.activeGroup.visible = isSelected;
        item.idleGroup.visible = !isSelected;
      }
    }
  }

  return { group, applyDecor };
}
