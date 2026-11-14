import * as THREE from 'three';

const SKY_VERTEX = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = normalize(position);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uGlow;
  uniform float uAurora;
  uniform float uTime;
  varying vec3 vDirection;

  void main() {
    vec3 d = normalize(vDirection);
    float h = clamp(d.y * 0.78 + 0.22, 0.0, 1.0);
    vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.78, h));
    float belt = smoothstep(-0.035, 0.07, d.y) * (1.0 - smoothstep(0.25, 0.5, d.y));
    float wave = sin(d.x * 13.0 + d.z * 5.0 + uTime * 0.018) * 0.5 + 0.5;
    float wave2 = sin(d.z * 17.0 - d.x * 7.0 - uTime * 0.012) * 0.5 + 0.5;
    col += uGlow * belt * (0.11 + wave * wave2 * 0.12) * uAurora;
    float sun = pow(max(dot(d, normalize(vec3(0.45, 0.11, 0.46))), 0.0), 38.0);
    col += uGlow * sun * 0.16 * uAurora;
    gl_FragColor = vec4(col, 1.0);
  }
`;

function radialTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)', size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(0.22, inner);
  gradient.addColorStop(0.55, inner.replace(/,1\)$/, ',0.32)'));
  gradient.addColorStop(1, outer);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function ridgeGeometry(radius, segments, height, jaggedness, seed) {
  const positions = [];
  const indices = [];
  const phase = seed * 1.73;
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const wave =
      Math.sin(a * 3 + phase) * 0.34 +
      Math.sin(a * 7 - phase * 0.7) * 0.23 +
      Math.sin(a * 13 + 1.8) * 0.12 +
      Math.sin(a * 23 + phase) * 0.06;
    const ridge = height * (0.52 + wave * jaggedness);
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius;
    positions.push(x, -16, z, x, ridge, z);
    if (i < segments) {
      const n = i * 2;
      indices.push(n, n + 2, n + 1, n + 2, n + 3, n + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function ringsGeometry(rings, radialLines = 32) {
  const positions = [];
  for (const ring of rings) {
    const segments = Math.max(64, Math.round(ring.radius * 1.3));
    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      positions.push(
        Math.cos(a0) * ring.radius,
        ring.y,
        Math.sin(a0) * ring.radius,
        Math.cos(a1) * ring.radius,
        ring.y,
        Math.sin(a1) * ring.radius,
      );
    }
  }
  for (let i = 0; i < radialLines; i++) {
    const angle = (i / radialLines) * Math.PI * 2;
    positions.push(
      Math.cos(angle) * 90,
      0.04,
      Math.sin(angle) * 90,
      Math.cos(angle) * 330,
      0.04,
      Math.sin(angle) * 330,
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

function dustGeometry(count, radius, height) {
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = Math.sqrt(Math.random()) * radius;
    const a = Math.random() * Math.PI * 2;
    positions[i * 3] = Math.cos(a) * r;
    positions[i * 3 + 1] = Math.random() * height;
    positions[i * 3 + 2] = Math.sin(a) * r;
    velocities[i * 3] = (Math.random() - 0.5) * 0.8;
    velocities[i * 3 + 1] = 0.25 + Math.random() * 0.65;
    velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.8;
  }
  return { positions, velocities };
}

function makeServiceTruck(materials, x, z, rotation) {
  const truck = new THREE.Group();
  truck.position.set(x, 0, z);
  truck.rotation.y = rotation;
  const body = new THREE.Mesh(new THREE.BoxGeometry(9, 3.2, 3.8), materials.shellDark);
  body.position.y = 1.8;
  truck.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(3.1, 2.4, 3.4), materials.shellMid);
  cab.position.set(3.7, 2.1, 0);
  truck.add(cab);
  for (const side of [-1, 1]) {
    for (const front of [-1, 1]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.55, 12), materials.rubber);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(front * 3.1, 1.15, side * 1.9);
      truck.add(wheel);
    }
  }
  for (const side of [-1, 1]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.35, 0.8), materials.glowWhite);
    lamp.position.set(5.3, 1.9, side * 1.0);
    truck.add(lamp);
  }
  return truck;
}

function makeWatchtower(materials, glowTexture, x, z, rotation) {
  const mast = new THREE.Group();
  mast.position.set(x, 0, z);
  mast.rotation.y = rotation;
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.23, 17, 5), materials.steel);
    leg.position.set(Math.cos(angle) * 1.1, 8.5, Math.sin(angle) * 1.1);
    leg.rotation.z = Math.cos(angle) * 0.055;
    mast.add(leg);
  }
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.06, 4, 16), materials.steel);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 4 + i * 3.5;
    mast.add(ring);
  }
  const head = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.5, 0.9), materials.glowWhite);
  head.position.y = 17.1;
  mast.add(head);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture,
    color: '#eafcff',
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  glow.position.set(0, 17.2, 0);
  glow.scale.set(9, 9, 1);
  mast.add(glow);
  return mast;
}

export function buildEnvironment(scene, materials) {
  const root = new THREE.Group();
  root.name = 'environment';
  scene.add(root);

  const skyUniforms = {
    uTop: { value: new THREE.Color('#01050a') },
    uHorizon: { value: new THREE.Color('#12222a') },
    uGlow: { value: new THREE.Color('#5de6f1') },
    uAurora: { value: 1 },
    uTime: { value: 0 },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1300, 48, 28),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  sky.renderOrder = -10;
  root.add(sky);

  const starTexture = radialTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)', 64);
  const starCount = 1200;
  const starPositions = new Float32Array(starCount * 3);
  const starSizes = new Float32Array(starCount);
  for (let i = 0; i < starCount; i++) {
    const y = Math.random() * 0.92 + 0.03;
    const phi = Math.random() * Math.PI * 2;
    const r = 1120;
    const horizontal = Math.sqrt(1 - y * y);
    starPositions[i * 3] = Math.cos(phi) * horizontal * r;
    starPositions[i * 3 + 1] = y * r;
    starPositions[i * 3 + 2] = Math.sin(phi) * horizontal * r;
    starSizes[i] = Math.random() * 2.5 + 0.6;
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeometry.setAttribute('size', new THREE.BufferAttribute(starSizes, 1));
  const starMaterial = new THREE.PointsMaterial({
    color: '#cdeaf2',
    size: 1.8,
    map: starTexture,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
    fog: false,
  });
  const stars = new THREE.Points(starGeometry, starMaterial);
  root.add(stars);

  // The ground is intentionally sparse: the structure and its scale markers
  // should carry the scene, not a decorative grid.
  const groundMaterial = materials.terrain;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(900, 160), groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.3;
  ground.receiveShadow = true;
  root.add(ground);
  const innerPad = new THREE.Mesh(new THREE.RingGeometry(86, 365, 160), materials.terrainFar);
  innerPad.rotation.x = -Math.PI / 2;
  innerPad.position.y = -0.18;
  innerPad.receiveShadow = true;
  root.add(innerPad);

  const ridgeMaterialNear = new THREE.MeshStandardMaterial({
    color: '#0b1215',
    roughness: 0.98,
    metalness: 0.02,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const ridgeMaterialFar = new THREE.MeshStandardMaterial({
    color: '#111b1f',
    roughness: 1,
    metalness: 0,
    flatShading: true,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.75,
  });
  const ridgeNear = new THREE.Mesh(ridgeGeometry(470, 90, 36, 0.24, 2.1), ridgeMaterialNear);
  ridgeNear.position.y = -2;
  root.add(ridgeNear);
  const ridgeFar = new THREE.Mesh(ridgeGeometry(720, 120, 72, 0.18, 5.3), ridgeMaterialFar);
  ridgeFar.position.y = -7;
  root.add(ridgeFar);

  // Distant industrial silhouettes around the perimeter.
  const skyline = new THREE.Group();
  root.add(skyline);
  const facilities = [
    [-190, -210, 14, 24, 33],
    [215, -222, 9, 16, 26],
    [178, 156, 11, 12, 20],
    [-235, 112, 16, 12, 18],
    [252, 36, 8, 12, 17],
  ];
  for (const [x, z, rb, rt, h] of facilities) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 10, 1), materials.terrainFar);
    tower.position.set(x, h / 2, z);
    tower.castShadow = false;
    skyline.add(tower);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rt + 1.4, 0.25, 4, 20), materials.glow);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, h * 0.76, z);
    ring.material = materials.glow;
    skyline.add(ring);
  }
  // Two distant engine plumes: just enough worldbuilding to anchor the horizon.
  const plumeTexture = radialTexture('rgba(139,245,255,0.85)', 'rgba(139,245,255,0)', 128);
  const horizonMaterial = new THREE.MeshBasicMaterial({
    color: '#7bdbe7',
    transparent: true,
    opacity: 0.055,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    map: plumeTexture,
    side: THREE.DoubleSide,
  });
  for (const [x, z, h] of [[-420, 290, 135], [510, -245, 105], [-540, -420, 90]]) {
    const plume = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 12, h, 12, 1, true), horizonMaterial);
    plume.position.set(x, h / 2 + 6, z);
    root.add(plume);
  }

  // Ground rings and the cardinal service lines read as a surveyed facility.
  const lineMaterial = new THREE.LineBasicMaterial({
    color: '#70d7e4',
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const lines = new THREE.LineSegments(
    ringsGeometry([
      { radius: 101, y: 0.04 },
      { radius: 128, y: 0.04 },
      { radius: 206, y: 0.04 },
      { radius: 332, y: 0.04 },
    ], 24),
    lineMaterial,
  );
  root.add(lines);

  // Floodlight masts, service vehicles and container stacks give human scale.
  const watchtowers = [];
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + 0.24;
    const radius = 112 + (i % 2) * 14;
    const tower = makeWatchtower(
      materials,
      starTexture,
      Math.cos(angle) * radius,
      Math.sin(angle) * radius,
      -angle,
    );
    root.add(tower);
    watchtowers.push(tower);
  }
  for (const [x, z, rot] of [[-120, 74, 0.7], [130, 84, -0.3], [-108, -111, 2.2], [118, -138, -1.1]]) {
    root.add(makeServiceTruck(materials, x, z, rot));
  }
  const cratePositions = [
    [-132, 16, -15, 8.5, 3.6, 5],
    [-140, 14, -9, 7.2, 4.4, 4],
    [125, 18, 74, 10, 4.2, 5],
  ];
  for (const [x, z, y, w, h, d] of cratePositions) {
    const crate = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), materials.shellDark);
    crate.position.set(x, h / 2, z);
    crate.castShadow = true;
    crate.receiveShadow = true;
    root.add(crate);
    const top = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 0.22, d * 0.82), materials.hazard);
    top.position.set(x, h + 0.02, z);
    root.add(top);
  }

  // A soft ground halo hides the transition between base pad and terrain.
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(520, 520),
    new THREE.MeshBasicMaterial({
      map: radialTexture('rgba(79,156,167,0.35)', 'rgba(0,0,0,0)', 256),
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.06;
  root.add(halo);

  // Atmosphere: a low drift of frozen dust / steam around the base.
  const dust = dustGeometry(680, 190, 155);
  const dustGeometryBuffer = new THREE.BufferGeometry();
  dustGeometryBuffer.setAttribute('position', new THREE.BufferAttribute(dust.positions, 3));
  const dustMaterial = new THREE.PointsMaterial({
    color: '#9dced8',
    size: 0.85,
    map: starTexture,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const dustPoints = new THREE.Points(dustGeometryBuffer, dustMaterial);
  root.add(dustPoints);

  const lights = {
    hemi: new THREE.HemisphereLight('#a8d7e6', '#090d10', 0.82),
    key: new THREE.DirectionalLight('#eaf5ff', 2.2),
    rim: new THREE.DirectionalLight('#54d5e5', 2.5),
    warm: new THREE.DirectionalLight('#ffb06b', 0.62),
    fill: new THREE.DirectionalLight('#6b8fa1', 0.38),
  };
  lights.key.position.set(-175, 255, 150);
  lights.key.castShadow = true;
  lights.key.shadow.mapSize.set(2048, 2048);
  lights.key.shadow.camera.left = -220;
  lights.key.shadow.camera.right = 220;
  lights.key.shadow.camera.top = 300;
  lights.key.shadow.camera.bottom = -30;
  lights.key.shadow.camera.near = 20;
  lights.key.shadow.camera.far = 700;
  lights.key.shadow.bias = -0.0004;
  lights.key.shadow.normalBias = 1.1;
  lights.rim.position.set(230, 185, -220);
  lights.warm.position.set(-160, 55, -100);
  lights.fill.position.set(60, 80, 280);
  for (const light of Object.values(lights)) root.add(light);
  const baseLight = new THREE.PointLight('#78e7f5', 0.8, 230, 1.8);
  baseLight.position.set(0, 10, 0);
  root.add(baseLight);

  const darkSky = {
    top: new THREE.Color('#01060a'),
    horizon: new THREE.Color('#172a31'),
    glow: new THREE.Color('#5fe8f5'),
    glowStrength: 1,
  };
  const lightSky = {
    top: new THREE.Color('#f2efe8'),
    horizon: new THREE.Color('#cbc6ba'),
    glow: new THREE.Color('#fff1d8'),
    glowStrength: 0.08,
  };
  const tempColor = new THREE.Color();
  const theme = {
    apply(t) {
      skyUniforms.uTop.value.copy(darkSky.top).lerp(lightSky.top, t);
      skyUniforms.uHorizon.value.copy(darkSky.horizon).lerp(lightSky.horizon, t);
      skyUniforms.uGlow.value.copy(darkSky.glow).lerp(lightSky.glow, t);
      skyUniforms.uAurora.value = THREE.MathUtils.lerp(darkSky.glowStrength, lightSky.glowStrength, t);
      starMaterial.opacity = THREE.MathUtils.lerp(0.8, 0, t);
      starMaterial.size = THREE.MathUtils.lerp(1.8, 0.1, t);
      ridgeMaterialNear.color.copy(tempColor.set('#0b1215').lerp(new THREE.Color('#c9c4b8'), t));
      ridgeMaterialFar.color.copy(tempColor.set('#111b1f').lerp(new THREE.Color('#bdb7aa'), t));
      ridgeMaterialFar.opacity = THREE.MathUtils.lerp(0.75, 0.6, t);
      lineMaterial.color.set(t > 0.5 ? '#425c60' : '#70d7e4');
      lineMaterial.opacity = THREE.MathUtils.lerp(0.2, 0.12, t);
      halo.material.opacity = THREE.MathUtils.lerp(0.18, 0.035, t);
      dustMaterial.color.set(t > 0.5 ? '#504a42' : '#9dced8');
      dustMaterial.opacity = THREE.MathUtils.lerp(0.3, 0.13, t);
      dustMaterial.blending = t > 0.5 ? THREE.NormalBlending : THREE.AdditiveBlending;
      lights.hemi.intensity = THREE.MathUtils.lerp(0.82, 0.95, t);
      lights.key.intensity = THREE.MathUtils.lerp(2.2, 2.35, t);
      lights.rim.intensity = THREE.MathUtils.lerp(2.5, 0.24, t);
      lights.warm.intensity = THREE.MathUtils.lerp(0.62, 0.1, t);
      lights.fill.intensity = THREE.MathUtils.lerp(0.38, 0.38, t);
      baseLight.intensity = THREE.MathUtils.lerp(0.8, 0.1, t);
      horizonMaterial.opacity = THREE.MathUtils.lerp(0.055, 0, t);
      skyline.traverse((object) => {
        if (object.isMesh && object.material?.isMeshStandardMaterial) object.material.needsUpdate = true;
      });
      dustMaterial.needsUpdate = true;
    },
  };

  const state = {
    dust,
    dustBuffer: dustGeometryBuffer,
    dustPoints,
    theme,
    lights,
    skyUniforms,
    starMaterial,
    baseLight,
  };

  return {
    root,
    theme,
    lights,
    state,
    update(dt, time, energy = 0) {
      skyUniforms.uTime.value = time;
      stars.rotation.y = time * 0.0012;
      dustPoints.rotation.y = time * 0.0015;
      const positions = dustGeometryBuffer.attributes.position.array;
      const speed = 1 + energy * 2.6;
      for (let i = 0; i < positions.length / 3; i++) {
        positions[i * 3] += dust.velocities[i * 3] * dt * speed;
        positions[i * 3 + 1] += dust.velocities[i * 3 + 1] * dt * speed;
        positions[i * 3 + 2] += dust.velocities[i * 3 + 2] * dt * speed;
        if (positions[i * 3 + 1] > 175) {
          positions[i * 3 + 1] = Math.random() * 3;
          const a = Math.random() * Math.PI * 2;
          const r = Math.sqrt(Math.random()) * 190;
          positions[i * 3] = Math.cos(a) * r;
          positions[i * 3 + 2] = Math.sin(a) * r;
        }
      }
      dustGeometryBuffer.attributes.position.needsUpdate = true;
      for (let i = 0; i < watchtowers.length; i++) {
        watchtowers[i].children.forEach((child) => {
          if (child.isSprite) child.material.opacity = 0.38 + Math.sin(time * 1.4 + i) * 0.12;
        });
      }
    },
  };
}
