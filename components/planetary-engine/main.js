import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutlinePass } from 'three/addons/postprocessing/OutlinePass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { createMaterials } from './theme.js';
import { buildEngine, getPartWorldAnchor } from './model.js';
import { buildEnvironment } from './environment.js';
import { createEffects } from './effects.js';
import { createUI } from './ui.js';
import { AudioDirector } from './audio.js';

document.documentElement.lang = 'zh-CN';
document.title = '行星发动机 · 拆解矩阵 / PE-07';

const DEFAULT_CAMERA = new THREE.Vector3(238, 151, 318);
const DEFAULT_TARGET = new THREE.Vector3(0, 78, 0);
const EXPANDED_CAMERA_DISTANCE = 610;
const EXPANDED_TARGET = new THREE.Vector3(0, 130, 0);
const FIRE_CAMERA_DISTANCE = 640;
const FIRE_TARGET = new THREE.Vector3(0, 166, 0);
const LIGHT_THEME = 1;
const DARK_THEME = 0;

const materialTheme = createMaterials();
const materials = materialTheme.materials;
const engine = buildEngine(materials);
const movableParts = engine.parts.filter((part) => !part.fixed);

const state = {
  selectedId: null,
  hoverId: null,
  theme: 'dark',
  themeTarget: DARK_THEME,
  themeCurrent: DARK_THEME,
  labels: true,
  autoRotate: false,
  sim: 'idle',
  simStart: 0,
  simClock: 0,
  allExplodedTarget: false,
  introDone: false,
  bootAt: performance.now(),
  structureInterlocked: false,
  audioEnabled: true,
  audioReady: false,
  audioVolume: 0.62,
  audioErrorNotified: false,
  audioFailed: false,
};

let ui = null;
let audio = null;
let renderer = null;
let scene = null;
let camera = null;
let controls = null;
let composer = null;
let renderPass = null;
let outlinePass = null;
let bloomPass = null;
let outputPass = null;
let environment = null;
let effects = null;
let envTarget = null;
let cameraTween = null;
let selectedGroupCache = null;
let hoverGroupCache = null;
let hoverPickTriedAt = 0;
let pointerDown = null;
let lastSimUiAt = 0;
let lastTelemetryAt = 0;
let lastFrameAt = performance.now();
let lastLabelUpdate = 0;
let lastShake = 0;
let selectedUiStates = new Map();
let audioRequestId = 0;
const ghostMaterial = new THREE.MeshStandardMaterial({
  color: '#5d9ba4',
  metalness: 0.25,
  roughness: 0.82,
  transparent: true,
  opacity: 0.095,
  depthWrite: false,
  side: THREE.DoubleSide,
});
const ghostedMeshes = [];
const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
const screenPoint = new THREE.Vector3();
const cameraBasePosition = new THREE.Vector3();
const cameraBaseQuaternion = new THREE.Quaternion();
const tempTarget = new THREE.Vector3();
const darkFog = new THREE.Color('#061014');
const lightFog = new THREE.Color('#d9d4c8');
const darkBackground = new THREE.Color('#020609');
const lightBackground = new THREE.Color('#e9e5dc');
const ignitionSteady = { ignition: false, launch: false };

ui = createUI({
  parts: engine.parts,
  engineStats: engine.stats,
  on: {
    selectPart,
    deselect,
    hoverPart,
    toggleSelectedPart,
    focusPart,
    toggleLabels,
    toggleAutoRotate,
    toggleTheme,
    fullscreen,
    toggleExplode,
    reset,
    ignite,
    launch,
    toggleAudio,
    audioVolume,
  },
});
ui.setTheme('dark');
ui.setLabels(true);
ui.setAutoRotate(false);
audio = new AudioDirector(state.audioVolume);
if (!audio.supported) {
  state.audioEnabled = false;
  ui.setAudio({ enabled: false, playing: false, status: '音频不可用' });
} else {
  ui.setAudio({ enabled: true, playing: false, status: '等待交互' });
}

function partById(id) {
  return engine.byId[id] || null;
}

function audioStatusText() {
  if (!audio?.supported) return '音频不可用';
  if (!state.audioEnabled) return '已静音';
  if (state.audioFailed) return '音频被阻止';
  if (state.sim === 'launch') return '推进配乐';
  if (state.sim === 'ignition') return '点火配乐';
  if (state.audioReady) return '环境配乐';
  return '等待交互';
}

function updateAudioPresentation(forcePlaying = null) {
  if (!audio || !ui) return;
  const playing = forcePlaying ?? (state.audioEnabled && state.audioReady);
  ui.setAudio({
    enabled: state.audioEnabled,
    playing,
    status: audioStatusText(),
  });
}

function notifyAudioFailure() {
  state.audioFailed = true;
  updateAudioPresentation(false);
  if (state.audioErrorNotified) return;
  state.audioErrorNotified = true;
  ui.toast('浏览器未能启用 Web Audio，请检查站点声音权限。', 'warn', 3600);
}

