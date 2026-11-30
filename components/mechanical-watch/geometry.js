import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const TAU = Math.PI * 2;
export const V3 = THREE.Vector3;

export function makeMesh(geometry, material, name = '') {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function roundedBox(w, h, d, radius = 0.35, segments = 3) {
  return new RoundedBoxGeometry(w, h, d, segments, Math.min(radius, w / 2, h / 2, d / 2));
}

export function ringGeometry(outer, inner, depth, segments = 96, bevel = 0.08) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outer, 0, TAU, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, inner, 0, TAU, true);
  shape.holes.push(hole);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    curveSegments: segments / 4,
    bevelEnabled: bevel > 0,
    bevelSegments: 2,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, -depth / 2, 0);
  return geometry;
}

export function discGeometry(radius, depth, segments = 96, bevel = 0.05) {
  const geometry = new THREE.CylinderGeometry(radius, radius, depth, segments, 1, false);
  return geometry;
}

export function horizontalTorus(radius, tube, arc = TAU, segments = 96) {
  const geometry = new THREE.TorusGeometry(radius, tube, 10, segments, arc);
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

export function gearGeometry(teeth, module = 0.05, depth = 0.18, spokes = 5) {
  const pitch = teeth * module / 2;
  const root = Math.max(0.08, pitch - module * 1.2);
  const tip = pitch + module * 0.9;
  const step = TAU / teeth;
  const shape = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const points = [
      [root, a - step * 0.5],
      [root, a - step * 0.31],
      [tip, a - step * 0.17],
      [tip, a + step * 0.17],
      [root, a + step * 0.31],
      [root, a + step * 0.5],
    ];
    for (let j = 0; j < points.length; j++) {
      const [r, angle] = points[j];
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0 && j === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
  }
  shape.closePath();
  const centerHole = new THREE.Path();
  centerHole.absarc(0, 0, Math.max(0.12, pitch * 0.12), 0, TAU, true);
  shape.holes.push(centerHole);
  if (spokes > 0 && pitch > 0.55) {
    const inner = pitch * 0.3;
    const outer = pitch * 0.72;
    for (let i = 0; i < spokes; i++) {
      const a0 = (i / spokes) * TAU + 0.11;
      const a1 = ((i + 1) / spokes) * TAU - 0.11;
      const hole = new THREE.Path();
      hole.moveTo(Math.cos(a1) * inner, Math.sin(a1) * inner);
      hole.lineTo(Math.cos(a1) * outer, Math.sin(a1) * outer);
      hole.absarc(0, 0, outer, a1, a0, false);
      hole.lineTo(Math.cos(a0) * inner, Math.sin(a0) * inner);
      hole.absarc(0, 0, inner, a0, a1, true);
      shape.holes.push(hole);
    }
  }
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    curveSegments: 8,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: Math.min(0.018, module * 0.16),
    bevelThickness: Math.min(0.014, module * 0.12),
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, -depth / 2, 0);
  return geometry;
}

export function spiralCurve(radius, turns, y = 0, start = 0, direction = 1) {
  const points = [];
  const segments = Math.ceil(turns * 56);
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const angle = start + direction * t * turns * TAU;
    const r = 0.22 + radius * t;
    points.push(new V3(Math.cos(angle) * r, y, Math.sin(angle) * r));
  }
  return new THREE.CatmullRomCurve3(points);
}

export function spiralTube(radius, turns, tube = 0.025, y = 0, start = 0) {
  return new THREE.TubeGeometry(spiralCurve(radius, turns, y, start), Math.ceil(turns * 64), tube, 6, false);
}

export function arcCurve(radius, start, end, y = 0, segments = 64) {
  const points = [];
  for (let i = 0; i <= segments; i++) {
    const a = start + (end - start) * (i / segments);
    points.push(new V3(Math.cos(a) * radius, y, Math.sin(a) * radius));
  }
  return new THREE.CatmullRomCurve3(points);
}

export function arcTube(radius, start, end, tube = 0.1, y = 0) {
  return new THREE.TubeGeometry(arcCurve(radius, start, end, y), 72, tube, 8, false);
}

export function bridgeGeometry(points, depth = 0.55, bevel = 0.1) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    const p = points[i];
    const next = points[(i + 1) % points.length];
    shape.quadraticCurveTo(p[0], p[1], (p[0] + next[0]) / 2, (p[1] + next[1]) / 2);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    curveSegments: 12,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, -depth / 2, 0);
  return geometry;
}

export function sectorRingGeometry(outer, inner, start, end, depth) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outer, start, end, false);
  shape.lineTo(Math.cos(end) * inner, Math.sin(end) * inner);
  shape.absarc(0, 0, inner, end, start, true);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    curveSegments: 64,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.06,
    bevelThickness: 0.06,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, -depth / 2, 0);
  return geometry;
}

