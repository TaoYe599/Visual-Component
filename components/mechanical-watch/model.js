import * as THREE from 'three';
import { ASSEMBLIES, MODEL_META, MOVEMENT_LAYOUT, PART_DEFS } from './data.js';
import { movementStateAt } from './movement.js';
import {
  TAU, V3, arcTube, bridgeGeometry, casebackTexture, createBraceletLink, createHand,
  createScrew, dialTexture, discGeometry, gearGeometry, horizontalTorus, makeMesh,
  ringGeometry, roundedBox, sectorRingGeometry, spiralTube, textTexture,
} from './geometry.js';

function addJewel(group, materials, x, y, z, scale = 1) {
  const setting = makeMesh(new THREE.CylinderGeometry(0.42 * scale, 0.42 * scale, 0.12, 28), materials.gold, 'jewel-setting');
  setting.position.set(x, y, z);
  group.add(setting);
  const jewel = makeMesh(new THREE.CylinderGeometry(0.27 * scale, 0.27 * scale, 0.16, 28), materials.ruby, 'ruby-jewel');
  jewel.position.set(x, y + 0.08, z);
  group.add(jewel);
  const hole = makeMesh(new THREE.CylinderGeometry(0.075 * scale, 0.075 * scale, 0.18, 16), materials.slot, 'jewel-hole');
  hole.position.set(x, y + 0.1, z);
  group.add(hole);
}

function makeDialBase() {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 17.3, 0, TAU, false);
  const hole = new THREE.Path();
  hole.moveTo(7.0, -1.1);
  hole.lineTo(9.5, -1.1);
  hole.lineTo(9.5, 1.1);
  hole.lineTo(7.0, 1.1);
  hole.closePath();
  shape.holes.push(hole);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.28,
    steps: 1,
    curveSegments: 96,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.05,
    bevelThickness: 0.04,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, -0.14, 0);
  return geometry;
}

function escapeWheelGeometry() {
  const teeth = 15;
  const step = TAU / teeth;
  const shape = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const points = [
      [0.43, a - step * 0.48],
      [0.82, a - step * 0.05],
      [0.76, a + step * 0.12],
      [0.43, a + step * 0.48],
    ];
    points.forEach(([r, angle], j) => {
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0 && j === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
  }
  shape.closePath();
  const center = new THREE.Path();
  center.absarc(0, 0, 0.12, 0, TAU, true);
  shape.holes.push(center);
  for (let i = 0; i < 5; i++) {
    const a0 = (i / 5) * TAU + 0.1;
    const a1 = ((i + 1) / 5) * TAU - 0.1;
    const hole = new THREE.Path();
    hole.moveTo(Math.cos(a1) * 0.2, Math.sin(a1) * 0.2);
    hole.lineTo(Math.cos(a1) * 0.5, Math.sin(a1) * 0.5);
    hole.absarc(0, 0, 0.5, a1, a0, false);
    hole.lineTo(Math.cos(a0) * 0.2, Math.sin(a0) * 0.2);
    hole.absarc(0, 0, 0.2, a0, a1, true);
    shape.holes.push(hole);
  }
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.012,
    bevelThickness: 0.01,
    curveSegments: 8,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, -0.07, 0);
  return geometry;
}

function makeGear(teeth, module, materials, material = materials.brass, pinion = null, depth = 0.18) {
  const group = new THREE.Group();
  group.add(makeMesh(gearGeometry(teeth, module, depth, teeth > 30 ? 5 : 0), material, 'gear-wheel'));
  const hub = makeMesh(new THREE.CylinderGeometry(Math.max(0.22, teeth * module * 0.09), Math.max(0.22, teeth * module * 0.09), depth + 0.16, 28), material, 'gear-hub');
  group.add(hub);
  if (pinion) {
    const pinionMesh = makeMesh(gearGeometry(pinion, module, depth + 0.12, 0), materials.bluedSteel, 'gear-pinion');
    pinionMesh.position.y = 0.25;
    group.add(pinionMesh);
  }
  return group;
}

