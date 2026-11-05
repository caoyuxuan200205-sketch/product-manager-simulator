import * as THREE from './vendor/three/three.module.js';
import { buildOfficeFloor } from './office-3d-room.js?v=core-3';

export async function mountOffice3D(host = document, options = {}) {
const L = options.layoutAPI || window.Office3DLayout, P = window.Office3DPose, $ = id => host.querySelector('#' + id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isFloor = L.config?.id === 'floor3';
const useLife = isFloor && new URLSearchParams(location.search).get('life') !== 'off';
let life = null, floorRoom = null, lifePerson = 0, lifeSpeed = 1, lastLifeUI = '';
const STORAGE = L.config?.storageKey || 'pm-office-3d-study-layout-v1';
let layout = L.copy(L.DEFAULT), draft = null, selected = 'A01', paused = false, showPaths = false, time = 0, toastTimer;
let validationKey = '', validationValue;
function checkLayout() {
  const list = draft || layout, key = JSON.stringify(list);
  if (key !== validationKey) { validationValue = L.validate(list); validationKey = key; }
  return validationValue;
}
let saveMessage = '样板布局单独保存在此浏览器';
try {
  const raw = options.game ? (options.savedLayout ? JSON.stringify({version:1,desks:options.savedLayout}) : null) : localStorage.getItem(STORAGE);
  if (raw) {
    const stored = JSON.parse(raw);
    if (stored.version === 1 && L.validate(stored.desks).ok) { layout = L.restored(stored.desks); saveMessage = JSON.stringify(layout) === JSON.stringify(stored.desks) ? '已恢复上次保存的样板布局' : '默认工位已更新为两两贴合布局'; }
    else saveMessage = '旧布局不可用，已恢复初始布局';
  }
} catch { saveMessage = '本地保存不可用，本次仍可自由布置'; }
$('save-status').textContent = saveMessage;
if (isFloor) {
  (host === document ? document.body : host.querySelector('.workspace')).classList.add('floor3'); if (!options.game) document.title = '3F 产品协作层 · 3D 办公室';
  if(host.querySelector('.version')) host.querySelector('.version').textContent = '3F 完整楼层';
  host.querySelector('.scene-heading .eyebrow').textContent = 'PRODUCT & COLLABORATION / THIRD FLOOR';
  host.querySelector('h1').textContent = '一整层，协作的空间。';
  host.querySelector('.scene-heading p').textContent = '7 组工位 · 28 个座位 · 从会议室到咖啡区，让日常有处发生。';
  host.querySelector('.floor-badge small').textContent = '完整楼层';
  host.querySelector('.intro .eyebrow').textContent = 'FLOOR STUDY / 03';
  $('desk-count').textContent = '28 席 / 7 组';
  $('floor-navigation').hidden = false; $('group-list').hidden = false; $('focus-desk').hidden = false;
  $('join-desk').hidden = false;
  host.querySelector('.edit-help').textContent = '拖近相邻桌沿自动贴合，可并排或面对面拼桌；其余位置按 0.25 m 网格移动。椅子与入座通道仍会检查。';
  $('zone-list').innerHTML = L.config.zones.map(z => `<button data-zone="${z.id}">${z.label}</button>`).join('');
}

const viewport = $('viewport'), scene = new THREE.Scene();
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
renderer.domElement.setAttribute('aria-label', '可交互的 3D 办公室场景');
viewport.prepend(renderer.domElement);
const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, .1, 100);
const target = new THREE.Vector3(0, .3, isFloor ? (L.ROOM.minZ + L.ROOM.maxZ) / 2 : 0), cameraOffset = new THREE.Vector3(17, 15.6, 17), pan = new THREE.Vector3();
const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
scene.add(new THREE.HemisphereLight(0xffffff, 0x8d917e, 2.5));
const sun = new THREE.DirectionalLight(0xffefd9, 3.5); sun.position.set(-3, 14, 6); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 35 });
sun.shadow.bias = -.0003; sun.shadow.normalBias = .025; sun.shadow.radius = 4; scene.add(sun);
if (isFloor) { sun.position.set(-8, 30, 12); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, far: 75 }); sun.shadow.camera.updateProjectionMatrix(); }
const fill = new THREE.DirectionalLight(0xdce8ef, .65); fill.position.set(7, 5, -6); scene.add(fill);

