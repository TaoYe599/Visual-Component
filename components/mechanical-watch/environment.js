import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function circleLine(radius, color, opacity = 0.3, segments = 128) {
  const points = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
  }
  return new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
  );
}

export function createEnvironment({ scene, renderer }) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envTarget = pmrem.fromScene(room, 0.04);
  scene.environment = envTarget.texture;
  room.dispose();
  pmrem.dispose();

  const hemi = new THREE.HemisphereLight('#bde9ef', '#071017', 1.9);
  scene.add(hemi);
  const key = new THREE.DirectionalLight('#f4fbff', 4.1);
  key.position.set(32, 68, 42);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -70;
  key.shadow.camera.right = 70;
  key.shadow.camera.top = 90;
  key.shadow.camera.bottom = -90;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 190;
  key.shadow.bias = -0.00035;
  key.shadow.normalBias = 0.035;
  scene.add(key);
  const fill = new THREE.DirectionalLight('#82d9e5', 2.0);
  fill.position.set(-45, 24, 18);
  scene.add(fill);
  const rim = new THREE.DirectionalLight('#ffd79a', 2.6);
  rim.position.set(10, 30, -60);
  scene.add(rim);
  const accent = new THREE.PointLight('#4de4da', 42, 120, 1.6);
  accent.position.set(-28, 16, -18);
  scene.add(accent);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 420),
    new THREE.ShadowMaterial({ color: '#000000', opacity: 0.24, depthWrite: false }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -20;
  ground.receiveShadow = true;
  scene.add(ground);

  const grid = new THREE.GridHelper(300, 60, '#2b6c70', '#16383e');
  grid.position.y = -19.94;
  grid.material.transparent = true;
  grid.material.opacity = 0.24;
  grid.material.depthWrite = false;
  scene.add(grid);

  const rings = new THREE.Group();
  rings.position.y = -19.88;
  for (const radius of [25, 43, 68, 96]) rings.add(circleLine(radius, '#4bbdb7', radius === 25 ? 0.34 : 0.14));
  scene.add(rings);

  const stageRing = circleLine(27.5, '#6ff5e7', 0.58, 160);
  stageRing.position.y = -19.8;
  scene.add(stageRing);

  const particleCount = 180;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    const radius = 35 + Math.random() * 125;
    const angle = Math.random() * Math.PI * 2;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = -12 + Math.random() * 85;
    positions[i * 3 + 2] = Math.sin(angle) * radius;
  }
  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particleMaterial = new THREE.PointsMaterial({ color: '#8adbd7', size: 0.22, transparent: true, opacity: 0.42, depthWrite: false, sizeAttenuation: true });
  const particles = new THREE.Points(particleGeometry, particleMaterial);
  scene.add(particles);

  scene.fog = new THREE.Fog('#050b10', 145, 310);
  let stateThemeK = 0;

  return {
    setTheme(k) {
      stateThemeK = k;
      hemi.color.set('#bde9ef').lerp(new THREE.Color('#ffffff'), k);
      hemi.groundColor.set('#071017').lerp(new THREE.Color('#c8cec9'), k);
      hemi.intensity = THREE.MathUtils.lerp(1.9, 2.25, k);
      key.color.set('#f4fbff').lerp(new THREE.Color('#fffaf0'), k);
      key.intensity = THREE.MathUtils.lerp(4.1, 3.4, k);
      fill.color.set('#82d9e5').lerp(new THREE.Color('#dce9ef'), k);
      fill.intensity = THREE.MathUtils.lerp(2.0, 1.25, k);
      rim.color.set('#ffd79a').lerp(new THREE.Color('#ffffff'), k);
      rim.intensity = THREE.MathUtils.lerp(2.6, 1.6, k);
      accent.intensity = THREE.MathUtils.lerp(42, 8, k);
      grid.material.color.set('#2b6c70').lerp(new THREE.Color('#a7b6b4'), k);
      grid.material.opacity = THREE.MathUtils.lerp(0.24, 0.17, k);
      ground.material.opacity = THREE.MathUtils.lerp(0.24, 0.1, k);
      particleMaterial.color.set('#8adbd7').lerp(new THREE.Color('#8ca7a5'), k);
      particleMaterial.opacity = THREE.MathUtils.lerp(0.42, 0.18, k);
      rings.children.forEach((ring, index) => {
        ring.material.color.set(index === 0 ? '#4bbdb7' : '#2b6c70').lerp(new THREE.Color('#a5b5b2'), k);
        ring.material.opacity = THREE.MathUtils.lerp(index === 0 ? 0.25 : 0.11, index === 0 ? 0.18 : 0.08, k);
      });
      stageRing.material.color.set('#6ff5e7').lerp(new THREE.Color('#5f9e98'), k);
      stageRing.material.opacity = THREE.MathUtils.lerp(0.58, 0.25, k);
      scene.fog.color.set('#050b10').lerp(new THREE.Color('#eef1ed'), k);
    },
    setBackView(back) {
      ground.visible = !back;
      grid.visible = !back;
      rings.visible = !back;
      stageRing.visible = !back;
      particles.visible = !back;
    },
    update(time) {
      particles.rotation.y = time * 0.008;
      stageRing.material.opacity = (stateThemeK > 0.5 ? 0.22 : 0.5) + Math.sin(time * 1.4) * 0.06;
    },
  };
}
