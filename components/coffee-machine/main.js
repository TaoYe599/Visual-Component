import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createMaterials } from './theme.js';
import { buildMachine, getPartWorldAnchor, ASSEMBLIES } from './model.js';
import { createEnvironment } from './environment.js';
import { createEffects } from './effects.js';
import { createFlowModel } from './flow.js';
import { createAudioEngine } from './audio.js';
import { createTour } from './tour.js';
import { createUI } from './ui.js';

document.documentElement.lang = 'zh-CN';
document.title = '德龙 Dedica EC685 · 互动拆解 / TEARDOWN';

const V3 = THREE.Vector3;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, k) => a + (b - a) * k;

/* ------------------------------------------------------------------ */
/* 场景                                                                 */
/* ------------------------------------------------------------------ */

const app = document.getElementById('app');
const canvas = document.createElement('canvas');
canvas.id = 'gl';
app.appendChild(canvas);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.localClippingEnabled = true;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 1, 1, 6000);
camera.position.set(640, 400, 860);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 150, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 200;
controls.maxDistance = 1900;
controls.maxPolarAngle = Math.PI * 0.52;
controls.autoRotateSpeed = 0.9;

const materialTheme = createMaterials();
const machine = buildMachine(materialTheme.materials);
scene.add(machine.root);

const env = createEnvironment({ scene, renderer });
const effects = createEffects({ renderer, scene, camera });

/* ------------------------------------------------------------------ */
/* 状态                                                                 */
/* ------------------------------------------------------------------ */

const flow = createFlowModel();
const audio = createAudioEngine();
const state = {
  themeK: 0, themeTarget: 0,          // 0 深色 / 1 白模
  labels: true,
  explodeAll: false,
  selectedId: null,
  hoveredId: null,
  assemblyOn: new Set(),              // 单独拆开的总成
  camAnim: null,
  idleT: 0,
  autoRotate: false,
  lastInput: 0,
  flowMode: false,                    // 液路模式：外壳幽灵化 + 发光管路
  ghostK: 0,                          // 外壳幽灵化插值
};

const byId = machine.byId;
const partsByAsm = new Map();
for (const p of machine.parts) {
  if (!partsByAsm.has(p.assembly)) partsByAsm.set(p.assembly, []);
  partsByAsm.get(p.assembly).push(p);
}
// 总成标注锚点：该总成包围盒顶部中心
const asmAnchors = new Map();
for (const asm of ASSEMBLIES) {
  const box = new THREE.Box3();
  for (const p of partsByAsm.get(asm.id) || []) box.expandByObject(p.group);
  if (box.isEmpty()) continue;
  const c = box.getCenter(new V3());
  asmAnchors.set(asm.id, new V3(c.x, box.max.y + 6, c.z));
}

/* ------------------------------------------------------------------ */
/* UI                                                                   */
/* ------------------------------------------------------------------ */

const ui = createUI(app, {
  selectedId: null,
  onSelect: (id, focus) => { audio.click(1400); selectPart(id, focus); },
  onHover: (id) => { state.hoveredId = id; },
  onExplodeAssembly: (asmId) => toggleAssembly(asmId),
  onExplodeAll: (on) => { state.explodeAll = on; ui.toast(on ? '全拆解：按装配层级展开' : '合拢：恢复装配位'); },
  onTheme: () => toggleTheme(),
  onLabels: (on) => { state.labels = on; ui.setLabelsBtn(on); },
  onReset: () => { audio.click(1200); resetView(); },
  onAutoRotate: () => { state.autoRotate = !state.autoRotate; ui.setRotateBtn(state.autoRotate); return state.autoRotate; },
  onFlow: () => toggleFlowMode(),
  onSound: () => ui.setSoundBtn(audio.toggleMute()),
  onVolume: (v) => audio.setVolume(v),
  onPower: () => simAction(() => flow.pressPower(), (r) => (r ? '开机 — 自检后开始预热' : '关机')),
  onBrew: (kind) => {
    if (ritual.puckFill < 0.5) { ritual.puckFill = 1; ritual.tamped = true; ui.toast('已自动接粉压粉（演示捷径）— 完整仪式请看「从磨豆开始」', 2600); }
    simAction(() => flow.pressBrew(kind), (r) => (
      r === 'started' ? `${kind === 'double' ? '双杯' : '单杯'}萃取开始：预浸泡 → 主萃取`
        : r === 'stopped' ? '萃取已中止' : '无法开始：先开机并等待预热（或水箱缺水）'));
  },
  onSteam: () => simAction(() => flow.pressSteam(), (r) => (
    r === 'started' ? '蒸汽模式：升温中，就绪后开旋钮' : r === 'stopped' ? '蒸汽关闭' : '无法进入蒸汽模式')),
  onHotwater: () => simAction(() => flow.pressHotwater(), (r) => (
    r === 'started' ? '热水模式：旋钮控制流量' : r === 'stopped' ? '热水关闭' : '无法进入热水模式')),
  onDial: (v) => flow.setDial(v),
  onRefuel: () => { flow.refuel(); ui.toast('水箱已注满（1.1 L）'); },
  onResetSim: () => { flow.reset(); ui.toast('模拟已复位'); },
  onSequence: (key) => { tour.stopTour(); tour.startSequence(key); },
  onPlayPause: () => tour.togglePause(),
  onSeek: (frac) => tour.seekSequence(frac),
  onSpeed: (v) => { tour.speed = v; },
  onTourToggle: () => {
    if (tour.touring) { tour.stopTour(); ui.toast('已接管 — 点「重新演示」恢复导览'); }
    else { resetView(); tour.startTour(); }
  },
});
ui.buildList(machine.parts, ASSEMBLIES);
ui.buildLabels(ASSEMBLIES);
ui.setLabelsBtn(true);

