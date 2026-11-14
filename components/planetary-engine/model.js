import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const Y_AXIS = new THREE.Vector3(0, 1, 0);

export const PART_DEFS = [
  {
    id: 'nozzle',
    index: '01',
    cn: '磁约束矢量喷管',
    en: 'MAGNETIC VECTOR NOZZLE',
    spec: 'Ø 1,600 m · 3,200 K',
    offset: [0, 108, 0],
    anchor: [0, 146, 0],
    labelOffset: [210, -66],
    material: '铌钨 C-103 / 铜铬锆',
    mass: '38,400 t',
    design: '48 组超导矢量线圈 · ±7.5°',
    detail:
      '以 36 条再生冷却通道包裹铌钨合金内衬。外侧八组超导线圈实时修正喷流方向，飞灰与等离子体在磁约束下被压回轴心。',
    metrics: [
      ['出口直径', '1,600 m'],
      ['出口温度', '3,200 K'],
      ['矢量偏角', '± 7.5°'],
      ['结构质量', '38,400 t'],
    ],
  },
  {
    id: 'injector',
    index: '02',
    cn: '等离子注入环',
    en: 'PLASMA INJECTOR RING',
    spec: '48 组磁喷嘴 · 10¹⁶ W',
    offset: [0, 58, 0],
    anchor: [0, 84, 0],
    labelOffset: [224, -32],
    material: '钨铜复合体 / 陶瓷基座',
    mass: '6,800 t',
    design: '48 个注入单元 · 1.42 GHz',
    detail:
      '把粉碎后的重元素浆料电离成高密度等离子体，再经环形阵列注入燃烧室。每一组磁喷嘴都能独立调节流量与相位。',
    metrics: [
      ['注入阵列', '48 组'],
      ['工作频率', '1.42 GHz'],
      ['单组流量', '52,000 kg/s'],
      ['结构质量', '6,800 t'],
    ],
  },
  {
    id: 'chamber',
    index: '03',
    cn: '磁约束燃烧室',
    en: 'MAGNETIC COMBUSTION CHAMBER',
    spec: '320 MPa · 1.42 GK',
    offset: [0, 20, 0],
    anchor: [23, 67, 0],
    labelOffset: [-247, -40],
    material: '钨合金内衬 / 镍基外壳',
    mass: '52,600 t',
    design: '18 路主动磁约束 · 320 MPa',
    detail:
      '重核聚变在这里持续释放能量。十八路磁场把温度约 14 亿开尔文的等离子体悬空约束，避免直接接触室壁。',
    metrics: [
      ['室压', '320 MPa'],
      ['核心温度', '1.42 GK'],
      ['约束线圈', '18 路'],
      ['结构质量', '52,600 t'],
    ],
  },
  {
    id: 'frame',
    index: '04',
    cn: '主承力桁架',
    en: 'PRIMARY THRUST FRAME',
    spec: '12 支腿 · 1.2 × 10⁹ kN',
    offset: [72, -2, 28],
    anchor: [38, 33, 18],
    labelOffset: [206, 106],
    material: '高强钢 Q890 / 钛合金节点',
    mass: '214,000 t',
    design: '12 主支腿 · 三向减震',
    detail:
      '把喷管产生的轴向推力分散进基岩锚固层。节点内布置大型液压阻尼器，吸收点火瞬间的低频冲击。',
    metrics: [
      ['主支腿', '12 根'],
      ['设计载荷', '1.2 × 10⁹ kN'],
      ['阻尼行程', '4.8 m'],
      ['结构质量', '214,000 t'],
    ],
  },
  {
    id: 'pumps',
    index: '05',
    cn: '超导涡轮泵组',
    en: 'SUPERCONDUCTING TURBOPUMPS',
    spec: '6 组 · 24,000 rpm',
    offset: [82, 16, -48],
    anchor: [34, 23, -18],
    labelOffset: [-233, 94],
    material: '超导转子 / 钛合金泵壳',
    mass: '96,400 t',
    design: '6 组并联 · 78 MW/组',
    detail:
      '六组低温涡轮泵将浆料从储罐压入注入环。磁悬浮轴承让转子在无接触状态下维持每分钟两万四千转。',
    metrics: [
      ['泵组数量', '6 组'],
      ['额定转速', '24,000 rpm'],
      ['驱动功率', '78 MW / 组'],
      ['结构质量', '96,400 t'],
    ],
  },
  {
    id: 'tanks',
    index: '06',
    cn: '低温燃料储罐',
    en: 'CRYOGENIC FEED TANKS',
    spec: '3 座 · 52,000 m³',
    offset: [-102, 2, 18],
    anchor: [-52, 25, 30],
    labelOffset: [-226, -38],
    material: '双层不锈钢 / 气凝胶隔热',
    mass: '71,200 t',
    design: '3 座球罐 · 18 K 屏障',
    detail:
      '储存粉碎并磁化后的重元素燃料浆料。双层真空隔热层把蒸发损失压到每昼夜万分之三以下。',
    metrics: [
      ['储罐数量', '3 座'],
      ['总容积', '52,000 m³'],
      ['最低温区', '18 K'],
      ['结构质量', '71,200 t'],
    ],
  },
  {
    id: 'pipes',
    index: '07',
    cn: '重元素燃料管组',
    en: 'HEAVY-ELEMENT FEED LINES',
    spec: '6 回路 · Ø 14 m',
    offset: [-72, 24, -56],
    anchor: [-35, 57, -25],
    labelOffset: [180, -124],
    material: '自紧式复合管 / 多层隔热毡',
    mass: '18,900 t',
    design: '6 回路 · 4,800 K 隔热',
    detail:
      '六条独立回路把燃料浆料送上注入环，外覆多层隔热毡和泄漏监测电缆。任意一条回路失效，系统仍可保持七成推力。',
    metrics: [
      ['回路数量', '6 条'],
      ['管路直径', '14 m'],
      ['工作压力', '38 MPa'],
      ['结构质量', '18,900 t'],
    ],
  },
  {
    id: 'gantry',
    index: '08',
    cn: '检修环廊',
    en: 'SERVICE GANTRY',
    spec: '3 层环廊 · 138 m',
    offset: [84, 30, -28],
    anchor: [43, 105, 0],
    labelOffset: [216, 38],
    material: '耐候钢 / 蜂窝铝格栅',
    mass: '44,600 t',
    design: '4 座塔架 · 3 层环廊',
    detail:
      '维护人员和检修机械臂进入喷管、注入环的通道。环廊与主结构之间使用柔性连接，允许发动机在热膨胀时自由伸缩。',
    metrics: [
      ['塔架', '4 座'],
      ['环廊层数', '3 层'],
      ['最大高度', '138 m'],
      ['结构质量', '44,600 t'],
    ],
  },
  {
    id: 'foundation',
    index: '09',
    cn: '基岩锚固环',
    en: 'BEDROCK ANCHOR RING',
    spec: 'Ø 820 m · 永久固定',
    offset: [0, 0, 0],
    anchor: [61, 7, 34],
    labelOffset: [206, 118],
    material: '预应力混凝土 / 形状记忆合金',
    mass: '3,120,000 t',
    design: '66 根岩锚 · 固定不拆',
    detail:
      '发动机与山体基岩的最终连接界面，六十六根预应力岩锚深入地下两千米。为了保持地壳应力稳定，该层不参与拆解序列。',
    metrics: [
      ['基础直径', '820 m'],
      ['预应力岩锚', '66 根'],
      ['固定方式', '永久锚固'],
      ['结构质量', '3,120,000 t'],
    ],
    fixed: true,
  },
];

