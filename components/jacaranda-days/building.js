import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {box, cylinder, extrudePlan, tube, arcPoints, ribbonWall, sweepRibbon, lathe, rng, rand, TAU, lerp, DEG} from './geometry.js';
import {L, buildingPlan} from './layout.js';

const B = L.building;
const C = new THREE.Vector2(B.x1 - B.r, B.z1 - B.r); // corner arc centre
const A0 = 0;
const A1 = Math.PI / 2;

function faceMatrix(face, u, y, offset = 0) {
  let x;
  let z;
  let rot;
  if (face === 'front') {
    x = u;
    z = B.z1 + offset;
    rot = 0;
  } else if (face === 'right') {
    x = B.x1 + offset;
    z = u;
    rot = Math.PI / 2;
  } else if (face === 'back') {
    x = u;
    z = B.z0 - offset;
    rot = Math.PI;
  } else {
    x = B.x0 - offset;
    z = u;
    rot = -Math.PI / 2;
  }
  const m = new THREE.Matrix4().makeRotationY(rot);
  m.setPosition(x, y, z);
  return m;
}

export function buildBuilding(scene, M, T, reg) {
  const group = new THREE.Group();
  group.name = 'building';
  scene.add(group);
  const r = rng(1862);
  const BATCH = {trim: [], stucco: [], glass: [], doorGlass: [], glow: [], sheen: [], filigree: [], dark: []};
  const put = (key, geo) => BATCH[key].push(geo);
  const putBox = (key, w, h, d, lx, ly, lz, m) => {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(lx, ly, lz);
    g.applyMatrix4(m);
    put(key, g);
  };
  const putPlane = (key, w, h, lx, ly, lz, m) => {
    const g = new THREE.PlaneGeometry(w, h);
    g.translate(lx, ly, lz);
    g.applyMatrix4(m);
    put(key, g);
  };

  /* ------------------------------------------------------------- main mass */
  const mass = extrudePlan(buildingPlan(), B.h, M.stucco, {y: B.baseY, bevel: 0.045, curveSegments: 28});
  group.add(mass);

  // base plinth
  const plinth = extrudePlan(buildingPlan(-0.06), 0.52, M.stuccoLight, {y: B.baseY - 0.03, bevel: 0.03, curveSegments: 24});
  group.add(plinth);

  // string courses and cornice
  for (const [y, h, inset, mat] of [
    [4.2, 0.16, -0.09, M.stuccoLight],
    [7.9, 0.18, -0.1, M.stuccoLight],
    [11.0, 0.32, -0.18, M.stuccoLight],
    [10.72, 0.1, -0.06, M.stuccoLight],
  ]) {
    const band = extrudePlan(buildingPlan(inset), h, mat, {y, bevel: 0.02, curveSegments: 24});
    group.add(band);
  }

  // roof deck
  const deck = extrudePlan(buildingPlan(0.06), 0.1, [M.stoneSide, M.stoneSide], {y: B.h + B.baseY - 0.04, curveSegments: 20});
  group.add(deck);

  /* ------------------------------------------------------------- windows */
  const glowMaterials = [M.interior, M.interior2];

  function windowAt(face, u, cy, opts = {}) {
    const {w = 1.3, h = 2.1, cols = 3, rows = 3, louvre = false, sill = true, trim = true} = opts;
    const m = faceMatrix(face, u, cy, 0);
    // frame
    putBox('trim', w, 0.1, 0.14, 0, h / 2 - 0.05, 0.07, m);
    putBox('trim', w, 0.12, 0.16, 0, -h / 2 + 0.06, 0.08, m);
    putBox('trim', 0.1, h, 0.14, -w / 2 + 0.05, 0, 0.07, m);
    putBox('trim', 0.1, h, 0.14, w / 2 - 0.05, 0, 0.07, m);
    // inner mullions
    for (let i = 1; i < cols; i++) {
      putBox('trim', 0.038, h - 0.2, 0.06, -w / 2 + (w * i) / cols, 0, 0.075, m);
    }
    for (let j = 1; j < rows; j++) {
      putBox('trim', w - 0.16, 0.038, 0.06, 0, -h / 2 + (h * j) / rows, 0.075, m);
    }
    // louvre slats on the upper third
    if (louvre) {
      const top = h / 2 - 0.18;
      for (let i = 0; i < 5; i++) {
        const g = new THREE.BoxGeometry(w - 0.24, 0.02, 0.03);
        g.rotateX(-0.55);
        g.translate(0, top - i * 0.11, 0.09);
        g.applyMatrix4(m);
        put('trim', g);
      }
    }
    // glass + interior
    putPlane('glow', w - 0.2, h - 0.24, 0, 0, 0.004, m);
    putPlane('sheen', w - 0.18, h - 0.22, 0, 0, 0.016, m);
    putPlane('glass', w - 0.18, h - 0.22, 0, 0, 0.022, m);
    if (sill) {
      putBox('trim', w + 0.24, 0.09, 0.24, 0, -h / 2 - 0.05, 0.11, m);
      putBox('trim', w + 0.1, 0.05, 0.18, 0, -h / 2 - 0.11, 0.09, m);
    }
    if (trim) {
      putBox('trim', w + 0.26, 0.1, 0.2, 0, h / 2 + 0.06, 0.09, m);
      putBox('trim', w + 0.4, 0.07, 0.28, 0, h / 2 + 0.13, 0.11, m);
      // little corbels
      putBox('trim', 0.1, 0.16, 0.16, -w / 2 - 0.1, h / 2 + 0.02, 0.08, m);
      putBox('trim', 0.1, 0.16, 0.16, w / 2 + 0.1, h / 2 + 0.02, 0.08, m);
    }
  }

  const frontX = [-8.5, -5.95, -3.4];
  const rightZ = [-3.45, -6.0, -8.35];
  const backX = [-7.7, -4.7, -1.7];
  const leftZ = [-8.2, -5.3, -2.4];

  for (let f = 0; f < 3; f++) {
    const ground = f === 0;
    const cy = ground ? 1.98 : f === 1 ? 5.55 : 9.28;
    const h = ground ? 2.28 : f === 1 ? 2.0 : 1.86;
    const w = ground ? 1.34 : f === 1 ? 1.28 : 1.2;
    for (const x of frontX) windowAt('front', x, cy, {w, h, cols: 3, rows: ground ? 4 : 3, louvre: !ground});
    for (const z of rightZ) windowAt('right', z, cy, {w, h, cols: 3, rows: ground ? 4 : 3, louvre: !ground});
    for (const x of backX) windowAt('back', x, cy, {w: w - 0.1, h: h - 0.1, cols: 2, rows: 3, louvre: false});
    for (const z of leftZ) windowAt('left', z, cy, {w: w - 0.1, h: h - 0.1, cols: 2, rows: 3, louvre: false});
  }

  // curved corner windows (second floor + behind the balcony)
  for (const [cy, h, w, angles] of [
    [9.28, 1.7, 0.86, [18, 45, 72]],
    [5.55, 1.9, 0.9, [20, 45, 70]],
  ]) {
    for (const deg of angles) {
      const a = deg * DEG;
      const m = new THREE.Matrix4().makeRotationY(Math.PI / 2 - a);
      m.setPosition(C.x + Math.cos(a) * (B.r + 0.02), cy, C.y + Math.sin(a) * (B.r + 0.02));
      putBox('trim', w, 0.09, 0.14, 0, h / 2 - 0.045, 0.07, m);
      putBox('trim', w, 0.11, 0.16, 0, -h / 2 + 0.055, 0.08, m);
      putBox('trim', 0.09, h, 0.14, -w / 2 + 0.045, 0, 0.07, m);
      putBox('trim', 0.09, h, 0.14, w / 2 - 0.045, 0, 0.07, m);
      putBox('trim', 0.032, h - 0.18, 0.06, -w / 6, 0, 0.075, m);
      putBox('trim', 0.032, h - 0.18, 0.06, w / 6, 0, 0.075, m);
      for (let j = 1; j < 3; j++) putBox('trim', w - 0.14, 0.032, 0.06, 0, -h / 2 + (h * j) / 3, 0.075, m);
      putPlane('glow', w - 0.18, h - 0.22, 0, 0, 0.004, m);
      putPlane('sheen', w - 0.16, h - 0.2, 0, 0, 0.016, m);
      putPlane('glass', w - 0.16, h - 0.2, 0, 0, 0.022, m);
      putBox('trim', w + 0.2, 0.08, 0.22, 0, -h / 2 - 0.045, 0.1, m);
    }
  }

  /* --------------------------------------------------------- corner doors */
  const doorAngles = [13, 34, 56, 77];
  const doorW = 2 * (B.r + 0.02) * Math.sin(10.4 * DEG);
  for (const deg of doorAngles) {
    const a = deg * DEG;
    const m = new THREE.Matrix4().makeRotationY(Math.PI / 2 - a);
    m.setPosition(C.x + Math.cos(a) * (B.r + 0.03), B.baseY, C.y + Math.sin(a) * (B.r + 0.03));
    const h = 2.52;
    const cy = h / 2 + 0.02;
    // leaf frame
    putBox('trim', doorW, 0.1, 0.16, 0, h + 0.02, 0.07, m);
    putBox('trim', doorW, 0.14, 0.16, 0, 0.08, 0.07, m);
    putBox('trim', 0.1, h, 0.16, -doorW / 2 + 0.05, cy, 0.07, m);
    putBox('trim', 0.1, h, 0.16, doorW / 2 - 0.05, cy, 0.07, m);
    for (let i = 1; i < 3; i++) putBox('trim', 0.035, h - 0.24, 0.06, -doorW / 2 + (doorW * i) / 3, cy, 0.078, m);
    for (let j = 1; j < 5; j++) putBox('trim', doorW - 0.2, 0.035, 0.06, 0, 0.18 + (h * j) / 5 - 0.02, 0.078, m);
    putPlane('glow', doorW - 0.22, h - 0.28, 0, cy, 0.004, m);
    putPlane('sheen', doorW - 0.2, h - 0.26, 0, cy, 0.016, m);
    putPlane('doorGlass', doorW - 0.2, h - 0.26, 0, cy, 0.022, m);
    // brass pull
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), M.brass);
    knob.position.set(0, 1.1, 0).applyMatrix4(m);
    group.add(knob);
    // transom
    putBox('trim', doorW, 0.12, 0.16, 0, h + 0.16, 0.07, m);
    putBox('trim', 0.07, 0.52, 0.1, -doorW / 2 + 0.04, h + 0.43, 0.06, m);
    putBox('trim', 0.07, 0.52, 0.1, doorW / 2 - 0.04, h + 0.43, 0.06, m);
    putBox('trim', 0.035, 0.52, 0.06, 0, h + 0.43, 0.075, m);
    putPlane('doorGlass', doorW - 0.16, 0.5, 0, h + 0.43, 0.012, m);
    putPlane('glow', doorW - 0.18, 0.48, 0, h + 0.43, 0.004, m);
  }
  // door head cornice following the arc
  const arcOuter = arcPoints(C.x, C.y, B.r + 0.32, A0, A1, 22, 3.55);
  const arcInner = arcPoints(C.x, C.y, B.r + 0.04, A0, A1, 22, 3.55);
  const eave = sweepRibbon(group, arcInner, arcOuter, 3.72, 3.62, M.stuccoLight, {vSeg: 2});
  eave.receiveShadow = true;

  // stone step / threshold around the corner
  const stepShape = new THREE.Shape();
  const cx = C.x;
  const czS = -C.y;
  stepShape.absarc(cx, czS, B.r + 0.5, 0, -Math.PI / 2, true);
  stepShape.absarc(cx, czS, B.r - 0.05, -Math.PI / 2, 0, false);
  stepShape.closePath();
  const step = new THREE.Mesh(new THREE.ShapeGeometry(stepShape, 24), M.stone);
  step.rotation.x = -Math.PI / 2;
  step.position.y = L.walkY + 0.012;
  step.receiveShadow = true;
  group.add(step);

  /* --------------------------------------------------------------- balcony */
  const floorY = 4.28;
  const balconyOut = 1.55;
  // wings
  const wingFront = box(group, 4.2, 0.22, balconyOut, -4.3, floorY + 0.11, B.z1 + balconyOut / 2, M.stuccoLight);
  const wingRight = box(group, balconyOut, 0.22, 4.2, B.x1 + balconyOut / 2, floorY + 0.11, -4.3, M.stuccoLight);
  // corner sector
  const sector = new THREE.Shape();
  sector.absarc(cx, czS, B.r + balconyOut, 0, -Math.PI / 2, true);
  sector.absarc(cx, czS, B.r, -Math.PI / 2, 0, false);
  sector.closePath();
  const cornerFloor = extrudePlan(sector, 0.22, [M.stuccoLight, M.stuccoLight], {y: floorY, curveSegments: 24});
  group.add(cornerFloor);

  // fascia band along the outer edge
  const fasciaPts = [];
  const railPts = [];
  for (let i = 0; i <= 8; i++) {
    const x = -6.4 + (4.2 * i) / 8;
    fasciaPts.push(new THREE.Vector3(x, 0, B.z1 + balconyOut));
    railPts.push(new THREE.Vector3(x, 0, B.z1 + 1.35));
  }
  for (let i = 1; i <= 22; i++) {
    const a = A1 - A1 * (i / 22);
    fasciaPts.push(new THREE.Vector3(C.x + Math.cos(a) * (B.r + balconyOut), 0, C.y + Math.sin(a) * (B.r + balconyOut)));
    railPts.push(new THREE.Vector3(C.x + Math.cos(a) * (B.r + 1.35), 0, C.y + Math.sin(a) * (B.r + 1.35)));
  }
  for (let i = 1; i <= 8; i++) {
    const z = -2.2 - (4.2 * i) / 8;
    fasciaPts.push(new THREE.Vector3(B.x1 + balconyOut, 0, z));
    railPts.push(new THREE.Vector3(B.x1 + 1.35, 0, z));
  }
  ribbonWall(group, fasciaPts, floorY - 0.02, () => 0.3, 0.1, M.stuccoLight);

  // railing path = front + arc + right (closed to the wall at both ends)
  const path = [];
  path.push(new THREE.Vector3(-6.35, 0, B.z1 + 1.35));
  for (let x = -5.9; x < -2.2; x += 1.0) path.push(new THREE.Vector3(x, 0, B.z1 + 1.35));
  path.push(new THREE.Vector3(-2.2, 0, B.z1 + 1.35));
  for (let i = 1; i <= 14; i++) {
    const a = A1 - A1 * (i / 14);
    path.push(new THREE.Vector3(C.x + Math.cos(a) * (B.r + 1.35), 0, C.y + Math.sin(a) * (B.r + 1.35)));
  }
  for (let z = -2.7; z > -6.35; z -= 1.0) path.push(new THREE.Vector3(B.x1 + 1.35, 0, z));
  path.push(new THREE.Vector3(B.x1 + 1.35, 0, -6.35));

  // posts
  const posts = [];
  let acc = 0;
  let target = 0;
  for (let i = 1; i < path.length; i++) {
    const d = path[i].distanceTo(path[i - 1]);
    if (acc + d >= target || i === path.length - 1) {
      const p = path[i].clone();
      posts.push(p);
      target += 1.18;
    }
    acc += d;
  }
  posts.unshift(path[0].clone());
  for (const p of posts) {
    const g = new THREE.CylinderGeometry(0.052, 0.062, 2.62, 8);
    g.translate(p.x, floorY + 0.22 + 1.31, p.z);
    put('trim', g);
    putBox('trim', 0.16, 0.1, 0.16, p.x, floorY + 0.27, p.z, new THREE.Matrix4());
    putBox('trim', 0.15, 0.1, 0.15, p.x, floorY + 2.8, p.z, new THREE.Matrix4());
  }

  // panels between posts + rails
  const handY = 5.62;
  const panelBottom = 4.7;
  for (let i = 0; i < posts.length - 1; i++) {
    const a = posts[i];
    const b = posts[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const ang = Math.atan2(-dz, dx);
    if (len < 0.5) continue;
    const pm = new THREE.Matrix4().makeRotationY(ang);
    pm.setPosition((a.x + b.x) / 2, (panelBottom + handY) / 2 - 0.04, (a.z + b.z) / 2);
    putPlane('filigree', len - 0.12, handY - panelBottom - 0.06, 0, 0, 0, pm);
    // little bracket under each post top
    const bm = new THREE.Matrix4().makeRotationY(ang);
    bm.setPosition(a.x, floorY + 2.66, a.z);
    putPlane('filigree', 0.42, 0.3, 0, 0, 0, bm);
  }
  // continuous handrail + bottom rail
  const handPts = path.map((p) => new THREE.Vector3(p.x, handY, p.z));
  const botPts = path.map((p) => new THREE.Vector3(p.x, panelBottom - 0.02, p.z));
  for (const pts of [handPts, botPts]) {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2), 120, 0.038, 6, false);
    put('trim', g);
  }
  // return rails closing the balcony ends against the wall
  const returns = [
    {a: new THREE.Vector3(-6.35, 0, 0.72), b: new THREE.Vector3(-6.35, 0, 1.95), px: -6.35, pz: 0.78, ang: Math.PI / 2},
    {a: new THREE.Vector3(0.72, 0, -6.35), b: new THREE.Vector3(1.95, 0, -6.35), px: 0.78, pz: -6.35, ang: 0},
  ];
  for (const r of returns) {
    const g = new THREE.CylinderGeometry(0.052, 0.062, 2.62, 8);
    g.translate(r.px, floorY + 1.53, r.pz);
    put('trim', g);
    putBox('trim', 0.16, 0.1, 0.16, r.px, floorY + 0.27, r.pz, new THREE.Matrix4());
    putBox('trim', 0.15, 0.1, 0.15, r.px, floorY + 2.8, r.pz, new THREE.Matrix4());
    const len = r.a.distanceTo(r.b) - 0.12;
    const pm = new THREE.Matrix4().makeRotationY(r.ang);
    pm.setPosition((r.a.x + r.b.x) / 2, (panelBottom + handY) / 2 - 0.04, (r.a.z + r.b.z) / 2);
    putPlane('filigree', len, handY - panelBottom - 0.06, 0, 0, 0, pm);
    for (const y of [handY, panelBottom - 0.02]) {
      const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(r.a.x, y, r.a.z), new THREE.Vector3(r.b.x, y, r.b.z)]), 4, 0.038, 6, false);
      put('trim', tg);
    }
  }
  // balcony support brackets
  for (let i = 0; i < 6; i++) {
    const a = 0.14 + i * (Math.PI / 2 - 0.28) / 5;
    const p0 = new THREE.Vector3(C.x + Math.cos(a) * (B.r + 0.02), floorY - 0.05, C.y + Math.sin(a) * (B.r + 0.02));
    const p1 = new THREE.Vector3(C.x + Math.cos(a) * (B.r + 0.55), floorY - 0.55, C.y + Math.sin(a) * (B.r + 0.55));
    const p2 = new THREE.Vector3(C.x + Math.cos(a) * (B.r + 1.1), floorY - 0.22, C.y + Math.sin(a) * (B.r + 1.1));
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0, p1, p2]), 14, 0.045, 5, false);
    put('trim', g);
  }
  for (const x of [-6.0, -4.4]) {
    const p0 = new THREE.Vector3(x, floorY - 0.05, B.z1 + 0.02);
    const p1 = new THREE.Vector3(x, floorY - 0.5, B.z1 + 0.62);
    const p2 = new THREE.Vector3(x, floorY - 0.18, B.z1 + 1.2);
    put('trim', new THREE.TubeGeometry(new THREE.CatmullRomCurve3([p0, p1, p2]), 12, 0.045, 5, false));
  }

  /* --------------------------------------------------------------- awning */
  const awnIn = [];
  const awnOut = [];
  for (let i = 0; i <= 6; i++) {
    const x = -6.4 + (4.2 * i) / 6;
    awnIn.push(new THREE.Vector3(x, 0, B.z1 + 0.02));
    awnOut.push(new THREE.Vector3(x, 0, B.z1 + 1.95));
  }
  for (let i = 1; i <= 22; i++) {
    const a = A1 - A1 * (i / 22);
    awnIn.push(new THREE.Vector3(C.x + Math.cos(a) * (B.r + 0.02), 0, C.y + Math.sin(a) * (B.r + 0.02)));
    awnOut.push(new THREE.Vector3(C.x + Math.cos(a) * (B.r + 1.95), 0, C.y + Math.sin(a) * (B.r + 1.95)));
  }
  for (let i = 1; i <= 6; i++) {
    const z = -2.2 - (4.2 * i) / 6;
    awnIn.push(new THREE.Vector3(B.x1 + 0.02, 0, z));
    awnOut.push(new THREE.Vector3(B.x1 + 1.95, 0, z));
  }
  sweepRibbon(group, awnIn, awnOut, 7.92, 7.18, M.awning, {vSeg: 3});
  ribbonWall(group, awnOut, 7.06, () => 0.2, 0.07, M.awningEdge);
  // inner flashing
  ribbonWall(group, awnIn, 7.9, () => 0.16, 0.06, M.awningEdge);

  // pendant lamps under the awning
  const pendants = [];
  const pPositions = [
    [-5.05, 7.55, B.z1 + 0.9],
    [C.x + Math.cos(45 * DEG) * 3.75, 7.35, C.y + Math.sin(45 * DEG) * 3.75],
    [B.x1 + 0.9, 7.55, -4.75],
  ];
  for (const [pi, [x, y, z]] of pPositions.entries()) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    group.add(g);
    cylinder(g, 0.014, 0.014, 0.55, 5, 0, -0.27, 0, M.metalBlack);
    cylinder(g, 0.06, 0.06, 0.05, 10, 0, -0.55, 0, M.metalBlack);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.24, 0.24, 18, 1, true), M.metalBlack);
    shade.position.y = -0.68;
    shade.castShadow = true;
    g.add(shade);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.225, 0.2, 18, 1, true), M.brass);
    inner.position.y = -0.66;
    g.add(inner);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), M.bulb);
    bulb.position.y = -0.78;
    g.add(bulb);
    // one shared warm source for the verandah instead of three point lights
    if (pi === 1) {
      const light = new THREE.PointLight(0xffcf9c, 0, 16, 2);
      light.position.set(x, y - 0.8, z);
      group.add(light);
      pendants.push({light, base: 12});
    }
  }
  reg.pendants = pendants;

  /* -------------------------------------------------- hanging vine planters */
  const vineSpots = [];
  for (const deg of [18, 45, 72]) {
    const a = deg * DEG;
    const x = C.x + Math.cos(a) * (B.r + 0.72);
    const z = C.y + Math.sin(a) * (B.r + 0.72);
    const potTop = 3.42;
    const pot = new THREE.Mesh(
      lathe(
        [
          [0.02, 0],
          [0.14, 0.015],
          [0.2, 0.07],
          [0.22, 0.17],
          [0.2, 0.26],
          [0.16, 0.3],
        ],
        16,
        M.terracotta,
      ),
      M.terracotta,
    );
    pot.position.set(x, potTop - 0.3, z);
    pot.castShadow = true;
    group.add(pot);
    for (let k = 0; k < 3; k++) {
      const aa = a + (k - 1) * 0.35;
      const x2 = x + Math.cos(aa) * 0.14;
      const z2 = z + Math.sin(aa) * 0.14;
      const g = new THREE.CylinderGeometry(0.006, 0.006, 0.86, 4);
      g.translate(x2, 3.86, z2);
      put('dark', g);
    }
    // trailing vines
    for (let s = 0; s < 4; s++) {
      const ang = a + (s - 1.5) * 0.42;
      const spread = 0.18 + s * 0.03;
      for (let k = 0; k < 7; k++) {
        const t = k / 6;
        const drop = t * (0.55 + s * 0.12);
        vineSpots.push({
          x: x + Math.cos(ang) * spread * (0.5 + t) + Math.sin(k * 1.7) * 0.06,
          y: potTop - 0.18 - drop,
          z: z + Math.sin(ang) * spread * (0.5 + t) + Math.cos(k * 2.1) * 0.06,
          s: 0.16 + (1 - t) * 0.09,
          r: ang + k * 0.7,
        });
      }
    }
    for (let k = 0; k < 16; k++) {
      const ang = rand(r, 0, TAU);
      const rad = rand(r, 0.12, 0.36);
      vineSpots.push({x: x + Math.cos(ang) * rad, y: potTop + rand(r, -0.02, 0.18), z: z + Math.sin(ang) * rad, s: rand(r, 0.18, 0.3), r: ang});
    }
  }
  const vineGeo = new THREE.PlaneGeometry(1, 1);
  const vines = new THREE.InstancedMesh(vineGeo, M.leaf, vineSpots.length);
  const dum = new THREE.Object3D();
  for (let i = 0; i < vineSpots.length; i++) {
    const v = vineSpots[i];
    dum.position.set(v.x, v.y, v.z);
    dum.rotation.set(Math.sin(v.r) * 0.6, v.r, Math.cos(v.r) * 0.5);
    dum.scale.setScalar(v.s);
    dum.updateMatrix();
    vines.setMatrixAt(i, dum.matrix);
  }
  vines.instanceMatrix.needsUpdate = true;
  vines.castShadow = true;
  vines.frustumCulled = false;
  group.add(vines);

  /* ---------------------------------------------------------------- parapet */
  const perim = [];
  // left edge (front -> back)
  for (let i = 0; i <= 6; i++) perim.push(new THREE.Vector3(B.x0, 0, B.z1 - (B.z1 - B.z0) * (i / 6)));
  // back edge
  for (let i = 1; i <= 8; i++) perim.push(new THREE.Vector3(B.x0 + (B.x1 - B.x0) * (i / 8), 0, B.z0));
  // right edge (back -> corner arc start)
  for (let i = 1; i <= 8; i++) perim.push(new THREE.Vector3(B.x1, 0, B.z0 + ((B.z1 - B.r) - B.z0) * (i / 8)));
  // corner arc
  for (let i = 1; i <= 26; i++) {
    const a = A0 + (A1 * i) / 26;
    perim.push(new THREE.Vector3(C.x + Math.cos(a) * B.r, 0, C.y + Math.sin(a) * B.r));
  }
  // front edge (arc end -> left)
  for (let i = 1; i <= 8; i++) perim.push(new THREE.Vector3(B.x1 - B.r - (B.x1 - B.r - B.x0) * (i / 8), 0, B.z1));
  const parapet = ribbonWall(
    group,
    perim,
    B.baseY + B.h - 0.18,
    (p) => {
      const d = Math.hypot(p.x - C.x, p.z - C.y);
      const inCorner = p.x > C.x - 0.4 && p.z > C.y - 0.4 && Math.abs(d - B.r) < 0.35;
      let bump = 0;
      if (inCorner) {
        const ang = Math.atan2(p.z - C.y, p.x - C.x);
        bump = Math.sin(ang * 2) * 0.95;
      }
      return 0.72 + bump;
    },
    0.24,
    M.stuccoLight,
  );
  parapet.material = M.stuccoDouble;

  // raised curved plaque band + carved numerals, following the parapet arc
  const plaqueY = B.baseY + B.h + 0.42;
  const bandTheta = 1.3;
  const plaqueR = B.r + 0.245;
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(plaqueR, plaqueR, 1.24, 40, 1, true, Math.PI / 4 - bandTheta / 2, bandTheta),
    M.stuccoDouble,
  );
  band.position.set(C.x, plaqueY, C.y);
  band.castShadow = true;
  band.receiveShadow = true;
  group.add(band);

  const numTheta = 0.74;
  const numerals = new THREE.Mesh(
    new THREE.CylinderGeometry(plaqueR + 0.022, plaqueR + 0.022, 0.62, 40, 1, true, Math.PI / 4 - numTheta / 2, numTheta),
    M.numerals,
  );
  numerals.position.set(C.x, plaqueY + 0.02, C.y);
  numerals.renderOrder = 2;
  group.add(numerals);

  // dentils under the cornice
  for (const face of ['front', 'right']) {
    const n = face === 'front' ? 22 : 22;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      if (face === 'front') {
        const x = -9.4 + t * 7.0;
        if (x > -2.5) continue;
        putBox('stucco', 0.16, 0.2, 0.16, x, 10.92, B.z1 + 0.16, new THREE.Matrix4());
      } else {
        const z = -9.4 + t * 7.0;
        if (z > -2.5) continue;
        putBox('stucco', 0.16, 0.2, 0.16, B.x1 + 0.16, 10.92, z, new THREE.Matrix4());
      }
    }
  }

  /* ------------------------------------------------------------------ roof */
  const chimney = (x, z) => {
    box(group, 0.92, 1.65, 0.68, x, B.baseY + B.h + 0.8, z, M.stuccoLight);
    box(group, 1.04, 0.14, 0.8, x, B.baseY + B.h + 1.66, z, M.stoneSide);
    for (let i = 0; i < 2; i++) {
      cylinder(group, 0.1, 0.13, 0.36, 8, x - 0.2 + i * 0.4, B.baseY + B.h + 1.9, z, M.terracotta);
    }
  };
  chimney(-7.6, -3.4);
  chimney(-1.1, -8.0);

  // corrugated water tank on its stand
  const tank = new THREE.Group();
  tank.position.set(-7.2, B.baseY + B.h, -7.1);
  group.add(tank);
  for (const [dx, dz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) {
    cylinder(tank, 0.06, 0.06, 0.55, 6, dx, 0.27, dz, M.metalDarkSoft);
  }
  const tankBody = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 1.75, 24, 1, false), M.awning);
  tankBody.position.y = 1.45;
  tankBody.castShadow = true;
  tankBody.receiveShadow = true;
  tank.add(tankBody);
  const lid = new THREE.Mesh(new THREE.ConeGeometry(1.08, 0.36, 24), M.metalDarkSoft);
  lid.position.y = 2.5;
  lid.castShadow = true;
  tank.add(lid);
  cylinder(tank, 0.09, 0.09, 0.22, 8, 0, 0.62, 0, M.metalBlack);

  // roof vents
  for (const [x, z] of [[-4.2, -7.8], [0.4, -5.6]]) {
    cylinder(group, 0.18, 0.2, 0.5, 10, x, B.baseY + B.h + 0.22, z, M.metalDarkSoft);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 10), M.metalBlack);
    cap.position.set(x, B.baseY + B.h + 0.55, z);
    cap.castShadow = true;
    group.add(cap);
  }

  /* --------------------------------------------------------------- covers */
  const covers = [];
  const coverAt = (x, cy, material, label, page) => {
    const g = new THREE.Group();
    g.position.set(x, cy, B.z1 + 0.18);
    g.rotation.set(-0.015, 0, 0.012);
    group.add(g);
    box(g, 0.78, 1.04, 0.055, 0, 0, 0, M.frameDark, {shadow: true});
    box(g, 0.72, 0.98, 0.02, 0, 0, 0.035, M.paperEdge, {shadow: false});
    const art = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.88), material);
    art.position.z = 0.05;
    art.castShadow = false;
    art.receiveShadow = false;
    art.name = label;
    art.userData.pick = 'edit';
    art.userData.page = page;
    g.add(art);
    covers.push(art);
  };
  coverAt(-8.5, 2.02, M.paperStudio, 'cover-studio', 0);
  coverAt(-5.95, 2.02, M.paperVogue, 'cover-vogue', 1);

  /* ------------------------------------------------------------- gooseneck */
  const goose = new THREE.Group();
  goose.position.set(-9.1, 0, B.z1);
  group.add(goose);
  const gp = [
    new THREE.Vector3(0, 3.28, 0.03),
    new THREE.Vector3(0, 3.36, 0.3),
    new THREE.Vector3(0, 3.62, 0.52),
    new THREE.Vector3(0, 3.86, 0.62),
    new THREE.Vector3(0, 3.84, 0.78),
  ];
  tube(goose, gp, 0.028, M.metalBlack, {segments: 20, radial: 6});
  cylinder(goose, 0.09, 0.11, 0.05, 10, 0, 3.28, 0.02, M.metalBlack, {rx: Math.PI / 2});
  const gshade = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.2, 0.2, 16, 1, true), M.metalBlack);
  gshade.position.set(0, 3.73, 0.78);
  gshade.castShadow = true;
  goose.add(gshade);
  const gbulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), M.bulb);
  gbulb.position.set(0, 3.63, 0.78);
  goose.add(gbulb);
  const gspot = new THREE.SpotLight(0xffc78a, 0, 11, 0.62, 0.5, 1.4);
  gspot.position.set(-9.1, 3.6, B.z1 + 0.78);
  gspot.target.position.set(-8.4, 0.24, 2.9);
  gspot.castShadow = false;
  gspot.shadow.mapSize.set(768, 768);
  gspot.shadow.bias = -0.0005;
  gspot.shadow.normalBias = 0.02;
  group.add(gspot);
  group.add(gspot.target);

  /* --------------------------------------------------------- interior glow */
  // A single warm source behind the corner glazing; the window panes
  // themselves carry the emissive bookshop glow.
  const interiorLights = [];
  {
    const l = new THREE.PointLight(0xffb56b, 0, 14, 2);
    l.position.set(-1.4, 2.5, 2.1);
    group.add(l);
    interiorLights.push({light: l, base: 22});
  }

  /* ------------------------------------------------------------- flush batches */
  const batchMats = {
    trim: {mat: M.ironWhite, cast: true, receive: true},
    stucco: {mat: M.stuccoLight, cast: true, receive: true},
    glass: {mat: M.glass, cast: false, receive: false},
    doorGlass: {mat: M.glassDoor, cast: false, receive: false},
    glow: {mat: M.interior, cast: false, receive: false},
    sheen: {mat: M.sheen, cast: false, receive: false},
    filigree: {mat: M.filigree, cast: true, receive: true, depth: M.filigreeDepth},
    dark: {mat: M.metalBlack, cast: false, receive: false},
  };
  for (const key of Object.keys(BATCH)) {
    const geos = BATCH[key];
    if (!geos.length) continue;
    const spec = batchMats[key];
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, spec.mat);
    mesh.castShadow = spec.cast;
    mesh.receiveShadow = spec.receive;
    if (spec.depth) mesh.customDepthMaterial = spec.depth;
    if (key === 'glow') mesh.renderOrder = -1;
    if (key === 'sheen') mesh.renderOrder = 2;
    group.add(mesh);
  }

  reg.windowMats = glowMaterials;
  reg.interiors = interiorLights;
  reg.gooseneck = {spot: gspot, base: 42};

  return {group, covers, pendants, gooseneck: gspot, interiorLights};
}