async function unlockAmbientAudio(event) {
  if (!audio?.supported || state.audioReady || !state.audioEnabled) return;
  const target = event?.target;
  if (target?.closest?.('[data-action="toggle-audio"], [data-audio-volume]')) return;
  const ok = await audio.unlock();
  state.audioReady = !!ok;
  state.audioFailed = !ok;
  updateAudioPresentation();
  if (!ok) notifyAudioFailure();
}

async function beginSequenceAudio(mode) {
  if (!audio?.supported || !state.audioEnabled) {
    updateAudioPresentation(false);
    return;
  }
  const request = ++audioRequestId;
  updateAudioPresentation(state.audioReady);
  const ok = await audio.startSequence(mode);
  if (request !== audioRequestId || state.sim !== mode) {
    audio.stopSequence(0.12);
    return;
  }
  state.audioReady = !!ok;
  state.audioFailed = !ok;
  if (!ok) notifyAudioFailure();
  updateAudioPresentation();
}

function stopSequenceAudio(fade = 1.15) {
  audioRequestId += 1;
  if (audio?.supported) audio.stopSequence(fade);
  updateAudioPresentation(state.audioEnabled && state.audioReady);
}

async function toggleAudio() {
  if (!audio?.supported) {
    ui.toast('当前浏览器不支持 Web Audio。', 'warn', 2600);
    return;
  }
  state.audioEnabled = !state.audioEnabled;
  audio.setEnabled(state.audioEnabled);
  if (!state.audioEnabled) {
    updateAudioPresentation(false);
    ui.toast('配乐已静音。', 'info', 1600);
    return;
  }
  const ok = await audio.unlock();
  state.audioReady = !!ok;
  state.audioFailed = !ok;
  if (ok) {
    if (state.sim === 'idle') {
      audio.startAmbient();
    } else if (!audio.sequence) {
      await audio.startSequence(state.sim, { immediate: true });
    }
  }
  updateAudioPresentation();
  if (ok) {
    ui.toast(state.sim === 'idle' ? '环境配乐已开启。' : '配乐已恢复。', 'info', 1600);
  } else {
    notifyAudioFailure();
  }
}

function audioVolume(value) {
  state.audioVolume = THREE.MathUtils.clamp(value, 0, 1);
  if (!audio) return;
  audio.setVolume(state.audioVolume);
  if (state.audioEnabled && !state.audioReady) {
    void unlockAmbientAudio();
  }
}

function updateHoverDom(id) {
  document.querySelectorAll('[data-part-id]').forEach((element) => {
    element.classList.toggle('is-hovered', element.dataset.partId === id);
  });
}

function restoreGhostMaterials() {
  for (const mesh of ghostedMeshes) {
    if (mesh.userData.ghostBaseMaterial) mesh.material = mesh.userData.ghostBaseMaterial;
    delete mesh.userData.ghostBaseMaterial;
  }
  ghostedMeshes.length = 0;
}

function updateSelectionGhost() {
  restoreGhostMaterials();
  if (!state.selectedId) return;
  for (const part of engine.parts) {
    if (part.id === state.selectedId) continue;
    part.group.traverse((object) => {
      if (!object.isMesh) return;
      object.userData.ghostBaseMaterial = object.material;
      object.material = ghostMaterial;
      ghostedMeshes.push(object);
    });
  }
}

function rebuildOutline() {
  if (!outlinePass) return;
  selectedGroupCache = state.selectedId ? partById(state.selectedId)?.group : null;
  hoverGroupCache = state.hoverId ? partById(state.hoverId)?.group : null;
  if (selectedGroupCache) {
    outlinePass.selectedObjects = [selectedGroupCache];
    outlinePass.edgeStrength = 3.15;
    outlinePass.edgeGlow = 0.65;
    outlinePass.edgeThickness = 1.05;
  } else if (hoverGroupCache) {
    outlinePass.selectedObjects = [hoverGroupCache];
    outlinePass.edgeStrength = 2.1;
    outlinePass.edgeGlow = 0.42;
    outlinePass.edgeThickness = 0.72;
  } else {
    outlinePass.selectedObjects = [];
  }
  const light = state.themeCurrent > 0.5;
  outlinePass.visibleEdgeColor.set(selectedGroupCache ? (light ? '#174e55' : '#8af5ff') : light ? '#47666a' : '#6ecbd6');
  outlinePass.hiddenEdgeColor.set(light ? '#6e6252' : '#2e7d86');
}

function setHover(id) {
  if (state.hoverId === id) return;
  state.hoverId = id;
  updateHoverDom(id);
  rebuildOutline();
  if (renderer) renderer.domElement.classList.toggle('is-hovering-part', !!id);
}

