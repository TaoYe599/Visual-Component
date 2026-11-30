import * as THREE from 'three';
import {box, extrudePlan, tube, rng, rand, TAU, lerp} from './geometry.js';
import {L} from './layout.js';

/** One big interior plane per window bay is enough at this scale. */
function groundPlane(parent, w, d, x, z, y, mat, rep, rot = 0) {
  const g = new THREE.PlaneGeometry(w, d, 1, 1);
  g.rotateX(-Math.PI / 2);
  const m = mat.clone();
  if (m.map) {
    m.map = m.map.clone();
    m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping;
    m.map.repeat.set(w * rep, d * rep);
    m.map.needsUpdate = true;
  }
  const mesh = new THREE.Mesh(g, m);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rot;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function sidewalkShape() {
  const h = L.roadStart + 0.15;
  const r = L.curbR;
  const s = new THREE.Shape();
  s.moveTo(-L.half, -h);
  s.lineTo(h - r, -h);
  s.absarc(h - r, -h + r, r, -Math.PI / 2, 0, false);
  s.lineTo(h, L.half);
  s.lineTo(-L.half, L.half);
  s.closePath();
  return s;
}

export function buildGround(scene, M, T) {
  const group = new THREE.Group();
  group.name = 'ground';
  scene.add(group);

  // ------------------------------------------------------------------ crust
  const baseShape = new THREE.Shape();
  const H = L.half + 0.12;
  const br = 0.4;
  baseShape.moveTo(-H + br, -H);
  baseShape.lineTo(H - br, -H);
  baseShape.absarc(H - br, -H + br, br, -Math.PI / 2, 0, false);
  baseShape.lineTo(H, H - br);
  baseShape.absarc(H - br, H - br, br, 0, Math.PI / 2, false);
  baseShape.lineTo(-H + br, H);
  baseShape.absarc(-H + br, H - br, br, Math.PI / 2, Math.PI, false);
  baseShape.lineTo(-H, -H + br);
  baseShape.absarc(-H + br, -H + br, br, Math.PI, Math.PI * 1.5, false);
  const crust = extrudePlan(baseShape, 0.34, [M.stoneSide, M.stoneSide], {y: -0.34, curveSegments: 12});
  crust.castShadow = true;
  group.add(crust);

  // ------------------------------------------------------------------ earth
  const earthA = new THREE.Mesh(new THREE.BoxGeometry(23.9, 0.7, 23.9), M.earth);
  earthA.position.y = -0.7;
  const earthB = new THREE.Mesh(new THREE.BoxGeometry(22.8, 0.95, 22.8), M.earth);
  earthB.position.y = -1.5;
  const earthC = new THREE.Mesh(new THREE.BoxGeometry(21.4, 0.7, 21.4), M.earth);
  earthC.position.y = -2.2;
  for (const e of [earthA, earthB, earthC]) {
    e.castShadow = true;
    e.receiveShadow = true;
    group.add(e);
  }
  // roots spilling out of the cut
  const rr = rng(21);
  for (let i = 0; i < 9; i++) {
    const side = Math.floor(rr() * 4);
    const t = rand(rr, -0.42, 0.42) * L.half * 2;
    const x = side === 0 ? t : side === 1 ? t : side === 2 ? L.half * 0.86 : -L.half * 0.86;
    const z = side === 0 ? L.half * 0.86 : side === 1 ? -L.half * 0.86 : t;
    const pts = [
      [x, -2.1, z],
      [x + rand(rr, -0.5, 0.5), -2.6, z + rand(rr, -0.5, 0.5)],
      [x + rand(rr, -1.0, 1.0), -3.25, z + rand(rr, -1.0, 1.0)],
    ];
    tube(group, pts, rand(rr, 0.035, 0.075), M.roots, {segments: 10, radial: 5, taper: {length: 0.6, amount: 0.9}});
  }

  // ------------------------------------------------------------------- road
  groundPlane(group, 6.9, 24.8, 9.0, 0, L.roadY, M.asphalt, 0.32);
  groundPlane(group, 24.8, 6.9, 0, 9.0, L.roadY, M.asphalt, 0.32);

  // gutter shadow line where the kerb meets the asphalt
  groundPlane(group, 0.34, 18.4, 0, 6.9, L.roadY + 0.004, M.gutter, 1, 0);
  groundPlane(group, 18.4, 0.34, 6.9, 0, L.roadY + 0.004, M.gutter, 1, 0);

  // ----------------------------------------------------------------- kerbs
  // two stone lips sit above the asphalt and read as the kerb edge
  box(group, 19.0, 0.12, 0.16, -2.8, L.roadY + 0.06, L.roadStart - 0.02, M.curb, {shadow: false});
  box(group, 0.16, 0.12, 19.0, L.roadStart - 0.02, L.roadY + 0.06, -2.8, M.curb, {shadow: false});

  // ----------------------------------------------------------------- walk
  const walk = extrudePlan(sidewalkShape(), L.walkY, [M.stone, M.stoneSide], {
    y: 0,
    curveSegments: 28,
  });
  walk.receiveShadow = true;
  group.add(walk);

  // a slim stone coping around the two cut road edges
  box(group, 0.22, 0.09, 24.9, L.half + 0.02, 0.055, 0, M.stoneSide, {shadow: false});
  box(group, 24.9, 0.09, 0.22, 0, 0.055, L.half + 0.02, M.stoneSide, {shadow: false});

  // ---------------------------------------------------------- road markings
  const paint = (w, d, x, z) => box(group, w, 0.012, d, x, L.roadY + 0.012, z, M.paint, {shadow: false});
  for (let x = -10.6; x <= 10.6; x += 4.0) paint(1.9, 0.13, x, 9.6);
  for (let z = -10.6; z <= 10.6; z += 4.0) paint(0.13, 1.9, 9.6, z);

  // ---------------------------------------------------------------- drains
  const grate = (x, z, rot) => {
    const g = new THREE.Group();
    g.position.set(x, L.roadY + 0.005, z);
    g.rotation.y = rot;
    group.add(g);
    box(g, 1.15, 0.03, 0.62, 0, 0.0, 0, M.grate, {shadow: false});
    for (let i = 0; i < 7; i++) box(g, 0.92, 0.016, 0.042, 0, 0.02, -0.24 + i * 0.08, M.blackGloss, {shadow: false});
    box(g, 1.02, 0.014, 0.5, 0, 0.006, 0, M.metalDarkSoft, {shadow: false});
  };
  grate(-7.6, 7.85, 0);
  grate(-1.2, 7.85, 0);
  grate(7.85, -2.6, Math.PI / 2);

  // --------------------------------------------------------------- tree pits
  const pits = [];
  for (const t of L.trees) {
    const [x, z] = t.pos;
    const s = t.scale > 1.25 ? 2.5 : 2.0;
    const g = new THREE.Group();
    g.position.set(x, L.walkY, z);
    group.add(g);
    const w = s;
    // stone frame
    box(g, w + 0.34, 0.1, 0.18, 0, 0.01, w / 2 + 0.08, M.curb, {shadow: false});
    box(g, w + 0.34, 0.1, 0.18, 0, 0.01, -w / 2 - 0.08, M.curb, {shadow: false});
    box(g, 0.18, 0.1, w, w / 2 + 0.08, 0.01, 0, M.curb, {shadow: false});
    box(g, 0.18, 0.1, w, -w / 2 - 0.08, 0.01, 0, M.curb, {shadow: false});
    // soil
    box(g, w, 0.02, w, 0, 0.012, 0, M.soil, {shadow: false});
    // a few pebbles / clods
    const r = rng(t.seed + 5);
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(rand(r, 0.02, 0.06), 0), M.soil);
      m.position.set(rand(r, -w / 2, w / 2), 0.03, rand(r, -w / 2, w / 2));
      m.rotation.set(r() * 3, r() * 3, r() * 3);
      m.castShadow = false;
      g.add(m);
    }
    pits.push({x, z, size: w});
  }

  // ------------------------------------------------------- fallen petals
  const petalGeo = new THREE.PlaneGeometry(0.085, 0.125);
  petalGeo.rotateX(-Math.PI / 2);
  const petalMesh = new THREE.InstancedMesh(petalGeo, M.petal, 3100);
  petalMesh.receiveShadow = true;
  petalMesh.castShadow = false;
  petalMesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const r = rng(1862);
  let idx = 0;
  const put = (x, y, z, s, hue) => {
    if (idx >= petalMesh.count) return;
    dummy.position.set(x, y, z);
    dummy.rotation.set(rand(r, -0.16, 0.16), r() * TAU, rand(r, -0.16, 0.16));
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    petalMesh.setMatrixAt(idx, dummy.matrix);
    col.setHSL(0.755 + (r() - 0.5) * 0.035, 0.34 + r() * 0.24, 0.62 + r() * 0.2);
    petalMesh.setColorAt(idx, col);
    idx++;
  };
  // clusters under every tree
  for (const t of L.trees) {
    const [x, z] = t.pos;
    const n = Math.round(190 * t.scale);
    for (let i = 0; i < n; i++) {
      const a = r() * TAU;
      const rad = Math.pow(r(), 0.55) * rand(r, 1.4, 3.6) * t.scale;
      const px = x + Math.cos(a) * rad;
      const pz = z + Math.sin(a) * rad;
      if (px < L.building.x1 + 0.15 && pz < L.building.z1 + 0.15) continue;
      if (px > L.roadStart || pz > L.roadStart) continue;
      put(px, L.walkY + 0.012, pz, rand(r, 0.6, 1.05));
    }
  }
  // wind-blown drifts along the kerb
  for (let i = 0; i < 700; i++) {
    if (r() > 0.5) {
      put(rand(r, -11.8, 5.0), L.roadY + 0.012, rand(r, 6.72, 7.35), rand(r, 0.5, 0.95));
    } else {
      put(rand(r, 6.72, 7.4), L.roadY + 0.012, rand(r, -1.5, 6.6), rand(r, 0.5, 0.95));
    }
  }
  // light scatter over the rest of the pavement
  for (let i = 0; i < 520; i++) {
    const px = rand(r, -11.9, 5.2);
    const pz = rand(r, -11.9, 6.9);
    if (px < L.building.x1 && pz < L.building.z1) continue;
    put(px, L.walkY + 0.012, pz, rand(r, 0.45, 0.85));
  }
  petalMesh.count = idx;
  petalMesh.instanceColor.needsUpdate = true;
  group.add(petalMesh);

  // fallen blossom clumps — soft lilac pom-poms on the stone
  const clumpGeo = new THREE.PlaneGeometry(0.62, 0.62);
  clumpGeo.rotateX(-Math.PI / 2);
  const clumps = new THREE.InstancedMesh(clumpGeo, M.flowerGround, 180);
  clumps.receiveShadow = true;
  const rc = rng(91);
  let ci = 0;
  for (const t of L.trees) {
    const [x, z] = t.pos;
    for (let i = 0; i < 22; i++) {
      if (ci >= clumps.count) break;
      const a = rc() * TAU;
      const rad = Math.pow(rc(), 0.7) * 3.0 * t.scale;
      const px = x + Math.cos(a) * rad;
      const pz = z + Math.sin(a) * rad;
      if (px < L.building.x1 + 0.2 && pz < L.building.z1 + 0.2) continue;
      if (px > L.roadStart || pz > L.roadStart) continue;
      dummy.position.set(px, L.walkY + 0.018, pz);
      dummy.rotation.set(0, rc() * TAU, 0);
      dummy.scale.setScalar(rand(rc, 0.6, 1.25));
      dummy.updateMatrix();
      clumps.setMatrixAt(ci, dummy.matrix);
      col.setHSL(0.755 + (rc() - 0.5) * 0.03, 0.3 + rc() * 0.2, 0.6 + rc() * 0.16);
      clumps.setColorAt(ci, col);
      ci++;
    }
  }
  clumps.count = ci;
  clumps.instanceColor.needsUpdate = true;
  group.add(clumps);

  // a few fallen branchlets
  const rt = rng(303);
  for (let i = 0; i < 7; i++) {
    const t = L.trees[Math.floor(rt() * L.trees.length)];
    const a = rt() * TAU;
    const len = rand(rt, 0.5, 1.4);
    const x = t.pos[0] + Math.cos(a) * rand(rt, 0.8, 2.6);
    const z = t.pos[1] + Math.sin(a) * rand(rt, 0.8, 2.6);
    if (x > L.roadStart || z > L.roadStart) continue;
    const pts = [];
    for (let k = 0; k < 4; k++) {
      pts.push(new THREE.Vector3(x + Math.cos(a) * len * k * 0.33, L.walkY + 0.02, z + Math.sin(a) * len * k * 0.33 + Math.sin(k) * 0.08));
    }
    tube(group, pts, 0.018, M.barkDark, {segments: 8, radial: 4});
  }

  return {group, walk, petals: petalMesh, clumps, pits};
}
