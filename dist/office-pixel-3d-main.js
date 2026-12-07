/* Shared Three.js WebGL renderer & cached 1F–5F 3D voxel scenes for pixel mode. */
import * as THREE from './vendor/three/three.module.js';
import { CANVAS_W, CANVAS_H, world, createCamera, createFloorTextures, createKit, buildSharedShell } from './office-pixel-3d-kit.js';
import { buildOfficeInterior } from './office-pixel-3d-office.js';
import { buildLobbyInterior, buildRestaurantInterior } from './office-pixel-3d-public.js';

const MAX_SCALE = 2;
let renderer = null;
let camera = null;
let textures = null;
const floorCache = new Map();

let activeContainer = null;
let activeFloor = 3;
let lastDecorKey = '';
let lastMensDoor = 0;
let lastWomensDoor = 0;
let lastW = 0;
let lastH = 0;

function ensureEngine() {
  if (renderer) return true;
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance'
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.setClearColor(0x000000, 0);

  const canvas = renderer.domElement;
  canvas.className = 'office-3d-backdrop';
  canvas.setAttribute('aria-hidden', 'true');

  camera = createCamera();
  textures = createFloorTextures();
  return true;
}

function addSceneLights(scene, floorNum, floorType) {
  // Balanced 3-face voxel lighting: crisp bright top, warm front-left, cool-sage front-right
  const hemi = new THREE.HemisphereLight('#fffcf5', '#879aa0', 1.82);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight('#fff4df', 2.18);
  sun.position.set(-480, 1480, 440);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -1150,
    right: 1150,
    top: 980,
    bottom: -980,
    near: 100,
    far: 3600
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.65;
  sun.shadow.radius = 2.5;
  scene.add(sun);

  const fill = new THREE.DirectionalLight('#d8ecf2', 0.58);
  fill.position.set(680, 560, -520);
  scene.add(fill);

  // Subtle warm interior accent lights (no shadow map cost)
  const addWarmLight = (px, py, h, intensity, dist) => {
    const p = new THREE.PointLight('#ffd488', intensity, dist, 1.4);
    p.position.copy(world(px, py, h));
    scene.add(p);
  };

  // Elevator lobby 3 ceiling downlights
  addWarmLight(810, 174, 108, 320, 260);

  if (floorType === 'lobby') {
    addWarmLight(420, 342, 74, 380, 300); // wood-slat reception feature wall
    addWarmLight(1003, 490, 82, 260, 240); // golden ring sculpture
  } else if (floorType === 'restaurant') {
    addWarmLight(470, 405, 62, 380, 280); // buffet heat lamps
  } else {
    addWarmLight(406, 398, 60, 220, 200); // meeting room breakout lamp
    addWarmLight(184, 492, 74, 200, 220); // phone booths warm glow
  }
}

function getFloorEntry(floorNum) {
  if (floorCache.has(floorNum)) return floorCache.get(floorNum);
  const floorType = floorNum === 1 ? 'lobby' : floorNum === 2 ? 'restaurant' : 'office';
  const scene = new THREE.Scene();
  addSceneLights(scene, floorNum, floorType);

  const kit = createKit(scene, textures);
  const shared = buildSharedShell(kit, floorNum, floorType);
  let interior;
  if (floorType === 'lobby') {
    interior = buildLobbyInterior(kit);
  } else if (floorType === 'restaurant') {
    interior = buildRestaurantInterior(kit);
  } else {
    interior = buildOfficeInterior(kit, shared, floorNum);
  }

  // Extract subtle 1px architectural outlines, then merge static opaque geometry by material
  kit.addSubtleOutlines(shared.root);
  kit.addSubtleOutlines(interior.group);
  kit.batchStatic(shared.root);
  kit.batchStatic(interior.group);

  const entry = {
    floorNum,
    floorType,
    scene,
    shared,
    interior,
    shadowBuilt: false,
    mensOpen: 0,
    womensOpen: 0
  };
  floorCache.set(floorNum, entry);
  return entry;
}

function fitSize() {
  if (!renderer || !activeContainer?.isConnected) return false;
  const rect = activeContainer.getBoundingClientRect();
  const cssW = rect.width || CANVAS_W;
  const dpr = window.devicePixelRatio || 1;
  const scale = Math.max(1, Math.min(MAX_SCALE, (cssW * dpr) / CANVAS_W));
  const w = Math.round(CANVAS_W * scale);
  const h = Math.round(CANVAS_H * scale);
  if (w === lastW && h === lastH) return false;
  lastW = w;
  lastH = h;
  renderer.setSize(w, h, false);
  return true;
}

function renderActive(forceShadow = false) {
  if (!renderer || !activeContainer?.isConnected) return;
  fitSize();
  const entry = getFloorEntry(activeFloor);
  if (!entry.shadowBuilt || forceShadow) {
    renderer.shadowMap.needsUpdate = true;
    entry.shadowBuilt = true;
  }
  renderer.render(entry.scene, camera);
}

export function mountScene(container, floorNum, decorState = null, doorsState = null) {
  ensureEngine();
  activeFloor = floorNum;
  const canvas = renderer.domElement;
  if (activeContainer !== container || canvas.parentElement !== container) {
    activeContainer = container;
    const bg = container.querySelector('.office-background');
    if (bg) bg.after(canvas);
    else container.prepend(canvas);
  }
  const entry = getFloorEntry(floorNum);
  let shadowDirty = false;
  if (floorNum === 3 && decorState && entry.interior.applyDecor) {
    entry.interior.applyDecor(decorState);
    lastDecorKey = JSON.stringify(decorState);
  }
  if (doorsState) {
    const m = doorsState.mensRoom || 0;
    const w = doorsState.womensRoom || 0;
    if (entry.mensOpen !== m) {
      entry.mensOpen = m;
      entry.shared.doors.mensRoom?.(m);
      shadowDirty = true;
    }
    if (entry.womensOpen !== w) {
      entry.womensOpen = w;
      entry.shared.doors.womensRoom?.(w);
      shadowDirty = true;
    }
    lastMensDoor = m;
    lastWomensDoor = w;
  }
  renderActive(shadowDirty);
  container.setAttribute('data-pixel-3d', 'ready');
  return true;
}

export function updateDecor(decorState) {
  if (!renderer || !activeContainer?.isConnected || activeFloor !== 3 || !decorState) return;
  const key = JSON.stringify(decorState);
  if (key === lastDecorKey) return;
  lastDecorKey = key;
  const entry = getFloorEntry(3);
  entry.interior.applyDecor?.(decorState);
  renderActive(false);
}

export function updateDoors(mensOpen = 0, womensOpen = 0) {
  if (!renderer || !activeContainer?.isConnected) return;
  if (mensOpen === lastMensDoor && womensOpen === lastWomensDoor) return;
  lastMensDoor = mensOpen;
  lastWomensDoor = womensOpen;
  const entry = getFloorEntry(activeFloor);
  let changed = false;
  if (entry.mensOpen !== mensOpen) {
    entry.mensOpen = mensOpen;
    entry.shared.doors.mensRoom?.(mensOpen);
    changed = true;
  }
  if (entry.womensOpen !== womensOpen) {
    entry.womensOpen = womensOpen;
    entry.shared.doors.womensRoom?.(womensOpen);
    changed = true;
  }
  if (changed) renderActive(true);
}

export function resizeScene() {
  if (!renderer || !activeContainer?.isConnected) return;
  if (fitSize()) renderActive(false);
}

export function unmountScene() {
  if (activeContainer) {
    activeContainer.removeAttribute('data-pixel-3d');
    activeContainer = null;
  }
  renderer?.domElement?.remove();
}
