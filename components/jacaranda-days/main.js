import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

import {buildTextures} from './textures.js';
import {buildMaterials, windUniforms} from './materials.js';
import {buildGround} from './world.js';
import {buildTrees} from './trees.js';
import {buildBuilding} from './building.js';
import {buildProps} from './props.js';
import {buildFallingPetals} from './petals.js';
import {createEnvironment} from './environment.js';
import {createTheme} from './theme.js';
import {createCameraRig} from './camera.js';
import {createUI} from './ui.js';
import {createOverlays} from './overlays.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isCoarse = window.matchMedia('(pointer: coarse)').matches;

function makeBoot() {
  const el = document.createElement('div');
  el.className = 'boot';
  el.innerHTML = `
    <div class="boot-inner">
      <div class="boot-mark">SYDNEY</div>
      <div class="boot-line"></div>
      <div class="boot-note">JACARANDA DAYS · NOVEMBER</div>
    </div>`;
  document.body.appendChild(el);
  return el;
}

async function start() {
  const boot = makeBoot();
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 40)));

  const app = document.getElementById('app');

  /* ---------------------------------------------------------- renderer */
  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: 'high-performance',
    alpha: false,
    stencil: false,
  });
  const dpr = Math.min(window.devicePixelRatio || 1, isCoarse ? 1.35 : 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // The canopy sways and the mood changes, but neither needs a 60 Hz shadow
  // refresh. The loop below asks for a new map at ~10–12 Hz instead.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0xe9e2ee, 1);
  app.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.1, 420);

  /* -------------------------------------------------------- world build */
  const T = buildTextures(renderer);
  const M = buildMaterials(T);

  const env = createEnvironment(scene, renderer, T);
  const ground = buildGround(scene, M, T);
  const trees = buildTrees(scene, M);

  const reg = {};
  const building = buildBuilding(scene, M, T, reg);
  const props = buildProps(scene, M, T, reg);
  const petals = buildFallingPetals(scene, M, isCoarse ? 200 : 330);

  /* ------------------------------------------------------------- camera */
  const rig = createCameraRig(camera, renderer.domElement);

  /* --------------------------------------------------------- postprocess */
  // The composer renders at 1× CSS pixels; the canvas can still supersample
  // up to 1.5× for a crisp OutputPass presentation. Bloom is computed at
  // 60% of that, which is invisible under this soft glow but much cheaper.
  const bloomScale = 0.6;
  const QUALITY = [1, 0.85, 0.72, 0.6];
  let postScale = 1;
  let qualityStep = 0;
  // A mood tween is a full-screen colour wash; rendering it at 74% and
  // letting the OutputPass upscale is invisible for 1.3 s, and buys back the
  // fill-rate that made the switch itself feel choppy.
  const TWEEN_SCALE = 0.74;
  let tweenScaled = false;
  const activePost = () => (tweenScaled ? Math.min(postScale, TWEEN_SCALE) : postScale);
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(postScale);
  composer.setSize(window.innerWidth, window.innerHeight);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.12, 0.72, 0.82);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  function sizePost() {
    const s = activePost();
    composer.setPixelRatio(s);
    composer.setSize(window.innerWidth, window.innerHeight);
    bloom.setSize(
      Math.max(2, Math.round(window.innerWidth * s * bloomScale)),
      Math.max(2, Math.round(window.innerHeight * s * bloomScale)),
    );
  }

  /* ---------------------------------------------------------------- UI */
  let returnView = 'overview';
  let openedBy = null;

  const ui = createUI({
    onMood: (id) => {
      theme.setMood(id);
      ui.setMood(id);
    },
    onView: (id) => {
      overlays.close();
      ui.setView(id);
      rig.setLocked(false);
      rig.setView(id, {dur: 1.5});
    },
    onStory: (kind) => focusStory(kind),
  });

  const overlays = createOverlays({
    T,
    onOpen: (kind) => {
      openedBy = kind;
      document.body.classList.add('has-overlay');
      rig.setLocked(true);
    },
    onClose: () => {
      document.body.classList.remove('has-overlay');
      rig.setLocked(false);
      rig.setView(returnView, {dur: 1.25});
      ui.setView(returnView);
      openedBy = null;
    },
  });

  const theme = createTheme({
    env,
    reg,
    M,
    scene,
    renderer,
    setBloom: (v) => {
      bloom.strength = v;
      bloom.enabled = v > 0.005;
    },
  });

  document.body.appendChild(ui.root);
  document.body.appendChild(overlays.root);

  /* ------------------------------------------------------------ picking */
  const pickables = [...props.pickTargets, ...(building.covers || [])];
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const canvas = renderer.domElement;

  function pickAt(e) {
    const r = canvas.getBoundingClientRect();
    ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(pickables, true);
    for (const h of hits) {
      let o = h.object;
      while (o) {
        if (o.userData && o.userData.pick) return o;
        o = o.parent;
      }
    }
    return null;
  }

  let downX = 0;
  let downY = 0;
  let hoverT = 0;

  canvas.addEventListener('pointerdown', (e) => {
    downX = e.clientX;
    downY = e.clientY;
    canvas.style.cursor = 'grabbing';
  });

  canvas.addEventListener('pointerup', (e) => {
    canvas.style.cursor = 'grab';
    if (overlays.current()) return;
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7 || rig.moved > 7) return;
    const hit = pickAt(e);
    if (!hit) return;
    if (hit.userData.pick === 'harbour') focusStory('harbour');
    else focusStory('edit', hit.userData.page || 0);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (rig.isDragging || overlays.current()) return;
    const now = performance.now();
    if (now - hoverT < 55) return;
    hoverT = now;
    canvas.style.cursor = pickAt(e) ? 'pointer' : 'grab';
  });

  /* ------------------------------------------------------------- stories */
  function focusStory(kind, page = 0) {
    if (overlays.current()) {
      if (kind === 'edit') overlays.openEdit(page);
      return;
    }
    returnView = rig.mode === 'harbour' || rig.mode === 'edit' ? 'overview' : rig.mode || 'overview';
    if (returnView === 'orbit') returnView = 'orbit';
    ui.setView(null);
    rig.setView(kind === 'harbour' ? 'harbour' : 'edit', {dur: 1.45, lock: true});
    const delay = reduceMotion ? 60 : 520;
    window.setTimeout(() => {
      if (kind === 'harbour') overlays.openHarbour();
      else overlays.openEdit(page);
    }, delay);
  }

  /* --------------------------------------------------------------- loop */
  let last = performance.now();
  let elapsed = 0;
  let shadowTick = 0;
  let perfAcc = 0;
  let perfFrames = 0;
  let fps = 60;
  let goodWindows = 0;
  let badWindows = 0;
  const moonFwd = new THREE.Vector3();

  let portraitFramed = false;
  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / h;
    camera.aspect = aspect;
    camera.zoom = aspect < 0.85 ? 0.72 : 1;
    if (aspect < 0.85) camera.setViewOffset(w, h, 0, h * 0.06, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    sizePost();
    const fs = aspect < 0.85 ? Math.min(2.2, 1.02 / aspect) : 1;
    rig.setFrameScale(fs);
    const fogNear = 55 + (fs - 1) * 52;
    scene.fog.near = fogNear;
    scene.fog.far = fogNear + 130;
    if (aspect < 0.85 && !portraitFramed) {
      portraitFramed = true;
      rig.views.overview.target = [-2.2, 0.2, 0.2];
      rig.views.overview.phi = 1.33;
      rig.setView('overview', {instant: true});
    }
  }
  window.addEventListener('resize', resize);

  function frame() {
    requestAnimationFrame(frame);
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    elapsed += dt;

    windUniforms.uTime.value = elapsed;
    rig.update(dt);
    theme.update(dt);

    const tweening = theme.transitioning;
    if (tweening !== tweenScaled) {
      tweenScaled = tweening;
      sizePost();
    }

    // While a narrative overlay is open the canvas is frozen behind a CSS
    // blur — stop drawing entirely until the camera moves again.
    const paused = !!overlays.current() && !rig.moving;
    if (paused) return;

    petals.update(dt);

    // stars breathe very slightly; never enough to distract from the moon
    const starLevel = theme.values.stars || 0;
    env.starsMat.opacity = starLevel * 0.92 * (0.82 + 0.18 * Math.sin(elapsed * 1.7));
    env.starsMat.size = 1.9 + 0.25 * Math.sin(elapsed * 1.1);

    // keep the great soft moon behind the subject from every angle,
    // and beyond it even when the portrait framing pulls the camera back
    camera.getWorldDirection(moonFwd);
    const flat = Math.hypot(moonFwd.x, moonFwd.z) || 1;
    const moonDist = Math.max(68, rig.radius + 30);
    env.moonGroup.position.set(
      camera.position.x + (moonFwd.x / flat) * moonDist,
      8 + moonDist * 0.14,
      camera.position.z + (moonFwd.z / flat) * moonDist,
    );
    // the portrait frame has a much narrower horizontal FOV, so the great
    // moon has to shrink or its halo floods the whole picture
    const portrait = Math.min(1, Math.max(0.38, camera.aspect / 1.15));
    env.moonGroup.scale.setScalar((moonDist / 68) * 0.84 * portrait);

    // Shadows only need refreshing for the swaying canopy and the moving sun;
    // light intensity changes do not alter a shadow map. So the same slow
    // cadence is kept during a mood tween — bumping it to every 4th frame made
    // the transition itself the least smooth part of the page.
    // While dragging, the map can wait even longer.
    shadowTick++;
    const cadence = rig.isDragging ? 30 : 12;
    if (shadowTick % cadence === 0) renderer.shadowMap.needsUpdate = true;

    composer.render();

    // rolling quality check; each step lowers the composer's internal buffer.
    // It climbs back up after two calm windows, so a one-off screenshot stall
    // or a background tab cannot leave the scene permanently soft.
    perfFrames++;
    perfAcc += dt;
    if (perfAcc > 2.5) {
      fps = perfFrames / perfAcc;
      // ignore the first seconds: shader compilation and texture upload
      // produce a misleadingly low first sample
      if (!q.has('quality') && elapsed > 4.5) {
        if (fps < 46) {
          badWindows++;
          goodWindows = 0;
          if ((badWindows >= 2 || fps < 30) && qualityStep < QUALITY.length - 1) {
            qualityStep++;
            postScale = QUALITY[qualityStep];
            sizePost();
            badWindows = 0;
          }
        } else if (fps > 57 && qualityStep > 0) {
          goodWindows++;
          badWindows = 0;
          if (goodWindows >= 2) {
            qualityStep--;
            postScale = QUALITY[qualityStep];
            sizePost();
            goodWindows = 0;
          }
        } else {
          goodWindows = 0;
          if (fps >= 46) badWindows = 0;
        }
      }
      perfAcc = 0;
      perfFrames = 0;
    }
  }

  /* --------------------------------------------------------------- boot */
  document.documentElement.style.setProperty('--ink', '#2d3037');
  document.body.dataset.mood = 'day';

  const q = new URLSearchParams(location.search);
  const qm = q.get('mood');
  if (qm && ['day', 'golden', 'night'].includes(qm)) {
    theme.setMood(qm, true);
    ui.setMood(qm);
  }
  const qv = q.get('view');
  if (qv && rig.views[qv]) {
    rig.setView(qv, {instant: true});
    ui.setView(qv);
  }
  const qo = q.get('overlay');
  if (qo === 'harbour' || qo === 'edit') {
    window.setTimeout(() => {
      focusStory(qo, Number(q.get('page') || 0));
    }, 500);
  }

  let readyResolve;
  const ready = new Promise((r) => (readyResolve = r));

  window.__APP = {
    ready,
    scene,
    camera,
    renderer,
    composer,
    bloom,
    rig,
    theme,
    overlays,
    ui,
    props,
    building,
    trees,
    ground,
    env,
    setMood: (m, instant = false) => {
      theme.setMood(m, instant);
      ui.setMood(m);
    },
    setView: (v, opts = {}) => {
      overlays.close();
      rig.setLocked(false);
      rig.setView(v, {dur: 1.4, ...opts});
      ui.setView(v);
    },
    openHarbour: () => focusStory('harbour'),
    openEdit: (p = 0) => focusStory('edit', p),
    closeOverlays: () => overlays.close(),
    current: () => overlays.current(),
    stats: () => ({
      calls: renderer.info.render.calls,
      tris: renderer.info.render.triangles,
      blooms: bloom.strength,
      fps: Math.round(fps * 10) / 10,
      postScale,
    }),
  };

  resize();
  frame();

  requestAnimationFrame(() => {
    readyResolve(true);
    boot.classList.add('gone');
    window.setTimeout(() => boot.remove(), 1300);
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) last = performance.now();
  });
}

start().catch((err) => {
  console.error('[jacaranda] failed to start', err);
  const boot = document.querySelector('.boot');
  if (boot) {
    boot.innerHTML = `<div class="boot-inner">
      <div class="boot-mark">SYDNEY</div>
      <div class="boot-note" style="opacity:.7">THE STREET COULD NOT BE DRAWN — ${String(err?.message || err).slice(0, 90)}</div>
    </div>`;
  }
});