function makeCrown(materials) {
  const group = new THREE.Group();
  const body = makeMesh(new THREE.CylinderGeometry(2.5, 2.5, 2.8, 64), materials.brushedSteel, 'crown-body');
  body.rotation.z = -Math.PI / 2;
  group.add(body);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU;
    const tooth = makeMesh(roundedBox(2.25, 0.28, 0.3, 0.06, 1), materials.polishedSteel, 'crown-knurl');
    tooth.position.set(0, Math.cos(a) * 2.48, Math.sin(a) * 2.48);
    tooth.rotation.x = a;
    group.add(tooth);
  }
  const cap = makeMesh(new THREE.CylinderGeometry(2.12, 2.12, 0.18, 64), materials.polishedSteel, 'crown-cap');
  cap.rotation.z = -Math.PI / 2;
  cap.position.x = 1.48;
  group.add(cap);
  const logo = makeMesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ map: textTexture('A', '', '#26383e'), transparent: true, depthWrite: false }), 'crown-logo');
  logo.rotation.y = Math.PI / 2;
  logo.position.x = 1.59;
  group.add(logo);
  return group;
}

function makeBracelet(materials, sign) {
  const group = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const link = createBraceletLink(materials, i);
    link.position.set(0, -i * 0.5, sign * (3.2 + i * 6.05));
    link.rotation.x = sign * i * 0.035;
    group.add(link);
  }
  const clasp = makeMesh(roundedBox(15.8, 1.5, 9.2, 0.65, 3), materials.brushedSteel, 'folding-clasp');
  clasp.position.set(0, -5.0, sign * 53.5);
  clasp.rotation.x = sign * 0.28;
  group.add(clasp);
  const claspInset = makeMesh(roundedBox(10.5, 0.05, 5.9, 0.3, 2), materials.satinSteel, 'clasp-inset');
  claspInset.position.set(0, -4.2, sign * 53.5);
  claspInset.rotation.x = sign * 0.28;
  group.add(claspInset);
  const badge = makeMesh(new THREE.PlaneGeometry(5.6, 1.5), new THREE.MeshStandardMaterial({ map: textTexture('AUREL', '', '#34474d'), transparent: true, roughness: 0.45, metalness: 0.3 }), 'clasp-badge');
  badge.rotation.x = -Math.PI / 2 + sign * 0.28;
  badge.position.set(0, -4.12, sign * 53.5);
  group.add(badge);
  return group;
}

function makeDateDisc(materials) {
  const group = new THREE.Group();
  const disc = makeMesh(new THREE.CylinderGeometry(9.6, 9.6, 0.1, 96), materials.polishedSteel, 'date-disc-body');
  group.add(disc);
  const number = makeMesh(new THREE.PlaneGeometry(2.2, 1.8), new THREE.MeshBasicMaterial({ map: textTexture('25', '', '#101a20', 256, 256), transparent: true, depthWrite: false }), 'date-number');
  number.rotation.x = -Math.PI / 2;
  number.position.set(8.15, 0.075, 0);
  group.add(number);
  return group;
}

function makeBalance(materials) {
  const group = new THREE.Group();
  group.add(makeMesh(horizontalTorus(3.35, 0.17), materials.gold, 'balance-rim'));
  for (let i = 0; i < 4; i++) {
    const spoke = makeMesh(roundedBox(0.24, 0.18, 3.05, 0.06, 1), materials.gold, 'balance-spoke');
    spoke.position.set(Math.sin((i / 4) * Math.PI) * 1.55, 0, Math.cos((i / 4) * Math.PI) * 1.55);
    spoke.rotation.y = (i / 4) * Math.PI;
    group.add(spoke);
  }
  group.add(makeMesh(new THREE.CylinderGeometry(0.55, 0.55, 0.28, 40), materials.polishedSteel, 'balance-hub'));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const screw = makeMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 12), materials.gold, 'timing-screw');
    screw.position.set(Math.cos(a) * 3.34, 0.02, Math.sin(a) * 3.34);
    group.add(screw);
  }
  return group;
}