/* ------------------------------------------------------------------ */
/* 演示导览                                                             */
/* ------------------------------------------------------------------ */

let lastSim = null;
let cursorTarget = null;
const cursorPos = { x: -100, y: -100 };

const tour = createTour({
  cam: (p, t, dur = 1.6) => {
    state.camAnim = {
      t: 0, dur,
      fromT: controls.target.clone(), toT: new V3(...t),
      fromP: camera.position.clone(), toP: new V3(...p),
    };
  },
  click: (sel) => {
    const elm = document.querySelector(sel);
    if (!elm) return false;
    const r = elm.getBoundingClientRect();
    cursorTarget = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    const pos = { ...cursorTarget };
    setTimeout(() => {
      elm.click();
      ui.setCursor(pos.x, pos.y, true);
      setTimeout(() => ui.setCursor(pos.x, pos.y, false), 380);
    }, 340);
    return true;
  },
  call: (name, v) => {
    if (name === 'prime') flow.prime();
    else if (name === 'primeSteam') flow.primeSteam();
    else if (name === 'dial') { flow.setDial(v); ui.setDialInput(v); }
    else if (name === 'flowOn') toggleFlowMode(true);
    else if (name === 'flowOff') toggleFlowMode(false);
    else if (name === 'explodeOn') { state.explodeAll = true; ui.setExplodeBtn(true); }
    else if (name === 'explodeOff') { state.explodeAll = false; ui.setExplodeBtn(false); }
    else if (name === 'pfOut') addTween(2.2, (k) => { ritual.pf = k; applyPfPose(); });
    else if (name === 'pfIn') addTween(2.2, (k) => { ritual.pf = 1 - k; applyPfPose(); });
    else if (name === 'grindOn') addTween(0.6, (k) => { ritual.grind = k; });
    else if (name === 'grindOff') addTween(0.5, (k) => { ritual.grind = 1 - k; });
    else if (name === 'tampDown') addTween(1.2, (k) => { ritual.tampY = 1 + k; applyTampPose(); if (k > 0.95) ritual.tamped = true; });
    else if (name === 'tampUp') addTween(0.9, (k) => { ritual.tampY = 2 - k; applyTampPose(); });
    else if (name === 'tampAway') addTween(1.1, (k) => { ritual.tampY = Math.max(0, 1 - k); applyTampPose(); });
    else if (name === 'doseQuick') { ritual.puckFill = 1; ritual.tamped = true; }
  },
  flow: () => lastSim,
  onPhase: (info) => ui.setSeqInfo(info),
});
tour.on('tour', (on) => ui.setTour(on));

function simAction(fn, msg) {
  audio.click(1500);
  const r = fn();
  if (msg && r !== undefined) {
    const m = msg(r);
    if (m) ui.toast(m);
  }
  return r;
}

/* ------------------------------------------------------------------ */
/* 液路模式：外壳幽灵化 + 发光脉冲管路                                    */
/* ------------------------------------------------------------------ */

const SHELL_PARTS = ['side-left', 'side-right', 'front-panel', 'back-panel', 'top-lid', 'bottom-cover', 'strip-left', 'strip-right', 'top-latch', 'badge', 'switch-main'];
const INTERNAL_ASMS = new Set(['pump', 'thermoblock', 'group', 'control', 'plumbing', 'steam', 'water']);
const ghostMat = new THREE.MeshStandardMaterial({
  color: '#aebfc7', metalness: 0.08, roughness: 0.55, transparent: true, opacity: 0.1, depthWrite: false,
});
const shellMeshes = [];
for (const id of SHELL_PARTS) {
  const p = byId[id];
  if (!p) continue;
  p.group.traverse((o) => { if (o.isMesh) shellMeshes.push(o); });
}
function applyGhost(k) {
  const on = k > 0.02;
  for (const m of shellMeshes) {
    if (on) {
      if (!m.userData.origMat) m.userData.origMat = m.material;
      m.material = ghostMat;
    } else if (m.userData.origMat) {
      m.material = m.userData.origMat;
    }
  }
  ghostMat.opacity = 0.11 * Math.min(1, k * 1.4);
  ghostMat.depthWrite = k < 0.5;
}