function makeMesh(parent, geometry, material, position = [0, 0, 0], rotation = [0, 0, 0], options = {}) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(position[0], position[1], position[2]);
  object.rotation.set(rotation[0], rotation[1], rotation[2]);
  object.castShadow = options.cast ?? false;
  object.receiveShadow = options.receive ?? true;
  if (options.name) object.name = options.name;
  parent.add(object);
  return object;
}

function cylinder(parent, materials, name, radiusTop, radiusBottom, height, x, y, z, options = {}) {
  const segments = options.segments ?? 24;
  const geometry = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments, 1, options.openEnded ?? false);
  return makeMesh(
    parent,
    geometry,
    materials[name],
    [x, y, z],
    options.rotation ?? [0, 0, 0],
    { cast: options.cast, receive: options.receive },
  );
}

function box(parent, materials, name, width, height, depth, x, y, z, rotation = [0, 0, 0], cast = false) {
  return makeMesh(
    parent,
    new THREE.BoxGeometry(width, height, depth),
    materials[name],
    [x, y, z],
    rotation,
    { cast },
  );
}

function beam(parent, materials, name, from, to, radius, options = {}) {
  const a = new THREE.Vector3(from[0], from[1], from[2]);
  const b = new THREE.Vector3(to[0], to[1], to[2]);
  const direction = new THREE.Vector3().subVectors(b, a);
  const length = direction.length();
  const geometry = new THREE.CylinderGeometry(radius, radius, length, options.segments ?? 7, 1, options.openEnded ?? false);
  const object = new THREE.Mesh(geometry, materials[name]);
  object.position.copy(a).add(b).multiplyScalar(0.5);
  object.quaternion.setFromUnitVectors(Y_AXIS, direction.normalize());
  object.castShadow = options.cast ?? true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function torus(parent, materials, name, radius, tube, x, y, z, options = {}) {
  const geometry = new THREE.TorusGeometry(radius, tube, options.radialSegments ?? 8, options.tubularSegments ?? 64, options.arc ?? TAU);
  const object = makeMesh(
    parent,
    geometry,
    materials[name],
    [x, y, z],
    options.rotation ?? [-Math.PI / 2, 0, 0],
    { cast: options.cast ?? false },
  );
  return object;
}

function ringFloor(parent, materials, name, inner, outer, y, options = {}) {
  const geometry = new THREE.RingGeometry(
    inner,
    outer,
    options.segments ?? 96,
    1,
    options.thetaStart ?? 0,
    options.thetaLength ?? TAU,
  );
  return makeMesh(
    parent,
    geometry,
    materials[name],
    [0, y, 0],
    [-Math.PI / 2, 0, options.rotation ?? 0],
    { cast: false, receive: true },
  );
}

function boltRing(parent, materials, y, radius, count, options = {}) {
  const boltRadius = options.boltRadius ?? 0.34;
  const boltHeight = options.boltHeight ?? 0.46;
  const geometry = new THREE.CylinderGeometry(boltRadius, boltRadius * 1.07, boltHeight, 6);
  const material = materials[options.material ?? 'steel'];
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  const dummy = new THREE.Object3D();
  const outward = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const angle = (options.angleOffset ?? 0) + (i / count) * TAU;
    dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    if (options.vertical) {
      dummy.quaternion.identity();
    } else {
      outward.set(Math.cos(angle), 0, Math.sin(angle)).normalize();
      dummy.quaternion.setFromUnitVectors(Y_AXIS, outward);
    }
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return count;
}

function hazardBand(parent, materials, radius, y, height, segments = 64) {
  return makeMesh(
    parent,
    new THREE.CylinderGeometry(radius, radius, height, segments, 1, true),
    materials.hazard,
    [0, y, 0],
    [0, 0, 0],
    { cast: false },
  );
}

function addLadder(parent, materials, fromY, toY, x, z, rotation = 0) {
  const group = new THREE.Group();
  group.position.set(x, fromY, z);
  group.rotation.y = rotation;
  const height = toY - fromY;
  const railNames = [-0.52, 0.52];
  for (const railX of railNames) {
    beam(group, materials, 'steel', [railX, 0, 0], [railX, height, 0], 0.09, { cast: false });
  }
  const rungGeometry = new THREE.CylinderGeometry(0.07, 0.07, 1.08, 5);
  const rungCount = Math.max(2, Math.floor(height / 1.4));
  const rungs = new THREE.InstancedMesh(rungGeometry, materials.steel, rungCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < rungCount; i++) {
    dummy.position.set(0, ((i + 0.5) / rungCount) * height, 0);
    dummy.rotation.z = Math.PI / 2;
    dummy.updateMatrix();
    rungs.setMatrixAt(i, dummy.matrix);
  }
  rungs.instanceMatrix.needsUpdate = true;
  group.add(rungs);
  parent.add(group);
  return group;
}

function addCatwalk(parent, materials, radius, y, options = {}) {
  const width = options.width ?? 3.8;
  const arc = options.arc ?? TAU * 0.86;
  const start = options.start ?? 0.18;
  ringFloor(parent, materials, 'grate', radius - width / 2, radius + width / 2, y, {
    thetaStart: start,
    thetaLength: arc,
    segments: 84,
  });
  for (const side of [-1, 1]) {
    const railRadius = radius + side * (width / 2 - 0.05);
    torus(parent, materials, 'steel', railRadius, 0.1, 0, y + 1.55, 0, {
      arc,
      rotation: [-Math.PI / 2, 0, start],
      tubularSegments: 80,
    });
    torus(parent, materials, 'steel', railRadius, 0.075, 0, y + 0.82, 0, {
      arc,
      rotation: [-Math.PI / 2, 0, start],
      tubularSegments: 80,
    });
  }
  const posts = 34;
  const postGeometry = new THREE.CylinderGeometry(0.075, 0.075, 1.55, 5);
  const instanced = new THREE.InstancedMesh(postGeometry, materials.steel, posts * 2);
  const dummy = new THREE.Object3D();
  let n = 0;
  for (let i = 0; i < posts; i++) {
    const angle = start + (i / (posts - 1)) * arc;
    for (const side of [-1, 1]) {
      const rr = radius + side * (width / 2 - 0.05);
      dummy.position.set(Math.cos(angle) * rr, y + 0.78, Math.sin(angle) * rr);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      instanced.setMatrixAt(n++, dummy.matrix);
    }
  }
  instanced.instanceMatrix.needsUpdate = true;
  parent.add(instanced);
  // Diagonal kick braces under the deck.
  for (let i = 0; i < 14; i++) {
    const angle = start + (i / 13) * arc;
    const inner = radius - width / 2;
    const outer = radius + width / 2;
    beam(
      parent,
      materials,
      'steel',
      [Math.cos(angle) * inner, y - 2.2, Math.sin(angle) * inner],
      [Math.cos(angle) * outer, y - 0.1, Math.sin(angle) * outer],
      0.11,
      { cast: false },
    );
  }
}

function lathe(parent, materials, name, points, segments, options = {}) {
  const profile = points.map(([r, y]) => new THREE.Vector2(r, y));
  const object = new THREE.Mesh(
    new THREE.LatheGeometry(profile, segments),
    options.material ?? materials[name],
  );
  object.castShadow = options.cast ?? true;
  object.receiveShadow = true;
  object.material.side = options.side ?? THREE.FrontSide;
  parent.add(object);
  return object;
}

function buildFoundation(group, materials) {
  let bolts = 0;
  // Layered base pad: broad enough to sell the 11 km scale of the facility.
  cylinder(group, materials, 'terrainFar', 84, 88, 2.8, 0, 1.4, 0, { segments: 80, cast: true });
  cylinder(group, materials, 'shellDark', 71, 74, 2.6, 0, 3.9, 0, { segments: 80, cast: true });
  cylinder(group, materials, 'shell', 55, 58, 3.6, 0, 7.1, 0, { segments: 80, cast: true });
  torus(group, materials, 'steel', 75.2, 0.45, 0, 5.4, 0, { cast: true });
  torus(group, materials, 'steel', 56.4, 0.34, 0, 9.0, 0);

  // Anchor blocks and warning band around the perimeter.
  hazardBand(group, materials, 83.8, 1.4, 1.55, 80);
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * TAU;
    const radius = 66.8;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const anchor = box(group, materials, 'shellDark', 10.5, 2.5, 4.6, x, 4.9, z, [0, -angle, 0]);
    anchor.castShadow = true;
    box(group, materials, 'steel', 7.2, 0.5, 3.2, x, 6.45, z, [0, -angle, 0]);
    box(group, materials, 'glowHot', 2.2, 0.18, 0.45, x, 6.75, z, [0, -angle, 0]);
    bolts += boltRing(group, materials, 6.15, radius - 3, 8, {
      angleOffset: angle,
      boltRadius: 0.28,
      vertical: true,
      material: 'steel',
    });
  }

  // Radial deck ribs, vents and small equipment plinths.
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * TAU + 0.07;
    const inner = 47;
    const outer = 63;
    box(
      group,
      materials,
      'steel',
      1.1,
      0.26,
      outer - inner,
      Math.cos(angle) * ((inner + outer) / 2),
      8.95,
      Math.sin(angle) * ((inner + outer) / 2),
      [0, -angle + Math.PI / 2, 0],
    );
  }
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * TAU + 0.18;
    const radius = 51;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    box(group, materials, 'darkSteel', 8.4, 0.4, 4.1, x, 9.2, z, [0, -angle, 0]);
    for (let j = -3; j <= 3; j++) {
      box(group, materials, 'steel', 0.22, 0.3, 3.5, x + Math.cos(angle) * 0.1 + Math.cos(angle + Math.PI / 2) * j, 9.48, z + Math.sin(angle) * 0.1 + Math.sin(angle + Math.PI / 2) * j, [0, -angle, 0]);
    }
  }

  // Ops bunker tucked against the front-east edge.
  const bunker = new THREE.Group();
  bunker.position.set(45, 10.2, 30);
  bunker.rotation.y = -0.72;
  group.add(bunker);
  box(bunker, materials, 'shellDark', 20, 7.4, 12, 0, 3.7, 0, [0, 0, 0], true);
  box(bunker, materials, 'shellMid', 21, 1.1, 13, 0, 7.5, 0);
  box(bunker, materials, 'glow', 16, 0.72, 0.25, 0, 4.8, 6.35);
  for (let i = -2; i <= 2; i++) {
    box(bunker, materials, 'darkSteel', 2.2, 0.24, 0.4, i * 3.1, 4.8, 6.53);
  }
  box(bunker, materials, 'hazard', 5.4, 1.4, 0.22, -5.8, 2.1, 6.1);
  cylinder(bunker, materials, 'steel', 0.18, 0.18, 8.6, 7.6, 12.4, 0, { segments: 8, cast: false });
  box(bunker, materials, 'glowHot', 0.65, 0.65, 0.65, 7.6, 16.8, 0, [0, 0.7, 0]);

  // Outer scale structures: rail, bollards and floodlight bases.
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * TAU;
    const radius = 75;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    cylinder(group, materials, 'steel', 0.38, 0.5, 5.8, x, 4.9, z, { segments: 7, cast: true });
    cylinder(group, materials, 'glowWhite', 0.72, 0.72, 0.3, x, 7.75, z, { segments: 12 });
    boltRing(group, materials, 2.9, radius, 4, {
      angleOffset: angle,
      boltRadius: 0.24,
      vertical: true,
      material: 'steel',
    });
  }

  // A large stencilled identification plate, generated as a canvas texture.
  const plate = makeMesh(
    group,
    new THREE.PlaneGeometry(30, 7.5),
    materials.sign,
    [15, 8.2, 72.7],
    [-0.06, 0, 0],
    { receive: false },
  );
  plate.renderOrder = 1;
  boltRing(group, materials, 7.2, 74.6, 18, { boltRadius: 0.22, vertical: true, material: 'steel' });

  return bolts;
}