function makeRotor(materials) {
  const group = new THREE.Group();
  const weight = makeMesh(sectorRingGeometry(12.15, 8.45, 0, Math.PI, 0.58), materials.brass, 'rotor-weight');
  group.add(weight);
  group.add(makeMesh(arcTube(11.65, 0.05, Math.PI - 0.05, 0.36, 0.31), materials.gold, 'rotor-gold-rim'));
  const arm = makeMesh(roundedBox(2.25, 0.56, 8.4, 0.5, 3), materials.bridge, 'rotor-arm');
  arm.position.set(0, 0, -4.4);
  group.add(arm);
  group.add(makeMesh(new THREE.CylinderGeometry(1.82, 1.82, 0.68, 64), materials.bridge, 'rotor-hub'));
  const engraving = makeMesh(new THREE.PlaneGeometry(4.0, 1.1), new THREE.MeshStandardMaterial({ map: textTexture('AUREL', 'CALIBRE AW–01 · 25 JEWELS', '#263b42'), transparent: true, roughness: 0.5, metalness: 0.2 }), 'rotor-engraving');
  engraving.rotation.x = -Math.PI / 2;
  engraving.position.set(0, 0.315, -4.6);
  group.add(engraving);
  return group;
}

function makeMainplate(materials) {
  const group = new THREE.Group();
  group.add(makeMesh(new THREE.CylinderGeometry(12.55, 12.55, 1.05, 128), materials.rhodium, 'mainplate-body'));
  const recesses = [[-8, -5.8, 1.0], [-7.8, 5.7, 1.2], [7.9, -5.8, 1.1], [7.4, 6.4, 1.0], [0, -8.6, 1.35], [0, 8.8, 1.1]];
  for (const [x, z, r] of recesses) {
    const hole = makeMesh(new THREE.CylinderGeometry(r, r, 0.035, 36), materials.darkSteel, 'mainplate-recess');
    hole.position.set(x, 0.545, z);
    group.add(hole);
    const rim = makeMesh(horizontalTorus(r, 0.045), materials.polishedSteel, 'mainplate-recess-rim');
    rim.position.set(x, 0.57, z);
    group.add(rim);
  }
  const engraving = makeMesh(new THREE.PlaneGeometry(4.4, 1.2), new THREE.MeshStandardMaterial({ map: textTexture('AW–01', 'TWENTY-FIVE JEWELS', '#31464c'), transparent: true, roughness: 0.55 }), 'mainplate-engraving');
  engraving.rotation.x = -Math.PI / 2;
  engraving.position.set(0, 0.57, 9.7);
  group.add(engraving);
  return group;
}

function makeTrainBridge(materials) {
  const group = new THREE.Group();
  group.add(makeMesh(bridgeGeometry([[-4.2, -3.3], [-1.0, -4.9], [3.1, -3.6], [5.5, -1.0], [5.0, 3.1], [2.7, 4.5], [-0.8, 3.8], [-2.5, 1.1]], 0.5, 0.12), materials.bridge, 'train-bridge-body'));
  addJewel(group, materials, -1.0, 0.32, -0.7, 0.9);
  addJewel(group, materials, 1.25, 0.32, -0.7, 0.85);
  addJewel(group, materials, 2.3125, 0.32, 1.1403, 0.9);
  addJewel(group, materials, 4.4375, 0.32, 1.1403, 0.75);
  return group;
}

function makeBarrelBridge(materials) {
  const group = new THREE.Group();
  group.add(makeMesh(bridgeGeometry([[-4.6, -3.5], [-1.5, -4.6], [2.1, -3.4], [3.0, -0.4], [1.5, 3.4], [-2.2, 4.2], [-4.7, 1.4]], 0.52, 0.12), materials.bridge, 'barrel-bridge-body'));
  addJewel(group, materials, 1.5, 0.34, 0.7245, 1.0);
  addJewel(group, materials, -1.8, 0.34, 2.3, 0.85);
  return group;
}

function makeBalanceCock(materials) {
  const group = new THREE.Group();
  group.add(makeMesh(bridgeGeometry([[-1.2, -2.7], [0.8, -3.0], [1.8, -0.5], [1.0, 2.9], [-0.8, 3.0], [-1.7, 0.4]], 0.5, 0.1), materials.bridge, 'balance-cock-body'));
  group.add(makeMesh(horizontalTorus(0.78, 0.13), materials.gold, 'cock-regulator-ring'));
  return group;
}

