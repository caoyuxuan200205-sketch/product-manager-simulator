/* 3F uses the same A01–G04 seat identity as the original office. */
(function (root) {
  const pods = [
    { id: 'A', x: -5, z: -3.8, name: '产品策略' }, { id: 'B', x: 3, z: -3.8, name: '体验设计' },
    { id: 'C', x: -9, z: 2.4, name: '用户研究' }, { id: 'D', x: -1, z: 2.4, name: '产品协作' }, { id: 'E', x: 7, z: 2.4, name: '数据增长' },
    { id: 'F', x: -5, z: 8.6, name: '创新探索' }, { id: 'G', x: 3, z: 8.6, name: '项目交付' }
  ];
  const surface = { w: 2.13, d: .91, offsetZ: -.32 };
  const pairOffset = surface.d / 2 - surface.offsetZ;
  const makeDesks = offset => pods.flatMap(p => [[-1.35, -offset, 2], [1.35, -offset, 2], [-1.35, offset, 0], [1.35, offset, 0]].map(([x, z, rotation], i) => ({ id: `${p.id}0${i + 1}`, x: p.x + x, z: p.z + z, rotation })));
  const desks = makeDesks(pairOffset), previousDesks = makeDesks(.95);
  const pantryOffsetZ = 2.6;
  const restrooms = [
    { id: 'mensRoom', name: '男洗手间', label: 'MEN / WC', minX: 3, maxX: 8, doorX: 4.2, color: '#b4cbc3' },
    { id: 'womensRoom', name: '女洗手间', label: 'WOMEN / WC', minX: 8, maxX: 13, doorX: 9.2, color: '#d5c4b5' }
  ].map(r => ({ ...r, minZ: -17.6, maxZ: -12,
    point: { x: r.doorX, z: -10.7 }, inside: { x: r.doorX, z: -12.65 },
    stalls: [0, 1, 2].map(i => ({ x: r.minX + .9 + i * 1.65, z: -16.5, w: 1.5, d: 2.2 })),
    stallApproach: { x: r.minX + .9, z: -14.7 }, stallInside: { x: r.minX + .9, z: -15.9 },
    sink: { x: r.maxX - 1.15, z: -13.35 }, sinkFace: 1
  }));
  const fixed = [
    { id: 'meeting-front-left', x: -11.35, z: -6.8, w: 4.3, d: .12, kind: 'glass' },
    { id: 'meeting-front-right', x: -6.85, z: -6.8, w: 1.5, d: .12, kind: 'glass' },
    { id: 'meeting-side', x: -6.1, z: -9.2, w: .12, d: 4.8, kind: 'glass' },
    { id: 'meeting-furniture', x: -10.1, z: -9.4, w: 5.4, d: 2.8, kind: 'meeting' },
    { id: 'coffee-counter', x: 10.2, z: -11 + pantryOffsetZ, w: 5.6, d: .9, kind: 'coffee' },
    { id: 'pantry-island', x: 10.2, z: -7 + pantryOffsetZ, w: 4.5, d: 2.1, kind: 'island' },
    { id: 'lounge-sofa', x: 12.45, z: 3.8, w: 1.15, d: 3.2, kind: 'sofa' },
    { id: 'lounge-table', x: 10.85, z: 3.8, w: .75, d: 1.7, kind: 'table' },
    { id: 'lounge-chair', x: 12.1, z: 6.4, w: 1.05, d: 1.05, kind: 'chair' },
    { id: 'phone-booths', x: -12.5, z: -3.7, w: 1.55, d: 4.6, kind: 'booths' },
    { id: 'printer', x: -12.55, z: 7, w: 1.1, d: 2.8, kind: 'printer' },
    { id: 'reception', x: 11, z: 10.5, w: 3.4, d: 1.2, kind: 'reception' },
    { id: 'plant-a', x: -13.15, z: .15, w: .7, d: .7, kind: 'plant' },
    { id: 'plant-b', x: 12.9, z: -.2, w: .8, d: .8, kind: 'plant' },
    { id: 'plant-c', x: 12.7, z: 8, w: .8, d: .8, kind: 'plant' }
  ];
  fixed.push(
    { id: 'outside-wing', x: -9.8, z: -14.8, w: 8.4, d: 5.6, kind: 'void' },
    { id: 'lift-core', x: -2.8, z: -14.8, w: 5.6, d: 5.6, kind: 'lift' },
    { id: 'stair-core', x: 1.5, z: -14.8, w: 3, d: 5.6, kind: 'stairs' },
    { id: 'service-store', x: 13.5, z: -14.8, w: 1, d: 5.6, kind: 'storage' },
    ...[3, 8, 13].map(x => ({ id: `wc-wall-${x}`, x, z: -14.8, w: .12, d: 5.6, kind: 'wall' }))
  );
  for (const r of restrooms) {
    const doorway = .65;
    fixed.push(
      { id: `${r.id}-front-left`, x: (r.minX + r.doorX - doorway) / 2, z: -12, w: r.doorX - doorway - r.minX, d: .12, kind: 'wall' },
      { id: `${r.id}-front-right`, x: (r.maxX + r.doorX + doorway) / 2, z: -12, w: r.maxX - r.doorX - doorway, d: .12, kind: 'wall' },
      { id: `${r.id}-vanity`, x: r.maxX - .35, z: -13.45, w: .6, d: 1.9, kind: 'sink' }
    );
    r.stalls.forEach((s, i) => {
      fixed.push({ id: `${r.id}-partition-${i}`, x: s.x - .79, z: -16.5, w: .07, d: 2.2, kind: 'partition' });
      for (const sign of [-1, 1]) fixed.push({ id: `${r.id}-front-${i}-${sign}`, x: s.x + sign * .575, z: -15.4, w: .35, d: .07, kind: 'partition' });
      fixed.push({ id: `${r.id}-toilet-${i}`, x: s.x, z: -16.9, w: .5, d: .85, kind: 'toilet' });
    });
  }
  const zones = [
    { id: 'work', label: '开放工位', x: -1, z: 2.4, zoom: 1.55 },
    { id: 'meeting', label: '玻璃会议室', x: -9.8, z: -9, zoom: 2.8 },
    { id: 'pantry', label: '茶水区', x: 10.2, z: -9 + pantryOffsetZ, zoom: 2.8 },
    { id: 'lounge', label: '休息区', x: 11.7, z: 4.5, zoom: 2.8 },
    { id: 'elevator', label: '电梯厅', x: -2.5, z: -10.3, zoom: 2.8 },
    { id: 'restroom', label: '洗手间全景', x: 8, z: -14.7, zoom: 2.8 },
    { id: 'mensRoom', label: '男洗手间', x: 5.5, z: -14.7, zoom: 3.8 },
    { id: 'womensRoom', label: '女洗手间', x: 10.5, z: -14.7, zoom: 3.8 },
    { id: 'stairs', label: '楼梯间', x: 1.45, z: -14.7, zoom: 3.6 }
  ];
  const config = {
    id: 'floor3', title: '3F · 产品协作层', storageKey: 'pm-office-3d-floor3-layout-v1',
    room: { minX: -14, maxX: 14, minZ: -17.6, maxZ: 12 },
    entry: { x: -2.5, z: -10 }, coffee: { x: 10.2, z: -9.65 + pantryOffsetZ }, glass: { x: -8.35, z: -7.3 },
    destinations: [{ id: 'lounge', name: '休息区', x: 11.05, z: 6.4 }, { id: 'printer', name: '打印区', x: -11.3, z: 7 }, { id: 'reception', name: '接待区', x: 11, z: 9.4 }, ...restrooms.flatMap(r => [r.point, r.inside, r.stallApproach, r.stallInside, r.sink].map((p, i) => ({ ...p, id: `${r.id}-${i}`, name: r.name }))), ...[-4.1, -2.4, -.7].map((x, i) => ({ id: `lift${i}`, name: '电梯', x, z: -10.65 })), ...[-11.25, -10.1, -8.95].map((x, i) => ({ id: `meeting${i}`, name: '会议座位', x, z: -7.35 }))],
    pantryOffsetZ, restrooms, buildExclusions: [{ x: 4.2, z: -14.8, w: 19.6, d: 5.6 }],
    // The back edge is the actual tabletop edge. The front includes the chair.
    deskSurface: surface, deskFootprint: { w: surface.w, d: pairOffset + .95, offsetZ: (.95 - pairOffset) / 2 }, pods, desks, previousDesks, fixed, zones
  };
  root.Office3DFloor = config;
  if (typeof module !== 'undefined') module.exports = config;
})(typeof window === 'undefined' ? globalThis : window);
