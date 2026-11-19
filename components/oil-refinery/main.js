import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createMaterials, MEDIUM } from './theme.js';
import { buildPlant } from './model.js';
import { createEnvironment } from './environment.js';
import { createEffects } from './effects.js';
import { createPlantModel } from './flow.js';
import { createAudioEngine } from './audio.js';
import { createTour } from './tour.js';
import { createUI } from './ui.js';

document.documentElement.lang = 'zh-CN';
document.title = '石油炼化全流程 · 互动拆解 / REFINERY';

const V3 = THREE.Vector3;
const clamp01 = (x) => Math.min(1, Math.max(0, x));

/* ------------------------------------------------------------------ */
/* 场景                                                                 */
/* ------------------------------------------------------------------ */

const app = document.getElementById('app');
const canvas = document.createElement('canvas');
canvas.id = 'gl';
app.appendChild(canvas);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 9000);
camera.position.set(380, 250, 640);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 32, 20);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 18;
controls.maxDistance = 2300;
controls.maxPolarAngle = Math.PI * 0.52;
controls.autoRotateSpeed = 0.5;

const theme = createMaterials();
const plant = buildPlant(theme);
scene.add(plant.root);

const env = createEnvironment({ scene, renderer });
const effects = createEffects({ renderer, scene, camera });

/* ------------------------------------------------------------------ */
/* 状态                                                                 */
/* ------------------------------------------------------------------ */

const flow = createPlantModel();
const audio = createAudioEngine();
const state = {
  themeK: 0, themeTarget: 0,        // 0 黄昏 / 1 日景
  labels: true,
  explodeAll: false,
  explodedUnits: new Set(),
  selectedId: null,
  hoveredId: null,
  camAnim: null,
  autoRotate: false,
  lastInput: 0,
  flowMode: false,
  ghostK: 0,
  ghostMode: '',                    // '' | 'all' | 'unit'
};

const byId = plant.byId;
const partsByZone = new Map();
for (const p of plant.parts) {
  if (!partsByZone.has(p.def.zone)) partsByZone.set(p.def.zone, []);
  partsByZone.get(p.def.zone).push(p);
}

/* ------------------------------------------------------------------ */
/* UI                                                                   */
/* ------------------------------------------------------------------ */

const ui = createUI(app, {
  onSelect: (id, focus) => { audio.click(1400); selectUnit(id, focus); },
  onHover: (id) => { state.hoveredId = id; },
  onFocus: (zoneId) => { const z = plant.zones.find((x) => x.id === zoneId); if (z) focusZone(z); },
  onExplodeUnit: (id) => toggleUnit(id),
  onExplodeAll: (on) => { state.explodeAll = on; ui.toast(on ? '全厂拆解：各单元内部结构展开' : '合拢：恢复装配位'); },
  onTheme: () => toggleTheme(),
  onLabels: (on) => { state.labels = on; ui.setLabelsBtn(on); },
  onReset: () => { audio.click(1200); resetView(); },
  onAutoRotate: () => { state.autoRotate = !state.autoRotate; ui.setRotateBtn(state.autoRotate); return state.autoRotate; },
  onFlow: () => toggleFlowMode(),
  onSound: () => ui.setSoundBtn(audio.toggleMute()),
  onVolume: (v) => audio.setVolume(v),
  onPower: () => {
    if (flow.running) { flow.shutdown(); ui.toast('全厂停车：流线切断，火炬保留长明灯'); }
    else { flow.startup(); ui.toast('开车序列启动：原油 → 脱盐 → 蒸馏 → 下游装置逐级建立流量', 3200); }
    ui.setRunBtn(flow.running);
  },
  onSequence: (key) => { tour.stopTour(); tour.startSequence(key); },
  onPlayPause: () => tour.togglePause(),
  onSeek: (frac) => tour.seekSequence(frac),
  onSpeed: (v) => { tour.speed = v; },
  onTourToggle: () => {
    if (tour.touring) { tour.stopTour(); ui.toast('已接管 — 点「重新演示」恢复导览'); }
    else { resetView(); tour.startTour(); }
  },
});
ui.buildList(plant.parts, plant.zones);
ui.buildLabels(plant.zones);

