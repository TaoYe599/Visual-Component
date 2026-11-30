import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GUIDE_STEPS, MODEL_META, PART_DEFS, PART_BY_ID } from './data.js';
import { buildWatch } from './model.js';
import { movementStateAt, validateMovementModel } from './movement.js';
import { createMaterials } from './theme.js';
import { createEnvironment } from './environment.js';
import { createEffects } from './effects.js';
import { createUI } from './ui.js';

document.documentElement.lang = 'zh-CN';
document.title = 'AUREL AW–01 · 机械机芯拆解图谱';
const favicon = document.createElement('link');
favicon.rel = 'icon';
favicon.href = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"%3E%3Crect width="64" height="64" rx="16" fill="%23070f16"/%3E%3Ccircle cx="32" cy="32" r="21" fill="none" stroke="%2379e8dc" stroke-width="2"/%3E%3Ctext x="32" y="42" text-anchor="middle" font-family="Georgia" font-size="28" fill="%23d6b66f"%3EA%3C/text%3E%3C/svg%3E';
document.head.appendChild(favicon);

const app = document.getElementById('app');
const canvas = document.createElement('canvas');
canvas.id = 'gl';
canvas.setAttribute('aria-label', '机械腕表三维拆解视图，可拖拽旋转、滚轮缩放、点击部件');
app.prepend(canvas);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.info.autoReset = false;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 650);
camera.position.set(30, 44, 48);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 3.0, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.minDistance = 11;
controls.maxDistance = 230;
controls.minPolarAngle = 0.06;
controls.maxPolarAngle = Math.PI * 0.92;
controls.enablePan = true;
controls.screenSpacePanning = true;
controls.autoRotateSpeed = 0.62;
controls.update();

const theme = createMaterials();
const watch = buildWatch(theme);
scene.add(watch.root);
const environment = createEnvironment({ scene, renderer });
const effects = createEffects({ renderer, scene, camera });

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const XRAY_PARTS = new Set(['sapphire', 'crystal-gasket', 'dial-plate', 'chapter-ring', 'hour-markers', 'minute-track', 'hour-hand', 'minute-hand', 'second-hand', 'date-disc', 'date-window']);

const state = {
  themeK: 0,
  themeTarget: 0,
  labels: true,
  xray: false,
  explodeTarget: 0.66,
  focusMode: false,
  selectedId: window.innerWidth > 900 ? 'balance-wheel' : null,
  hoveredId: null,
  playing: !reducedMotion,
  autoRotate: false,
  view: 'movement',
  guideIndex: 2,
  touring: false,
  tourTimer: 0,
  movementTime: 0,
  camAnim: null,
  partOverrides: new Map(),
  ready: false,
};

const ui = createUI({
  parts: PART_DEFS,
  stats: watch.stats,
  meta: MODEL_META,
  on: {
    select: (id, focus) => selectPart(id, focus, true),
    explode: (value) => setGlobalExplode(value, true),
    view: (view) => setView(view),
    guideStep: (index) => setGuideStep(index, false),
    action: handleAction,
  },
});

