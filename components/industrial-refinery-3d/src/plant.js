import * as THREE from 'three';
import {
  bakePart,
  bakeStatic,
  makeBoltRing,
  makeBox,
  makeCoolingTowerGeometry,
  makeConcreteTexture,
  makeCone,
  makeCylinder,
  makeDome,
  makeHandrail,
  makeLadder,
  makeMesh,
  makeNozzle,
  makePipe,
  makePlatform,
  makeSphere,
  makeStair,
  makeTorus,
  roundedCurve
} from './geometry.js';
import { FlowSystem } from './flow.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

function standard(color, metalness, roughness, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
}

function createMaterials() {
  return {
    steel: standard(0x7f939c, 0.78, 0.36),
    steelDark: standard(0x35464d, 0.72, 0.48),
    steelLight: standard(0xb5c2c5, 0.84, 0.28),
    insulation: standard(0xd7d8cd, 0.2, 0.72),
    white: standard(0xe5e9e5, 0.18, 0.54),
    teal: standard(0x277f7d, 0.5, 0.38),
    tealDark: standard(0x16494c, 0.48, 0.44),
    orange: standard(0xc86b2c, 0.45, 0.43),
    yellow: standard(0xd8a848, 0.25, 0.55),
    concrete: standard(0x6c7475, 0.02, 0.92),
    asphalt: standard(0x273238, 0.02, 0.96),
    dark: standard(0x152329, 0.42, 0.62),
    glass: standard(0x65a8b3, 0.35, 0.16, { transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }),
    catalyst: standard(0x8f6c3f, 0.28, 0.84),
    rubber: standard(0x121a1e, 0.05, 0.9),
    red: standard(0xa8483d, 0.32, 0.5),
    green: standard(0x3c725c, 0.15, 0.7),
    brass: standard(0xa98d4f, 0.7, 0.34),
    glow: standard(0xffc66c, 0.1, 0.3, { emissive: 0xffa33d, emissiveIntensity: 2.3 }),
    fire: standard(0xff8a35, 0.02, 0.4, { emissive: 0xff5a18, emissiveIntensity: 3.2, transparent: true, opacity: 0.82 }),
    blueGlow: standard(0x69c8df, 0.1, 0.3, { emissive: 0x238cb0, emissiveIntensity: 1.8 })
  };
}

export class IndustrialPlant {
  constructor(scene, unitData) {
    this.scene = scene;
    this.unitData = unitData;
    this.root = new THREE.Group();
    this.root.name = 'Industrial refinery complex';
    this.staticGroup = new THREE.Group();
    this.pipeGroup = new THREE.Group();
    this.units = new Map();
    this.unitList = [];
    this.pickMeshes = [];
    this.routeDefinitions = [];
    this.time = 0;
    this.selectedId = null;
    this.materials = createMaterials();
    this.concreteTexture = makeConcreteTexture();
    this.materials.ground = standard(0xffffff, 0.02, 0.94, { map: this.concreteTexture });
    scene.add(this.root);
    this.root.add(this.staticGroup, this.pipeGroup);

    this.buildGround();
    this.buildPipeRacks();
    this.buildCrudeFarm();
    this.buildDesalter();
    this.buildDistillation('CDU-201', [-34, 0, -8], 44, 2.5, true);
    this.buildDistillation('VDU-202', [-14, 0, -24], 38, 2.25, false);
    this.buildFCC();
    this.buildLightEnds();
    this.buildHydrotreating();
    this.buildHydrocracking();
    this.buildReforming();
    this.buildHydrogen();
    this.buildAlkylation();
    this.buildSulfurRecovery();
    this.buildSteamCracking();
    this.buildQuench();
    this.buildSeparation();
    this.buildPolyethylene();
    this.buildPolypropylene();
    this.buildAromatics();
    this.buildProductFarm();
    this.buildChemicalStorage();
    this.buildUtilities();
    this.buildRoutes();
    bakeStatic(this.pipeGroup);
    bakeStatic(this.staticGroup);

    this.flowSystem = new FlowSystem(this.routeDefinitions);
    this.flowSystem.points.name = 'Animated material flow particles';
    scene.add(this.flowSystem.points);

    this.selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(0.96, 1, 72),
      new THREE.MeshBasicMaterial({ color: 0x44e2c2, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false })
    );
    this.selectionRing.rotation.x = -Math.PI / 2;
    this.selectionRing.position.y = 0.12;
    this.selectionRing.visible = false;
    this.selectionRing.renderOrder = 5;
    scene.add(this.selectionRing);