/* ------------------------------------------------------------------ */
/* 巡览                                                                 */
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
    if (name === 'sel') selectUnit(v, true);
    else if (name === 'desel') selectUnit(null);
    else if (name === 'info') ui.showInfoCard(v);
    else if (name === 'flowOn') toggleFlowMode(true);
    else if (name === 'flowOff') toggleFlowMode(false);
    else if (name === 'explodeUnit') toggleUnit(v);
    else if (name === 'prime') flow.prime();
    else if (name === 'startup') flow.startup();
  },
  flow: () => lastSim,
  onPhase: (info) => ui.setSeqInfo(info),
});
tour.on('tour', (on) => ui.setTour(on));

/* ------------------------------------------------------------------ */
/* 流程模式：全厂设备幽灵化 + 发光脉冲管路                                */
/* ------------------------------------------------------------------ */

const ghostMat = new THREE.MeshStandardMaterial({
  color: '#aebfc7', metalness: 0.08, roughness: 0.55, transparent: true, opacity: 0.1, depthWrite: false,
});
// 收集所有单元 mesh（幽灵化/材质交换用）
const allUnitObjs = [];
for (const p of plant.parts) {
  p.group.traverse((o) => {
    if (o.isMesh) allUnitObjs.push(o);
  });
}
// 拆解壳体类（选中单元自动透视的对象）
let ghostApplied = false;
function applyGhostMeshes(k) {
  const on = k > 0.02;
  ghostMat.opacity = 0.12 * Math.min(1, k * 1.4);
  ghostMat.depthWrite = k < 0.5;
  if (on === ghostApplied) return;
  ghostApplied = on;
  for (const o of allUnitObjs) {
    if (on && !o.userData.origMat) {
      o.userData.origMat = o.material;
      o.material = ghostMat;
    } else if (!on && o.userData.origMat) {
      o.material = o.userData.origMat;
      delete o.userData.origMat;
    }
  }
}

function toggleFlowMode(force) {
  const want = force !== undefined ? force : !state.flowMode;
  if (want === state.flowMode) return;
  state.flowMode = want;
  ui.setFlowBtn(state.flowMode);
  audio.click(1900);
  ui.toast(state.flowMode ? '流程模式：设备透视 + 介质流线（颜色见左下图例）' : '流程模式关闭');
}

function toggleTheme() {
  state.themeTarget = state.themeTarget > 0.5 ? 0 : 1;
  const day = state.themeTarget > 0.5;
  document.documentElement.dataset.theme = day ? 'light' : 'dark';
  ui.setThemeBtn(day);
  ui.toast(day ? '日景工程图模式' : '黄昏实景模式');
}
ui.setThemeBtn(false);

/* ------------------------------------------------------------------ */
/* 选择 / 聚焦 / 拆解                                                    */
/* ------------------------------------------------------------------ */

function selectUnit(id, focus = false) {
  state.selectedId = id;
  ui.highlightRow(id);
  if (!id) { ui.hideDetail(); return; }
  const part = byId[id];
  if (!part) return;
  const zone = plant.zones.find((z) => z.id === part.def.zone);
  ui.showDetail(part, zone);
  if (focus) focusOn(part);
}

function focusOn(part) {
  const box = new THREE.Box3().setFromObject(part.group);
  const center = box.getCenter(new V3());
  const size = box.getSize(new V3()).length() * 0.5;
  const radius = Math.max(14, size);
  const dir = camera.position.clone().sub(controls.target).normalize();
  if (dir.lengthSq() < 0.01) dir.set(0.6, 0.4, 0.9).normalize();
  const dist = radius / Math.tan((camera.fov * Math.PI) / 360) * 1.3;
  state.camAnim = {
    t: 0, dur: 0.9,
    fromT: controls.target.clone(), toT: center,
    fromP: camera.position.clone(), toP: center.clone().add(dir.multiplyScalar(dist)),
  };
}

function focusZone(zone) {
  const [x, y, z] = zone.anchor;
  const dir = camera.position.clone().sub(controls.target).normalize();
  if (dir.lengthSq() < 0.01) dir.set(0.5, 0.35, 0.8).normalize();
  const dist = 130;
  state.camAnim = {
    t: 0, dur: 1.2,
    fromT: controls.target.clone(), toT: new V3(x, Math.max(10, y * 0.55), z),
    fromP: camera.position.clone(), toP: new V3(x, y + 40, z).add(dir.multiplyScalar(dist)),
  };
}

function toggleUnit(id) {
  const on = !state.explodedUnits.has(id);
  if (on) state.explodedUnits.add(id);
  else state.explodedUnits.delete(id);
  const part = byId[id];
  if (!part) return;
  audio.click(900);
  ui.toast(`${on ? '拆解' : '收回'}：${part.def.cn} — 内部结构展开`);
  if (state.selectedId === id) ui.showDetail(part, plant.zones.find((z) => z.id === part.def.zone));
}