function selectPart(id, source = 'scene') {
  const part = partById(id);
  if (!part) return;
  abortSimulation('结构互锁：拆解操作优先，推进序列已中止。', 'warn', false);
  ui.hideHint();
  if (part.fixed) {
    state.selectedId = id;
    ui.setSelection(id, false);
    updateSelectionGhost();
    refreshUiPartStates();
    updateHoverDom(state.hoverId);
    focusPart(part, false);
    ui.toast('基岩锚固环为永久结构，已进入剖视检查。', 'warn');
    return;
  }
  if (state.selectedId === id) {
    part.target = part.target > 0.5 ? 0 : 1;
  } else {
    state.selectedId = id;
    part.target = 1;
  }
  ui.setSelection(id, part.target > 0.5);
  updateSelectionGhost();
  refreshUiPartStates();
  rebuildOutline();
  const verb = part.target > 0.5 ? '展开' : '收回';
  ui.toast(`${part.index} ${part.cn} · 已${verb}`, 'info');
  focusPart(part, false);
}

function hoverPart(id) {
  setHover(id);
}

function deselect() {
  if (!state.selectedId) return;
  state.selectedId = null;
  ui.setSelection(null, false);
  restoreGhostMaterials();
  refreshUiPartStates();
  rebuildOutline();
}

function toggleSelectedPart() {
  if (!state.selectedId) return;
  const part = partById(state.selectedId);
  if (!part) return;
  if (part.fixed) {
    ui.toast('永久锚固层不参与机械拆解。', 'warn');
    return;
  }
  part.target = part.target > 0.5 ? 0 : 1;
  ui.setSelection(part.id, part.target > 0.5);
  refreshUiPartStates();
  rebuildOutline();
  focusPart(part, false);
}

function updateSimulationMode() {
  if (state.sim === 'ignition') {
    ui.setMode('ignition', '点火试验', 'ENGINE IGNITION TEST');
    return;
  }
  if (state.sim === 'launch') {
    ui.setMode('launch', '行星推进', 'PLANETARY PUSH VECTOR');
    return;
  }
  const exploded = movableParts.filter((part) => part.target > 0.5).length;
  if (exploded > 0) {
    ui.setMode('structure', `${String(exploded).padStart(2, '0')} 总成分离`, 'STRUCTURAL DISASSEMBLY');
  } else {
    ui.setMode('idle', '结构待机', 'ALL STRUCTURES LOCKED');
  }
}

function buildUiStates() {
  const states = new Map();
  for (const part of engine.parts) {
    states.set(part.id, {
      selected: part.id === state.selectedId,
      exploded: !part.fixed && part.target > 0.5,
    });
  }
  selectedUiStates = states;
  return states;
}

function progressPercent() {
  if (!movableParts.length) return 0;
  return (movableParts.reduce((sum, part) => sum + Math.min(1, Math.max(0, part.exploded)), 0) / movableParts.length) * 100;
}

function syncIdleTelemetry() {
  if (state.sim !== 'idle') return;
  const exploded = movableParts.filter((part) => part.target > 0.5).length;
  ui.setTelemetry({
    thrust: '0.00',
    temp: '4.2',
    tempUnit: 'K',
    field: '0.0',
    vector: '0.000',
    percent: 0,
    integrity: (100 - exploded * 0.35).toFixed(2),
    stateLabel: exploded > 0 ? '拆解中' : '待机',
  });
}

function refreshUiPartStates() {
  state.allExplodedTarget = movableParts.length > 0 && movableParts.every((part) => part.target > 0.5);
  const states = buildUiStates();
  ui.setPartStates(states, progressPercent(), state.allExplodedTarget);
  updateSimulationMode();
  syncIdleTelemetry();
}

function abortSimulation(message, kind = 'info', showToast = true) {
  if (state.sim === 'idle') return;
  state.sim = 'idle';
  lastShake = 0;
  effects?.setPower(0);
  ui.setSequence(null);
  ui.setWash(0);
  updateSimulationMode();
  ignitionSteady.ignition = false;
  ignitionSteady.launch = false;
  stopSequenceAudio();
  if (showToast && message) ui.toast(message, kind, 3200);
  syncIdleTelemetry();
}

function stopSimulation(message = '') {
  const wasFiring = state.sim !== 'idle';
  abortSimulation(message, 'info', !!message);
  if (wasFiring && movableParts.every((part) => part.target < 0.5)) {
    tweenDefaultView(1.2);
  }
}