function buildThrustFrame(group, materials) {
  let bolts = 0;
  const levels = [
    { y: 8.6, radius: 42 },
    { y: 21, radius: 37 },
    { y: 38, radius: 30 },
    { y: 51, radius: 25.5 },
  ];
  const legs = 12;
  const positions = [];
  for (let i = 0; i < legs; i++) {
    const angle = (i / legs) * TAU;
    const nodes = levels.map((level) => {
      const twist = Math.sin(level.y * 0.13) * 0.018;
      return [
        Math.cos(angle + twist) * level.radius,
        level.y,
        Math.sin(angle + twist) * level.radius,
      ];
    });
    positions.push(nodes);
    for (let l = 0; l < nodes.length - 1; l++) {
      beam(group, materials, 'shellDark', nodes[l], nodes[l + 1], 1.28, { segments: 8, cast: true });
      beam(
        group,
        materials,
        'steel',
        [nodes[l][0] * 0.97, nodes[l][1], nodes[l][2] * 0.97],
        [nodes[l + 1][0] * 0.97, nodes[l + 1][1], nodes[l + 1][2] * 0.97],
        0.24,
        { segments: 5 },
      );
      // Side gusset beams.
      const tangent = angle + Math.PI / 2;
      const spread = 2.2;
      const a = [nodes[l][0] + Math.cos(tangent) * spread, nodes[l][1], nodes[l][2] + Math.sin(tangent) * spread];
      const b = [nodes[l + 1][0] + Math.cos(tangent) * spread, nodes[l + 1][1], nodes[l + 1][2] + Math.sin(tangent) * spread];
      beam(group, materials, 'shellMid', a, b, 0.42, { segments: 6, cast: true });
    }
    // Vibration damper and foot shoe.
    const top = nodes[1];
    box(group, materials, 'copper', 3.4, 3.5, 3.4, top[0], top[1] + 1.6, top[2], [0, -angle, 0], true);
    cylinder(group, materials, 'steel', 1.95, 1.95, 1.2, top[0], top[1] - 2.1, top[2], {
      segments: 10,
      cast: true,
    });
    bolts += boltRing(group, materials, top[1] - 1.55, top[0] === 0 && top[2] === 0 ? 0 : Math.hypot(top[0], top[2]), 6, {
      angleOffset: angle,
      boltRadius: 0.22,
      material: 'steel',
    });
  }
  for (let i = 0; i < legs; i++) {
    const next = (i + 1) % legs;
    for (let l = 0; l < levels.length - 1; l++) {
      const a = levels[l];
      const b = levels[l + 1];
      if (l % 2 === 0) {
        beam(
          group,
          materials,
          'steel',
          [positions[i][l][0], a.y, positions[i][l][2]],
          [positions[next][l + 1][0], b.y, positions[next][l + 1][2]],
          0.24,
          { segments: 5 },
        );
      }
      beam(
        group,
        materials,
        'shellMid',
        [positions[i][l][0], a.y + 0.35, positions[i][l][2]],
        [positions[next][l][0], a.y + 0.35, positions[next][l][2]],
        0.3,
        { segments: 5 },
      );
    }
  }
  for (const level of levels) {
    torus(group, materials, 'steel', level.radius + 0.45, 0.32, 0, level.y, 0, { cast: true });
    bolts += boltRing(group, materials, level.y + 0.55, level.radius + 0.45, 20, {
      boltRadius: 0.24,
      vertical: true,
      material: 'steel',
    });
  }
  // Service ladders clipped to the frame.
  addLadder(group, materials, 10, 46, -28, 12, 0.35);
  addLadder(group, materials, 10, 46, 22, -18, -0.7);
  return bolts;
}