export function createScrew(materials, radius = 0.46, height = 0.28, cross = false, flip = false) {
  const group = new THREE.Group();
  const shaft = makeMesh(new THREE.CylinderGeometry(radius * 0.43, radius * 0.43, height * 2.6, 14), materials.bluedSteel, 'screw-shaft');
  shaft.position.y = -height * 1.25;
  group.add(shaft);
  const head = makeMesh(new THREE.CylinderGeometry(radius, radius * 0.93, height, 28), materials.bluedSteel, 'screw-head');
  group.add(head);
  const slotMat = materials.slot;
  const slotA = makeMesh(roundedBox(radius * 1.48, 0.025, Math.max(0.06, radius * 0.17), 0.015, 1), slotMat, 'screw-slot');
  slotA.position.y = height / 2 + 0.014;
  group.add(slotA);
  if (cross) {
    const slotB = slotA.clone();
    slotB.rotation.y = Math.PI / 2;
    group.add(slotB);
  }
  if (flip) group.rotation.x = Math.PI;
  return group;
}

export function createHand(length, width, tail, materials, lume = false) {
  const group = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-width * 0.34, -tail);
  shape.lineTo(-width * 0.5, length * 0.18);
  shape.lineTo(-width * 0.34, length * 0.82);
  shape.lineTo(0, length);
  shape.lineTo(width * 0.34, length * 0.82);
  shape.lineTo(width * 0.5, length * 0.18);
  shape.lineTo(width * 0.34, -tail);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.035,
    bevelThickness: 0.025,
  });
  geometry.rotateX(-Math.PI / 2);
  group.add(makeMesh(geometry, materials.polishedSteel, 'hand-body'));
  if (lume) {
    const inset = new THREE.Shape();
    inset.moveTo(-width * 0.19, length * 0.18);
    inset.lineTo(-width * 0.16, length * 0.76);
    inset.lineTo(0, length * 0.88);
    inset.lineTo(width * 0.16, length * 0.76);
    inset.lineTo(width * 0.19, length * 0.18);
    inset.closePath();
    const insetGeo = new THREE.ExtrudeGeometry(inset, { depth: 0.035, bevelEnabled: false });
    insetGeo.rotateX(-Math.PI / 2);
    const lumeMesh = makeMesh(insetGeo, materials.lume, 'hand-lume');
    lumeMesh.position.y = 0.14;
    group.add(lumeMesh);
  }
  return group;
}

export function createBraceletLink(materials, index) {
  const group = new THREE.Group();
  const center = makeMesh(roundedBox(7.7, 1.15, 6.0, 0.5, 3), materials.brushedSteel, `link-${index}-center`);
  group.add(center);
  for (const side of [-1, 1]) {
    const outer = makeMesh(roundedBox(4.65, 1.28, 6.05, 0.48, 3), materials.polishedSteel, `link-${index}-outer-${side}`);
    outer.position.set(side * 6.05, -0.06, 0);
    group.add(outer);
    const inset = makeMesh(roundedBox(3.4, 0.055, 4.75, 0.22, 2), materials.satinSteel, `link-${index}-inset-${side}`);
    inset.position.set(side * 6.05, 0.6, 0);
    group.add(inset);
  }
  const pin = makeMesh(new THREE.CylinderGeometry(0.19, 0.19, 17.2, 12), materials.polishedSteel, `link-${index}-pin`);
  pin.rotation.z = Math.PI / 2;
  pin.position.set(0, -0.28, 2.75);
  group.add(pin);
  return group;
}