function startSimulation(kind) {
  const next = kind === 'launch' ? 'launch' : 'ignition';
  if (state.sim === next) {
    stopSimulation(next === 'launch' ? '行星推进序列已终止。' : '点火试验已终止。');
    return;
  }
  if (state.sim !== 'idle') abortSimulation('', 'info', false);
  // Firing needs the stack assembled. Fold it back with the same spring motion
  // used by the exploded view, then let the pre-ignition phase cover the settle.
  for (const part of movableParts) part.target = 0;
  state.selectedId = null;
  ui.setSelection(null, false);
  restoreGhostMaterials();
  refreshUiPartStates();
  state.sim = next;
  state.simStart = performance.now() / 1000;
  state.simClock = 0;
  lastSimUiAt = 0;
  lastTelemetryAt = 0;
  ignitionSteady.ignition = false;
  ignitionSteady.launch = false;
  effects.setPower(0);
  updateSimulationMode();
  tweenCamera(FIRE_TARGET, FIRE_CAMERA_DISTANCE, 1.35);
  if (next === 'ignition') {
    ui.setSequence({
      mode: 'ignition',
      flag: 'TEST / IGNITION',
      kicker: 'SEQUENCE / 07-I',
      title: '点火试验 · 磁约束启动',
      cue: '预冷循环 / LOOP PRECOOL',
      clock: 'T+00.0',
      progress: 0,
      steps: ['预冷循环', '泵组上电', '点火确认', '推力爬升'],
      stepIndex: 0,
    });
    ui.toast('点火试验启动 · 六组涡轮泵开始预冷。');
  } else {
    ui.setSequence({
      mode: 'launch',
      flag: 'LAUNCH / ARMED',
      kicker: 'PUSH VECTOR / 07',
      title: '行星推进 · 主点火',
      cue: '结构锁定 / ALL SEGMENTS LOCKED',
      clock: 'T+00.0',
      progress: 0,
      steps: ['结构锁定', '预冷增压', '主点火', '矢量稳定'],
      stepIndex: 0,
    });
    ui.setWash(0.06, true);
    ui.toast('推进序列启动 · 行星发动机进入点火程序。', 'warn');
  }
  void beginSequenceAudio(next);
}

function ignite() {
  startSimulation('ignition');
}

function launch() {
  startSimulation('launch');
}

function toggleExplode() {
  abortSimulation('结构互锁：推进序列已中止。', 'warn', state.sim !== 'idle');
  const allTargetsOut = movableParts.every((part) => part.target > 0.5);
  state.selectedId = null;
  ui.setSelection(null, false);
  restoreGhostMaterials();
  for (const part of movableParts) part.target = allTargetsOut ? 0 : 1;
  refreshUiPartStates();
  if (!allTargetsOut) {
    ui.toast('全结构拆解序列启动 · 九个总成依次解锁。', 'info', 3000);
    frameExploded();
  } else {
    ui.toast('结构合拢完成 · 所有总成回到锁定位置。', 'info', 3000);
    tweenDefaultView(1.15);
  }
}

function reset() {
  abortSimulation('', 'info', false);
  for (const part of engine.parts) part.target = 0;
  state.selectedId = null;
  ui.setSelection(null, false);
  restoreGhostMaterials();
  refreshUiPartStates();
  tweenDefaultView(1.15);
  ui.toast('拆解矩阵已复位 · 镜头返回初始机位。', 'info');
}

function focusPart(part = null, toast = true) {
  const targetPart = part || (state.selectedId ? partById(state.selectedId) : null);
  if (!targetPart) {
    tweenDefaultView(1.15);
    return;
  }
  const box = new THREE.Box3().setFromObject(targetPart.group);
  if (box.isEmpty()) return;
  if (!targetPart.fixed && Math.abs(targetPart.target - targetPart.exploded) > 0.002) {
    box.translate(targetPart.explodeOffset.clone().multiplyScalar(targetPart.target - targetPart.exploded));
  }
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const direction = new THREE.Vector3().subVectors(camera.position, controls.target).normalize();
  const distance = THREE.MathUtils.clamp(sphere.radius * 3.45, 66, 620);
  const nextTarget = sphere.center.clone();
  nextTarget.y = Math.max(nextTarget.y, 7);
  const nextPosition = nextTarget.clone().add(direction.multiplyScalar(distance));
  tweenCamera(nextTarget, distance, 1.05, nextPosition);
  if (toast) ui.toast(`镜头锁定：${targetPart.cn}`, 'info', 1800);
}

function toggleLabels() {
  state.labels = !state.labels;
  ui.setLabels(state.labels);
  ui.toast(state.labels ? '三维结构标注已开启。' : '三维结构标注已隐藏。', 'info', 1600);
}

function toggleAutoRotate() {
  state.autoRotate = !state.autoRotate;
  controls.autoRotate = state.autoRotate;
  ui.setAutoRotate(state.autoRotate);
  ui.toast(state.autoRotate ? '镜头巡航开启。' : '镜头巡航关闭。', 'info', 1500);
}

function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  state.themeTarget = state.theme === 'light' ? LIGHT_THEME : DARK_THEME;
  ui.setTheme(state.theme);
  ui.toast(state.theme === 'light' ? '切换至白模技术图模式。' : '切换至深空夜景模式。', 'info', 1700);
  window.setTimeout(() => {
    const light = state.themeCurrent > 0.5;
    outlinePass.visibleEdgeColor.set(light ? '#23656d' : '#8af5ff');
  }, 50);
}

function fullscreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen?.();
  } else {
    document.documentElement.requestFullscreen?.().catch(() => {
      ui.toast('浏览器拒绝了全屏请求。', 'warn');
    });
  }
}

function viewportFramingFactor() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  return aspect < 1 ? THREE.MathUtils.clamp(Math.pow(1 / aspect, 0.72), 1, 1.9) : 1;
}