function resetView() {
  state.camAnim = {
    t: 0, dur: 1.0,
    fromT: controls.target.clone(), toT: new V3(0, 32, 20),
    fromP: camera.position.clone(), toP: new V3(380, 250, 640),
  };
  state.selectedId = null;
  ui.hideDetail();
  ui.highlightRow(null);
}

/* ------------------------------------------------------------------ */
/* 拆解插值                                                              */
/* ------------------------------------------------------------------ */

function updateExplode(dt) {
  for (const p of plant.parts) {
    let target = state.explodeAll || state.explodedUnits.has(p.id) ? 1 : 0;
    const k = 1 - Math.exp(-dt / 0.5);
    p.exploded += (target - p.exploded) * k;
    if (Math.abs(target - p.exploded) < 0.001) p.exploded = target;
    for (const o of p.exMeshes) {
      const ex = o.userData.ex;
      const base = o.userData.basePos;
      o.position.set(base.x + ex[0] * p.exploded, base.y + ex[1] * p.exploded, base.z + ex[2] * p.exploded);
    }
  }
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
  selectUnit(hit);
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
  const targets = plant.parts.filter((p) => state.selectedId !== p.id).map((p) => p.group);
  const hits = raycaster.intersectObjects(targets, true);
  return hits.length ? hits[0].object.userData.partId : null;
}

/* ------------------------------------------------------------------ */
/* 流动脉冲管（shader，流程模式下叠加于静态管道之上）                     */
/* ------------------------------------------------------------------ */