setGlobalExplode(state.explodeTarget, true);
ui.setFocusMode(false);
ui.setTheme(false);
ui.setLabels(true);
ui.setXray(false);
ui.setPlaying(state.playing);
ui.setAutoRotate(false);
ui.setView('movement');
ui.setGuideStep(state.guideIndex, false);
if (state.selectedId) {
  ui.selectPart(state.selectedId, false);
  effects.setSelected(watch.parts.get(state.selectedId).group);
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const pointerDown = { x: 0, y: 0, time: 0 };
const projected = new THREE.Vector3();
const worldAnchor = new THREE.Vector3();
const cameraDirection = new THREE.Vector3();
let lastHoverAt = 0;
let frameCount = 0;
let lastFrame = performance.now();

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

function easeInOut(value) {
  return value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2;
}

function moveCamera(position, target, duration = 1.45) {
  state.camAnim = {
    fromPosition: camera.position.clone(),
    fromTarget: controls.target.clone(),
    toPosition: new THREE.Vector3(...position),
    toTarget: new THREE.Vector3(...target),
    elapsed: 0,
    duration: reducedMotion ? 0.01 : duration,
  };
}

function focusPart(id) {
  const part = watch.parts.get(id);
  if (!part) return;
  part.group.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(part.group);
  if (box.isEmpty()) return;
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  cameraDirection.copy(camera.position).sub(controls.target).normalize();
  if (cameraDirection.lengthSq() < 0.1) cameraDirection.set(0.6, 0.7, 0.6);
  const distance = THREE.MathUtils.clamp(sphere.radius * 6.2 + 4, 14, 86);
  const position = sphere.center.clone().addScaledVector(cameraDirection, distance);
  position.y += sphere.radius * 0.32;
  moveCamera(position.toArray(), sphere.center.toArray(), 1.25);
}

function targetForPart(id) {
  if (state.partOverrides.has(id)) return state.partOverrides.get(id);
  return state.explodeTarget;
}

function setGlobalExplode(value, clearOverrides = false) {
  const previous = state.explodeTarget;
  state.explodeTarget = clamp01(value);
  if (state.view !== 'back' && (previous < 0.28) !== (state.explodeTarget < 0.28)) {
    if (state.explodeTarget < 0.28) {
      state.view = 'front';
      ui.setView('front');
      environment.setBackView(false);
      moveCamera([34, 50, 64], [0, 0, 0], 1.35);
    } else if (state.view === 'front') {
      state.view = 'movement';
      ui.setView('movement');
      environment.setBackView(false);
      moveCamera([30, 44, 48], [0, 3.0, 0], 1.35);
    }
  }
  if (clearOverrides) state.partOverrides.clear();
  ui.setExplode(state.explodeTarget);
  const percent = Math.round(state.explodeTarget * 100);
  ui.refs.explodeRange.style.background = `linear-gradient(90deg, var(--accent) 0 ${percent}%, var(--line-strong) ${percent}% 100%)`;
  if (state.selectedId) ui.setPartExploded(state.selectedId, targetForPart(state.selectedId) > 0.55);
}

function togglePart(id) {
  const part = watch.parts.get(id);
  if (!part) return;
  const current = targetForPart(id);
  const next = current > 0.55 ? 0 : 1;
  state.partOverrides.set(id, next);
  const internal = ['winding', 'gear', 'regulation', 'auto', 'structure'].includes(part.def.assembly);
  if (next === 1 && internal && state.explodeTarget < 0.68) setGlobalExplode(0.68, false);
  ui.setPartExploded(id, next === 1);
  ui.toast(next ? `已展开：${part.def.cn}` : `已收回：${part.def.cn}`);
}

function selectPart(id, focus = true, toggle = true) {
  if (id && !watch.parts.has(id)) return;
  state.selectedId = id;
  ui.selectPart(id, true);
  effects.setSelected(id ? watch.parts.get(id).group : null);
  if (!id) return;
  if (state.xray && (watch.parts.get(id).def.assembly === 'dial' || ['sapphire', 'crystal-gasket'].includes(id))) {
    state.xray = false;
    ui.setXray(false);
  }
  if (toggle) togglePart(id);
  if (focus) focusPart(id);
}

function clearSelection() {
  state.selectedId = null;
  ui.selectPart(null);
  effects.setSelected(null);
}

function toggleExplode() {
  const opening = state.explodeTarget <= 0.55;
  setGlobalExplode(opening ? 1 : 0, true);
  if (opening) {
    state.view = 'movement';
    ui.setView('movement');
    environment.setBackView(false);
    moveCamera([40, 50, 62], [0, 4.5, 0], 1.6);
    ui.toast('全拆解：按装配层级展开，可逐颗选择螺丝');
  } else {
    state.view = 'front';
    state.xray = false;
    ui.setXray(false);
    ui.setView('front');
    environment.setBackView(false);
    moveCamera([34, 50, 64], [0, 0, 0], 1.5);
    ui.toast('合拢：恢复完整装配视图');
  }
}

function resetView() {
  state.touring = false;
  state.autoRotate = false;
  state.xray = false;
  ui.setXray(false);
  state.guideIndex = 2;
  setGlobalExplode(0.66, true);
  environment.setBackView(false);
  ui.setAutoRotate(false);
  state.view = 'movement';
  ui.setView('movement');
  ui.setGuideStep(state.guideIndex, false);
  moveCamera([30, 44, 48], [0, 3.0, 0], 1.4);
  ui.toast('视角与拆解进度已复位');
}

function setView(view) {
  state.view = view;
  state.touring = false;
  ui.setTourPlaying(false);
  ui.setView(view);
  if (view === 'front') {
    state.xray = false;
    ui.setXray(false);
    setGlobalExplode(0, true);
    environment.setBackView(false);
    moveCamera([34, 50, 64], [0, 0, 0], 1.4);
  } else if (view === 'back') {
    setGlobalExplode(0.18, true);
    environment.setBackView(true);
    moveCamera([34, -54, 48], [0, -1.5, 0], 1.5);
  } else {
    setGlobalExplode(0.72, true);
    environment.setBackView(false);
    moveCamera([26, 40, 38], [0, 2.8, 0], 1.45);
  }
}

function setGuideStep(index, touring = false) {
  state.guideIndex = (index + GUIDE_STEPS.length) % GUIDE_STEPS.length;
  state.touring = touring;
  state.tourTimer = 0;
  const step = GUIDE_STEPS[state.guideIndex];
  if (state.guideIndex < 2) {
    state.xray = false;
    ui.setXray(false);
  }
  setGlobalExplode(step.explode, true);
  environment.setBackView(false);
  moveCamera(step.camera, step.target, 1.55);
  state.selectedId = step.part;
  ui.selectPart(step.part, false);
  effects.setSelected(step.part ? watch.parts.get(step.part).group : null);
  ui.setGuideStep(state.guideIndex, touring);
  state.view = state.guideIndex === 0 || state.guideIndex === 1 ? 'front' : 'movement';
  ui.setView(state.view);
}

function toggleTour() {
  if (state.touring) {
    state.touring = false;
    ui.setTourPlaying(false);
    ui.toast('导览已暂停，可手动拖拽接管');
    return;
  }
  if (state.guideIndex === GUIDE_STEPS.length - 1) state.guideIndex = 0;
  state.touring = true;
  state.tourTimer = 0;
  setGuideStep(state.guideIndex, true);
  ui.toast('自动导览开始：拖拽或点击即可接管');
}

function toggleTheme(force) {
  state.themeTarget = force === undefined ? (state.themeTarget > 0.5 ? 0 : 1) : (force ? 1 : 0);
  ui.setTheme(state.themeTarget > 0.5);
  ui.toast(state.themeTarget > 0.5 ? '白模模式：浅色技术背景' : '深色模式：科技工作室背景');
}

function handleAction(name) {
  if (name === 'toggle-xray') {
    state.xray = !state.xray;
    ui.setXray(state.xray);
    if (state.xray) {
      state.view = 'movement';
      ui.setView('movement');
      environment.setBackView(false);
      if (state.explodeTarget < 0.68) setGlobalExplode(0.68, false);
      moveCamera([26, 40, 38], [0, 2.8, 0], 1.25);
      ui.toast('透视模式：表盘与表镜已隐藏，可直接观察机芯');
    } else {
      ui.toast('透视模式关闭：恢复表盘与表镜');
    }
  } else if (name === 'toggle-focus') {
    state.focusMode = !state.focusMode;
    ui.setFocusMode(state.focusMode);
    ui.toast(state.focusMode ? '专注模式：两侧面板已隐藏' : '已恢复部件清单与详情面板');
  } else if (name === 'toggle-labels') {
    state.labels = !state.labels;
    ui.setLabels(state.labels);
  } else if (name === 'toggle-theme') {
    toggleTheme();
  } else if (name === 'toggle-explode') {
    toggleExplode();
  } else if (name === 'toggle-movement') {
    state.playing = !state.playing;
    ui.setPlaying(state.playing);
    ui.toast(state.playing ? '机芯运转：轮系 / 摆轮 / 自动陀' : '机芯暂停：当前姿态保持');
  } else if (name === 'toggle-auto-rotate') {
    state.autoRotate = !state.autoRotate;
    ui.setAutoRotate(state.autoRotate);
  } else if (name === 'reset-view') {
    resetView();
  } else if (name === 'clear-selection') {
    clearSelection();
  } else if (name === 'explode-part') {
    if (state.selectedId) togglePart(state.selectedId);
  } else if (name === 'focus-part') {
    if (state.selectedId) focusPart(state.selectedId);
  } else if (name === 'guide-play') {
    toggleTour();
  } else if (name === 'guide-next') {
    setGuideStep(state.guideIndex + 1, false);
  } else if (name === 'guide-prev') {
    setGuideStep(state.guideIndex - 1, false);
  } else if (name === 'toggle-inventory') {
    if (window.innerWidth <= 900) {
      const opening = !ui.refs.inventory.classList.contains('is-open');
      ui.openInventory(opening);
    } else {
      ui.refs.search.focus();
    }
  } else if (name === 'toggle-guide') {
    if (window.innerWidth <= 900) ui.openPanel('guide');
    else ui.refs.rightRail.scrollTo({ top: ui.refs.rightRail.scrollHeight, behavior: 'smooth' });
  } else if (name === 'fullscreen') {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else app.requestFullscreen?.().catch(() => ui.toast('当前浏览器不允许全屏'));
  } else if (name === 'close-panels') {
    ui.closePanels();
  }
}

function hitTest(event) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(watch.root.children, true);
  for (const hit of hits) {
    const id = hit.object.userData.partId;
    if (id && id !== 'sapphire' && watch.parts.get(id)?.group.visible) return id;
  }
  return null;
}

