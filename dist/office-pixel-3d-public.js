/* 1F Company Lobby & 2F Staff Restaurant 3D Voxel Scenes.
 * Built in exact 1536×1024 isometric coordinates matching OfficeWalk routes & dining seats.
 */
import { HEIGHT_SCALE } from './office-pixel-3d-kit.js';

export function buildLobbyInterior(kit) {
  const { THREE, palette, mat, world, addMesh, polySlab, isoBox, segBox, archWall, archColumn, curtainWall, cyl, voxelPlant, planterTrough, woodSlatScreen } = kit;
  const group = new THREE.Group();
  kit.scene.add(group);

  const inlayTaupe = mat('#b6a48e', { roughness: 0.82 });
  const matWelcome = mat('#525860', { roughness: 0.94 });
  const sofaCream = mat('#efe7d8', { roughness: 0.84 });
  const sofaCreamShade = mat('#dcd1be', { roughness: 0.86 });
  const travertine = mat('#ede4d3', { roughness: 0.68 });
  const woodFluted = mat('#94663b', { roughness: 0.8 });

  // 1. Decorative Stone Floor Inlay Borders (framing central lounge & sculpture court)
  for (const [p1, p2] of [
    [[210, 560], [648, 316]],
    [[210, 560], [684, 836]],
    [[684, 836], [1236, 514]],
    [[984, 344], [1236, 492]]
  ]) {
    segBox(group, p1, p2, 6.5, 1.2, 1.7, inlayTaupe, { cast: false });
  }

  // 2. Front-Left Glass Entrance Curtain Wall, Doormat & Cylindrical Revolving Door (center 272, 658)
  archColumn(group, 48, 548, 18, 18, 0, 114);
  voxelPlant(group, 74, 562, 1.2, { scale: 1.0, potH: 18 });

  // Exterior ribbed welcome mat outside revolving door
  polySlab(group, [[136, 616], [174, 594], [346, 694], [308, 718]], 0.2, 1.8, matWelcome, { cast: false });

  // Left & right glass entrance curtain walls flanking the revolving door
  curtainWall(group, [64, 558], [228, 654], 1.2, 104, 3, { glassMat: palette.glassWindow, transomRatio: 0.22, coping: true });
  curtainWall(group, [316, 704], [486, 804], 1.2, 104, 3, { glassMat: palette.glassWindow, transomRatio: 0.22, coping: true });
  voxelPlant(group, 376, 722, 1.2, { scale: 0.96, potH: 18, tall: true });
  archColumn(group, 506, 806, 18, 18, 0, 108);
  voxelPlant(group, 534, 822, 1.2, { scale: 0.92, potH: 17 });

  // 3D Cylindrical Glass Revolving Door at (272, 658)
  const doorCenter = [272, 658];
  cyl(group, doorCenter[0], doorCenter[1], 36, 1.2, 3.8, palette.frameSlate, { cast: false });
  // Sleek dark-rimmed glass drum canopy so rotor wings remain visible from isometric view!
  cyl(group, doorCenter[0], doorCenter[1], 37, 93, 97, palette.frameSlate);
  cyl(group, doorCenter[0], doorCenter[1], 34.5, 97, 99, palette.glassWindow, { cast: false, receive: false });
  // Central vertical rotor shaft + 4 glass door wings
  cyl(group, doorCenter[0], doorCenter[1], 2.5, 4, 94, palette.steelBright);
  for (const ang of [Math.PI / 8, Math.PI * 5 / 8, Math.PI * 9 / 8, Math.PI * 13 / 8]) {
    isoBox(group, doorCenter[0], doorCenter[1], 32, 1.6, 5, 92, palette.glassClear, { angle: ang, cast: false, receive: false });
    isoBox(group, doorCenter[0], doorCenter[1], 32, 2.2, 90, 93, palette.steelDark, { angle: ang, cast: false });
    isoBox(group, doorCenter[0], doorCenter[1], 32, 2.2, 4, 7, palette.steelDark, { angle: ang, cast: false });
  }
  // Curved outer drum glass enclosure
  for (const deg of [-135, -105, -75, 45, 75, 105]) {
    const rad = (deg * Math.PI) / 180;
    const mx = doorCenter[0] + Math.cos(rad) * 35;
    const my = doorCenter[1] + Math.sin(rad) * 35 * 0.55;
    isoBox(group, mx, my, 2.4, 2.4, 4, 94, palette.frameSlate, { cast: false });
  }
  cyl(group, doorCenter[0], doorCenter[1], 35.5, 5, 92, palette.glassClear, { cast: false, receive: false });

  // 3. Left Exterior Window Wall + Backlit Wood-Slat Feature Wall + Grand Reception Desk
  curtainWall(group, [58, 536], [298, 398], 0, 110, 4, { coping: true });
  archColumn(group, 310, 394, 18, 18, 0, 116);

  // Backlit Wood-Slat Feature Wall (322,388 -> 518,276) with 22 crisp 3D timber slats in front of warm recessed backing!
  archWall(group, [322, 388], [518, 276], 8, 0, 116);
  segBox(group, [328, 390], [514, 283], 3.5, 6, 108, mat('#694526', { emissive: '#b56e22', emissiveIntensity: 0.35, roughness: 0.78 }), { cast: false });
  woodSlatScreen(group, [332, 392.5], [518, 285.5], 4, 111, 22, palette.woodWarm);
  segBox(group, [333, 393], [519, 286], 2.5, 4, 7.5, palette.lampGlow, { cast: false, receive: false });

  // Reception cheek walls & tall ficus tree
  archColumn(group, 526, 272, 18, 18, 0, 116);
  archWall(group, [534, 278], [612, 324], 9, 0, 96);
  archColumn(group, 616, 328, 17, 17, 0, 98);
  voxelPlant(group, 560, 336, 1.2, { scale: 0.96, potH: 18, tall: true });
  voxelPlant(group, 290, 444, 1.2, { scale: 1.08, potH: 22, potMat: palette.potDark, potRound: true, tall: true });

  // Long Travertine Marble & Fluted-Wood Reception Counter (318,484 -> 552,350)
  segBox(group, [318, 484], [486, 388], 26, 1.2, 36, travertine);
  segBox(group, [486, 388], [552, 350], 26, 1.2, 36, woodFluted);
  segBox(group, [316, 485], [554, 349], 28, 36, 40, palette.counterCream);
  // 2 dark receptionist monitors (aligned parallel to desk along U!) + golden mushroom table lamp
  for (const [mx, my] of [[416, 424], [472, 392]]) {
    isoBox(group, mx, my, 18, 3, 40, 53, palette.monitorDark);
    isoBox(group, mx, my, 3, 3, 38, 41, palette.frameSlate, { cast: false });
  }
  cyl(group, 348, 464, 3, 40, 48, palette.goldBrass, { cast: false });
  cyl(group, 348, 464, 8.5, 47, 53, palette.goldBrass);

  // 4. Five Stainless-Steel Optical Turnstile Gates (654,288 -> 924,338)
  planterTrough(group, [626, 334], [656, 316], 18, 1.2, 24, palette.potDark, 2, 0.85);
  const turnstileXs = [676, 734, 792, 850, 908];
  const turnstileYs = [296, 306, 316, 326, 336];
  for (let i = 0; i < turnstileXs.length; i++) {
    const tx = turnstileXs[i], ty = turnstileYs[i];
    // Elongated along U (up-right commuting direction!)
    isoBox(group, tx, ty, 22, 8, 1.2, 38, palette.steelDoor);
    isoBox(group, tx, ty, 22.5, 8.5, 38, 41, palette.copingDark);
    isoBox(group, tx - 5, ty + 3, 3, 3, 39, 41.8, palette.ledGreen, { cast: false, receive: false });
    if (i < turnstileXs.length - 1) {
      const nx = turnstileXs[i + 1], ny = turnstileYs[i + 1];
      // Retractable teal glass barrier wings (slightly parted in center lane for commuting!)
      if (i !== 1) {
        segBox(group, [tx + 6, ty + 1], [nx - 6, ny - 1], 2, 8, 34, palette.glassPartition, { cast: false, receive: false });
      } else {
        segBox(group, [tx + 5, ty + 1], [tx + 14, ty + 2.5], 2, 8, 34, palette.glassPartition, { cast: false, receive: false });
        segBox(group, [nx - 14, ny - 2.5], [nx - 5, ny - 1], 2, 8, 34, palette.glassPartition, { cast: false, receive: false });
      }
    }
  }
  // Right cheek column & planter beside turnstiles
  archColumn(group, 956, 316, 22, 18, 0, 96);
  planterTrough(group, [944, 340], [976, 322], 20, 1.2, 24, palette.potDark, 2, 0.88);

  // 5. Central Waiting Lounge on Olive-Sage Rug (500..898, 468..698)
  polySlab(group, [[498, 582], [696, 468], [902, 586], [704, 700]], 1.2, 2.3, palette.rugOlive, { cast: false });

  // Cream 3-seater sofa (568,556 -> 686,488)
  segBox(group, [568, 556], [686, 488], 26, 2.3, 19, sofaCream);
  segBox(group, [562, 552], [680, 484], 7.5, 19, 39, sofaCreamShade);
  isoBox(group, 568, 556, 7, 24, 14, 30, sofaCreamShade);
  isoBox(group, 686, 488, 7, 24, 14, 30, sofaCreamShade);

  // Large round travertine coffee table + centerpiece plant
  cyl(group, 688, 568, 28, 16, 21, travertine);
  cyl(group, 688, 568, 15, 2.3, 16, palette.potDark);
  voxelPlant(group, 688, 568, 21, { scale: 0.62, potH: 10, potMat: palette.potDark, potRound: true });

  // 2 olive-green lounge armchairs + warm oak bench + 3 square wood planter trees
  for (const [cx, cy, backDx, backDy] of [[696, 636, 4, 3], [798, 578, 4, -2]]) {
    isoBox(group, cx, cy, 18, 18, 11, 19, palette.oliveChair);
    isoBox(group, cx + backDx, cy + backDy, 18, 5, 19, 34, palette.oliveChair);
    isoBox(group, cx, cy, 13, 13, 2.3, 11, palette.chairBase);
  }
  segBox(group, [574, 624], [648, 668], 16, 8, 17, palette.woodWarm);
  isoBox(group, 582, 629, 4, 14, 2.3, 8, palette.chairBase);
  isoBox(group, 640, 663, 4, 14, 2.3, 8, palette.chairBase);

  planterTrough(group, [518, 576], [552, 596], 20, 2.3, 24, palette.woodWarm, 2, 0.92);
  planterTrough(group, [686, 466], [722, 486], 20, 2.3, 24, palette.woodWarm, 2, 1.0);
  planterTrough(group, [758, 514], [790, 532], 18, 2.3, 22, palette.woodWarm, 2, 0.85);

  // 6. Signature Golden Ring Sculpture Court (center 1003, 490)
  polySlab(group, [[894, 490], [1004, 426], [1112, 490], [1002, 554]], 1.2, 1.8, inlayTaupe, { cast: false });
  polySlab(group, [[912, 490], [1004, 437], [1094, 490], [1002, 543]], 1.8, 2.3, travertine, { cast: false });
  // Dark veined charcoal marble plinth + planted greenery bed
  polySlab(group, [[934, 490], [1004, 450], [1072, 490], [1002, 530]], 2.3, 28, palette.marbleDark);
  polySlab(group, [[946, 490], [1004, 457], [1060, 490], [1002, 523]], 27.5, 29.5, palette.soil, { cast: false });
  for (const [gx, gy] of [[972, 488], [986, 478], [1020, 498], [1032, 488]]) {
    isoBox(group, gx, gy, 10, 10, 29, 36, palette.leafMid);
    isoBox(group, gx + 2, gy - 1, 7, 7, 35, 40, palette.leafBright);
  }
  // Golden base pedestal + 3D Metallic Gold Torus Ring!
  isoBox(group, 1003, 490, 16, 10, 29, 34, palette.goldBrass);
  const torusGeo = new THREE.TorusGeometry(28 * HEIGHT_SCALE, 5.2 * HEIGHT_SCALE, 14, 36);
  const ringMesh = addMesh(group, torusGeo, palette.goldBrass, true, true);
  ringMesh.position.copy(world(1003, 490, 63));
  ringMesh.rotation.y = -Math.PI / 6;

  // 7. Right Curved Waiting Lounge + Lower Planters
  cyl(group, 1306, 548, 48, 1.2, 2.2, palette.rugTaupe, { cast: false, scaleZ: 0.92 });
  voxelPlant(group, 1266, 468, 1.2, { scale: 0.96, potH: 18, tall: true });
  segBox(group, [1308, 480], [1408, 538], 24, 2.2, 19, palette.sageSofa);
  segBox(group, [1314, 476], [1414, 534], 7, 19, 38, palette.sageDark);
  cyl(group, 1306, 544, 20, 15, 20, travertine);
  cyl(group, 1306, 544, 10, 2.2, 15, palette.potWood);
  voxelPlant(group, 1306, 544, 20, { scale: 0.42, potH: 7, potRound: true });
  for (const [cx, cy] of [[1242, 516], [1358, 584]]) {
    isoBox(group, cx, cy, 16, 16, 11, 18, palette.oliveChair);
    isoBox(group, cx - 3, cy + 3, 16, 4.5, 18, 32, palette.oliveChair);
    isoBox(group, cx, cy, 11, 11, 2.2, 11, palette.chairBase);
  }

  // Lower-right & bottom wood planter troughs
  planterTrough(group, [1152, 756], [1268, 688], 18, 1.2, 26, travertine, 3, 0.85);
  planterTrough(group, [656, 896], [742, 846], 18, 1.2, 26, travertine, 3, 0.88);

  return { group };
}

