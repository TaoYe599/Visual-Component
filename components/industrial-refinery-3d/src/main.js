import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UNITS, PROCESS_STAGES, TOURS } from './data.js';
import { IndustrialPlant } from './plant.js';
import { RefineryUI } from './ui.js';
import { HtnEngine } from './htn.js';

class RefineryApp {
  constructor() {
    this.state = {
      selectedId: 'CDU-201',
      view: 'overview',
      zone: 'all',
      stage: 'all',
      day: false,
      autoRotate: false,
      flowVisible: true,
      playing: true,
      load: 1,
      speed: 1,
      tour: null,
      tourIndex: 0,
      ready: false
    };
    this.pointer = new THREE.Vector2();
    this.raycaster = new THREE.Raycaster();
    this.projected = new THREE.Vector3();
    this.cameraTween = null;
    this.lastPointerDown = null;
    this.lastHover = 0;
    this.frameCount = 0;
    this.fpsTime = performance.now();
    this.mobile = window.matchMedia('(max-width: 820px)').matches;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.ui = new RefineryUI({
      getParts: (id) => this.plant?.getParts(id) ?? [],
      getToolStates: () => ({
        autoRotate: this.state.autoRotate,
        exploded: this.plant?.getUnit(this.state.selectedId)?.exploded ?? false,
        xray: this.plant?.getUnit(this.state.selectedId)?.xray ?? false,
        flow: this.state.flowVisible
      }),
      select: (id) => this.selectUnit(id),
      zone: (id) => this.setZone(id),
      stage: (id) => this.setStage(id),
      view: (view) => this.setView(view),
      part: (id, index) => this.plant?.highlightPart(id, index),
      explode: (force) => this.toggleExplode(force),
      xray: () => this.toggleXray(),
      focus: (id) => this.focusUnit(id),
      reset: () => this.resetView(),
      autoRotate: () => this.toggleAutoRotate(),
      flow: () => this.toggleFlow(),
      theme: () => this.toggleTheme(),
      capture: () => this.captureView(),
      fullscreen: () => this.toggleFullscreen(),
      load: (value) => this.setLoad(value),
      speed: (value) => this.setSpeed(value),
      trace: (id) => this.traceUnit(id),
      tour: (id) => this.startTour(id),
      tourStep: (delta) => this.stepTour(delta),
      tourClose: () => this.closeTour(),
      about: (open) => this.ui.showAbout(open)
    });
    this.init();
  }

  async init() {
    this.nextFrame();
    try {
      this.initRenderer();
      this.ui.setLoading(24, '构建光照与工业场地');
      await this.nextFrame();
      this.initScene();
      this.ui.setLoading(43, `生成 ${UNITS.length} 类炼化装置`);
      await this.nextFrame();
      this.plant = new IndustrialPlant(this.scene, UNITS);
      this.ui.setLoading(76, '连接工艺管线与物料流');
      await this.nextFrame();
      this.initInteraction();
      this.initHtn();
      this.ui.createWorldLabels(this.plant.getLabels());
      this.ui.setView('overview');
      this.selectUnit('CDU-201', true);
      this.moveCamera(this.plant.overviewPreset(), 0);
      this.ui.setLoading(88, '编译 PBR 材质与着色器');
      await this.nextFrame();
      if (this.renderer.extensions.has('KHR_parallel_shader_compile') && this.renderer.compileAsync) {
        await this.renderer.compileAsync(this.scene, this.camera);
      }
      this.renderer.compile(this.scene, this.camera);
      this.ui.setLoading(96, '启动实时模拟循环');
      await this.nextFrame();
      this.state.ready = true;
      this.ui.finishLoading();
      this.animate();
      window.addEventListener('resize', () => this.resize());
    } catch (error) {
      console.error('Refinery initialization failed:', error);
      this.ui.setLoading(100, '三维引擎初始化失败');
      this.ui.showFallback();
    }
  }

