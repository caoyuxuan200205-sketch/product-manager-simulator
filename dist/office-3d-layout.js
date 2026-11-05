/* Shared, renderer-independent layout and navigation rules for the 3D study. */
(function (root) {
  'use strict';
  function create(config = null) {
  const STEP = .25, RADIUS = .22;
  const ROOM = config?.room || { minX: -6, maxX: 6, minZ: -5, maxZ: 5 };
  const ENTRY = config?.entry || { x: 0, z: 4.25 }, COFFEE = config?.coffee || { x: 4.4, z: -2.25 }, GLASS_SPOT = config?.glass || { x: -1.75, z: -3.65 };
  const FIXED = config?.fixed || [
    { x: -3.15, z: -2.7, w: 4.8, d: .12, kind: 'glass' },
    { x: -4.3, z: -4.3, w: 2.6, d: .8, kind: 'cabinet' },
    { x: 4.4, z: -3.8, w: 2.3, d: .85, kind: 'coffee' },
    { x: 4.25, z: 1.25, w: 1.15, d: 2.7, kind: 'sofa' },
    { x: 2.95, z: 1.25, w: .65, d: 1.2, kind: 'table' },
    { x: -4.9, z: 3.55, w: .8, d: .8, kind: 'plant' },
    { x: 5, z: -1.2, w: .65, d: .65, kind: 'plant' }
  ];
  const DEFAULT = config?.desks || [
    { id: 'A01', x: -2.65, z: .05, rotation: 0 },
    { id: 'A02', x: .35, z: .05, rotation: 0 }
  ];
  const copy = layout => layout.map(d => ({ ...d }));
  function rotate(x, z, turns) {
    switch (((turns % 4) + 4) % 4) {
      case 1: return { x: z, z: -x };
      case 2: return { x: -x, z: -z };
      case 3: return { x: -z, z: x };
      default: return { x, z };
    }
  }
  function anchor(desk, kind = 'approach') {
    const local = rotate(0, kind === 'seat' ? .48 : 1.6, desk.rotation);
    return { x: desk.x + local.x, z: desk.z + local.z };
  }
  function accessPath(desk) {
    return [[0, 1.6], [.78, 1.6], [.78, .48]].map(([x, z]) => {
      const local = rotate(x, z, desk.rotation);
      return { x: desk.x + local.x, z: desk.z + local.z };
    });
  }
  function box(d) {
    const f = config?.deskFootprint || { w: 2.5, d: 2.25, offsetZ: 0 }, offset = rotate(0, f.offsetZ, d.rotation);
    return { x: d.x + offset.x, z: d.z + offset.z, w: d.rotation % 2 ? f.d : f.w, d: d.rotation % 2 ? f.w : f.d };
  }
  function joins(d, layout) {
    if (!config?.deskSurface) return [];
    const surface = config.deskSurface, candidates = [];
    for (const other of layout) {
      if (other.id === d.id) continue;
      const offsets = d.rotation === other.rotation ? [[-surface.w, 0], [surface.w, 0]] : (d.rotation + 2) % 4 === other.rotation ? [[0, 2 * surface.offsetZ - surface.d]] : [];
      for (const [x, z] of offsets) {
        const offset = rotate(x, z, other.rotation), position = { x: other.x + offset.x, z: other.z + offset.z };
        candidates.push({ ...position, target: other.id, distance: distance(d, position) });
      }
    }
    return candidates.sort((a, b) => a.distance - b.distance);
  }
  function snap(d, layout, radius = .32) { return joins(d, layout).find(p => p.distance <= radius) || null; }
  function restored(layout) {
    // Upgrade only the untouched old default, never a player's custom arrangement.
    const previous = config?.previousDesks;
    if (previous && layout.length === previous.length && previous.every(old => layout.some(d => d.id === old.id && d.rotation === old.rotation && Math.abs(d.x - old.x) < 1e-8 && Math.abs(d.z - old.z) < 1e-8))) return copy(DEFAULT);
    return copy(layout);
  }
  function inside(p, b, pad = 0) { return Math.abs(p.x - b.x) < b.w / 2 + pad && Math.abs(p.z - b.z) < b.d / 2 + pad; }
  function overlap(a, b, gap = .08) { return Math.abs(a.x - b.x) < (a.w + b.w) / 2 + gap && Math.abs(a.z - b.z) < (a.d + b.d) / 2 + gap; }
  function walkable(p, layout, people = []) {
    return p.x >= ROOM.minX + RADIUS && p.x <= ROOM.maxX - RADIUS && p.z >= ROOM.minZ + RADIUS && p.z <= ROOM.maxZ - RADIUS &&
      !FIXED.some(b => inside(p, b, RADIUS)) && !layout.some(d => inside(p, box(d), RADIUS)) && !people.some(b => Math.hypot(p.x - b.x, p.z - b.z) < b.radius);
  }
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  function clear(a, b, layout, people = []) {
    if (!walkable(a, layout, people) || !walkable(b, layout, people)) return false;
    // Exact segment / expanded rectangle intersection. Sampling can miss a tiny
    // corner when a smoothed route is later traversed with a different timestep.
    const delta = { x: b.x - a.x, z: b.z - a.z };
    for (const obstacle of [...FIXED, ...layout.map(box)]) {
      let enter = 0, leave = 1, intersects = true;
      for (const [axis, extent] of [['x', 'w'], ['z', 'd']]) {
        const low = obstacle[axis] - obstacle[extent] / 2 - RADIUS + 1e-9, high = obstacle[axis] + obstacle[extent] / 2 + RADIUS - 1e-9;
        if (Math.abs(delta[axis]) < 1e-12) { if (a[axis] <= low || a[axis] >= high) { intersects = false; break; } }
        else {
          const t1 = (low - a[axis]) / delta[axis], t2 = (high - a[axis]) / delta[axis];
          enter = Math.max(enter, Math.min(t1, t2)); leave = Math.min(leave, Math.max(t1, t2));
          if (enter >= leave) { intersects = false; break; }
        }
      }
      if (intersects) return false;
    }
    const lengthSq = delta.x ** 2 + delta.z ** 2;
    for (const person of people) {
      const t = lengthSq ? Math.max(0, Math.min(1, ((person.x - a.x) * delta.x + (person.z - a.z) * delta.z) / lengthSq)) : 0;
      if (Math.hypot(a.x + delta.x * t - person.x, a.z + delta.z * t - person.z) < person.radius - 1e-9) return false;
    }
    return true;
  }
  function nearest(p, layout, people = []) {
    const candidates = [], gx = Math.round(p.x / STEP), gz = Math.round(p.z / STEP);
    for (let x = gx - 2; x <= gx + 2; x++) for (let z = gz - 2; z <= gz + 2; z++) {
      const q = { x: x * STEP, z: z * STEP };
      if (walkable(q, layout, people) && clear(p, q, layout, people)) candidates.push(q);
    }
    return candidates.sort((a, b) => distance(a, p) - distance(b, p))[0];
  }
  function path(start, end, layout, people = []) {
    if (!walkable(start, layout, people) || !walkable(end, layout, people)) return null;
    if (clear(start, end, layout, people)) return [{ ...start }, { ...end }];
    const first = nearest(start, layout, people), last = nearest(end, layout, people);
    if (!first || !last) return null;
    const key = p => `${Math.round(p.x / STEP)},${Math.round(p.z / STEP)}`;
    const firstKey = key(first), lastKey = key(last), costs = new Map([[firstKey, 0]]), parents = new Map(), points = new Map([[firstKey, first]]);
    const open = [{ p: first, k: firstKey, g: 0, f: distance(first, last) }];
    while (open.length) {
      open.sort((a, b) => b.f - a.f);
      const item = open.pop();
      if (item.g !== costs.get(item.k)) continue;
      if (item.k === lastKey) {
        const raw = [end]; let k = item.k;
        while (k) { raw.unshift(points.get(k)); k = parents.get(k); }
        raw.unshift(start);
        const smooth = [start]; let i = 0;
        while (i < raw.length - 1) {
          let next = i + 1;
          for (let j = raw.length - 1; j > i + 1; j--) if (clear(raw[i], raw[j], layout, people)) { next = j; break; }
          smooth.push(raw[next]); i = next;
        }
        return smooth;
      }
      for (const [dx, dz] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]]) {
        const p = { x: item.p.x + dx, z: item.p.z + dz }, k = key(p), g = item.g + STEP;
        if (g >= (costs.get(k) ?? Infinity) || !clear(item.p, p, layout, people)) continue;
        costs.set(k, g); parents.set(k, item.k); points.set(k, p);
        open.push({ p, k, g, f: g + distance(p, last) });
      }
    }
    return null;
  }
  function validate(layout) {
    if (!Array.isArray(layout) || layout.length !== DEFAULT.length || new Set(layout.map(d => d?.id)).size !== DEFAULT.length) return { ok: false, reason: '布局数据不完整' };
    for (const d of layout) {
      if (!d || typeof d !== 'object' || !DEFAULT.some(t => t.id === d.id) || !Number.isFinite(d.x) || !Number.isFinite(d.z) || !Number.isInteger(d.rotation) || d.rotation < 0 || d.rotation > 3) return { ok: false, reason: '工位数据无效' };
      const b = box(d);
      if (config?.buildExclusions?.some(f => overlap(b, f, 0))) return { ok: false, reason: `${d.id} 不能放入公共设施区` };
      if (b.x - b.w / 2 < ROOM.minX + .1 || b.x + b.w / 2 > ROOM.maxX - .1 || b.z - b.d / 2 < ROOM.minZ + .1 || b.z + b.d / 2 > ROOM.maxZ - .1) return { ok: false, reason: `${d.id} 超出房间边界` };
      if (FIXED.some(f => overlap(b, f)) || layout.some(other => other.id !== d.id && overlap(b, box(other), config?.deskSurface ? -1e-8 : .08))) return { ok: false, reason: `${d.id} 与家具或玻璃墙重叠` };
    }
    const reachable = config ? reachableFrom(ENTRY, layout) : p => !!path(ENTRY, p, layout);
    for (const d of layout) {
      if (!reachable(anchor(d))) return { ok: false, reason: `${d.id} 的入座通道被挡住了` };
      const others = layout.filter(other => other.id !== d.id), access = accessPath(d);
      for (let i = 1; i < access.length; i++) if (!clear(access[i - 1], access[i], others)) return { ok: false, reason: `${d.id} 的侧面入座空间不足` };
    }
    if (!reachable(COFFEE)) return { ok: false, reason: '请留出通往咖啡区的通道' };
    if (!reachable(GLASS_SPOT)) return { ok: false, reason: '请留出通往玻璃墙后方的通道' };
    for (const p of config?.destinations || []) if (!reachable(p)) return { ok: false, reason: `请留出通往${p.name}的通道` };
    return { ok: true, reason: `位置可用 · ${DEFAULT.length} 个工位与公共通道均可到达` };
  }
  function reachableFrom(start, layout) {
    const first = nearest(start, layout); if (!first) return () => false;
    const minX = Math.ceil(ROOM.minX / STEP), minZ = Math.ceil(ROOM.minZ / STEP);
    const width = Math.floor(ROOM.maxX / STEP) - minX + 1, height = Math.floor(ROOM.maxZ / STEP) - minZ + 1;
    const free = new Uint8Array(width * height), seen = new Uint8Array(width * height), queue = new Int32Array(width * height);
    const obstacles = [...FIXED, ...layout.map(box)];
    for (let z = 0; z < height; z++) for (let x = 0; x < width; x++) {
      const p = { x: (minX + x) * STEP, z: (minZ + z) * STEP };
      free[z * width + x] = p.x >= ROOM.minX + RADIUS && p.x <= ROOM.maxX - RADIUS && p.z >= ROOM.minZ + RADIUS && p.z <= ROOM.maxZ - RADIUS && !obstacles.some(b => inside(p, b, RADIUS)) ? 1 : 0;
    }
    const firstIndex = (Math.round(first.z / STEP) - minZ) * width + Math.round(first.x / STEP) - minX;
    queue[0] = firstIndex; seen[firstIndex] = 1; let head = 0, tail = 1;
    // All obstacles are axis-aligned rectangles inflated by a radius wider than
    // half a cell; adjacent free cells cannot jump across a thin glass partition.
    while (head < tail) {
      const current = queue[head++], x = current % width, z = Math.floor(current / width);
      for (const next of [x ? current - 1 : -1, x + 1 < width ? current + 1 : -1, z ? current - width : -1, z + 1 < height ? current + width : -1]) {
        if (next < 0 || !free[next] || seen[next]) continue; seen[next] = 1; queue[tail++] = next;
      }
    }
    return p => {
      if (!walkable(p, layout)) return false; const q = nearest(p, layout); if (!q) return false;
      return !!seen[(Math.round(q.z / STEP) - minZ) * width + Math.round(q.x / STEP) - minX];
    };
  }
  return { STEP, ROOM, RADIUS, ENTRY, COFFEE, GLASS_SPOT, FIXED, DEFAULT, config, copy, rotate, anchor, accessPath, box, joins, snap, restored, walkable, clear, path, validate, distance, create };
  }
  const fullFloor = typeof window !== 'undefined' && root.Office3DFloor && new URLSearchParams(root.location.search).get('scene') !== 'study';
  root.Office3DLayout = create(fullFloor ? root.Office3DFloor : null);
  if (typeof module !== 'undefined') module.exports = root.Office3DLayout;
})(typeof window === 'undefined' ? globalThis : window);