function buildTanks(group, materials) {
  let bolts = 0;
  const tanks = [
    { x: -52, y: 24, z: 35, r: 14.5, az: -0.65 },
    { x: -63, y: 20, z: -21, r: 11.5, az: 0.4 },
    { x: 48, y: 21, z: -51, r: 12.5, az: -1.3 },
  ];
  for (const tank of tanks) {
    const vessel = new THREE.Group();
    vessel.position.set(tank.x, tank.y, tank.z);
    vessel.rotation.y = tank.az;
    group.add(vessel);
    const sphere = makeMesh(
      vessel,
      new THREE.SphereGeometry(tank.r, 42, 26),
      materials.shellLight,
      [0, 0, 0],
      [0, 0, 0],
      { cast: true },
    );
    sphere.geometry.computeVertexNormals();
    // Equatorial and meridian stiffening ribs.
    torus(vessel, materials, 'steel', tank.r * 0.995, 0.34, 0, 0, 0, { cast: true });
    for (let m = 0; m < 3; m++) {
      const meridian = makeMesh(
        vessel,
        new THREE.TorusGeometry(tank.r * 0.992, 0.15, 5, 64),
        materials.steel,
        [0, 0, 0],
        [0, (m / 3) * Math.PI, 0],
        { cast: false },
      );
      meridian.geometry.rotateX(0.01);
    }
    for (const yy of [-0.58, 0.62]) {
      const latitudeRadius = Math.sqrt(Math.max(0, tank.r * tank.r - (tank.r * yy) ** 2));
      torus(vessel, materials, 'steel', latitudeRadius * 0.995, 0.2, 0, tank.r * yy, 0);
    }
    // Equatorial walkway and valve block.
    const walk = new THREE.Group();
    walk.rotation.x = -Math.PI / 2;
    vessel.add(walk);
    const platform = makeMesh(
      walk,
      new THREE.RingGeometry(tank.r * 0.96, tank.r + 2.8, 72, 1, 0.1, Math.PI * 0.72),
      materials.grate,
      [0, 0, 0],
      [0, 0, 0],
      { receive: true },
    );
    platform.position.y = 0.01;
    torus(vessel, materials, 'steel', tank.r + 2.75, 0.08, 0, 0.3, 0, {
      arc: Math.PI * 0.72,
      rotation: [0, 0.1, 0],
    });
    const skirt = cylinder(vessel, materials, 'shellDark', tank.r * 0.48, tank.r * 0.72, 7.2, 0, -tank.r - 3.6, 0, {
      segments: 32,
      openEnded: true,
      cast: true,
    });
    skirt.castShadow = true;
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * TAU + 0.4;
      beam(
        vessel,
        materials,
        'steel',
        [Math.cos(angle) * (tank.r + 1.6), -tank.r - 0.4, Math.sin(angle) * (tank.r + 1.6)],
        [Math.cos(angle) * (tank.r + 2.7), -tank.y + 0.45, Math.sin(angle) * (tank.r + 2.7)],
        0.22,
      );
      bolts += 6;
    }
    cylinder(vessel, materials, 'copper', tank.r * 0.24, tank.r * 0.32, 2.8, 0, -tank.r - 1.4, 0, {
      segments: 14,
      cast: true,
    });
    bolts += boltRing(vessel, materials, tank.r * 0.54, Math.hypot(tank.r * 0.72, 0) * 0.79, 16, {
      angleOffset: 0.2,
      boltRadius: 0.22,
      vertical: true,
      material: 'steel',
    });
    // Access ladder and a small inspection rail.
    addLadder(vessel, materials, -tank.r + 1, tank.r + 2.2, tank.r + 2.9, 0.7, -Math.PI / 2);
    // A pair of status lamps makes the tanks read as live pressure vessels.
    for (let i = 0; i < 2; i++) {
      box(vessel, materials, i === 0 ? 'glow' : 'glowHot', 0.7, 0.25, 0.16, -tank.r * 0.5 + i * 1.4, tank.r * 0.2, tank.r * 0.88);
    }
    // Tank legs with individual anchor bolts.
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * TAU;
      beam(
        vessel,
        materials,
        'shellDark',
        [Math.cos(angle) * tank.r * 0.58, -tank.r * 0.42, Math.sin(angle) * tank.r * 0.58],
        [Math.cos(angle) * tank.r * 0.8, -tank.y + 2.2, Math.sin(angle) * tank.r * 0.8],
        0.34,
      );
      box(vessel, materials, 'steel', 2.2, 0.55, 2.2, Math.cos(angle) * tank.r * 0.8, -tank.y + 2.0, Math.sin(angle) * tank.r * 0.8);
      bolts += boltRing(
        vessel,
        materials,
        -tank.y + 2.32,
        Math.hypot(Math.cos(angle) * tank.r * 0.8, Math.sin(angle) * tank.r * 0.8) + 0.6,
        4,
        { angleOffset: angle, boltRadius: 0.18, vertical: true, material: 'steel' },
      );
    }
  }
  return bolts;
}