function tweenCamera(target, distance, duration = 1, explicitPosition = null) {
  const direction = explicitPosition
    ? explicitPosition.clone().sub(target).normalize()
    : new THREE.Vector3().subVectors(camera.position, controls.target).normalize();
  cameraTween = {
    startedAt: performance.now(),
    duration: duration * 1000,
    fromPosition: camera.position.clone(),
    toPosition: target.clone().add(direction.multiplyScalar(distance * viewportFramingFactor())),
    fromTarget: controls.target.clone(),
    toTarget: target.clone(),
  };
}

function tweenDefaultView(duration = 1.15) {
  const direction = DEFAULT_CAMERA.clone().sub(DEFAULT_TARGET).normalize();
  const distance = DEFAULT_CAMERA.distanceTo(DEFAULT_TARGET) * viewportFramingFactor();
  cameraTween = {
    startedAt: performance.now(),
    duration: duration * 1000,
    fromPosition: camera.position.clone(),
    toPosition: DEFAULT_TARGET.clone().add(direction.multiplyScalar(distance)),
    fromTarget: controls.target.clone(),
    toTarget: DEFAULT_TARGET.clone(),
  };
}

function frameExploded() {
  // The tween helper preserves the current viewing direction while widening
  // the frame enough to hold the raised nozzle and the radial outriggers.
  tweenCamera(EXPANDED_TARGET, EXPANDED_CAMERA_DISTANCE, 1.45);
}

function updateCameraTween(now) {
  if (!cameraTween) return;
  const t = THREE.MathUtils.clamp((now - cameraTween.startedAt) / cameraTween.duration, 0, 1);
  const eased = 1 - Math.pow(1 - t, 3);
  controls.target.lerpVectors(cameraTween.fromTarget, cameraTween.toTarget, eased);
  camera.position.lerpVectors(cameraTween.fromPosition, cameraTween.toPosition, eased);
  camera.lookAt(controls.target);
  if (t >= 1) cameraTween = null;
}

function setupRenderer() {
  renderer = new THREE.WebGLRenderer({
    canvas: ui.refs.canvas,
    antialias: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  scene = new THREE.Scene();
  scene.background = darkBackground.clone();
  scene.fog = new THREE.Fog(darkFog.clone(), 470, 1550);

  camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.45, 2400);
  const initialDirection = DEFAULT_CAMERA.clone().sub(DEFAULT_TARGET).normalize();
  const initialDistance = DEFAULT_CAMERA.distanceTo(DEFAULT_TARGET) * viewportFramingFactor();
  camera.position.copy(DEFAULT_TARGET).add(initialDirection.multiplyScalar(initialDistance));
  camera.lookAt(DEFAULT_TARGET);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(DEFAULT_TARGET);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.rotateSpeed = 0.55;
  controls.zoomSpeed = 0.8;
  controls.panSpeed = 0.6;
  controls.minDistance = 56;
  controls.maxDistance = window.innerWidth / window.innerHeight < 1 ? 1500 : 790;
  controls.minPolarAngle = 0.17;
  controls.maxPolarAngle = 1.51;
  controls.screenSpacePanning = true;
  controls.autoRotateSpeed = 0.42;
  controls.addEventListener('start', () => {
    cameraTween = null;
  });
  controls.update();

  envTarget = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    samples: 4,
  });
  composer = new EffectComposer(renderer, envTarget);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(window.innerWidth, window.innerHeight);
  renderPass = new RenderPass(scene, camera);
  outlinePass = new OutlinePass(new THREE.Vector2(window.innerWidth, window.innerHeight), scene, camera);
  outlinePass.edgeStrength = 3.15;
  outlinePass.edgeGlow = 0.65;
  outlinePass.edgeThickness = 1.05;
  outlinePass.pulsePeriod = 0;
  bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.62, 0.58, 0.7);
  outputPass = new OutputPass();
  composer.addPass(renderPass);
  composer.addPass(outlinePass);
  composer.addPass(bloomPass);
  composer.addPass(outputPass);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envMap = pmrem.fromScene(room, 0.035).texture;
  scene.environment = envMap;
  scene.environmentIntensity = 0.88;
  materialTheme.setEnvMap(envMap);
  room.dispose?.();
  pmrem.dispose();

  scene.add(engine.root);
  environment = buildEnvironment(scene, materials);
  effects = createEffects(scene, materials);
  environment.theme.apply(0);
  materialTheme.apply(0);
  window.__STAGE = { renderer, scene, camera, controls, composer };
}