function makeFlowTube(curve, color, radius = 2.6, seg = 96) {
  const geo = new THREE.TubeGeometry(curve, seg, radius, 8, false);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false, // 原理图式绘制：液路模式下始终可见
    blending: THREE.NormalBlending,
    uniforms: { uColor: { value: new THREE.Color(color) }, uT: { value: Math.random() }, uOp: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uColor; uniform float uT; uniform float uOp; varying vec2 vUv;
      void main(){
        float p = fract(vUv.x * 3.0 - uT);
        float pulse = smoothstep(0.0, 0.14, p) * (1.0 - smoothstep(0.14, 0.3, p));
        vec3 col = uColor * (0.75 + pulse * 0.9) + vec3(pulse * 0.35);
        gl_FragColor = vec4(col, (0.55 + pulse * 0.45) * uOp);
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  mesh.frustumCulled = false;
  mesh.renderOrder = 999;
  scene.add(mesh);
  return { mesh, mat, speed: 0.26, baseOp: 0.95 };
}

const flowTubes = []; // 曲线在粒子段定义后填充（见 supplyCurve 下方）

function toggleFlowMode(force) {
  const want = force !== undefined ? force : !state.flowMode;
  if (want === state.flowMode) return;
  state.flowMode = want;
  ui.setFlowBtn(state.flowMode);
  audio.click(1900);
  ui.toast(state.flowMode ? '液路模式：外壳幽灵化 — 蓝=水路 橙=咖啡 白=汽路' : '液路模式关闭');
  if (state.flowMode && !state.selectedId) {
    state.camAnim = {
      t: 0, dur: 1.0,
      fromT: controls.target.clone(), toT: new V3(0, 148, -8),
      fromP: camera.position.clone(), toP: new V3(500, 350, 770),
    };
  }
}

function toggleTheme() {
  state.themeTarget = state.themeTarget > 0.5 ? 0 : 1;
  const light = state.themeTarget > 0.5;
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  ui.setThemeBtn(light);
  ui.toast(light ? '白模技术图模式' : '深色工作室模式');
}
ui.setThemeBtn(false);

function resetView() {
  state.camAnim = {
    t: 0, dur: 0.9,
    fromT: controls.target.clone(), toT: new V3(0, 150, 0),
    fromP: camera.position.clone(), toP: new V3(640, 400, 860),
  };
  state.selectedId = null;
  ui.hideDetail();
  ui.highlightRow(null);
}

function toggleAssembly(asmId) {
  const on = !state.assemblyOn.has(asmId);
  if (on) state.assemblyOn.add(asmId);
  else state.assemblyOn.delete(asmId);
  const asm = ASSEMBLIES.find((a) => a.id === asmId);
  ui.toast(`${on ? '拆解' : '收回'}总成：${asm.cn}`);
  const part = state.selectedId ? byId[state.selectedId] : null;
  if (part) ui.showDetail(part, ASSEMBLIES.find((a) => a.id === part.assembly));
}

function selectPart(id, focus = false) {
  state.selectedId = id;
  ui.highlightRow(id);
  if (!id) { ui.hideDetail(); return; }
  const part = byId[id];
  if (!part) return;
  const asm = ASSEMBLIES.find((a) => a.id === part.assembly);
  ui.showDetail(part, asm);
  if (focus || part.fastener) focusOn(part);
}

function focusOn(part) {
  const box = new THREE.Box3().setFromObject(part.group);
  const center = box.getCenter(new V3());
  const radius = Math.max(40, box.getSize(new V3()).length() * 0.5);
  const dir = camera.position.clone().sub(controls.target).normalize();
  if (dir.lengthSq() < 0.01) dir.set(0.5, 0.35, 0.8).normalize();
  const dist = radius / Math.tan((camera.fov * Math.PI) / 360) * 1.35;
  state.camAnim = {
    t: 0, dur: 0.85,
    fromT: controls.target.clone(), toT: center,
    fromP: camera.position.clone(), toP: center.clone().add(dir.multiplyScalar(dist)),
  };
}

/* ------------------------------------------------------------------ */
/* 拾取                                                                 */
/* ------------------------------------------------------------------ */

const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
let downPos = null;

canvas.addEventListener('pointerdown', (e) => {
  downPos = [e.clientX, e.clientY];
  canvas.classList.add('drag');
  state.lastInput = performance.now();
});
canvas.addEventListener('pointerup', (e) => {
  canvas.classList.remove('drag');
  if (!downPos) return;
  const moved = Math.hypot(e.clientX - downPos[0], e.clientY - downPos[1]);
  downPos = null;
  if (moved > 6) return;
  const hit = pick(e);
  selectPart(hit ? hit : null);
  if (hit) {
    state.lastInput = performance.now();
    focusOn(byId[hit]);
  }
});
canvas.addEventListener('pointermove', (e) => {
  const hit = pick(e);
  state.hoveredId = hit;
  canvas.classList.toggle('pick', !!hit);
});
canvas.addEventListener('wheel', () => { state.lastInput = performance.now(); }, { passive: true });

function pick(e) {
  pointerNdc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointerNdc, camera);
  const targets = [];
  for (const p of machine.parts) {
    if (state.selectedId === p.id) continue;
    targets.push(p.group);
  }
  const hits = raycaster.intersectObjects(targets, true);
  return hits.length ? hits[0].object.userData.partId : null;
}

/* ------------------------------------------------------------------ */
/* 拆解                                                                 */
/* ------------------------------------------------------------------ */

const TIERS = 5;
const tierK = (t, tier) => clamp01(t * (TIERS + 1) - tier);

function updateExplode(dt) {
  for (const p of machine.parts) {
    let target = state.explodeAll ? tierK(1, p.tier) : 0;
    if (state.assemblyOn.has(p.assembly)) target = 1;
    const k = 1 - Math.exp(-dt / 0.45);
    p.exploded += (target - p.exploded) * k;
    if (Math.abs(target - p.exploded) < 0.001) p.exploded = target;
    p.group.position.copy(p.explodeVec).multiplyScalar(p.exploded);
    const off = ritualOffsets.get(p.id);
    if (off) p.group.position.add(off);
    p.explodedFlag = p.exploded > 0.5;
  }
}

/* ------------------------------------------------------------------ */
/* 粒子（水流 / 咖啡液 / 蒸汽）                                          */
/* ------------------------------------------------------------------ */

function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.6)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const DOT = dotTexture();