function material(color, extra = {}) { return new THREE.MeshStandardMaterial({ color, roughness: .83, metalness: 0, ...extra }); }
const mats = {
  floor: material('#e1dcc8'), edge: material('#c9cbb7'), wall: material('#f1efdf'), wood: material('#ba9670'), desk: material('#e5d1ae'),
  leg: material('#edf0e8'), dark: material('#425148'), chair: material('#8eaa88'), trim: material('#62776a'),
  screen: material('#b4ccbe', { emissive: '#628676', emissiveIntensity: .2 }), paper: material('#f2ebd8'), gold: material('#c8a46b'),
  leaf: material('#78935e'), leafLight: material('#9da976'), pot: material('#d6c5a8'), soil: material('#645741'),
  sofa: material('#c3ba91'), cushion: material('#ddd0ab'), glass: material('#b2d4ca', { transparent: true, opacity: .18, depthWrite: false, roughness: .2, side: THREE.DoubleSide })
};
function mesh(geometry, mat, parent, x = 0, y = 0, z = 0, shadow = true) {
  const obj = new THREE.Mesh(geometry, mat); obj.position.set(x, y, z); obj.castShadow = shadow; obj.receiveShadow = true; parent.add(obj); return obj;
}
function box(parent, w, h, d, x, y, z, mat, shadow = true) { return mesh(new THREE.BoxGeometry(w, h, d), mat, parent, x, y, z, shadow); }
function cylinder(parent, top, bottom, h, x, y, z, mat, segments = 16) { return mesh(new THREE.CylinderGeometry(top, bottom, h, segments), mat, parent, x, y, z); }
function ball(parent, x, y, z, sx, sy, sz, mat) { const m = mesh(new THREE.SphereGeometry(1, 12, 8), mat, parent, x, y, z); m.scale.set(sx, sy, sz); return m; }
// Merge stationary parts by material, while retaining each desk/chair group for
// selection and animation. Glass stays separate for transparent depth sorting.
function batchMeshes(parent) {
  parent.updateMatrixWorld(true);
  const inverse = parent.matrixWorld.clone().invert(), buckets = new Map(), originals = [];
  parent.traverse(obj => {
    if (!obj.isMesh || Array.isArray(obj.material) || obj.material.transparent) return;
    for (let ancestor = obj; ancestor; ancestor = ancestor.parent) if (ancestor.userData.dynamic) return;
    const key = `${obj.material.uuid}/${obj.castShadow}/${obj.receiveShadow}`;
    if (!buckets.has(key)) buckets.set(key, { mat: obj.material, cast: obj.castShadow, receive: obj.receiveShadow, geometries: [] });
    const geo = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
    geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, obj.matrixWorld));
    buckets.get(key).geometries.push(geo); originals.push(obj);
  });
  for (const obj of originals) { obj.removeFromParent(); obj.geometry.dispose(); }
  for (const b of buckets.values()) {
    const merged = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'uv']) {
      const size = b.geometries[0].getAttribute(name).itemSize, arrays = b.geometries.map(g => g.getAttribute(name).array);
      const array = new Float32Array(arrays.reduce((n, a) => n + a.length, 0)); let offset = 0;
      for (const a of arrays) { array.set(a, offset); offset += a.length; }
      merged.setAttribute(name, new THREE.BufferAttribute(array, size));
    }
    const obj = new THREE.Mesh(merged, b.mat); obj.castShadow = b.cast; obj.receiveShadow = b.receive; parent.add(obj);
    b.geometries.forEach(g => g.dispose());
  }
}
function textTexture(text, color = '#61715e', background = null, size = 64) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const ctx = c.getContext('2d'); if (background) { ctx.fillStyle = background; ctx.fillRect(0, 0, c.width, c.height); }
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `500 ${size}px "Segoe UI", "Microsoft YaHei", sans-serif`; ctx.fillText(text, 512, 128);
  const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace; return texture;
}
function floorText(text, x, z, width, color) {
  const m = mesh(new THREE.PlaneGeometry(width, width / 4), new THREE.MeshBasicMaterial({ map: textTexture(text, color), transparent: true, depthWrite: false }), scene, x, isFloor ? .04 : .024, z, false); m.rotation.x = -Math.PI / 2; return m;
}
const room = new THREE.Group(); scene.add(room);
if (!isFloor) {
box(room, 12.15, .34, 10.15, 0, -.19, 0, mats.edge);
box(room, 12, .06, 10, 0, -.015, 0, mats.floor, false);
// Subtle plank seams give scale without competing with characters.
const seam = material('#ccc8b6');
for (let z = -4.5; z < 5; z += .5) box(room, 11.95, .006, .012, 0, .019, z, seam, false);
for (let row = 0; row < 20; row++) for (let x = -5 + (row % 2) * 1.25; x < 6; x += 2.5) box(room, .012, .006, .5, x, .019, -4.75 + row * .5, seam, false);
box(room, .16, 1.1, 10.15, -6.04, .5, 0, mats.wall);
box(room, 12.15, 1.55, .16, 0, .73, -5.04, mats.wall);
box(room, 12, .07, .04, 0, .085, -4.94, mats.trim);
box(room, .04, .07, 10, -5.94, .085, 0, mats.trim);
const sign = mesh(new THREE.PlaneGeometry(2.9, .725), new THREE.MeshBasicMaterial({ map: textTexture('STUDIO  /  03'), transparent: true }), room, .1, 1, -4.945, false);
box(room, 6.8, .02, 3.3, -1.15, .033, .15, material('#c6c6b0'), false);
floorText('COLLABORATION', -1.2, 2.7, 3.4, '#8d917b');
floorText('COFFEE & IDEAS', 3.9, -2.2, 2.2, '#8b9078');
floorText('03 / PRODUCT TEAM', -.15, 4.55, 3.4, '#8b9078');

function plant(x, z, scale = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(scale); room.add(g);
  cylinder(g, .29, .22, .5, 0, .25, 0, mats.pot); cylinder(g, .255, .255, .035, 0, .505, 0, mats.soil);
  cylinder(g, .018, .024, .7, 0, .84, 0, mats.trim, 6);
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4, radius = .17 + (i % 3) * .045;
    const leaf = ball(g, Math.cos(angle) * radius, .82 + i * .066, Math.sin(angle) * radius, .12, .28, .07, i % 2 ? mats.leaf : mats.leafLight);
    leaf.rotation.set(Math.sin(angle) * .7, -angle, Math.cos(angle) * .7);
  }
}
plant(-4.9, 3.55, 1.2); plant(5, -1.2, 1.05); plant(-5.3, -4.4, .6);

// One glass partition, including floor rails and frosted horizontal stripes.
for (let i = 0; i < 4; i++) {
  const x = -5.55 + i * 1.6;
  box(room, .045, 2.4, .07, x, 1.2, -2.7, mats.trim);
  if (i < 3) {
    box(room, 1.555, 2.25, .035, x + .8, 1.22, -2.7, mats.glass, false);
    box(room, 1.55, .1, .039, x + .8, 1.12, -2.7, material('#d0e0d4', { transparent: true, opacity: .4, depthWrite: false }), false);
  }
}
box(room, 4.85, .045, .07, -3.15, 2.4, -2.7, mats.trim); box(room, 4.85, .07, .09, -3.15, .045, -2.7, mats.trim);
box(room, 2.6, .8, .8, -4.3, .42, -4.3, mats.wood);
box(room, 2.68, .06, .86, -4.3, .85, -4.3, mats.desk);
for (let x = -5.3; x < -3; x += .65) { box(room, .012, .65, .012, x, .44, -3.889, mats.trim, false); box(room, .15, .025, .035, x + .23, .66, -3.87, mats.gold); }
for (let i = 0; i < 6; i++) box(room, .12, .18 + i % 3 * .05, .28, -4.75 + i * .16, .95 + i % 3 * .025, -4.3, [mats.chair, mats.paper, mats.gold][i % 3]);

// Coffee counter and machine.
box(room, 2.3, .82, .85, 4.4, .43, -3.8, mats.wood);
box(room, 2.4, .07, .92, 4.4, .87, -3.8, mats.paper);
box(room, .55, .57, .43, 4.75, 1.17, -3.8, mats.dark);
box(room, .4, .18, .025, 4.75, 1.31, -3.57, mats.screen);
box(room, .35, .035, .23, 4.75, .99, -3.51, mats.trim);
cylinder(room, .064, .05, .11, 4.74, 1.065, -3.5, mats.paper);
for (let i = 0; i < 3; i++) cylinder(room, .063, .05, .13, 3.7 + i * .17, .97, -3.62, mats.paper);
box(room, .95, .035, .5, 3.8, .92, -3.8, mats.gold, false);

// Soft seating by the open edge of the model.
box(room, 1.05, .34, 2.6, 4.25, .37, 1.25, mats.sofa);
box(room, .22, .8, 2.7, 4.72, .65, 1.25, mats.sofa);
for (const z of [0, 2.5]) box(room, 1.15, .62, .2, 4.25, .61, z, mats.sofa);
for (const z of [.63, 1.85]) { box(room, .85, .18, 1.12, 4.18, .62, z, mats.cushion); box(room, .16, .42, .7, 4.5, .98, z, mats.chair).rotation.z = .13; }
box(room, .65, .08, 1.2, 2.95, .48, 1.25, mats.desk);
for (const z of [.8, 1.7]) box(room, .045, .43, .045, 2.95, .24, z, mats.trim);
box(room, .29, .025, .39, 2.95, .54, 1.3, mats.chair).rotation.y = .2;
} else {
  floorRoom = buildOfficeFloor({ THREE, room, scene, mats, box, cylinder, ball, mesh, material, textTexture, floorText, config: L.config });
  batchMeshes(room);
}