function bindInteraction() {
  const canvas = renderer.domElement;
  const getHit = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObject(engine.root, true);
    for (const hit of hits) {
      let object = hit.object;
      while (object) {
        if (object.userData.partId) return object.userData.partId;
        object = object.parent;
      }
    }
    return null;
  };

  canvas.addEventListener('pointermove', (event) => {
    if (event.buttons !== 0) return;
    const now = performance.now();
    if (now - hoverPickTriedAt < 48) return;
    hoverPickTriedAt = now;
    const id = getHit(event.clientX, event.clientY);
    setHover(id);
  });
  canvas.addEventListener('pointerleave', () => {
    if (pointerDown) return;
    setHover(null);
  });
  canvas.addEventListener('pointerdown', (event) => {
    pointerDown = {
      x: event.clientX,
      y: event.clientY,
      at: performance.now(),
      moved: false,
    };
    ui.hideHint();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!pointerDown) return;
    const distance = Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y);
    if (distance > 5) pointerDown.moved = true;
  });
  canvas.addEventListener('pointerup', (event) => {
    if (!pointerDown) return;
    const wasClick = !pointerDown.moved && performance.now() - pointerDown.at < 650;
    const startPoint = pointerDown;
    pointerDown = null;
    if (!wasClick) return;
    if (Math.hypot(event.clientX - startPoint.x, event.clientY - startPoint.y) > 6) return;
    const id = getHit(event.clientX, event.clientY);
    if (id) selectPart(id, 'scene');
    else deselect();
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
    const key = event.key.toLowerCase();
    if (key === 'e') {
      toggleExplode();
    } else if (key === 'r') {
      reset();
    } else if (key === 'i') {
      ignite();
    } else if (key === 'x') {
      launch();
    } else if (key === 't') {
      toggleLabels();
    } else if (key === 'l') {
      toggleTheme();
    } else if (key === 'm') {
      void toggleAudio();
    } else if (key === 'f') {
      fullscreen();
    } else if (key === 'escape') {
      deselect();
    } else if (/^[1-9]$/.test(key)) {
      const part = engine.parts[Number(key) - 1];
      if (part) selectPart(part.id, 'keyboard');
    } else {
      return;
    }
    event.preventDefault();
  });

  window.addEventListener('resize', () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(width, height);
    controls.maxDistance = width / height < 1 ? 1500 : 790;
    updateAnnotations(performance.now());
  });
}

function updateAnnotations(now) {
  if (!state.labels) return;
  if (now - lastLabelUpdate < 15) return;
  lastLabelUpdate = now;
  engine.root.updateMatrixWorld(true);
  camera.updateMatrixWorld();
  const anchors = new Map();
  for (const part of engine.parts) {
    getPartWorldAnchor(part, screenPoint);
    screenPoint.project(camera);
    const visible =
      screenPoint.z > -1 &&
      screenPoint.z < 1 &&
      screenPoint.x > -1.08 &&
      screenPoint.x < 1.08 &&
      screenPoint.y > -1.08 &&
      screenPoint.y < 1.08;
    anchors.set(part.id, {
      x: (screenPoint.x * 0.5 + 0.5) * window.innerWidth,
      y: (-screenPoint.y * 0.5 + 0.5) * window.innerHeight,
      visible,
    });
  }
  ui.updateAnnotations(anchors, selectedUiStates);
}

function updateTheme(dt, now) {
  const target = state.themeTarget;
  const diff = target - state.themeCurrent;
  if (Math.abs(diff) > 0.0001) {
    state.themeCurrent += diff * (1 - Math.exp(-dt * 4.2));
    if (Math.abs(target - state.themeCurrent) < 0.002) state.themeCurrent = target;
    const t = state.themeCurrent;
    materialTheme.apply(t);
    environment.theme.apply(t);
    scene.environmentIntensity = THREE.MathUtils.lerp(0.88, 0.15, t);
    scene.background.copy(darkBackground).lerp(lightBackground, t);
    scene.fog.color.copy(darkFog).lerp(lightFog, t);
    bloomPass.strength = THREE.MathUtils.lerp(0.62, 0.08, t);
    bloomPass.threshold = THREE.MathUtils.lerp(0.7, 0.88, t);
    renderer.toneMappingExposure = THREE.MathUtils.lerp(1, 0.97, t);
    outlinePass.visibleEdgeColor.set(t > 0.5 ? '#174e55' : '#8af5ff');
    outlinePass.hiddenEdgeColor.set(t > 0.5 ? '#6e6252' : '#2e7d86');
    outlinePass.edgeStrength = t > 0.5 ? 3.8 : 3.15;
  }
  const pulse = state.sim === 'launch' ? effects.power * 0.38 + effects.pulse * 0.5 : effects.power * 0.12;
  bloomPass.strength = THREE.MathUtils.lerp(
    THREE.MathUtils.lerp(0.62, 0.1, state.themeCurrent),
    THREE.MathUtils.lerp(1.04, 0.3, state.themeCurrent),
    Math.min(1, pulse),
  );
  const glowBase = THREE.MathUtils.lerp(2.6, 0.46, state.themeCurrent);
  const hotBase = THREE.MathUtils.lerp(2.2, 0.38, state.themeCurrent);
  materials.glow.emissiveIntensity = glowBase + effects.power * 3.4;
  materials.glowHot.emissiveIntensity = hotBase + effects.power * 2.2;
  ghostMaterial.color.set(state.themeCurrent > 0.5 ? '#657476' : '#5d9ba4');
  ghostMaterial.opacity = THREE.MathUtils.lerp(0.095, 0.21, state.themeCurrent);
  ui.setReticleActivity(effects.power);
  const activeSelected = selectedGroupCache;
  if (activeSelected) {
    outlinePass.edgeStrength = 2.9 + Math.sin(now * 0.0038) * 0.28 + effects.power * 0.2;
  } else if (hoverGroupCache) {
    outlinePass.edgeStrength = 2.0 + Math.sin(now * 0.0045) * 0.15;
  }
}