    this.partHighlight = new THREE.BoxHelper(new THREE.Object3D(), 0x44e2c2);
    this.partHighlight.material.transparent = true;
    this.partHighlight.material.opacity = 0.75;
    this.partHighlight.material.depthTest = false;
    this.partHighlight.visible = false;
    this.partHighlight.renderOrder = 20;
    scene.add(this.partHighlight);
  }

  startUnit(id, position, height, radius) {
    const data = this.unitData.find((unit) => unit.id === id);
    const group = new THREE.Group();
    group.position.set(...position);
    group.name = `${id} ${data?.name ?? ''}`;
    this.root.add(group);
    const unit = {
      id,
      data,
      group,
      height,
      radius,
      parts: [],
      exploded: false,
      explodeValue: 0,
      explodeFrom: 0,
      explodeTo: 0,
      explodeElapsed: 1,
      xray: false,
      bounds: new THREE.Box3(),
      labelAnchor: V3(position[0], position[1] + height + 3.5, position[2])
    };
    this.units.set(id, unit);
    this.unitList.push(unit);
    return unit;
  }

  addPart(unit, name, kind, offset, description, builder) {
    const group = new THREE.Group();
    group.name = name;
    unit.group.add(group);
    builder(group, this.materials);
    const index = unit.parts.length;
    const meshes = bakePart(group, unit.id, index);
    if (kind === 'shell') {
      for (const mesh of meshes) {
        mesh.material = mesh.material.clone();
        mesh.material.side = THREE.DoubleSide;
      }
    }
    const part = {
      name,
      kind,
      description,
      group,
      meshes,
      home: group.position.clone(),
      offset: V3(...offset)
    };
    unit.parts.push(part);
    this.pickMeshes.push(...meshes);
    return part;
  }

  finishUnit(unit) {
    unit.group.updateMatrixWorld(true);
    unit.bounds.setFromObject(unit.group);
    const center = unit.bounds.getCenter(new THREE.Vector3());
    unit.center = center;
    return unit;
  }

  buildGround() {
    const g = this.staticGroup;
    const m = this.materials;
    makeMesh(new THREE.PlaneGeometry(520, 420), standard(0x263a36, 0, 0.96), g, [0, -1.55, 0], [-Math.PI / 2, 0, 0]);
    makeBox(g, m.ground, [226, 1.4, 156], [0, -0.7, 0]);
    makeBox(g, m.concrete, [232, 0.45, 162], [0, -1.18, 0]);
    makeBox(g, m.asphalt, [214, 0.06, 8], [0, 0.035, 16]);
    makeBox(g, m.asphalt, [8, 0.06, 144], [-84, 0.04, 0]);
    makeBox(g, m.asphalt, [8, 0.06, 144], [86, 0.04, 0]);
    makeBox(g, m.asphalt, [206, 0.06, 7], [0, 0.04, -66]);
    for (let x = -98; x < 100; x += 9) {
      makeBox(g, m.yellow, [4.2, 0.02, 0.12], [x, 0.08, 16]);
      makeBox(g, m.white, [3.6, 0.02, 0.1], [x, 0.085, -66]);
    }
    for (let z = -66; z < 68; z += 9) {
      makeBox(g, m.white, [0.1, 0.02, 3.5], [-84, 0.085, z]);
      makeBox(g, m.white, [0.1, 0.02, 3.5], [86, 0.085, z]);
    }
    for (let index = 0; index < 52; index += 1) {
      const x = -112 + index * 4.4;
      makeBox(g, m.steelDark, [0.08, 2.2, 0.08], [x, 1.1, 78]);
      makeBox(g, m.steelDark, [0.08, 2.2, 0.08], [x, 1.1, -78]);
    }
    for (const z of [-78, 78]) {
      makeBox(g, m.steelDark, [226, 0.045, 0.045], [0, 1.8, z]);
      makeBox(g, m.steelDark, [226, 0.045, 0.045], [0, 0.8, z]);
    }
    for (const x of [-112, 112]) {
      for (let z = -78; z <= 78; z += 4.4) makeBox(g, m.steelDark, [0.08, 2.2, 0.08], [x, 1.1, z]);
      makeBox(g, m.steelDark, [0.045, 0.045, 156], [x, 1.8, 0]);
      makeBox(g, m.steelDark, [0.045, 0.045, 156], [x, 0.8, 0]);
    }
    for (let x = -96; x <= 96; x += 24) {
      for (const z of [-72, 72]) this.addLamp(g, m, x, z, 8.5);
    }
    for (let z = -48; z <= 48; z += 24) {
      for (const x of [-104, 104]) this.addLamp(g, m, x, z, 8.5);
    }
    for (let x = -100; x < 102; x += 8) {
      makeBox(g, m.steelDark, [5.8, 0.08, 0.45], [x, 0.08, 70]);
      makeBox(g, m.steelDark, [5.8, 0.08, 0.45], [x, 0.08, -71]);
    }
  }

  addLamp(parent, m, x, z, height) {
    makeCylinder(parent, m.steelDark, 0.09, 0.14, height, [x, height / 2, z], 8);
    makeBox(parent, m.steelDark, [1.5, 0.08, 0.08], [x + 0.7, height, z]);
    makeBox(parent, m.glow, [0.7, 0.1, 0.32], [x + 1.35, height - 0.08, z]);
  }

  buildPipeRacks() {
    const g = this.staticGroup;
    const m = this.materials;
    const makeRack = (orientation, fixed, start, end, y) => {
      for (let value = start; value <= end; value += 12) {
        const x = orientation === 'x' ? value : fixed;
        const z = orientation === 'x' ? fixed : value;
        makeBox(g, m.steelDark, [0.42, y, 0.42], [x, y / 2, z]);
        makeBox(g, m.steelDark, [0.42, y, 0.42], [x + (orientation === 'x' ? 0 : 5), y / 2, z + (orientation === 'x' ? 5 : 0)]);
        makeBox(g, m.orange, orientation === 'x' ? [11.5, 0.28, 0.34] : [0.34, 0.28, 11.5], [x + (orientation === 'x' ? 0 : 2.5), y, z + (orientation === 'x' ? 2.5 : 0)]);
        makeBox(g, m.steel, orientation === 'x' ? [11.5, 0.18, 0.22] : [0.22, 0.18, 11.5], [x + (orientation === 'x' ? 0 : 2.5), y + 1.1, z + (orientation === 'x' ? 2.5 : 0)]);
      }
      for (let lane = 0; lane < 4; lane += 1) {
        const points = orientation === 'x'
          ? [[start, y + 0.45 + lane * 0.42, fixed + lane * 0.72], [end, y + 0.45 + lane * 0.42, fixed + lane * 0.72]]
          : [[fixed + lane * 0.72, y + 0.45 + lane * 0.42, start], [fixed + lane * 0.72, y + 0.45 + lane * 0.42, end]];
        makePipe(g, lane === 0 ? m.orange : lane === 2 ? m.teal : m.steelLight, points, 0.14, 4);
      }
    };
    makeRack('x', -4, -92, 92, 9.5);
    makeRack('z', 6, -60, 60, 10.5);
  }

  addStorageTank(parent, m, x, z, radius, height, material = m.white) {
    makeCylinder(parent, material, radius, radius, height, [x, height / 2 + 0.2, z], 40);
    makeDome(parent, material, radius, radius * 0.26, [x, height + 0.2, z], 40);
    for (let index = 1; index <= 4; index += 1) {
      makeTorus(parent, m.steel, radius + 0.03, 0.045, [x, height * index / 5, z], [Math.PI / 2, 0, 0], 5, 48);
    }
    for (let index = 0; index < 20; index += 1) {
      const angle = index / 20 * Math.PI * 2;
      makeBox(parent, m.steel, [0.05, height * 0.82, 0.05], [x + Math.cos(angle) * (radius + 0.02), height * 0.45, z + Math.sin(angle) * (radius + 0.02)]);
    }
    makeCylinder(parent, m.steelDark, radius * 0.16, radius * 0.16, 0.55, [x, height + radius * 0.29, z], 16);
    makeTorus(parent, m.yellow, radius + 0.15, 0.035, [x, height + 0.18, z], [Math.PI / 2, 0, 0], 5, 48);
    makeLadder(parent, m.steel, height + radius * 0.26, [x + radius * 0.65, 0.2, z + radius * 0.76], -Math.PI / 4);
    makeCylinder(parent, m.teal, radius * 0.72, radius * 0.72, 0.12, [x, 0.16, z], 32);
  }

  buildCrudeFarm() {
    const unit = this.startUnit('CRUDE-001', [-64, 0, 42], 15, 29);
    const m = this.materials;
    this.addPart(unit, '原油储罐组', 'shell', [0, 0, 0], '多层罐壁、固定罐顶与呼吸阀组成原油缓冲储存单元。', (p) => {
      [[-18, -13], [0, -13], [18, -13], [-9, 7], [9, 7]].forEach(([x, z], index) => {
        this.addStorageTank(p, m, x, z, index === 4 ? 6.6 : 7.1, index === 4 ? 10.5 : 11.8, index % 2 ? m.white : m.insulation);
      });
    });
    this.addPart(unit, '罐区工艺管线', 'piping', [0, 4, 5], '原油经泵送、计量与电脱盐进料总管进入一次加工。', (p) => {
      makePipe(p, m.orange, [[-25, 2, 5], [25, 2, 5], [25, 2, 18], [28, 3, 18]], 0.24);
      for (const x of [-18, 0, 18]) {
        makePipe(p, m.steelLight, [[x, 1.3, -13], [x, 1.3, 5]], 0.16);
        makeCylinder(p, m.teal, 0.55, 0.55, 2.3, [x + 1.1, 1.25, 5], 16);
        makeCylinder(p, m.steelDark, 0.32, 0.32, 1.2, [x + 2.1, 0.85, 5], 12, true).rotation.z = Math.PI / 2;
        makeTorus(p, m.red, 0.42, 0.07, [x + 1.1, 2.6, 5], [0, 0, 0], 6, 18);
      }
    });
    this.addPart(unit, '围堰与装车设施', 'structure', [0, 0, 0], '防火堤、道路和装车鹤管隔离储存与运输风险。', (p) => {
      for (const z of [-22, 16]) {
        makeBox(p, m.concrete, [57, 1.1, 0.6], [0, 0.55, z]);
        makeBox(p, m.concrete, [0.6, 1.1, 38], [-28.5, 0.55, -3]);
        makeBox(p, m.concrete, [0.6, 1.1, 38], [28.5, 0.55, -3]);
      }
      makeBox(p, m.asphalt, [48, 0.1, 8], [0, 0.1, 25]);
      for (const x of [-14, 0, 14]) {
        makeCylinder(p, m.steelDark, 0.18, 0.18, 5, [x, 2.5, 26], 10);
        makePipe(p, m.steel, [[x, 5, 26], [x, 5, 31], [x, 3.5, 31]], 0.14);
      }
    });
    this.finishUnit(unit);
  }

  buildDesalter() {
    const unit = this.startUnit('DESALT-101', [-44, 0, 4], 11, 13);
    const m = this.materials;
    this.addPart(unit, '电脱盐卧式壳体', 'shell', [0, 8, 0], '水平组合电极在电场中促使小水滴聚并，实现原油脱水脱盐。', (p) => {
      makeCylinder(p, m.insulation, 2.65, 2.65, 14, [0, 5.5, 0], 36).rotation.z = Math.PI / 2;
      makeSphere(p, m.steelLight, 2.65, [-7, 5.5, 0], 28, 16);
      makeSphere(p, m.steelLight, 2.65, [7, 5.5, 0], 28, 16);
      for (const x of [-6.5, -2.2, 2.2, 6.5]) makeTorus(p, m.steel, 2.68, 0.07, [x, 5.5, 0], [0, Math.PI / 2, 0], 6, 36);
      makeNozzle(p, m.steel, 0.5, 2, [-8, 5.5, 0], [-1, 0, 0]);
      makeNozzle(p, m.steel, 0.5, 2, [8, 5.5, 0], [1, 0, 0]);
    });
    this.addPart(unit, '电极与聚结板束', 'internals', [0, 2, 10], '内部电极板和聚结结构强化油水界面聚并。', (p) => {
      for (let x = -5.5; x <= 5.5; x += 1.35) {
        makeBox(p, m.brass, [0.08, 3.6, 4.1], [x, 5.5, 0]);
        for (const z of [-1.9, 1.9]) makeCylinder(p, m.steelDark, 0.06, 0.06, 3.8, [x, 5.5, z], 6);
      }
      for (const z of [-1.3, 1.3]) {
        for (let y = 4.2; y < 6.8; y += 0.38) makeBox(p, m.steelLight, [10.5, 0.035, 0.9], [0, y, z], [0.2, 0, 0]);
      }
    });
    this.addPart(unit, '鞍座与撬装框架', 'structure', [0, 0, 0], '鞍座、底座和检修平台承受壳体载荷并便于维护。', (p) => {
      for (const x of [-4.4, 4.4]) {
        makeBox(p, m.steelDark, [1.3, 1.8, 4.4], [x, 1.3, 0]);
        makeBox(p, m.concrete, [2, 0.5, 5], [x, 0.3, 0]);
      }
      makeBox(p, m.steel, [16, 0.18, 5.6], [0, 3.15, 0]);
      makeHandrail(p, m.yellow, [-8, 3.2, 2.8], [8, 3.2, 2.8], 0.9, 8);
    });
    this.addPart(unit, '换热与注水管线', 'piping', [0, 1, -6], '换热网络回收热量，注水与破乳剂在进入电场前混合。', (p) => {
      makePipe(p, m.orange, [[-10, 5.5, 0], [-11, 5.5, 0], [-11, 2, 0], [-14, 2, 0]], 0.25);
      makePipe(p, m.teal, [[10, 5.5, 0], [11, 5.5, 0], [11, 2.4, 0], [13, 2.4, 0]], 0.22);
      for (let index = 0; index < 3; index += 1) {
        makeCylinder(p, m.steelLight, 0.45, 0.45, 3.4, [-6 + index * 1.5, 1.8, -3.2], 20).rotation.z = Math.PI / 2;
      }
    });
    this.finishUnit(unit);
  }

  columnShell(parent, m, radius, height, material, bands = 5) {
    makeCylinder(parent, material, radius, radius, height, [0, height / 2 + 2.2, 0], 40);
    for (let index = 1; index <= bands; index += 1) {
      makeTorus(parent, m.steel, radius + 0.035, 0.075, [0, 2.2 + height * index / (bands + 1), 0], [Math.PI / 2, 0, 0], 6, 44);
    }
    for (let index = 0; index < 6; index += 1) {
      const angle = index / 6 * Math.PI * 2 + 0.2;
      makeNozzle(parent, m.steel, 0.3 + (index % 2) * 0.08, 1.2, [Math.cos(angle) * radius, 7 + index * (height - 10) / 6, Math.sin(angle) * radius], [Math.cos(angle), 0, Math.sin(angle)]);
    }
    makeCylinder(parent, m.steelDark, 0.72, 0.72, 0.5, [radius * 0.45, height + 2.7, 0], 18);
  }

  columnHead(parent, m, radius, height, material) {
    makeDome(parent, material, radius, radius * 0.45, [0, height + 2.2, 0], 40);
    const bottom = makeDome(parent, material, radius, radius * 0.28, [0, 2.2, 0], 36);
    bottom.rotation.z = Math.PI;
    makeCylinder(parent, m.steelDark, 0.32, 0.32, 1.4, [0, height + radius * 0.45 + 3, 0], 12);
    makeTorus(parent, m.yellow, 0.6, 0.05, [0, height + radius * 0.45 + 2.9, 0], [Math.PI / 2, 0, 0], 5, 24);
  }

  columnInternals(parent, m, radius, height, catalyst = false) {
    for (let y = 5; y < height + 1; y += 1.45) {
      makeCylinder(parent, catalyst ? m.catalyst : m.steelLight, radius * 0.84, radius * 0.84, catalyst ? 1.15 : 0.08, [0, y, 0], 28);
      if (!catalyst) {
        makeBox(parent, m.teal, [radius * 0.45, 0.35, 0.08], [radius * 0.4, y + 0.15, 0]);
        makeTorus(parent, m.steel, radius * 0.85, 0.025, [0, y + 0.06, 0], [Math.PI / 2, 0, 0], 4, 28);
      }
    }
    if (catalyst) {
      for (const y of [4, height * 0.48, height - 1]) makeCylinder(parent, m.steelDark, radius * 0.87, radius * 0.87, 0.12, [0, y, 0], 28);
    }
  }

  columnStructure(parent, m, radius, height) {
    makeCylinder(parent, m.steelDark, radius * 1.08, radius * 1.18, 3, [0, 1.5, 0], 32, true);
    for (const y of [height * 0.38 + 2, height * 0.7 + 2, height - 0.5]) makePlatform(parent, m.yellow, radius + 0.85, y, 0.9, 36);
    makeLadder(parent, m.steel, height + 2, [radius + 0.72, 0.3, 0.55], 0);
    for (let index = 0; index < 4; index += 1) {
      const angle = index / 4 * Math.PI * 2 + Math.PI / 4;
      makeBox(parent, m.steelDark, [0.16, height * 0.75, 0.16], [Math.cos(angle) * radius * 0.75, height * 0.375 + 1, Math.sin(angle) * radius * 0.75]);
    }
  }

  columnPiping(parent, m, radius, height, color = m.orange) {
    for (let index = 0; index < 4; index += 1) {
      const y = 8 + index * (height - 13) / 4;
      makePipe(parent, index % 2 ? m.steelLight : color, [[radius, y, 0], [radius + 1.8, y, 0], [radius + 1.8, 3.2, -1.2], [radius + 3.4, 3.2, -1.2]], 0.12);
      makeTorus(parent, index % 2 ? m.red : m.teal, 0.3, 0.05, [radius + 1.8, y + 0.45, 0], [0, 0, 0], 5, 16);
    }
    makePipe(parent, m.orange, [[-radius - 0.5, height - 3, 0], [-radius - 2.2, height - 3, 0], [-radius - 2.2, 2, 1.2], [-radius - 4, 2, 1.2]], 0.16);
  }

  buildDistillation(id, position, height, radius, atmospheric) {
    const unit = this.startUnit(id, position, height + 6, radius + 4);
    const m = this.materials;
    this.addPart(unit, atmospheric ? '常压分馏塔壳' : '减压分馏塔壳', 'shell', [0, 7, 0], atmospheric ? '塔壳提供气液逆流接触空间，侧线抽出不同沸点范围的馏分。' : '低压塔壳降低沸点，分离重质减压馏分并避免热裂解。', (p) => this.columnShell(p, m, radius, height, atmospheric ? m.steelLight : m.insulation));
    this.addPart(unit, '塔顶与塔底封头', 'head', [0, 13, 0], '封头封闭塔体并连接塔顶冷凝与塔底出口。', (p) => this.columnHead(p, m, radius, height, m.steelLight));
    this.addPart(unit, atmospheric ? '塔盘与降液管' : '填料与液体分配器', 'internals', [0, 3, 8], atmospheric ? '多层塔盘扩大气液接触面积，降液管维持液相流动。' : '规整填料和分配器降低压降，提高真空分离效率。', (p) => this.columnInternals(p, m, radius, height, false));
    this.addPart(unit, '裙座、平台与梯子', 'structure', [0, 0, 0], '裙座传递载荷，平台和梯子服务于巡检与检修。', (p) => this.columnStructure(p, m, radius, height));
    this.addPart(unit, '侧线、回流与再沸管线', 'piping', [6, 2, -2], atmospheric ? '侧线产品、塔顶回流与再沸热源构成分馏回路。' : '蒸汽喷射与抽空系统建立真空，侧线导出 VGO。', (p) => {
      this.columnPiping(p, m, radius, height);
      if (!atmospheric) {
        for (const x of [-4, 0, 4]) {
          makeCylinder(p, m.steelDark, 0.55, 0.8, 3.2, [x, height + 4.5, 2.5], 18);
          makeCone(p, m.steel, 0.8, 1.8, [x, height + 6.8, 2.5], 18);
        }
      }
    });
    this.finishUnit(unit);
  }

  addFrame(parent, m, width, depth, height, levels = 3) {
    for (const x of [-width / 2, width / 2]) {
      for (const z of [-depth / 2, depth / 2]) makeBox(parent, m.steelDark, [0.35, height, 0.35], [x, height / 2, z]);
    }
    for (let level = 1; level <= levels; level += 1) {
      const y = height * level / (levels + 1);
      for (const z of [-depth / 2, depth / 2]) makeBox(parent, m.orange, [width + 0.5, 0.22, 0.24], [0, y, z]);
      for (const x of [-width / 2, width / 2]) makeBox(parent, m.orange, [0.24, 0.22, depth + 0.5], [x, y, 0]);
    }
  }

  buildFCC() {
    const unit = this.startUnit('FCC-301', [24, 0, -18], 42, 15);
    const m = this.materials;
    this.addPart(unit, '提升管反应器', 'shell', [-9, 5, 0], '高温油气与再生催化剂在提升管中短接触反应，随后进入旋风分离。', (p) => {
      makeCylinder(p, m.steelLight, 1.35, 1.7, 31, [-4, 17, 3], 28);
      makeCylinder(p, m.steelDark, 2.3, 1.4, 4, [-4, 34, 3], 28);
      for (const y of [8, 18, 28]) makeTorus(p, m.orange, 1.6, 0.1, [-4, y, 3], [Math.PI / 2, 0, 0], 6, 28);
    });
    this.addPart(unit, '再生器与待生催化剂汽提', 'shell', [8, 5, -1], '待生催化剂在再生器中烧焦恢复活性，热量由催化剂循环带入反应段。', (p) => {
      makeCylinder(p, m.steel, 4.1, 3.3, 28, [5, 18, -3], 40);
      makeDome(p, m.steelLight, 3.3, 2.1, [5, 32, -3], 36);
      makeDome(p, m.steel, 4.1, 2.6, [5, 4, -3], 36).rotation.z = Math.PI;
      for (const y of [9, 18, 27]) makeTorus(p, m.orange, 4.15, 0.11, [5, y, -3], [Math.PI / 2, 0, 0], 6, 40);
    });
    this.addPart(unit, '旋风分离器组', 'equipment', [8, 12, -2], '多级旋风分离回收细粉催化剂，降低油气携带与设备磨损。', (p) => {
      for (let index = 0; index < 8; index += 1) {
        const angle = index / 8 * Math.PI * 2;
        const x = 5 + Math.cos(angle) * 2.4;
        const z = -3 + Math.sin(angle) * 2.4;
        makeCylinder(p, m.steelDark, 0.35, 0.2, 3.4, [x, 34, z], 14);
        makeCone(p, m.steelLight, 0.38, 1.2, [x, 36, z], 14);
      }
      makeCylinder(p, m.orange, 0.38, 0.38, 8, [5, 36.5, -3], 14);
    });
    this.addPart(unit, '分馏塔与稳定系统', 'shell', [-3, 6, 10], '反应油气在分馏塔中分离为干气、LPG、汽油、轻循环油与油浆。', (p) => {
      makeCylinder(p, m.steelLight, 2.25, 2.25, 34, [-7, 19, 8], 36);
      makeDome(p, m.steelLight, 2.25, 1.1, [-7, 36, 8], 36);
      for (const y of [13, 24, 35]) makePlatform(p, m.yellow, 3.1, y, 0.7, 32);
    });
    this.addPart(unit, '催化剂循环与滑阀', 'piping', [0, 0, -9], '两段催化剂斜管和滑阀控制循环量，烧焦空气与烟气系统独立连接。', (p) => {
      makePipe(p, m.orange, [[-4, 3, 3], [-4, 3, -7], [5, 3, -7], [5, 5, -3]], 0.52);
      makePipe(p, m.steelLight, [[5, 29, -3], [5, 29, 2], [-4, 29, 2], [-4, 31, 3]], 0.45);
      makePipe(p, m.steel, [[9, 5, -3], [14, 5, -3], [14, 2, -6]], 0.65);
      for (const point of [[-4, 3, -4], [3, 29, 0]]) {
        makeCylinder(p, m.teal, 0.7, 0.7, 0.8, point, 16).rotation.x = Math.PI / 2;
        makeTorus(p, m.red, 0.48, 0.06, [point[0], point[1] + 0.55, point[2]], [0, 0, 0], 6, 18);
      }
    });
    this.addPart(unit, '钢框架与检修平台', 'structure', [0, 0, 0], '高框架整合反应器、分馏塔和催化剂输送线路。', (p) => {
      this.addFrame(p, m, 19, 20, 37, 5);
      makeStair(p, m.yellow, [-11, 0, 12], [-11, 18, 12], 1.1, 26);
      makeBox(p, m.concrete, [22, 0.6, 23], [0, 0.3, 2]);
    });
    this.finishUnit(unit);
  }

  buildLightEnds() {
    const unit = this.startUnit('LPG-602', [72, 0, 22], 18, 12);
    const m = this.materials;
    this.addPart(unit, '液化气精馏塔组', 'shell', [0, 5, 0], '稳定、脱丙烷和脱丁烷塔将 FCC 液化气切割为烯烃、异丁烷原料与 LPG。', (p) => {
      for (const [x, z, height, radius] of [[-5, 0, 17, 1.5], [1, -2, 15, 1.35], [6, 1, 13, 1.2]]) {
        makeCylinder(p, m.steelLight, radius, radius, height, [x, height / 2 + 2, z], 28);
        makeDome(p, m.steelLight, radius, radius * 0.42, [x, height + 2, z], 28);
        for (const y of [8, 14]) makeTorus(p, m.orange, radius + 0.04, 0.07, [x, y, z], [Math.PI / 2, 0, 0], 5, 28);
      }
    });
    this.addPart(unit, '丁烷异构化反应器', 'shell', [9, 3, -3], '正丁烷在低温催化剂上平衡转化为支链异丁烷。', (p) => {
      makeCylinder(p, m.insulation, 1.4, 1.4, 11, [9, 6, -3], 30).rotation.z = Math.PI / 2;
      makeSphere(p, m.steel, 1.4, [3.5, 6, -3], 24, 14);
      makeSphere(p, m.steel, 1.4, [14.5, 6, -3], 24, 14);
    });
    this.addPart(unit, '异构化催化剂', 'catalyst', [0, 2, 9], '酸性催化剂促进丁烷骨架异构，并控制副反应。', (p) => {
      for (let index = 0; index < 5; index += 1) makeCylinder(p, m.catalyst, 1.2, 1.2, 1.1, [5 + index * 2, 6, -3], 22).rotation.z = Math.PI / 2;
    });
    this.addPart(unit, 'LPG 球罐与回流系统', 'equipment', [-7, 2, 7], '压力球罐缓冲液化气，压缩与回流系统维持精馏和异构化循环。', (p) => {
      for (const x of [-10, -5, 0]) {
        makeSphere(p, m.white, 2.4, [x, 3.1, 7], 28, 18);
        makeBox(p, m.concrete, [1, 1.3, 1], [x, 0.65, 7]);
      }
      makeCylinder(p, m.teal, 0.85, 0.85, 3.5, [9, 2, 5], 20).rotation.z = Math.PI / 2;
      makePipe(p, m.orange, [[-12, 2, 7], [12, 2, 7], [12, 7, -3]], 0.18);
    });
    this.addPart(unit, '精馏与气体管网', 'piping', [0, 1, -6], '将 C3/C4 烯烃和异丁烷分别送往烷基化，将剩余液化气外运。', (p) => {
      makePipe(p, m.teal, [[-5, 15, 0], [-5, 17, 0], [6, 17, 0], [6, 15, 1]], 0.15);
      makePipe(p, m.orange, [[1, 14, -2], [1, 12, -5], [9, 12, -5], [9, 7, -3]], 0.16);
      makePipe(p, m.steelLight, [[-11, 2, 7], [-14, 2, 7], [-14, 1, 10]], 0.2);
    });
    this.addPart(unit, '轻烃装置框架', 'structure', [0, 0, 0], '联合平台、梯子和防火堤组织塔器、球罐和气体压缩机。', (p) => {
      this.addFrame(p, m, 22, 12, 17, 4);
      makeBox(p, m.concrete, [25, 0.5, 22], [0, 0.25, 1]);
      makeStair(p, m.yellow, [-11, 0, 9], [-11, 9, 9], 1, 15);
    });
    this.finishUnit(unit);
  }

  buildHydrotreating() {
    const unit = this.startUnit('HDT-401', [12, 0, -34], 31, 12);
    const m = this.materials;
    this.addPart(unit, '加氢精制反应器', 'shell', [0, 7, 0], '在氢气与催化剂作用下脱除硫、氮并饱和烯烃。', (p) => {
      for (const x of [-4.5, 3.5]) {
        makeCylinder(p, m.insulation, 1.8, 1.8, 23, [x, 15, 0], 32);
        makeDome(p, m.steelLight, 1.8, 1.4, [x, 26, 0], 32);
        makeDome(p, m.steelLight, 1.8, 1.2, [x, 4, 0], 32).rotation.z = Math.PI;
        for (const y of [9, 17, 24]) makeTorus(p, m.steel, 1.84, 0.06, [x, y, 0], [Math.PI / 2, 0, 0], 5, 32);
      }
    });
    this.addPart(unit, '催化剂床层与分布器', 'catalyst', [0, 2, 10], '多床层催化剂和气体分布器保证反应物均匀通过。', (p) => {
      for (const x of [-4.5, 3.5]) {
        for (let index = 0; index < 7; index += 1) makeCylinder(p, m.catalyst, 1.55, 1.55, 1.1, [x, 7 + index * 2.6, 0], 24);
      }
    });
    this.addPart(unit, '高低压分离与循环氢', 'equipment', [8, 2, 3], '高压分离器脱除溶解气，循环氢压缩机返回过量氢气。', (p) => {
      makeCylinder(p, m.steelLight, 1.5, 1.5, 8, [8, 5.5, 3], 28).rotation.z = Math.PI / 2;
      makeSphere(p, m.steel, 1.5, [4, 5.5, 3], 24, 14);
      makeSphere(p, m.steel, 1.5, [12, 5.5, 3], 24, 14);
      makeCylinder(p, m.teal, 0.8, 0.8, 3.2, [8, 1.8, 7], 20).rotation.z = Math.PI / 2;
      makeCylinder(p, m.steelDark, 0.5, 0.5, 1.6, [10.5, 1.8, 7], 16).rotation.x = Math.PI / 2;
    });
    this.addPart(unit, '高压进料与换热管线', 'piping', [0, 1, -7], '高压油相与富氢循环气在换热后进入反应器。', (p) => {
      makePipe(p, m.steelLight, [[-8, 8, 0], [-7, 8, 0], [-7, 2, -5], [-4.5, 2, -5], [-4.5, 5, 0]], 0.23);
      makePipe(p, m.orange, [[3.5, 25, 0], [3.5, 28, 0], [8, 28, 0], [8, 9.5, 3]], 0.2);
      makePipe(p, m.teal, [[8, 3, 7], [5, 3, 7], [5, 2, -5], [-7, 2, -5]], 0.15);
    });
    this.addPart(unit, '反应器框架与平台', 'structure', [0, 0, 0], '钢结构提供高位平台和管线支撑。', (p) => {
      this.addFrame(p, m, 12, 9, 27, 4);
      for (const y of [11, 22]) makeBox(p, m.steelDark, [13, 0.16, 4], [0, y, 0]);
      makeBox(p, m.concrete, [16, 0.5, 12], [0, 0.25, 1]);
    });
    this.finishUnit(unit);
  }

  buildHydrocracking() {
    const unit = this.startUnit('HCU-402', [43, 0, -37], 39, 14);
    const m = this.materials;
    this.addPart(unit, '加氢裂化反应器', 'shell', [0, 8, 0], '高氢分压下将重馏分转化为石脑油、航煤、柴油与 LPG。', (p) => {
      for (const x of [-4.2, 4.2]) {
        makeCylinder(p, m.steel, 2.2, 2.2, 29, [x, 18, 0], 36);
        makeDome(p, m.steelLight, 2.2, 2, [x, 32.5, 0], 36);
        makeDome(p, m.steelDark, 2.2, 1.6, [x, 3.5, 0], 36).rotation.z = Math.PI;
        for (const y of [10, 21, 30]) makeTorus(p, m.orange, 2.25, 0.09, [x, y, 0], [Math.PI / 2, 0, 0], 6, 36);
      }
    });
    this.addPart(unit, '多层加氢裂化催化剂', 'catalyst', [0, 2, 11], '加氢与裂化功能协同的催化剂床层控制产品分布。', (p) => {
      for (const x of [-4.2, 4.2]) for (let index = 0; index < 9; index += 1) makeCylinder(p, index % 2 ? m.catalyst : m.brass, 1.95, 1.95, 1.2, [x, 7 + index * 2.6, 0], 28);
    });
    this.addPart(unit, '高压分离与循环压缩机', 'equipment', [10, 2, 2], '气液分离与循环氢压缩维持反应所需氢分压。', (p) => {
      makeCylinder(p, m.steelLight, 2, 2, 9, [10, 6, 3], 32).rotation.z = Math.PI / 2;
      makeSphere(p, m.steel, 2, [5.5, 6, 3], 28, 16);
      makeSphere(p, m.steel, 2, [14.5, 6, 3], 28, 16);
      makeCylinder(p, m.teal, 1.1, 1.1, 4.5, [10, 2, 8], 24).rotation.z = Math.PI / 2;
      makeCylinder(p, m.steelDark, 0.65, 0.65, 2.4, [13, 2, 8], 16).rotation.x = Math.PI / 2;
    });
    this.addPart(unit, '高压反应管线', 'piping', [0, 0, -8], '厚壁高压管线连接进料、循环氢与反应出口。', (p) => {
      makePipe(p, m.steelLight, [[-8, 9, 0], [-7, 9, 0], [-7, 2, -5], [-4.2, 2, -5], [-4.2, 4, 0]], 0.28);
      makePipe(p, m.orange, [[-4.2, 31, 0], [-4.2, 34, 0], [10, 34, 0], [10, 10.5, 3]], 0.25);
      makePipe(p, m.orange, [[10, 3, 8], [6, 3, 8], [6, 2, -5], [-7, 2, -5]], 0.2);
    });
    this.addPart(unit, '重型钢结构', 'structure', [0, 0, 0], '框架与防火隔热构筑物隔离高压设备区。', (p) => {
      this.addFrame(p, m, 16, 11, 35, 5);
      makeBox(p, m.concrete, [23, 1.2, 16], [2, 0.6, 2]);
      makeBox(p, m.fire, [21, 0.12, 14], [2, 1.25, 2]);
    });
    this.finishUnit(unit);
  }

  buildReforming() {
    const unit = this.startUnit('REFORM-501', [-8, 0, -42], 28, 15);
    const m = this.materials;
    this.addPart(unit, '串联重整反应器', 'shell', [0, 6, 0], '铂基催化剂将重石脑油转化为高辛烷值芳烃料并副产氢气。', (p) => {
      for (let index = 0; index < 3; index += 1) {
        const x = -6 + index * 6;
        makeCylinder(p, m.insulation, 1.55, 1.55, 17, [x, 13, -2], 30);
        makeDome(p, m.steelLight, 1.55, 1.1, [x, 21.5, -2], 30);
        makeDome(p, m.steelLight, 1.55, 0.9, [x, 4.5, -2], 30).rotation.z = Math.PI;
      }
    });
    this.addPart(unit, '重整催化剂床层', 'catalyst', [0, 2, 8], '催化剂提供金属与酸性双功能，调节脱氢、环化和异构化。', (p) => {
      for (let index = 0; index < 3; index += 1) for (let bed = 0; bed < 4; bed += 1) makeCylinder(p, m.catalyst, 1.35, 1.35, 1.3, [-6 + index * 6, 7 + bed * 3.2, -2], 24);
    });
    this.addPart(unit, '加热炉与稳定塔', 'equipment', [8, 2, 2], '加热炉维持反应温度，稳定塔脱除轻组分并回收氢气。', (p) => {
      makeBox(p, m.steelDark, [7, 6, 6], [8, 3.5, 4]);
      makeBox(p, m.fire, [4.8, 1.2, 0.12], [8, 2.8, 7.05]);
      for (let index = 0; index < 4; index += 1) makePipe(p, m.orange, [[5.2, 5.5, 2 + index * 0.7], [8, 7.2, 2 + index * 0.7], [10.8, 5.5, 2 + index * 0.7]], 0.1);
      makeCylinder(p, m.steelLight, 0.9, 0.9, 15, [13, 8.5, -4], 24);
      makeDome(p, m.steelLight, 0.9, 0.6, [13, 16, -4], 24);
    });
    this.addPart(unit, '氢气管网与原料管线', 'piping', [0, 1, -6], '循环氢与净氢按比例进入反应器，产品进入稳定与芳烃抽提。', (p) => {
      makePipe(p, m.steelLight, [[-10, 12, -2], [-10, 3, -6], [-6, 3, -6], [-6, 5, -2]], 0.17);
      makePipe(p, m.teal, [[-6, 21, -2], [-6, 24, -2], [6, 24, -2], [6, 21, -2]], 0.15);
      makePipe(p, m.orange, [[13, 7, -4], [13, 3, -4], [16, 3, -4]], 0.18);
    });
    this.addPart(unit, '重整装置框架', 'structure', [0, 0, 0], '框架、平台与梯子组织高位设备与检修通道。', (p) => {
      this.addFrame(p, m, 19, 12, 24, 4);
      makeBox(p, m.concrete, [24, 0.5, 16], [1, 0.25, 0]);
      makeStair(p, m.yellow, [-11, 0, 8], [-11, 11, 8], 1.1, 18);
    });
    this.finishUnit(unit);
  }

  buildHydrogen() {
    const unit = this.startUnit('H2-502', [-59, 0, -56], 26, 14);
    const m = this.materials;
    this.addPart(unit, '脱硫与蒸汽转化炉', 'shell', [0, 5, 0], '净化天然气与蒸汽在高温转化管中生成富氢合成气。', (p) => {
      makeBox(p, m.steelDark, [11, 9, 9], [-3, 5, 0]);
      makeBox(p, m.insulation, [9.5, 0.5, 8], [-3, 9.7, 0]);
      makeBox(p, m.fire, [7.5, 1.5, 0.12], [-3, 3, 4.56]);
      makeCylinder(p, m.steel, 1.1, 1.5, 14, [-3, 17, -1], 24);
      makeTorus(p, m.orange, 1.5, 0.08, [-3, 9.8, -1], [Math.PI / 2, 0, 0], 5, 24);
    });
    this.addPart(unit, '转化炉管与催化剂', 'catalyst', [0, 8, 5], '镍基催化剂促进甲烷蒸汽转化，炉管设计抑制积碳并控制热通量。', (p) => {
      for (let index = 0; index < 6; index += 1) {
        const x = -7 + index * 1.6;
        makePipe(p, m.steelLight, [[x, 1.5, 2.4], [x, 7.5, 2.4], [x, 7.5, -2.4], [x, 2.5, -2.4]], 0.1, 3);
      }
    });
    this.addPart(unit, '变换反应器', 'equipment', [8, 4, -2], '高温和水煤气变换提高氢气比例，并生成可分离的二氧化碳。', (p) => {
      makeCylinder(p, m.insulation, 1.8, 1.8, 15, [8, 10, -2], 30);
      makeDome(p, m.steel, 1.8, 1.2, [8, 17.5, -2], 30);
      makePipe(p, m.orange, [[2, 8, 0], [5, 8, 0], [5, 12, -2], [8, 12, -2]], 0.22);
    });
    this.addPart(unit, '变压吸附塔组', 'equipment', [0, 2, 9], '多塔交替吸附与再生，获得聚合级和加氢用高纯氢气。', (p) => {
      for (let index = 0; index < 4; index += 1) {
        const x = -6 + index * 4;
        makeCylinder(p, m.steelLight, 1.25, 1.25, 12, [x, 8, 7], 26);
        makeDome(p, m.steel, 1.25, 0.9, [x, 14, 7], 26);
        makeCylinder(p, m.teal, 0.24, 0.24, 1.8, [x, 15.8, 7], 12);
      }
    });
    this.addPart(unit, '氢气压缩与产品管网', 'piping', [8, 2, 4], '氢气增压后进入全厂氢气管网，PSA 解吸气回收作燃料。', (p) => {
      makeCylinder(p, m.teal, 1, 1, 4, [9, 3, 7], 22).rotation.z = Math.PI / 2;
      makePipe(p, m.teal, [[-6, 6, 7], [13, 6, 7], [13, 3, 7]], 0.22);
      makePipe(p, m.orange, [[8, 16, -2], [8, 19, -2], [-6, 19, -2], [-6, 14, 7]], 0.18);
      makePipe(p, m.steelLight, [[-12, 3, 0], [-15, 3, 0], [-15, 2, 8]], 0.25);
    });
    this.addPart(unit, '制氢装置框架', 'structure', [0, 0, 0], '框架、平台与检修空间组织转化炉、变换和吸附设备。', (p) => {
      this.addFrame(p, m, 25, 16, 22, 4);
      makeBox(p, m.concrete, [28, 0.6, 25], [0, 0.3, 1]);
      makeStair(p, m.yellow, [-12, 0, 10], [-12, 12, 10], 1.1, 20);
    });
    this.finishUnit(unit);
  }

  buildAlkylation() {
    const unit = this.startUnit('ALK-601', [63, 0, 4], 19, 16);
    const m = this.materials;
    this.addPart(unit, '烷基化反应与沉降器', 'shell', [0, 6, 0], '异丁烷与轻烯烃在酸催化剂作用下生成高辛烷值烷基化油。', (p) => {
      for (let index = 0; index < 2; index += 1) {
        const x = -5 + index * 7;
        makeCylinder(p, m.steelLight, 2.2, 2.2, 11, [x, 7.5, 0], 32).rotation.z = Math.PI / 2;
        makeSphere(p, m.steel, 2.2, [x - 5.5, 7.5, 0], 26, 14);
        makeSphere(p, m.steel, 2.2, [x + 5.5, 7.5, 0], 26, 14);
      }
    });
    this.addPart(unit, '酸循环与乳化回路', 'piping', [0, 2, -7], '循环酸维持催化相并促进烃相与酸相充分接触。', (p) => {
      makePipe(p, m.orange, [[-11, 6, 0], [-13, 6, 0], [-13, 3, -5], [8, 3, -5], [8, 6, 0]], 0.3);
      makePipe(p, m.teal, [[-5, 9, 0], [-5, 12, 0], [2, 12, 0], [2, 9, 0]], 0.18);
      for (const x of [-5, 2]) {
        makeCylinder(p, m.steelDark, 0.75, 0.75, 2.2, [x, 1.5, -5], 18);
        makeTorus(p, m.red, 0.45, 0.06, [x, 3, -5], [0, 0, 0], 6, 18);
      }
    });
    this.addPart(unit, '产品洗涤与碱洗设备', 'equipment', [8, 2, 5], '洗涤去除微量酸和杂质，产品送入成品油调合系统。', (p) => {
      makeCylinder(p, m.steelLight, 1.8, 1.8, 8, [8, 5.5, 5], 28);
      makeDome(p, m.steelLight, 1.8, 0.8, [8, 9.5, 5], 28);
      makeCylinder(p, m.teal, 1, 1, 4, [12, 2.8, 5], 20).rotation.z = Math.PI / 2;
      makeBox(p, m.white, [4.5, 3.5, 4], [13, 2.2, 11]);
    });
    this.addPart(unit, '防腐蚀撬装与围堰', 'structure', [0, 0, 0], '围堰、防酸建筑和废酸外运接口服务强酸装置，再生在界外完成。', (p) => {
      this.addFrame(p, m, 20, 15, 15, 3);
      makeBox(p, m.concrete, [25, 0.8, 20], [1, 0.4, 3]);
      makeBox(p, m.tealDark, [5, 4, 5], [-11, 2, 10]);
      makeBox(p, m.white, [5.5, 0.25, 5.5], [-11, 4.1, 10]);
    });
    this.finishUnit(unit);
  }

  buildSulfurRecovery() {
    const unit = this.startUnit('SRU-701', [4, 0, 45], 25, 14);
    const m = this.materials;
    this.addPart(unit, 'Claus 反应与转化器', 'shell', [0, 6, 0], '酸气部分燃烧后，H₂S 与 SO₂ 在催化剂上反应生成元素硫。', (p) => {
      makeCylinder(p, m.steelDark, 2.1, 2.1, 12, [-5, 8, 0], 28);
      makeDome(p, m.steel, 2.1, 1.2, [-5, 14, 0], 28);
      for (let index = 0; index < 3; index += 1) {
        makeCylinder(p, m.insulation, 1.35, 1.35, 11, [2 + index * 4, 7.5, 3], 26);
        makeDome(p, m.steelLight, 1.35, 0.8, [2 + index * 4, 13, 3], 26);
      }
    });
    this.addPart(unit, '硫催化剂床层', 'catalyst', [0, 2, 9], '多级催化转化提高硫回收率并适应酸气负荷变化。', (p) => {
      for (let index = 0; index < 3; index += 1) for (let bed = 0; bed < 3; bed += 1) makeCylinder(p, m.catalyst, 1.12, 1.12, 1, [2 + index * 4, 4.5 + bed * 2.6, 3], 22);
    });
    this.addPart(unit, '尾气处理与硫冷凝', 'equipment', [9, 2, 3], '硫冷凝回收液硫，尾气处理降低残余硫化物排放。', (p) => {
      makeCylinder(p, m.steelLight, 1.2, 1.2, 12, [13, 8, -4], 24);
      makeDome(p, m.steelLight, 1.2, 0.7, [13, 14, -4], 24);
      makeCylinder(p, m.yellow, 2.8, 2.8, 0.7, [8, 0.5, 8], 28);
      makePipe(p, m.orange, [[10, 10, 3], [10, 12, 3], [13, 12, 3], [13, 13, -4]], 0.18);
    });
    this.addPart(unit, '酸气与空气管网', 'piping', [0, 1, -6], '富酸气与工艺空气按比例进入燃烧炉和催化转化段。', (p) => {
      makePipe(p, m.teal, [[-8, 7, 0], [-9, 7, 0], [-9, 2, -5], [-5, 2, -5], [-5, 3, 0]], 0.22);
      makePipe(p, m.orange, [[-5, 12, 0], [-5, 16, 0], [10, 16, 0], [10, 13, 3]], 0.2);
      makeCylinder(p, m.steelDark, 0.6, 0.8, 17, [-5, 20, 0], 18);
    });
    this.addPart(unit, '硫回收钢结构', 'structure', [0, 0, 0], '平台、烟囱和检修通道服务多段催化转化系统。', (p) => {
      this.addFrame(p, m, 19, 13, 17, 3);
      makeBox(p, m.concrete, [24, 0.5, 18], [2, 0.25, 1]);
      makeStair(p, m.yellow, [-10, 0, 9], [-10, 8, 9], 1, 14);
    });
    this.finishUnit(unit);
  }

  buildSteamCracking() {
    const unit = this.startUnit('CRACK-801', [52, 0, -61], 25, 22);
    const m = this.materials;
    this.addPart(unit, '裂解炉辐射室', 'shell', [0, 5, 0], '石脑油与稀释蒸汽在无催化剂炉管中高温短停留裂解。', (p) => {
      for (let index = 0; index < 6; index += 1) {
        const x = -17.5 + index * 7;
        makeBox(p, index % 2 ? m.steelDark : m.tealDark, [5.8, 9, 8], [x, 4.8, 0]);
        makeBox(p, m.insulation, [4.8, 0.4, 6.8], [x, 9.7, 0]);
        makeBox(p, m.fire, [3.7, 1.4, 0.12], [x, 3, 4.06]);
        for (let burner = 0; burner < 4; burner += 1) makeCylinder(p, m.brass, 0.16, 0.16, 0.3, [x - 1.5 + burner, 2.1, 4.3], 10).rotation.x = Math.PI / 2;
      }
    });
    this.addPart(unit, '炉管与 transfer line', 'internals', [0, 8, 5], '辐射盘管提供受控停留时间，高温出口迅速进入急冷系统。', (p) => {
      for (let index = 0; index < 6; index += 1) {
        const x = -17.5 + index * 7;
        for (let coil = 0; coil < 4; coil += 1) makePipe(p, m.steelLight, [[x - 2, 1.5 + coil * 1.8, 1.8], [x + 2, 1.5 + coil * 1.8, 1.8], [x + 2, 3.3 + coil * 1.8, -1.8], [x - 2, 3.3 + coil * 1.8, -1.8]], 0.09, 3);
        makePipe(p, m.orange, [[x, 8.5, -2], [x, 12, -2], [0, 12, -2]], 0.17);
      }
    });
    this.addPart(unit, '烟囱与余热回收', 'equipment', [0, 10, -3], '对流段回收烟气热量，独立烟囱排出燃烧产物。', (p) => {
      for (let index = 0; index < 6; index += 1) {
        const x = -17.5 + index * 7;
        makeBox(p, m.steel, [3.8, 4.5, 3.8], [x, 12, -4.8]);
        makeCylinder(p, m.steelDark, 0.7, 0.9, 8, [x, 18.5, -4.8], 18);
        makeTorus(p, m.orange, 0.9, 0.05, [x, 21.8, -4.8], [Math.PI / 2, 0, 0], 5, 20);
      }
    });
    this.addPart(unit, '原料与蒸汽管网', 'piping', [0, 1, -6], '稀释蒸汽降低烃分压并抑制炉管结焦，多路原料均衡分配。', (p) => {
      makePipe(p, m.orange, [[-22, 3, 0], [22, 3, 0]], 0.24);
      makePipe(p, m.steelLight, [[-22, 5, 0], [22, 5, 0]], 0.16);
      for (let index = 0; index < 6; index += 1) {
        const x = -17.5 + index * 7;
        makePipe(p, m.orange, [[x, 3, 0], [x, 2, 3], [x, 3, 4.2]], 0.1);
      }
    });
    this.addPart(unit, '炉区框架与检修平台', 'structure', [0, 0, 0], '炉区框架、平台和防火堤组织高温设备的安装与检修。', (p) => {
      this.addFrame(p, m, 44, 14, 12, 3);
      makeBox(p, m.concrete, [48, 0.6, 18], [0, 0.3, 0]);
      for (const z of [-7, 7]) makeBox(p, m.concrete, [48, 0.8, 0.5], [0, 0.4, z]);
    });
    this.finishUnit(unit);
  }

  buildQuench() {
    const unit = this.startUnit('QUENCH-811', [75, 0, -44], 34, 13);
    const m = this.materials;
    this.addPart(unit, '急冷塔壳体', 'shell', [0, 7, 0], '急冷油快速终止二次反应，保护下游分离设备。', (p) => this.columnShell(p, m, 2.4, 28, m.steelLight, 4));
    this.addPart(unit, '急冷塔盘与除沫器', 'internals', [0, 2, 9], '塔盘传热传质，除沫器减少油雾进入压缩系统。', (p) => {
      this.columnInternals(p, m, 2.2, 27);
      makeCylinder(p, m.steelDark, 2.1, 2.1, 0.8, [0, 28, 0], 28);
    });
    this.addPart(unit, '压缩与制冷撬块', 'equipment', [9, 2, 4], '多级压缩和制冷为烯烃分离提供低温与压力条件。', (p) => {
      makeCylinder(p, m.teal, 1.2, 1.2, 5.5, [8, 2.8, 4], 24).rotation.z = Math.PI / 2;
      makeCylinder(p, m.steelDark, 0.8, 0.8, 2, [11.5, 2.8, 4], 18).rotation.x = Math.PI / 2;
      for (let index = 0; index < 3; index += 1) makeCylinder(p, m.steelLight, 0.7, 0.7, 5, [5 + index * 2.4, 2.8, 9], 20).rotation.z = Math.PI / 2;
    });
    this.addPart(unit, '急冷油与工艺气管线', 'piping', [0, 1, -6], '裂解气、急冷油和蒸汽在管网中完成热回收与预处理。', (p) => {
      makePipe(p, m.orange, [[-7, 23, 0], [-9, 23, 0], [-9, 2, -4], [8, 2, -4]], 0.3);
      makePipe(p, m.teal, [[8, 4, 4], [5, 4, 4], [5, 15, 0], [2.4, 15, 0]], 0.2);
    });
    this.addPart(unit, '急冷装置框架', 'structure', [0, 0, 0], '塔框架和压缩机厂房隔离噪声并承载管线。', (p) => {
      this.columnStructure(p, m, 2.4, 28);
      this.addFrame(p, m, 14, 14, 7, 2);
      makeBox(p, m.concrete, [19, 0.5, 18], [3, 0.25, 2]);
    });
    this.finishUnit(unit);
  }

  buildSeparation() {
    const unit = this.startUnit('SEP-821', [80, 0, -17], 38, 16);
    const m = this.materials;
    this.addPart(unit, '烯烃分离塔组', 'shell', [0, 6, 0], '多塔精馏依次分离脱甲烷、乙炔转化、乙烷/乙烯与丙烯/丙烷。', (p) => {
      [[-8, 30, -3, 1.25], [-1.5, 26, 1, 1.5], [5, 32, -3, 1.35], [10, 23, 2, 1.15]].forEach(([x, h, z, r]) => {
        makeCylinder(p, m.steelLight, r, r, h, [x, h / 2 + 2, z], 28);
        makeDome(p, m.steelLight, r, r * 0.4, [x, h + 2, z], 28);
      });
    });
    this.addPart(unit, '精馏塔盘与换热器', 'internals', [0, 2, 10], '高效塔盘与热集成换热网络降低烯烃分离能耗。', (p) => {
      [[-8, 28, -3, 1.1], [-1.5, 24, 1, 1.3], [5, 30, -3, 1.15], [10, 21, 2, 1]].forEach(([x, h, z, r]) => {
        for (let y = 4; y < h + 1; y += 1.3) makeCylinder(p, m.steel, r, r, 0.07, [x, y, z], 22);
      });
      for (const x of [-6, 0, 7]) makeCylinder(p, m.steelLight, 0.65, 0.65, 5, [x, 2.8, 8], 20).rotation.z = Math.PI / 2;
    });
    this.addPart(unit, '冷箱与压缩机', 'equipment', [9, 2, 3], '冷箱提供深冷分离条件，压缩机循环分离轻组分。', (p) => {
      makeBox(p, m.insulation, [8, 7, 5], [8, 3.8, 5]);
      for (let index = 0; index < 8; index += 1) makeBox(p, m.steelDark, [0.15, 6.2, 5.2], [4.6 + index, 3.8, 5]);
      makeCylinder(p, m.teal, 1, 1, 4, [13, 2, 9], 22).rotation.z = Math.PI / 2;
    });
    this.addPart(unit, '产品与回流管线', 'piping', [0, 1, -6], '乙烯、丙烯与裂解 C4 产品按规格导出，回流维持分离精度。', (p) => {
      makePipe(p, m.teal, [[-8, 28, -3], [-8, 31, -3], [7, 31, -3], [7, 8, 7]], 0.17);
      makePipe(p, m.orange, [[5, 29, -3], [5, 27, -3], [13, 27, -3], [13, 8, 7]], 0.15);
      makePipe(p, m.steelLight, [[-15, 6, 0], [16, 6, 0]], 0.2);
    });
    this.addPart(unit, '分离塔钢结构', 'structure', [0, 0, 0], '高位平台和联合框架服务多塔精馏系统。', (p) => {
      this.addFrame(p, m, 23, 14, 33, 6);
      makeBox(p, m.concrete, [27, 0.5, 18], [0, 0.25, 0]);
    });
    this.finishUnit(unit);
  }

  buildPolyethylene() {
    const unit = this.startUnit('PE-901', [45, 0, 48], 29, 17);
    const m = this.materials;
    this.addPart(unit, '聚乙烯循环反应器', 'shell', [0, 6, 0], '乙烯在聚合催化剂作用下生成 HDPE/LLDPE，循环单体控制反应。', (p) => {
      for (const x of [-5, 5]) {
        makeCylinder(p, m.steelLight, 2.3, 2.3, 22, [x, 13, 0], 32);
        makeDome(p, m.steel, 2.3, 1.8, [x, 24, 0], 32);
        for (const y of [8, 17, 23]) makeTorus(p, m.teal, 2.35, 0.09, [x, y, 0], [Math.PI / 2, 0, 0], 6, 32);
      }
    });
    this.addPart(unit, '聚合回路与换热器', 'piping', [0, 2, -7], '单体、共聚单体与催化剂经换热和循环后进入反应器。', (p) => {
      makePipe(p, m.teal, [[-5, 4, 0], [-5, 3, -5], [5, 3, -5], [5, 4, 0]], 0.35);
      makePipe(p, m.steelLight, [[-5, 22, 0], [-5, 26, 0], [5, 26, 0], [5, 22, 0]], 0.28);
      for (const x of [-2, 2]) makeCylinder(p, m.steel, 0.9, 0.9, 4, [x, 2, 6], 20).rotation.z = Math.PI / 2;
    });
    this.addPart(unit, '脱气、干燥与造粒', 'equipment', [9, 2, 5], '聚合物粉料脱除残余单体，经挤出造粒形成可运输颗粒。', (p) => {
      makeBox(p, m.tealDark, [8, 6, 7], [9, 3.5, 5]);
      makeCylinder(p, m.steelLight, 1.2, 1.2, 5, [9, 9, 5], 24).rotation.z = Math.PI / 2;
      makeCylinder(p, m.steelDark, 0.7, 0.7, 3.5, [14, 2.5, 8], 18).rotation.z = Math.PI / 2;
      for (let index = 0; index < 3; index += 1) {
        makeCylinder(p, m.white, 1.2, 1.2, 7, [7 + index * 3, 11, 11], 22);
        makeCone(p, m.steel, 1.2, 1.2, [7 + index * 3, 15.1, 11], 22);
      }
    });
    this.addPart(unit, '催化剂与添加剂系统', 'equipment', [-9, 2, 4], '催化剂与配方添加剂按比例加入，实现分子量和产品牌号控制。', (p) => {
      for (let index = 0; index < 3; index += 1) {
        makeCylinder(p, m.insulation, 0.8, 0.8, 4.5, [-10 + index * 2.4, 2.5, 5], 18);
        makeDome(p, m.steelLight, 0.8, 0.5, [-10 + index * 2.4, 4.75, 5], 18);
      }
      makeBox(p, m.steelDark, [7, 2.5, 4], [-7, 1.5, 9]);
    });
    this.addPart(unit, '聚合物装置框架', 'structure', [0, 0, 0], '框架、平台和包装工位组织聚合与后处理流程。', (p) => {
      this.addFrame(p, m, 20, 17, 25, 5);
      makeBox(p, m.concrete, [25, 0.5, 21], [1, 0.25, 2]);
      makeBox(p, m.steelDark, [9, 4, 6], [13, 2, 15]);
      makeBox(p, m.orange, [6, 0.15, 3], [13, 4.2, 15]);
    });
    this.finishUnit(unit);
  }

  buildPolypropylene() {
    const unit = this.startUnit('PP-951', [71, 0, 47], 25, 15);
    const m = this.materials;
    this.addPart(unit, '聚丙烯反应器', 'shell', [0, 6, 0], '丙烯在催化剂作用下聚合，生成均聚或共聚聚丙烯。', (p) => {
      makeCylinder(p, m.steelLight, 3.2, 3.2, 16, [-3, 11, 0], 34);
      makeDome(p, m.steel, 3.2, 1.7, [-3, 19, 0], 34);
      makeDome(p, m.steel, 3.2, 1.4, [-3, 3, 0], 34).rotation.z = Math.PI;
      for (const y of [6, 12, 18]) makeTorus(p, m.teal, 3.24, 0.1, [-3, y, 0], [Math.PI / 2, 0, 0], 6, 34);
    });
    this.addPart(unit, '催化剂与共聚单体回路', 'piping', [0, 2, -7], '主催化剂、给电子体和共聚单体按配方加入反应器。', (p) => {
      makePipe(p, m.orange, [[-7, 5, 0], [-9, 5, 0], [-9, 2, -5], [-3, 2, -5], [-3, 4, 0]], 0.24);
      makePipe(p, m.teal, [[-3, 18, 0], [-3, 22, 0], [5, 22, 0], [5, 18, 0]], 0.22);
      for (const x of [-9, -6]) makeCylinder(p, m.insulation, 0.65, 0.65, 3, [x, 1.8, 5], 16);
    });
    this.addPart(unit, '粉料后处理与造粒', 'equipment', [9, 2, 5], '脱挥、干燥和造粒将聚合物粉料转化为商品颗粒。', (p) => {
      makeCylinder(p, m.steelLight, 1.8, 1.8, 10, [7, 6.5, 4], 28);
      makeDome(p, m.steel, 1.8, 0.9, [7, 11.5, 4], 28);
      makeCylinder(p, m.tealDark, 1.1, 1.1, 5, [11, 3, 7], 22).rotation.z = Math.PI / 2;
      for (let index = 0; index < 4; index += 1) {
        makeCylinder(p, m.white, 0.9, 0.9, 6, [5 + index * 2.5, 9, 11], 20);
        makeCone(p, m.steel, 0.9, 0.8, [5 + index * 2.5, 12.4, 11], 20);
      }
    });
    this.addPart(unit, '成品料仓与包装', 'equipment', [0, 1, 10], '成品料仓缓冲包装节拍，散装与袋装产品进入仓储物流。', (p) => {
      makeBox(p, m.steelDark, [12, 3.5, 6], [3, 2, 13]);
      makeBox(p, m.orange, [8, 0.2, 3.5], [3, 4, 13]);
      makePipe(p, m.steelLight, [[7, 11, 11], [7, 14, 11], [3, 14, 11], [3, 4, 13]], 0.16);
    });
    this.addPart(unit, '聚丙烯装置框架', 'structure', [0, 0, 0], '框架与防火分区组织高温聚合和后处理设备。', (p) => {
      this.addFrame(p, m, 18, 18, 22, 4);
      makeBox(p, m.concrete, [23, 0.5, 24], [1, 0.25, 2]);
    });
    this.finishUnit(unit);
  }

  buildAromatics() {
    const unit = this.startUnit('ARO-1001', [-43, 0, -42], 36, 18);
    const m = this.materials;
    this.addPart(unit, '芳烃抽提塔', 'shell', [0, 6, 0], '溶剂抽提从重整生成油或裂解汽油中分离芳烃。', (p) => {
      makeCylinder(p, m.steelLight, 2.2, 2.2, 28, [-5, 16, 0], 34);
      makeDome(p, m.steelLight, 2.2, 1.1, [-5, 30, 0], 34);
      for (const y of [12, 23, 29]) makePlatform(p, m.yellow, 3.1, y, 0.8, 32);
    });
    this.addPart(unit, '芳烃分离塔组', 'shell', [0, 7, 7], '精馏分离苯、甲苯与 C8 芳烃，得到高纯度芳烃产品。', (p) => {
      for (let index = 0; index < 3; index += 1) {
        const x = 3 + index * 4.5;
        const height = 25 + index * 2;
        makeCylinder(p, m.steelLight, 1.1 + index * 0.1, 1.1 + index * 0.1, height, [x, height / 2 + 2, 4], 28);
        makeDome(p, m.steel, 1.1 + index * 0.1, 0.65, [x, height + 2, 4], 28);
      }
    });
    this.addPart(unit, '抽提与精馏内件', 'internals', [0, 2, 11], '抽提塔盘和精馏塔内件提供连续逆流接触与分离。', (p) => {
      for (let y = 5; y < 28; y += 1.4) makeCylinder(p, m.steel, 1.95, 1.95, 0.08, [-5, y, 0], 26);
      for (let index = 0; index < 3; index += 1) for (let y = 4; y < 25 + index * 2; y += 1.25) makeCylinder(p, m.steelLight, 0.95 + index * 0.1, 0.95 + index * 0.1, 0.06, [3 + index * 4.5, y, 4], 22);
    });
    this.addPart(unit, '溶剂回收与产品管线', 'piping', [0, 1, -7], '溶剂循环回收，非芳烃返回调合，芳烃产品进入罐区。', (p) => {
      makePipe(p, m.teal, [[-5, 5, 0], [-5, 2, -5], [12, 2, -5], [12, 12, 4]], 0.2);
      makePipe(p, m.orange, [[-5, 26, 0], [-5, 30, 0], [15, 30, 0], [15, 3, 6]], 0.18);
    });
    this.addPart(unit, '芳烃装置框架', 'structure', [0, 0, 0], '联合框架和溶剂储罐区支持多塔流程。', (p) => {
      this.addFrame(p, m, 20, 14, 31, 6);
      makeBox(p, m.concrete, [25, 0.5, 19], [2, 0.25, 1]);
      makeCylinder(p, m.white, 2.3, 2.3, 7, [-10, 4, 9], 28);
    });
    this.finishUnit(unit);
  }

  buildProductFarm() {
    const unit = this.startUnit('PRODUCT-1101', [-55, 0, 43], 16, 29);
    const m = this.materials;
    this.addPart(unit, '成品油储罐组', 'shell', [0, 0, 0], '分罐储存汽油、柴油、航煤与石化产品，防止不同质量指标交叉污染。', (p) => {
      [[-18, -12, 7, 11], [0, -12, 7.5, 12], [18, -12, 6.5, 10], [-9, 7, 6, 9], [9, 7, 6.5, 10]].forEach(([x, z, r, h], index) => {
        this.addStorageTank(p, m, x, z, r, h, index % 2 ? m.white : m.teal);
      });
    });
    this.addPart(unit, '成品调合与装船管线', 'piping', [0, 4, 4], '在线调合与质量分析后，成品经泵送和装车系统外运。', (p) => {
      makePipe(p, m.orange, [[-26, 2, 10], [26, 2, 10], [26, 2, 18], [30, 3, 18]], 0.25);
      for (let index = 0; index < 5; index += 1) {
        const x = -18 + (index % 3) * 18;
        const z = index < 3 ? -12 : 7;
        makePipe(p, m.steelLight, [[x, 1.2, z], [x, 1.2, 10]], 0.15);
      }
      for (const x of [-12, 0, 12]) makeCylinder(p, m.teal, 0.5, 0.5, 2.1, [x, 1.2, 15], 16);
    });
    this.addPart(unit, '罐区防火与物流设施', 'structure', [0, 0, 0], '围堰、道路和装车鹤管构成成品油储运边界。', (p) => {
      for (const z of [-21, 15]) makeBox(p, m.concrete, [57, 1, 0.6], [0, 0.5, z]);
      makeBox(p, m.concrete, [0.6, 1, 36], [-28.5, 0.5, -3]);
      makeBox(p, m.concrete, [0.6, 1, 36], [28.5, 0.5, -3]);
      makeBox(p, m.asphalt, [48, 0.08, 8], [0, 0.08, 24]);
      for (const x of [-14, 0, 14]) {
        makeCylinder(p, m.steelDark, 0.15, 0.15, 4.5, [x, 2.25, 26], 10);
        makePipe(p, m.steel, [[x, 4.5, 26], [x, 4.5, 30], [x, 3.3, 30]], 0.12);
      }
    });
    this.finishUnit(unit);
  }

  buildChemicalStorage() {
    const unit = this.startUnit('CHEM-1002', [12, 0, 61], 15, 18);
    const m = this.materials;
    this.addPart(unit, '芳烃储罐组', 'shell', [-4, 3, -5], '按芳烃品种分罐储存，配置呼吸阀、静电接地和泄漏收集。', (p) => {
      for (let index = 0; index < 3; index += 1) this.addStorageTank(p, m, -11 + index * 9, -7, 3.4, 8, index % 2 ? m.white : m.teal);
    });
    this.addPart(unit, '聚合物树脂料仓', 'structure', [4, 4, 3], '独立料仓防止树脂吸湿、污染和不同牌号错混。', (p) => {
      for (let index = 0; index < 4; index += 1) {
        const x = -7 + index * 5;
        makeCylinder(p, m.white, 1.8, 1.8, 10, [x, 8, 3], 24);
        makeCone(p, m.steel, 1.8, 1.8, [x, 13.9, 3], 24);
        for (const y of [3, 8]) makeTorus(p, m.steelDark, 1.82, 0.06, [x, y, 3], [Math.PI / 2, 0, 0], 5, 24);
      }
      makeBox(p, m.steelDark, [24, 1.2, 8], [0, 1.1, 3]);
    });
    this.addPart(unit, '硫磺成型与包装', 'equipment', [5, 2, 10], '液硫冷却成型或制片，经计量和包装形成可运输固体产品。', (p) => {
      makeCylinder(p, m.steelLight, 1.4, 1.4, 6, [8, 4, 11], 24).rotation.z = Math.PI / 2;
      makeBox(p, m.tealDark, [10, 4, 5], [-2, 2.5, 12]);
      makePipe(p, m.steelLight, [[8, 6, 11], [8, 8, 11], [-2, 8, 11], [-2, 5, 12]], 0.16);
    });
    this.addPart(unit, '化工品装运管线', 'piping', [0, 1, -5], '槽车、集装袋和包装线分别输送液体、固体和不同牌号树脂。', (p) => {
      makePipe(p, m.orange, [[-17, 2, -7], [17, 2, -7], [17, 2, 14], [21, 2, 14]], 0.22);
      makePipe(p, m.teal, [[-12, 5, 3], [15, 5, 3], [15, 3, 12]], 0.16);
      for (const x of [-10, 0, 10]) {
        makeCylinder(p, m.steelDark, 0.16, 0.16, 4, [x, 2, 17], 10);
        makePipe(p, m.steel, [[x, 4, 17], [x, 4, 20], [x, 3, 20]], 0.1);
      }
    });
    this.addPart(unit, '罐区与仓库安全设施', 'structure', [0, 0, 0], '防火分区、防污染仓库和物流道路隔离液体与固体化工品。', (p) => {
      makeBox(p, m.concrete, [38, 0.6, 31], [0, 0.3, 2]);
      for (const x of [-19, 19]) makeBox(p, m.concrete, [0.5, 0.9, 31], [x, 0.45, 2]);
      makeBox(p, m.steelDark, [13, 7, 8], [-14, 3.5, 12]);
      makeBox(p, m.insulation, [13.5, 0.35, 8.5], [-14, 7.2, 12]);
      makeBox(p, m.asphalt, [34, 0.08, 5], [0, 0.08, 20]);
    });
    this.finishUnit(unit);
  }

  buildUtilities() {
    const unit = this.startUnit('UTIL-1201', [-73, 0, -25], 42, 25);
    const m = this.materials;
    this.addPart(unit, '循环水冷却塔', 'equipment', [-7, 4, 0], '空气与热水逆流接触，通过蒸发冷却回收工艺热量。', (p) => {
      for (const x of [-8, 3]) {
        const tower = makeMesh(makeCoolingTowerGeometry(5, 13), m.concrete, p, [x, 0.5, 0]);
        makeCylinder(p, m.dark, 3.5, 3.5, 0.2, [x, 12.8, 0], 28);
        makeTorus(p, m.steel, 3.8, 0.14, [x, 13, 0], [Math.PI / 2, 0, 0], 6, 32);
        for (let index = 0; index < 6; index += 1) {
          const angle = index / 6 * Math.PI * 2;
          makeBox(p, m.steelDark, [0.15, 1.3, 2.8], [x + Math.cos(angle) * 1.8, 13.3, Math.sin(angle) * 1.8], [0, -angle, 0.2]);
        }
        for (const z of [-3, 3]) makeBox(p, m.concrete, [1.1, 3, 1.1], [x, 1.5, z]);
      }
    });
    this.addPart(unit, '火炬与气体回收', 'equipment', [11, 7, -8], '事故气体经回收与密封后进入火炬安全燃烧。', (p) => {
      makeCylinder(p, m.steelDark, 0.8, 1.35, 37, [12, 18.5, -9], 22);
      makeCylinder(p, m.steel, 0.22, 0.22, 8, [12, 40, -9], 12);
      makeCone(p, m.fire, 0.62, 2.6, [12, 42.3, -9], 16);
      makeCone(p, m.blueGlow, 0.32, 1.5, [12, 41.6, -9], 14);
      for (let index = 0; index < 4; index += 1) makeTorus(p, m.orange, 1.2 - index * 0.1, 0.055, [12, 12 + index * 7, -9], [Math.PI / 2, 0, 0], 5, 24);
      makeCylinder(p, m.teal, 1.8, 1.8, 8, [8, 4.5, -2], 26);
      makeDome(p, m.teal, 1.8, 0.9, [8, 8.5, -2], 26);
    });
    this.addPart(unit, '变配电与压缩空气', 'equipment', [0, 1, 8], '电力、仪表风与氮气为全园区提供连续公用工程。', (p) => {
      makeBox(p, m.steelDark, [14, 5, 7], [0, 2.8, 8]);
      makeBox(p, m.insulation, [12.5, 0.4, 6.5], [0, 5.5, 8]);
      for (let index = 0; index < 4; index += 1) makeCylinder(p, m.steelLight, 0.75, 0.75, 4, [10 + index * 2.1, 2.3, 10], 18);
      makeBox(p, m.glow, [4, 0.1, 0.12], [0, 3.4, 11.55]);
    });
    this.addPart(unit, '冷却水与公用管网', 'piping', [0, 1, -7], '冷却水、消防水、蒸汽和氮气按压力等级分配。', (p) => {
      makePipe(p, m.teal, [[-12, 4, 0], [-12, 2, -5], [12, 2, -5], [12, 18, -9]], 0.28);
      makePipe(p, m.steelLight, [[-12, 7, 0], [-14, 7, 0], [-14, 1, 6], [15, 1, 6]], 0.2);
      makePipe(p, m.orange, [[-8, 2, 6], [8, 2, 6], [8, 5, -2]], 0.14);
    });
    this.addPart(unit, '公用工程基础与围堰', 'structure', [0, 0, 0], '设备基础、排水和防火分区保障公用设施可靠运行。', (p) => {
      makeBox(p, m.concrete, [32, 0.6, 27], [1, 0.3, 0]);
      makeBox(p, m.dark, [12, 0.12, 9], [-7, 0.65, 0]);
      makeBox(p, m.concrete, [0.5, 1, 28], [-15, 0.5, 0]);
      makeBox(p, m.concrete, [0.5, 1, 28], [17, 0.5, 0]);
    });
    this.finishUnit(unit);
  }

  addRoute(id, from, to, name, stage, color, points, major = false, minor = false) {
    const curve = roundedCurve(points.map((point) => V3(...point)), 0.8);
    const pipeMaterial = major ? this.materials.orange : this.materials.steelLight;
    const geometry = new THREE.TubeGeometry(curve, Math.max(32, points.length * 15), major ? 0.2 : 0.13, 7, false);
    makeMesh(geometry, pipeMaterial, this.pipeGroup);
    const length = curve.getLength();
    for (let distance = 8; distance < length; distance += 13) {
      const point = curve.getPointAt(distance / length);
      if (point.y < 3) continue;
      makeBox(this.pipeGroup, this.materials.steelDark, [0.18, point.y - 0.1, 0.18], [point.x, point.y / 2, point.z]);
      makeBox(this.pipeGroup, this.materials.orange, [1.2, 0.12, 0.18], [point.x, point.y - 0.18, point.z]);
    }
    this.routeDefinitions.push({ id, from, to, name, stage, color, points, curve, major, minor });
  }

  buildRoutes() {
    this.addRoute('crude-feed', 'CRUDE-001', 'DESALT-101', '原油进料', 'crude-receipt', '#ffad57', [[-38, 6, 48], [-38, 5, 18], [-46, 5, 18], [-46, 5, 4]], true);
    this.addRoute('desalted-crude', 'DESALT-101', 'CDU-201', '脱盐原油', 'desalting-exchange', '#ffad57', [[-34, 5, 4], [-32, 10, 4], [-32, 13, -8], [-34, 15, -8]], true);
    this.addRoute('atmospheric-resid', 'CDU-201', 'VDU-202', '常压渣油', 'atmospheric-vacuum', '#ff754c', [[-31, 8, -8], [-24, 10, -8], [-20, 10, -24], [-14, 11, -24]], true);
    this.addRoute('ago-fcc', 'CDU-201', 'FCC-301', '常压瓦斯油', 'fcc', '#ff754c', [[-31, 19, -8], [-16, 12, -8], [4, 10, -12], [20, 12, -18]], true);
    this.addRoute('vgo-fcc', 'VDU-202', 'FCC-301', '减压瓦斯油', 'fcc', '#ff754c', [[-14, 19, -24], [-6, 12, -24], [8, 10, -18], [20, 12, -18]], true);
    this.addRoute('vgo-hcu', 'VDU-202', 'HCU-402', '重减压瓦斯油', 'hydrotreating-reforming', '#65bfff', [[-14, 22, -24], [2, 12, -30], [30, 10, -37], [43, 12, -37]], true);
    this.addRoute('vdu-residue', 'VDU-202', 'PRODUCT-1101', '减压渣油', 'atmospheric-vacuum', '#90a0ae', [[-14, 7, -24], [-24, 8, -8], [-48, 9, 19], [-55, 7, 40]], false);
    this.addRoute('vdu-noncondensables', 'VDU-202', 'UTIL-1201', '减压不凝气', 'atmospheric-vacuum', '#90a0ae', [[-10, 25, -27], [-25, 14, -34], [-51, 12, -35], [-67, 9, -29]], false, true);
    this.addRoute('cdu-drygas', 'CDU-201', 'UTIL-1201', '常压塔顶干气', 'hydrotreating-reforming', '#ffad57', [[-34, 30, -8], [-45, 14, -14], [-58, 11, -19], [-67, 8, -23]], false, true);
    this.addRoute('diesel-hdt', 'CDU-201', 'HDT-401', '柴油馏分', 'hydrotreating-reforming', '#65bfff', [[-31, 16, -8], [-18, 12, -8], [4, 10, -28], [12, 12, -34]], true);
    this.addRoute('kerosene-hdt', 'CDU-201', 'HDT-401', '煤油馏分', 'hydrotreating-reforming', '#67c4e8', [[-31, 21, -8], [-16, 13, -12], [2, 11, -26], [10, 14, -34]], false, true);
    this.addRoute('naphtha-reform', 'CDU-201', 'REFORM-501', '重石脑油', 'hydrotreating-reforming', '#b89bff', [[-31, 25, -8], [-28, 12, -20], [-14, 12, -42], [-8, 13, -42]], true);
    this.addRoute('fcc-lco-hdt', 'FCC-301', 'HDT-401', '轻循环油', 'hydrotreating-reforming', '#65bfff', [[22, 15, -14], [28, 10, -22], [12, 10, -34]], false);
    this.addRoute('fcc-gasoline-hdt', 'FCC-301', 'HDT-401', '裂化汽油', 'hydrotreating-reforming', '#f4b942', [[25, 18, -12], [30, 12, -18], [18, 11, -28], [12, 15, -34]], false);
    this.addRoute('fcc-lpg-recovery', 'FCC-301', 'LPG-602', 'FCC 液化气', 'alkylation-blending', '#44e2c2', [[29, 21, -18], [42, 12, -8], [60, 11, 13], [68, 13, 22]], true);
    this.addRoute('reformate-hydrogen', 'REFORM-501', 'H2-502', '副产氢气', 'hydrotreating-reforming', '#b89bff', [[-8, 20, -42], [-22, 13, -48], [-43, 12, -55], [-55, 14, -56]], true);
    this.addRoute('hydrogen-hdt', 'H2-502', 'HDT-401', '净化氢气', 'hydrotreating-reforming', '#65bfff', [[-54, 8, -56], [-34, 9, -50], [-18, 10, -44], [7, 10, -34]], true);
    this.addRoute('hydrogen-hcu', 'H2-502', 'HCU-402', '高压补充氢', 'hydrotreating-reforming', '#65bfff', [[-52, 10, -56], [-24, 11, -52], [17, 11, -46], [38, 11, -37]], false);
    this.addRoute('hydrogen-reform', 'H2-502', 'REFORM-501', '重整净氢', 'hydrotreating-reforming', '#b89bff', [[-59, 7, -51], [-42, 9, -48], [-24, 10, -46], [-13, 9, -42]], false);
    this.addRoute('hydrogen-sep', 'H2-502', 'SEP-821', '乙炔加氢用氢', 'olefin-separation', '#65bfff', [[-51, 12, -58], [-18, 12, -62], [48, 11, -60], [74, 15, -18]], false, true);
    this.addRoute('lpg-olefins-alk', 'LPG-602', 'ALK-601', 'C3/C4 混合烯烃', 'alkylation-blending', '#44e2c2', [[70, 13, 19], [68, 12, 12], [66, 12, 7], [63, 12, 4]], true);
    this.addRoute('lpg-isobutane-alk', 'LPG-602', 'ALK-601', '异丁烷', 'alkylation-blending', '#67c4e8', [[75, 10, 22], [72, 10, 14], [68, 11, 8], [65, 11, 4]], true);
    this.addRoute('alk-lightgas-recycle', 'ALK-601', 'LPG-602', '轻烃回收循环', 'alkylation-blending', '#90a0ae', [[60, 8, 4], [61, 7, 13], [68, 7, 16], [71, 8, 20]], false, true);
    this.addRoute('lpg-product', 'LPG-602', 'PRODUCT-1101', '外卖液化气', 'alkylation-blending', '#f28c28', [[69, 6, 26], [51, 8, 32], [2, 9, 35], [-48, 7, 43]], true);
    this.addRoute('hdt-diesel', 'HDT-401', 'PRODUCT-1101', '精制石脑油、柴油与航煤', 'alkylation-blending', '#65bfff', [[12, 8, -31], [4, 10, -4], [-24, 10, 22], [-55, 8, 43]], true);
    this.addRoute('hcu-products', 'HCU-402', 'PRODUCT-1101', '加氢裂化石脑油与柴油', 'hydrotreating-reforming', '#65bfff', [[46, 8, -37], [34, 10, -16], [8, 10, 8], [-50, 8, 43]], true);
    this.addRoute('hcu-bottom-recycle', 'HCU-402', 'HCU-402', '未转化油循环', 'hydrotreating-reforming', '#90a0ae', [[47, 7, -33], [54, 8, -30], [54, 10, -36], [46, 8, -37]], false, true);
    this.addRoute('hcu-lightgas', 'HCU-402', 'UTIL-1201', '加氢裂化轻气', 'hydrotreating-reforming', '#ffad57', [[49, 10, -35], [30, 11, -22], [-17, 11, -12], [-64, 8, -24]], false, true);
    this.addRoute('hdt-lightgas', 'HDT-401', 'UTIL-1201', '加氢精制轻气', 'hydrotreating-reforming', '#ffad57', [[16, 9, -32], [3, 10, -18], [-28, 10, -10], [-63, 8, -23]], false, true);
    this.addRoute('reform-lightgas', 'REFORM-501', 'UTIL-1201', '重整轻质气体', 'hydrotreating-reforming', '#ffad57', [[-4, 7, -44], [-22, 9, -34], [-45, 10, -26], [-65, 8, -25]], false, true);
    this.addRoute('reformate-aromatics', 'REFORM-501', 'ARO-1001', '重整生成油', 'polymers-products', '#b89bff', [[-8, 8, -42], [-24, 10, -46], [-35, 11, -45], [-43, 12, -42]], true);
    this.addRoute('alkylate', 'ALK-601', 'PRODUCT-1101', '烷基化油', 'alkylation-blending', '#44e2c2', [[63, 8, 4], [52, 10, 22], [-50, 8, 43]], true);
    this.addRoute('cracker-feed', 'CDU-201', 'CRACK-801', '裂解石脑油', 'steam-cracking', '#ffad57', [[-31, 22, -8], [-20, 12, -50], [28, 12, -61], [52, 10, -61]], true);
    this.addRoute('cracker-fuel', 'UTIL-1201', 'CRACK-801', '裂解炉燃料气', 'steam-cracking', '#ff754c', [[-64, 7, -28], [-42, 8, -44], [10, 8, -64], [35, 6, -61]], false);
    this.addRoute('cracked-gas', 'CRACK-801', 'QUENCH-811', '高温裂解气', 'steam-cracking', '#ff754c', [[52, 15, -57], [64, 12, -54], [72, 12, -44], [75, 18, -44]], true);
    this.addRoute('quench-compression', 'QUENCH-811', 'SEP-821', '压缩裂解气', 'olefin-separation', '#ffad57', [[75, 13, -44], [80, 12, -34], [80, 13, -17]], true);
    this.addRoute('pyro-gasoline-hdt', 'QUENCH-811', 'HDT-401', '裂解汽油加氢进料', 'hydrotreating-reforming', '#ffad57', [[78, 8, -42], [54, 9, -36], [31, 10, -35], [15, 10, -34]], false);
    this.addRoute('quench-heavy-oil', 'QUENCH-811', 'PRODUCT-1101', '重质芳烃油', 'steam-cracking', '#d65a8a', [[80, 6, -42], [63, 7, -20], [8, 8, 23], [-51, 7, 41]], false, true);
    this.addRoute('pyrolysis-gasoline', 'HDT-401', 'ARO-1001', '精制裂解汽油', 'polymers-products', '#ffad57', [[16, 9, -33], [2, 10, -36], [-22, 10, -40], [-40, 10, -42]], false);
    this.addRoute('ethane-propane-recycle', 'SEP-821', 'CRACK-801', '乙烷丙烷循环裂解', 'steam-cracking', '#b89bff', [[76, 9, -17], [68, 7, -28], [68, 7, -55], [56, 7, -60]], false, true);
    this.addRoute('ethylene-pe', 'SEP-821', 'PE-901', '聚合级乙烯', 'polymers-products', '#44e2c2', [[72, 30, -17], [64, 10, -2], [52, 10, 40], [45, 12, 48]], true);
    this.addRoute('c4-to-lpg', 'SEP-821', 'LPG-602', '混合 C4 回收', 'alkylation-blending', '#44e2c2', [[75, 8, -17], [75, 8, 1], [77, 9, 14], [75, 9, 21]], false);
    this.addRoute('propylene-pp', 'SEP-821', 'PP-951', '聚合级丙烯', 'polymers-products', '#b89bff', [[80, 25, -17], [78, 10, 4], [71, 12, 47]], true);
    this.addRoute('acid-gas', 'HDT-401', 'SRU-701', 'H₂S 酸气', 'hydrotreating-reforming', '#b89bff', [[12, 7, -34], [2, 10, -8], [2, 10, 38], [4, 9, 45]], false);
    this.addRoute('hcu-acid-gas', 'HCU-402', 'SRU-701', '加氢装置酸气', 'hydrotreating-reforming', '#b89bff', [[43, 7, -37], [24, 10, -10], [8, 10, 36], [4, 9, 45]], false, true);
    this.addRoute('sulfur-product', 'SRU-701', 'CHEM-1002', '元素硫', 'polymers-products', '#ffad57', [[4, 8, 48], [8, 9, 54], [10, 9, 57], [12, 8, 61]], false);
    this.addRoute('sru-tailgas', 'SRU-701', 'UTIL-1201', '处理后尾气', 'hydrotreating-reforming', '#90a0ae', [[13, 8, 45], [0, 9, 34], [-32, 10, 6], [-65, 8, -20]], false, true);
    this.addRoute('sru-steam', 'SRU-701', 'UTIL-1201', '硫回收副产蒸汽', 'hydrotreating-reforming', '#67c4e8', [[10, 12, 45], [-4, 13, 35], [-40, 13, 4], [-67, 10, -23]], false, true);
    this.addRoute('fuel-sru', 'UTIL-1201', 'SRU-701', '硫回收补充燃料气', 'hydrotreating-reforming', '#ffad57', [[-65, 7, -20], [-42, 9, 2], [-15, 9, 32], [-1, 8, 45]], false);
    this.addRoute('aromatics-product', 'ARO-1001', 'CHEM-1002', '混合芳烃', 'polymers-products', '#d65a8a', [[-35, 8, -40], [-22, 9, -22], [-18, 10, 32], [-1, 8, 57]], true);
    this.addRoute('raffinate-product', 'ARO-1001', 'PRODUCT-1101', '非芳烃抽余油', 'polymers-products', '#90a0ae', [[-48, 7, -40], [-61, 8, -20], [-67, 9, 18], [-55, 7, 41]], false, true);
    this.addRoute('solvent-recycle', 'ARO-1001', 'ARO-1001', '抽提溶剂循环', 'polymers-products', '#44e2c2', [[-43, 7, -46], [-51, 8, -47], [-50, 10, -40], [-42, 9, -39]], false, true);
    this.addRoute('pe-product', 'PE-901', 'CHEM-1002', '聚乙烯颗粒', 'polymers-products', '#44e2c2', [[45, 8, 53], [37, 9, 58], [25, 10, 58], [20, 8, 61]], false);
    this.addRoute('pe-monomer-recycle', 'PE-901', 'PE-901', '乙烯循环气', 'polymers-products', '#65bfff', [[40, 18, 48], [36, 20, 45], [41, 22, 43], [45, 19, 47]], false, true);
    this.addRoute('pe-purge', 'PE-901', 'UTIL-1201', 'PE 弛放气回收', 'polymers-products', '#90a0ae', [[35, 6, 48], [12, 7, 35], [-27, 8, 9], [-64, 7, -23]], false, true);
    this.addRoute('pp-product', 'PP-951', 'CHEM-1002', '聚丙烯颗粒', 'polymers-products', '#b89bff', [[71, 8, 53], [55, 9, 59], [34, 10, 59], [25, 8, 61]], false);
    this.addRoute('pp-monomer-recycle', 'PP-951', 'PP-951', '丙烯循环气', 'polymers-products', '#65bfff', [[67, 16, 47], [63, 18, 44], [68, 20, 43], [71, 17, 46]], false, true);
    this.addRoute('pp-purge', 'PP-951', 'UTIL-1201', 'PP 弛放气回收', 'polymers-products', '#90a0ae', [[63, 6, 47], [32, 7, 33], [-20, 8, 7], [-62, 7, -25]], false, true);
    this.addRoute('fcc-drygas-fuel', 'FCC-301', 'UTIL-1201', 'FCC 干气燃料', 'hydrotreating-reforming', '#ffad57', [[25, 7, -12], [8, 8, 0], [-30, 9, -4], [-63, 8, -24]], false);
    this.addRoute('h2-tailgas-fuel', 'H2-502', 'UTIL-1201', 'PSA 解吸气燃料', 'hydrotreating-reforming', '#ffad57', [[-63, 6, -52], [-69, 8, -42], [-72, 9, -32], [-70, 9, -27]], false, true);
    this.addRoute('cooling-supply', 'UTIL-1201', 'FCC-301', '循环冷却水', 'hydrotreating-reforming', '#65bfff', [[-65, 5, -25], [-44, 10, -6], [4, 9, 3], [24, 8, -14]], false);
    this.addRoute('cooling-return', 'FCC-301', 'UTIL-1201', '冷却水回水', 'hydrotreating-reforming', '#65bfff', [[24, 6, -12], [0, 8, 1], [-42, 9, -4], [-65, 5, -25]], false, true);
    this.addRoute('steam-cdu', 'UTIL-1201', 'CDU-201', '汽提蒸汽', 'atmospheric-vacuum', '#67c4e8', [[-70, 6, -22], [-57, 8, -10], [-43, 9, -6], [-34, 10, -8]], false);
    this.addRoute('steam-cracker', 'UTIL-1201', 'CRACK-801', '稀释蒸汽', 'steam-cracking', '#67c4e8', [[-68, 9, -29], [-43, 10, -52], [8, 11, -67], [34, 9, -62]], false);
    this.addRoute('steam-hydrogen', 'UTIL-1201', 'H2-502', '制氢工艺蒸汽', 'hydrotreating-reforming', '#67c4e8', [[-72, 7, -29], [-75, 9, -39], [-71, 10, -49], [-65, 9, -54]], false, true);
    this.addRoute('air-nitrogen-sep', 'UTIL-1201', 'SEP-821', '电力、氮气与仪表风', 'olefin-separation', '#2bae66', [[-61, 5, -19], [-39, 7, -2], [27, 8, -3], [74, 8, -15]], false);
  }

  getUnit(id) {
    return this.units.get(id);
  }

  getParts(id) {
    return this.units.get(id)?.parts ?? [];
  }

  getUnits() {
    return this.unitList;
  }

  getRouteDefinitions() {
    return this.routeDefinitions;
  }

  select(id) {
    const unit = this.units.get(id);
    this.selectedId = id;
    if (!unit) {
      this.selectionRing.visible = false;
      return;
    }
    this.selectionRing.visible = true;
    this.selectionRing.position.set(unit.group.position.x, 0.14, unit.group.position.z);
    const scale = Math.min(18, Math.max(unit.radius * 1.25, 4.5));
    this.selectionRing.scale.set(scale, scale, scale);
  }

  setExploded(id, value) {
    const unit = this.units.get(id);
    if (!unit) return;
    unit.exploded = value;
    unit.explodeFrom = unit.explodeValue;
    unit.explodeTo = value ? 1 : 0;
    unit.explodeElapsed = 0;
  }

  setXray(id, value) {
    const unit = this.units.get(id);
    if (!unit) return;
    unit.xray = value;
    for (const part of unit.parts) {
      if (part.kind !== 'shell') continue;
      for (const mesh of part.meshes) {
        mesh.material.transparent = value;
        mesh.material.opacity = value ? 0.16 : 1;
        mesh.material.depthWrite = !value;
        mesh.material.needsUpdate = true;
      }
    }
  }

  highlightPart(id, index) {
    const unit = this.units.get(id);
    const part = unit?.parts[index];
    if (!part) {
      this.partHighlight.visible = false;
      return;
    }
    this.partHighlight.setFromObject(part.group);
    this.partHighlight.visible = true;
  }

  focusPreset(id) {
    const unit = this.units.get(id);
    if (!unit) return this.overviewPreset();
    const center = unit.group.position.clone().add(V3(0, unit.height * 0.43, 0));
    const distance = Math.max(18, unit.radius * 2.4);
    return {
      position: center.clone().add(V3(distance, Math.max(12, unit.height * 0.6), distance * 1.15)),
      target: center
    };
  }

  zonePreset(zoneId) {
    const units = this.unitList.filter((unit) => unit.data?.zone === zoneId);
    if (!units.length) return this.overviewPreset();
    const bounds = new THREE.Box3();
    units.forEach((unit) => bounds.union(unit.bounds));
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    const distance = Math.max(45, Math.max(size.x, size.z) * 0.95, size.y * 1.3);
    return { position: center.clone().add(V3(distance * 0.72, distance * 0.66, distance * 0.86)), target: center };
  }

  overviewPreset() {
    return { position: V3(128, 100, 146), target: V3(0, 13, 0) };
  }

  topPreset() {
    return { position: V3(0, 188, 0.01), target: V3(0, 0, 0) };
  }

  getLabels() {
    const major = new Set(['CDU-201', 'FCC-301', 'HCU-402', 'CRACK-801', 'SEP-821', 'PE-901', 'CRUDE-001', 'UTIL-1201']);
    return this.unitList.filter((unit) => major.has(unit.id)).map((unit) => ({
      id: unit.id,
      name: unit.data.name,
      code: unit.id,
      anchor: unit.labelAnchor
    }));
  }

  setTheme(day) {
    this.materials.glow.emissiveIntensity = day ? 0.35 : 2.3;
    this.materials.fire.emissiveIntensity = day ? 1.4 : 3.2;
    this.materials.blueGlow.emissiveIntensity = day ? 0.7 : 1.8;
  }

  update(delta) {
    this.time += delta;
    for (const unit of this.unitList) {
      if (unit.explodeElapsed < 1.15) {
        unit.explodeElapsed = Math.min(1.15, unit.explodeElapsed + delta);
        const t = Math.min(1, unit.explodeElapsed / 1.15);
        const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        unit.explodeValue = THREE.MathUtils.lerp(unit.explodeFrom, unit.explodeTo, eased);
        for (const part of unit.parts) part.group.position.copy(part.offset).multiplyScalar(unit.explodeValue);
        if (this.partHighlight.visible) this.partHighlight.update();
      }
    }
    if (this.selectionRing.visible) {
      const pulse = 1 + Math.sin(this.time * 2.2) * 0.025;
      const base = Math.min(18, Math.max((this.units.get(this.selectedId)?.radius ?? 4) * 1.25, 4.5));
      this.selectionRing.scale.set(base * pulse, base * pulse, base * pulse);
      this.selectionRing.material.opacity = 0.48 + Math.sin(this.time * 2.2) * 0.14;
    }
    this.materials.fire.emissiveIntensity = (document.body.classList.contains('day-theme') ? 1.4 : 3.2) + Math.sin(this.time * 7.3) * 0.24;
    this.flowSystem.update(delta);
  }

  dispose() {
    this.flowSystem.dispose();
    disposeTree(this.root);
    this.selectionRing.geometry.dispose();
    this.selectionRing.material.dispose();
    this.partHighlight.geometry.dispose();
    this.partHighlight.material.dispose();
    this.concreteTexture.dispose();
  }
}

function disposeTree(root) {
  const geometries = new Set();
  const materials = new Set();
  root.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry);
    if (object.material) {
      const list = Array.isArray(object.material) ? object.material : [object.material];
      list.forEach((material) => materials.add(material));
    }
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
}