const grid = new THREE.GridHelper(12, 48, '#83947b', '#a2af95'); grid.position.y = .047; grid.scale.z = 10 / 12;
if (isFloor) { grid.geometry.dispose(); grid.geometry = new THREE.GridHelper(28, 112).geometry; grid.scale.z = (L.ROOM.maxZ - L.ROOM.minZ) / 28; grid.position.z = target.z; }
grid.material.transparent = true; grid.material.opacity = .22; grid.material.depthWrite = false; grid.visible = false; scene.add(grid);
const deskGroups = new Map(), chairGroups = new Map();
function makeDesk(d) {
  const group = new THREE.Group(); group.userData.deskId = d.id; scene.add(group);
  const surface = L.config?.deskSurface || { w: 2.13, d: .91, offsetZ: -.32 };
  box(group, surface.w, .09, surface.d, 0, P.DESK_TOP - .045, surface.offsetZ, mats.desk);
  for (const x of [-.92, .92]) for (const z of [-.67, .02]) box(group, .06, .73, .06, x, .395, z, mats.leg);
  box(group, .48, .035, .26, 0, .847, -.49, mats.trim);
  box(group, .055, .23, .055, 0, .96, -.57, mats.dark);
  box(group, .76, .43, .045, 0, 1.22, -.59, mats.dark);
  box(group, .7, .375, .007, 0, 1.22, -.563, mats.screen, false);
  for (let i = 0; i < 4; i++) box(group, .08, .07 + i * .038, .01, -.21 + i * .13, 1.14 + i * .019, -.557, i % 2 ? mats.paper : mats.chair, false);
  box(group, .58, .018, .17, 0, .836, .025, mats.leg);
  box(group, .085, .03, .12, .45, .842, .02, mats.trim);
  box(group, .24, .035, .32, -.7, .846, -.1, mats.chair).rotation.y = -.1;
  cylinder(group, .065, .05, .11, .78, .883, -.35, mats.paper);
  const chair = new THREE.Group(); chair.position.set(0, 0, P.SEAT_Z); group.add(chair);
  cylinder(chair, .04, .055, .44, 0, .25, 0, mats.dark, 8);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5, foot = box(chair, .045, .035, .3, Math.sin(a) * .15, .08, Math.cos(a) * .15, mats.dark); foot.rotation.y = a;
    const wheel = cylinder(chair, .034, .034, .055, Math.sin(a) * .3, .055, Math.cos(a) * .3, mats.dark, 8); wheel.rotation.z = Math.PI / 2;
  }
  box(chair, .53, .09, .49, 0, P.SEAT_TOP - .045, 0, mats.chair);
  box(chair, .48, .42, .075, 0, .81, .25, mats.chair).rotation.x = -.1;
  for (const x of [-.3, .3]) { box(chair, .03, .17, .03, x, .65, .06, mats.dark); box(chair, .055, .035, .28, x, .742, .01, mats.dark); }
  const floorLabel = mesh(new THREE.PlaneGeometry(.62, .155), new THREE.MeshBasicMaterial({ map: textTexture(d.id, '#63735d'), transparent: true, depthWrite: false }), group, .8, .828, -.64, false); floorLabel.rotation.x = -Math.PI / 2;
  // Batch the desk separately so its chair can still slide during sitting.
  group.remove(chair); batchMeshes(group); batchMeshes(chair); group.add(chair);
  deskGroups.set(d.id, group); chairGroups.set(d.id, chair); return group;
}
layout.forEach(makeDesk);
const selectionMat = new THREE.MeshBasicMaterial({ color: '#6b9466', transparent: true, opacity: .12, depthWrite: false });
const footprint = mesh(new THREE.PlaneGeometry(2.5, 2.25), selectionMat, scene, 0, .059, 0, false); footprint.rotation.x = -Math.PI / 2;
const outlineGeometry = new THREE.BufferGeometry().setFromPoints([[-1.25, 0, -1.125], [1.25, 0, -1.125], [1.25, 0, 1.125], [-1.25, 0, 1.125], [-1.25, 0, -1.125]].map(v => new THREE.Vector3(...v)));
const outline = new THREE.Line(outlineGeometry, new THREE.LineBasicMaterial({ color: '#719062', transparent: true, opacity: .65 })); scene.add(outline);
const approachRing = mesh(new THREE.RingGeometry(.16, .2, 28), new THREE.MeshBasicMaterial({ color: '#5d895e', transparent: true, opacity: .6, side: THREE.DoubleSide }), scene, 0, .063, 0, false); approachRing.rotation.x = -Math.PI / 2;
function syncDesks() {
  for (const d of draft || layout) { const g = deskGroups.get(d.id); g.position.set(d.x, 0, d.z); g.rotation.y = d.rotation * Math.PI / 2; }
  const d = (draft || layout).find(d => d.id === selected), valid = !draft || checkLayout().ok, bounds = L.box(d);
  footprint.position.set(bounds.x, .059, bounds.z); footprint.rotation.z = 0; footprint.scale.set(bounds.w / 2.5, bounds.d / 2.25, 1);
  outline.position.set(bounds.x, .065, bounds.z); outline.rotation.y = 0; outline.scale.set(bounds.w / 2.5, 1, bounds.d / 2.25);
  selectionMat.color.set(valid ? '#6b9466' : '#bd7055'); outline.material.color.copy(selectionMat.color);
  selectionMat.opacity = draft ? .2 : .085; outline.material.opacity = draft ? .9 : .45;
  const p = L.anchor(d); approachRing.position.set(p.x, .063, p.z); approachRing.visible = !!draft;
  renderer.shadowMap.needsUpdate = true;
}