function makeJewelSet(materials) {
  const group = new THREE.Group();
  const c = MOVEMENT_LAYOUT.centers;
  const positions = [
    [c.barrel[0], 0, c.barrel[1]], [c.barrel[0], 0.45, c.barrel[1]], [0, 0, 0], [0, 0.45, 0],
    [c.third[0], 0, c.third[1]], [c.third[0], 0.45, c.third[1]], [c.fourth[0], 0, c.fourth[1]], [c.fourth[0], 0.45, c.fourth[1]],
    [c.escape[0], 0, c.escape[1]], [c.escape[0], 0.45, c.escape[1]], [c.balance[0], 0, c.balance[1]], [c.balance[0], 0.55, c.balance[1]],
    [c.pallet[0], 0, c.pallet[1]], [c.pallet[0], 0.35, c.pallet[1]], [-2.8, 0, 2.4], [2.8, 0, -2.4],
    [11.7, 0, -1.5], [10.2, 0, 1.6], [13.3, 0, 0], [0.95, 0, 0], [-0.95, 0, 0],
    [0, 0, 0.95], [0, 0, -0.95], [-1.8, 0.15, 1.28],
  ];
  positions.forEach(([x, y, z], i) => addJewel(group, materials, x, y, z, i < 14 ? 0.82 : 0.62));
  return group;
}

function makeCaseMiddle(materials) {
  const group = new THREE.Group();
  group.add(makeMesh(ringGeometry(20.4, 17.75, 8.15, 128, 0.16), materials.brushedSteel, 'case-middle-body'));
  for (const y of [-3.75, 3.75]) {
    const rim = makeMesh(horizontalTorus(20.22, 0.24), materials.polishedSteel, 'case-polished-rim');
    rim.position.y = y;
    group.add(rim);
  }
  const inner = makeMesh(ringGeometry(18.05, 17.55, 7.5, 96, 0.04), materials.darkSteel, 'case-inner-wall');
  group.add(inner);
  return group;
}

function makeCaseBack(materials) {
  const group = new THREE.Group();
  group.add(makeMesh(new THREE.CylinderGeometry(18.15, 18.15, 1.05, 128), materials.brushedSteel, 'caseback-body'));
  const backRing = makeMesh(horizontalTorus(17.4, 0.16), materials.polishedSteel, 'caseback-ring');
  backRing.position.y = -0.57;
  group.add(backRing);
  const engraving = makeMesh(new THREE.CircleGeometry(16.8, 128), new THREE.MeshStandardMaterial({ map: casebackTexture(), transparent: true, roughness: 0.52, metalness: 0.35, depthWrite: false }), 'caseback-engraving');
  engraving.rotation.x = Math.PI / 2;
  engraving.position.y = -0.59;
  group.add(engraving);
  return group;
}

function makeDial(materials) {
  const group = new THREE.Group();
  group.add(makeMesh(makeDialBase(), materials.dial, 'dial-base'));
  const faceMaterial = new THREE.MeshStandardMaterial({
    map: dialTexture(), color: '#ffffff', metalness: 0.32, roughness: 0.42,
    transparent: true, alphaTest: 0.08, envMapIntensity: 0.75,
  });
  const face = makeMesh(new THREE.CircleGeometry(17.28, 128), faceMaterial, 'dial-print');
  face.rotation.x = -Math.PI / 2;
  face.position.y = 0.195;
  group.add(face);
  return group;
}

function makeHourMarkers(materials) {
  const group = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const count = i === 0 ? 2 : 1;
    for (let j = 0; j < count; j++) {
      const offset = count === 2 ? (j === 0 ? -0.48 : 0.48) : 0;
      const marker = makeMesh(roundedBox(i === 0 ? 0.64 : 0.82, 0.38, i === 0 ? 2.15 : 2.45, 0.13, 2), materials.polishedSteel, 'applied-marker');
      marker.position.set(Math.sin(a) * 14.85 + Math.cos(a) * offset, 0, -Math.cos(a) * 14.85 + Math.sin(a) * offset);
      marker.rotation.y = -a;
      group.add(marker);
      const lume = makeMesh(roundedBox(i === 0 ? 0.36 : 0.46, 0.05, i === 0 ? 1.75 : 2.02, 0.08, 2), materials.lume, 'marker-lume');
      lume.position.copy(marker.position);
      lume.position.y = 0.215;
      lume.rotation.y = -a;
      group.add(lume);
    }
  }
  return group;
}

function makeMinuteTrack(materials) {
  const group = new THREE.Group();
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * TAU;
    const major = i % 5 === 0;
    const tick = makeMesh(roundedBox(major ? 0.12 : 0.07, 0.045, major ? 0.65 : 0.3, 0.015, 1), materials.satinSteel, 'minute-tick');
    tick.position.set(Math.sin(a) * 16.5, 0, -Math.cos(a) * 16.5);
    tick.rotation.y = -a;
    group.add(tick);
  }
  return group;
}