canvas.addEventListener('pointerdown', (event) => {
  pointerDown.x = event.clientX;
  pointerDown.y = event.clientY;
  pointerDown.time = performance.now();
});

canvas.addEventListener('pointerup', (event) => {
  const distance = Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y);
  if (distance > 6 || performance.now() - pointerDown.time > 650) return;
  const id = hitTest(event);
  selectPart(id, true, true);
});

canvas.addEventListener('pointermove', (event) => {
  if (event.pointerType === 'touch' || event.buttons) return;
  const now = performance.now();
  if (now - lastHoverAt < 55) return;
  lastHoverAt = now;
  const id = hitTest(event);
  if (id === state.hoveredId) return;
  state.hoveredId = id;
  ui.hoverPart(id);
  effects.setHovered(id ? watch.parts.get(id).group : null);
  canvas.style.cursor = id ? 'pointer' : 'grab';
});

canvas.addEventListener('pointerleave', () => {
  state.hoveredId = null;
  ui.hoverPart(null);
  effects.setHovered(null);
  canvas.style.cursor = 'grab';
});

canvas.addEventListener('dblclick', () => resetView());
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  state.playing = false;
  ui.setPlaying(false);
  ui.toast('WebGL 上下文暂时丢失，正在等待浏览器恢复', 5000);
});
canvas.addEventListener('webglcontextrestored', () => {
  ui.toast('WebGL 已恢复，可继续操作');
});
controls.addEventListener('start', () => {
  state.camAnim = null;
  if (state.touring) {
    state.touring = false;
    ui.setTourPlaying(false);
  }
  state.autoRotate = false;
  ui.setAutoRotate(false);
});

