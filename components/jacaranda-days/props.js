import * as THREE from 'three';
import {box, cylinder, tube, rng, rand, TAU, lathe, canvasTex} from './geometry.js';
import {L} from './layout.js';

function petalsOn(parent, M, n, cx, cy, cz, w, d, seed, size = 1) {
  const r = rng(seed);
  const geo = new THREE.PlaneGeometry(0.09 * size, 0.13 * size);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, M.petal);
    m.position.set(cx + (r() - 0.5) * w, cy, cz + (r() - 0.5) * d);
    m.rotation.set(-Math.PI / 2 + (r() - 0.5) * 0.4, r() * TAU, 0);
    m.receiveShadow = true;
    parent.add(m);
  }
}

/* ------------------------------------------------------------------ bench */
function buildBench(M, T) {
  const g = new THREE.Group();
  const steel = M.metalBlack;
  const wood = M.woodPurple;
  const len = 2.35;
  // cast steel side frames
  for (const s of [-1, 1]) {
    const x = (s * len) / 2 + s * -0.06;
    box(g, 0.07, 0.46, 0.07, x, 0.23, 0.25, steel);
    box(g, 0.07, 0.46, 0.07, x, 0.23, -0.25, steel);
    box(g, 0.07, 0.06, 0.56, x, 0.46, 0, steel);
    // arm
    box(g, 0.06, 0.06, 0.62, x, 0.73, -0.08, steel);
    box(g, 0.06, 0.28, 0.06, x, 0.61, 0.2, steel);
    box(g, 0.05, 0.05, 0.3, x, 0.51, 0.42, steel, {rx: 0.18});
    // back support
    box(g, 0.06, 0.55, 0.06, x, 0.82, -0.31, steel, {rx: -0.16});
  }
  // seat rails
  for (const z of [-0.22, 0.22]) box(g, len, 0.05, 0.06, 0, 0.44, z, steel);
  // seat slats
  for (let i = 0; i < 5; i++) {
    box(g, len, 0.055, 0.085, 0, 0.49, -0.22 + i * 0.112, wood);
  }
  // back slats
  for (let i = 0; i < 4; i++) {
    box(g, len, 0.11, 0.045, 0, 0.64 + i * 0.125, -0.3 - i * 0.022, wood, {rx: -0.16});
  }
  // top cap rail
  box(g, len + 0.06, 0.07, 0.09, 0, 1.13, -0.37, wood, {rx: -0.16});
  // brass bolts
  const bolt = new THREE.SphereGeometry(0.022, 6, 5);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(bolt, M.brass);
      b.position.set((s * len) / 2 - s * 0.06, 0.55 + i * 0.1, -0.35);
      g.add(b);
    }
  }
  // fallen petals on the seat
  petalsOn(g, M, 16, 0, 0.525, 0, len - 0.3, 0.4, 4242, 1);
  const hit = box(g, len + 0.2, 1.25, 0.95, 0, 0.6, 0, new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}));
  hit.name = 'bench-hit';
  hit.userData.pick = 'harbour';
  hit.castShadow = false;
  return g;
}

/* ------------------------------------------------------------ magazine rack */
function buildRack(M) {
  const g = new THREE.Group();
  const wood = M.woodWalnut;
  const w = 1.15;
  const d = 0.46;
  const h = 1.4;
  for (const s of [-1, 1]) {
    box(g, 0.06, h, 0.06, (s * w) / 2, h / 2, d / 2, wood, {rx: 0.10});
    box(g, 0.06, h, 0.06, (s * w) / 2, h / 2, -d / 2, wood, {rx: -0.10});
    box(g, 0.05, 0.05, d, (s * w) / 2, 0.02, 0, wood);
  }
  const shelves = [0.34, 0.72, 1.1];
  for (const y of shelves) {
    box(g, w, 0.045, d, 0, y, 0, wood);
    box(g, w + 0.06, 0.07, 0.05, 0, y + 0.04, d / 2 + 0.03, wood);
    for (const s of [-0.27, 0.13]) {
      const pg = new THREE.Group();
      pg.position.set(s, y + 0.06, 0.03);
      pg.rotation.x = -0.22;
      g.add(pg);
      box(pg, 0.36, 0.48, 0.025, 0, 0.24, 0, M.paperEdge, {shadow: false});
      const art = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.44), s < 0 ? M.paperStudio : M.paperVogue);
      art.position.set(0, 0.24, 0.015);
      art.userData.pick = 'edit';
      pg.add(art);
    }
  }
  const hit = box(g, w + 0.3, h + 0.2, d + 0.3, 0, h / 2, 0, new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}));
  hit.userData.pick = 'edit';
  hit.castShadow = false;
  g.userData.pick = 'edit';
  return g;
}