function makeDateWindow(materials) {
  const group = new THREE.Group();
  const recess = makeMesh(roundedBox(2.72, 0.08, 2.25, 0.12, 2), materials.black, 'date-window-recess');
  group.add(recess);
  const frameParts = [
    [2.9, 0.11, 0.16, 0, 0.08, -1.15], [2.9, 0.11, 0.16, 0, 0.08, 1.15],
    [0.16, 0.11, 2.15, -1.37, 0.08, 0], [0.16, 0.11, 2.15, 1.37, 0.08, 0],
  ];
  for (const [w, h, d, x, y, z] of frameParts) {
    const frame = makeMesh(roundedBox(w, h, d, 0.04, 1), materials.gold, 'date-window-frame');
    frame.position.set(x, y, z);
    group.add(frame);
  }
  return group;
}

function makeRotorBearing(materials) {
  const group = new THREE.Group();
  group.add(makeMesh(ringGeometry(1.62, 1.24, 0.22, 64, 0.03), materials.polishedSteel, 'rotor-bearing-race'));
  group.add(makeMesh(ringGeometry(0.94, 0.48, 0.28, 64, 0.03), materials.bluedSteel, 'rotor-bearing-inner'));
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    const ball = makeMesh(new THREE.SphereGeometry(0.17, 16, 12), materials.polishedSteel, 'bearing-ball');
    ball.position.set(Math.cos(a) * 1.08, 0.05, Math.sin(a) * 1.08);
    group.add(ball);
  }
  return group;
}

function makePalletFork(materials) {
  const group = new THREE.Group();
  group.add(makeMesh(new THREE.CylinderGeometry(0.24, 0.24, 0.22, 24), materials.polishedSteel, 'pallet-pivot'));
  for (const sign of [-1, 1]) {
    const arm = makeMesh(roundedBox(0.24, 0.16, 1.45, 0.05, 1), materials.polishedSteel, 'pallet-arm');
    arm.position.set(sign * 0.43, 0, -0.56);
    arm.rotation.y = sign * 0.48;
    group.add(arm);
    const pallet = makeMesh(roundedBox(0.38, 0.2, 0.24, 0.04, 1), materials.ruby, 'ruby-pallet');
    pallet.position.set(sign * 0.72, 0.03, -1.05);
    pallet.rotation.y = sign * 0.48;
    group.add(pallet);
  }
  const fork = makeMesh(roundedBox(0.72, 0.16, 0.22, 0.04, 1), materials.polishedSteel, 'fork-tail');
  fork.position.z = 0.62;
  group.add(fork);
  return group;
}

function makeKeyless(materials, type) {
  const group = new THREE.Group();
  if (type === 'yoke') {
    group.add(makeMesh(bridgeGeometry([[-0.5, -1.4], [0.5, -1.2], [1.2, 0.2], [0.5, 1.6], [-0.6, 1.3], [-1.0, 0]], 0.2, 0.04), materials.polishedSteel, 'yoke-body'));
  } else {
    group.add(makeMesh(bridgeGeometry([[-1.8, -0.25], [-0.4, -0.55], [1.9, 0.15], [1.5, 0.55], [-0.5, 0.4], [-1.9, 0.2]], 0.18, 0.04), materials.polishedSteel, 'setting-lever-body'));
  }
  group.add(makeMesh(new THREE.CylinderGeometry(0.2, 0.2, 0.24, 20), materials.bluedSteel, 'keyless-pivot'));
  return group;
}

