/* 1:1 isometric 3D voxel-block toolkit & shared building core for pixel mode.
 * Maps 1536×1024 floor coordinates bijectively into 3D space (0px drift).
 */
import * as THREE from './vendor/three/three.module.js';
import { applyGrain, inferGrainKind } from './office-pixel-3d-grain.js';

export const CANVAS_W = 1536;
export const CANVAS_H = 1024;
export const SLOPE = 0.55;
export const ELEVATION_K = SLOPE * Math.sqrt(2 / (1 - SLOPE * SLOPE));
export const HEIGHT_SCALE = 1 / Math.sqrt(1 - SLOPE * SLOPE);
// Unit vectors in 3D (x, z) corresponding to screen-isometric axes:
// +U goes up-right on screen (dpx > 0, dpy < 0) => (0, -1) in (x, z)
// +V goes down-right on screen (dpx > 0, dpy > 0) => (+1, 0) in (x, z)
// Wait: let's verify!
// x = (dx + dy / SLOPE) / sqrt(2), z = (-dx + dy / SLOPE) / sqrt(2)
// For +U (dpx = +cos, dpy = -SLOPE*cos): dx > 0, dy = -SLOPE * dx => x = 0, z = -sqrt(2)*dx (along -Z!)
// For +V (dpx = +cos, dpy = +SLOPE*cos): dx > 0, dy = +SLOPE * dx => x = +sqrt(2)*dx, z = 0 (along +X!)

export function world(px, py, h = 0) {
  const dx = px - CANVAS_W / 2;
  const dy = py - CANVAS_H / 2;
  return new THREE.Vector3(
    (dx + dy / SLOPE) * Math.SQRT1_2,
    h * HEIGHT_SCALE,
    (-dx + dy / SLOPE) * Math.SQRT1_2
  );
}

export function createCamera() {
  const cam = new THREE.OrthographicCamera(
    -CANVAS_W / 2, CANVAS_W / 2,
    CANVAS_H / 2, -CANVAS_H / 2,
    1, 9000
  );
  const dist = 3200;
  cam.position.set(dist, dist * ELEVATION_K, dist);
  cam.up.set(0, 1, 0);
  cam.lookAt(0, 0, 0);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
  return cam;
}

export function createPatternTexture(drawFn, w = 128, h = 128, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  // Add deterministic 2x2 pixel-art speckle across the entire pattern canvas
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let y = 0; y < h; y += 2) {
    for (let x = 0; x < w; x += 2) {
      let hsh = ((x * 374761393 + y * 668265263) ^ 0x5bf03635) >>> 0;
      hsh = Math.imul(hsh ^ (hsh >>> 13), 1274126177) >>> 0;
      const delta = ((hsh & 0xff) / 255 - 0.5) * 18;
      for (let dy = 0; dy < 2 && y + dy < h; dy++) {
        for (let dx = 0; dx < 2 && x + dx < w; dx++) {
          const i = ((y + dy) * w + (x + dx)) * 4;
          d[i] = Math.max(0, Math.min(255, d[i] + delta));
          d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + delta));
          d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + delta));
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}