/* ---------------------------------------------------------------- planter */
function buildPlanter(M) {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    lathe(
      [
        [0.02, 0],
        [0.24, 0.01],
        [0.3, 0.07],
        [0.34, 0.24],
        [0.36, 0.42],
        [0.33, 0.46],
      ],
      20,
    ),
    M.ceramic,
  );
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);
  // foliage
  const leafGeo = new THREE.PlaneGeometry(0.3, 0.16);
  const leaves = 26;
  const mesh = new THREE.InstancedMesh(leafGeo, M.leaf, leaves);
  const dummy = new THREE.Object3D();
  const r = rng(515);
  for (let i = 0; i < leaves; i++) {
    const a = r() * TAU;
    const h = rand(r, 0.4, 1.05);
    const rad = rand(r, 0.04, 0.36) * (1.15 - h * 0.4);
    dummy.position.set(Math.cos(a) * rad, h, Math.sin(a) * rad);
    dummy.rotation.set(rand(r, -0.7, 0.7), a + rand(r, -0.6, 0.6), rand(r, -0.9, 0.4));
    dummy.scale.setScalar(rand(r, 0.7, 1.15));
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = true;
  g.add(mesh);
  return g;
}

/* --------------------------------------------------------------- A-board */
function buildBoard(M) {
  const g = new THREE.Group();
  const wood = M.woodWalnut;
  for (const s of [-1, 1]) {
    const panel = new THREE.Group();
    panel.position.z = s * 0.17;
    panel.rotation.x = -s * 0.17;
    g.add(panel);
    box(panel, 0.62, 0.86, 0.045, 0, 0.47, 0, wood, {rx: 0});
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.74), M.chalk);
    face.position.set(0, 0.47, 0.025 * s);
    face.rotation.y = s > 0 ? 0 : Math.PI;
    panel.add(face);
    // frame trim
    box(panel, 0.66, 0.06, 0.06, 0, 0.89, 0, wood);
    box(panel, 0.66, 0.06, 0.06, 0, 0.05, 0, wood);
    box(panel, 0.06, 0.86, 0.06, -0.3, 0.47, 0, wood);
    box(panel, 0.06, 0.86, 0.06, 0.3, 0.47, 0, wood);
  }
  // top hinge
  box(g, 0.68, 0.05, 0.16, 0, 0.94, 0, M.metalBlack);
  g.userData.pick = 'edit';
  return g;
}

/* ------------------------------------------------------------------ bike */
function buildBike(M) {
  const g = new THREE.Group();
  const white = M.bikeWhite;
  const wheelGeo = new THREE.TorusGeometry(0.35, 0.025, 6, 28);
  const spokeGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.68, 4);
  for (const s of [-1, 1]) {
    const wheel = new THREE.Mesh(wheelGeo, M.rubber);
    wheel.position.set(s * 0.58, 0.36, 0);
    wheel.castShadow = true;
    g.add(wheel);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 8), M.metalBlack);
    hub.rotation.x = Math.PI / 2;
    hub.position.copy(wheel.position);
    g.add(hub);
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(spokeGeo, M.metalBlack);
      sp.position.copy(wheel.position);
      sp.rotation.z = (i * Math.PI) / 6;
      g.add(sp);
    }
  }
  const T0 = (a, b, r = 0.023, mat = white) => tube(g, [a, b], r, mat, {segments: 6, radial: 5});
  const V = (x, y) => new THREE.Vector3(x, y, 0);
  T0(V(-0.58, 0.36), V(-0.12, 0.36)); // chain stay
  T0(V(-0.12, 0.36), V(-0.02, 0.86)); // seat tube
  T0(V(-0.02, 0.86), V(0.52, 0.72)); // top tube
  T0(V(0.52, 0.72), V(0.14, 0.42)); // head tube down
  T0(V(0.14, 0.42), V(-0.12, 0.36)); // down tube
  T0(V(0.52, 0.72), V(0.58, 0.36)); // fork
  T0(V(-0.02, 0.86), V(-0.1, 0.92)); // seat post
  T0(V(0.52, 0.72), V(0.56, 0.98)); // stem
  T0(V(0.56, 0.98), V(0.44, 1.02)); // bars
  T0(V(0.56, 0.98), V(0.68, 0.94));
  T0(V(-0.02, 0.36), V(0.1, 0.2), 0.01, M.metalBlack); // kickstand
  // saddle
  box(g, 0.24, 0.05, 0.13, -0.12, 0.96, 0, M.blackGloss);
  // chain guard
  box(g, 0.34, 0.08, 0.03, 0.02, 0.4, 0.05, white, {rz: 0.1});
  // basket
  const basket = new THREE.Group();
  basket.position.set(0.62, 0.86, 0);
  g.add(basket);
  box(basket, 0.34, 0.06, 0.3, 0, 0, 0, M.woodPale);
  for (let i = 0; i < 5; i++) {
    box(basket, 0.34, 0.18, 0.012, 0, 0.11, -0.15 + i * 0.075, M.woodPale);
  }
  for (const s of [-1, 1]) box(basket, 0.012, 0.18, 0.3, s * 0.17, 0.11, 0, M.woodPale);
  // flowers in the basket
  const petalGeo = new THREE.PlaneGeometry(0.11, 0.11);
  const r = rng(808);
  for (let i = 0; i < 18; i++) {
    const p = new THREE.Mesh(petalGeo, M.canopy);
    p.position.set((r() - 0.5) * 0.3, 0.18 + r() * 0.16, (r() - 0.5) * 0.26);
    p.rotation.set(r() * TAU, r() * TAU, r() * TAU);
    p.castShadow = true;
    basket.add(p);
  }
  return g;
}