export function buildWatch(theme) {
  const materials = theme.materials;
  const root = new THREE.Group();
  root.name = MODEL_META.id;
  const parts = new Map();
  const dynamic = { gears: {}, hands: {}, reversers: [] };
  let meshCount = 0;

  function register(id, builder) {
    const def = PART_DEFS.find((part) => part.id === id);
    if (!def) throw new Error(`Unknown watch part: ${id}`);
    const group = builder();
    group.name = `${def.index || ''} ${def.cn}`.trim();
    group.position.set(...def.pos);
    group.userData.partId = id;
    group.userData.basePosition = group.position.clone();
    group.userData.explodeVector = new V3(...def.explode);
    group.userData.tier = def.tier;
    group.userData.explodeValue = 0;
    group.traverse((object) => {
      if (object.isMesh) {
        object.userData.partId = id;
        meshCount++;
      }
    });
    root.add(group);
    parts.set(id, { def, group, anchor: new V3(...def.pos) });
    return group;
  }

  register('case-middle', () => makeCaseMiddle(materials));
  register('case-back', () => makeCaseBack(materials));
  register('case-back-gasket', () => {
    const g = new THREE.Group();
    g.add(makeMesh(horizontalTorus(17.55, 0.28), materials.gasket, 'caseback-gasket'));
    return g;
  });
  register('bezel', () => {
    const g = new THREE.Group();
    g.add(makeMesh(ringGeometry(20.4, 17.82, 1.05, 128, 0.15), materials.polishedSteel, 'bezel-body'));
    g.add(makeMesh(horizontalTorus(17.95, 0.1), materials.cyan, 'bezel-inner-accent'));
    return g;
  });
  register('sapphire', () => {
    const g = new THREE.Group();
    g.add(makeMesh(new THREE.CylinderGeometry(17.78, 17.78, 0.52, 128), materials.glass, 'sapphire-crystal'));
    const edge = makeMesh(horizontalTorus(17.72, 0.055), materials.cyan, 'crystal-edge');
    edge.material = materials.cyan.clone();
    edge.material.emissiveIntensity = 0.45;
    g.add(edge);
    return g;
  });
  register('crystal-gasket', () => {
    const g = new THREE.Group();
    g.add(makeMesh(horizontalTorus(17.5, 0.22), materials.gasket, 'crystal-gasket'));
    return g;
  });
  register('crown', () => makeCrown(materials));
  register('crown-tube', () => {
    const g = new THREE.Group();
    const tube = makeMesh(new THREE.CylinderGeometry(1.25, 1.25, 3.6, 48), materials.polishedSteel, 'crown-tube-body');
    tube.rotation.z = -Math.PI / 2;
    g.add(tube);
    return g;
  });
  register('stem', () => {
    const g = new THREE.Group();
    const stem = makeMesh(new THREE.CylinderGeometry(0.3, 0.3, 8.4, 24), materials.bluedSteel, 'stem-body');
    stem.rotation.z = -Math.PI / 2;
    g.add(stem);
    return g;
  });
  for (const id of ['lug-fl', 'lug-fr', 'lug-bl', 'lug-br']) {
    register(id, () => {
      const g = new THREE.Group();
      g.add(makeMesh(roundedBox(5.0, 6.0, 10.8, 1.15, 4), materials.brushedSteel, 'lug-body'));
      const shoulder = makeMesh(roundedBox(4.4, 4.8, 3.0, 0.9, 3), materials.polishedSteel, 'lug-shoulder');
      shoulder.position.z = id.endsWith('l') ? 3.4 : -3.4;
      g.add(shoulder);
      return g;
    });
  }
  for (const id of ['spring-bar-front', 'spring-bar-back']) {
    register(id, () => {
      const g = new THREE.Group();
      const bar = makeMesh(new THREE.CylinderGeometry(0.28, 0.28, 22.4, 20), materials.polishedSteel, 'spring-bar-body');
      bar.rotation.z = Math.PI / 2;
      g.add(bar);
      return g;
    });
  }
  register('bracelet-front', () => makeBracelet(materials, 1));
  register('bracelet-back', () => makeBracelet(materials, -1));

  register('dial-plate', () => makeDial(materials));
  register('chapter-ring', () => {
    const g = new THREE.Group();
    g.add(makeMesh(ringGeometry(17.35, 16.45, 0.12, 128, 0.025), materials.satinSteel, 'chapter-ring-body'));
    return g;
  });
  register('hour-markers', () => makeHourMarkers(materials));
  register('minute-track', () => makeMinuteTrack(materials));
  register('hour-hand', () => createHand(9.4, 1.18, 1.5, materials, true));
  register('minute-hand', () => createHand(13.0, 0.92, 1.8, materials, true));
  register('second-hand', () => {
    const g = new THREE.Group();
    const needle = makeMesh(roundedBox(0.16, 0.1, 15.8, 0.04, 1), materials.cyan, 'second-needle');
    needle.position.z = -4.9;
    g.add(needle);
    const counter = makeMesh(new THREE.CylinderGeometry(0.42, 0.42, 0.13, 32), materials.cyan, 'second-counterweight');
    counter.position.z = 2.1;
    g.add(counter);
    g.add(makeMesh(new THREE.CylinderGeometry(0.23, 0.23, 0.2, 24), materials.polishedSteel, 'second-pin'));
    return g;
  });
  register('date-disc', () => makeDateDisc(materials));
  register('date-window', () => makeDateWindow(materials));

  register('barrel', () => {
    const spec = MODEL_META.gearTrain.find((gear) => gear.id === 'barrel');
    const g = makeGear(spec.teeth, MOVEMENT_LAYOUT.module, materials, materials.brass, spec.pinion, 0.2);
    const drum = makeMesh(ringGeometry(1.82, 1.55, 0.68, 72, 0.035), materials.brass, 'barrel-drum');
    drum.position.y = 0.25;
    g.add(drum);
    return g;
  });
  register('barrel-lid', () => {
    const g = new THREE.Group();
    g.add(makeMesh(new THREE.CylinderGeometry(1.8, 1.8, 0.16, 72), materials.brass, 'barrel-lid'));
    g.add(makeMesh(horizontalTorus(1.62, 0.045), materials.gold, 'barrel-lid-rim'));
    return g;
  });
  register('mainspring', () => {
    const g = new THREE.Group();
    g.add(makeMesh(spiralTube(1.4, 6.5, 0.045), materials.bluedSteel, 'mainspring-spiral'));
    const terminal = makeMesh(arcTube(1.48, 0, Math.PI * 1.4, 0.045), materials.bluedSteel, 'mainspring-terminal');
    terminal.position.y = 0.01;
    g.add(terminal);
    return g;
  });
  register('ratchet-wheel', () => makeGear(48, 0.07, materials, materials.brass, null, 0.22));
  register('crown-wheel', () => makeGear(32, 0.07, materials, materials.polishedSteel, null, 0.2));
  register('winding-pinion', () => {
    const g = makeGear(12, 0.09, materials, materials.polishedSteel, null, 0.34);
    g.rotation.z = Math.PI / 2;
    return g;
  });
  register('yoke', () => makeKeyless(materials, 'yoke'));
  register('setting-lever', () => makeKeyless(materials, 'lever'));

  const gearSpecs = MODEL_META.gearTrain
    .filter((gear) => !['barrel', 'escape-wheel'].includes(gear.id))
    .map((gear) => [gear.id, gear.teeth, gear.pinion, materials.brass]);
  for (const [id, teeth, pinion, material] of gearSpecs) {
    register(id, () => makeGear(teeth, MOVEMENT_LAYOUT.module, materials, material, pinion, 0.16));
  }
  register('escape-wheel', () => {
    const g = new THREE.Group();
    g.add(makeMesh(escapeWheelGeometry(), materials.polishedSteel, 'escape-wheel'));
    g.add(makeMesh(gearGeometry(5, 0.05, 0.2, 0), materials.bluedSteel, 'escape-pinion'));
    return g;
  });
  register('pallet-fork', () => {
    const group = makePalletFork(materials);
    group.scale.setScalar(1.35);
    return group;
  });
  register('gear-arbors', () => {
    const g = new THREE.Group();
    const positions = ['barrel', 'center', 'third', 'fourth', 'escape'].map((id) => MOVEMENT_LAYOUT.centers[id]);
    positions.forEach(([x, z]) => {
      const arbor = makeMesh(new THREE.CylinderGeometry(0.11, 0.11, 1.85, 16), materials.polishedSteel, 'wheel-arbor');
      arbor.position.set(x, 0.15, z);
      g.add(arbor);
    });
    return g;
  });

  register('balance-wheel', () => makeBalance(materials));
  register('hairspring', () => {
    const g = new THREE.Group();
    g.add(makeMesh(spiralTube(2.72, 6.5, 0.022), materials.bluedSteel, 'hairspring-spiral'));
    const terminal = makeMesh(arcTube(2.82, -0.3, 1.1, 0.025), materials.bluedSteel, 'hairspring-terminal');
    terminal.position.y = 0.015;
    g.add(terminal);
    return g;
  });
  register('balance-staff', () => {
    const g = new THREE.Group();
    g.add(makeMesh(new THREE.CylinderGeometry(0.13, 0.13, 1.9, 20), materials.polishedSteel, 'balance-staff'));
    return g;
  });
  register('impulse-jewel', () => {
    const g = new THREE.Group();
    const roller = makeMesh(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 40), materials.polishedSteel, 'roller-table');
    g.add(roller);
    const jewel = makeMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.22, 20), materials.ruby, 'impulse-jewel');
    jewel.position.set(0.48, 0.12, 0);
    g.add(jewel);
    return g;
  });
  register('shock-setting', () => {
    const g = new THREE.Group();
    g.add(makeMesh(horizontalTorus(0.62, 0.085), materials.gold, 'shock-spring'));
    g.add(makeMesh(new THREE.CylinderGeometry(0.34, 0.34, 0.2, 32), materials.ruby, 'shock-jewel'));
    g.add(makeMesh(spiralTube(0.46, 2.2, 0.018, 0.14), materials.bluedSteel, 'shock-spring-inner'));
    return g;
  });

  register('rotor', () => makeRotor(materials));
  register('rotor-bearing', () => makeRotorBearing(materials));
  register('reverser-a', () => makeGear(24, 0.07, materials, materials.polishedSteel, null, 0.18));
  register('reverser-b', () => makeGear(24, 0.07, materials, materials.polishedSteel, null, 0.18));

  register('mainplate', () => makeMainplate(materials));
  register('train-bridge', () => makeTrainBridge(materials));
  register('barrel-bridge', () => makeBarrelBridge(materials));
  register('balance-cock', () => makeBalanceCock(materials));
  register('jewel-set', () => makeJewelSet(materials));
  register('movement-holder', () => {
    const g = new THREE.Group();
    g.add(makeMesh(ringGeometry(12.95, 12.05, 0.52, 96, 0.04), materials.darkSteel, 'movement-holder-ring'));
    return g;
  });

  for (const def of PART_DEFS.filter((part) => part.fastener)) {
    register(def.id, () => createScrew(materials, def.screw.radius, def.screw.radius * 0.55, false, def.screw.flip));
  }

  for (const spec of MODEL_META.gearTrain) dynamic.gears[spec.id] = { group: parts.get(spec.id)?.group, rpm: spec.rpm };
  dynamic.balance = parts.get('balance-wheel').group;
  dynamic.hairspring = parts.get('hairspring').group;
  dynamic.pallet = parts.get('pallet-fork').group;
  dynamic.escape = parts.get('escape-wheel').group;
  dynamic.rotor = parts.get('rotor').group;
  dynamic.reversers = [parts.get('reverser-a').group, parts.get('reverser-b').group];
  dynamic.hands.hour = parts.get('hour-hand').group;
  dynamic.hands.minute = parts.get('minute-hand').group;
  dynamic.hands.second = parts.get('second-hand').group;

  function animateMovement(time) {
    const frame = movementStateAt(time);
    for (const [id, gear] of Object.entries(dynamic.gears)) {
      if (gear.group) gear.group.rotation.y = frame.gears[id];
    }
    dynamic.balance.rotation.y = frame.balanceAngle;
    dynamic.hairspring.rotation.y = frame.hairspringAngle;
    dynamic.hairspring.scale.set(frame.hairspringScale, 1, frame.hairspringScale);
    dynamic.pallet.rotation.y = frame.palletAngle;
    dynamic.escape.rotation.y = frame.escapeAngle;
    dynamic.rotor.rotation.y = frame.rotorAngle;
    dynamic.reversers[0].rotation.y = frame.reverserAngles[0];
    dynamic.reversers[1].rotation.y = frame.reverserAngles[1];
    dynamic.hands.hour.rotation.y = frame.hands.hour;
    dynamic.hands.minute.rotation.y = frame.hands.minute;
    dynamic.hands.second.rotation.y = frame.hands.second;
    return frame;
  }

  animateMovement(0);
  root.updateMatrixWorld(true);
  return {
    root, parts, dynamic, materials, animateMovement,
    meta: MODEL_META,
    assemblies: ASSEMBLIES,
    stats: { parts: parts.size, fasteners: PART_DEFS.filter((part) => part.fastener).length, meshes: meshCount, jewels: 25 },
  };
}
