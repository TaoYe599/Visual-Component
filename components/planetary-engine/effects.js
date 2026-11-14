import * as THREE from 'three';

const PLUME_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const PLUME_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uPower;
  uniform float uSeed;
  uniform float uOpacity;
  uniform float uLight;
  uniform vec3 uBase;
  uniform vec3 uMid;
  uniform vec3 uTip;
  uniform vec3 uLightBase;
  uniform vec3 uLightMid;
  uniform vec3 uLightTip;
  varying vec2 vUv;
  varying vec3 vNormalW;
  varying vec3 vViewDir;

  float hash(float n) { return fract(sin(n) * 43758.5453); }

  void main() {
    float v = vUv.y;
    float around = vUv.x * 6.2831853;
    float stripe = sin(around * 9.0 + v * 34.0 - uTime * (5.0 + uSeed)) * 0.5 + 0.5;
    float braid = sin(v * 49.0 - uTime * 8.4 + uSeed * 13.0 + sin(around * 3.0) * 1.2) * 0.5 + 0.5;
    float grain = hash(floor(v * 96.0) + floor(around * 19.0) + uSeed) * 0.32;
    float facing = pow(1.0 - abs(dot(normalize(vNormalW), normalize(vViewDir))), 1.5);
    float throat = smoothstep(0.0, 0.09, v);
    float fade = 1.0 - smoothstep(0.42, 1.0, v);
    float alpha = (0.06 + stripe * 0.18 + braid * 0.11 + grain * 0.12 + facing * 0.2) * fade * throat;
    alpha *= uOpacity * uPower * mix(1.0, 1.38, uLight);
    vec3 base = mix(uBase, uLightBase, uLight);
    vec3 mid = mix(uMid, uLightMid, uLight);
    vec3 tip = mix(uTip, uLightTip, uLight);
    vec3 col = mix(base, mid, smoothstep(0.0, 0.16, v));
    col = mix(col, tip, smoothstep(0.18, 0.82, v));
    col += vec3(0.18, 0.15, 0.08) * stripe * fade * uPower * (1.0 - uLight * 0.65);
    gl_FragColor = vec4(col, alpha);
  }
`;

const SPARK_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  varying float vAlpha;
  void main() {
    vAlpha = aAlpha;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (240.0 / max(-mv.z, 1.0));
    gl_Position = projectionMatrix * mv;
  }
`;

const SPARK_FRAGMENT = /* glsl */ `
  uniform float uLight;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float alpha = smoothstep(0.5, 0.05, d) * vAlpha;
    if (alpha < 0.01) discard;
    vec3 hot = mix(vec3(1.0, 0.84, 0.45), vec3(0.55, 0.96, 1.0), 0.72);
    vec3 ink = mix(vec3(0.85, 0.42, 0.2), vec3(0.2, 0.48, 0.55), 0.72);
    gl_FragColor = vec4(mix(hot, ink, uLight), alpha * mix(1.0, 0.58, uLight));
  }
`;

function makePlumeMaterial(time, power, opacity, seed, base, mid, tip) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: time,
      uPower: power,
      uOpacity: { value: opacity },
      uSeed: { value: seed },
      uLight: { value: 0 },
      uBase: { value: new THREE.Color(base) },
      uMid: { value: new THREE.Color(mid) },
      uTip: { value: new THREE.Color(tip) },
      uLightBase: { value: new THREE.Color('#ff9a55') },
      uLightMid: { value: new THREE.Color('#238da8') },
      uLightTip: { value: new THREE.Color('#405b63') },
    },
    vertexShader: PLUME_VERTEX,
    fragmentShader: PLUME_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.18, 'rgba(168,248,255,0.95)');
  grad.addColorStop(0.48, 'rgba(70,214,241,0.38)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createShockRing(radius, y, color) {
  const geometry = new THREE.RingGeometry(radius - 0.55, radius, 128);
  const material = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.visible = false;
  return { mesh, material, age: 0, active: false, delay: 0, maxAge: 2.6 };
}