function buildTurbopumps(group, materials) {
  let bolts = 0;
  const pumps = 6;
  for (let i = 0; i < pumps; i++) {
    const angle = (i / pumps) * TAU + Math.PI / 6;
    const radius = 34.5;
    const pump = new THREE.Group();
    pump.position.set(Math.cos(angle) * radius, 20.5, Math.sin(angle) * radius);
    pump.rotation.y = -angle;
    group.add(pump);
    cylinder(pump, materials, 'shellDark', 4.8, 5.5, 11.5, 0, 0, 0, { segments: 28, cast: true });
    torus(pump, materials, 'steel', 5.4, 0.55, 0, 3.1, 0, { cast: true });
    torus(pump, materials, 'steel', 5.6, 0.38, 0, -2.1, 0);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(4.9, 28, 12, 0, TAU, 0, Math.PI / 2),
      materials.shellMid,
    );
    dome.position.y = 5.75;
    dome.castShadow = true;
    dome.receiveShadow = true;
    pump.add(dome);
    cylinder(pump, materials, 'copper', 1.4, 2.2, 2.2, 0, 8.6, 0, { segments: 16, cast: true });
    // Volute and delivery nozzle.
    torus(pump, materials, 'copper', 5.6, 1.5, 0, -2.3, 0, { arc: Math.PI * 1.55, rotation: [-Math.PI / 2, 0, 0.2] });
    cylinder(pump, materials, 'pipe', 1.75, 1.75, 4.4, 6.2, -2.3, 0, {
      segments: 16,
      rotation: [0, 0, Math.PI / 2],
      cast: true,
    });
    torus(pump, materials, 'steel', 2.1, 0.34, 8.2, -2.3, 0, { rotation: [0, Math.PI / 2, 0] });
    // Cooling coil and sensor pack.
    for (let c = 0; c < 4; c++) {
      torus(pump, materials, 'copper', 5.6, 0.16, 0, -0.8 + c * 0.9, 0);
    }
    box(pump, materials, 'shellMid', 3.5, 2.6, 1.2, 0, -3.8, 5.85, [0, 0, 0], true);
    box(pump, materials, 'glow', 1.2, 0.19, 0.22, 0, -3.2, 6.48);
    box(pump, materials, 'glowHot', 0.28, 0.28, 0.2, 1.05, -4.35, 6.47);
    for (let c = 0; c < 3; c++) {
      const bend = new THREE.CatmullRomCurve3([
        new THREE.Vector3(2.2, -1.2 + c * 0.42, 5.8),
        new THREE.Vector3(5.4 + c * 0.35, -0.9 + c * 0.4, 6.5),
        new THREE.Vector3(6.6 + c * 0.2, 2.2 + c * 1.2, 6.1),
      ]);
      makeMesh(pump, new THREE.TubeGeometry(bend, 18, 0.17, 6, false), materials.rubber, [0, 0, 0], [0, 0, 0], { cast: false });
    }
    bolts += boltRing(pump, materials, -4.9, 4.7, 14, { boltRadius: 0.23, vertical: true, material: 'steel' });
    bolts += boltRing(pump, materials, 5.3, 4.9, 16, { boltRadius: 0.21, material: 'steel' });
  }
  return bolts;
}

function buildPipes(group, materials) {
  let bolts = 0;
  const count = 6;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * TAU + Math.PI / 6;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(36, 18, 0),
      new THREE.Vector3(44, 29, 0),
      new THREE.Vector3(46, 45, 0),
      new THREE.Vector3(40, 61, 0),
      new THREE.Vector3(30, 74, 0),
      new THREE.Vector3(23.2, 82.2, 0),
    ]);
    curve.arcLengthDivisions = 80;
    const pipe = new THREE.Group();
    pipe.rotation.y = -angle;
    group.add(pipe);
    makeMesh(
      pipe,
      new THREE.TubeGeometry(curve, 72, 1.52, 10, false),
      materials.pipe,
      [0, 0, 0],
      [0, 0, 0],
      { cast: true },
    );
    // Insulation collars and bolted flanges follow the pipe tangent.
    for (const t of [0.1, 0.22, 0.34, 0.46, 0.58, 0.7, 0.81, 0.92]) {
      const p = curve.getPoint(t);
      const tangent = curve.getTangent(t).normalize();
      const collar = makeMesh(
        pipe,
        new THREE.TorusGeometry(1.72, 0.22, 6, 20),
        materials.lagging,
        [p.x, p.y, p.z],
        [0, 0, 0],
        { cast: false },
      );
      collar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
    }
    for (const t of [0, 1]) {
      const p = curve.getPoint(t);
      const tangent = curve.getTangent(t).normalize();
      const flange = makeMesh(
        pipe,
        new THREE.CylinderGeometry(2.35, 2.35, 0.65, 18),
        materials.steel,
        [p.x, p.y, p.z],
        [0, 0, 0],
        { cast: true },
      );
      flange.quaternion.setFromUnitVectors(Y_AXIS, tangent);
      for (let b = 0; b < 6; b++) {
        const bAngle = (b / 6) * TAU;
        const lateral = new THREE.Vector3(Math.cos(bAngle), 0, Math.sin(bAngle)).applyAxisAngle(Y_AXIS, -angle);
        const bolt = makeMesh(
          pipe,
          new THREE.CylinderGeometry(0.23, 0.23, 0.7, 6),
          materials.steel,
          [p.x + lateral.x * 1.9, p.y + lateral.y * 1.9, p.z + lateral.z * 1.9],
          [0, 0, 0],
          { cast: false },
        );
        bolt.quaternion.copy(flange.quaternion);
        bolts++;
      }
    }
    // A simple saddle brace keeps the pipe visually attached to the frame.
    const braceAt = curve.getPoint(0.52);
    const braceAngle = angle;
    beam(
      pipe,
      materials,
      'steel',
      [braceAt.x * 0.8, braceAt.y, braceAt.z * 0.8],
      [braceAt.x - Math.cos(braceAngle) * 1.5, braceAt.y, braceAt.z - Math.sin(braceAngle) * 1.5],
      0.2,
      { segments: 5 },
    );
    // Hand-valve wheel near the injector end.
    const valveAt = curve.getPoint(0.87);
    torus(pipe, materials, 'steel', 1.35, 0.14, valveAt.x, valveAt.y + 2.1, valveAt.z, {
      rotation: [0, -angle, Math.PI / 2],
    });
  }
  // Distribution ring at the intake side.
  torus(group, materials, 'copper', 25, 1.25, 0, 82.2, 0, { cast: true });
  bolts += boltRing(group, materials, 82.35, 26.4, 24, {
    boltRadius: 0.2,
    material: 'steel',
  });
  return bolts;
}

