import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {rng, rand, lerp, TAU, clamp, smoothstep} from './geometry.js';
import {L} from './layout.js';

/* ------------------------------------------------------------------------- *
 * Tapered, vertex-coloured tube used for every branch and root
 * ------------------------------------------------------------------------- */
function taperedTube(points, radiusA, radiusB, radial, tubular, dark, light) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.5);
  const frames = curve.computeFrenetFrames(tubular, false);
  const pos = [];
  const nrm = [];
  const col = [];
  const idx = [];
  const cA = new THREE.Color(dark);
  const cB = new THREE.Color(light);
  const c = new THREE.Color();
  for (let i = 0; i <= tubular; i++) {
    const t = i / tubular;
    const p = curve.getPoint(t);
    const r = lerp(radiusA, radiusB, Math.pow(t, 0.82));
    const N = frames.normals[Math.min(i, frames.normals.length - 1)];
    const B = frames.binormals[Math.min(i, frames.binormals.length - 1)];
    c.copy(cA).lerp(cB, Math.pow(t, 0.65));
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * TAU;
      const sin = Math.sin(a);
      const cos = Math.cos(a);
      const nx = cos * N.x + sin * B.x;
      const ny = cos * N.y + sin * B.y;
      const nz = cos * N.z + sin * B.z;
      pos.push(p.x + nx * r, p.y + ny * r, p.z + nz * r);
      nrm.push(nx, ny, nz);
      const shade = 0.92 + ((i * 7 + j * 13) % 9) * 0.018;
      col.push(c.r * shade, c.g * shade, c.b * shade);
    }
  }
  for (let i = 0; i < tubular; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j;
      const b = a + radial + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

/* ------------------------------------------------------------------------- *
 * Blossom / leaf geometry
 * ------------------------------------------------------------------------- */
function blossomGeometry() {
  const parts = [];
  // Four loosely tumbling quads: no dominant plane, so a crown never reads
  // as a row of flat cards from any camera angle.
  const specs = [
    [0.2, 0.42, 0.1],
    [1.15, -0.38, 0.72],
    [2.05, 0.66, -0.45],
    [2.75, -0.14, 1.12],
  ];
  for (const [ry, rx, rz] of specs) {
    const g = new THREE.PlaneGeometry(1.18, 1.18, 1, 1);
    g.rotateX(rx);
    g.rotateY(ry);
    g.rotateZ(rz);
    parts.push(g);
  }
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged;
}

/* ------------------------------------------------------------------------- *
 * One jacaranda
 * ------------------------------------------------------------------------- */
function growTree(tree, r, blossoms, leaves, branchMat, dark, light) {
  const [bx, bz] = tree.pos;
  const base = new THREE.Vector3(bx, L.walkY, bz);
  const scale = tree.scale;
  const geoms = [];
  const tips = [];
  const maxDepth = 4;
  const lean = new THREE.Vector3(tree.lean[0], tree.lean[1], tree.lean[2]);

  const startDir = new THREE.Vector3(lean.x * 0.5, 1, lean.z * 0.5).normalize();

  function grow(start, dir, len, rad, depth) {
    const pts = [start.clone()];
    const d = dir.clone().normalize();
    let p = start.clone();
    const segs = depth < 2 ? 4 : 3;
    for (let i = 1; i <= segs; i++) {
      d.x += rand(r, -0.2, 0.2) + lean.x * 0.04;
      d.z += rand(r, -0.2, 0.2) + lean.z * 0.04;
      d.y += rand(r, depth >= 3 ? -0.16 : 0.02, 0.16);
      d.normalize();
      p = p.clone().addScaledVector(d, (len / segs) * rand(r, 0.85, 1.15));
      pts.push(p.clone());
    }
    const rEnd = rad * (depth === 0 ? 0.66 : 0.58);
    const g = taperedTube(
      pts,
      rad,
      rEnd,
      depth < 2 ? 8 : 5,
      depth < 2 ? 18 : 9,
      depth === 0 ? dark : dark,
      light,
    );
    geoms.push(g);
    if (depth >= maxDepth) {
      tips.push({p: p.clone(), d: d.clone()});
      return;
    }
    const kids = depth === 0 ? 3 : r() < 0.32 ? 3 : 2;
    for (let k = 0; k < kids; k++) {
      const axis = new THREE.Vector3(rand(r, -1, 1), rand(r, -0.4, 0.4), rand(r, -1, 1)).normalize();
      if (axis.lengthSq() < 0.01) axis.set(1, 0, 0);
      axis.crossVectors(axis, d);
      if (axis.lengthSq() < 0.001) axis.set(0, 0, 1);
      axis.normalize();
      const nd = d.clone().applyAxisAngle(axis, rand(r, 0.5, 1.02) * (depth === 0 ? 0.95 : 1.0));
      nd.y += depth >= 3 ? -0.02 : 0.1;
      // spread away from the trunk
      nd.x += lean.x * 0.05;
      nd.normalize();
      grow(p, nd, len * rand(r, 0.62, 0.74), rEnd * rand(r, 0.82, 0.94), depth + 1);
    }
  }

  const trunkLen = tree.h * 0.28;
  const trunkRad = 0.34 * Math.pow(scale, 1.15);
  grow(base, startDir, trunkLen, trunkRad, 0);

  // extra sculptural limb for the tall hero, arcing above the roof
  if (tree.id === 'hero') {
    const pts = [
      new THREE.Vector3(bx + 0.2, base.y + 5.6, bz + 0.1),
      new THREE.Vector3(bx - 0.7, base.y + 9.2, bz + 0.9),
      new THREE.Vector3(bx - 3.0, base.y + 11.9, bz + 1.6),
      new THREE.Vector3(bx - 6.2, base.y + 12.9, bz + 2.0),
    ];
    geoms.push(taperedTube(pts, 0.2, 0.055, 6, 20, dark, light));
    tips.push({p: pts[2].clone(), d: new THREE.Vector3(-1, 0.25, 0.3).normalize()});
    tips.push({p: pts[3].clone(), d: new THREE.Vector3(-1, 0.1, 0.3).normalize()});
    tips.push({p: new THREE.Vector3(bx - 4.6, base.y + 12.8, bz + 2.8), d: new THREE.Vector3(-0.5, 0.4, 0.6).normalize()});
  }

  // roots gripping the tree pit
  const rootCount = Math.round(6 * Math.min(scale, 1.4));
  for (let i = 0; i < rootCount; i++) {
    const a = (i / rootCount) * TAU + rand(r, -0.35, 0.35);
    const rl = rand(r, 0.7, 1.5) * scale;
    const pts = [
      new THREE.Vector3(bx + Math.cos(a) * 0.12, base.y + 0.33, bz + Math.sin(a) * 0.12),
      new THREE.Vector3(bx + Math.cos(a) * rl * 0.45, base.y + 0.16, bz + Math.sin(a) * rl * 0.45),
      new THREE.Vector3(bx + Math.cos(a) * rl * 0.8, base.y + 0.05, bz + Math.sin(a) * rl * 0.8),
      new THREE.Vector3(bx + Math.cos(a) * rl, base.y + 0.015, bz + Math.sin(a) * rl),
    ];
    geoms.push(taperedTube(pts, trunkRad * 0.4, 0.02, 5, 12, dark, light));
  }

  // merged branch mesh — one draw call per tree
  const merged = mergeGeometries(geoms);
  geoms.forEach((g) => g.dispose());
  const branches = new THREE.Mesh(merged, branchMat);
  branches.castShadow = true;
  branches.receiveShadow = true;
  branches.name = `jacaranda-${tree.id}`;

  // trunk flare
  const flare = new THREE.Mesh(
    new THREE.CylinderGeometry(trunkRad * 0.8, trunkRad * 2.1, 0.55 * scale, 10, 1, true),
    branchMat,
  );
  flare.position.set(bx, base.y + 0.22 * scale, bz);
  flare.castShadow = true;
  flare.receiveShadow = true;

  /* ---------------------------------------------------------------- canopy */
  const centre = new THREE.Vector3();
  for (const t of tips) centre.add(t.p);
  centre.multiplyScalar(1 / Math.max(1, tips.length));
  // pull the centre a touch outward along the lean so the crown looks windswept
  centre.x += lean.x * 0.95;
  centre.z += lean.z * 0.6;

  let rx = 1;
  let ry = 1;
  let rz = 1;
  for (const t of tips) {
    rx = Math.max(rx, Math.abs(t.p.x - centre.x));
    ry = Math.max(ry, Math.abs(t.p.y - centre.y));
    rz = Math.max(rz, Math.abs(t.p.z - centre.z));
  }
  rx = Math.max(rx * 1.05, 2.0 * scale);
  rz = Math.max(rz * 1.05, 2.0 * scale);
  ry = Math.max(ry * 1.1, 1.6 * scale);

  const flowerCol = (t) => {
    const c = new THREE.Color();
    if (t < 0.5) c.setHSL(0.735, 0.46, 0.28 + t * 0.24);
    else c.setHSL(0.748 + (t - 0.5) * 0.02, 0.42 - (t - 0.5) * 0.16, 0.4 + (t - 0.5) * 0.42);
    return c;
  };
  const pushBlossom = (x, y, z, size) => {
    const dx = (x - centre.x) / rx;
    const dy = (y - centre.y) / ry;
    const dz = (z - centre.z) / rz;
    let t = clamp(Math.sqrt(dx * dx * 0.8 + dy * dy * 0.5 + dz * dz * 0.8), 0, 1);
    t = clamp(t * 0.8 + r() * 0.28, 0, 1);
    blossoms.push({x, y, z, size, t, seed: r() * TAU});
  };

  const perTip = Math.round((tree.scale > 1.25 ? 26 : 18) * Math.min(1.2, scale));
  for (const tip of tips) {
    const n = Math.round(perTip * rand(r, 0.8, 1.2));
    for (let i = 0; i < n; i++) {
      const a = r() * TAU;
      const b = Math.acos(rand(r, -1, 1));
      const rad = Math.pow(r(), 0.55) * 1.35 * scale;
      const px = tip.p.x + Math.sin(b) * Math.cos(a) * rad + tip.d.x * 0.5;
      const py = tip.p.y + Math.cos(b) * rad * 0.8 + 0.15;
      const pz = tip.p.z + Math.sin(b) * Math.sin(a) * rad + tip.d.z * 0.5;
      pushBlossom(px, py, pz, rand(r, 0.62, 1.15) * Math.min(1.5, scale));
    }
    // a little green foliage tucked under each cluster
    for (let i = 0; i < 3; i++) {
      const a = r() * TAU;
      const rad = rand(r, 0.2, 1.1) * scale;
      leaves.push({
        x: tip.p.x + Math.cos(a) * rad,
        y: tip.p.y - rand(r, 0.2, 0.7) - tip.d.y * 0.2,
        z: tip.p.z + Math.sin(a) * rad,
        size: rand(r, 0.38, 0.8) * scale,
        seed: r() * TAU,
      });
    }
  }

  // interior fill so the crown never looks hollow
  const fill = Math.round(130 * scale);
  for (let i = 0; i < fill; i++) {
    const a = r() * TAU;
    const b = Math.acos(rand(r, -1, 1));
    const rad = Math.pow(r(), 0.42);
    const px = centre.x + Math.sin(b) * Math.cos(a) * rx * rad;
    const py = centre.y + Math.cos(b) * ry * rad * 0.8;
    const pz = centre.z + Math.sin(b) * Math.sin(a) * rz * rad;
    pushBlossom(px, py, pz, rand(r, 0.6, 1.05) * Math.min(1.4, scale));
    if (i % 6 === 0) leaves.push({x: px, y: py - 0.4, z: pz, size: rand(r, 0.3, 0.6), seed: r() * TAU});
  }

  return {branches, flare, tips, canopy: {centre, rx, ry, rz}};
}

/* ------------------------------------------------------------------------- *
 * The grove
 * ------------------------------------------------------------------------- */
export function buildTrees(scene, M) {
  const r = rng(1862 * 11);
  const blossoms = [];
  const leaves = [];
  const group = new THREE.Group();
  group.name = 'jacarandas';

  const branchMat = M.bark;

  const crownInfo = [];
  for (const tree of L.trees) {
    const {branches, flare, canopy, tips} = growTree(tree, r, blossoms, leaves, branchMat, 0x42301f, 0x8a6a4d);
    group.add(branches);
    group.add(flare);
    crownInfo.push({tree, canopy, tips});
  }

  // one instanced mesh for every blossom in the scene
  const bGeo = blossomGeometry();
  const bMesh = new THREE.InstancedMesh(bGeo, M.canopy, blossoms.length);
  bMesh.castShadow = true;
  bMesh.receiveShadow = false;
  bMesh.frustumCulled = false;
  bMesh.customDepthMaterial = M.canopyDepth;
  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  const cDeep = new THREE.Color('#43265f');
  const cMid = new THREE.Color('#8a66c4');
  const cPale = new THREE.Color('#e8d6f5');
  for (let i = 0; i < blossoms.length; i++) {
    const b = blossoms[i];
    dummy.position.set(b.x, b.y, b.z);
    // full tumble — every cluster faces a different way in 3D
    dummy.rotation.set(
      Math.sin(b.seed * 3.7) * Math.PI * 0.9,
      b.seed * 1.7,
      Math.cos(b.seed * 2.3) * Math.PI * 0.9,
    );
    dummy.scale.setScalar(b.size);
    dummy.updateMatrix();
    bMesh.setMatrixAt(i, dummy.matrix);
    c.copy(cDeep).lerp(cMid, smoothstep(0, 0.55, b.t));
    c.lerp(cPale, smoothstep(0.48, 1, b.t));
    bMesh.setColorAt(i, c);
  }
  bMesh.instanceColor.needsUpdate = true;
  bMesh.instanceMatrix.needsUpdate = true;
  group.add(bMesh);

  // leaves
  const lGeo = new THREE.PlaneGeometry(0.85, 0.85);
  const lMesh = new THREE.InstancedMesh(lGeo, M.leaf, leaves.length);
  lMesh.castShadow = false;
  lMesh.receiveShadow = true;
  lMesh.frustumCulled = false;
  for (let i = 0; i < leaves.length; i++) {
    const l = leaves[i];
    dummy.position.set(l.x, l.y, l.z);
    dummy.rotation.set(rand(r, -0.4, 0.4), l.seed, rand(r, -0.4, 0.4));
    dummy.scale.setScalar(l.size);
    dummy.updateMatrix();
    lMesh.setMatrixAt(i, dummy.matrix);
  }
  lMesh.instanceMatrix.needsUpdate = true;
  group.add(lMesh);

  scene.add(group);

  return {group, blossomCount: blossoms.length, leafCount: leaves.length, crowns: crownInfo, blossomMesh: bMesh};
}