// Exact 8 square 4-top dining table polygons from OfficeWalk.DINING_TABLES
const DINING_TABLES = [
  [[648, 431], [692, 408], [736, 432], [691, 458]],
  [[787, 352], [831, 328], [880, 352], [834, 378]],
  [[931, 416], [973, 392], [1021, 417], [975, 446]],
  [[1052, 498], [1094, 474], [1137, 499], [1096, 525]],
  [[489, 521], [537, 495], [583, 522], [534, 551]],
  [[935, 594], [980, 570], [1026, 596], [981, 625]],
  [[450, 663], [496, 639], [542, 665], [498, 692]],
  [[804, 688], [849, 662], [892, 688], [849, 715]]
];

export function buildRestaurantInterior(kit) {
  const { THREE, palette, mat, polySlab, isoBox, segBox, archWall, archColumn, curtainWall, cyl, voxelPlant, planterTrough, woodSlatScreen } = kit;
  const group = new THREE.Group();
  kit.scene.add(group);

  const foodColors = [
    mat('#6e9b4c', { roughness: 0.65 }), // greens
    mat('#cf883e', { roughness: 0.62 }), // roast chicken / crispy
    mat('#a3583a', { roughness: 0.65 }), // braised beef
    mat('#e3b448', { roughness: 0.65 }), // curry / egg
    mat('#d16349', { roughness: 0.62 }), // tomato dish
    mat('#f4efe2', { roughness: 0.72 })  // steamed rice
  ];
  const copperLamp = mat('#c98743', { roughness: 0.36, metalness: 0.55, emissive: '#633810', emissiveIntensity: 0.18 });

  // 1. Left Exterior Wall, Commercial Kitchen & Buffet Line (x: 48..685, y: 200..535)
  archColumn(group, 48, 548, 18, 18, 0, 114);
  voxelPlant(group, 68, 558, 1.2, { scale: 0.96, potH: 18 });
  curtainWall(group, [58, 536], [308, 400], 0, 110, 5, { coping: true });
  archColumn(group, 314, 396, 18, 18, 0, 114);
  archWall(group, [322, 388], [528, 270], 8, 0, 112);
  archColumn(group, 538, 266, 18, 18, 0, 114);
  archWall(group, [548, 272], [626, 316], 8, 0, 102);

  // Herb counter along far-left window + commercial double-door stainless fridge
  segBox(group, [82, 526], [198, 460], 22, 1.2, 35, palette.steelDoor);
  segBox(group, [82, 526], [198, 460], 23, 35, 38, palette.counterCream);
  planterTrough(group, [92, 520], [190, 464], 10, 38, 6, palette.woodLight, 4, 0.45);

  isoBox(group, 232, 434, 24, 22, 1.2, 78, palette.brushedFridge);
  isoBox(group, 228, 442, 2, 8, 32, 62, palette.glassWindow, { cast: false });
  isoBox(group, 240, 435, 2, 8, 32, 62, palette.glassWindow, { cast: false });

  // Stainless cooking range, prep line & large angled exhaust hood (projected forward into kitchen!)
  curtainWall(group, [322, 388], [528, 270], 38, 110, 4, { coping: true });
  segBox(group, [274, 426], [528, 282], 24, 1.2, 36, palette.steelDoor);
  segBox(group, [274, 426], [528, 282], 26, 36, 39, palette.steelBright);
  // Dark burner grates & commercial oven doors along kitchen line
  for (let k = 0; k < 4; k++) {
    const t = (k + 0.5) / 4;
    isoBox(group, 368 + 136 * t, 372 - 77 * t, 22, 15, 38.5, 41, palette.monitorDark, { cast: false });
    isoBox(group, 374 + 136 * t, 376 - 77 * t, 20, 3, 8, 31, palette.frameSlate, { cast: false });
  }
  // Commercial stainless range hood projecting out over cookline
  segBox(group, [368, 368], [514, 285], 30, 74, 102, palette.steelBright);
  segBox(group, [374, 372], [520, 289], 34, 67, 75, palette.steelDoor);

  // Open wood dish shelving on right kitchen wall + white plate stacks + wood side counter
  segBox(group, [548, 276], [616, 315], 16, 1.2, 88, palette.woodOak);
  for (const sh of [42, 60, 76]) {
    segBox(group, [552, 278], [612, 313], 17, sh, sh + 3, palette.woodLight);
    for (let p = 0; p < 4; p++) {
      const t = (p + 0.5) / 4;
      cyl(group, 554 + 54 * t, 280 + 31 * t, 4.2, sh + 3, sh + 8, palette.ceramicWhite, { cast: false });
    }
  }
  segBox(group, [626, 294], [668, 318], 22, 1.2, 38, palette.woodOak);
  voxelPlant(group, 634, 268, 1.2, { scale: 0.9, potH: 16 });

  // Front Fluted-Wood & White-Stone Buffet Line (316,492 -> 646,306)
  segBox(group, [316, 492], [646, 306], 28, 1.2, 35, palette.woodWarm);
  segBox(group, [314, 493], [648, 305], 30, 35, 39, palette.counterCream);
  isoBox(group, 322, 488, 16, 30, 1.2, 39, palette.counterCream);
  isoBox(group, 640, 310, 16, 30, 1.2, 39, palette.counterCream);

  // Bread basket at left end + plant at right end of buffet
  isoBox(group, 332, 482, 14, 14, 39, 43, palette.woodLight);
  for (const [bx, by] of [[-2, -1], [3, 0], [0, 2]]) {
    isoBox(group, 332 + bx, 482 + by, 3.5, 3.5, 43, 46, palette.terracotta, { cast: false });
  }
  voxelPlant(group, 616, 322, 39, { scale: 0.48, potH: 9 });

  // 6 Colorful 3D Food Pans + Glass Sneeze-Guard Case + 4 Hanging Warm Copper Heat Lamps!
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.5) / 6;
    const fx = 358 + 242 * t;
    const fy = 468 - 137 * t;
    isoBox(group, fx, fy, 18, 18, 38.5, 41.5, palette.steelBright);
    isoBox(group, fx, fy, 15, 15, 40.5, 43, foodColors[i]);
  }
  // Chrome sneeze-guard posts & glass canopy
  for (let p = 0; p <= 3; p++) {
    const t = p / 3;
    const gx = 352 + 254 * t, gy = 472 - 144 * t;
    isoBox(group, gx, gy + 6, 2, 2, 39, 55, palette.steelBright, { cast: false });
  }
  segBox(group, [352, 472], [606, 328], 22, 54, 56, palette.glassClear, { cast: false, receive: false });
  segBox(group, [356, 478], [610, 334], 2, 39, 55, palette.glassClear, { cast: false, receive: false });

  // 4 hanging copper heat lamps over buffet
  for (let l = 0; l < 4; l++) {
    const t = (l + 0.5) / 4;
    const lx = 368 + 165 * t, ly = 456 - 94 * t;
    cyl(group, lx, ly, 1, 70, 92, palette.copingDark, { cast: false });
    cyl(group, lx, ly, 6.8, 63, 70, copperLamp);
    cyl(group, lx, ly, 4.5, 61.5, 63.2, palette.lampGlow, { cast: false, receive: false });
  }

  // 2. Left-Front Cozy Window Dining Nook + Perimeter Columns
  woodSlatScreen(group, [76, 562], [238, 656], 1.2, 44, 16, palette.woodWarm);
  for (const [tx, ty] of [[154, 560], [220, 598]]) {
    isoBox(group, tx, ty, 24, 24, 27, 31, palette.woodOak);
    cyl(group, tx, ty, 3, 1.2, 27, palette.frameSlate);
    voxelPlant(group, tx, ty, 31, { scale: 0.34, potH: 6, potRound: true });
    for (const [ox, oy] of [[-13, -7], [13, 7]]) {
      isoBox(group, tx + ox, ty + oy, 11, 11, 15, 19, palette.oliveChair);
      isoBox(group, tx + ox * 1.25, ty + oy * 1.25, 11, 3, 19, 30, palette.oliveChair);
      isoBox(group, tx + ox, ty + oy, 8, 8, 1.2, 15, palette.woodWarm);
    }
  }
  planterTrough(group, [242, 658], [288, 686], 18, 1.2, 24, palette.woodLight, 2, 0.85);
  archColumn(group, 312, 706, 18, 18, 0, 100);
  voxelPlant(group, 342, 724, 1.2, { scale: 0.94, potH: 18 });
  archColumn(group, 478, 808, 18, 18, 0, 96);
  voxelPlant(group, 506, 826, 1.2, { scale: 0.92, potH: 17 });

  // 3. Beverage & Coffee Counter (x: 932..1170, y: 232..415)
  archWall(group, [946, 264], [986, 240], 9, 0, 96);
  voxelPlant(group, 926, 278, 1.2, { scale: 0.92, potH: 17 });
  curtainWall(group, [988, 242], [1168, 342], 2, 86, 4, { glassMat: palette.glassWindow, transomRatio: 0.45, coping: true });
  segBox(group, [996, 252], [1158, 342], 9, 54, 57, palette.woodOak);
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.5) / 6;
    voxelPlant(group, 1002 + 150 * t, 255 + 84 * t, 57, { scale: 0.42, potH: 8, potMat: palette.potWood });
  }
  segBox(group, [986, 312], [1160, 408], 24, 1.2, 34, palette.woodOak);
  segBox(group, [985, 311.5], [1161, 408.5], 26, 34, 38, palette.counterCream);
  for (const [mx, my] of [[1002, 321], [1026, 334]]) {
    isoBox(group, mx, my, 12, 13, 38, 59, palette.monitorDark);
    isoBox(group, mx + 2, my + 2, 7, 3, 50, 56, palette.steelBright, { cast: false });
  }
  // Juice/tea carafes & stacked cups
  for (let c = 0; c < 5; c++) {
    const cx = 1064 + c * 17, cy = 356 + c * 9.4;
    cyl(group, cx, cy, 3.2, 38, 48 - (c % 2) * 3, c < 2 ? copperLamp : palette.ceramicWhite, { cast: false });
  }
  voxelPlant(group, 1164, 412, 1.2, { scale: 0.92, potH: 17 });

  // 4. Eight Square 4-Top Dining Tables (exact OfficeWalk.DINING_TABLES) + 4 Chairs each
  for (const poly of DINING_TABLES) {
    const cx = poly.reduce((s, p) => s + p[0], 0) / 4;
    const cy = poly.reduce((s, p) => s + p[1], 0) / 4;
    polySlab(group, poly, 27.5, 31.5, palette.woodOak);
    // 4 table legs inset from corners
    for (const [px, py] of poly) {
      isoBox(group, cx + (px - cx) * 0.72, cy + (py - cy) * 0.72, 2.8, 2.8, 1.2, 27.5, palette.woodWarm);
    }
    voxelPlant(group, cx, cy, 31.5, { scale: 0.34, potH: 6, potRound: true });

    // 4 chairs tucked along the 4 edges of the diamond table
    for (let e = 0; e < 4; e++) {
      const a = poly[e], b = poly[(e + 1) % 4];
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      const outX = mx - cx, outY = my - cy;
      const sx = cx + outX * 1.32, sy = cy + outY * 1.32 + 5;
      const bx = cx + outX * 1.62, by = cy + outY * 1.62 + 5;
      isoBox(group, sx, sy, 11.5, 11.5, 15, 19, palette.oliveChair);
      isoBox(group, bx, by, e % 2 ? 11.5 : 3.2, e % 2 ? 3.2 : 11.5, 18.5, 30.5, palette.sageDark);
      isoBox(group, sx, sy, 8.5, 8.5, 1.2, 15, palette.woodWarm);
    }
  }

  // 5. Long Central Communal Oak Table with Center Planter Trough & 12 Chairs
  const commPoly = [[642, 556], [852, 440], [902, 468], [692, 584]];
  polySlab(group, commPoly, 28, 32.5, palette.woodOak);
  for (const [lx, ly] of [[658, 558], [886, 466], [684, 574], [844, 450]]) {
    isoBox(group, lx, ly, 3.8, 3.8, 1.2, 28, palette.woodWarm);
  }
  planterTrough(group, [682, 548], [862, 449], 11, 32.5, 6, palette.woodWarm, 5, 0.52);
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.5) / 6;
    // Back-left 6 chairs
    const bx = 648 + 202 * t - 11, by = 548 - 112 * t - 4;
    isoBox(group, bx, by, 11, 11, 15, 19, palette.oliveChair);
    isoBox(group, bx - 4, by - 2.5, 11, 3, 19, 30, palette.sageDark);
    isoBox(group, bx, by, 8, 8, 1.2, 15, palette.woodWarm);
    // Front-right 6 chairs
    const fx = 696 + 202 * t + 11, fy = 576 - 112 * t + 8;
    isoBox(group, fx, fy, 11, 11, 15, 19, palette.oliveChair);
    isoBox(group, fx + 4, fy + 2.5, 11, 3, 19, 30, palette.sageDark);
    isoBox(group, fx, fy, 8, 8, 1.2, 15, palette.woodWarm);
  }

  // 6. Right Window Diner Booths + Tray Return Island
  planterTrough(group, [1236, 468], [1282, 442], 16, 1.2, 28, palette.woodOak, 2, 0.8);
  for (const [bx, by] of [[1296, 488], [1376, 534]]) {
    // Back & front upholstered booth benches + wood table in middle
    isoBox(group, bx - 18, by - 10, 34, 13, 1.2, 18, palette.woodOak);
    isoBox(group, bx - 18, by - 10, 33, 12, 18, 22, palette.sageSofa);
    isoBox(group, bx - 23, by - 13, 34, 4, 22, 38, palette.woodOak);

    isoBox(group, bx + 18, by + 10, 34, 13, 1.2, 18, palette.woodOak);
    isoBox(group, bx + 18, by + 10, 33, 12, 18, 22, palette.sageSofa);
    isoBox(group, bx + 23, by + 13, 34, 4, 22, 38, palette.woodOak);

    isoBox(group, bx, by, 28, 18, 27, 31, palette.woodOak);
    cyl(group, bx, by, 3, 1.2, 27, palette.frameSlate);
    voxelPlant(group, bx, by, 31, { scale: 0.34, potH: 6, potRound: true });
  }

  // Tray & Dish Return Island (1134,606 -> 1256,538)
  segBox(group, [1134, 606], [1256, 538], 28, 1.2, 34, palette.steelDoor);
  segBox(group, [1132, 607], [1258, 537], 30, 34, 38, palette.counterCream);
  isoBox(group, 1138, 604, 28, 6, 1.2, 38, palette.woodOak);
  isoBox(group, 1252, 540, 28, 6, 1.2, 38, palette.woodOak);
  for (let c = 0; c < 3; c++) {
    const t = (c + 0.5) / 3;
    isoBox(group, 1152 + 88 * t, 596 - 49 * t, 14, 12, 36.5, 38.6, palette.copingDark, { cast: false });
  }
  planterTrough(group, [1134, 594], [1246, 532], 10, 38, 5, palette.woodLight, 4, 0.5);

  // 7. Bottom Curved Banquette Lounge (x: 650..910, y: 765..945)
  planterTrough(group, [656, 896], [738, 848], 16, 1.2, 24, palette.woodOak, 3, 0.85);
  cyl(group, 796, 848, 52, 1.2, 2.2, palette.rugCream, { cast: false, scaleZ: 0.92 });
  segBox(group, [698, 838], [774, 792], 22, 2.2, 19, palette.sageSofa);
  segBox(group, [692, 834], [768, 788], 6.5, 19, 36, palette.sageDark);
  cyl(group, 778, 840, 19, 22, 26, palette.woodOak);
  cyl(group, 778, 840, 3.5, 2.2, 22, palette.frameSlate);
  voxelPlant(group, 778, 840, 26, { scale: 0.38, potH: 7, potRound: true });
  for (const [cx, cy] of [[810, 796], [842, 850], [778, 888]]) {
    cyl(group, cx, cy, 12, 10, 18, palette.oliveChair);
    cyl(group, cx, cy, 12.5, 18, 29, palette.sageDark);
    cyl(group, cx, cy, 8, 2.2, 10, palette.woodWarm);
  }

  return { group };
}