function makeFlowTube(pts, colorHex, radius) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p)), false, 'catmullrom', 0.05);
  const len = curve.getLength();
  const seg = Math.round(Math.min(260, Math.max(24, len * 1.6)));
  const geoT = new THREE.TubeGeometry(curve, seg, radius, 8, false);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.NormalBlending,
    uniforms: { uColor: { value: new THREE.Color(colorHex) }, uT: { value: Math.random() }, uOp: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uColor; uniform float uT; uniform float uOp; varying vec2 vUv;
      void main(){
        float p = fract(vUv.x * 5.0 - uT);
        float pulse = smoothstep(0.0, 0.12, p) * (1.0 - smoothstep(0.12, 0.28, p));
        vec3 col = uColor * (0.72 + pulse * 0.5) + vec3(pulse * 0.22);
        gl_FragColor = vec4(col, (0.45 + pulse * 0.5) * uOp);
      }`,
  });
  const mesh = new THREE.Mesh(geoT, mat);
  mesh.visible = false;
  mesh.frustumCulled = false;
  mesh.renderOrder = 900;
  scene.add(mesh);
  return { mesh, mat, speed: 0.16, streamId: '' };
}

const flowTubes = [];
for (const s of plant.streams) {
  const t = makeFlowTube(s.pts, MEDIUM[s.med].flow, s.r + 0.16);
  t.streamId = s.id;
  flowTubes.push(t);
}

/* ------------------------------------------------------------------ */
/* 粒子：火炬烟 / 火炬点光                                               */
/* ------------------------------------------------------------------ */

function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx2 = c.getContext('2d');
  const g2 = ctx2.createRadialGradient(32, 32, 2, 32, 32, 30);
  g2.addColorStop(0, 'rgba(255,255,255,1)');
  g2.addColorStop(0.4, 'rgba(255,255,255,0.55)');
  g2.addColorStop(1, 'rgba(255,255,255,0)');
  ctx2.fillStyle = g2;
  ctx2.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const DOT = dotTexture();

function makeParticles(count, { color, size, opacity, blending = THREE.NormalBlending, depthWrite = false }) {
  const positions = new Float32Array(count * 3);
  const geoP = new THREE.BufferGeometry();
  geoP.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    map: DOT, color: new THREE.Color(color), size, transparent: true, opacity,
    blending, depthWrite, sizeAttenuation: true,
  });
  const points = new THREE.Points(geoP, mat);
  points.frustumCulled = false;
  scene.add(points);
  const data = Array.from({ length: count }, () => ({ t: -1, speed: 1, seed: Math.random() }));
  return { points, positions, data, geo: geoP, count };
}

const smoke = makeParticles(110, { color: '#8f9498', size: 22, opacity: 0.3 });
const SMOKE_ORIGIN = [255, 72, -154];
function runSmoke(sys, dt, rate) {
  let any = false;
  for (let i = 0; i < sys.count; i++) {
    const d = sys.data[i];
    if (d.t < 0) {
      if (Math.random() < rate * dt * 2.4) { d.t = 0; d.speed = 0.5 + Math.random() * 0.5; d.seed = Math.random(); any = true; }
      continue;
    }
    d.t += d.speed * dt * 0.24;
    if (d.t >= 1) { d.t = -1; continue; }
    any = true;
    const j = i * 3;
    const age = d.t;
    sys.positions[j] = SMOKE_ORIGIN[0] + age * 90 + Math.sin(age * 6 + d.seed * 10) * 9 * age;
    sys.positions[j + 1] = SMOKE_ORIGIN[1] + age * 150;
    sys.positions[j + 2] = SMOKE_ORIGIN[2] + Math.cos(age * 5 + d.seed * 8) * 9 * age + age * 20;
  }
  sys.points.visible = any;
  if (any) sys.geo.attributes.position.needsUpdate = true;
}

// 火炬点光（黄昏火光氛围）
const flareLight = new THREE.PointLight('#ff8a3d', 0, 260, 1.6);
flareLight.position.set(255, 74, -154);
scene.add(flareLight);

/* ------------------------------------------------------------------ */
/* 火焰 mesh 引用                                                       */
/* ------------------------------------------------------------------ */

const flameMeshes = [];
{
  const flameMats = new Set();
  if (plant.dyn.flare) for (const m2 of plant.dyn.flare.userData.flameMats) flameMats.add(m2);
  for (const o of plant.dyn.furnaceFlames) flameMats.add(o.material);
  plant.root.traverse((o) => {
    if (o.isMesh && flameMats.has(o.material)) flameMeshes.push(o);
  });
}

/* ------------------------------------------------------------------ */
/* 主循环                                                               */
/* ------------------------------------------------------------------ */

const clock = new THREE.Clock();
const projectV = new V3();
let uiAccum = 0;
let uiSeqWasRunning = false;
let cursorHidden = true;

function projectAnchor(id) {
  const zone = plant.zones.find((z) => z.id === id);
  if (!zone) return null;
  projectV.set(zone.anchor[0], zone.anchor[1], zone.anchor[2]);
  projectV.project(camera);
  if (projectV.z > 1) return null;
  return {
    x: (projectV.x * 0.5 + 0.5) * innerWidth,
    y: (-projectV.y * 0.5 + 0.5) * innerHeight,
    behind: false,
  };
}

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
    theme.applyTheme(state.themeK);
    env.applyTheme(state.themeK);
    effects.applyTheme(state.themeK);
  }

  /* 工艺模拟 */
  const s = flow.update(dt);
  lastSim = s;
  audio.update(s);

  /* 巡览推进 + 虚拟光标 */
  const seqInfo = tour.update(dt);
  if (seqInfo || uiSeqWasRunning) ui.setSeqInfo(seqInfo);
  uiSeqWasRunning = !!seqInfo;
  if (tour.touring) {
    if (cursorTarget) {
      cursorPos.x += (cursorTarget.x - cursorPos.x) * Math.min(1, dt * 9);
      cursorPos.y += (cursorTarget.y - cursorPos.y) * Math.min(1, dt * 9);
      ui.setCursor(cursorPos.x, cursorPos.y, false);
    }
    cursorHidden = false;
  } else if (cursorHidden !== true) {
    ui.setCursor(-100, -100, false);
    cursorHidden = true;
  }
  uiAccum += dt;
  if (uiAccum > 0.16) {
    uiAccum = 0;
    ui.updateSim(s);
    ui.setRunBtn(flow.running);
  }

  /* 流动脉冲 */
  const ghostTarget = state.flowMode ? 1 : 0;
  if (Math.abs(state.ghostK - ghostTarget) > 0.001) {
    state.ghostK += (ghostTarget - state.ghostK) * (1 - Math.exp(-dt / 0.3));
    if (Math.abs(state.ghostK - ghostTarget) < 0.002) state.ghostK = ghostTarget;
  }
  applyGhostMeshes(state.ghostK);
  for (const t of flowTubes) {
    const u = t.mat.uniforms;
    const rate = s[t.streamId] || 0;
    u.uT.value += dt * t.speed * (0.3 + rate * 1.8);
    const targetOp = state.flowMode ? 0.85 * Math.max(0.25, rate) : 0;
    u.uOp.value += (targetOp - u.uOp.value) * (1 - Math.exp(-dt / 0.35));
    t.mesh.visible = u.uOp.value > 0.02;
  }

  /* 火焰 / 灼热 / 硫磺 / 罐液位 */
  const flick = 0.82 + 0.18 * Math.sin(s.t * 21.7) * Math.sin(s.t * 13.1);
  for (const o of flameMeshes) {
    o.material.emissiveIntensity = (1.6 + 1.6 * flick) * (s.run ? 1 : 0.06);
    o.scale.y = 0.9 + 0.25 * flick;
  }
  for (const m2 of plant.dyn.regenGlows) m2.emissiveIntensity = 0.5 + 2.4 * (s.regenGlow || 0) * flick;
  if (plant.dyn.sulfurMat) plant.dyn.sulfurMat.emissiveIntensity = 0.22 + 0.12 * Math.sin(s.t * 0.7);
  for (const lr of plant.dyn.tankRoofs) lr.roof.position.y = lr.base * s.crudeLevel;
  flareLight.intensity = (s.flare || 0) * 900 * flick * (state.themeK > 0.5 ? 0.4 : 1);

  /* 烟 */
  runSmoke(smoke, dt, (s.flare || 0) * (state.themeK > 0.5 ? 0.4 : 1));

  /* 拆解 */
  updateExplode(dt);

  /* 悬停 / 选中描边 */
  const hoverPart = state.hoveredId && byId[state.hoveredId];
  const selPart = state.selectedId && byId[state.selectedId];
  effects.setHover([hoverPart?.group || selPart?.group].filter(Boolean));

  /* 标注 */
  ui.updateLabels(projectAnchor, state.labels && !document.hidden);

  effects.composer.render();
}

/* ------------------------------------------------------------------ */
/* 自适应                                                               */
/* ------------------------------------------------------------------ */

function resize() {
  const w = innerWidth, h = innerHeight;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const pr = Math.min(devicePixelRatio || 1, coarse ? 1.3 : 1.35);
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
    ui.toast(state.explodeAll ? '全厂拆解：各单元内部结构展开' : '合拢：恢复装配位');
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
    selectUnit(null);
  } else if (k === 'x') {
    toggleFlowMode();
  } else if (k === 'm') {
    ui.setSoundBtn(audio.toggleMute());
  } else if (k === 'p') {
    if (flow.running) { flow.shutdown(); ui.toast('全厂停车'); } else { flow.startup(); ui.toast('开车序列启动'); }
    ui.setRunBtn(flow.running);
  } else if (k === ' ') {
    if (tour.touring) tour.stopTour();
    else tour.togglePause() || tour.startSequence('overview');
  } else if (/^[1-9]$/.test(k) || k === '0') {
    const zi = (k === '0' ? 9 : +k - 1);
    const zone = plant.zones[zi];
    if (zone) { focusZone(zone); ui.toast(`${zone.index} · ${zone.cn}`); }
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
    if (tour.touring && !(e.target && e.target.closest && e.target.closest('.rf-tourchip'))) {
      tour.stopTour();
      ui.toast('已接管 · 闲置后自动恢复演示');
    }
    if (state.autoRotate) { state.autoRotate = false; ui.setRotateBtn(false); }
  }, { passive: true }));

frame();
flow.prime();               // 开场即全厂运行（黄昏运转状态）
setTimeout(() => { if (performance.now() - state.lastInput > 1200) tour.startTour(); }, 1800);
ui.setRunBtn(true);
ui.toast('点击装置查看详情与拆解 · X 流程模式 · E 全拆解 · T 日景 · P 停车/开车', 3600);

// QA / 调试句柄
window.__PLANT = plant;
window.__THREE = THREE;
window.__SCENE = scene;
window.__FLOWTUBES = flowTubes;
window.__FLOW = flow;
window.__STATE = state;
window.__TOUR = tour;
window.__SELECT = (id, focus = false) => selectUnit(id, focus);
window.__EXPLODE = (id) => toggleUnit(id);
window.__FOCUSZONE = (zoneId) => focusZone(plant.zones.find((z) => z.id === zoneId));
window.__VIEW = (px, py, pz, tx = 0, ty = 40, tz = 20) => {
  camera.position.set(px, py, pz);
  controls.target.set(tx, ty, tz);
  state.camAnim = null;
};
window.__LABELS = { project: projectAnchor, camera: () => camera.position.toArray() };
window.__INFO = () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geo: renderer.info.memory.geometries });
window.__EFFECTS = effects;
window.__ENV = env;