function buildChamber(group, materials) {
  let bolts = 0;
  lathe(
    group,
    materials,
    'shell',
    [
      [19.2, 40],
      [23.5, 42.5],
      [26.5, 47],
      [26.8, 52],
      [25.2, 59],
      [22.8, 67],
      [19.2, 74],
      [17.2, 79],
    ],
    72,
    { cast: true, side: THREE.DoubleSide },
  );
  // Ribs follow the tapered pressure shell.
  const ribLevels = [
    [19.8, 41],
    [24.2, 44],
    [26.9, 50],
    [26, 57],
    [24, 63],
    [21, 70],
    [17.7, 77],
  ];
  const ribs = 18;
  for (let i = 0; i < ribs; i++) {
    const angle = (i / ribs) * TAU;
    const points = ribLevels.map(([r, y]) => new THREE.Vector3(Math.cos(angle) * (r + 0.55), y, Math.sin(angle) * (r + 0.55)));
    const curve = new THREE.CatmullRomCurve3(points);
    makeMesh(group, new THREE.TubeGeometry(curve, 28, 0.48, 6, false), materials.shellMid, [0, 0, 0], [0, 0, 0], {
      cast: true,
    });
  }
  for (const [r, y] of [[26.4, 47], [26.9, 52], [23.7, 65], [17.5, 78]]) {
    torus(group, materials, 'steel', r + 0.2, 0.34, 0, y, 0, { cast: true });
    bolts += boltRing(group, materials, y + 0.35, r + 0.2, 24, { boltRadius: 0.22, vertical: true, material: 'steel' });
  }
  hazardBand(group, materials, 26.5, 44.5, 1.2, 72);
  // Observation ports reveal the confined plasma without cutting the shell.
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * TAU + 0.16;
    const radius = 23.8;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const frame = box(group, materials, 'darkSteel', 2.2, 6.1, 0.8, x, 60.5, z, [0, -angle, 0]);
    frame.castShadow = true;
    box(group, materials, 'glow', 1.25, 4.75, 0.3, x + Math.cos(angle) * 0.2, 60.5, z + Math.sin(angle) * 0.2, [0, -angle, 0]);
    box(group, materials, 'steel', 2.75, 0.45, 0.9, x, 63.6, z, [0, -angle, 0]);
    box(group, materials, 'steel', 2.75, 0.45, 0.9, x, 57.4, z, [0, -angle, 0]);
  }
  // Radial sensor fins and external actuator houses.
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * TAU + 0.6;
    const radius = 27.8;
    box(group, materials, 'shellMid', 5.8, 3.1, 1.7, Math.cos(angle) * radius, 69, Math.sin(angle) * radius, [0.17, -angle, 0], true);
    box(group, materials, 'glowHot', 1.2, 0.34, 0.16, Math.cos(angle) * (radius + 1.3), 70.1, Math.sin(angle) * (radius + 1.3), [0, -angle, 0]);
  }
  // Heavy lower gimbal collar and upper pressure flange.
  torus(group, materials, 'chrome', 20.1, 0.75, 0, 41.5, 0, { cast: true });
  torus(group, materials, 'steel', 18, 0.62, 0, 79.2, 0, { cast: true });
  bolts += boltRing(group, materials, 79.5, 18, 28, { boltRadius: 0.24, vertical: true, material: 'steel' });
  return bolts;
}

function buildInjector(group, materials) {
  let bolts = 0;
  cylinder(group, materials, 'darkSteel', 22.5, 21.5, 3.1, 0, 80.4, 0, { segments: 64, cast: true });
  cylinder(group, materials, 'shell', 18.2, 21.8, 4.2, 0, 84.1, 0, { segments: 64, cast: true });
  torus(group, materials, 'copper', 22.4, 1.15, 0, 82.5, 0, { cast: true });
  torus(group, materials, 'chrome', 17.6, 0.48, 0, 86.4, 0, { cast: true });
  bolts += boltRing(group, materials, 79.2, 21.2, 32, { boltRadius: 0.23, material: 'steel' });
  bolts += boltRing(group, materials, 86.4, 17.4, 30, { boltRadius: 0.2, material: 'steel' });
  // The ring of magnet nozzles is the visual focal point before the bell.
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * TAU;
    const radius = 14.4;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const nozzle = new THREE.Group();
    nozzle.position.set(x, 87.1, z);
    nozzle.rotation.y = -angle;
    group.add(nozzle);
    cylinder(nozzle, materials, 'chrome', 0.9, 1.28, 2.6, 0, 0.6, 0, { segments: 12, cast: true });
    torus(nozzle, materials, 'glow', 1.1, 0.19, 0, 1.93, 0, { tubularSegments: 18 });
    cylinder(nozzle, materials, 'shellDark', 1.65, 1.65, 0.6, 0, -0.8, 0, { segments: 12, cast: true });
    // Radial feed arms.
    if (i % 2 === 0) {
      box(group, materials, 'shellMid', 9.5, 1.4, 1.45, Math.cos(angle) * 20, 83.0, Math.sin(angle) * 20, [0, -angle, 0], true);
      box(group, materials, 'glow', 2.2, 0.18, 0.3, Math.cos(angle) * (20 + 2.2), 83.73, Math.sin(angle) * (20 + 2.2), [0, -angle, 0]);
    }
  }
  torus(group, materials, 'glow', 15.2, 0.28, 0, 86.0, 0, { cast: false });
  torus(group, materials, 'glow', 21.0, 0.18, 0, 81.5, 0, { cast: false });
  // Manifold junction boxes and a central inspection core.
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * TAU + Math.PI / 6;
    const radius = 20.2;
    cylinder(group, materials, 'shellDark', 2.1, 2.4, 4.4, Math.cos(angle) * radius, 84.4, Math.sin(angle) * radius, {
      segments: 16,
      cast: true,
    });
    bolts += boltRing(group, materials, 86.7, radius, 6, {
      angleOffset: angle,
      boltRadius: 0.17,
      vertical: true,
      material: 'steel',
    });
  }
  return bolts;
}