export function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  draw(context, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function dialTexture() {
  return canvasTexture(2048, 2048, (ctx, w, h) => {
    const c = w / 2;
    const gradient = ctx.createRadialGradient(c, c, 40, c, c, c);
    gradient.addColorStop(0, '#214454');
    gradient.addColorStop(0.46, '#0d2230');
    gradient.addColorStop(1, '#041019');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(c, c);
    for (let i = 0; i < 720; i++) {
      const a = (i / 720) * TAU;
      const alpha = i % 2 ? 0.025 : 0.07;
      ctx.strokeStyle = `rgba(160,210,225,${alpha})`;
      ctx.lineWidth = i % 3 ? 1 : 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 120, Math.sin(a) * 120);
      ctx.lineTo(Math.cos(a) * 980, Math.sin(a) * 980);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(202,225,231,.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 934, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU - Math.PI / 2;
      const major = i % 5 === 0;
      const r0 = major ? 874 : 901;
      const r1 = 928;
      ctx.strokeStyle = major ? '#d5e5e8' : 'rgba(190,214,220,.58)';
      ctx.lineWidth = major ? 5 : 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e8f0ee';
    ctx.font = '500 102px Georgia, serif';
    const numerals = ['12', '1', '2', '', '4', '5', '6', '7', '8', '9', '10', '11'];
    numerals.forEach((text, i) => {
      if (!text) return;
      const a = (i / 12) * TAU - Math.PI / 2;
      ctx.fillText(text, Math.cos(a) * 738, Math.sin(a) * 738 + 4);
    });
    ctx.fillStyle = '#d8e7e7';
    ctx.font = '600 82px Georgia, serif';
    ctx.fillText('A U R E L', 0, -285);
    ctx.fillStyle = '#8fb2bd';
    ctx.font = '400 29px Arial, sans-serif';
    ctx.fillText('M A N U F A C T U R E', 0, -218);
    ctx.fillStyle = '#d6e5e6';
    ctx.font = '500 35px Arial, sans-serif';
    ctx.fillText('CALIBRE AW–01', 0, 320);
    ctx.fillStyle = '#7f9faa';
    ctx.font = '400 25px Arial, sans-serif';
    ctx.fillText('AUTOMATIC  ·  25 JEWELS', 0, 370);
    ctx.strokeStyle = 'rgba(151,189,198,.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-390, 150, 118, Math.PI * 0.72, Math.PI * 2.28);
    ctx.stroke();
    ctx.fillStyle = '#a9c4ca';
    ctx.font = '400 24px Arial, sans-serif';
    ctx.fillText('POWER RESERVE', -390, 45);
    ctx.fillStyle = '#e4efec';
    ctx.font = '500 36px Georgia, serif';
    ctx.fillText('38 h', -390, 298);
    ctx.strokeStyle = '#d3b268';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-424, 180);
    ctx.lineTo(-356, 180);
    ctx.stroke();
    ctx.fillStyle = '#7897a1';
    ctx.font = '400 22px Arial, sans-serif';
    ctx.fillText('28,800 VPH', 0, 650);
    ctx.restore();
    ctx.clearRect(1440, 956, 168, 136);
    ctx.strokeStyle = '#c9a75f';
    ctx.lineWidth = 7;
    ctx.strokeRect(1440, 956, 168, 136);
  });
}

export function perlageTexture() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#aeb7b8';
    ctx.fillRect(0, 0, w, h);
    for (let y = -24; y < h + 24; y += 32) {
      for (let x = -24; x < w + 24; x += 32) {
        const ox = x + ((y / 32) % 2) * 16;
        const g = ctx.createRadialGradient(ox - 5, y - 6, 2, ox, y, 18);
        g.addColorStop(0, 'rgba(255,255,255,.34)');
        g.addColorStop(0.55, 'rgba(215,224,224,.13)');
        g.addColorStop(1, 'rgba(32,45,50,.22)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ox, y, 18, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(ox, y, 17, 0.2, Math.PI * 1.45);
        ctx.stroke();
      }
    }
  });
}

export function genevaTexture() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#c4cbca';
    ctx.fillRect(0, 0, w, h);
    for (let x = -h; x < w + h; x += 76) {
      const g = ctx.createLinearGradient(x, 0, x + 48, 0);
      g.addColorStop(0, 'rgba(255,255,255,.02)');
      g.addColorStop(0.42, 'rgba(255,255,255,.44)');
      g.addColorStop(0.58, 'rgba(28,42,46,.16)');
      g.addColorStop(1, 'rgba(255,255,255,.03)');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 48, h);
    }
  });
}

export function brushedTexture() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#9da7a8';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const y = Math.random() * h;
      const v = 120 + Math.floor(Math.random() * 100);
      ctx.strokeStyle = `rgba(${v},${v + 5},${v + 7},${0.04 + Math.random() * 0.1})`;
      ctx.lineWidth = Math.random() < 0.85 ? 0.5 : 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + Math.random() * 0.8);
      ctx.stroke();
    }
  });
}

export function textTexture(text, subtext = '', color = '#d7e6e8', width = 1024, height = 256) {
  return canvasTexture(width, height, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.font = `600 ${subtext ? 72 : 88}px Arial, sans-serif`;
    ctx.fillText(text, w / 2, subtext ? h * 0.4 : h / 2);
    if (subtext) {
      ctx.fillStyle = 'rgba(190,211,215,.72)';
      ctx.font = '400 30px Arial, sans-serif';
      ctx.fillText(subtext, w / 2, h * 0.76);
    }
  });
}

export function casebackTexture() {
  return canvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.translate(w / 2, h / 2);
    ctx.strokeStyle = 'rgba(211,226,228,.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 438, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 380, 0, TAU);
    ctx.stroke();
    const circular = 'AUREL  ·  CALIBRE AW–01  ·  AUTOMATIC  ·  25 JEWELS  ·  SAPPHIRE  ·  ';
    ctx.fillStyle = 'rgba(219,231,232,.72)';
    ctx.font = '500 30px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < circular.length; i++) {
      const a = (i / circular.length) * TAU - Math.PI / 2;
      ctx.save();
      ctx.rotate(a + Math.PI / 2);
      ctx.fillText(circular[i], 0, -410);
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(225,236,236,.82)';
    ctx.font = '600 86px Georgia, serif';
    ctx.fillText('AW–01', 0, -45);
    ctx.fillStyle = 'rgba(185,207,211,.72)';
    ctx.font = '400 29px Arial, sans-serif';
    ctx.fillText('SWISS MADE · EDUCATIONAL MODEL', 0, 58);
    ctx.fillText('Ø 25.6 mm  /  4.6 mm  /  28,800 VPH', 0, 112);
  });
}