function makeParticles(count, { color, size, opacity, blending = THREE.AdditiveBlending, depthWrite = false }) {
  const positions = new Float32Array(count * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    map: DOT, color: new THREE.Color(color), size, transparent: true, opacity,
    blending, depthWrite, sizeAttenuation: true,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.visible = false;
  scene.add(points);
  const data = Array.from({ length: count }, () => ({ t: -1, speed: 1, seed: Math.random() }));
  return { points, positions, data, geo, count };
}

const FP = machine.flowPoints;
const supplyCurve = new THREE.CatmullRomCurve3([
  new V3(...FP.tankValve), new V3(...FP.pumpInlet), new V3(...FP.pumpOutlet),
  new V3(...FP.tbInlet), new V3(...FP.tbBrewOut), new V3(...FP.groupIn), new V3(-7, 150, 78),
]);
const spoutCurveL = new THREE.CatmullRomCurve3([
  new V3(...FP.spoutL), new V3(FP.spoutL[0] - 2, 120, 98), new V3(-4, 100, 108), new V3(...FP.cup),
]);
const spoutCurveR = new THREE.CatmullRomCurve3([
  new V3(...FP.spoutR), new V3(FP.spoutR[0] + 2, 120, 98), new V3(4, 100, 108), new V3(...FP.cup),
]);
const steamLiquidCurve = new THREE.CatmullRomCurve3([
  new V3(...FP.tbSteamOut), new V3(...FP.steamValve), new V3(74, 216, 26), new V3(...FP.wandTip),
]);
const jugTop = new V3(FP.jug[0], FP.jug[1] + 4, FP.jug[2]);
const wandToJug = new THREE.CatmullRomCurve3([new V3(...FP.wandTip), new V3(92, 90, 74), jugTop]);

/* ------------------------------------------------------------------ */
/* 完整流程仪式：取手柄 → 磨豆接粉 → 压粉 → 装回 → 萃取                  */
/* ------------------------------------------------------------------ */

const ritual = {
  pf: 0,        // 0 锁在机器上 → 1 停在磨豆机接粉座
  puckFill: 0,  // 视觉粉量 0..1
  tamped: false,
  grind: 0,     // 磨豆机强度（粒子/音频）
  tampY: 0,     // 0 地面 → 1 悬停 → 2 压下
};
const ritualOffsets = new Map();
const PF_DOCK = new V3(-150, -100, 22);
const TAMP_XZ = new V3(-258, 0, -20);
const tweens = [];
function addTween(dur, fn) { tweens.push({ t: 0, dur, fn }); }
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

function applyPfPose() {
  const off = new V3(0, 0, 0).lerpVectors(new V3(0, 0, 0), PF_DOCK, ritual.pf);
  off.y += Math.sin(ritual.pf * Math.PI) * 26; // 搬运弧线
  ritualOffsets.set('portafilter', off);
}
function applyTampPose() {
  const t = ritual.tampY;
  const kz = Math.min(1, t);
  const y = t <= 1 ? 88 * t : 88 + (62.5 - 88) * Math.min(1, t - 1);
  ritualOffsets.set('tamper', new V3(TAMP_XZ.x * kz, y, TAMP_XZ.z * kz));
}

/* 粉饼 / 杯内油脂的引用 */
let puckMesh = null;
let puckMat = null;
let cremaMesh = null;
byId.portafilter.group.traverse((o) => {
  if (o.isMesh && o.userData.partId === 'portafilter' && o.geometry.parameters && o.geometry.parameters.radiusTop === 18.5) {
    puckMesh = o;
    puckMat = o.material;
  }
});
byId.cup.group.traverse((o) => {
  if (o.isMesh && o.userData.partId === 'cup' && o.geometry.parameters && o.geometry.parameters.radiusTop === 18.4) {
    cremaMesh = o;
  }
});

/* 磨豆落粉（自由落体粒子） */
function runGrounds(sys, dt, origin, intensity) {
  let any = false;
  for (let i = 0; i < sys.count; i++) {
    const d = sys.data[i];
    const j = i * 3;
    if (d.t < 0) {
      if (Math.random() < intensity * 3.2 * dt) {
        d.t = 1;
        d.y = origin[1];
        sys.positions[j] = origin[0] + (Math.random() - 0.5) * 4;
        sys.positions[j + 2] = origin[2] + (Math.random() - 0.5) * 4;
        any = true;
      }
      continue;
    }
    d.y -= dt * (150 + d.seed * 90);
    if (d.y < FP.grinderDock[1] + 3) { d.t = -1; continue; }
    sys.positions[j + 1] = d.y;
    any = true;
  }
  sys.points.visible = any;
  if (any) sys.geo.attributes.position.needsUpdate = true;
}

/* 发光原理管路（曲线定义完成后才能构建） */
flowTubes.push(
  { ...makeFlowTube(supplyCurve, '#39b6ff', 4.2, 128), boost: 'water' },     // 水路：水箱→泵→热块→冲煮头
  { ...makeFlowTube(spoutCurveL, '#ff8a3d', 3.2, 32), boost: 'coffee' },     // 咖啡出口流
  { ...makeFlowTube(spoutCurveR, '#ff8a3d', 3.2, 32), boost: 'coffee' },
  { ...makeFlowTube(steamLiquidCurve, '#ffd9a8', 3.4, 64), boost: 'steam' }, // 汽路：热块→阀→蒸汽棒
);

const pSupply = makeParticles(140, { color: '#9fd4ff', size: 5, opacity: 0.85 });
const pGrounds = makeParticles(120, { color: '#4a2e18', size: 2.4, opacity: 1, blending: THREE.NormalBlending, depthWrite: true });
const pSteamLiquid = makeParticles(70, { color: '#cfe8ff', size: 4.5, opacity: 0.8 });
const pHot = makeParticles(40, { color: '#cfe8ff', size: 5, opacity: 0.8 });
const pSteam = makeParticles(130, { color: '#e8f2f8', size: 9, opacity: 0.28 });

/* 连续咖啡液流（两股，从双嘴到杯面）——替代粒子，呈现真实液柱 */
function makeStream() {
  const geo = new THREE.CylinderGeometry(1, 1.5, 1, 10, 1, true);
  geo.translate(0, -0.5, 0); // 顶端锚定，向下生长
  const mat = new THREE.MeshStandardMaterial({ color: '#2b1608', roughness: 0.16, metalness: 0.05, transparent: true, opacity: 0.96 });
  const m = new THREE.Mesh(geo, mat);
  m.visible = false;
  m.castShadow = false;
  m.frustumCulled = false;
  scene.add(m);
  return m;
}
const streamL = makeStream();
const streamR = makeStream();
const STREAM_TIPS = [new V3(-7, 142, 90), new V3(7, 142, 90)];
const downV = new V3(0, -1, 0);
let streamK = 0;

const tmpP = new V3();
function runCurve(sys, curve, dt, rate, speed, spread = 0) {
  let any = false;
  for (let i = 0; i < sys.count; i++) {
    const d = sys.data[i];
    if (d.t < 0) {
      if (Math.random() < rate * dt) { d.t = 0; d.speed = speed * (0.9 + Math.random() * 0.2); any = true; }
      continue;
    }
    d.t += d.speed * dt;
    if (d.t >= 1) { d.t = -1; continue; }
    any = true;
    curve.getPoint(d.t, tmpP);
    const j = i * 3;
    sys.positions[j] = tmpP.x + (Math.random() - 0.5) * spread;
    sys.positions[j + 1] = tmpP.y + (Math.random() - 0.5) * spread;
    sys.positions[j + 2] = tmpP.z + (Math.random() - 0.5) * spread;
  }
  sys.points.visible = any;
  if (any) sys.geo.attributes.position.needsUpdate = true;
}

function runSteam(sys, dt, origin, rate) {
  let any = false;
  for (let i = 0; i < sys.count; i++) {
    const d = sys.data[i];
    if (d.t < 0) {
      if (Math.random() < rate * dt) { d.t = 0; d.speed = 0.8 + Math.random() * 0.5; d.seed = Math.random(); any = true; }
      continue;
    }
    d.t += d.speed * dt;
    if (d.t >= 1) { d.t = -1; continue; }
    any = true;
    const j = i * 3;
    const age = d.t;
    sys.positions[j] = origin[0] + Math.sin(age * 9 + d.seed * 12) * 6 * age + (d.seed - 0.5) * 4;
    sys.positions[j + 1] = origin[1] + age * 90;
    sys.positions[j + 2] = origin[2] + Math.cos(age * 7 + d.seed * 9) * 6 * age + (d.seed - 0.5) * 4;
  }
  sys.points.visible = any;
  if (any) sys.geo.attributes.position.needsUpdate = true;
}

/* 拉花缸里的牛奶与奶泡（演示道具，挂在 jug 部件组内，几何底锚定） */
const milkMat = materialTheme.materials.milk.clone();
const milkGeo = new THREE.CylinderGeometry(24, 20, 46, 24);
milkGeo.translate(0, 23, 0);
const milkMesh = new THREE.Mesh(milkGeo, milkMat);
milkMesh.position.set(92, 8, 78);
milkMesh.scale.y = 0.2;
milkMesh.userData.partId = 'jug';
const frothMat = materialTheme.materials.milk.clone();
const frothMesh = new THREE.Mesh(new THREE.SphereGeometry(24, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), frothMat);
frothMesh.position.set(92, 8, 78);
frothMesh.scale.set(1, 0.001, 1);
frothMesh.userData.partId = 'jug';
byId.jug.group.add(milkMesh, frothMesh);

/* ------------------------------------------------------------------ */
/* 动态件引用                                                           */
/* ------------------------------------------------------------------ */

const tankWaterMesh = (() => {
  let m = null;
  byId['tank-water'].group.traverse((o) => { if (o.isMesh) m = o; });
  return m;
})();
const cupLiquid = (() => {
  let m = null;
  byId.cup.group.traverse((o) => { if (o.isMesh && o.userData.partId === 'cup' && o.geometry.type === 'CylinderGeometry') m = o; });
  return m;
})();
const dialKnob = (() => {
  let m = null;
  byId['steam-dial'].group.traverse((o) => { if (o.isMesh && o.geometry.type === 'LatheGeometry') m = o; });
  return m;
})();
const floatMesh = (() => {
  let m = null;
  byId.float.group.traverse((o) => { if (o.isMesh) m = o; });
  return m;
})();
const ledMats = machine.leds || [];
const descaleMat = ledMats[ledMats.length - 1];
const keyLedMats = ledMats.slice(0, 3);

/* 加热元件专用材质：工作中发橙光（直观显示“正在加热”） */
const heaterBandMat = materialTheme.materials.frameDark.clone();
heaterBandMat.emissive = new THREE.Color('#ff5a1e');
heaterBandMat.emissiveIntensity = 0;
(() => {
  let done = false;
  byId.heater.group.traverse((o) => {
    if (!done && o.isMesh) { o.material = heaterBandMat; done = true; }
  });
})();
let heaterGlow = 0;

/* ------------------------------------------------------------------ */
/* 引导步骤                                                             */
/* ------------------------------------------------------------------ */

function updateGuide(s) {
  const usedSteam = s.steamGs > 0 || s.milkFroth > 0.05;
  const flags = [
    { done: true, active: false },
    { done: s.power, active: !s.power },
    { done: s.power && !s.heating && !s.steamHeating, active: s.power && (s.heating || s.steamHeating) && s.mode === 'idle' },
    { done: s.cupMl >= 28, active: s.brewing || (s.mode === 'brew' && s.phase === 'pause') || (s.power && !s.heating && s.mode === 'idle') },
    { done: usedSteam, active: s.mode === 'steam' || s.mode === 'hotwater' },
    { done: s.brewCount > 0 && s.mode === 'idle', active: !!s.descaleDue },
  ];
  ui.setGuide(flags);
  const btn = (k, on) => ui.guidePanel.querySelector(`[data-sim="${k}"]`)?.classList.toggle('on', on);
  btn('power', s.power);
  btn('steam', s.mode === 'steam');
  btn('hotwater', s.mode === 'hotwater');
}

/* ------------------------------------------------------------------ */
/* 主循环                                                               */
/* ------------------------------------------------------------------ */

const clock = new THREE.Clock();
const projectV = new V3();

function projectAnchor(id) {
  const a = asmAnchors.get(id);
  if (!a) return null;
  projectV.copy(a);
  // 拆解后跟随位移
  const parts = partsByAsm.get(id);
  if (parts && parts.length) {
    projectV.x += parts.reduce((s, p) => s + p.explodeVec.x * p.exploded, 0) / parts.length;
    projectV.y += parts.reduce((s, p) => s + p.explodeVec.y * p.exploded, 0) / parts.length;
    projectV.z += parts.reduce((s, p) => s + p.explodeVec.z * p.exploded, 0) / parts.length;
  }
  projectV.project(camera);
  if (projectV.z > 1) return null;
  return {
    x: (projectV.x * 0.5 + 0.5) * innerWidth,
    y: (-projectV.y * 0.5 + 0.5) * innerHeight,
    behind: false,
  };
}

let simAccum = 0;
let uiSeqWasRunning = false;
let cursorHidden = true;

function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, clock.getDelta());
  const now = performance.now();

  /* 相机动画 */
  if (state.camAnim) {
    const a = state.camAnim;
    a.t += dt / a.dur;
    const k = a.t >= 1 ? 1 : 1 - Math.pow(1 - a.t, 3);
    controls.target.lerpVectors(a.fromT, a.toT, k);
    camera.position.lerpVectors(a.fromP, a.toP, k);
    if (a.t >= 1) state.camAnim = null;
  }
  controls.autoRotate = state.autoRotate && !state.camAnim;
  controls.update();

  /* 主题过渡 */
  if (Math.abs(state.themeK - state.themeTarget) > 0.001) {
    state.themeK += (state.themeTarget - state.themeK) * (1 - Math.exp(-dt / 0.35));
    materialTheme.applyTheme(state.themeK);
    env.applyTheme(state.themeK);
    effects.applyTheme(state.themeK);
  }

  /* 模拟（每帧推进，读数 6 Hz 刷新） */
  const s = flow.update(dt);
  lastSim = s;
  audio.update(s, { grinding: ritual.grind > 0.05 });
  simAccum += dt;

  /* 导览推进 + 虚拟光标 + 操作栏 */
  const seqInfo = tour.update(dt);
  if (seqInfo || uiSeqWasRunning) ui.setSeqInfo(seqInfo);
  uiSeqWasRunning = !!seqInfo;
  if (tour.touring) {
    if (cursorTarget) {
      cursorPos.x += (cursorTarget.x - cursorPos.x) * Math.min(1, dt * 9);
      cursorPos.y += (cursorTarget.y - cursorPos.y) * Math.min(1, dt * 9);
      ui.setCursor(cursorPos.x, cursorPos.y, false);
    }
  } else if (cursorHidden !== true) {
    ui.setCursor(-100, -100, false);
    cursorHidden = true;
  }
  if (tour.touring) cursorHidden = false;
  simAccum += 0;
  if (simAccum > 0.16) {
    simAccum = 0;
    ui.updateSim(s);
    updateGuide(s);
  }

  /* 指示灯 */
  const blinkOn = s.readyBlink < 0.55;
  for (let i = 0; i < keyLedMats.length; i++) {
    const m = keyLedMats[i];
    if (!s.power) m.emissiveIntensity = 0.06;
    else if (s.heating || (s.mode === 'steam' && s.steamHeating)) m.emissiveIntensity = blinkOn ? 3.0 : 0.15;
    else m.emissiveIntensity = 2.2;
  }
  if (descaleMat) {
    descaleMat.emissiveIntensity = !s.power ? 0.05 : s.descaleDue ? (blinkOn ? 2.2 : 0.2) : 0.08;
  }

  /* 泵振动（确定性：正弦抖动） */
  const pumpPart = byId.pump;
  if (s.pumpOn) {
    const a = 0.55;
    pumpPart.group.position.x += Math.sin(s.t * 95) * a * 0.4;
    pumpPart.group.position.y += Math.sin(s.t * 131) * a * 0.3;
  }

  /* 旋钮角度 */
  if (dialKnob) dialKnob.rotation.y = -s.dial * Math.PI * 1.6;

  /* 水箱水位 / 杯液 / 奶 */
  if (tankWaterMesh) {
    const lvl = Math.max(0.02, s.tankPct);
    tankWaterMesh.scale.y = lvl;
    tankWaterMesh.visible = s.tankPct > 0.005;
  }
  if (cupLiquid) {
    const fill = clamp01(s.cupMl / 60);
    cupLiquid.scale.y = Math.max(0.001, fill);
    cupLiquid.visible = fill > 0.002;
  }
  milkMesh.scale.y = Math.max(0.18, Math.min(1, s.milkG / 120));
  milkMesh.visible = s.milkG > 1;
  frothMesh.scale.set(1, Math.max(0.001, s.milkFroth * 0.5), 1);
  frothMesh.visible = s.milkFroth > 0.02;
  frothMesh.position.y = 8 + 46 * milkMesh.scale.y + 1;
  if (floatMesh) {
    floatMesh.position.y = 50 + Math.min(6, s.trayMl * 0.12);
  }

  /* 粒子 */
  /* 仪式补间推进 */
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    tw.t += dt;
    const k = clamp01(tw.t / tw.dur);
    tw.fn(easeOut(k));
    if (k >= 1) tweens.splice(i, 1);
  }
  /* 磨豆：落粉 + 粉饼增长 */
  const grindOn = ritual.grind > 0.05;
  if (grindOn) {
    runGrounds(pGrounds, dt, FP.grinderSpout, ritual.grind);
    ritual.puckFill = Math.min(1, ritual.puckFill + dt * 0.24);
  } else {
    pGrounds.points.visible = false;
  }

  /* 液流（连续液柱） */
  const flowing = s.mode === 'brew' && (s.phase === 'preinfuse' || s.phase === 'main') && s.flowMls > 0;
  streamK += ((flowing ? 1 : 0) - streamK) * (1 - Math.exp(-dt / 0.22));
  const cupFill = clamp01(s.cupMl / 60);
  const coffee = ritual.puckFill > 0.5;
  const surfaceY = 57 + 30 * cupFill;
  const rBase = s.phase === 'main' ? 2.1 : 1.2;
  for (const [m, tip] of [[streamL, STREAM_TIPS[0]], [streamR, STREAM_TIPS[1]]]) {
    m.visible = streamK > 0.03;
    if (!m.visible) continue;
    const bottom = new V3(tip.x * (1 - streamK), surfaceY, tip.z + (112 - tip.z) * streamK);
    const dir = bottom.clone().sub(tip);
    const len = Math.max(2, dir.length() * streamK);
    m.position.copy(tip);
    m.quaternion.setFromUnitVectors(downV, dir.clone().normalize());
    m.scale.set(rBase, len, rBase);
    m.material.color.set(coffee ? '#2b1608' : '#9fc4d4');
    m.material.opacity = coffee ? 0.96 : 0.45;
  }
  /* 粉饼形态：接粉长高 → 压粉压实 → 预浸泡变湿 */
  if (puckMesh) {
    const vis = ritual.puckFill > 0.02;
    puckMesh.visible = vis;
    if (vis) {
      const h = ritual.tamped ? 0.72 : 1;
      puckMesh.scale.y = Math.max(0.001, ritual.puckFill) * h;
      puckMat.roughness = s.preinfusing || (s.mode === 'brew' && coffee) ? 0.3 : ritual.tamped ? 0.6 : 0.92;
      puckMat.color.set(s.preinfusing || s.mode === 'brew' ? '#1c0f06' : ritual.tamped ? '#241305' : '#4a2e18');
    }
  }
  /* crema：满杯前 30% 开始出现 */
  if (cremaMesh) {
    const ck = cupFill > 0.7 ? (cupFill - 0.7) / 0.3 : 0.001;
    cremaMesh.scale.set(Math.max(0.001, ck), 1, Math.max(0.001, ck));
    cremaMesh.position.y = 57.5 + 30 * cupFill;
    cremaMesh.visible = ck > 0.01 && cupFill > 0.05;
  }
  if (flowing) {
    runCurve(pSupply, supplyCurve, dt, 1.6, 0.5, 1.5);
  } else {
    pSupply.points.visible = false;
  }
  const hotFlow = s.mode === 'hotwater' && s.flowMls > 0;
  const steamFlow = s.steamGs > 0;
  if (hotFlow) {
    runCurve(pSteamLiquid, steamLiquidCurve, dt, 1.2, 0.45, 1);
    runCurve(pHot, wandToJug, dt, 1.2, 0.7, 0.8);
  } else {
    pSteamLiquid.points.visible = false;
    pHot.points.visible = false;
  }
  if (steamFlow) {
    runCurve(pSteamLiquid, steamLiquidCurve, dt, 1.0, 0.45, 1);
    runSteam(pSteam, dt, FP.wandTip, 2.2);
  } else if (!hotFlow) {
    pSteam.points.visible = false;
    pSteamLiquid.points.visible = false;
  }

  /* 工作中自动透视 + 液路模式幽灵化 */
  const working = !!s.power && (
    s.heating || s.steamHeating || s.preinfusing || s.brewing ||
    s.mode === 'brew' || s.mode === 'steam' || s.mode === 'hotwater');
  if (working && !state.wasWorking) ui.toast('机器工作中 — 外壳已自动透视，可看到进行到哪一步', 2400);
  state.wasWorking = working;
  const selPart = state.selectedId ? byId[state.selectedId] : null;
  const ghostTarget = (state.flowMode || working || (selPart && INTERNAL_ASMS.has(selPart.assembly))) ? 1 : 0;
  if (Math.abs(state.ghostK - ghostTarget) > 0.001) {
    state.ghostK += (ghostTarget - state.ghostK) * (1 - Math.exp(-dt / 0.3));
    if (Math.abs(state.ghostK - ghostTarget) < 0.002) state.ghostK = ghostTarget;
    applyGhost(state.ghostK);
  }
  {
    const act = { water: s.brewing || s.mode === 'hotwater' ? 1.6 : 0.5, coffee: s.brewing ? 1.4 : 0.4, steam: s.steamGs > 0 ? 1.5 : 0.45 };
    for (const t of flowTubes) {
      const u = t.mat.uniforms;
      u.uT.value += dt * t.speed * act[t.boost];
      const targetOp = state.flowMode ? t.baseOp * act[t.boost] : 0; // 原理管路仅在显式液路模式显示
      u.uOp.value += (targetOp - u.uOp.value) * (1 - Math.exp(-dt / 0.35));
      t.mesh.visible = u.uOp.value > 0.02;
    }
  }

  /* 加热块工作中的橙光（直观显示“正在加热”） */
  heaterGlow += ((s.heaterOn ? 0.9 : 0.05) - heaterGlow) * (1 - Math.exp(-dt / 0.4));
  heaterBandMat.emissiveIntensity = heaterGlow;

  /* 拆解 */
  updateExplode(dt);

  /* 悬停 / 选中辉光描边 */
  const hoverGroup = state.hoveredId && byId[state.hoveredId] ? byId[state.hoveredId].group : null;
  const selGroup = state.selectedId && byId[state.selectedId] ? byId[state.selectedId].group : null;
  effects.setHover(hoverGroup ? [hoverGroup] : selGroup ? [selGroup] : []);

  /* 标注 */
  ui.updateLabels(projectAnchor, state.labels && !document.hidden);

  /* 渲染 */
  effects.composer.render();
}