window.addEventListener('keydown', (event) => {
  const target = event.target;
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || ui.refs.info.open) return;
  if (event.code === 'Space') {
    event.preventDefault();
    handleAction('toggle-movement');
  } else if (event.key.toLowerCase() === 'e') {
    toggleExplode();
  } else if (event.key.toLowerCase() === 't') {
    toggleTheme();
  } else if (event.key.toLowerCase() === 'l') {
    handleAction('toggle-labels');
  } else if (event.key.toLowerCase() === 'x') {
    handleAction('toggle-xray');
  } else if (event.key.toLowerCase() === 'r') {
    resetView();
  } else if (event.key === 'Escape') {
    ui.closePanels();
    clearSelection();
  } else if (/^[1-6]$/.test(event.key)) {
    setGuideStep(Number(event.key) - 1, false);
  }
});

function updatePresentation() {
  const showBracelet = state.view === 'front' || (state.view === 'movement' && state.explodeTarget < 0.28);
  watch.parts.get('bracelet-front').group.visible = showBracelet;
  watch.parts.get('bracelet-back').group.visible = showBracelet;
  for (const id of XRAY_PARTS) watch.parts.get(id).group.visible = !state.xray;
}

function updateExplode(delta) {
  for (const part of watch.parts.values()) {
    const target = targetForPart(part.def.id);
    const speed = 4.4 - Math.min(part.def.tier, 4) * 0.28;
    const value = THREE.MathUtils.damp(part.group.userData.explodeValue, target, speed, delta);
    part.group.userData.explodeValue = value;
    part.group.position.copy(part.group.userData.basePosition).addScaledVector(part.group.userData.explodeVector, value);
    part.group.position.y += Math.sin(value * Math.PI) * 0.22;
  }
}