const loader = new THREE.TextureLoader();
const sources = options.sources || [
  { name: '陈默', gender: '男', role: '产品经理', desk: 'A01', poseId: 'player', src: 'assets/office/player-male-atlas-v1.webp', frames: window.OfficeSpriteFrames, color: '#608857' },
  { name: '林子涵', gender: '女', role: '产品实习生', desk: isFloor ? 'B01' : 'A02', poseId: 'lin', src: `assets/office/lin-zihan/${window.LinZihanSprite.image.replace(/\.png$/,'.webp')}`, frames: window.LinZihanSprite.frames, color: '#b19561' }
];
if (useLife && !options.sources) {
  const extras = [
    ['zhang-yumo', window.ZhangYumoSprite, '男', 'C01', '体验设计'], ['li-mingxuan', window.LiMingxuanSprite, '男', 'D01', '数据分析'],
    ['chen-yuqing', window.ChenYuqingSprite, '女', 'E01', '用户研究'], ['wang-haoran', window.WangHaoranSprite, '男', 'F01', '项目交付'],
    ['shen-manning', window.ShenManningSprite, '女', 'G01', '产品策划'], ['xu-qingqing', window.XuQingqingSprite, '女', 'A04', '用户运营']
  ];
  for (const [slug, data, gender, desk, role] of extras) sources.push({ name: data.name, gender, role, desk, poseId: 'normalized', frames: data.frames, src: `assets/office/${slug}/${data.image.replace(/\.png$/,'.webp')}`, color: '#71948c' });
}
const loaded = await Promise.all(sources.map(s => loader.loadAsync(s.src)));
const shadowCanvas = document.createElement('canvas'); shadowCanvas.width = shadowCanvas.height = 64;
const shadowContext = shadowCanvas.getContext('2d'), shadowGradient = shadowContext.createRadialGradient(32, 32, 3, 32, 32, 32);
shadowGradient.addColorStop(0, '#36412ee0'); shadowGradient.addColorStop(.4, '#36412e60'); shadowGradient.addColorStop(1, '#36412e00');
shadowContext.fillStyle = shadowGradient; shadowContext.fillRect(0, 0, 64, 64);
const contactTexture = new THREE.CanvasTexture(shadowCanvas);
const personRing=mesh(new THREE.RingGeometry(.36,.43,48),new THREE.MeshBasicMaterial({color:'#e2ad42',transparent:true,opacity:.9,depthTest:false,depthWrite:false,side:THREE.DoubleSide}),scene,0,.085,0,false);
personRing.rotation.x=-Math.PI/2;personRing.visible=false;personRing.renderOrder=2;
const actors = sources.map((s, index) => {
  const texture = loaded[index]; texture.colorSpace = THREE.SRGBColorSpace; texture.minFilter = THREE.LinearFilter; texture.magFilter = THREE.LinearFilter; texture.generateMipmaps = false;
  const mat = new THREE.MeshBasicMaterial({ map: texture, transparent: false, alphaTest: .28, side: THREE.DoubleSide });
  const visual = mesh(new THREE.PlaneGeometry(1, 1, 1, 3), mat, scene, 0, 0, 0, false); visual.quaternion.copy(camera.quaternion);
  const shadow = mesh(new THREE.PlaneGeometry(.8, .6), new THREE.MeshBasicMaterial({ map: contactTexture, transparent: true, opacity: .45, depthWrite: false }), scene, 0, .061, 0, false); shadow.rotation.x = -Math.PI / 2;
  const label = document.createElement('div'); label.className = `person-label${index ? ' second' : ''}`; label.textContent = s.name; label.style.pointerEvents = 'auto'; label.setAttribute('role','button'); label.setAttribute('tabindex','0'); label.onclick = () => options.onPerson?.(s.ref); label.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') {e.preventDefault();options.onPerson?.(s.ref);} }; $('labels').append(label);
  const route = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: s.color, dashSize: .14, gapSize: .10, transparent: true, opacity: .7 })); route.visible = false; scene.add(route);
  const actor=options.simulation?.actors[index] || { ...s, index, position: spawnPoint(index), state: 'waiting', remaining: .5 + index * 1.8, facing: 2, routePoints: [], next: null, demo: false, trips: 0, transition: null, requested: null };
  return Object.assign(actor,s,{visual,texture,shadow,label,route,frame:-1});
});
if (useLife) {
  life = options.simulation || new window.Office3DLife.Simulation(L, actors, layout, {auto: !options.game});
  $('life-panel').hidden = false;
  $('life-person').innerHTML = actors.map((a, i) => `<option value="${i}">${esc(a.name)} · ${a.desk}</option>`).join('');
  $('life-actions').innerHTML = Object.entries(window.Office3DLife.ACTIONS).map(([id, label]) => `<button data-action="${id}">${label}</button>`).join('');
  $('life-panel').querySelector('.section-label').append($('pause'));
  $('demo').hidden = true;
}
function spawnPoint(index) { return isFloor ? { x: L.ENTRY.x + (index ? .55 : -.55), z: L.ENTRY.z } : { x: index ? .65 : -.55, z: 4.1 }; }
function deskOf(a) { return layout.find(d => d.id === a.desk) || {rotation:0}; }
function stateName(a) { return ({ waiting: '准备入座', moving: a.next === 'coffee' ? '去喝咖啡' : a.next === 'glass' ? '观察玻璃' : a.next === 'approach' ? '返回工位' : '行走中', working: '专注工作', coffee: '咖啡时间', glass: '玻璃墙后', deskBack: '经过桌后', sitting: '走到椅侧', settling: '正在坐下', rising: '正在起身', leaving: '离开工位' })[a.state] || '休息中'; }
function setRoute(a, points, next, state = 'moving') {
  a.routePoints = points.slice(1).map(p => ({ ...p })); a.next = next; a.state = state; a.frame = -1;
  a.route.geometry.dispose(); a.route.geometry = new THREE.BufferGeometry().setFromPoints(points.map(p => new THREE.Vector3(p.x, .076, p.z))); a.route.computeLineDistances(); a.route.visible = showPaths;
}
function go(a, destination, next) {
  const points = L.path(a.position, destination, layout);
  if (!points) { a.state = 'waiting'; a.remaining = 3; toast(`${esc(a.name)} 暂时找不到可通行路线`); return false; }
  setRoute(a, points, next); return true;
}
function goWork(a) { go(a, L.anchor(deskOf(a)), 'approach'); }
function goGlass(a, viaDesk = false) {
  if (viaDesk) {
    const d = deskOf(a), offset = L.rotate(0, -1.65, d.rotation), behind = { x: d.x + offset.x, z: d.z + offset.z };
    const route = L.path(a.position, behind, layout);
    if (route) { setRoute(a, route, 'deskBack'); return; }
  }
  go(a, { x: L.GLASS_SPOT.x + a.index * .75, z: L.GLASS_SPOT.z }, 'glass');
}
function departure(a, next) {
  const side = L.accessPath(deskOf(a)).at(-1);
  a.state = 'rising'; a.routePoints = []; a.next = next;
  a.transition = { elapsed: 0, duration: .55, from: { ...a.position }, to: side };
  a.route.visible = false;
}
function arrive(a) {
  a.route.visible = false;
  const next = a.next;
  if (next === 'approach') { setRoute(a, [a.position, ...L.accessPath(deskOf(a)).slice(1)], 'settle', 'sitting'); return; }
  if (next === 'settle') {
    a.state = 'settling'; a.next = 'working'; a.facing = P.FACING[deskOf(a).rotation];
    a.transition = { elapsed: 0, duration: .6, from: { ...a.position }, to: L.anchor(deskOf(a), 'seat') }; return;
  }
  if (next === 'leaveCoffee') { go(a, { x: L.COFFEE.x - a.index * .45, z: L.COFFEE.z }, 'coffee'); return; }
  if (next === 'leaveGlass') { goGlass(a, a.demo); return; }
  a.state = next; a.remaining = next === 'working' ? 10 + a.index * 6 : next === 'glass' ? 4 : next === 'deskBack' ? 1.1 : 4.5 + a.index;
  if (next === 'working') { a.facing = P.FACING[deskOf(a).rotation]; if (a.requested) a.remaining = 0; }
  if (next === 'coffee') a.facing = 3;
  if (next === 'glass') a.facing = 1;
}
function stepActors(dt) {
  if (life) { if (options.step) options.step(dt, life); else life.step(dt); time = life.time; return; }
  time += dt;
  for (const a of actors) {
    if (a.transition) {
      const t = a.transition; t.elapsed = Math.min(t.duration, t.elapsed + dt); const q = P.ease(t.elapsed / t.duration);
      a.position = { x: t.from.x + (t.to.x - t.from.x) * q, z: t.from.z + (t.to.z - t.from.z) * q };
      if (t.elapsed >= t.duration) {
        a.transition = null;
        if (a.state === 'settling') arrive(a);
        else setRoute(a, [a.position, ...L.accessPath(deskOf(a)).slice(0, -1).reverse()], a.next, 'leaving');
      }
      continue;
    }
    if (a.routePoints.length) {
      let travel = dt * (a.state === 'sitting' || a.state === 'leaving' ? 1 : 1.18);
      while (travel > 0 && a.routePoints.length) {
        const p = a.routePoints[0], dx = p.x - a.position.x, dz = p.z - a.position.z, distance = Math.hypot(dx, dz);
        const sx = dx - dz, sy = dx + dz;
        if (distance > .001) a.facing = sy >= 0 ? (sx >= 0 ? 1 : 0) : (sx >= 0 ? 3 : 2);
        if (distance <= travel) { a.position = { ...p }; a.routePoints.shift(); travel -= distance; }
        else { a.position.x += dx / distance * travel; a.position.z += dz / distance * travel; travel = 0; }
      }
      if (!a.routePoints.length) arrive(a);
    } else {
      a.remaining -= dt;
      if (a.remaining <= 0) {
        if (a.state === 'waiting') goWork(a);
        else if (a.state === 'working') { a.trips++; departure(a, a.requested === 'glass' || a.trips % 3 === 0 ? 'leaveGlass' : 'leaveCoffee'); a.requested = null; }
        else if (a.state === 'deskBack') goGlass(a);
        else if (a.state === 'glass' && a.demo) { a.demo = false; go(a, { x: L.COFFEE.x - a.index * .45, z: L.COFFEE.z }, 'coffee'); }
        else goWork(a);
      }
    }
  }
}
function drawActors() {
  personRing.visible=false;
  const tracking=options.selection?.(),tracked=tracking?.following&&actors.find(a=>a.ref===tracking.ref);
  const picked=tracking?.ref&&actors.findIndex(a=>a.ref===tracking.ref);
  if(Number.isInteger(picked)&&picked>=0&&picked!==lifePerson){lifePerson=picked;$('life-person').value=String(picked);lastLifeUI='';}
  if(tracked&&!tracked.hidden&&!draft){pan.lerp(new THREE.Vector3(tracked.position.x-target.x,0,tracked.position.z-target.z),.14);placeCamera();}
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(camera.quaternion);
  const elevationTangent = normal.y / up.y, inverse = camera.quaternion.clone().invert();
  for (const a of actors) {
    const seated = a.state === 'working' || !!a.seated || !!a.transition, desk = a.seatTarget || deskOf(a);
    const seatPose = P.seatedFrame(desk.rotation, time);
    const index = seated ? seatPose.index : ['coffee', 'drinking', 'socialDrinking'].includes(a.state) ? 20 + a.facing : a.facing * 4 + (a.routePoints.length ? Math.floor(time / .155) % 4 : 0);
    const f = a.frames[index];
    if (a.frame !== index) {
      a.frame = index; const img = a.texture.image;
      a.texture.repeat.set(f.sw / img.width, f.sh / img.height); a.texture.offset.set(f.sx / img.width, 1 - (f.sy + f.sh) / img.height);
    }
    let spec = seated ? P.calibration(a.poseId === 'normalized' ? 'lin' : a.poseId, index) : null;
    if (seated && a.poseId === 'normalized') { const reference = window.LinZihanSprite.frames[index]; spec = { torso: spec.torso, hip: [spec.hip[0] * f.sw / reference.sw, spec.hip[1] * f.sh / reference.sh], foot: [spec.foot[0] * f.sw / reference.sw, spec.foot[1] * f.sh / reference.sh] }; }
    let blend = seated ? 1 : 0;
    if (a.transition) { const q = P.ease(a.transition.elapsed / a.transition.duration); blend = a.state === 'settling' ? q : 1 - q; }
    // Match standing head height at the start/end of the seated transition.
    const lift = seated ? (1 - blend) * (.061 + (P.STANDING_HEIGHT - spec.torso) / up.y - P.SEAT_TOP) : 0;
    const root = new THREE.Vector3(a.position.x, seated ? P.SEAT_TOP + lift : .061, a.position.z);
    const forward = L.rotate(0, -.44 * blend, desk.rotation);
    const foot = new THREE.Vector3(a.position.x + forward.x, .061, a.position.z + forward.z);
    const floorDelta = foot.clone().sub(root).applyQuaternion(inverse);
    const bands = seated ? [0, spec.hip[1], (spec.hip[1] + spec.foot[1]) / 2, f.sh] : [0, f.sh / 3, f.sh * 2 / 3, f.sh];
    const positions = a.visual.geometry.attributes.position, uvs = a.visual.geometry.attributes.uv;
    for (let row = 0; row < 4; row++) for (let col = 0; col < 2; col++) {
      const px = col * f.sw, py = bands[row], vertex = row * 2 + col;
      let point;
      if (seated) point = P.seatedVertex(px, py, spec, seatPose.mirror, floorDelta, elevationTangent);
      else {
        const scale = P.STANDING_HEIGHT / f.sh, y = (f.sh - py) * scale;
        point = { x: (px - f.anchorX) * scale, y, z: y * elevationTangent };
      }
      positions.setXYZ(vertex, point.x, point.y, point.z); uvs.setXY(vertex, col, 1 - py / f.sh);
    }
    positions.needsUpdate = true; uvs.needsUpdate = true; a.visual.geometry.computeBoundingSphere();
    a.visual.position.copy(root); a.visual.quaternion.copy(camera.quaternion);
    a.shadow.position.copy(foot); a.shadow.position.y = .061;
    a.shadow.scale.set(seated ? .8 : 1, seated ? .85 : 1, 1);
    // Chair stays fully modeled; its back and arms depth-test against the upright torso.
    const chair = chairGroups.get(a.desk);
    const deskBlend = a.seatTarget ? 0 : blend;
    if (chair) {
    if (Math.abs(chair.position.z - (P.SEAT_Z + .12 * (1 - deskBlend))) > .00001 || a.transition) renderer.shadowMap.needsUpdate = true;
    chair.position.z = P.SEAT_Z + .12 * (1 - deskBlend);
    chair.rotation.y = a.transition && !a.seatTarget ? -.12 * Math.sin(blend * Math.PI) : 0;
    }
    a.visual.visible = !draft && !a.hidden; a.shadow.visible = !draft && !a.hidden;
    const chosen=tracking?.ref===a.ref;
    a.label.classList.toggle('is-selected',chosen);a.visual.material.color.set(chosen?'#fff2cd':'#ffffff');
    a.label.classList.toggle('arguing',['argue','fight'].includes(a.ambientClass));a.label.classList.toggle('romance',a.ambientClass==='romance');
    if(chosen){personRing.visible=!draft&&!a.hidden;personRing.position.copy(foot);personRing.position.y=.085;personRing.scale.setScalar(1+Math.sin(performance.now()/300)*.06);}
    const head = seated ? spec.torso : P.STANDING_HEIGHT;
    const labelPosition = root.clone().add(new THREE.Vector3(0, head + .18, head * elevationTangent).applyQuaternion(camera.quaternion)).project(camera);
    a.label.style.left = `${(labelPosition.x + 1) / 2 * viewport.clientWidth}px`; a.label.style.top = `${(1 - labelPosition.y) / 2 * viewport.clientHeight}px`;
    a.label.hidden = draft !== null || !!a.hidden || labelPosition.z < -1 || labelPosition.z > 1;
    if (life && a.renderedRouteVersion !== a.routeVersion) { a.renderedRouteVersion = a.routeVersion; a.route.geometry.dispose(); a.route.geometry = new THREE.BufferGeometry().setFromPoints([a.position, ...a.routePoints].map(p => new THREE.Vector3(p.x, .076, p.z))); a.route.computeLineDistances(); }
    a.route.visible = showPaths && a.routePoints.length > 0 && !draft && !a.hidden;
    if (life) { const text = a.emote ? `${a.name} · ${{holdHands:'🤝 牵手',hug:'♡ 拥抱',kiss:'♥ 亲吻'}[a.emote]}${a.bubble ? ' · '+a.bubble : ''}` : a.bubble ? `${a.name} · ${a.bubble}` : `${a.name} · ${life.status(a)}`; if (a.label.dataset.text !== text) { a.label.dataset.text = text; a.label.textContent = text; } a.label.classList.toggle('speaking', !!a.bubble); }
    a.poseSnapshot = { seated, facing: seated ? seatPose.facing : a.facing, mirror: seated ? seatPose.mirror : 1, frame: index, blend, hip: seated ? root.toArray() : null, headHeight: root.y + head / up.y, foot: foot.toArray(), chair: chair?.position.toArray() };
  }
  if (life) for (const [id, update] of floorRoom.doors) { const value = life.doors[id] || 0; if (floorRoom[id] !== value) { update(value); floorRoom[id] = value; renderer.shadowMap.needsUpdate = true; } }
}
function resetActors() {
  options.beforeEdit?.();
  if (life) { if(options.resetLife)options.resetLife(layout);else life.reset(layout); lastLifeUI = ''; return; }
  for (const a of actors) { a.position = spawnPoint(a.index); a.state = 'waiting'; a.remaining = .5 + a.index * 1.8; a.routePoints = []; a.next = null; a.demo = false; a.frame = -1; a.route.visible = false; a.transition = null; a.requested = null; chairGroups.get(a.desk).visible = true; }
}
function toast(message) { clearTimeout(toastTimer); $('toast').textContent = message; $('toast').hidden = false; toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3600); }
function persist() {
  if (options.game) { options.saveLayout?.(L.copy(layout)); return true; }
  try { localStorage.setItem(STORAGE, JSON.stringify({ version: 1, desks: layout })); $('save-status').textContent = '布局已保存 · 下次打开自动恢复'; return true; }
  catch { $('save-status').textContent = '布局已应用，但浏览器无法保存'; toast('布局已应用；当前浏览器不允许本地保存'); return false; }
}
function updatePanel() {
  const list = draft || layout, d = list.find(d => d.id === selected);
  if (isFloor) $('group-list').innerHTML = L.config.pods.map(p => `<button data-group="${p.id}" class="${p.id === selected[0] ? 'active' : ''}" aria-pressed="${p.id === selected[0]}" title="${p.name}">${p.id}</button>`).join('');
  $('desk-list').innerHTML = list.filter(desk => !isFloor || desk.id[0] === selected[0]).map(desk => {
    const person = actors.find(a => a.desk === desk.id);
    return `<button class="desk-card${desk.id === selected ? ' active' : ''}" data-desk="${desk.id}" aria-pressed="${desk.id === selected}"><span class="desk-icon">▤</span><span><strong>${desk.id} · ${person?.index === 0 ? '我的工位' : '协作工位'}</strong><small>${person ? `${esc(person.name)} · ${esc(person.role)}` : '空闲 · 可自由布置'}</small></span><span class="check">✓</span></button>`;
  }).join('');
  $('position-value').textContent = `${d.x.toFixed(2)}, ${d.z.toFixed(2)} m`; $('rotation-value').textContent = `${d.rotation * 90}°`;
  $('mode-live').classList.toggle('active', !draft); $('mode-edit').classList.toggle('active', !!draft);
  $('mode-live').setAttribute('aria-pressed', String(!draft)); $('mode-edit').setAttribute('aria-pressed', String(!!draft));
  $('edit-controls').hidden = !draft; $('edit-banner').hidden = !draft; $('start-edit').hidden = !!draft;
  $('panel-title').textContent = draft ? '给灵感，挪个位置' : isFloor ? '从一张桌子，到一整层' : '小空间，真实的日常';
  $('panel-description').textContent = draft ? '选择一个工位，直接拖到喜欢的位置。保留可通行的过道，再让同事重新入座。' : isFloor ? '28 个工位串起会议、专注与休息。点击区域查看近景，或选择 A—G 组定位工位。' : '同事会走到工位、坐下工作，再起身喝杯咖啡。试着重新摆放桌椅，观察路线如何改变。';
  $('pause').disabled = !!draft; $('demo').disabled = !!draft; $('reset').disabled = !!draft;
  if (draft) { const result = checkLayout(), joined = L.snap(d, draft, .00001); $('placement-status').textContent = result.ok && joined ? `已贴合 ${joined.target} · 入座及公共通道可用` : result.reason; $('placement-status').classList.toggle('invalid', !result.ok); $('apply').disabled = !result.ok; }
  grid.visible = !!draft; syncDesks(); updatePeople();
}
let lastPeople = '';
function updatePeople() {
  if (life) updateLifePanel();
  const key = actors.map(a => `${a.state}/${a.next}/${a.activity}/${a.hidden}`).join() + !!draft + paused;
  if (key === lastPeople) return; lastPeople = key;
  $('people-list').innerHTML = actors.map((a, i) => `<div class="person-row"><span class="avatar${i ? ' amber' : ''}">${a.name[0]}</span><span class="person-detail"><strong>${esc(a.name)}</strong><small>${a.desk} · ${esc(a.role)}</small></span><span class="person-state">${draft ? '等候布置' : paused ? '已暂停' : life ? life.status(a) : stateName(a)}</span></div>`).join('');
  $('view-status').textContent = draft ? '调整布局中' : paused ? '办公日常已暂停' : '办公日常运行中';
  $('pause').textContent = paused ? '继续' : '暂停'; $('pause').setAttribute('aria-pressed', String(paused));
}
function updateLifePanel() {
  const a = actors[lifePerson]; if (!a) { $('life-state').textContent = '本层暂无已安排成员'; return; } const key = `${Math.floor(life.time)}/${a.state}/${a.pending}/${a.hidden}/${life.sequence}/${!!draft}/${paused}`;
  if (key === lastLifeUI) return; lastLifeUI = key;
  $('life-clock').textContent = `${String(Math.floor(life.time / 60)).padStart(2, '0')}:${String(Math.floor(life.time % 60)).padStart(2, '0')}`;
  $('life-state').textContent = draft ? '布置期间暂停' : paused ? '日常已暂停' : life.status(a);
  $('life-note').textContent = a.pending ? `待完成当前动作后：${window.Office3DLife.ACTIONS[a.pending]}` : a.hidden ? (a.state === 'eating' ? '正在 2F 用餐，稍后乘电梯回到 3F。' : '人物在室内或楼层外，出来后可定位。') : '设施繁忙时等候，活动结束后返回工位。';
  for (const b of $('life-actions').querySelectorAll('button')) b.disabled = !!draft || paused;
  $('life-meeting').disabled = !!draft || paused; $('life-focus').disabled = !!draft || (a.hidden&&!options.onTrack);
  $('life-auto').disabled = !!draft; $('life-speed').disabled = !!draft;
  $('life-events').replaceChildren(...life.events.slice(0, 6).map(e => { const el = document.createElement('li'); el.textContent = `${Math.floor(e.time / 60)}:${String(e.time % 60).padStart(2, '0')} ${e.person} · ${e.text}`; return el; }));
}
$('life-person').onchange = event => { lifePerson = Number(event.target.value); lastLifeUI = ''; updateLifePanel();options.onTrack?.(actors[lifePerson]?.ref); };
$('life-focus').onclick = () => { const a = actors[lifePerson]; if(options.onTrack&&a){options.onTrack(a.ref);return;}if (a && !a.hidden) { focusAt(a.position.x, a.position.z, 3); viewport.scrollIntoView({ behavior: 'smooth', block: 'center' }); } };
$('life-actions').onclick = event => { const b = event.target.closest('[data-action]'); if (life && b && !paused && !draft) { life.command(lifePerson, b.dataset.action); lastLifeUI = ''; updatePeople(); } };
$('life-auto').onchange = event => { if (life) life.auto = event.target.checked; };
$('life-speed').onchange = event => { lifeSpeed = Number(event.target.value); };
$('life-meeting').onclick = () => {
  if (!life || draft || paused) return;
  const participants = [lifePerson, ...actors.map((_, i) => i).filter(i => i !== lifePerson && !actors[i].hidden)].slice(0, 3);
  const started = life.gather(participants);
  toast(started ? `已邀请 ${participants.map(i => actors[i].name).join('、')} 前往会议室，到齐后开始` : '需要至少两位在场同事，且上一场会议已经结束'); updatePeople();
};
function beginEdit() { if (draft) return; options.beforeEdit?.(); draft = L.copy(layout); updatePanel(); toast('拖动工位调整位置，按 R 旋转；应用后同事会从入口重新入座'); }
function cancelEdit() { if (!draft) return; draft = null; updatePanel(); toast('已取消，恢复原来的布局'); }
function applyEdit() {
  if (!draft) return false; const validation = checkLayout(); if (!validation.ok) { toast(validation.reason); return false; }
  layout = L.copy(draft); draft = null; resetActors(); const saved = persist(); updatePanel(); if (saved) toast('布局已保存，同事正在前往新工位'); return true;
}
function rotateSelected() { if (!draft) return; const d = draft.find(d => d.id === selected); d.rotation = (d.rotation + 1) % 4; updatePanel(); }
$('join-desk').onclick = () => {
  if (!draft) return;
  const d = draft.find(d => d.id === selected), joined = L.snap(d, draft, .00001);
  if (joined) { toast(`已与 ${joined.target} 贴合`); return; }
  const candidate = L.joins(d, draft).find(p => p.distance <= 1.5 && L.validate(draft.map(other => other.id === d.id ? { ...d, x: p.x, z: p.z } : other)).ok);
  if (!candidate) { toast('附近没有可贴合的桌沿，请先靠近邻桌并调整朝向'); return; }
  d.x = candidate.x; d.z = candidate.z; updatePanel(); toast(`已贴合 ${candidate.target}`);
};
$('desk-list').addEventListener('click', event => { const button = event.target.closest('[data-desk]'); if (button) { selected = button.dataset.desk; updatePanel(); if (!draft) options.onDesk?.(selected); } });
$('group-list').addEventListener('click', event => { const button = event.target.closest('[data-group]'); if (button) { options.onNavigate?.();selected = `${button.dataset.group}01`; updatePanel(); const p = L.config.pods.find(p => p.id === button.dataset.group); focusAt(p.x, p.z, 2.4); } });
$('zone-list').addEventListener('click', event => { const button = event.target.closest('[data-zone]'); if (button) { options.onNavigate?.();const z = L.config.zones.find(z => z.id === button.dataset.zone); focusAt(z.x, z.z, z.zoom); } });
$('focus-desk').onclick = () => { options.onNavigate?.();const d = (draft || layout).find(d => d.id === selected); focusAt(d.x, d.z, 3.4); };
$('mode-edit').onclick = $('start-edit').onclick = beginEdit;
$('mode-live').onclick = cancelEdit; $('cancel').onclick = cancelEdit; $('apply').onclick = applyEdit; $('rotate').onclick = rotateSelected;
$('pause').onclick = () => { paused = !paused; updatePeople(); };
$('show-paths').onchange = e => { showPaths = e.target.checked; };
$('demo').onclick = () => {
  paused = false; showPaths = true; $('show-paths').checked = true;
  for (const a of actors) {
    a.demo = true;
    if (a.state === 'working') departure(a, 'leaveGlass');
    else if (a.state === 'sitting' || a.state === 'settling') a.requested = 'glass';
    else if (a.state === 'rising' || a.state === 'leaving') a.next = 'leaveGlass';
    else goGlass(a, true);
  }
  toast('同事将从椅侧起身，经过桌后和玻璃墙，再去喝咖啡'); updatePeople();
};
// A reset is immediately reversible with one undo action.
let resetBackup = null;
$('reset').onclick = () => {
  if (resetBackup) { layout = resetBackup; resetBackup = null; $('reset').textContent = '恢复初始布局'; toast('已撤销恢复'); }
  else { resetBackup = L.copy(layout); layout = L.copy(L.DEFAULT); $('reset').textContent = '撤销恢复初始布局'; toast('已恢复初始布局，可以撤销'); }
  resetActors(); persist(); updatePanel();
};