export function createEffects(scene, materials) {
  const root = new THREE.Group();
  root.name = 'engine-effects';
  scene.add(root);
  const texture = glowTexture();
  const time = { value: 0 };
  const power = { value: 0 };
  const plume = new THREE.Group();
  plume.position.set(0, 151, 0);
  plume.visible = false;
  plume.frustumCulled = false;
  root.add(plume);

  const plumeLayers = [];
  const configs = [
    { h: 168, rb: 15, rt: 58, opacity: 0.48, seed: 0.7, base: '#ffc277', mid: '#62e9ff', tip: '#183e7c' },
    { h: 142, rb: 10, rt: 35, opacity: 0.62, seed: 2.1, base: '#fff1c9', mid: '#b6fcff', tip: '#2d88a4' },
    { h: 106, rb: 5, rt: 17, opacity: 0.78, seed: 4.7, base: '#fffdf2', mid: '#e8ffff', tip: '#7ceafb' },
  ];
  for (let i = 0; i < configs.length; i++) {
    const cfg = configs[i];
    const material = makePlumeMaterial(time, power, cfg.opacity, cfg.seed, cfg.base, cfg.mid, cfg.tip);
    const geometry = new THREE.CylinderGeometry(cfg.rt, cfg.rb, cfg.h, 72, 12, true);
    geometry.translate(0, cfg.h / 2, 0);
    const layer = new THREE.Mesh(geometry, material);
    layer.renderOrder = 7 + i;
    layer.frustumCulled = false;
    plume.add(layer);
    plumeLayers.push({ layer, material, cfg, speed: 0.8 + i * 0.37 });
  }

  const throatSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture,
    color: '#baffff',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  throatSprite.position.set(0, 3, 0);
  throatSprite.scale.set(62, 62, 1);
  root.add(throatSprite);

  const throatHot = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture,
    color: '#ffb36a',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  throatHot.position.set(0, 4, 0);
  throatHot.scale.set(31, 31, 1);
  root.add(throatHot);

  const throatLight = new THREE.PointLight('#85f4ff', 0, 310, 1.7);
  throatLight.position.set(0, 156, 0);
  root.add(throatLight);
  const baseLight = new THREE.PointLight('#ffb76b', 0, 160, 1.8);
  baseLight.position.set(0, 24, 0);
  root.add(baseLight);

  const shockRings = [
    createShockRing(90, 0.15, '#6defff'),
    createShockRing(140, 0.18, '#f6c277'),
    createShockRing(24, 152, '#fff1bc'),
    createShockRing(48, 153, '#67e9ff'),
  ];
  for (const shock of shockRings) {
    root.add(shock.mesh);
  }

  // Rising sparks around the nozzle mouth.
  const sparkCount = 240;
  const sparkPositions = new Float32Array(sparkCount * 3);
  const sparkSizes = new Float32Array(sparkCount);
  const sparkAlpha = new Float32Array(sparkCount);
  const sparkLife = new Float32Array(sparkCount);
  const sparkVelocity = new Float32Array(sparkCount * 3);
  for (let i = 0; i < sparkCount; i++) {
    sparkSizes[i] = Math.random() * 4.5 + 1.2;
    sparkLife[i] = Math.random();
    sparkAlpha[i] = 0;
  }
  const sparkGeometry = new THREE.BufferGeometry();
  sparkGeometry.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
  sparkGeometry.setAttribute('aSize', new THREE.BufferAttribute(sparkSizes, 1));
  sparkGeometry.setAttribute('aAlpha', new THREE.BufferAttribute(sparkAlpha, 1));
  const sparkMaterial = new THREE.ShaderMaterial({
    uniforms: { uLight: { value: 0 } },
    vertexShader: SPARK_VERTEX,
    fragmentShader: SPARK_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sparks = new THREE.Points(sparkGeometry, sparkMaterial);
  sparks.frustumCulled = false;
  sparks.renderOrder = 9;
  root.add(sparks);

  let currentPower = 0;
  let targetPower = 0;
  let elapsed = 0;
  let launchBoost = 0;
  let lightTheme = false;

  function applyTheme(light) {
    if (lightTheme === light) return;
    lightTheme = light;
    for (const { material } of plumeLayers) {
      material.uniforms.uLight.value = light ? 1 : 0;
      material.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
      material.needsUpdate = true;
    }
    sparkMaterial.uniforms.uLight.value = light ? 1 : 0;
    sparkMaterial.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
    sparkMaterial.needsUpdate = true;
    throatSprite.material.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
    throatSprite.material.color.set(light ? '#3a8995' : '#baffff');
    throatSprite.material.needsUpdate = true;
    throatHot.material.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
    throatHot.material.color.set(light ? '#b86b36' : '#ffb36a');
    throatHot.material.needsUpdate = true;
    shockRings.forEach((ring, index) => {
      ring.material.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
      ring.material.color.set(light ? (index === 1 ? '#b2733d' : '#2d7983') : (index === 1 ? '#f6c277' : '#6defff'));
      ring.material.needsUpdate = true;
    });
  }

  const resetSpark = (i) => {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * 28 + 8;
    sparkPositions[i * 3] = Math.cos(a) * r;
    sparkPositions[i * 3 + 1] = 150 + Math.random() * 8;
    sparkPositions[i * 3 + 2] = Math.sin(a) * r;
    sparkVelocity[i * 3] = Math.cos(a) * (1.2 + Math.random() * 3.8);
    sparkVelocity[i * 3 + 1] = 3.5 + Math.random() * 13;
    sparkVelocity[i * 3 + 2] = Math.sin(a) * (1.2 + Math.random() * 3.8);
    sparkLife[i] = 0.5 + Math.random() * 1.1;
    sparkSizes[i] = Math.random() * 4.6 + 1;
  };

  return {
    root,
    plume,
    launchBoost: 0,
    setTheme(light) {
      applyTheme(!!light);
    },
    setPower(value) {
      targetPower = THREE.MathUtils.clamp(value, 0, 1.6);
    },
    triggerShock() {
      launchBoost = 1;
      shockRings.forEach((ring, i) => {
        ring.active = true;
        ring.age = -i * 0.08;
        ring.mesh.visible = false;
      });
    },
    update(dt, t, options = {}) {
      elapsed += dt;
      time.value = t;
      const shake = options.shake ?? 0;
      targetPower = Math.max(targetPower, 0);
      currentPower += (targetPower - currentPower) * (1 - Math.exp(-4.6 * dt));
      // Slight engine-level flutter, strongest while the plasma is accelerating.
      const flutter = currentPower > 0.01 ? 1 + Math.sin(t * 21) * 0.018 + Math.sin(t * 43.7) * 0.009 : 1;
      power.value = currentPower * flutter * (1 + shake * 0.035);
      plume.visible = power.value > 0.008 && !options.hidePlume;
      plume.scale.set(1 + shake * 0.02, flutter * (1 + launchBoost * 0.06), 1 + shake * 0.02);
      plume.rotation.y = t * 0.055;
      plumeLayers.forEach(({ material, layer, speed, cfg }, i) => {
        material.uniforms.uTime.value = t * (0.9 + i * 0.08);
        material.uniforms.uPower.value = power.value;
        material.uniforms.uOpacity.value = cfg.opacity * (lightTheme ? 1.35 : 1);
        layer.rotation.y = Math.sin(t * speed) * 0.045;
      });
      throatSprite.material.opacity = THREE.MathUtils.clamp(power.value * (lightTheme ? 0.38 : 0.48), 0, 0.62);
      throatSprite.scale.setScalar(42 + power.value * 32 + Math.sin(t * 12) * power.value * 2);
      throatHot.material.opacity = THREE.MathUtils.clamp(power.value * (lightTheme ? 0.26 : 0.33), 0, 0.5);
      throatHot.scale.setScalar(26 + power.value * 18 + Math.sin(t * 8.5) * power.value * 2.3);
      throatLight.intensity = power.value * 8.2;
      baseLight.intensity = currentPower * (1.1 + shake * 2.8);
      sparkGeometry.setDrawRange(0, sparkCount);
      if (currentPower > 0.08) {
        for (let i = 0; i < sparkCount; i++) {
          sparkLife[i] -= dt * (0.45 + currentPower * 0.75);
          if (sparkLife[i] <= 0) resetSpark(i);
          sparkPositions[i * 3] += sparkVelocity[i * 3] * dt;
          sparkPositions[i * 3 + 1] += sparkVelocity[i * 3 + 1] * dt;
          sparkPositions[i * 3 + 2] += sparkVelocity[i * 3 + 2] * dt;
          sparkVelocity[i * 3 + 1] -= dt * 1.8;
          sparkAlpha[i] = THREE.MathUtils.clamp(sparkLife[i] * 0.92, 0, 1) * Math.min(1, currentPower * 1.4);
        }
        sparkGeometry.attributes.position.needsUpdate = true;
        sparkGeometry.attributes.aAlpha.needsUpdate = true;
      }
      for (const ring of shockRings) {
        if (!ring.active) continue;
        ring.age += dt;
        if (ring.age < 0) continue;
        ring.mesh.visible = true;
        const p = Math.min(ring.age / ring.maxAge, 1);
        const scale = 0.45 + p * (ring.mesh.geometry.parameters.outerRadius > 60 ? 2.1 : 3.2);
        ring.mesh.scale.set(scale, scale, 1);
        ring.material.opacity = (1 - p) * 0.38;
        if (p >= 1) {
          ring.active = false;
          ring.mesh.visible = false;
        }
      }
      launchBoost *= Math.exp(-dt * 0.55);
    },
    get power() {
      return currentPower;
    },
    get pulse() {
      return launchBoost;
    },
  };
}