function updateCamera(delta) {
  if (state.camAnim) {
    const animation = state.camAnim;
    animation.elapsed += delta;
    const t = easeInOut(clamp01(animation.elapsed / animation.duration));
    camera.position.lerpVectors(animation.fromPosition, animation.toPosition, t);
    controls.target.lerpVectors(animation.fromTarget, animation.toTarget, t);
    if (t >= 1) state.camAnim = null;
  }
  controls.autoRotate = state.autoRotate && !state.camAnim;
  controls.update(delta);
}

const LABEL_SETS = {
  assembled: new Set(['dial-plate', 'crown']),
  movement: new Set(['balance-wheel', 'barrel', 'rotor', 'center-wheel', 'escape-wheel']),
  full: new Set(['sapphire', 'dial-plate', 'rotor', 'barrel', 'center-wheel', 'balance-wheel', 'case-back']),
  back: new Set(['case-back', 'mainplate', 'balance-wheel', 'rotor']),
};
const LEFT_LABEL_IDS = new Set(['dial-plate', 'sapphire', 'barrel', 'case-back', 'mainplate']);

function updateLabels() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const mobile = width <= 900;
  const focus = app.classList.contains('focus-mode');
  const activeLabels = state.view === 'back' ? LABEL_SETS.back
    : state.view === 'front' || state.explodeTarget < 0.28 ? LABEL_SETS.assembled
      : state.explodeTarget > 0.84 ? LABEL_SETS.full : LABEL_SETS.movement;
  const entries = [];
  for (const [id, element] of ui.refs.labels) {
    const part = watch.parts.get(id);
    if (!part) continue;
    part.group.getWorldPosition(worldAnchor);
    projected.copy(worldAnchor).project(camera);
    const visible = activeLabels.has(id) && projected.z > -1 && projected.z < 1 && (!mobile || state.selectedId === id);
    if (!visible) {
      element.style.opacity = '0';
      element.style.pointerEvents = 'none';
      const line = element._leaderLine;
      const dot = element._leaderDot;
      if (line) line.style.display = 'none';
      if (dot) dot.style.display = 'none';
      continue;
    }
    const x = (projected.x * 0.5 + 0.5) * width;
    const y = (-projected.y * 0.5 + 0.5) * height;
    const side = LEFT_LABEL_IDS.has(id) ? 'left' : 'right';
    entries.push({ id, element, x, y, side });
  }

  for (const side of ['left', 'right']) {
    const sideEntries = entries.filter((entry) => entry.side === side).sort((a, b) => a.y - b.y);
    const top = mobile ? 128 : 146;
    const bottom = height - (mobile ? 190 : 132);
    const spacing = mobile ? 44 : 47;
    let cursor = top;
    for (const entry of sideEntries) {
      entry.labelY = Math.max(entry.y, cursor);
      cursor = entry.labelY + spacing;
    }
    if (sideEntries.length && cursor - spacing > bottom) {
      const shift = cursor - spacing - bottom;
      sideEntries.forEach((entry) => { entry.labelY -= shift; });
    }
    if (sideEntries.length && sideEntries[0].labelY < top) {
      const shift = top - sideEntries[0].labelY;
      sideEntries.forEach((entry) => { entry.labelY += shift; });
    }
  }

  for (const entry of entries) {
    const { element, x, y, side } = entry;
    const labelWidth = mobile ? 145 : 168;
    const leftBoundary = mobile ? 18 : focus ? 28 : 314;
    const rightBoundary = mobile ? width - 18 : focus ? width - 28 : width - 314;
    let labelX = side === 'left' ? x - 22 : x + 22;
    if (side === 'left') labelX = Math.max(labelX, leftBoundary + labelWidth);
    else labelX = Math.min(labelX, rightBoundary - labelWidth);
    element.classList.toggle('is-left', side === 'left');
    element.classList.toggle('is-right', side === 'right');
    element.style.left = `${labelX}px`;
    element.style.top = `${entry.labelY}px`;
    element.style.opacity = '1';
    element.style.pointerEvents = 'auto';
    if (!element._leaderLine) {
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('r', '2.2');
      ui.refs.leaderLines.append(line, dot);
      element._leaderLine = line;
      element._leaderDot = dot;
    }
    element._leaderLine.style.display = '';
    element._leaderDot.style.display = '';
    element._leaderLine.setAttribute('x1', x.toFixed(1));
    element._leaderLine.setAttribute('y1', y.toFixed(1));
    element._leaderLine.setAttribute('x2', labelX.toFixed(1));
    element._leaderLine.setAttribute('y2', entry.labelY.toFixed(1));
    element._leaderDot.setAttribute('cx', x.toFixed(1));
    element._leaderDot.setAttribute('cy', y.toFixed(1));
  }
}

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, width <= 700 ? 1.35 : 1.65);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  effects.resize(width, height, pixelRatio);
  if (width > 900) ui.closePanels();
}