/* ------------------------------------------------------------------ */
/* 自适应                                                               */
/* ------------------------------------------------------------------ */

function resize() {
  const w = innerWidth, h = innerHeight;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const pr = Math.min(devicePixelRatio || 1, coarse ? 1.6 : 2);
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h, false);
  effects.resize(w, h, pr);
  effects.setQuality({ ao: !coarse });
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

/* ------------------------------------------------------------------ */
/* 键盘                                                                 */
/* ------------------------------------------------------------------ */

addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const k = e.key.toLowerCase();
  if (k === 'e') {
    state.explodeAll = !state.explodeAll;
    ui.setExplodeBtn(state.explodeAll);
    ui.toast(state.explodeAll ? '全拆解：按装配层级展开' : '合拢：恢复装配位');
  } else if (k === 'l') {
    state.labels = !state.labels;
    ui.setLabelsBtn(state.labels);
  } else if (k === 't') {
    toggleTheme();
  } else if (k === 'r') {
    resetView();
  } else if (k === 'f') {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen();
  } else if (k === 'escape') {
    selectPart(null);
  } else if (k === 'x') {
    toggleFlowMode();
  } else if (k === 'm') {
    ui.setSoundBtn(audio.toggleMute());
  } else if (k === ' ') {
    if (tour.touring) tour.stopTour();
    else tour.togglePause() || tour.startSequence('brew');
  } else if (/^[1-9]$/.test(k)) {
    const asm = ASSEMBLIES[+k - 1];
    if (asm) {
      const first = (partsByAsm.get(asm.id) || [])[0];
      if (first) { selectPart(first.id, true); ui.toast(`${asm.index} · ${asm.cn}`); }
    }
  } else {
    return;
  }
  e.preventDefault();
  state.lastInput = performance.now();
});