export function createFloorTextures() {
  return {
    carpetGray: createPatternTexture((ctx, w, h) => {
      ctx.fillStyle = '#979b9e';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) {
        for (let x = 0; x < w; x += 32) {
          const odd = ((x / 32) + (y / 32)) % 2;
          ctx.fillStyle = odd ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.035)';
          ctx.fillRect(x, y, 32, 32);
          // Subtle orthogonal tuft ribs inside each module
          ctx.fillStyle = 'rgba(255,255,255,0.03)';
          for (let i = 2; i < 32; i += 4) {
            if (odd) ctx.fillRect(x + i, y, 1, 32);
            else ctx.fillRect(x, y + i, 32, 1);
          }
          ctx.fillStyle = 'rgba(48,54,60,0.13)';
          ctx.fillRect(x, y, 32, 1);
          ctx.fillRect(x, y, 1, 32);
        }
      }
    }, 128, 128, 1, 1),
    carpetGreige: createPatternTexture((ctx, w, h) => {
      ctx.fillStyle = '#b0a595';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) {
        for (let x = 0; x < w; x += 32) {
          const odd = ((x / 32) + (y / 32)) % 2;
          ctx.fillStyle = odd ? 'rgba(255,248,236,0.04)' : 'rgba(72,58,44,0.035)';
          ctx.fillRect(x, y, 32, 32);
          // Fine 2px linear wool cord ribs
          for (let r = 0; r < 32; r += 3) {
            ctx.fillStyle = r % 6 === 0 ? 'rgba(255,250,242,0.07)' : 'rgba(82,68,52,0.065)';
            ctx.fillRect(x, y + r, 32, 1);
          }
          ctx.fillStyle = 'rgba(84,70,55,0.14)';
          ctx.fillRect(x, y, 32, 1);
          ctx.fillRect(x, y, 1, 32);
        }
      }
    }, 128, 128, 1, 1),
    carpetCharcoal: createPatternTexture((ctx, w, h) => {
      ctx.fillStyle = '#5f646c';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) {
        for (let x = 0; x < w; x += 32) {
          const odd = ((x / 32) + (y / 32)) % 2;
          ctx.fillStyle = odd ? 'rgba(255,255,255,0.055)' : 'rgba(14,18,24,0.075)';
          ctx.fillRect(x, y, 32, 32);
          ctx.fillStyle = 'rgba(255,255,255,0.035)';
          for (let i = 3; i < 32; i += 4) {
            if (odd) ctx.fillRect(x + i, y, 1, 32);
            else ctx.fillRect(x, y + i, 32, 1);
          }
          ctx.fillStyle = 'rgba(22,26,32,0.24)';
          ctx.fillRect(x, y, 32, 1);
          ctx.fillRect(x, y, 1, 32);
        }
      }
    }, 128, 128, 1, 1),
    carpetHerringbone: createPatternTexture((ctx, w, h) => {
      ctx.fillStyle = '#798e9f';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) {
        for (let x = 0; x < w; x += 16) {
          const dir = ((x / 16) + (y / 16)) % 2;
          ctx.fillStyle = dir ? 'rgba(255,255,255,0.04)' : 'rgba(24,40,54,0.04)';
          ctx.fillRect(x, y, 16, 16);
          ctx.fillStyle = 'rgba(32,50,66,0.16)';
          for (let i = 0; i < 16; i += 2) {
            const py = dir ? y + i : y + 15 - i;
            ctx.fillRect(x + i, py % h, 2, 2);
          }
        }
      }
    }, 128, 128, 1, 1),
    stoneBeige: createPatternTexture((ctx, w, h) => {
      ctx.fillStyle = '#ddd1be';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) {
        for (let x = 0; x < w; x += 32) {
          const tone = ((x * 7 + y * 13) % 5) - 2;
          ctx.fillStyle = tone > 0 ? `rgba(255,252,244,${tone * 0.035})` : `rgba(110,92,70,${-tone * 0.03})`;
          ctx.fillRect(x + 1, y + 1, 30, 30);
          ctx.fillStyle = 'rgba(120,103,82,0.24)';
          ctx.fillRect(x, y, 32, 1);
          ctx.fillRect(x, y, 1, 32);
        }
      }
    }, 128, 128, 1, 1),
    lobbyStone: createPatternTexture((ctx, w, h) => {
      ctx.fillStyle = '#dfd4c2';
      ctx.fillRect(0, 0, w, h);
      // Screen-aligned rectangular stone slabs (32×21 px) parallel to elevator bank!
      const stepX = 32, stepY = 16;
      for (let row = 0; row < h / stepY; row++) {
        const y = row * stepY;
        const shift = (row % 2) * 16;
        for (let col = -1; col < w / stepX + 1; col++) {
          const x = col * stepX + shift;
          const tone = ((col * 11 + row * 7) % 5) - 2;
          ctx.fillStyle = tone > 0 ? `rgba(255,252,245,${tone * 0.035})` : `rgba(112,95,74,${-tone * 0.03})`;
          ctx.fillRect(x + 1, y + 1, stepX - 1, stepY - 1);
          ctx.fillStyle = 'rgba(118,102,82,0.28)';
          ctx.fillRect(x, y, stepX, 1);
          ctx.fillRect(x, y, 1, stepY);
        }
      }
    }, 128, 128, 1, 1),
    oakPlanks: createPatternTexture((ctx, w, h) => {
      ctx.fillStyle = '#cca26e';
      ctx.fillRect(0, 0, w, h);
      // 16 crisp horizontal oak planks per 128px (~8px tall each), parallel to elevator doors!
      const plankH = 8;
      for (let row = 0; row < h / plankH; row++) {
        const y = row * plankH;
        const tone = ((row * 5 + 3) % 5) - 2;
        ctx.fillStyle = tone >= 0 ? `rgba(255,238,210,${0.04 + tone * 0.035})` : `rgba(105,66,28,${0.04 + (-tone) * 0.035})`;
        ctx.fillRect(0, y, w, plankH - 1);
        // Subtle horizontal wood grain streak inside plank
        ctx.fillStyle = 'rgba(120,78,36,0.14)';
        ctx.fillRect(0, y + 3 + (row % 3), w, 1);
        // Plank seam & staggered vertical butt joints
        ctx.fillStyle = 'rgba(92,58,25,0.36)';
        ctx.fillRect(0, y, w, 1);
        const j1 = (row * 37 + 14) % w;
        const j2 = (j1 + 64) % w;
        ctx.fillRect(j1, y, 1, plankH);
        ctx.fillRect(j2, y, 1, plankH);
      }
    }, 128, 128, 1, 1),
    terrazzoDark: createPatternTexture((ctx, w, h) => {
      ctx.fillStyle = '#5e656e';
      ctx.fillRect(0, 0, w, h);
      const chips = ['#9aa4ae', '#d6dde4', '#41464e', '#c6b7a3', '#7f8994'];
      for (let i = 0; i < 180; i++) {
        ctx.fillStyle = chips[i % chips.length];
        const x = (i * 29 + 7) % w, y = (i * 53 + 11) % h;
        ctx.fillRect(x, y, 2 + (i % 2), 1 + ((i >> 1) % 2));
      }
      for (let gy = 0; gy < h; gy += 16) {
        ctx.fillStyle = 'rgba(30,35,42,0.3)';
        ctx.fillRect(0, gy, w, 1);
      }
      for (let gx = 0; gx < w; gx += 32) {
        ctx.fillStyle = 'rgba(30,35,42,0.28)';
        ctx.fillRect(gx, 0, 1, h);
      }
    }, 128, 128, 1, 1),
    restaurantTile: createPatternTexture((ctx, w, h) => {
      ctx.fillStyle = '#9fa19f';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) {
        for (let x = 0; x < w; x += 32) {
          const odd = ((x / 32) + (y / 32)) % 2;
          ctx.fillStyle = odd ? 'rgba(255,255,255,0.03)' : 'rgba(35,38,40,0.035)';
          ctx.fillRect(x + 1, y + 1, 30, 30);
          ctx.fillStyle = 'rgba(62,65,68,0.18)';
          ctx.fillRect(x, y, 32, 1);
          ctx.fillRect(x, y, 1, 32);
        }
      }
    }, 128, 128, 1, 1),
    restroomTile: createPatternTexture((ctx, w, h) => {
      ctx.fillStyle = '#d9d3c7';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(110,104,94,0.22)';
      for (let g = 0; g < w; g += 16) {
        ctx.fillRect(g, 0, 1, h);
        ctx.fillRect(0, g, w, 1);
      }
    }, 64, 64, 1, 1)
  };
}