function updateSimulation(dt, now) {
  if (state.sim === 'idle') {
    effects.setPower(0);
    lastShake = 0;
    return;
  }
  const elapsed = now / 1000 - state.simStart;
  state.simClock = elapsed;
  let power = 0;
  let progress = 0;
  let stepIndex = 0;
  let cue = '';
  let title = '';
  let flag = '';
  if (state.sim === 'ignition') {
    if (elapsed < 1.4) {
      const p = elapsed / 1.4;
      power = 0.018 + p * 0.1;
      progress = p * 21;
      stepIndex = 0;
      cue = `预冷循环 / 泵组已参冷 ${Math.round(18 + p * 64)}%`;
    } else if (elapsed < 2.7) {
      const p = (elapsed - 1.4) / 1.3;
      power = 0.12 + p * 0.3;
      progress = 21 + p * 24;
      stepIndex = 1;
      cue = `泵组上电 / TURBOPUMP ${(8200 + p * 8000).toFixed(0)} RPM`;
    } else if (elapsed < 3.9) {
      const p = (elapsed - 2.7) / 1.2;
      power = 0.42 + p * 0.52;
      progress = 45 + p * 40;
      stepIndex = 2;
      cue = '点火确认 / MAGNETIC CONFINEMENT ONLINE';
    } else {
      const p = Math.min(1, (elapsed - 3.9) / 1.1);
      power = 0.94 + Math.sin(elapsed * 2.2) * 0.012;
      progress = 85 + p * 15;
      stepIndex = 3;
      cue = '推力爬升 / THRUST VECTOR STABLE';
      if (!ignitionSteady.ignition) {
        ignitionSteady.ignition = true;
        ui.toast('点火稳定 · 磁约束场与推力矢量锁定。', 'info', 3000);
      }
    }
    title = '点火试验 · 磁约束启动';
    flag = 'TEST / IGNITION';
  } else {
    if (elapsed < 1.0) {
      power = 0.015;
      progress = elapsed * 8;
      stepIndex = 0;
      cue = '结构锁定 / ALL SEGMENTS LOCKED';
    } else if (elapsed < 2.2) {
      const p = (elapsed - 1.0) / 1.2;
      power = 0.015 + p * 0.17;
      progress = 8 + p * 20;
      stepIndex = 1;
      cue = `预冷增压 / CHAMBER ${(22 + p * 78).toFixed(0)} MPa`;
    } else if (elapsed < 3.55) {
      const p = (elapsed - 2.2) / 1.35;
      power = 0.19 + p * 0.84;
      progress = 28 + p * 44;
      stepIndex = 2;
      cue = '主点火 / PLASMA FRONT ASCENDING';
      if (!ignitionSteady.launch) {
        ignitionSteady.launch = true;
        effects.triggerShock();
        ui.toast('主点火确认 · 推力急剧爬升。', 'warn', 2600);
      }
    } else {
      power = 1.28 + Math.sin(elapsed * 1.7) * 0.014;
      progress = 100;
      stepIndex = 3;
      cue = '矢量稳定 / PUSH VECTOR NOMINAL';
      if (!ignitionSteady.ignition) {
        ignitionSteady.ignition = true;
        ui.toast('行星推进已建立 · 矢量偏角稳定在安全窗口。', 'info', 3400);
      }
    }
    title = '行星推进 · 主点火';
    flag = elapsed > 3.55 ? 'PUSH ACTIVE' : 'LAUNCH / ARMED';
  }
  effects.setPower(power);
  const shake = effects.power * (state.sim === 'launch' ? 4.4 : 0.38) + effects.pulse * (state.sim === 'launch' ? 9.5 : 1.2);
  lastShake = shake;
  ui.setWash(Math.min(0.66, effects.power * (state.sim === 'launch' ? 0.27 : 0.1) + effects.pulse * 0.34), state.sim === 'launch');
  if (now - lastSimUiAt > 90) {
    lastSimUiAt = now;
    const clockText = `T+${elapsed.toFixed(1)}`;
    ui.setSequence({
      mode: state.sim,
      flag,
      kicker: state.sim === 'launch' ? 'PUSH VECTOR / 07' : 'SEQUENCE / 07-I',
      title,
      cue,
      clock: clockText,
      progress,
      steps: state.sim === 'launch'
        ? ['结构锁定', '预冷增压', '主点火', '矢量稳定']
        : ['预冷循环', '泵组上电', '点火确认', '推力爬升'],
      stepIndex,
    });
  }
  if (now - lastTelemetryAt > 120) {
    lastTelemetryAt = now;
    const visualPower = effects.power;
    const temp = visualPower > 0.02 ? `${(visualPower * 1420).toFixed(0)}` : '4.2';
    const tempUnit = visualPower > 0.02 ? 'MK' : 'K';
    ui.setTelemetry({
      thrust: Math.min(12.4, visualPower * 10.3).toFixed(2),
      temp,
      tempUnit,
      field: (visualPower * 18.4).toFixed(1),
      vector: (Math.sin(now * 0.0008) * visualPower * 0.072).toFixed(3),
      percent: Math.round(visualPower * 100),
      integrity: (100 - movableParts.filter((part) => part.target > 0.5).length * 0.13).toFixed(1),
      stateLabel: state.sim === 'launch' ? '推进中' : '点火中',
    });
  }
}