function buildNozzle(group, materials) {
  let bolts = 0;
  const bellProfile = [
    [14.8, 88],
    [16.2, 93],
    [18.4, 100],
    [21.4, 109],
    [25.1, 119],
    [29.3, 129],
    [33.4, 139],
    [36.7, 147],
    [38.2, 151],
  ];
  lathe(group, materials, 'shell', bellProfile, 96, { cast: true, side: THREE.DoubleSide });
  // Dark inner wall makes the top opening readable from above.
  const inner = new THREE.Mesh(
    new THREE.LatheGeometry(
      bellProfile.map(([r, y]) => new THREE.Vector2(r * 0.82, y + 0.3)),
      96,
    ),
    new THREE.MeshStandardMaterial({
      color: '#071015',
      metalness: 0.72,
      roughness: 0.38,
      side: THREE.BackSide,
      envMapIntensity: 0.8,
    }),
  );
  inner.castShadow = true;
  group.add(inner);
  torus(group, materials, 'chrome', 38.2, 0.7, 0, 151, 0, { cast: true });
  torus(group, materials, 'steel', 14.9, 0.6, 0, 88.6, 0, { cast: true });
  bolts += boltRing(group, materials, 151.2, 37.9, 48, { boltRadius: 0.24, vertical: true, material: 'steel' });
  bolts += boltRing(group, materials, 88.7, 15.0, 32, { boltRadius: 0.21, material: 'steel' });

  // Cooling ribs trace the bell as thin bronze lines.
  const sampleBell = (r) => {
    const t = THREE.MathUtils.clamp((r - 88) / (151 - 88), 0, 1);
    return 14.8 + 23.4 * Math.pow(t, 0.78);
  };
  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * TAU;
    const points = [];
    for (let k = 0; k <= 8; k++) {
      const y = 90 + (k / 8) * 60;
      const r = sampleBell(y) + 0.55;
      points.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
    }
    makeMesh(
      group,
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points),
        28,
        i % 6 === 0 ? 0.3 : i % 3 === 0 ? 0.2 : 0.13,
        5,
        false,
      ),
      i % 6 === 0 ? materials.darkSteel : i % 3 === 0 ? materials.steel : materials.copper,
      [0, 0, 0],
      [0, 0, 0],
      { cast: false },
    );
  }
  for (const y of [94, 103, 113, 124, 136, 146]) {
    const r = sampleBell(y) + 0.38;
    torus(group, materials, 'steel', r, 0.23, 0, y, 0, { tubularSegments: 96 });
    torus(group, materials, 'darkSteel', r + 0.3, 0.075, 0, y + 0.72, 0, { tubularSegments: 96 });
  }
  // High-contrast throat band: one of the few places where colour is used as
  // an assembly warning rather than as an emissive accent.
  hazardBand(group, materials, 16.55, 91.2, 1.35, 72);
  // Magnetic vector coil housings, evenly placed around the bell.
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * TAU;
    const y = 116;
    const r = sampleBell(y) + 2.8;
    const pod = new THREE.Group();
    pod.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    pod.rotation.y = -angle;
    group.add(pod);
    box(pod, materials, 'shellDark', 5.4, 2.2, 2.2, 0, 0, 0, [0, 0, 0], true);
    box(pod, materials, 'glow', 2.4, 0.2, 0.22, 0, 0, 1.15);
    box(pod, materials, 'steel', 1.1, 2.9, 1.4, 2.3, 0, 0.2);
    bolts += 4;
  }
  // Twelve slender stabilizer fins near the lip.
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * TAU + 0.1;
    const y = 140;
    const r = sampleBell(y) + 2.7;
    const fin = box(
      group,
      materials,
      'shellMid',
      1.1,
      12.5,
      5.2,
      Math.cos(angle) * r,
      y,
      Math.sin(angle) * r,
      [0.1, -angle, 0],
      true,
    );
    fin.scale.set(1, 1, 1);
    bolts += 3;
  }
  // Radial service hatches expose the individual fastener pattern when the
  // camera moves in close. The six hex heads on each hatch are deliberately
  // oversized relative to the cooling ribs so the scale survives inspection.
  for (const angle of [0.9, 3.28]) {
    const hatch = new THREE.Group();
    const hy = 119;
    const hr = sampleBell(hy) + 0.2;
    hatch.position.set(Math.cos(angle) * hr, hy, Math.sin(angle) * hr);
    hatch.rotation.y = Math.PI / 2 - angle;
    group.add(hatch);
    box(hatch, materials, 'shellDark', 6.8, 8.2, 0.5, 0, 0, 0, [0, 0, 0], true);
    box(hatch, materials, 'shellMid', 5.8, 7.1, 0.2, 0, 0, 0.38, [0, 0, 0]);
    box(hatch, materials, 'steel', 4.7, 0.28, 0.15, 0, 1.1, 0.56);
    box(hatch, materials, 'glowHot', 0.8, 0.16, 0.1, 2.4, -3.1, 0.61);
    for (const bx of [-2.65, 2.65]) {
      for (const by of [-3.15, 0, 3.15]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.4, 6), materials.steel);
        bolt.position.set(bx, by, 0.56);
        bolt.rotation.x = Math.PI / 2;
        bolt.castShadow = false;
        hatch.add(bolt);
        bolts++;
      }
    }
  }
  // A pair of riveted circumferential seams ties the hatches to the bell.
  bolts += boltRing(group, materials, 104, sampleBell(104) + 0.62, 40, {
    boltRadius: 0.19,
    material: 'steel',
  });
  bolts += boltRing(group, materials, 132, sampleBell(132) + 0.65, 40, {
    boltRadius: 0.19,
    material: 'steel',
  });
  // A ring of blue-white throat glow, visible in the bell mouth.
  torus(group, materials, 'glow', 18.8, 0.75, 0, 147.2, 0, { cast: false });
  torus(group, materials, 'glowHot', 24.3, 0.26, 0, 131.3, 0, { cast: false });
  // RCS-style sensor blades on one side of the upper flange.
  for (let i = 0; i < 3; i++) {
    const angle = 0.41 + i * 0.11;
    const r = sampleBell(129) + 4.2;
    beam(group, materials, 'steel', [Math.cos(angle) * r, 129, Math.sin(angle) * r], [Math.cos(angle) * (r + 4), 136, Math.sin(angle) * (r + 4)], 0.22, { segments: 5 });
    box(group, materials, 'glowHot', 0.45, 0.45, 0.45, Math.cos(angle) * (r + 4.4), 136, Math.sin(angle) * (r + 4.4));
  }
  // Serial plate wraps the upper bell like an inspection cover.
  const plate = makeMesh(
    group,
    new THREE.PlaneGeometry(9.5, 2.4),
    materials.sign,
    [0, 123, sampleBell(123) + 2.16],
    [0.22, 0, 0],
    { receive: false },
  );
  boltRing(group, materials, 119.5, sampleBell(119.5) + 1.4, 10, { boltRadius: 0.17, material: 'steel', angleOffset: 0.2 });
  return bolts;
}