export function createKit(scene, textures) {
  const matCache = new Map();
  function mat(color, opts = {}) {
    const key = color + '|' + JSON.stringify(opts);
    if (!matCache.has(key)) {
      const { grainKind, grainStrength, ...threeOpts } = opts;
      const kind = inferGrainKind(color, opts);
      const strength = grainStrength ?? (
        kind === 'foliage' ? 0.14
        : kind === 'wood' ? 0.115
        : kind === 'fabric' ? 0.105
        : kind === 'metal' ? 0.065
        : 0.085
      );
      const m = new THREE.MeshStandardMaterial({
        color,
        roughness: opts.roughness ?? 0.84,
        metalness: opts.metalness ?? 0.02,
        ...threeOpts
      });
      applyGrain(m, { kind, strength });
      matCache.set(key, m);
    }
    return matCache.get(key);
  }

  const palette = {
    slabEdge: mat('#55595e', { roughness: 0.9 }),
    slabLipTop: mat('#7a7f84', { roughness: 0.86 }),
    wallCream: mat('#ebdfc9', { roughness: 0.85 }),
    wallCreamBright: mat('#f4ece0', { roughness: 0.82 }),
    wallInner: mat('#dfd2bc', { roughness: 0.86 }),
    copingDark: mat('#383e46', { roughness: 0.78 }),
    copingWhite: mat('#f7f5f0', { roughness: 0.8 }),
    frameSlate: mat('#3a464c', { roughness: 0.65, metalness: 0.18 }),
    steelDoor: mat('#9da0a4', { roughness: 0.46, metalness: 0.35 }),
    steelDark: mat('#676d73', { roughness: 0.55, metalness: 0.28 }),
    steelBright: mat('#c7cdd1', { roughness: 0.35, metalness: 0.42 }),
    brushedFridge: mat('#8e959c', { roughness: 0.42, metalness: 0.36 }),
    woodOak: mat('#c89862', { roughness: 0.78 }),
    woodLight: mat('#dcc09a', { roughness: 0.78 }),
    woodWarm: mat('#b6814c', { roughness: 0.8 }),
    woodWalnut: mat('#7c553b', { roughness: 0.76 }),
    counterCream: mat('#f4efe4', { roughness: 0.72 }),
    deskWhite: mat('#f5f3ec', { roughness: 0.74 }),
    chairBlack: mat('#3e434a', { roughness: 0.75 }),
    chairBase: mat('#2b3036', { roughness: 0.65, metalness: 0.2 }),
    sageChair: mat('#7e9f86', { roughness: 0.84 }),
    sageSofa: mat('#8eac91', { roughness: 0.86 }),
    sageDark: mat('#64826c', { roughness: 0.86 }),
    oliveChair: mat('#738c54', { roughness: 0.85 }),
    terracotta: mat('#c87645', { roughness: 0.84 }),
    rugOrange: mat('#cf7d4a', { roughness: 0.94 }),
    rugCream: mat('#e6dccb', { roughness: 0.94 }),
    rugOlive: mat('#909874', { roughness: 0.94 }),
    rugTaupe: mat('#b8a693', { roughness: 0.94 }),
    boothGreen: mat('#889982', { roughness: 0.82 }),
    monitorDark: mat('#2a3138', { roughness: 0.52, metalness: 0.15 }),
    monitorScreen: mat('#394854', { roughness: 0.35, metalness: 0.1, emissive: '#223340', emissiveIntensity: 0.22 }),
    ceramicWhite: mat('#f8f7f3', { roughness: 0.38, metalness: 0.05 }),
    waterBlue: mat('#b4dede', { roughness: 0.22, metalness: 0.1 }),
    goldBrass: mat('#deb152', { roughness: 0.34, metalness: 0.58, emissive: '#6e4e12', emissiveIntensity: 0.15 }),
    lampGlow: new THREE.MeshBasicMaterial({ color: '#ffebb3' }),
    ledGreen: new THREE.MeshBasicMaterial({ color: '#7ce898' }),
    ledAmber: new THREE.MeshBasicMaterial({ color: '#ffd36b' }),
    signWhite: new THREE.MeshBasicMaterial({ color: '#f5f8f8' }),
    leafDark: mat('#4d7343', { roughness: 0.86 }),
    leafMid: mat('#6a9352', { roughness: 0.84 }),
    leafBright: mat('#88af63', { roughness: 0.82 }),
    soil: mat('#5c4b3b', { roughness: 0.95 }),
    potCream: mat('#e6dcc8', { roughness: 0.82 }),
    potWood: mat('#bc8f5b', { roughness: 0.82 }),
    potDark: mat('#6f675d', { roughness: 0.86 }),
    marbleDark: mat('#54565b', { roughness: 0.48, metalness: 0.12 }),
    glassWindow: new THREE.MeshPhysicalMaterial({
      color: '#9ad0cb',
      transparent: true,
      opacity: 0.42,
      roughness: 0.15,
      metalness: 0.05,
      depthWrite: false,
      side: THREE.DoubleSide
    }),
    glassPartition: new THREE.MeshPhysicalMaterial({
      color: '#8cc9c2',
      transparent: true,
      opacity: 0.32,
      roughness: 0.14,
      metalness: 0.04,
      depthWrite: false,
      side: THREE.DoubleSide
    }),
    glassClear: new THREE.MeshPhysicalMaterial({
      color: '#cbe8e6',
      transparent: true,
      opacity: 0.28,
      roughness: 0.12,
      metalness: 0.05,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  };

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 18);

  function addMesh(parent, geo, material, cast = true, receive = true) {
    const m = new THREE.Mesh(geo, material);
    m.castShadow = cast;
    m.receiveShadow = receive;
    parent.add(m);
    return m;
  }

  // Extrude any 2D polygon defined directly in 1536×1024 floor pixels from height h0 to h1 (in screen vertical px).
  function polySlab(parent, pts2D, h0, h1, material, { cast = true, receive = true, uvMode = null, uvScale = 128 } = {}) {
    const shape = new THREE.Shape();
    pts2D.forEach(([px, py], idx) => {
      const v = world(px, py, 0);
      if (idx === 0) shape.moveTo(v.x, -v.z);
      else shape.lineTo(v.x, -v.z);
    });
    shape.closePath();
    const depth = Math.max(0.2, (h1 - h0) * HEIGHT_SCALE);
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    if (uvMode) {
      const pos = geo.getAttribute('position');
      const uv = geo.getAttribute('uv');
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), z = pos.getZ(i);
        if (uvMode === 'screen') {
          const sx = (x - z) * Math.SQRT1_2 + CANVAS_W / 2;
          const sy = (x + z) * Math.SQRT1_2 * SLOPE + CANVAS_H / 2;
          uv.setXY(i, sx / uvScale, -sy / uvScale);
        } else {
          uv.setXY(i, x / uvScale, -z / uvScale);
        }
      }
      uv.needsUpdate = true;
    }
    const m = addMesh(parent, geo, material, cast, receive);
    m.position.y = h0 * HEIGHT_SCALE;
    return m;
  }

  // Oriented 3D box at floor pixel (cx, cy), spanning wU along up-right (-Z) and dV along down-right (+X).
  // Note: 1 unit in 3D X or Z projects to 1/sqrt(2) = 0.7071 px horizontally on screen.
  // Passing wPxU / dPxV in horizontal screen-axis pixels makes sizing 100% intuitive!
  function isoBox(parent, cx, cy, wPxU, dPxV, h0, h1, material, { angle = 0, cast = true, receive = true } = {}) {
    const pos = world(cx, cy, (h0 + h1) / 2);
    const wX = dPxV * Math.SQRT2;
    const dZ = wPxU * Math.SQRT2;
    const hY = Math.max(0.2, (h1 - h0) * HEIGHT_SCALE);
    const m = addMesh(parent, unitBox, material, cast, receive);
    m.position.copy(pos);
    m.scale.set(wX, hY, dZ);
    if (angle) m.rotation.y = angle;
    return m;
  }

  // Box aligned along an arbitrary 2D floor segment p1 -> p2, with perpendicular thickness (in world units / sqrt2).
  function segBox(parent, p1, p2, thickPx, h0, h1, material, { cast = true, receive = true } = {}) {
    const a = world(p1[0], p1[1], 0);
    const b = world(p2[0], p2[1], 0);
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (len < 0.01) return null;
    const hY = Math.max(0.2, (h1 - h0) * HEIGHT_SCALE);
    const m = addMesh(parent, unitBox, material, cast, receive);
    m.position.set((a.x + b.x) / 2, ((h0 + h1) / 2) * HEIGHT_SCALE, (a.z + b.z) / 2);
    m.scale.set(len, hY, thickPx * Math.SQRT2);
    m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
    return m;
  }

  // Architectural wall with dark-slate + white roof coping trim (matching the pixel floor art's cut walls).
  function archWall(parent, p1, p2, thickPx, h0, h1, wallMat = palette.wallCream, coping = true) {
    const g = new THREE.Group();
    parent.add(g);
    segBox(g, p1, p2, thickPx, h0, h1, wallMat);
    if (coping) {
      segBox(g, p1, p2, thickPx + 1.4, h1, h1 + 3.2, palette.copingDark, { cast: false });
      segBox(g, p1, p2, Math.max(2, thickPx - 2.4), h1 + 3.2, h1 + 4.8, palette.copingWhite, { cast: false });
    }
    return g;
  }

  // Architectural structural column with top coping cap.
  function archColumn(parent, cx, cy, wPxU, dPxV, h0, h1, wallMat = palette.wallCreamBright) {
    const g = new THREE.Group();
    parent.add(g);
    isoBox(g, cx, cy, wPxU, dPxV, h0, h1, wallMat);
    isoBox(g, cx, cy, wPxU + 1.5, dPxV + 1.5, h1, h1 + 3, palette.copingDark, { cast: false });
    isoBox(g, cx, cy, Math.max(3, wPxU - 2), Math.max(3, dPxV - 2), h1 + 3, h1 + 4.8, palette.copingWhite, { cast: false });
    return g;
  }

  // Multi-bay glass curtain wall with dark slate mullions, top/bottom rails, transom bar, and tinted 3D glass.
  function curtainWall(parent, p1, p2, h0, h1, bays = 4, { glassMat = palette.glassWindow, transomRatio = 0.32, coping = false } = {}) {
    const g = new THREE.Group();
    parent.add(g);
    segBox(g, p1, p2, 5.5, h0, h0 + 6, palette.frameSlate);
    segBox(g, p1, p2, 5.5, h1 - 5, h1, palette.frameSlate);
    if (coping) {
      segBox(g, p1, p2, 7, h1, h1 + 3.5, palette.copingDark, { cast: false });
    }
    if (transomRatio > 0) {
      const th = h0 + (h1 - h0) * transomRatio;
      segBox(g, p1, p2, 4.2, th - 1.5, th + 1.5, palette.frameSlate, { cast: false });
    }
    for (let i = 0; i <= bays; i++) {
      const t = i / bays;
      const mx = p1[0] + (p2[0] - p1[0]) * t;
      const my = p1[1] + (p2[1] - p1[1]) * t;
      isoBox(g, mx, my, 3.2, 3.2, h0, h1, palette.frameSlate, { cast: i === 0 || i === bays });
      if (i < bays) {
        const q1 = [p1[0] + (p2[0] - p1[0]) * (t + 0.02), p1[1] + (p2[1] - p1[1]) * (t + 0.02)];
        const q2 = [p1[0] + (p2[0] - p1[0]) * ((i + 1) / bays - 0.02), p1[1] + (p2[1] - p1[1]) * ((i + 1) / bays - 0.02)];
        segBox(g, q1, q2, 1.6, h0 + 6, h1 - 5, glassMat, { cast: false, receive: false });
      }
    }
    return g;
  }

  // Cylinder helper at floor pixel (cx, cy) from h0 to h1 with radius in screen-axis pixels.
  function cyl(parent, cx, cy, radiusPx, h0, h1, material, { cast = true, receive = true, scaleZ = 1 } = {}) {
    const pos = world(cx, cy, (h0 + h1) / 2);
    const r = radiusPx * Math.SQRT2;
    const hY = Math.max(0.2, (h1 - h0) * HEIGHT_SCALE);
    const m = addMesh(parent, unitCyl, material, cast, receive);
    m.position.copy(pos);
    m.scale.set(r, hY, r * scaleZ);
    return m;
  }

  // Signature 3D voxel potted plant — layered cubic foliage blocks matching voxel-actors aesthetic!
  function voxelPlant(parent, cx, cy, h0 = 0, { scale = 1, potMat = palette.potCream, potH = 18, tall = false, potRound = false } = {}) {
    const g = new THREE.Group();
    parent.add(g);
    const s = scale;
    const ph = potH * s;
    if (potRound) {
      cyl(g, cx, cy, 8.5 * s, h0, h0 + ph, potMat);
      cyl(g, cx, cy, 7.5 * s, h0 + ph - 1, h0 + ph + 1.2, palette.soil, { cast: false });
    } else {
      isoBox(g, cx, cy, 15 * s, 15 * s, h0, h0 + ph, potMat);
      isoBox(g, cx, cy, 12.5 * s, 12.5 * s, h0 + ph - 1, h0 + ph + 1.2, palette.soil, { cast: false });
    }
    const stemTop = h0 + ph + (tall ? 28 : 16) * s;
    isoBox(g, cx, cy, 3 * s, 3 * s, h0 + ph, stemTop, palette.leafDark, { cast: false });

    const layers = tall
      ? [
          [0, 0, 8, 13, 13, 9, palette.leafDark],
          [-6, -3, 13, 10, 9, 8, palette.leafMid],
          [6, 3, 14, 10, 9, 8, palette.leafMid],
          [-4, 5, 16, 9, 10, 8, palette.leafBright],
          [5, -4, 18, 9, 9, 8, palette.leafBright],
          [0, 0, 22, 11, 11, 9, palette.leafMid],
          [-3, -2, 28, 8, 8, 7, palette.leafBright],
          [3, 2, 30, 7, 7, 6, palette.leafBright]
        ]
      : [
          [0, 0, 5, 13, 13, 8, palette.leafDark],
          [-6, -2, 9, 9, 8, 7, palette.leafMid],
          [6, 2, 10, 9, 8, 7, palette.leafMid],
          [-3, 5, 11, 8, 9, 7, palette.leafBright],
          [4, -4, 12, 8, 8, 7, palette.leafMid],
          [0, 0, 15, 10, 10, 8, palette.leafBright],
          [1, -1, 20, 6.5, 6.5, 6, palette.leafBright]
        ];
    for (const [ox, oy, oz, wu, dv, hh, m] of layers) {
      isoBox(g, cx + ox * s, cy + oy * s * 0.55, wu * s, dv * s, h0 + ph + oz * s, h0 + ph + (oz + hh) * s, m);
    }
    return g;
  }

  // Rectangular planter trough along segment p1 -> p2 with N lush voxel foliage clusters.
  function planterTrough(parent, p1, p2, widthPx, h0, boxH, boxMat = palette.woodLight, count = 3, plantScale = 0.82) {
    const g = new THREE.Group();
    parent.add(g);
    segBox(g, p1, p2, widthPx, h0, h0 + boxH, boxMat);
    segBox(g, p1, p2, Math.max(4, widthPx - 3), h0 + boxH - 1, h0 + boxH + 1.2, palette.soil, { cast: false });
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : (i + 0.5) / count;
      const px = p1[0] + (p2[0] - p1[0]) * t;
      const py = p1[1] + (p2[1] - p1[1]) * t;
      const sub = [
        [0, 0, 2, 12, 12, 8, palette.leafDark],
        [-4, 2, 6, 9, 8, 7, palette.leafMid],
        [4, -2, 7, 9, 8, 7, palette.leafBright],
        [0, 0, 11, 8, 8, 7, palette.leafBright]
      ];
      for (const [ox, oy, oz, wu, dv, hh, m] of sub) {
        isoBox(g, px + ox * plantScale, py + oy * plantScale * 0.55, wu * plantScale, dv * plantScale, h0 + boxH + oz * plantScale, h0 + boxH + (oz + hh) * plantScale, m);
      }
    }
    return g;
  }

  // Real 3D vertical timber slat partition screen along p1 -> p2.
  function woodSlatScreen(parent, p1, p2, h0, h1, slatCount = 12, woodMat = palette.woodWarm) {
    const g = new THREE.Group();
    parent.add(g);
    segBox(g, p1, p2, 4.5, h0, h0 + 4, woodMat);
    segBox(g, p1, p2, 4.5, h1 - 3.5, h1, woodMat);
    for (let i = 0; i <= slatCount; i++) {
      const t = i / slatCount;
      const px = p1[0] + (p2[0] - p1[0]) * t;
      const py = p1[1] + (p2[1] - p1[1]) * t;
      isoBox(g, px, py, 2.4, 3.8, h0 + 4, h1 - 3.5, woodMat);
    }
    return g;
  }

  // Merge all non-transparent, non-dynamic meshes inside `rootGroup` by material to minimize WebGL draw calls.
  function batchStatic(rootGroup) {
    rootGroup.updateMatrixWorld(true);
    const inv = rootGroup.matrixWorld.clone().invert();
    const buckets = new Map();
    const toRemove = [];
    rootGroup.traverse(obj => {
      if (!obj.isMesh || Array.isArray(obj.material) || obj.material.transparent) return;
      for (let anc = obj; anc && anc !== rootGroup; anc = anc.parent) {
        if (anc.userData?.dynamic) return;
      }
      const key = `${obj.material.uuid}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}`;
      if (!buckets.has(key)) {
        buckets.set(key, { mat: obj.material, cast: obj.castShadow, receive: obj.receiveShadow, geos: [] });
      }
      const g = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, obj.matrixWorld));
      buckets.get(key).geos.push(g);
      toRemove.push(obj);
    });
    for (const obj of toRemove) {
      obj.removeFromParent();
      if (obj.geometry !== unitBox && obj.geometry !== unitCyl) obj.geometry.dispose();
    }
    for (const b of buckets.values()) {
      if (!b.geos.length) continue;
      const merged = new THREE.BufferGeometry();
      const attrs = ['position', 'normal', 'uv'].filter(a => b.geos.every(g => g.getAttribute(a)));
      for (const attr of attrs) {
        const itemSize = b.geos[0].getAttribute(attr).itemSize;
        const total = b.geos.reduce((sum, g) => sum + g.getAttribute(attr).array.length, 0);
        const out = new Float32Array(total);
        let offset = 0;
        for (const g of b.geos) {
          const arr = g.getAttribute(attr).array;
          out.set(arr, offset);
          offset += arr.length;
        }
        merged.setAttribute(attr, new THREE.BufferAttribute(out, itemSize));
      }
      const mesh = new THREE.Mesh(merged, b.mat);
      mesh.castShadow = b.cast;
      mesh.receiveShadow = b.receive;
      rootGroup.add(mesh);
      b.geos.forEach(g => g.dispose());
    }
  }

  const cachedBoxEdges = new THREE.EdgesGeometry(unitBox, 32);
  const cachedCylEdges = new THREE.EdgesGeometry(unitCyl, 32);
  const outlineMat = new THREE.MeshBasicMaterial({
    color: '#1b262f',
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  // Exact orthographic camera screen basis in world space (1 unit = 1px on 1536×1024 map)
  const camViewDir = new THREE.Vector3(1, ELEVATION_K, 1).normalize();
  const camRight = new THREE.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2);
  const camUp = new THREE.Vector3().crossVectors(camRight, camViewDir.clone().negate()).normalize();
  const viewBias = camViewDir.clone().multiplyScalar(0.75);

  // Convert line segment pairs into true camera-facing quad ribbons (immune to ANGLE gl.lineWidth=1 limit!).
  function segmentsToRibbonQuads(segArray, halfWidth, biasVec, outFloats) {
    for (let i = 0; i < segArray.length; i += 6) {
      const ax = segArray[i], ay = segArray[i + 1], az = segArray[i + 2];
      const bx = segArray[i + 3], by = segArray[i + 4], bz = segArray[i + 5];
      const dx = bx - ax, dy = by - ay, dz = bz - az;
      // Project segment onto orthographic screen plane (camRight, camUp)
      const sx = dx * camRight.x + dy * camRight.y + dz * camRight.z;
      const sy = dx * camUp.x + dy * camUp.y + dz * camUp.z;
      const sLen = Math.hypot(sx, sy);
      if (sLen < 0.05) continue;
      // Perpendicular 2D screen normal (-sy, sx) mapped back into 3D world space
      const nx = (-sy / sLen) * camRight.x + (sx / sLen) * camUp.x;
      const ny = (-sy / sLen) * camRight.y + (sx / sLen) * camUp.y;
      const nz = (-sy / sLen) * camRight.z + (sx / sLen) * camUp.z;
      const ox = nx * halfWidth, oy = ny * halfWidth, oz = nz * halfWidth;
      const bx0 = biasVec ? biasVec.x : 0, by0 = biasVec ? biasVec.y : 0, bz0 = biasVec ? biasVec.z : 0;

      const p0x = ax - ox + bx0, p0y = ay - oy + by0, p0z = az - oz + bz0;
      const p1x = ax + ox + bx0, p1y = ay + oy + by0, p1z = az + oz + bz0;
      const p2x = bx + ox + bx0, p2y = by + oy + by0, p2z = bz + oz + bz0;
      const p3x = bx - ox + bx0, p3y = by - oy + by0, p3z = bz - oz + bz0;

      outFloats.push(
        p0x, p0y, p0z, p1x, p1y, p1z, p2x, p2y, p2z,
        p0x, p0y, p0z, p2x, p2y, p2z, p3x, p3y, p3z
      );
    }
  }

  // Extract true thick crease outlines before static batching.
  function addSubtleOutlines(rootGroup) {
    rootGroup.updateMatrixWorld(true);
    const invRoot = rootGroup.matrixWorld.clone().invert();
    const staticQuads = [];
    const dynamicGroups = new Map();
    const box3 = new THREE.Box3();

    rootGroup.traverse(obj => {
      if (!obj.isMesh || obj.userData?.isOutline || Array.isArray(obj.material)) return;
      if (obj.material.transparent || obj.material.isMeshBasicMaterial) return;
      box3.setFromObject(obj);
      const dy = (box3.max.y - box3.min.y) / HEIGHT_SCALE;
      if (dy < 2.8) return; // skip flat floor/rug/water/inlay layers
      // Proportional stroke width in 1536×1024 map pixels: ~2.1px on walls/furniture, ~1.25px on tiny desk items/leaves
      const widthPx = dy > 24 ? 2.15 : dy > 10 ? 1.85 : 1.25;

      let movingAnc = null;
      for (let anc = obj.parent; anc && anc !== rootGroup; anc = anc.parent) {
        if (anc.userData?.dynamic && (anc.position.x !== 0 || anc.position.z !== 0)) {
          movingAnc = anc;
          break;
        }
      }

      const srcEdges = obj.geometry === unitBox
        ? cachedBoxEdges
        : obj.geometry === unitCyl
          ? cachedCylEdges
          : new THREE.EdgesGeometry(obj.geometry, 32);
      const cloned = srcEdges.clone();
      if (srcEdges !== cachedBoxEdges && srcEdges !== cachedCylEdges) srcEdges.dispose();

      if (movingAnc) {
        const invAnc = movingAnc.matrixWorld.clone().invert();
        cloned.applyMatrix4(new THREE.Matrix4().multiplyMatrices(invAnc, obj.matrixWorld));
        if (!dynamicGroups.has(movingAnc)) dynamicGroups.set(movingAnc, []);
        segmentsToRibbonQuads(cloned.getAttribute('position').array, widthPx * 0.5, viewBias, dynamicGroups.get(movingAnc));
      } else {
        cloned.applyMatrix4(new THREE.Matrix4().multiplyMatrices(invRoot, obj.matrixWorld));
        segmentsToRibbonQuads(cloned.getAttribute('position').array, widthPx * 0.5, viewBias, staticQuads);
      }
      cloned.dispose();
    });

    const buildRibbonMesh = floats => {
      if (!floats.length) return null;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(floats), 3));
      const m = new THREE.Mesh(geo, outlineMat);
      m.castShadow = false;
      m.receiveShadow = false;
      m.userData.isOutline = true;
      m.renderOrder = 1;
      return m;
    };

    const staticMesh = buildRibbonMesh(staticQuads);
    if (staticMesh) rootGroup.add(staticMesh);

    for (const [anc, floats] of dynamicGroups) {
      const dynMesh = buildRibbonMesh(floats);
      if (dynMesh) anc.add(dynMesh);
    }
  }

  return {
    THREE,
    scene,
    textures,
    mat,
    palette,
    world,
    addMesh,
    polySlab,
    isoBox,
    segBox,
    archWall,
    archColumn,
    curtainWall,
    cyl,
    voxelPlant,
    planterTrough,
    woodSlatScreen,
    addSubtleOutlines,
    batchStatic
  };
}