  nextFrame() {
    return new Promise((resolve) => requestAnimationFrame(resolve));
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.mobile ? 1.35 : 1.7));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.domElement.setAttribute('aria-label', '炼化联合装置三维视图，可拖拽旋转、滚轮缩放、单击选择设备');
    this.renderer.domElement.tabIndex = 0;
    document.querySelector('#viewport').append(this.renderer.domElement);
    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.3, 650);
    this.camera.position.set(128, 100, 146);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 13, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.minDistance = 12;
    this.controls.maxDistance = 300;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.025;
    this.controls.autoRotateSpeed = 0.38;
    this.controls.screenSpacePanning = false;
    this.controls.zoomToCursor = true;
    this.controls.update();
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene ?? new THREE.Scene(), this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), this.mobile ? 0.18 : 0.32, 0.45, 1.05);
    this.bloom.enabled = !this.mobile;
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.timer = new THREE.Timer();
    this.timer.connect(document);
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a1820);
    this.scene.fog = new THREE.FogExp2(0x0a1820, 0.00265);
    this.composer.passes[0].scene = this.scene;

    this.hemisphere = new THREE.HemisphereLight(0xb8d9e5, 0x17251f, 1.65);
    this.scene.add(this.hemisphere);
    this.sun = new THREE.DirectionalLight(0xffd2a1, 3.15);
    this.sun.position.set(-82, 128, 88);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(this.mobile ? 1024 : 2048, this.mobile ? 1024 : 2048);
    this.sun.shadow.camera.left = -145;
    this.sun.shadow.camera.right = 145;
    this.sun.shadow.camera.top = 115;
    this.sun.shadow.camera.bottom = -115;
    this.sun.shadow.camera.near = 10;
    this.sun.shadow.camera.far = 320;
    this.sun.shadow.bias = -0.00035;
    this.sun.shadow.normalBias = 0.45;
    this.scene.add(this.sun);
    this.fill = new THREE.DirectionalLight(0x69c7d1, 0.72);
    this.fill.position.set(95, 65, -90);
    this.scene.add(this.fill);
    this.scene.add(new THREE.AmbientLight(0x7596a2, 0.2));

    this.skyMaterial = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uDay: { value: 0 },
        uTop: { value: new THREE.Color(0x07131d) },
        uHorizon: { value: new THREE.Color(0x31505c) },
        uDayTop: { value: new THREE.Color(0x70a7bf) },
        uDayHorizon: { value: new THREE.Color(0xe5c3a0) }
      },
      vertexShader: `
        varying vec3 vWorld;
        void main() {
          vec4 world = modelMatrix * vec4(position, 1.0);
          vWorld = world.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vWorld;
        uniform float uDay;
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        uniform vec3 uDayTop;
        uniform vec3 uDayHorizon;
        void main() {
          float h = normalize(vWorld - cameraPosition).y;
          float blend = smoothstep(-0.08, 0.72, h);
          vec3 night = mix(uHorizon, uTop, blend);
          vec3 day = mix(uDayHorizon, uDayTop, blend);
          gl_FragColor = vec4(mix(night, day, uDay), 1.0);
        }
      `
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(390, 32, 18), this.skyMaterial);
    this.scene.add(this.sky);

    const groundGlow = new THREE.Mesh(
      new THREE.CircleGeometry(126, 72),
      new THREE.MeshBasicMaterial({ color: 0x1c3940, transparent: true, opacity: 0.16, depthWrite: false })
    );
    groundGlow.rotation.x = -Math.PI / 2;
    groundGlow.position.y = -1.48;
    this.scene.add(groundGlow);
  }

  initInteraction() {
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', (event) => {
      this.lastPointerDown = { x: event.clientX, y: event.clientY, time: performance.now() };
      this.cameraTween = null;
    });
    canvas.addEventListener('pointerup', (event) => {
      if (!this.lastPointerDown) return;
      const distance = Math.hypot(event.clientX - this.lastPointerDown.x, event.clientY - this.lastPointerDown.y);
      const duration = performance.now() - this.lastPointerDown.time;
      this.lastPointerDown = null;
      if (distance > 6 || duration > 550) return;
      const hit = this.pick(event);
      if (!hit) return;
      const { unitId, partIndex } = hit.object.userData;
      this.selectUnit(unitId, true);
      this.plant.highlightPart(unitId, partIndex);
      this.ui.activePart = partIndex;
      if (this.ui.detailTab === 'parts') this.ui.renderParts(UNITS.find((unit) => unit.id === unitId));
    });
    canvas.addEventListener('dblclick', (event) => {
      const hit = this.pick(event);
      if (hit?.object.userData.unitId) {
        this.selectUnit(hit.object.userData.unitId, true);
        this.toggleExplode();
      }
    });
    canvas.addEventListener('pointermove', (event) => {
      if (event.buttons || performance.now() - this.lastHover < 85) return;
      this.lastHover = performance.now();
      const hit = this.pick(event);
      canvas.style.cursor = hit ? 'pointer' : 'grab';
    });
    canvas.addEventListener('pointerleave', () => { canvas.style.cursor = 'grab'; });
    document.addEventListener('keydown', (event) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      const key = event.key.toLowerCase();
      if (key === 'e') this.toggleExplode();
      if (key === 'x') this.toggleXray();
      if (key === 'f') this.focusUnit(this.state.selectedId);
      if (key === 'r') this.resetView();
      if (key === ' ') {
        event.preventDefault();
        this.state.playing = !this.state.playing;
        this.plant.flowSystem.setPlaying(this.state.playing);
        this.ui.toast(this.state.playing ? '物料流模拟继续' : '物料流模拟已暂停');
      }
      if (/^[1-5]$/.test(key)) {
        const zones = ['tankfarm', 'primary', 'conversion', 'petrochem', 'utilities'];
        this.setZone(zones[Number(key) - 1]);
      }
    });
  }

  initHtn() {
    this.htn = new HtnEngine({
      setView: (view) => this.setView(view),
      traceStage: (stage) => this.setStage(stage, false, true),
      selectUnit: (id) => this.selectUnit(id, true),
      focusUnit: (id) => this.focusUnit(id),
      explodeUnit: (id) => {
        this.selectUnit(id, true);
        const unit = this.plant.getUnit(id);
        if (unit && !unit.exploded) this.toggleExplode(true);
      }
    });
  }

  pick(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = (event.clientX - rect.left) / rect.width * 2 - 1;
    this.pointer.y = -(event.clientY - rect.top) / rect.height * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    return this.raycaster.intersectObjects(this.plant.pickMeshes, false)[0] ?? null;
  }

  selectUnit(id, open = true) {
    if (!this.plant?.getUnit(id)) return;
    this.state.selectedId = id;
    this.plant.select(id);
    this.ui.selectUnit(id, open);
    document.querySelector('#navigation-panel').classList.remove('open');
  }

  setZone(zone) {
    this.state.zone = zone;
    this.ui.setZone(zone);
    if (zone === 'all') this.moveCamera(this.plant.overviewPreset());
    else this.moveCamera(this.plant.zonePreset(zone));
    const label = zone === 'all' ? '全园区' : this.ui.data.zones.find((item) => item.id === zone)?.label;
    this.ui.toast(`装置导航 · ${label}`);
  }

  setStage(stage, move = true, force = false) {
    const next = !force && this.state.stage === stage && stage !== 'all' ? 'all' : stage;
    this.state.stage = next;
    this.ui.setStage(next);
    this.plant.flowSystem.setFilter(next);
    if (next !== 'all') {
      this.setView('process');
      const definition = PROCESS_STAGES.find((item) => item.id === next);
      if (definition && move) {
        const units = definition.unitIds.map((id) => this.plant.getUnit(id)).filter(Boolean);
        if (units.length) {
          const bounds = new THREE.Box3();
          units.forEach((unit) => bounds.union(unit.bounds));
          const center = bounds.getCenter(new THREE.Vector3());
          const size = bounds.getSize(new THREE.Vector3());
          const distance = Math.max(48, Math.max(size.x, size.z) * 1.05, size.y * 1.35);
          this.moveCamera({ position: center.clone().add(new THREE.Vector3(distance * 0.68, distance * 0.62, distance * 0.82)), target: center });
        }
      }
      this.ui.toast(definition?.description ?? '已筛选相关工艺流股');
    } else {
      this.ui.toast('已恢复显示全部工艺流股');
    }
  }

  traceUnit(id) {
    const routes = this.plant.getRouteDefinitions().filter((route) => route.from === id || route.to === id);
    if (!routes.length) {
      this.ui.toast('该装置通过内部回路运行，可选择相邻装置追踪外部流股');
      return;
    }
    const stage = routes[0].stage;
    this.state.stage = stage;
    this.ui.setStage(stage);
    this.plant.flowSystem.setFilter(stage);
    this.setView('process');
    this.focusUnit(id);
    this.ui.toast(`已高亮 ${routes.length} 条与 ${id} 相关的物料路径`);
  }

  setView(view) {
    this.state.view = view;
    this.ui.setView(view);
    if (view === 'overview') this.moveCamera(this.plant.overviewPreset());
    if (view === 'process') {
      this.state.flowVisible = true;
      this.plant.flowSystem.setVisible(true);
      if (this.state.stage === 'all') this.moveCamera(this.plant.overviewPreset());
    }
    if (view === 'equipment') this.focusUnit(this.state.selectedId);
    if (view === 'insights') this.moveCamera(this.plant.topPreset());
    this.ui.updateToolStates();
  }

  toggleExplode(force) {
    if (!this.state.selectedId && !force) this.selectUnit('CDU-201');
    const unit = this.plant?.getUnit(this.state.selectedId);
    if (!unit) return;
    const value = typeof force === 'boolean' ? force : !unit.exploded;
    this.plant.setExploded(unit.id, value);
    this.ui.updateToolStates();
    this.ui.toast(value ? `${unit.data.name} · 拆解动画` : `${unit.data.name} · 装配复位`);
  }

  toggleXray() {
    const unit = this.plant?.getUnit(this.state.selectedId);
    if (!unit) return;
    this.plant.setXray(unit.id, !unit.xray);
    this.ui.updateToolStates();
    this.ui.toast(unit.xray ? '壳体透视已开启，可观察塔盘、催化剂床层与管线' : '壳体透视已关闭');
  }

  focusUnit(id = this.state.selectedId) {
    const preset = this.plant?.focusPreset(id);
    if (!preset) return;
    this.moveCamera(preset, this.reducedMotion ? 1 : 1250);
  }

  resetView() {
    this.state.autoRotate = false;
    this.controls.autoRotate = false;
    this.state.stage = 'all';
    this.ui.setStage('all');
    this.plant.flowSystem.setFilter('all');
    this.setView('overview');
    this.ui.updateToolStates();
    this.ui.toast('视角与工艺筛选已复位');
  }

  toggleAutoRotate() {
    this.state.autoRotate = !this.state.autoRotate;
    this.controls.autoRotate = this.state.autoRotate;
    this.ui.updateToolStates();
    this.ui.toast(this.state.autoRotate ? '自动环绕已开启' : '自动环绕已关闭');
  }

  toggleFlow() {
    this.state.flowVisible = !this.state.flowVisible;
    this.plant.flowSystem.setVisible(this.state.flowVisible);
    this.ui.updateToolStates();
    this.ui.toast(this.state.flowVisible ? '物料流粒子已显示' : '物料流粒子已隐藏，工艺管线仍保留');
  }

  toggleTheme() {
    this.state.day = !this.state.day;
    document.body.classList.toggle('day-theme', this.state.day);
    const day = this.state.day;
    this.scene.background.set(day ? 0xadc2c8 : 0x0a1820);
    this.scene.fog.color.set(day ? 0xadc2c8 : 0x0a1820);
    this.scene.fog.density = day ? 0.0021 : 0.00265;
    this.skyMaterial.uniforms.uDay.value = day ? 1 : 0;
    this.hemisphere.intensity = day ? 2.35 : 1.65;
    this.sun.intensity = day ? 3.65 : 3.15;
    this.sun.color.set(day ? 0xfff0d7 : 0xffd2a1);
    this.fill.intensity = day ? 0.9 : 0.72;
    this.renderer.toneMappingExposure = day ? 1.0 : 1.06;
    this.plant.setTheme(day);
    this.ui.toast(day ? '昼间工业光照' : '黄昏工业光照');
  }

  setLoad(value) {
    this.state.load = value;
    this.plant?.flowSystem.setLoad(value);
    this.ui.setLoad(value);
  }

  setSpeed(value) {
    this.state.speed = value;
    this.plant?.flowSystem.setSpeed(value);
    this.ui.setSpeed(value);
  }

  async captureView() {
    if (this.bloom.enabled) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
    this.renderer.domElement.toBlob((blob) => {
      if (!blob) {
        this.ui.toast('视图保存失败，请重试');
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `nexus-refinery-${new Date().toISOString().slice(0, 10)}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      this.ui.toast('当前三维视图已保存为 PNG');
    }, 'image/png');
  }

  async toggleFullscreen() {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      this.ui.toast('当前浏览器不允许进入全屏');
    }
  }

  startTour(id) {
    const tour = TOURS.find((item) => item.id === id);
    if (!tour) return;
    this.state.tour = tour;
    this.state.tourIndex = 0;
    this.ui.showTour(tour, 0);
    this.runTourStep();
  }

  stepTour(delta) {
    if (!this.state.tour) return;
    const next = this.state.tourIndex + delta;
    if (next >= this.state.tour.steps.length) {
      this.closeTour();
      this.ui.toast('导览完成 · 可继续自由探索或拆解设备');
      return;
    }
    if (next < 0) return;
    this.state.tourIndex = next;
    this.ui.showTour(this.state.tour, next);
    this.runTourStep();
  }

  runTourStep() {
    const step = this.state.tour.steps[this.state.tourIndex];
    this.htn.stop();
    this.htn.run(this.htn.compoundTour(this.state.tour, this.state.tourIndex), { delay: this.reducedMotion ? 0 : 80 });
  }

  closeTour() {
    this.htn?.stop();
    this.state.tour = null;
    this.ui.hideTour();
  }

  moveCamera(preset, duration = 1050) {
    if (!preset) return;
    if (duration <= 1 || this.reducedMotion) {
      this.camera.position.copy(preset.position);
      this.controls.target.copy(preset.target);
      this.controls.update();
      this.cameraTween = null;
      return;
    }
    this.cameraTween = {
      fromPosition: this.camera.position.clone(),
      fromTarget: this.controls.target.clone(),
      toPosition: preset.position.clone(),
      toTarget: preset.target.clone(),
      elapsed: 0,
      duration
    };
  }

  updateCamera(delta) {
    if (!this.cameraTween) return;
    this.cameraTween.elapsed += delta * 1000;
    const t = Math.min(1, this.cameraTween.elapsed / this.cameraTween.duration);
    const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    this.camera.position.lerpVectors(this.cameraTween.fromPosition, this.cameraTween.toPosition, eased);
    this.controls.target.lerpVectors(this.cameraTween.fromTarget, this.cameraTween.toTarget, eased);
    if (t >= 1) this.cameraTween = null;
  }

  updateLabels() {
    if (!this.plant) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const result = [];
    for (const label of this.plant.getLabels()) {
      this.projected.copy(label.anchor).project(this.camera);
      const visible = this.projected.z > -1 && this.projected.z < 1 && Math.abs(this.projected.x) < 1.08 && Math.abs(this.projected.y) < 0.94;
      result.push({
        id: label.id,
        x: (this.projected.x * 0.5 + 0.5) * width,
        y: (-this.projected.y * 0.5 + 0.5) * height - 18,
        visible
      });
    }
    this.ui.positionLabels(result);
  }

  resize() {
    this.mobile = window.matchMedia('(max-width: 820px)').matches;
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.mobile ? 1.35 : 1.7));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.composer.setSize(window.innerWidth, window.innerHeight);
    this.bloom.enabled = !this.mobile;
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    this.timer.update();
    const delta = Math.min(this.timer.getDelta(), 0.05);
    this.updateCamera(delta);
    this.controls.update();
    this.plant.update(delta);
    this.updateLabels();
    this.ui.updateMapCamera(this.controls.target);
    if (this.bloom.enabled) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
    this.frameCount += 1;
    const now = performance.now();
    if (now - this.fpsTime > 700) {
      const fps = Math.round(this.frameCount * 1000 / (now - this.fpsTime));
      document.querySelector('#fps-value').textContent = `${fps} FPS`;
      this.frameCount = 0;
      this.fpsTime = now;
    }
  }
}

new RefineryApp();