function resize() {
  const width = viewport.clientWidth, height = viewport.clientHeight;
  renderer.setSize(width, height, false); const aspect = width / height;
  const halfH = isFloor ? Math.max(15, 22 / aspect) : Math.max(7.05, 9 / aspect); camera.left = -halfH * aspect; camera.right = halfH * aspect; camera.top = halfH; camera.bottom = -halfH;
  camera.updateProjectionMatrix(); placeCamera();
}
function placeCamera() { camera.position.copy(target).add(pan).add(cameraOffset); camera.lookAt(target.clone().add(pan)); camera.updateMatrixWorld(); }
function zoom(factor) { camera.zoom = THREE.MathUtils.clamp(camera.zoom * factor, .65, isFloor ? 4.5 : 2.1); camera.updateProjectionMatrix(); $('zoom-value').textContent = `${Math.round(camera.zoom * 100)}%`; }
function focusAt(x, z, zoomLevel) { pan.set(x - target.x, 0, z - target.z); camera.zoom = zoomLevel; camera.updateProjectionMatrix(); placeCamera(); $('zoom-value').textContent = `${Math.round(camera.zoom * 100)}%`; }
$('zoom-in').onclick = () => zoom(1.13); $('zoom-out').onclick = () => zoom(1 / 1.13);
$('fit').onclick = () => { options.onNavigate?.();camera.zoom = 1; pan.set(0, 0, 0); resize(); $('zoom-value').textContent = '100%'; };
function ray(event) {
  const rect = viewport.getBoundingClientRect(); pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1); raycaster.setFromCamera(pointer, camera);
}
function ground(event) { ray(event); return raycaster.ray.intersectPlane(groundPlane, new THREE.Vector3()); }
function hitDesk(event) { ray(event); const hits = raycaster.intersectObjects([...deskGroups.values()], true); if (!hits.length) return null; let obj = hits[0].object; while (obj && !obj.userData.deskId) obj = obj.parent; return obj?.userData.deskId || null; }
let gesture = null;
viewport.addEventListener('contextmenu', e => e.preventDefault());
viewport.addEventListener('wheel', e => { if (e.target !== renderer.domElement) return; e.preventDefault(); zoom(Math.exp(-e.deltaY * .001)); }, { passive: false });
viewport.addEventListener('pointerdown', event => {
  if (event.target !== renderer.domElement) return; viewport.focus({ preventScroll: true });
  if (event.button === 2 || event.button === 1 || event.shiftKey) { options.onNavigate?.();gesture = { type: 'pan', x: event.clientX, y: event.clientY, pan: pan.clone() }; }
  else {
    if (!draft && options.onPerson) { ray(event); const hit = raycaster.intersectObjects(actors.filter(a => !a.hidden).map(a => a.visual), false)[0]; if (hit) { options.onPerson(actors.find(a => a.visual === hit.object).ref); return; } }
    const id = hitDesk(event); if (!id) return; if (!draft) options.onDesk?.(id); selected = id; updatePanel();
    if (draft) { const p = ground(event), d = draft.find(d => d.id === id); if (p) gesture = { type: 'desk', id, offsetX: d.x - p.x, offsetZ: d.z - p.z, original: { ...d } }; }
  }
  if (gesture) { gesture.pointerId = event.pointerId; viewport.setPointerCapture(event.pointerId); }
});
viewport.addEventListener('pointermove', event => {
  if (!gesture) { viewport.style.cursor = draft && event.target === renderer.domElement && hitDesk(event) ? 'grab' : 'default'; return; }
  if (event.pointerId !== gesture.pointerId) return;
  if (gesture.type === 'pan') {
    const units = (camera.top - camera.bottom) / viewport.clientHeight / camera.zoom;
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    pan.copy(gesture.pan).addScaledVector(right, -(event.clientX - gesture.x) * units).addScaledVector(up, (event.clientY - gesture.y) * units); pan.clampLength(0, isFloor ? 22 : 7); placeCamera(); viewport.style.cursor = 'grabbing';
  } else if (draft) {
    const p = ground(event); if (!p) return; const d = draft.find(d => d.id === gesture.id);
    const raw = { ...d, x: p.x + gesture.offsetX, z: p.z + gesture.offsetZ }, snapped = L.snap(raw, draft);
    d.x = snapped ? snapped.x : Math.round(raw.x / L.STEP) * L.STEP; d.z = snapped ? snapped.z : Math.round(raw.z / L.STEP) * L.STEP; viewport.style.cursor = 'grabbing'; updatePanel();
  }
});
function endGesture(event, cancel = false) {
  if (!gesture || event.pointerId !== gesture.pointerId) return;
  if (cancel && gesture.type === 'desk' && draft) { Object.assign(draft.find(d => d.id === gesture.id), gesture.original); updatePanel(); }
  const id = gesture.pointerId; gesture = null; if (viewport.hasPointerCapture(id)) viewport.releasePointerCapture(id); viewport.style.cursor = 'default';
}
viewport.addEventListener('pointerup', event => endGesture(event)); viewport.addEventListener('pointercancel', event => endGesture(event, true));
host.addEventListener('keydown', event => {
  if (event.target.matches('input,textarea,select')) return;
  if (event.key.toLowerCase() === 'r' && draft) { event.preventDefault(); rotateSelected(); }
  if (event.key === 'Escape' && draft) cancelEdit();
  if (draft && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
    event.preventDefault(); const d = draft.find(d => d.id === selected); d.x += event.key === 'ArrowLeft' ? -L.STEP : event.key === 'ArrowRight' ? L.STEP : 0; d.z += event.key === 'ArrowUp' ? -L.STEP : event.key === 'ArrowDown' ? L.STEP : 0; updatePanel();
  }
});
const observer = new ResizeObserver(resize); observer.observe(viewport); resize(); updatePanel(); $('loading').hidden = true;
renderer.domElement.addEventListener('webglcontextlost', event => { event.preventDefault(); paused = true; toast('图形上下文已中断，请刷新页面恢复已保存的布局'); updatePeople(); });
let previous = performance.now();
function render(now) { const dt = Math.min((now - previous) / 1000, .05); previous = now; if (options.game || !paused && !draft && !document.hidden) { const scaled = dt * lifeSpeed; for (let t = 0; t < scaled; t += .025) stepActors(Math.min(.025, scaled - t)); } drawActors(); updatePeople(); renderer.render(scene, camera); }
renderer.setAnimationLoop(render);