// Create elevator digital badge texture ("03 ↑" etc.)
function createIndicatorTexture(floorNum) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 48;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1b2026';
  ctx.fillRect(0, 0, 128, 48);
  ctx.strokeStyle = '#666e75';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 44);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 26px Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`0${floorNum} ▲`, 64, 25);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Shared outer concrete slab, perimeter columns/windows, 3-lift bank, U-turn stairwell, and Men's/Women's cutaway restrooms!
export function buildSharedShell(kit, floorNum, floorType) {
  const { THREE, palette, textures, mat, polySlab, isoBox, segBox, archWall, archColumn, curtainWall, cyl, voxelPlant } = kit;
  const root = new THREE.Group();
  kit.scene.add(root);
  const doors = {};

  // 1. Main Structural Concrete Slab Plinth (exact pixel outline of the 1536×1024 building!)
  const outerSlabPts = [
    [24, 548],
    [504, 292],
    [504, 198],
    [706, 92],
    [902, 92],
    [998, 146],
    [1072, 106],
    [1178, 166],
    [1316, 168],
    [1530, 286],
    [1394, 364],
    [1272, 412],
    [1504, 558],
    [774, 1005]
  ];
  // Dark architectural slab base (-17 to 0) + top rim trim (-2 to 0.4)
  polySlab(root, outerSlabPts, -17, -1.5, palette.slabEdge, { cast: false, receive: true });
  polySlab(root, outerSlabPts, -1.5, 0, palette.slabLipTop, { cast: false, receive: true });

  // Base interior floor fill according to floorType
  const baseFloorMat = floorType === 'lobby'
    ? mat('#ffffff', { map: textures.stoneBeige, roughness: 0.78 })
    : floorType === 'restaurant'
      ? mat('#ffffff', { map: textures.restaurantTile, roughness: 0.84 })
      : mat('#ffffff', { map: textures.carpetGray, roughness: 0.9 });

  const mainFloorPts = [
    [36, 548],
    [514, 294],
    [514, 204],
    [708, 156],
    [898, 156],
    [982, 204],
    [1182, 244],
    [1388, 364],
    [1276, 414],
    [1492, 556],
    [774, 995]
  ];
  const mainFloorMesh = polySlab(root, mainFloorPts, 0, 1.2, baseFloorMat, { cast: false, receive: true, uvMode: 'iso', uvScale: 104 });
  mainFloorMesh.userData.dynamic = floorNum === 3; // allow 3F carpet material swap!

  // 2. Elevator Lobby Bay (exact inner bay polygon without overlapping meeting room or planter!)
  let elevatorFloorMesh = null;
  const lobbyStonePts = [
    [586, 198],
    [668, 156],
    [898, 156],
    [970, 198],
    [926, 238],
    [648, 238]
  ];
  if (floorType === 'office') {
    elevatorFloorMesh = polySlab(
      root,
      lobbyStonePts,
      1.2,
      2.1,
      mat('#ffffff', { map: textures.lobbyStone, roughness: 0.76 }),
      { cast: false, receive: true, uvMode: 'screen', uvScale: 128 }
    );
    elevatorFloorMesh.userData.dynamic = floorNum === 3;
    // Sleek metallic floor transition strip between elevator stone/wood and workspace carpet
    segBox(root, [648, 238], [926, 238], 2.2, 1.2, 2.35, palette.steelDark, { cast: false });
  }

  // Left elevator lobby window wall + columns
  archColumn(root, 508, 202, 16, 16, 0, 76);
  curtainWall(root, [520, 196], [646, 130], 0, 88, 3, { coping: true });
  archColumn(root, 656, 128, 17, 17, 0, 108);
  // Left angled cheek wall to elevator bank
  archWall(root, [666, 156], [708, 156], 8, 0, 128);
  // Back flat elevator bank wall (708,156 -> 898,156)
  archWall(root, [706, 154], [900, 154], 10, 0, 136);
  // Right angled cheek wall (898,156 -> 974,200)
  archWall(root, [898, 155], [976, 200], 9, 0, 132);
  archColumn(root, 978, 202, 18, 18, 0, 134);

  // Directory / ventilation louver panel on right cheek wall
  segBox(root, [914, 166], [940, 181], 3, 52, 92, palette.frameSlate);
  for (let h = 58; h <= 86; h += 6) {
    segBox(root, [917, 168], [937, 179], 3.8, h, h + 2, palette.steelBright, { cast: false });
  }

  // 3 Stainless-Steel Elevators along y = 156 (x centers: 744, 810, 876)
  const indicatorTex = createIndicatorTexture(floorNum);
  const indicatorMat = new THREE.MeshBasicMaterial({ map: indicatorTex });
  for (const [idx, lx] of [744, 810, 876].entries()) {
    // Outer dark portal frame
    segBox(root, [lx - 24, 157], [lx + 24, 157], 5, 0, 72, palette.frameSlate);
    // Split brushed steel doors + center seam
    segBox(root, [lx - 21, 158], [lx - 1, 158], 3.2, 1, 68, palette.steelDoor);
    segBox(root, [lx + 1, 158], [lx + 21, 158], 3.2, 1, 68, palette.steelDoor);
    segBox(root, [lx - 1, 158.5], [lx + 1, 158.5], 3.4, 1, 68, palette.copingDark, { cast: false });
    // Overhead digital floor indicator
    const indPos = world(lx, 158, 81);
    const indPlate = kit.addMesh(root, new THREE.BoxGeometry(24, 9 * HEIGHT_SCALE, 3), palette.copingDark, false, false);
    indPlate.position.copy(indPos);
    indPlate.rotation.y = Math.PI / 4;
    const indFace = kit.addMesh(root, new THREE.PlaneGeometry(20, 7.5 * HEIGHT_SCALE), indicatorMat, false, false);
    indFace.position.copy(world(lx, 159.5, 81));
    indFace.rotation.y = Math.PI / 4;

    // Warm ceiling sconce + soft golden light wash cone on elevator wall
    cyl(root, lx, 159, 3.0, 121, 126, palette.copingDark, { cast: false });
    cyl(root, lx, 159, 2.6, 119.5, 121.2, palette.lampGlow, { cast: false, receive: false });
    const coneMat = new THREE.MeshBasicMaterial({ color: '#ffe39e', transparent: true, opacity: 0.22, depthWrite: false });
    const cone = kit.addMesh(root, new THREE.CircleGeometry(19, 20), coneMat, false, false);
    cone.position.copy(world(lx, 158.2, 104));
    cone.rotation.y = Math.PI / 4;
    cone.scale.set(1, 0.85, 1);

    // Call button panel between lifts
    if (idx < 2) {
      const bx = lx + 33;
      segBox(root, [bx - 3, 158], [bx + 3, 158], 3.5, 28, 42, palette.copingDark, { cast: false });
      isoBox(root, bx, 159, 1.8, 1.8, 36, 38.5, palette.ledAmber, { cast: false, receive: false });
      isoBox(root, bx, 159, 1.8, 1.8, 31, 33.5, palette.ledAmber, { cast: false, receive: false });
    }
  }

  // Elevator lobby plants (left two & right one)
  voxelPlant(root, 612, 182, 1.5, { scale: 0.95, potH: 17 });
  voxelPlant(root, 668, 162, 1.5, { scale: 0.95, potH: 17 });
  voxelPlant(root, 954, 198, 1.5, { scale: 0.95, potH: 17 });

  // 3. Cutaway Stairwell (x: 998..1180, y: 18..244)
  const stairFloorPts = [[1002, 196], [1072, 154], [1178, 212], [1110, 252]];
  polySlab(root, stairFloorPts, 0, 1.5, mat('#80848a', { roughness: 0.88 }), { cast: false });
  // Rear stairwell walls
  archWall(root, [1000, 148], [1072, 108], 8, 0, 108);
  archWall(root, [1072, 108], [1176, 166], 8, 0, 108);
  // Front-left fire door partition wall (1002,196 -> 1066,234)
  archWall(root, [1002, 196], [1066, 234], 7, 0, 96);
  // Steel fire door with narrow glass vision panel & handle
  segBox(root, [1016, 205], [1046, 223], 8.2, 2, 76, palette.steelDark);
  segBox(root, [1027, 211.5], [1035, 216.3], 9, 36, 64, palette.glassWindow, { cast: false });
  isoBox(root, 1041, 220, 2, 2, 34, 39, palette.steelBright, { cast: false });

  // Lower flight of 8 voxel stairs rising up-right from (1088, 238) toward mid-landing (1142, 206)
  for (let s = 0; s < 8; s++) {
    const t0 = s / 8, t1 = (s + 1) / 8;
    const x0 = 1086 + 56 * t0, y0 = 240 - 32 * t0;
    const x1 = 1086 + 56 * t1, y1 = 240 - 32 * t1;
    const hTop = (s + 1) * 5.2;
    segBox(root, [x0, y0], [x1, y1], 24, 0, hTop - 1.5, palette.steelDark);
    segBox(root, [x0, y0], [x1, y1], 24.5, hTop - 1.5, hTop, palette.wallCream);
  }
  // Mid-landing platform
  polySlab(root, [[1126, 192], [1168, 168], [1182, 180], [1142, 206]], 38, 43, palette.wallCream);
  // Upper flight of 8 voxel stairs rising up-left from mid-landing (1134, 182) toward upper landing (1074, 146)
  for (let s = 0; s < 8; s++) {
    const t0 = s / 8, t1 = (s + 1) / 8;
    const x0 = 1134 - 56 * t0, y0 = 180 - 33 * t0;
    const x1 = 1134 - 56 * t1, y1 = 180 - 33 * t1;
    const hTop = 43 + (s + 1) * 5.2;
    segBox(root, [x0, y0], [x1, y1], 24, 40, hTop - 1.5, palette.steelDark);
    segBox(root, [x0, y0], [x1, y1], 24.5, hTop - 1.5, hTop, palette.wallCream);
  }
  // Stair handrails + posts + warm linear wall light
  for (const [px, py, h0, h1] of [[1082, 232, 4, 28], [1132, 202, 38, 62], [1128, 184, 44, 68], [1078, 152, 82, 104]]) {
    isoBox(root, px, py, 2, 2, h0, h1, palette.copingDark);
  }
  // Sloped rail bars via extruded thin quads or stepped voxel rail
  for (let i = 0; i < 8; i++) {
    const t = (i + 0.5) / 8;
    isoBox(root, 1082 + 50 * t, 232 - 30 * t, 4, 2.5, 24 + i * 4.8, 27 + i * 4.8, palette.copingDark);
    isoBox(root, 1128 - 50 * t, 184 - 32 * t, 2.5, 4, 64 + i * 4.8, 67 + i * 4.8, palette.copingDark);
  }
  segBox(root, [1096, 124], [1128, 142], 3.5, 84, 89, palette.lampGlow, { cast: false, receive: false });

  // 4. Dual Cutaway Restrooms (exact 90° isometric walls + ROOM_DOORS floor line!)
  const wcFloorPts = [[1182, 244], [1316, 170], [1526, 286], [1392, 362]];
  polySlab(root, wcFloorPts, 0, 1.8, mat('#ffffff', { map: textures.restroomTile, roughness: 0.78 }), { cast: false, uvMode: 'iso', uvScale: 52 });

  // Outer restroom perimeter walls & dividing wall (true 0.55 isometric slope!)
  archColumn(root, 1180, 242, 17, 17, 0, 118);
  archWall(root, [1186, 242], [1316, 170], 8, 0, 100); // back-left wall
  archWall(root, [1316, 170], [1526, 286], 8, 0, 100); // back-right wall
  archWall(root, [1526, 286], [1394, 362], 8, 0, 100); // far-right wall
  archWall(root, [1290, 304], [1420, 230], 7, 0, 96);  // center wall dividing Men's & Women's

  // Front restroom corridor wall at exact ROOM_DOORS baseline, with lower vanity window alcoves!
  archWall(root, [1184, 246], [1208, 260], 8, 0, 96);
  segBox(root, [1208, 260], [1244, 279], 8, 76, 96, palette.wallCream); // lintel over Men's door
  archWall(root, [1208, 260], [1244, 279], 8, 96, 96, palette.wallCream);
  archWall(root, [1244, 279], [1288, 304], 7, 0, 56); // lower front wall in front of Men's vanity!
  archWall(root, [1288, 304], [1301, 316], 8, 0, 96);
  segBox(root, [1301, 316], [1340, 337], 8, 76, 96, palette.wallCream); // lintel over Women's door
  archWall(root, [1301, 316], [1340, 337], 8, 96, 96, palette.wallCream);
  archWall(root, [1340, 337], [1382, 360], 7, 0, 56); // lower front wall in front of Women's vanity!
  archWall(root, [1382, 360], [1390, 364], 8, 0, 96);
  archColumn(root, 1392, 366, 18, 18, 0, 108);

  // Operable 3D Restroom Doors with 3D voxel gender symbols!
  function buildRestroomDoor(id, pHinge, pLatch, female) {
    const a = world(pHinge[0], pHinge[1], 0);
    const b = world(pLatch[0], pLatch[1], 0);
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const baseAngle = -Math.atan2(b.z - a.z, b.x - a.x);

    const pivot = new THREE.Group();
    pivot.userData.dynamic = true;
    pivot.position.set(a.x, 0, a.z);
    pivot.rotation.y = baseAngle;
    root.add(pivot);

    // Door slab
    const hY = 75 * HEIGHT_SCALE;
    const leaf = kit.addMesh(pivot, new THREE.BoxGeometry(len, hY, 4.5), palette.steelDark, true, true);
    leaf.position.set(len / 2, hY / 2 + 1.5, 0);

    // Door handle
    const handle = kit.addMesh(pivot, new THREE.BoxGeometry(2.5, 6 * HEIGHT_SCALE, 7), palette.steelBright, false, false);
    handle.position.set(len - 5, 34 * HEIGHT_SCALE, 0);

    // Crisp 3D voxel Male / Female symbol on outer door face
    const iconGroup = new THREE.Group();
    iconGroup.position.set(len / 2, 46 * HEIGHT_SCALE, 2.8);
    pivot.add(iconGroup);
    // Head
    const head = kit.addMesh(iconGroup, new THREE.BoxGeometry(4.2, 4.2 * HEIGHT_SCALE, 1.2), palette.signWhite, false, false);
    head.position.set(0, 9 * HEIGHT_SCALE, 0);
    if (female) {
      // Shoulders + flared dress + legs
      const top = kit.addMesh(iconGroup, new THREE.BoxGeometry(6.5, 5 * HEIGHT_SCALE, 1.2), palette.signWhite, false, false);
      top.position.set(0, 3 * HEIGHT_SCALE, 0);
      const skirt = kit.addMesh(iconGroup, new THREE.BoxGeometry(9.5, 6 * HEIGHT_SCALE, 1.2), palette.signWhite, false, false);
      skirt.position.set(0, -2.2 * HEIGHT_SCALE, 0);
      const legs = kit.addMesh(iconGroup, new THREE.BoxGeometry(4.2, 5.5 * HEIGHT_SCALE, 1.2), palette.signWhite, false, false);
      legs.position.set(0, -7.5 * HEIGHT_SCALE, 0);
    } else {
      // Broad torso + legs
      const torso = kit.addMesh(iconGroup, new THREE.BoxGeometry(8, 8.5 * HEIGHT_SCALE, 1.2), palette.signWhite, false, false);
      torso.position.set(0, 1.5 * HEIGHT_SCALE, 0);
      const legs = kit.addMesh(iconGroup, new THREE.BoxGeometry(5, 7.5 * HEIGHT_SCALE, 1.2), palette.signWhite, false, false);
      legs.position.set(0, -6.5 * HEIGHT_SCALE, 0);
    }

    doors[id] = openAmount => {
      pivot.rotation.y = baseAngle - openAmount * 1.32;
    };
  }

  buildRestroomDoor('mensRoom', [1208, 260], [1244, 279], false);
  buildRestroomDoor('womensRoom', [1301, 316], [1340, 337], true);

  // Interior Restroom Fixtures: Vanity Sinks + Warm Mirror Bars + 3 Cubicle Stalls with 3D Toilets!
  function populateRestroom(vanityP1, vanityP2, basinCount, plantPt, lightP1, lightP2, stallStart, stallStep) {
    // Vanity cabinet & white stone top
    segBox(root, vanityP1, vanityP2, 16, 2, 34, palette.woodLight);
    segBox(root, vanityP1, vanityP2, 17.5, 34, 38, palette.ceramicWhite);
    for (let i = 0; i < basinCount; i++) {
      const t = (i + 0.5) / basinCount;
      const bx = vanityP1[0] + (vanityP2[0] - vanityP1[0]) * t;
      const by = vanityP1[1] + (vanityP2[1] - vanityP1[1]) * t;
      cyl(root, bx, by, 5.8, 37.5, 39.5, palette.ceramicWhite, { cast: false });
      cyl(root, bx, by, 4.4, 38.2, 39.8, palette.waterBlue, { cast: false });
      isoBox(root, bx - 2, by - 2, 1.8, 1.8, 39, 46, palette.steelBright, { cast: false });
    }
    voxelPlant(root, plantPt[0], plantPt[1], 38, { scale: 0.56, potH: 11 });
    segBox(root, lightP1, lightP2, 3, 66, 70, palette.lampGlow, { cast: false, receive: false });

    // 3 toilet stalls along rear-right wall
    for (let s = 0; s < 3; s++) {
      const sx = stallStart[0] + stallStep[0] * s;
      const sy = stallStart[1] + stallStep[1] * s;
      // Side partition wall
      segBox(root, [sx - 15, sy - 9], [sx - 42, sy + 7], 3.2, 2, 66, palette.steelDoor);
      if (s === 2) {
        segBox(root, [sx + 15, sy + 9], [sx - 12, sy + 25], 3.2, 2, 66, palette.steelDoor);
      }
      // Stall front door (slightly ajar on first stall for depth!)
      segBox(root, [sx - 38, sy + 6], [sx - 13, sy + 21], 3, 5, 62, palette.steelDark);
      // White porcelain toilet tank + bowl inside stall
      isoBox(root, sx - 6, sy + 3, 8, 5, 2, 27, palette.ceramicWhite);
      cyl(root, sx - 13, sy + 7, 5.2, 2, 16, palette.ceramicWhite);
      cyl(root, sx - 13, sy + 7, 3.8, 15.5, 16.8, palette.waterBlue, { cast: false });
    }
  }

  // Men's room vanity (3 basins) + 3 stalls along [1316,170]->[1420,230]
  populateRestroom([1234, 250], [1288, 280], 3, [1226, 244], [1238, 214], [1274, 234], [1322, 192], [29, 16.5]);
  // Women's room vanity (2 basins) + 3 stalls along [1420,230]->[1526,286]
  populateRestroom([1336, 308], [1384, 336], 2, [1328, 302], [1342, 272], [1374, 290], [1426, 250], [29, 16.5]);

  // 5. Shared Right Exterior Curtain Wall & Corner Slat Column (present across all 5 floors!)
  curtainWall(root, [1274, 412], [1448, 518], 0, 102, 4, { coping: true });
  kit.woodSlatScreen(root, [1448, 518], [1474, 534], 0, 106, 5, palette.woodWarm);
  archColumn(root, 1482, 548, 18, 18, 0, 108);
  voxelPlant(root, 1446, 560, 1.2, { scale: 0.95, potH: 18 });

  // Shared Lower-Right Structural Column + Plant
  archColumn(root, 1132, 756, 18, 18, 0, 110);
  voxelPlant(root, 1102, 772, 1.2, { scale: 0.98, potH: 18 });

  // Shared Bottom Wood-Slat Screen & Column (present across 1F, 2F, 3F-5F!)
  archColumn(root, 634, 892, 18, 18, 0, 108);
  kit.woodSlatScreen(root, [646, 884], [744, 826], 0, 98, 12, palette.woodWarm);

  return {
    root,
    doors,
    mainFloorMesh,
    elevatorFloorMesh,
    indicatorTex
  };
}