function buildGantry(group, materials) {
  let bolts = 0;
  const towers = 4;
  for (let t = 0; t < towers; t++) {
    const angle = (t / towers) * TAU + Math.PI / 4;
    const radius = 49;
    const tower = new THREE.Group();
    tower.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    tower.rotation.y = -angle;
    group.add(tower);
    const corners = [
      [-1.8, -1.8],
      [1.8, -1.8],
      [-1.8, 1.8],
      [1.8, 1.8],
    ];
    for (const [cx, cz] of corners) {
      beam(tower, materials, 'shellMid', [cx, 8, cz], [cx, 139, cz], 0.44, { segments: 6, cast: true });
      bolts += 2;
    }
    for (let level = 0; level < 14; level++) {
      const y0 = 9 + level * 9.3;
      const y1 = Math.min(y0 + 9.3, 139);
      for (const [cx, cz] of corners) {
        beam(tower, materials, 'steel', [cx, y0, cz], [cx, y1, cz], 0.065, { segments: 4, cast: false });
      }
      beam(tower, materials, 'steel', [-1.8, y0, -1.8], [1.8, y0, -1.8], 0.16, { segments: 4 });
      beam(tower, materials, 'steel', [-1.8, y0, -1.8], [-1.8, y0, 1.8], 0.16, { segments: 4 });
      beam(tower, materials, 'steel', [1.8, y0, -1.8], [1.8, y0, 1.8], 0.16, { segments: 4 });
      beam(tower, materials, 'steel', [-1.8, y0, 1.8], [1.8, y0, 1.8], 0.16, { segments: 4 });
      if (level % 2 === 0) {
        beam(tower, materials, 'steel', [-1.8, y0, -1.8], [1.8, y1, -1.8], 0.075, { segments: 4 });
        beam(tower, materials, 'steel', [1.8, y0, 1.8], [-1.8, y1, 1.8], 0.075, { segments: 4 });
      }
    }
    // Small lift core and warning beacon.
    cylinder(tower, materials, 'shellDark', 0.95, 1.15, 128, 0, 72, 0, { segments: 12, cast: true });
    for (let j = 0; j < 8; j++) {
      torus(tower, materials, 'steel', 1.17, 0.12, 0, 15 + j * 15.5, 0);
    }
    box(tower, materials, 'glow', 1.0, 0.24, 0.3, 0, 132, 1.1);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 8), materials.glowHot);
    beacon.position.set(0, 140.4, 0);
    tower.add(beacon);
    torus(tower, materials, 'steel', 1.05, 0.14, 0, 139.4, 0);
    addLadder(tower, materials, 10, 136, -2.55, 0, 0);
    bolts += boltRing(tower, materials, 138.8, 2.4, 8, { boltRadius: 0.18, vertical: true, material: 'steel' });
  }
  addCatwalk(group, materials, 38.4, 62.5, { width: 3.2, arc: Math.PI * 1.6, start: 0.55 });
  addCatwalk(group, materials, 40.3, 101, { width: 3.4, arc: Math.PI * 1.63, start: 0.12 });
  addCatwalk(group, materials, 43.1, 134.5, { width: 3.1, arc: Math.PI * 1.55, start: 0.47 });
  // Four bridged crosswalks from towers to the catwalks.
  for (let t = 0; t < towers; t++) {
    const angle = (t / towers) * TAU + Math.PI / 4;
    const inner = 38.6;
    const outer = 47;
    box(
      group,
      materials,
      'grate',
      3.0,
      0.22,
      outer - inner,
      Math.cos(angle) * ((inner + outer) / 2),
      62.5,
      Math.sin(angle) * ((inner + outer) / 2),
      [0, -angle + Math.PI / 2, 0],
    );
    torus(group, materials, 'steel', 47.5, 0.11, 0, 102.2, 0, { arc: 0.28, rotation: [-Math.PI / 2, 0, angle - 0.14] });
  }
  // Exterior light mast heads.
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * TAU + 0.2;
    const radius = 52;
    box(group, materials, 'glowWhite', 1.7, 0.3, 0.4, Math.cos(angle) * radius, 120, Math.sin(angle) * radius, [0, -angle, 0]);
  }
  return bolts;
}

/**
 * The engine is detailed down to thousands of small parts, but a rigid assembly
 * does not need one draw call per screw and brace. Bake every static mesh of a
 * part into material batches; instanced fasteners stay instanced. This turns a
 * readable, high-detail model into a render that remains smooth on integrated
 * GPUs without reducing the visible geometry.
 */
function batchPartGeometry(part) {
  part.group.updateMatrixWorld(true);
  const inversePart = new THREE.Matrix4().copy(part.group.matrixWorld).invert();
  const meshes = [];
  part.group.traverse((object) => {
    if (object.isMesh && !object.isInstancedMesh) meshes.push(object);
  });
  const batches = new Map();
  for (const mesh of meshes) {
    const sourceMaterial = mesh.material;
    if (Array.isArray(sourceMaterial)) continue;
    const geometry = mesh.geometry;
    const attributes = Object.keys(geometry.attributes).sort().join(',') + (geometry.index ? '|indexed' : '|plain');
    const key = [
      sourceMaterial.uuid,
      mesh.castShadow ? 1 : 0,
      mesh.receiveShadow ? 1 : 0,
      mesh.renderOrder,
      attributes,
    ].join('|');
    let batch = batches.get(key);
    if (!batch) {
      batch = {
        material: sourceMaterial,
        castShadow: mesh.castShadow,
        receiveShadow: mesh.receiveShadow,
        renderOrder: mesh.renderOrder,
        geometries: [],
      };
      batches.set(key, batch);
    }
    const localMatrix = new THREE.Matrix4().multiplyMatrices(inversePart, mesh.matrixWorld);
    const baked = geometry.clone();
    baked.applyMatrix4(localMatrix);
    batch.geometries.push(baked);
  }
  // Detach the original meshes only after traversal is complete.
  for (const mesh of meshes) mesh.parent?.remove(mesh);
  for (const batch of batches.values()) {
    const merged = mergeGeometries(batch.geometries, false);
    if (!merged) continue;
    const object = new THREE.Mesh(merged, batch.material);
    object.castShadow = batch.castShadow;
    object.receiveShadow = batch.receiveShadow;
    object.renderOrder = batch.renderOrder;
    object.userData.partId = part.id;
    part.group.add(object);
  }
  // Keep empty transform groups: a few instanced fastener sets still live
  // inside them and retain their original placement.
  return batches.size;
}

export function buildEngine(materials) {
  const root = new THREE.Group();
  root.name = 'planetary-engine';
  const builders = {
    nozzle: buildNozzle,
    injector: buildInjector,
    chamber: buildChamber,
    frame: buildThrustFrame,
    pumps: buildTurbopumps,
    tanks: buildTanks,
    pipes: buildPipes,
    gantry: buildGantry,
    foundation: buildFoundation,
  };
  const parts = PART_DEFS.map((def) => {
    const group = new THREE.Group();
    group.name = `part-${def.id}`;
    group.userData.partId = def.id;
    const bolts = builders[def.id](group, materials);
    group.traverse((object) => {
      if (object.isMesh) {
        object.userData.partId = def.id;
        object.frustumCulled = true;
      }
    });
    root.add(group);
    const part = {
      ...def,
      group,
      anchorLocal: new THREE.Vector3(...def.anchor),
      explodeOffset: new THREE.Vector3(...def.offset),
      exploded: 0,
      target: 0,
      velocity: 0,
      bolts,
    };
    part.batches = batchPartGeometry(part);
    return part;
  });
  const bolts = parts.reduce((sum, part) => sum + part.bolts, 0);
  let meshes = 0;
  let drawBatches = 0;
  root.traverse((object) => {
    if (!object.isMesh) return;
    meshes++;
    if (!object.isInstancedMesh) drawBatches++;
  });
  const bounds = new THREE.Box3();
  for (const part of parts) bounds.expandByObject(part.group);
  return {
    root,
    parts,
    byId: Object.fromEntries(parts.map((part) => [part.id, part])),
    stats: {
      bolts,
      components: parts.length,
      height: '11,000 m',
      diameter: '1,600 m',
      meshes,
      drawBatches,
    },
    bounds,
  };
}

export function getPartWorldAnchor(part, target = new THREE.Vector3()) {
  return target.copy(part.anchorLocal).applyMatrix4(part.group.matrixWorld);
}