// Readable diagnostics for the standalone prototype and its browser regression checks.
const api = {
  actors, simulation: life, focus(x,z,zoom,keepFollow=false){if(!keepFollow)options.onNavigate?.();focusAt(x,z,zoom);}, resize, isEditing: () => !!draft,
  selection:()=>({ref:options.selection?.().ref,following:!!options.selection?.().following,highlight:personRing.visible,pan:{x:pan.x,z:pan.z}}),
  dispose: () => { options.beforeEdit?.(); observer.disconnect(); clearTimeout(toastTimer); renderer.setAnimationLoop(null); scene.traverse(o => {o.geometry?.dispose(); if(o.material) for(const m of Array.isArray(o.material)?o.material:[o.material]) m.dispose();}); loaded.forEach(t=>t.dispose()); contactTexture.dispose(); renderer.dispose(); },
  life: () => life?.snapshot(),
  command: (index, action) => !draft && !paused && life?.command(index, action),
  snapshot: () => ({ ready: true, renderer: 'three', revision: THREE.REVISION, floor: L.config?.id || 'study', core: floorRoom?.core, drawCalls: renderer.info.render.calls, renderedDeskCount: deskGroups.size, layout: L.copy(layout), draft: draft && L.copy(draft), validation: checkLayout(), selected, paused, camera: { zoom: camera.zoom, rotation: camera.rotation.toArray().slice(0, 3) }, actors: actors.map(a => ({ name: a.name, desk: a.desk, state: a.state, next: a.next, position: { ...a.position }, chairVisible: chairGroups.get(a.desk)?.visible ?? true, pose: a.poseSnapshot, route: a.routePoints.map(p => ({ ...p })) })), storageKey: STORAGE }),
  project: (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(camera), rect = viewport.getBoundingClientRect(); return { x: rect.left + (v.x + 1) / 2 * rect.width, y: rect.top + (1 - v.y) / 2 * rect.height }; },
  advance: seconds => { if (!options.game && (draft || paused)) return; for (let t = 0; t < seconds; t += .025) stepActors(Math.min(.025, seconds - t)); drawActors(); updatePeople(); renderer.render(scene, camera); }
};

if (!options.game) window.Office3DStudy = api;
options.ready?.(api);
return api;
}