function updatePartSprings(dt) {
  for (const part of engine.parts) {
    if (part.fixed) {
      part.exploded = 0;
      part.group.position.set(0, 0, 0);
      continue;
    }
    const delta = part.target - part.exploded;
    part.velocity += delta * 54 * dt;
    part.velocity *= Math.exp(-11.5 * dt);
    part.exploded += part.velocity * dt;
    if (Math.abs(delta) < 0.0008 && Math.abs(part.velocity) < 0.002) {
      part.exploded = part.target;
      part.velocity = 0;
    }
    part.group.position.copy(part.explodeOffset).multiplyScalar(part.exploded);
  }
  const percent = progressPercent();
  ui.setExplodeAnimation(percent);
}

function renderFrame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameAt) / 1000));
  lastFrameAt = now;
  const time = now / 1000;
  updateCameraTween(now);
  updatePartSprings(dt);
  updateSimulation(dt, now);
  const hidePlume = engine.byId.nozzle.target > 0.02 || engine.byId.nozzle.exploded > 0.015;
  effects.update(dt, time, { hidePlume, shake: lastShake });
  environment.update(dt, time, effects.power);
  updateTheme(dt, now);
  effects.setTheme(state.theme === 'light');
  if (controls) controls.update();
  // Camera shake is applied only while rendering the frame so OrbitControls
  // keeps a stable, user-controlled base position.
  cameraBasePosition.copy(camera.position);
  cameraBaseQuaternion.copy(camera.quaternion);
  if (effects.power > 0.02) {
    const shake = lastShake * (state.themeCurrent > 0.5 ? 0.6 : 1);
    camera.position.x += Math.sin(time * 47.2) * shake * 0.45;
    camera.position.y += Math.cos(time * 39.1) * shake * 0.3;
    camera.position.z += Math.sin(time * 32.7) * shake * 0.22;
    camera.rotateZ(Math.sin(time * 31.7) * shake * 0.0007);
  }
  camera.updateMatrixWorld();
  composer.render();
  camera.position.copy(cameraBasePosition);
  camera.quaternion.copy(cameraBaseQuaternion);
  camera.updateMatrixWorld();
  updateAnnotations(now);
  if (!state.introDone && now - state.bootAt > 780) {
    state.introDone = true;
    ui.setBootDone();
    window.setTimeout(() => {
      ui.toast('结构扫描完成 · 点击任一部件开始拆解。', 'info', 3800);
    }, 220);
  }
}

function boot() {
  if (!window.WebGL2RenderingContext) {
    ui.refs.bootText?.replaceChildren('当前浏览器不支持 WebGL 2.0。');
    return;
  }
  setupRenderer();
  bindInteraction();
  window.addEventListener('pointerdown', unlockAmbientAudio, { passive: true });
  window.addEventListener('keydown', unlockAmbientAudio);
  refreshUiPartStates();
  ui.setTelemetry({
    thrust: '0.00',
    temp: '4.2',
    field: '0.0',
    vector: '0.000',
    percent: 0,
    integrity: 100,
    stateLabel: '待机',
  });
  lastFrameAt = performance.now();
  window.__ENGINE_VIS__ = {
    engine,
    scene,
    camera,
    controls,
    materials,
    materialTheme,
    effects,
    audio,
    state,
    ui,
    selectPart,
    toggleExplode,
    ignite,
    launch,
    toggleTheme,
    focusPart,
    renderer,
    composer,
  };
  renderer.setAnimationLoop(renderFrame);
}

try {
  boot();
  window.addEventListener('error', (event) => {
    console.error('[PE-07]', event.error || event.message);
    if (!state.introDone && ui) {
      ui.refs.boot?.classList.remove('is-done');
      const title = ui.refs.boot?.querySelector('.boot-copy h2');
      if (title) title.textContent = '初始化失败';
      const meta = ui.refs.boot?.querySelector('.boot-meta');
      if (meta) meta.innerHTML = '<span>WEBGL INITIALIZATION ERROR</span><span>请查看控制台</span>';
    }
  });
} catch (error) {
  console.error('[PE-07] failed to initialize', error);
  if (ui) {
    const copy = ui.refs.boot?.querySelector('.boot-copy h2');
    if (copy) copy.textContent = '结构模型初始化失败';
    const meta = ui.refs.boot?.querySelector('.boot-meta');
    if (meta) meta.textContent = String(error?.message || error);
  }
}