window.addEventListener('resize', resize);
resize();

function animate(now) {
  requestAnimationFrame(animate);
  const delta = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now;
  if (state.playing) state.movementTime += delta;
  watch.animateMovement(state.movementTime);
  updatePresentation();
  updateExplode(delta);
  updateCamera(delta);
  state.themeK = THREE.MathUtils.damp(state.themeK, state.themeTarget, 5.2, delta);
  theme.setTheme(state.themeK);
  environment.setTheme(state.themeK);
  effects.setTheme(state.themeK);
  environment.update(now / 1000);
  if (state.touring) {
    state.tourTimer += delta;
    if (state.tourTimer > 6.2) {
      if (state.guideIndex >= GUIDE_STEPS.length - 1) {
        state.touring = false;
        ui.setTourPlaying(false);
        ui.toast('导览完成：现在可以自由探索每个部件');
      } else {
        setGuideStep(state.guideIndex + 1, true);
      }
    }
  }
  watch.root.updateMatrixWorld(true);
  updateLabels();
  renderer.info.reset();
  effects.render();
  frameCount++;
  if (!state.ready && frameCount >= 3) {
    state.ready = true;
    ui.setReady();
    window.__WATCH_READY__ = true;
  }
}

function renderAt(time) {
  state.movementTime = Number.isFinite(time) ? time : 0;
  const frame = watch.animateMovement(state.movementTime);
  updatePresentation();
  for (const part of watch.parts.values()) {
    const target = targetForPart(part.def.id);
    part.group.userData.explodeValue = target;
    part.group.position.copy(part.group.userData.basePosition).addScaledVector(part.group.userData.explodeVector, target);
    part.group.position.y += Math.sin(target * Math.PI) * 0.22;
  }
  watch.root.updateMatrixWorld(true);
  controls.update();
  updateLabels();
  renderer.info.reset();
  effects.render();
  return frame;
}

function partScreenPosition(id) {
  const part = watch.parts.get(id);
  if (!part) return null;
  part.group.getWorldPosition(worldAnchor);
  projected.copy(worldAnchor).project(camera);
  return {
    x: (projected.x * 0.5 + 0.5) * window.innerWidth,
    y: (-projected.y * 0.5 + 0.5) * window.innerHeight,
    visible: projected.z > -1 && projected.z < 1,
  };
}

window.__WATCH__ = {
  ready: true,
  meta: MODEL_META,
  stats: watch.stats,
  camera,
  controls,
  scene,
  renderer,
  watch,
  selectPart: (id, focus = true) => selectPart(id, focus, true),
  clearSelection,
  setExplode: (value) => setGlobalExplode(value, true),
  setTheme: (light) => toggleTheme(light),
  setView,
  setGuideStep: (index) => setGuideStep(index, false),
  toggleMovement: () => handleAction('toggle-movement'),
  toggleXray: () => handleAction('toggle-xray'),
  toggleFocus: () => handleAction('toggle-focus'),
  resetView,
  renderAt,
  getMovementState: () => movementStateAt(state.movementTime),
  modelAudit: () => validateMovementModel(),
  partScreenPosition,
  getPartState: (id) => {
    const part = watch.parts.get(id);
    if (!part) return null;
    return {
      target: targetForPart(id),
      value: part.group.userData.explodeValue,
      position: part.group.position.toArray(),
      base: part.group.userData.basePosition.toArray(),
      explode: part.group.userData.explodeVector.toArray(),
    };
  },
  getState: () => ({
    theme: state.themeTarget > 0.5 ? 'light' : 'dark',
    themeK: state.themeK,
    explode: state.explodeTarget,
    selectedId: state.selectedId,
    hoveredId: state.hoveredId,
    playing: state.playing,
    autoRotate: state.autoRotate,
    view: state.view,
    guideIndex: state.guideIndex,
    touring: state.touring,
    labels: state.labels,
    xray: state.xray,
    focusMode: state.focusMode,
    reducedMotion,
    movementTime: state.movementTime,
    ready: state.ready,
  }),
  rendererInfo: () => ({
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
  }),
};

requestAnimationFrame(animate);