/* ------------------------------------------------------------ street lamps */
function buildStreetLamps(scene, M, reg) {
  const lamps = [];
  for (const [li, {x, z}] of L.lamps.entries()) {
    const g = new THREE.Group();
    g.position.set(x, L.walkY, z);
    scene.add(g);
    cylinder(g, 0.16, 0.2, 0.1, 12, 0, 0.05, 0, M.metalBlack);
    cylinder(g, 0.055, 0.075, 6.0, 10, 0, 3.07, 0, M.metalBlack);
    const head = new THREE.Group();
    head.position.set(0, 6.12, 0);
    head.rotation.x = 0.0;
    g.add(head);
    box(head, 0.46, 0.12, 0.24, 0, 0, 0.1, M.metalBlack, {rx: 0.18});
    const lens = box(head, 0.36, 0.02, 0.16, 0, -0.065, 0.13, M.lampGlass, {rx: 0.18});
    lens.castShadow = false;
    // slim diagonal support
    tube(g, [new THREE.Vector3(0, 5.86, 0), new THREE.Vector3(0, 6.04, 0.06), new THREE.Vector3(0, 6.08, 0.16)], 0.025, M.metalBlack, {segments: 6, radial: 5});
    const spot = new THREE.SpotLight(0xdfe9ff, 0, 26, 0.58, 0.44, 1.28);
    spot.position.set(x, L.walkY + 6.02, z + 0.12);
    spot.target.position.set(x - 1.1, 0, z - 0.9);
    spot.castShadow = li !== 3; // rear lamp: cheapest to leave unshadowed
    spot.shadow.mapSize.set(768, 768);
    spot.shadow.camera.near = 0.4;
    spot.shadow.camera.far = 32;
    spot.shadow.bias = -0.0006;
    spot.shadow.normalBias = 0.025;
    scene.add(spot);
    scene.add(spot.target);
    lamps.push({group: g, light: spot, base: 40, x, z});
  }
  reg.street = lamps;
  return lamps;
}

export function buildProps(scene, M, T, reg) {
  const group = new THREE.Group();
  group.name = 'props';
  scene.add(group);

  const bench = buildBench(M, T);
  bench.position.set(L.bench.x, L.walkY, L.bench.z);
  bench.rotation.y = L.bench.rot;
  group.add(bench);

  const rack = buildRack(M);
  rack.position.set(L.rack.x, L.walkY, L.rack.z);
  rack.rotation.y = L.rack.rot;
  group.add(rack);

  const planter = buildPlanter(M);
  planter.position.set(L.pot.x, L.walkY, L.pot.z);
  group.add(planter);

  const board = buildBoard(M);
  board.position.set(L.board.x, L.walkY, L.board.z);
  board.rotation.y = L.board.rot;
  group.add(board);

  const bike = buildBike(M);
  bike.position.set(L.bike.x, L.walkY, L.bike.z);
  bike.rotation.y = L.bike.rot;
  bike.rotation.z = -0.045;
  group.add(bike);

  const lamps = buildStreetLamps(scene, M, reg);

  // a couple of terracotta pots with jacaranda seedlings by the door
  const r = rng(99);
  for (const [x, z, s] of [[-2.0, 2.55, 0.8], [1.9, -2.9, 0.7]]) {
    const pot = new THREE.Mesh(lathe([[0.02, 0], [0.16, 0.01], [0.2, 0.06], [0.22, 0.26], [0.2, 0.3]], 16), M.terracotta);
    pot.position.set(x, L.walkY, z);
    pot.scale.setScalar(s);
    pot.castShadow = true;
    group.add(pot);
    for (let i = 0; i < 5; i++) {
      const lf = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.11), M.leaf);
      lf.position.set(x + (r() - 0.5) * 0.2, L.walkY + 0.24 * s + r() * 0.16, z + (r() - 0.5) * 0.2);
      lf.rotation.set(r(), r() * TAU, r());
      lf.castShadow = true;
      group.add(lf);
    }
  }

  return {group, bench, rack, bike, board, lamps, pickTargets: [bench, rack, board]};
}