/* 闲置 35 s 自动恢复演示；任何真实输入接管 */
setInterval(() => {
  if (performance.now() - state.lastInput > 35000 && !tour.touring) tour.startTour();
}, 5000);

['pointerdown', 'wheel', 'keydown'].forEach((ev) =>
  addEventListener(ev, (e) => {
    state.lastInput = performance.now();
    audio.ensure();
    if (tour.touring && !(e.target && e.target.closest && e.target.closest('.cm-tourchip'))) {
      tour.stopTour();
      ui.toast('已接管 · 闲置后自动恢复演示');
    }
    if (state.autoRotate) { state.autoRotate = false; ui.setRotateBtn(false); }
  }, { passive: true }));

frame();
setTimeout(() => { if (performance.now() - state.lastInput > 1200) tour.startTour(); }, 1800);
ui.toast('点击部件查看详情 · X 液路 · E 全拆解 · T 白模', 3200);

// QA / 调试句柄
window.__MACHINE = machine;
window.__THREE = THREE;
window.__SCENE = scene;
window.__FLOWTUBES = flowTubes;
window.__FLOW = flow;
window.__STATE = state;
window.__VIEW = (px, py, pz, tx = 0, ty = 150, tz = 0) => {
  camera.position.set(px, py, pz);
  controls.target.set(tx, ty, tz);
  state.camAnim = null;
};
window.__LABELS = { get anchors() { return Object.fromEntries([...asmAnchors.entries()].map(([k, v]) => [k, v.toArray()])); }, project: projectAnchor, camera: () => camera.position.toArray() };
