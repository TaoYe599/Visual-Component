import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * 石油炼化全流程 · 程序化厂区模型。
 * 单位：米（1 world unit = 1 m），Y 向上。地坪 x ∈ [-290,290]，z ∈ [-180,240]。
 * 布点依据 design/site-plan.svg（总平面效果图）。
 *
 * 每个可点击单元 = UNITS 注册表一项：工艺知识（详情/参数/反应式）与几何一起定义。
 * 拆解动画：mesh.userData.ex = [dx,dy,dz]（拆解位移向量），main.js 按单元插值。
 */

const V3 = THREE.Vector3;
const TAU = Math.PI * 2;

/* ================================================================== */
/* 几何助手                                                             */
/* ================================================================== */

function geo(geom, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  if (x || y || z) geom.translate(x, y, z);
  if (rx) geom.rotateX(rx);
  if (ry) geom.rotateY(ry);
  if (rz) geom.rotateZ(rz);
  return geom;
}
function m(geom, mat, opt = {}) {
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set(opt.x || 0, opt.y || 0, opt.z || 0);
  if (opt.rx) mesh.rotation.x = opt.rx;
  if (opt.ry) mesh.rotation.y = opt.ry;
  if (opt.rz) mesh.rotation.z = opt.rz;
  if (opt.ex) mesh.userData.ex = opt.ex;
  if (opt.cast !== false) mesh.castShadow = true;
  if (opt.recv) mesh.receiveShadow = true;
  return mesh;
}
const cyl = (rt, rb, h, seg = 24, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const sph = (r, seg = 24, phiMax = Math.PI / 2) => new THREE.SphereGeometry(r, seg, Math.max(6, seg / 2), 0, TAU, 0, phiMax);
const tor = (r, t, seg = 24) => new THREE.TorusGeometry(r, t, 10, seg);
function merge(list) {
  const out = mergeGeometries(list.filter(Boolean), false);
  for (const g of list) if (g !== out) g.dispose?.();
  return out;
}

/** 立管栏杆 + 走台板（合并几何，省 draw call） */
function platformRing(r, w, mat, { railH = 1.05, seg = 28 } = {}) {
  const parts = [];
  parts.push(geo(new THREE.RingGeometry(r - w / 2, r + w / 2, seg), 0, 0, 0, -Math.PI / 2));
  const n = Math.max(12, Math.round(seg * 0.8));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const px = Math.cos(a) * (r + w / 2 - 0.15), pz = Math.sin(a) * (r + w / 2 - 0.15);
    parts.push(geo(cyl(0.045, 0.045, railH, 5), px, railH / 2, pz));
  }
  parts.push(geo(tor(r + w / 2 - 0.15, 0.05, seg), 0, railH, 0, -Math.PI / 2));
  return m(merge(parts), mat);
}
/** 直梯（两根导轨 + 踏步，合并） */
function ladder(h, mat, { x = 0, z = 0, ry = 0, width = 0.5 } = {}) {
  const parts = [];
  for (const s of [-1, 1]) parts.push(geo(box(0.06, h, 0.06), (s * width) / 2, h / 2, 0));
  const rungs = Math.max(3, Math.round(h / 0.42));
  for (let i = 1; i < rungs; i++) parts.push(geo(cyl(0.03, 0.03, width, 6), 0, (i / rungs) * h, 0, 0, 0, Math.PI / 2));
  const g = m(merge(parts), mat);
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  return g;
}
/** 立式容器：筒体 + 上下封头 + 裙座 */
function vessel(mats, { r, h, y = 0, seg = 28, mat = 'towerPaint' }) {
  const g = new THREE.Group();
  g.add(m(geo(cyl(r, r, h, seg)), mats[mat], { y: y + h / 2 }));
  g.add(m(geo(sph(r, seg)), mats[mat], { y: y + h }));
  g.add(m(geo(cyl(r * 0.92, r, 2.4, seg, true)), mats.structure, { y: y + 1.2 }));
  return g;
}
/** 接管凸台 */
function nozzle(mats, r, len, opt = {}) {
  const g = new THREE.Group();
  g.add(m(geo(cyl(r, r, len, 12)), mats.pipeSteel, { y: len / 2 }));
  g.add(m(geo(cyl(r * 1.35, r * 1.35, 0.24, 12)), mats.pipeSteel, { y: len - 0.1 }));
  g.position.set(opt.x || 0, opt.y || 0, opt.z || 0);
  if (opt.rx) g.rotation.x = opt.rx;
  if (opt.ry) g.rotation.y = opt.ry;
  if (opt.rz) g.rotation.z = opt.rz;
  return g;
}
/** 卧式容器（封头 + 鞍座） */
function drum(mats, { r, len, y, seg = 24, mat = 'steel' }) {
  const g = new THREE.Group();
  g.add(m(geo(cyl(r, r, len, seg)), mats[mat], { y, rz: Math.PI / 2 }));
  g.add(m(geo(sph(r, seg)), mats[mat], { x: len / 2, y }));
  g.add(m(geo(sph(r, seg)), mats[mat], { x: -len / 2, y }));
  for (const s of [-1, 1]) g.add(m(geo(box(r * 0.9, y, 0.5)), mats.concrete, { x: s * len * 0.3, y: y / 2 }));
  return g;
}
/** 管道折线（合并为单 mesh）：pts 为 [x,y,z] 数组，straight 直角走管 */
function pipeRunGeo(pts, r) {
  const parts = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1, z1] = pts[i], [x2, y2, z2] = pts[i + 1];
    const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.01) continue;
    const g = cyl(r, r, len, 12);
    const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), new V3(dx / len, dy / len, dz / len));
    g.applyQuaternion(q);
    g.translate((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    parts.push(g);
    if (i > 0) parts.push(geo(sph(r * 1.12, 10), x1, y1, z1));
  }
  return merge(parts);
}

/* ================================================================== */
/* 装置区（清单分组 + 标注）                                            */
/* ================================================================== */

export const ZONES = [
  { id: 'crude', index: '01', cn: '原油储运区', en: 'CRUDE STORAGE', anchor: [-225, 26, -55],
    detail: '原油进厂后先在浮顶罐中储存沉降，切除明水与部分泥杂。外浮顶罐的浮盘随液面升降，几乎消除气相空间，大幅降低大呼吸蒸发损耗——这是轻质油品储存的通用做法。',
    metrics: [['单罐容积', '5×10⁴ m³'], ['罐尺寸', 'Ø60 × 21.8 m'], ['型式', '外浮顶 · 双盘浮顶'], ['储存温度', '45–55 °C']] },
  { id: 'desalt', index: '02', cn: '预处理区', en: 'DESALTING', anchor: [-140, 16, -95],
    detail: '电脱盐是炼厂第一道工序：注水将盐溶解，加破乳剂破乳，再经 1.0–1.5 kV/cm 强电场使乳化水滴聚结沉降。脱盐脱水保护后续换热器和蒸馏塔免于结垢与氯离子腐蚀。',
    metrics: [['注水量', '4–8 %'], ['操作温度', '120–140 °C'], ['电场强度', '1.0–1.5 kV/cm'], ['脱后指标', '盐<3 mg/L · 水<0.3 %']] },
  { id: 'dist', index: '03', cn: '常减压蒸馏', en: 'CDU / VDU', anchor: [-42, 52, -100],
    detail: '蒸馏是炼厂的"龙头"：原油加热汽化后按沸点差在塔内逐层冷凝切分。常压塔切出石脑油、煤油、柴油；常压塔底重油经减压炉进减压塔，在残压 3–5 kPa 下深拔出减压蜡油（VGO）作裂化原料，渣油去焦化。',
    metrics: [['常压塔', 'Ø6.8 × 44 m · 48 层'], ['减压塔', 'Ø8.6 × 30 m · 填料'], ['减压残压', '3–5 kPa'], ['总拔出率', '~60 % (对原油)']] },
  { id: 'fcc', index: '04', cn: '催化裂化 FCC', en: 'CATALYTIC CRACKING', anchor: [85, 46, -76],
    detail: '重质蜡油在分子筛催化剂上裂化为轻质油品——汽油调合池最大的组分来源。反应器与再生器组成"两器"循环：催化剂积碳后在再生器烧焦恢复活性，几秒内完成一轮反应-再生。',
    metrics: [['反应温度', '490–530 °C'], ['再生温度', '650–720 °C'], ['剂油比', '5–8'], ['汽油产率', '45–50 %']] },
  { id: 'hydro', index: '05', cn: '加氢精制', en: 'HYDROTREATING', anchor: [-220, 30, 67],
    detail: '直馏柴油在 Ni-Mo 硫化态催化剂上与氢气反应，脱除硫、氮、烯烃。这是满足国VI 硫含量 <10 ppm 的关键工序；氢气来自重整副产与 PSA 提纯。',
    metrics: [['反应温度', '320–400 °C'], ['氢分压', '6–10 MPa'], ['催化剂', 'Ni-Mo / Co-Mo 硫化态'], ['产品硫', '<10 ppm']] },
  { id: 'reform', index: '06', cn: '催化重整', en: 'CATALYTIC REFORMING', anchor: [210, 22, -84],
    detail: '石脑油在 Pt-Re 双金属催化剂上脱氢芳构化、异构化，把低辛烷值原料变成 RON>100 的高辛烷值汽油组分，同时副产大量氢气供养全厂加氢装置。',
    metrics: [['反应温度', '490–525 °C'], ['压力', '0.35–0.7 MPa'], ['催化剂', 'Pt-Re 0.3 % 双金属'], ['产氢', '3–4 wt%']] },
  { id: 'coking', index: '07', cn: '延迟焦化', en: 'DELAYED COKING', anchor: [84, 32, 65],
    detail: '减压渣油的热加工：加热炉只加热不反应（"延迟"），结焦被推迟到焦炭塔内进行。裂化气与馏分油回收，缩合物成为石油焦。两塔轮换 24 h 周期生焦、除焦。',
    metrics: [['加热炉出口', '495–505 °C'], ['焦炭塔', 'Ø8 × 26 m × 2'], ['周期', '24 h 生焦/除焦'], ['产品', '石油焦 + 馏分油']] },
  { id: 'sru', index: '08', cn: '硫回收 Claus', en: 'SULFUR RECOVERY', anchor: [228, 20, 62],
    detail: '各装置脱硫产生的酸性气（H₂S）经 Claus 工艺回收为硫磺：燃烧 1/3 的 H₂S 生成 SO₂，再与剩余 H₂S 按 2:1 在氧化铝催化段反应生成单质硫。尾气加氢后总回收率 >99.9%。',
    metrics: [['燃烧温度', '~1100 °C'], ['催化段', '220–350 °C · Al₂O₃'], ['H₂S:SO₂', '2 : 1'], ['回收率', '94–97 %（+SCOT）']] },
  { id: 'blend', index: '09', cn: '调和与罐区', en: 'BLENDING & PRODUCTS', anchor: [-190, 22, 210],
    detail: '汽油 = 重整油 + FCC 汽油 + 轻石脑油等按辛烷值在线调和；柴油 = 直馏 + 加氢精制 + 焦化柴油按十六烷值调和。成品执行国VI 标准，经装车台出厂。',
    metrics: [['汽油', 'RON 92/95/98'], ['柴油十六烷值', '≥51'], ['硫', '<10 ppm'], ['装车鹤管', '×6 · 油气回收']] },
  { id: 'util', index: '10', cn: '公用工程', en: 'UTILITIES', anchor: [255, 66, -154],
    detail: '管廊输送蒸汽/燃料气/氮气/氢气，控制室集中 DCS 操作全厂，火炬是安全泄放的最后一道屏障——非正常工况排放的烃类在此完全燃烧后高空排放。',
    metrics: [['火炬高度', '60 m'], ['控制', 'DCS 集中操作'], ['管廊', '蒸汽/燃料气/氮气/氢气'], ['循环水场', '机械通风冷却塔']] },
];

/* ================================================================== */
/* 单元坐标（与 site-plan.svg 对应）                                    */
/* ================================================================== */

export const POS = {
  t101: [-225, -88], t102: [-225, -20], p101: [-185, -55],
  c101: [-140, -95], e101: [-150, -122], v101: [-118, -122],
  f101: [-85, -108], c201: [-42, -100], e201: [-3, -116], v201: [-3, -96],
  f102: [-5, -57], c202: [-62, -35],
  f301: [30, -110], r301: [62, -76], r302: [108, -76], stk301: [150, -76],
  k301: [137, -102], c303: [66, -7], c304: [109, -7], e301: [66, -45],
  f401: [-204, 67], r401: [-245, 67], v401: [-179, 58], v402: [-179, 78],
  k401: [-212, 96], e401: [-155, 58],
  r501: [180, -84], f501: [197, -84], r502: [211, -84], f502: [228, -84],
  r503: [242, -84], f503: [259, -84], v501: [205, -35], c501: [240, -35],
  f601: [140, 95], c601: [65, 65], c602: [103, 65], pit601: [84, 95],
  f801: [196, 60], r801: [228, 60], r802: [258, 60], v801: [230, 100],
  t701: [-255, 210], t702: [-210, 210], t703: [-165, 210], t704: [-120, 210],
  v701: [-72, 203], load701: [-38, 212],
  flare: [255, -154], control: [53, -151], substation: [98, -151],
  cooling: [141, -151], air: [173, -151],
};

/* ================================================================== */
/* 单元注册表（知识内容 + 构建）                                        */
/* ================================================================== */

function buildTank(mats, { r = 30, h = 21, bands = 3, roofY = 0.72 } = {}) {
  const g = new THREE.Group();
  const ringH = h / bands;
  for (let i = 0; i < bands; i++) {
    g.add(m(geo(cyl(r, r, ringH, 40, true)), mats.tankWhite, {
      y: ringH * (i + 0.5), ex: [0, h * (0.55 + i * 0.5), 0],
    }));
  }
  // 浮顶（随液位升降，内部件）
  const roof = new THREE.Group();
  roof.add(m(geo(cyl(r - 0.3, r - 0.3, 0.8, 40)), mats.steel, { y: 0.4 }));
  for (let i = 0; i < 3; i++) roof.add(m(geo(tor(r - 3 - i * 8, 0.28, 36)), mats.steel, { y: 0.85 }));
  g.add(roof);
  // 风圈 + 梯子 + 罐顶栏杆
  g.add(m(geo(tor(r + 0.4, 0.35, 40)), mats.structure, { y: h * 0.82, ex: [r + 6, h * 0.4, 0] }));
  g.add(platformRing(r + 0.5, 1.0, mats.structure, { railH: 1.1, seg: 36 }));
  g.children[g.children.length - 1].position.y = h + 0.4;
  g.children[g.children.length - 1].userData.ex = [0, 6, 0];
  const lad = ladder(h + 3, mats.structure, { x: r + 1.2, ry: Math.PI / 2 });
  lad.userData.ex = [10, 2, 0];
  g.add(lad);
  g.userData.roof = roof;
  g.userData.roofBase = h * roofY;
  return g;
}

function buildFurnace(mats, { w = 12, d = 10, h = 15, stackH = 26, burners = 4, tubes = 6 } = {}) {
  const g = new THREE.Group();
  const exOut = (sx, sz) => [sx * (w / 2 + 7), 1.5, sz * (d / 2 + 6)];
  // 四面炉墙（拆解外移）+ 顶
  g.add(m(geo(box(w, h, 0.6)), mats.furnaceShell, { z: -d / 2, y: h / 2 + 1, ex: [0, 4, -10] }));
  g.add(m(geo(box(w, h, 0.6)), mats.furnaceShell, { z: d / 2, y: h / 2 + 1, ex: [0, 4, 10] }));
  g.add(m(geo(box(0.6, h, d)), mats.furnaceShell, { x: -w / 2, y: h / 2 + 1, ex: [-10, 4, 0] }));
  g.add(m(geo(box(0.6, h, d)), mats.furnaceShell, { x: w / 2, y: h / 2 + 1, ex: [10, 4, 0] }));
  g.add(m(geo(box(w, 3, d)), mats.furnaceRust, { y: h + 1.5, ex: [0, 14, 0] }));
  // 炉管排（辐射室受热面）
  if (tubes > 0) {
    const tubeParts = [];
    for (let i = 0; i < tubes; i++) {
      const x = -w / 2 + 2.4 + (i * (w - 4.8)) / Math.max(1, tubes - 1);
      tubeParts.push(geo(cyl(0.22, 0.22, h - 4, 10), x, h / 2, -d / 2 + 2));
    }
    g.add(m(merge(tubeParts), mats.tubeAlloy, { y: 0 }));
  }
  // 火嘴（火焰锥，运行时调 emissive）
  const flames = [];
  for (let i = 0; i < burners; i++) {
    const x = -w / 2 + 3 + (i * (w - 6)) / Math.max(1, burners - 1);
    const fm = mats.ember.clone();
    const cone = m(geo(cyl(0.12, 0.85, 3.2, 10)), fm, { x, y: 2.6, z: d / 2 - 2.4 });
    g.add(cone);
    flames.push(fm);
  }
  // 对流段 + 烟囱 + 观火孔
  g.add(m(geo(box(w * 0.8, 5, d * 0.55)), mats.furnaceRust, { y: h + 6.5, ex: [0, 16, 0] }));
  if (stackH > 0) {
    const stack = new THREE.Group();
    stack.add(m(geo(cyl(1.4, 1.9, stackH, 18)), mats.steel, { y: stackH / 2 }));
    stack.add(m(geo(tor(1.6, 0.14, 16)), mats.structureDark, { y: stackH * 0.6 }));
    stack.position.set(0, h + 8, 0);
    stack.userData.ex = [0, 22, 0];
    g.add(stack);
  }
  const peep = m(geo(cyl(0.5, 0.5, 0.3, 10)), mats.ember, { x: w / 2 + 0.2, y: 4, z: d / 2 - 3, rx: Math.PI / 2 });
  g.add(peep);
  g.userData.flameMats = flames;
  return g;
}

function buildColumn(mats, { r, h, trays = 10, plat = 3, feedY = 0.55, seg = 28 }) {
  const g = new THREE.Group();
  // 塔体分段（拆解拉开露出塔盘）
  const segs = 4;
  for (let i = 0; i < segs; i++) {
    const y0 = (i * h) / segs, sh = h / segs;
    const lift = i === 0 ? 0 : (i * h) / 5.2 + 4;
    g.add(m(geo(cyl(r, r, sh, seg, true)), mats.towerPaint, { y: y0 + sh / 2, ex: [0, lift, 0] }));
    // 封头只在最上段
    if (i === segs - 1) g.add(m(geo(sph(r, seg)), mats.towerPaint, { y: h, ex: [0, ((segs - 1) * h) / 5.2 + 4, 0] }));
  }
  // 塔盘（内部，平时被筒体遮挡）
  const trayParts = [];
  for (let i = 1; i < trays; i++) trayParts.push(geo(cyl(r - 0.12, r - 0.12, 0.16, seg), 0, (i / trays) * h, 0));
  g.add(m(merge(trayParts), mats.catalystBed));
  // 平台 + 管嘴 + 接管
  for (let i = 0; i < plat; i++) {
    const p = platformRing(r + 0.6, 1.0, mats.structure, { seg: 24 });
    p.position.y = h * (0.22 + (i * 0.76) / (plat - 1 || 1));
    p.userData.ex = [0, 3, 0];
    g.add(p);
  }
  const feed = nozzle(mats, 0.5, 3.2, { y: h * feedY, ry: -Math.PI / 2 });
  feed.position.x = -r;
  g.add(feed);
  const top = nozzle(mats, 0.4, 2.6, { y: h + 1.4 });
  g.add(top);
  g.userData.height = h;
  return g;
}

function buildCyclone(mats, r = 1.4, h = 7) {
  const g = new THREE.Group();
  g.add(m(geo(cyl(r, r, h * 0.55, 16)), mats.steel, { y: h * 0.72 }));
  g.add(m(geo(cyl(r * 0.35, r, h * 0.45, 16)), mats.steel, { y: h * 0.22 }));
  g.add(m(geo(cyl(r * 0.5, r * 0.5, 1.2, 10)), mats.steel, { y: h * 1.32 }));
  return g;
}

/* ---------------- 各单元构建器 ---------------- */

const B = {
  tank(mats) { return buildTank(mats); },
  pump(mats) {
    const g = new THREE.Group();
    g.add(m(geo(box(6, 0.8, 3)), mats.concrete, { y: 0.4 }));
    g.add(m(geo(cyl(1.1, 1.1, 3.4, 18)), mats.paintRed, { x: -1.6, y: 2.4, rz: Math.PI / 2, ex: [-6, 2, 0] }));
    g.add(m(geo(box(1.4, 1.6, 1.6)), mats.buildingDark, { x: 1.6, y: 2.2, ex: [6, 2, 0] }));
    g.add(m(geo(cyl(0.8, 0.8, 1.2, 14)), mats.steel, { x: 0.4, y: 2.2, rz: Math.PI / 2, ex: [0, 3, 0] }));
    g.add(m(geo(cyl(0.28, 0.28, 2.2, 10)), mats.pipeSteel, { x: -3.4, y: 1.8, ex: [-4, 4, 0] }));
    return g;
  },
  desalter(mats) {
    const g = new THREE.Group();
    const len = 24, r = 2.2, y = 5.5;
    g.add(m(geo(cyl(r, r, len, 26)), mats.steel, { y, rz: Math.PI / 2 }));
    g.add(m(geo(sph(r, 26)), mats.steel, { x: len / 2, y }));
    g.add(m(geo(sph(r, 26)), mats.steel, { x: -len / 2, y }));
    for (const s of [-1, 1]) g.add(m(geo(box(2.6, y, 1.6)), mats.concrete, { x: s * len * 0.28, y: y / 2 }));
    // 上半壳掀开露出电极与油水分层
    const half = m(new THREE.CylinderGeometry(r + 0.1, r + 0.1, len * 0.9, 26, 1, true, 0, Math.PI), mats.steel, { y, rz: Math.PI / 2 });
    g.add(half);
    half.userData.ex = [0, 10, 0];
    // 电极板 ×2 层
    for (let i = 0; i < 2; i++) {
      const e = m(geo(box(len * 0.6, 0.18, r * 1.2)), mats.steel, { y: y + 0.8 - i * 1.2 });
      e.userData.ex = [0, 6 - i * 2, 0];
      g.add(e);
    }
    // 油水界面（示意分层，沿卧式罐轴向）
    const oil = m(geo(cyl(r - 0.15, r - 0.15, len * 0.85, 20)), new THREE.MeshStandardMaterial({ color: '#7a5a30', roughness: 0.4, transparent: true, opacity: 0.85 }), { y: y + 0.7, rz: Math.PI / 2 });
    const water = m(geo(cyl(r - 0.15, r - 0.15, len * 0.85, 20)), new THREE.MeshStandardMaterial({ color: '#3a5a6a', roughness: 0.3, transparent: true, opacity: 0.85 }), { y: y - 1.4, rz: Math.PI / 2 });
    g.add(oil, water);
    return g;
  },
  exchanger(mats) {
    const g = new THREE.Group();
    const len = 7, r = 0.8, y = 1.8;
    g.add(m(geo(cyl(r, r, len, 20)), mats.steel, { y, rz: Math.PI / 2 }));
    g.add(m(geo(cyl(r * 1.3, r * 1.3, 0.7, 16)), mats.steel, { x: len / 2 + 0.3, y, rz: Math.PI / 2 }));
    g.add(m(geo(cyl(r * 0.7, r * 0.7, len * 0.92, 14)), mats.tubeAlloy, { y, rz: Math.PI / 2, ex: [-(len / 2 + 3.5), 0, 0] }));
    for (const s of [-1, 1]) g.add(m(geo(box(1.4, y, 1.2)), mats.concrete, { x: s * len * 0.3, y: y / 2 }));
    return g;
  },
  exchangerRack(mats) {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const len = 8, r = 0.9, y = 1.8 + i * 3.4;
      g.add(m(geo(cyl(r, r, len, 20)), mats.steel, { y, rz: Math.PI / 2, ex: [0, i * 5, 0] }));
      g.add(m(geo(cyl(r * 1.32, r * 1.32, 0.8, 16)), mats.steel, { x: len / 2 + 0.4, y, rz: Math.PI / 2, ex: [len / 2 + 4, i * 5, 0] }));
      g.add(m(geo(cyl(r * 0.66, r * 0.66, len * 0.9, 14)), mats.tubeAlloy, { y, rz: Math.PI / 2, ex: [-(len / 2 + 4), i * 5, 0] }));
      if (i === 0) for (const s of [-1, 1]) g.add(m(geo(box(1.6, 1.8, 1.4)), mats.concrete, { x: s * len * 0.3, y: 0.9 }));
    }
    return g;
  },
  chemSkid(mats) {
    const g = new THREE.Group();
    g.add(m(geo(box(8, 0.5, 4)), mats.concrete, { y: 0.25 }));
    g.add(m(geo(cyl(0.9, 0.9, 2.6, 14)), mats.tankWhite, { x: -2.2, y: 1.8 }));
    g.add(m(geo(cyl(0.9, 0.9, 2.6, 14)), mats.tankWhite, { x: 0.6, y: 1.8 }));
    g.add(m(geo(box(1.6, 1.8, 1.4)), mats.buildingDark, { x: 2.8, y: 1.15 }));
    for (const t of g.children.slice(1)) t.userData.ex = [0, 4, 0];
    return g;
  },
  airCooler(mats) {
    const g = new THREE.Group();
    g.add(m(geo(box(14, 4.5, 6)), mats.structure, { y: 5.2, ex: [0, 8, 0] }));
    g.add(m(geo(box(13, 1.2, 5.4)), mats.tubeAlloy, { y: 8, ex: [0, 11, 0] }));
    for (const sx of [-1, 1]) {
      g.add(m(geo(cyl(2.2, 2.2, 0.6, 18)), mats.structureDark, { x: sx * 3.6, y: 9.2, ex: [0, 12, 0] }));
      for (let i = 0; i < 5; i++) {
        const blade = m(geo(box(3.9, 0.06, 0.7)), mats.steel, { x: sx * 3.6, y: 9.6 });
        blade.rotation.y = (i / 5) * TAU;
        g.add(blade);
      }
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(m(geo(box(0.5, 5.2, 0.5)), mats.structure, { x: sx * 6.6, y: 2.6, z: sz * 2.6 }));
    return g;
  },
  refluxDrum(mats) {
    const d = drum(mats, { r: 1.8, len: 9, y: 5 });
    d.children.forEach((c, i) => { if (i < 3) c.userData.ex = [0, i === 0 ? 8 : 8, 0]; });
    const g = new THREE.Group();
    g.add(d);
    g.add(m(geo(cyl(0.3, 0.3, 5, 10)), mats.structure, { x: 2.5, y: 2.5 }));
    return g;
  },
  ejector(mats) {
    const g = new THREE.Group();
    g.add(m(geo(box(9, 0.5, 4)), mats.concrete, { y: 0.25 }));
    for (let i = 0; i < 3; i++) {
      const s = m(geo(cyl(0.5, 1.1, 4.2, 14)), mats.steel, { x: -2.8 + i * 2.8, y: 2.4, ex: [0, 5 + i, 0] });
      g.add(s);
    }
    g.add(m(geo(box(6, 2.4, 2.6)), mats.buildingDark, { y: 1.45, ex: [0, 8, 0] }));
    return g;
  },
  furnace(mats, opt) { return buildFurnace(mats, opt); },
  column(mats, opt) { return buildColumn(mats, opt); },
  /** FCC 沉降器 + 提升管 */
  fccReactor(mats) {
    const g = new THREE.Group();
    const r = 4.2, h = 17, y = 22;
    // 提升管（从地面进沉降器底部）
    const riser = m(geo(cyl(0.8, 0.8, y + 2, 16)), mats.tubeAlloy, { x: 4, y: (y + 2) / 2 });
    g.add(riser);
    // 支柱（不随壳体拆解）
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(m(geo(cyl(0.4, 0.4, y, 10)), mats.structure, { x: dx * (r * 0.6), z: dz * (r * 0.6), y: y / 2 }));
    // 沉降器壳体（拆解整体上提）
    const shell = new THREE.Group();
    shell.add(m(geo(cyl(r, r, h, 28)), mats.towerPaint, { y: y + h / 2 }));
    shell.add(m(geo(sph(r, 28)), mats.towerPaint, { y: y + h }));
    shell.add(m(geo(cyl(r * 0.9, r, 4, 24, true)), mats.structure, { y: y - 2 }));
    shell.userData.ex = [0, 24, 0];
    g.add(shell);
    // 内部旋风分离器 ×2 + 汽提段
    for (const [dx, dz, ry] of [[-1.6, 0, 0.5], [1.6, 0.6, -0.6]]) {
      const cy = buildCyclone(mats, 1.3, 7);
      cy.position.set(dx, y + 5, dz);
      cy.rotation.y = ry;
      g.add(cy);
    }
    const strip = m(geo(cyl(r * 0.55, r * 0.55, 5, 18)), mats.catalystBed, { y: y - 2.5 });
    g.add(strip);
    // 待生斜管 → 再生器
    const spent = m(geo(cyl(1.0, 1.0, 44, 14)), mats.tubeAlloy, { x: 22, y: 20.5, rz: -1.528 });
    g.add(spent);
    return g;
  },
  /** FCC 再生器 */
  fccRegen(mats) {
    const g = new THREE.Group();
    const r = 6, h = 30;
    const shell = new THREE.Group();
    shell.add(m(geo(cyl(r, r, h, 34)), mats.steel, { y: h / 2 }));
    shell.add(m(geo(sph(r, 34)), mats.steel, { y: h }));
    shell.userData.ex = [0, 26, 0];
    g.add(shell);
    // 旋风 ×2（露出）
    for (const [dx, dz] of [[-2.4, -1], [2.4, 1]]) {
      const cy = buildCyclone(mats, 2.0, 10);
      cy.position.set(dx, h - 9, dz);
      g.add(cy);
    }
    // 主风分布板 + 窥孔（炽热橙光）
    const plate = m(geo(cyl(r * 0.92, r * 0.92, 0.4, 30)), mats.tubeAlloy, { y: 3.2 });
    plate.userData.ex = [0, 10, 0];
    g.add(plate);
    const glow = m(geo(cyl(r * 0.94, r * 0.94, 2.2, 30, true)), mats.ember.clone(), { y: h - 3 });
    g.add(glow);
    // 空气环管
    for (let i = 0; i < 2; i++) {
      const ring = m(geo(tor(r * 0.5 - i * 1.6, 0.3, 24)), mats.pipeSteel, { y: 1.6 + i * 0.8 });
      ring.rotation.x = Math.PI / 2;
      g.add(ring);
    }
    // 再生斜管到沉降器
    const regen = m(geo(cyl(1.1, 1.1, 14, 14)), mats.tubeAlloy, { x: -13, y: 15, rz: -0.45 });
    g.add(regen);
    g.userData.glowMat = glow.material;
    return g;
  },
  /** 烟气能量回收（三旋 + 烟囱） */
  flueStack(mats) {
    const g = new THREE.Group();
    g.add(m(geo(cyl(1.8, 1.8, 8, 16)), mats.steel, { y: 4 }));
    const st = new THREE.Group();
    st.add(m(geo(cyl(1.6, 2.2, 52, 18)), mats.steel, { y: 26 }));
    st.add(m(geo(tor(1.9, 0.14, 16)), mats.structureDark, { y: 34 }));
    st.userData.ex = [0, 16, 0];
    g.add(st);
    g.position.y = 0;
    return g;
  },
  blower(mats) {
    const g = new THREE.Group();
    g.add(m(geo(box(10, 0.6, 6)), mats.concrete, { y: 0.3 }));
    g.add(m(geo(cyl(2.2, 2.2, 3.4, 20)), mats.paintRed, { x: -2, y: 2.6, rz: Math.PI / 2, ex: [-5, 3, 0] }));
    g.add(m(geo(cyl(1.6, 1.6, 2.6, 16)), mats.steel, { x: 1.8, y: 2.4, ex: [5, 3, 0] }));
    g.add(m(geo(box(7, 2.6, 4)), mats.buildingDark, { y: 3.6, ex: [0, 8, 0] }));
    return g;
  },
  /** 加氢反应器（3 床层） */
  hydroReactor(mats) {
    const g = new THREE.Group();
    const r = 2, h = 24, seg = 26;
    const segs = 4;
    for (let i = 0; i < segs; i++) {
      const y0 = (i * h) / segs, sh = h / segs;
      const lift = i === 0 ? 0 : (i * h) / 4.5 + 3;
      g.add(m(geo(cyl(r, r, sh, seg, true)), mats.towerPaint, { y: y0 + sh / 2, ex: [0, lift, 0] }));
    }
    g.add(m(geo(sph(r, seg)), mats.towerPaint, { y: h, ex: [0, ((segs - 1) * h) / 4.5 + 3, 0] }));
    // 催化剂床 ×3 + 瓷球层（露出）
    const bedMats = [mats.catalyst, mats.catalystBed, mats.catalyst];
    for (let i = 0; i < 3; i++) {
      const bed = m(geo(cyl(r - 0.15, r - 0.15, 3.4, seg)), bedMats[i], { y: 5.5 + i * 5.6 });
      g.add(bed);
    }
    for (const y of [4.4, 9.2, 14.6, 19.2]) g.add(m(geo(cyl(r - 0.1, r - 0.1, 0.5, seg)), mats.ceramic, { y }));
    // 扇形分布器（内构件）
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      g.add(m(geo(box(0.16, h * 0.3, 0.7)), mats.steel, { x: Math.cos(a) * r * 0.72, z: Math.sin(a) * r * 0.72, y: 2.4, ry: -a }));
    }
    for (let i = 0; i < 3; i++) {
      const p = platformRing(r + 0.7, 0.9, mats.structure, { seg: 20 });
      p.position.y = 6 + i * 8;
      p.userData.ex = [0, 4, 0];
      g.add(p);
    }
    return g;
  },
  hpSeparator(mats) {
    const d = drum(mats, { r: 1.6, len: 11, y: 3.4 });
    const g = new THREE.Group();
    d.children.forEach((c, i) => { if (i < 3) c.userData.ex = [0, 7, 0]; });
    g.add(d);
    // 内部破沫网
    g.add(m(geo(cyl(1.3, 1.3, 0.5, 18)), mats.structureDark, { y: 3.4, rz: Math.PI / 2, ex: [0, 7, 0] }));
    return g;
  },
  compressor(mats) {
    const g = new THREE.Group();
    g.add(m(geo(box(11, 0.7, 5.5)), mats.concrete, { y: 0.35 }));
    g.add(m(geo(cyl(1.5, 1.5, 4.4, 20)), mats.paintRed, { x: -2.4, y: 2.8, rz: Math.PI / 2, ex: [-6, 3, 0] }));
    for (let i = 0; i < 3; i++) g.add(m(geo(cyl(0.55, 0.55, 1.4, 12)), mats.steel, { x: 1.2 + i * 1.1, y: 2.6, ex: [5, 3, 0] }));
    g.add(m(geo(box(9, 3.2, 4.6)), mats.structureDark, { y: 4.4, ex: [0, 9, 0] }));
    return g;
  },
  /** 重整径向反应器 */
  reformerReactor(mats) {
    const g = new THREE.Group();
    const r = 1.9, h = 11, seg = 24;
    const shell = new THREE.Group();
    shell.add(m(geo(cyl(r, r, h, seg, true)), mats.towerPaint, { y: h / 2 }));
    shell.add(m(geo(sph(r, seg)), mats.towerPaint, { y: h }));
    shell.userData.ex = [0, 12, 0];
    g.add(shell);
    // 中心管 + 扇形筒 + 环形催化剂床
    g.add(m(geo(cyl(0.4, 0.4, h * 0.85, 14)), mats.tubeAlloy, { y: h * 0.45, ex: [0, 20, 0] }));
    const bed = m(geo(cyl(r * 0.8, r * 0.8, h * 0.55, seg, true)), mats.catalyst, { y: h * 0.42 });
    g.add(bed);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      g.add(m(geo(box(0.14, h * 0.6, 0.55)), mats.steel, { x: Math.cos(a) * r * 0.28, z: Math.sin(a) * r * 0.28, y: h * 0.42, ry: -a }));
    }
    g.add(m(geo(cyl(r * 0.95, r * 0.95, 1.2, seg)), mats.concrete, { y: 0.6 }));
    return g;
  },
  reformFurnace(mats) {
    return buildFurnace(mats, { w: 7, d: 6, h: 9, stackH: 16, burners: 3, tubes: 4 });
  },
  /** 焦炭塔 */
  cokeDrum(mats) {
    const g = new THREE.Group();
    const r = 4, h = 24, seg = 28;
    for (let i = 0; i < 3; i++) {
      const y0 = (i * h) / 3, sh = h / 3;
      g.add(m(geo(cyl(r, r, sh, seg, true)), mats.steel, { y: y0 + sh / 2, ex: [0, i === 0 ? 0 : i * 7 + 3, 0] }));
    }
    g.add(m(geo(sph(r, seg)), mats.steel, { y: h, ex: [0, 17, 0] }));
    g.add(m(geo(sph(r * 0.99, seg, Math.PI / 2)), mats.steel, { y: 0.2, rx: Math.PI, ex: [0, -6, 0] }));
    // 内部焦层（拆解露出）
    g.add(m(geo(cyl(r - 0.2, r - 0.2, h * 0.5, seg)), mats.furnaceRust, { y: h * 0.3 }));
    for (let i = 0; i < 2; i++) {
      const p = platformRing(r + 0.6, 0.9, mats.structure, { seg: 22 });
      p.position.y = 8 + i * 9;
      p.userData.ex = [0, 4, 0];
      g.add(p);
    }
    const lad = ladder(h + 2, mats.structure, { x: r + 1.1, ry: Math.PI / 2 });
    lad.userData.ex = [9, 2, 0];
    g.add(lad);
    return g;
  },
  cokePit(mats) {
    const g = new THREE.Group();
    g.add(m(geo(box(16, 1.2, 10)), mats.concrete, { y: 0.6 }));
    g.add(m(geo(box(13, 1.4, 7.6)), mats.furnaceRust, { y: 1.4 }));
    g.add(m(geo(box(14, 3.5, 0.7)), mats.structure, { y: 2.4, z: -5.6 }));
    return g;
  },
  /** Claus 反应器（卧式） */
  clausReactor(mats) {
    const d = drum(mats, { r: 1.9, len: 12, y: 3.6, mat: 'steel' });
    const g = new THREE.Group();
    d.children.forEach((c, i) => { if (i < 3) c.userData.ex = [0, 7, 0]; });
    g.add(d);
    // 内部催化剂床
    g.add(m(geo(cyl(1.5, 1.5, 8, 18)), mats.catalystBed, { y: 3.1, rz: Math.PI / 2 }));
    return g;
  },
  sulfurPit(mats) {
    const g = new THREE.Group();
    g.add(m(geo(box(12, 1.0, 9)), mats.concrete, { y: 0.5 }));
    const pool = m(geo(box(10.5, 0.7, 7.6)), mats.sulfur, { y: 1.0 });
    g.add(pool);
    g.userData.sulfurMat = pool.material;
    g.add(m(geo(box(11.5, 2.2, 0.5)), mats.structure, { y: 2.0, z: -4.4 }));
    for (let i = 0; i < 3; i++) g.add(m(geo(cyl(0.7, 0.7, 1.6, 14)), mats.sulfur, { x: -3 + i * 3, y: 1.9, z: 2.6 }));
    return g;
  },
  /** 成品罐（内浮顶 · 拱顶） */
  productTank(mats, { r = 13, h = 14 } = {}) {
    const g = new THREE.Group();
    g.add(m(geo(cyl(r, r, h, 36)), mats.tankWhite, { y: h / 2, ex: [0, h * 0.8, 0] }));
    g.add(m(geo(sph(r, 36, 0.32)), mats.tankWhite, { y: h, ex: [0, h * 0.8 + 8, 0] }));
    // 浮顶内盘（拆解露出）
    const rf = m(geo(cyl(r - 0.4, r - 0.4, 0.5, 36)), mats.steel, { y: h * 0.6 });
    g.add(rf);
    g.add(platformRing(r, 0.8, mats.structure, { seg: 30 }));
    g.children[g.children.length - 1].position.y = h + 1.2;
    g.children[g.children.length - 1].userData.ex = [0, 5, 0];
    const lad = ladder(h + 2, mats.structure, { x: r + 1, ry: Math.PI / 2 });
    lad.userData.ex = [8, 2, 0];
    g.add(lad);
    return g;
  },
  blendSkid(mats) {
    const g = new THREE.Group();
    g.add(m(geo(box(10, 0.6, 4.5)), mats.concrete, { y: 0.3 }));
    g.add(m(geo(cyl(0.45, 0.45, 6.5, 14)), mats.steel, { y: 3.4, rz: Math.PI / 2, ex: [0, 4, 0] }));
    for (let i = 0; i < 4; i++) g.add(m(geo(cyl(0.3, 0.3, 1.2, 10)), mats.pipeSteel, { x: -3 + i * 2, y: 1.6, ex: [0, 3 + i, 0] }));
    g.add(m(geo(box(2.4, 2.2, 2)), mats.buildingDark, { x: 3.4, y: 1.7, ex: [4, 2, 0] }));
    return g;
  },
  loadingRack(mats) {
    const g = new THREE.Group();
    g.add(m(geo(box(26, 0.7, 7)), mats.concrete, { y: 0.35 }));
    // 悬臂棚
    g.add(m(geo(box(24, 0.5, 6)), mats.structure, { y: 8.2, ex: [0, 5, 0] }));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(m(geo(box(0.5, 8, 0.5)), mats.structure, { x: sx * 11, y: 4, z: sz * 2.6, ex: [0, 5, 0] }));
    // 鹤管 ×6
    for (let i = 0; i < 6; i++) {
      const x = -10 + i * 4;
      g.add(m(geo(cyl(0.18, 0.18, 3.4, 10)), mats.pipeSteel, { x, y: 7.2, ex: [0, 5, 0] }));
      const arm = m(geo(cyl(0.16, 0.16, 3.2, 10)), mats.pipeSteel, { x, y: 5.4, rz: 0.9, ex: [0, 5, 0] });
      g.add(arm);
    }
    // 一辆槽罐车（静态道具）
    const truck = new THREE.Group();
    truck.add(m(geo(box(9, 1.2, 2.6)), mats.buildingDark, { x: -1.5, y: 1.6 }));
    truck.add(m(geo(cyl(1.3, 1.3, 8, 16)), mats.tankWhite, { x: -2.5, y: 3.1, rz: Math.PI / 2 }));
    truck.add(m(geo(box(2.2, 2.2, 2.5)), mats.paintRed, { x: 3.6, y: 2.2 }));
    for (const [wx, wz] of [[-4.5, 1.3], [-4.5, -1.3], [3.8, 1.3], [3.8, -1.3]]) truck.add(m(geo(cyl(0.75, 0.75, 0.6, 14)), mats.structureDark, { x: wx, y: 0.75, z: wz, rx: Math.PI / 2 }));
    truck.position.set(6, 0, 0);
    g.add(truck);
    return g;
  },
  /** 火炬 */
  flare(mats) {
    const g = new THREE.Group();
    const H = 56;
    // 桁架塔（斜撑杆件合并）
    const parts = [];
    const steps = 14;
    const strut = (ax, ay, az, bx, by, bz, r) => {
      const dx = bx - ax, dy = by - ay, dz = bz - az;
      const len = Math.hypot(dx, dy, dz);
      const gg = cyl(r, r, len, 6);
      const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), new V3(dx / len, dy / len, dz / len));
      gg.applyQuaternion(q);
      gg.translate((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
      parts.push(gg);
    };
    for (let i = 0; i < steps; i++) {
      const y0 = (i * H) / steps, y1 = ((i + 1) * H) / steps;
      const w0 = 3.2 * (1 - (i / steps) * 0.55), w1 = 3.2 * (1 - ((i + 1) / steps) * 0.55);
      const c0 = [[-w0, -w0], [w0, -w0], [-w0, w0], [w0, w0]];
      const c1 = [[-w1, -w1], [w1, -w1], [-w1, w1], [w1, w1]];
      for (let k = 0; k < 4; k++) strut(c0[k][0], y0, c0[k][1], c1[k][0], y1, c1[k][1], 0.14);
      for (let k = 0; k < 4; k++) strut(c1[k][0], y1, c1[k][1], c1[(k + 1) % 4][0], y1, c1[(k + 1) % 4][1], 0.1);
      strut(c0[0][0], y0, c0[0][1], c1[1][0], y1, c1[1][1], 0.08);
      strut(c0[1][0], y0, c0[1][1], c1[2][0], y1, c1[2][1], 0.08);
    }
    g.add(m(merge(parts), mats.structure));
    // 筒体 + 火炬头
    g.add(m(geo(cyl(0.9, 1.1, 8, 14)), mats.steel, { y: H + 4, ex: [0, 10, 0] }));
    g.add(m(geo(cyl(1.5, 1.0, 2.4, 14)), mats.steel, { y: H + 9, ex: [0, 12, 0] }));
    // 长明灯 + 火焰锥（运行时驱动）
    const flameMat = mats.ember.clone();
    const flame = m(geo(cyl(0.6, 2.6, 9, 12)), flameMat, { y: H + 13 });
    flame.castShadow = false;
    g.add(flame);
    const flameMat2 = mats.ember.clone();
    flameMat2.color = new THREE.Color('#ffd23f');
    flameMat2.emissive = new THREE.Color('#ffae2a');
    const flame2 = m(geo(cyl(0.3, 1.5, 6, 10)), flameMat2, { y: H + 12 });
    flame2.castShadow = false;
    g.add(flame2);
    // 水封罐 + 密封桶
    g.add(m(geo(cyl(2.2, 2.2, 4, 18)), mats.tankWhite, { x: -7, y: 2 }));
    g.userData.flameMats = [flameMat, flameMat2];
    return g;
  },
  controlRoom(mats) {
    const g = new THREE.Group();
    g.add(m(geo(box(20, 5.5, 10)), mats.building, { y: 2.75 }));
    g.add(m(geo(box(20.6, 0.5, 10.6)), mats.concrete, { y: 5.75, ex: [0, 6, 0] }));
    // 玻璃带（黄昏泛光）
    g.add(m(geo(box(18, 1.8, 0.3)), mats.glassWarm, { y: 3.2, z: 5.1 }));
    g.add(m(geo(box(18, 1.8, 0.3)), mats.glassWarm, { y: 3.2, z: -5.1 }));
    // 内部 DCS 操作台（拆解可见）
    for (let i = 0; i < 2; i++) {
      const desk = m(geo(box(7, 1.1, 1.4)), mats.buildingDark, { x: -4 + i * 8, y: 1.0, z: -2.5 + i * 5 });
      desk.userData.ex = [0, 8, 0];
      g.add(desk);
      const scr = m(geo(box(6, 0.9, 0.15)), mats.glassWarm.clone(), { x: -4 + i * 8, y: 2.2, z: -2.5 + i * 5, rx: -0.3 });
      scr.material.emissive = new THREE.Color('#7ec8ff');
      scr.material.emissiveIntensity = 0.9;
      scr.userData.ex = [0, 8, 0];
      g.add(scr);
    }
    return g;
  },
  utilityBuilding(mats, { w = 12, d = 8, h = 6 } = {}) {
    const g = new THREE.Group();
    g.add(m(geo(box(w, h, d)), mats.buildingDark, { y: h / 2 }));
    g.add(m(geo(box(w + 0.5, 0.4, d + 0.5)), mats.concrete, { y: h + 0.2, ex: [0, 5, 0] }));
    g.add(m(geo(box(w * 0.6, h * 0.4, 0.25)), mats.glassWarm, { y: h * 0.55, z: d / 2 + 0.1 }));
    return g;
  },
  coolingTower(mats) {
    const g = new THREE.Group();
    g.add(m(geo(box(14, 2, 10)), mats.concrete, { y: 1 }));
    for (let i = 0; i < 2; i++) {
      const cell = m(geo(box(6.4, 7, 9)), mats.buildingDark, { x: -3.4 + i * 6.8, y: 5.5, ex: [0, 8, 0] });
      g.add(cell);
      g.add(m(geo(cyl(2.6, 2.6, 0.7, 18)), mats.structure, { x: -3.4 + i * 6.8, y: 9.4, ex: [0, 10, 0] }));
      for (let b = 0; b < 4; b++) {
        const blade = m(geo(box(4.6, 0.08, 0.8)), mats.steel, { x: -3.4 + i * 6.8, y: 9.9 });
        blade.rotation.y = (b / 4) * TAU;
        g.add(blade);
      }
    }
    return g;
  },
};

/* ---------------- UNITS 注册表 ---------------- */

export const UNITS = [
  // —— 01 原油储运
  { id: 't101', code: 'T-101', cn: '原油罐 A', en: 'CRUDE TANK A', zone: 'crude', pos: POS.t101, build: B.tank,
    spec: '5×10⁴ m³ · Ø60 × 21.8 m', detail: '外浮顶罐：浮盘随液面升降、消除气相空间，抑制大呼吸蒸发损耗。罐侧设切水阀定期排出沉降明水；收付油作业经罐区泵站转输。',
    metrics: [['公称容积', '5×10⁴ m³'], ['罐型', '外浮顶（双盘浮顶）'], ['切水', '底部脱水阀'], ['呼吸损耗', '浮顶抑制 ~90%']] },
  { id: 't102', code: 'T-102', cn: '原油罐 B', en: 'CRUDE TANK B', zone: 'crude', pos: POS.t102, build: B.tank,
    spec: '5×10⁴ m³ · Ø60 × 21.8 m', detail: '与 T-101 互为备用。罐区按防火堤分组布置；储存期完成沉降脱水，减轻电脱盐负荷。',
    metrics: [['公称容积', '5×10⁴ m³'], ['沉降切水', '≥24 h 静置'], ['防火堤', '分组围堰'], ['收付作业', '罐区泵站']] },
  { id: 'p101', code: 'P-101', cn: '原油泵站', en: 'CRUDE TRANSFER PUMPS', zone: 'crude', pos: POS.p101, build: B.pump,
    spec: '离心泵 · 开一备一', detail: '离心泵组把罐区原油升压送至电脱盐与换热网络。出口设最小回流线防止憋压；机械密封带冲洗计划。',
    metrics: [['型式', '卧式离心泵'], ['配置', 'A/B 开一备一'], ['出口', '最小回流保护'], ['密封', '机械密封 + 冲洗']] },
  // —— 02 预处理
  { id: 'c101', code: 'C-101', cn: '电脱盐罐', en: 'ELECTROSTATIC DESALTER', zone: 'desalt', pos: POS.c101, build: B.desalter,
    spec: '卧式 Ø4.4 × 24 m · 双层电极', detail: '注水 4–8% 溶解无机盐，破乳剂削弱油水界面膜；高压电场让微小水滴聚结、沉降到底部切出。脱盐防垢防蚀（尤其 Cl⁻ 水解产生 HCl），是全厂长周期运行的基础。',
    metrics: [['操作温度', '120–140 °C'], ['操作压力', '0.8–1.2 MPa'], ['电场强度', '1.0–1.5 kV/cm'], ['脱后含盐', '<3 mg/L']] },
  { id: 'e101', code: 'E-101', cn: '原油换热网络', en: 'CRUDE PREHEAT TRAIN', zone: 'desalt', pos: POS.e101, build: B.exchangerRack,
    spec: '3 台串联 · 换热终温 ~280 °C', detail: '冷原油依次与塔顶油气、柴油、中段回流等热流换热，把换热终温提到 280 °C 左右再进炉——换热深度直接决定装置能耗。',
    metrics: [['换热终温', '~280 °C'], ['流程', '3 台串联逆流'], ['节能意义', '燃料消耗 ↓'], ['管壳程', '原油走管程']] },
  { id: 'v101', code: 'V-101', cn: '注水/破乳撬块', en: 'WATER & DEMULSKID', zone: 'desalt', pos: POS.v101, build: B.chemSkid,
    spec: '注水泵 + 破乳剂注入', detail: '定量注入破乳剂（ppm 级）与洗涤水，控制电脱盐油水界面与界位计读数。注水水质与 pH 直接影响排水含油。',
    metrics: [['破乳剂', 'ppm 级注入'], ['注水量', '4–8 % 对原油'], ['界位控制', '油水界面仪表'], ['排水', '含油 <200 ppm']] },
  // —— 03 常减压
  { id: 'f101', code: 'F-101', cn: '常压加热炉', en: 'ATMOSPHERIC FURNACE', zone: 'dist', pos: POS.f101, build: (m) => B.furnace(m, { w: 13, d: 10, h: 16, stackH: 28, burners: 5 }),
    spec: '箱式炉 · 出口 360–365 °C', detail: '把换热后的原油加热到泡点以上（360–365 °C），汽化率约 40–50% 后转油线进常压塔。炉管内流速高、热强度均匀以防局部过热结焦；对流段发生蒸汽或预热空气。',
    metrics: [['炉出口温度', '360–365 °C'], ['汽化率', '40–50 %'], ['热效率', '≥92 %'], ['燃料', '脱硫燃料气']] },
  { id: 'c201', code: 'C-201', cn: '常压蒸馏塔', en: 'ATMOSPHERIC DISTILLATION COLUMN', zone: 'dist', pos: POS.c201, build: (m) => B.column(m, { r: 3.4, h: 44, trays: 12, plat: 3, feedY: 0.42 }),
    spec: 'Ø6.8 × 44 m · 48 层浮阀塔盘', detail: '分馏核心：油汽沿塔盘逐层向上，温度递减——塔顶蒸出油气与石脑油，侧线自上而下切出煤油（常一线）、直馏柴油（常二线）；塔底重油去减压系统。塔顶回流控制塔顶温度。',
    metrics: [['塔顶', '120–130 °C · 0.15–0.2 MPa(g)'], ['常一线', '煤油/喷气燃料馏分'], ['常二线', '直馏柴油 200–320 °C'], ['塔底', '重油 340–350 °C']] },
  { id: 'e201', code: 'E-201', cn: '塔顶空冷器', en: 'OVERHEAD AIR COOLER', zone: 'dist', pos: POS.e201, build: B.airCooler,
    spec: '两片 · 翅片管 + 轴流风机', detail: '塔顶油气在此冷凝冷却到 ~60 °C 后进回流罐。空冷以空气代水，适合缺水与寒冷地区；风机变频调节冷后温度。',
    metrics: [['冷后温度', '~60 °C'], ['型式', '强制通风空冷'], ['风机', '轴流 ×2 变频'], ['介质', '塔顶油气']] },
  { id: 'v201', code: 'V-201', cn: '塔顶回流罐', en: 'REFLUX DRUM', zone: 'dist', pos: POS.v201, build: B.refluxDrum,
    spec: '卧式 Ø3.6 × 9 m', detail: '气液分离：凝液一部分作塔顶回流，剩余为石脑油送重整预加氢；不凝气（初顶气）去燃料气管网。',
    metrics: [['回流', '塔顶内回流'], ['石脑油', '干点 <180 °C'], ['不凝气', '至燃料气网'], ['控制', '液位/界位串级']] },
  { id: 'f102', code: 'F-102', cn: '减压加热炉', en: 'VACUUM FURNACE', zone: 'dist', pos: POS.f102, build: (m) => B.furnace(m, { w: 11, d: 9, h: 14, stackH: 24, burners: 4 }),
    spec: '出口 395–405 °C · 低速转油线', detail: '把常压塔底重油加热到 395–405 °C——刻意控制在烃类临界分解温度之下，配合低速大口径转油线缩短停留时间，防止炉管内结焦。',
    metrics: [['炉出口', '395–405 °C'], ['上限', '<420 °C 防裂解'], ['转油线', '低速 · 压降小'], ['注汽/注水', '提流速防结焦']] },
  { id: 'c202', code: 'C-202', cn: '减压蒸馏塔', en: 'VACUUM DISTILLATION COLUMN', zone: 'dist', pos: POS.c202, build: (m) => B.column(m, { r: 4.3, h: 30, trays: 8, plat: 2, feedY: 0.5 }),
    spec: 'Ø8.6 × 30 m · 填料塔 · 残压 3–5 kPa', detail: '抽真空把塔内残压降到 3–5 kPa，重油在远低于常压沸点的温度汽化——"减压深拔"。塔顶抽出减压蜡油 VGO 送催化裂化；塔底减压渣油去延迟焦化。填料段压降低，适合真空操作。',
    metrics: [['操作残压', '3–5 kPa'], ['VGO', '350–520 °C 馏分'], ['渣油', '>520 °C → 焦化'], ['抽真空', '蒸汽喷射 + 水环']] },
  { id: 'v202', code: 'V-202', cn: '抽真空系统', en: 'VACUUM SYSTEM', zone: 'dist', pos: [-104, -50], build: B.ejector,
    spec: '蒸汽喷射器 + 级间冷凝', detail: '三级蒸汽喷射器串联抽吸塔顶不凝气维持残压；级间冷凝器把动力蒸汽与油汽凝下来，减轻后级负荷。',
    metrics: [['型式', '蒸汽喷射 ×3 级'], ['残压', '3–5 kPa'], ['动力蒸汽', '1.0 MPa'], ['冷凝', '级间直接冷凝']] },
  // —— 04 FCC
  { id: 'f301', code: 'F-301', cn: 'FCC 原料加热炉', en: 'FCC FEED FURNACE', zone: 'fcc', pos: POS.f301, build: (m) => B.furnace(m, { w: 10, d: 8, h: 13, stackH: 22, burners: 4 }),
    spec: 'VGO 预热 380–400 °C', detail: '将减压蜡油加热雾化，经提升管底部喷嘴与 700 °C 左右的再生催化剂接触——热量由催化剂带入，炉子只做预热。',
    metrics: [['出口温度', '380–400 °C'], ['介质', '减压蜡油 VGO'], ['雾化', '蒸汽雾化喷嘴'], ['作用', '预热（裂解热来自催化剂）']] },
  { id: 'r301', code: 'R-301', cn: '提升管反应器/沉降器', en: 'RISER REACTOR / DISENGAGER', zone: 'fcc', pos: POS.r301, build: B.fccReactor,
    spec: '提升管 Ø1.6 × 45 m + 沉降器 Ø8.4', detail: '裂化的"主战场"：原料油汽在提升管内与高温催化剂并流上行，2–4 秒完成裂化。油气与催化剂在沉降器内经两级旋风分离，油气出塔去分馏；催化剂经汽提段脱去吸附烃后沿待生斜管进再生器。',
    metrics: [['反应温度', '490–530 °C'], ['油气停留', '2–4 s'], ['剂油比', '5–8'], ['催化剂', 'USY 分子筛 + 担体']] ,
    reactions: [
      { eq: 'C₁₆H₃₄ → C₈H₁₈ + C₈H₁₆', note: '裂化主反应：重质烷烃断裂为汽油段烷烃与烯烃' },
      { eq: '正碳离子机理 · 氢转移 · 异构化', note: '分子筛酸中心引发，产物更饱和、辛烷值更高' },
      { eq: '芳烃缩合 → 焦炭', note: '缩合生焦使催化剂失活 → 送再生器烧碳' },
    ] },
  { id: 'r302', code: 'R-302', cn: '再生器', en: 'REGENERATOR', zone: 'fcc', pos: POS.r302, build: B.fccRegen,
    spec: 'Ø12 × 30 m · 鼓泡床 + 两级旋风', detail: '用主风烧掉待生剂上的积碳（650–720 °C），恢复分子筛活性。烧焦放热由催化剂带回反应器——"两器热平衡"是 FCC 操作的核心。烟气经三旋去能量回收。',
    metrics: [['再生温度', '650–720 °C'], ['主风', '主风机供风'], ['碳差', 'ΔC ~1.0–1.3 %'], ['烟气', 'CO/CO₂ → 烟机+锅炉']],
    reactions: [{ eq: 'C + O₂ → CO₂（2C + O₂ → 2CO）', note: '烧焦再生：恢复催化剂酸性中心' }] },
  { id: 'stk301', code: 'ST-301', cn: '烟气能量回收', en: 'FLUE GAS RECOVERY STACK', zone: 'fcc', pos: POS.stk301, build: B.flueStack,
    spec: '三级旋风 + 烟机/锅炉 + 烟囱', detail: '再生烟气先经三级旋风除尘，推动烟机发电（压力能），再经 CO 锅炉回收化学热与显热，最终达标经烟囱排放。',
    metrics: [['三旋', '除尘保护烟机'], ['烟机', '压力能 → 电'], ['CO 锅炉', '回收 CO 化学热'], ['排放', 'SO₂/NOx 达标']] },
  { id: 'k301', code: 'K-301', cn: '主风机', en: 'MAIN AIR BLOWER', zone: 'fcc', pos: POS.k301, build: B.blower,
    spec: '轴流/离心 · 供再生主风', detail: '向再生器供烧焦主风。风量决定烧焦速率与再生温度，是两器热平衡的主要调节手段。',
    metrics: [['型式', '轴流压缩机'], ['介质', '再生主风'], ['调节', '静叶/入口导叶'], ['联锁', '低流量防喘振']] },
  { id: 'c303', code: 'C-303', cn: 'FCC 主分馏塔', en: 'MAIN FRACTIONATOR', zone: 'fcc', pos: POS.c303, build: (m) => B.column(m, { r: 2.8, h: 38, trays: 9, plat: 2, feedY: 0.62 }),
    spec: 'Ø5.6 × 38 m · 油浆循环取热', detail: '反应油气按沸点切分：塔顶富气与粗汽油、侧线轻柴油、塔底油浆（含催化剂粉末，经换热发生蒸汽后回炼或出厂）。分馏塔底油浆循环防结焦。',
    metrics: [['塔顶', '富气 + 粗汽油'], ['轻柴油', '侧线抽出'], ['油浆', '塔底 · 发生蒸汽'], ['进料', '490 °C 反应油气']] },
  { id: 'c304', code: 'C-304', cn: '稳定塔', en: 'STABILIZER', zone: 'fcc', pos: POS.c304, build: (m) => B.column(m, { r: 1.6, h: 26, trays: 8, plat: 2, feedY: 0.5 }),
    spec: 'Ø3.2 × 26 m', detail: '脱除汽油中的 C₄ 及以下轻组分（去吸收稳定/气分），得到蒸汽压合格的稳定汽油送调和；液化气组分进一步脱硫醇后作民用/化工原料。',
    metrics: [['塔顶', '液化气 C₃/C₄'], ['塔底', '稳定汽油'], ['控制', '蒸汽压合格'], ['下游', '脱硫醇 → 调和']] },
  { id: 'e301', code: 'E-301', cn: '油浆换热器', en: 'SLURRY EXCHANGER', zone: 'fcc', pos: POS.e301, build: B.exchangerRack,
    spec: '油浆蒸汽发生器 · 2 台', detail: '油浆携带的大量显热在这里发生 3.5 MPa 蒸汽（全厂管网主力热源之一）。油浆含催化剂粉末，流速与防垢是运行要点。',
    metrics: [['产汽', '3.5 MPa 中压蒸汽'], ['介质', '油浆（含粉尘）'], ['流速', '高流速防垢'], ['取热', '循环油浆取热']] },
  // —— 05 加氢
  { id: 'f401', code: 'F-401', cn: '加氢进料炉', en: 'HYDROTREATER CHARGE HEATER', zone: 'hydro', pos: POS.f401, build: (m) => B.furnace(m, { w: 9, d: 8, h: 12, stackH: 20, burners: 3 }),
    spec: '炉出口 340–380 °C', detail: '柴油与循环氢混合后加热到反应入口温度。氢油比大、炉管流速高；炉后管线材质考虑高温临氢环境。',
    metrics: [['出口温度', '340–380 °C'], ['介质', '柴油 + 循环氢'], ['氢油比', '≥350 : 1'], ['材质', '临氢钢']] },
  { id: 'r401', code: 'R-401', cn: '加氢精制反应器', en: 'HYDROTREATING REACTOR', zone: 'hydro', pos: POS.r401, build: B.hydroReactor,
    spec: 'Ø4 × 24 m · 三床层急冷', detail: '柴油在 Ni-Mo 硫化态催化剂上完成加氢脱硫/脱氮/烯烃饱和。放热反应，床层间注入急冷氢控温；出口产物经换热、空冷、高分分离。产品硫 <10 ppm。',
    metrics: [['反应温度', '320–400 °C'], ['氢分压', '6–10 MPa'], ['催化剂', 'Ni-Mo 硫化态'], ['脱硫率', '>99 % · 硫<10 ppm']],
    reactions: [
      { eq: 'R–SH + H₂ → R–H + H₂S', note: '硫醇加氢脱硫' },
      { eq: '噻吩 C₄H₄S + 4H₂ → 正丁烷 + H₂S', note: '杂环硫化物深度脱硫' },
      { eq: '含氮化物 + H₂ → 烃 + NH₃', note: '加氢脱氮' },
    ] },
  { id: 'v401', code: 'V-401', cn: '高压分离器', en: 'HIGH-PRESSURE SEPARATOR', zone: 'hydro', pos: POS.v401, build: B.hpSeparator,
    spec: '卧式 · 6.8 MPa', detail: '反应产物气液分离：顶部富氢经循环氢压缩机返回反应器（补氢后排部分尾气去膜提纯），底部液体减压去低分。',
    metrics: [['操作压力', '~6.8 MPa'], ['顶部', '富氢 → 循环'], ['底部', '液体 → 低分'], ['控制', '液位 & 循环氢纯度']] },
  { id: 'v402', code: 'V-402', cn: '低压分离器', en: 'LOW-PRESSURE SEPARATOR', zone: 'hydro', pos: POS.v402, build: (m) => { const g = B.hpSeparator(m); g.children.forEach((c) => { if (c.userData.ex) c.userData.ex = [0, 5, 0]; }); return g; },
    spec: '卧式 · 0.6 MPa', detail: '减压闪蒸溶解气体（含 H₂S）去硫回收；精制柴油送汽提塔脱轻烃后去调和罐区。',
    metrics: [['操作压力', '~0.6 MPa'], ['闪蒸气', '酸性气 → Claus'], ['液体', '精制柴油'], ['下游', '汽提 → 调和']] },
  { id: 'k401', code: 'K-401', cn: '循环氢压缩机', en: 'RECYLE H₂ COMPRESSOR', zone: 'hydro', pos: POS.k401, build: B.compressor,
    spec: '往复/离心 · 6.8 MPa', detail: '把高分顶部的富氢升压返回反应入口。氢纯度下降会影响脱硫深度，靠补充新氢（重整/PSA）维持。',
    metrics: [['型式', '往复式压缩机'], ['出入口', '6.8 → 8.5 MPa'], ['新氢', '重整副产 + PSA'], ['联锁', '低氢纯度报警']] },
  { id: 'e401', code: 'E-401', cn: '反应流出物换热', en: 'EFFLUENT EXCHANGER', zone: 'hydro', pos: POS.e401, build: B.exchangerRack,
    spec: '高压换热 ×2 + 空冷', detail: '反应流出物与原料换热回收热量，再经空冷冷却后进高分。高压差换热器是加氢装置投资重点。',
    metrics: [['换热回收', '进料预热'], ['空冷', '冷后 ~50 °C'], ['材质', '抗 H₂S 腐蚀'], ['压差', '监测结垢']] },
  // —— 06 重整
  { id: 'r501', code: 'R-501', cn: '重整一段反应器', en: 'REFORMER REACTOR 1', zone: 'reform', pos: POS.r501, build: B.reformerReactor,
    spec: '径向床 · Ø3.8 × 11 m', detail: '石脑油与循环氢混合经第一段径向床：环烷烃脱氢芳构化最活跃、温降最大（~60 °C），故一段催化剂装填量最小、炉子再热量最大。',
    metrics: [['入口温度', '490 °C'], ['温降', '~60 °C（脱氢吸热）'], ['型式', '径向床'], ['床层压降', '低（径向流动）']],
    reactions: [{ eq: '环己烷 → 苯 + 3H₂', note: '脱氢芳构化（金属 Pt 功能）' }] },
  { id: 'f501', code: 'F-501', cn: '一段中间加热炉', en: 'INTERHEATER 1', zone: 'reform', pos: POS.f501, build: (m) => B.reformFurnace(m),
    spec: '再热至 490 °C', detail: '补回一段反应的吸热温降。重整三个反应段各配一台中间炉，这是"三反三炉"串联格局。',
    metrics: [['功能', '段间再热'], ['出口', '490–525 °C'], ['燃料', '自产燃料气'], ['联锁', '超温降量']] },
  { id: 'r502', code: 'R-502', cn: '重整二段反应器', en: 'REFORMER REACTOR 2', zone: 'reform', pos: POS.r502, build: B.reformerReactor,
    spec: '径向床 · Ø3.8 × 11 m', detail: '二段以烷烃脱氢环化与异构化为主，辛烷值继续爬升。双功能催化：Pt 金属中心管脱氢，氯铝载体酸中心管异构。',
    metrics: [['入口温度', '495 °C'], ['温降', '~35 °C'], ['功能', '脱氢环化/异构'], ['水氯平衡', '控制双功能']],
    reactions: [{ eq: '正己烷 → 异己烷 / 甲基环戊烷', note: '异构化 + 脱氢环化（酸性功能）' }] },
  { id: 'f502', code: 'F-502', cn: '二段中间加热炉', en: 'INTERHEATER 2', zone: 'reform', pos: POS.f502, build: (m) => B.reformFurnace(m),
    spec: '再热至 495 °C', detail: '同 F-501。操作上以"WAIT"（ WAIT = WAIT ）加权平均入口温度控制辛烷值——本装置以固定 RON 目标操作。',
    metrics: [['功能', '段间再热'], ['辛烷值控制', '加权入口温度'], ['目标', 'RON 105'], ['超温风险', '积碳加快']] },
  { id: 'r503', code: 'R-503', cn: '重整三段反应器', en: 'REFORMER REACTOR 3', zone: 'reform', pos: POS.r503, build: B.reformerReactor,
    spec: '径向床 · Ø3.8 × 11 m', detail: '末段完成深度芳构化。催化剂积碳缓慢增长，连续重整定期再生，固定床重整周期性氯化更新恢复双功能。',
    metrics: [['入口温度', '500 °C'], ['温降', '~20 °C'], ['寿命管理', '氯化更新'], ['循环氢', '抑制积碳']] },
  { id: 'f503', code: 'F-503', cn: '三段中间加热炉', en: 'INTERHEATER 3', zone: 'reform', pos: POS.f503, build: (m) => B.reformFurnace(m),
    spec: '再热至 500 °C', detail: '末段再热炉。重整副产富氢（含氢 80–90%）经产物分离器出装置，一部分循环，一部分外送氢网。',
    metrics: [['功能', '末段再热'], ['富氢', '80–90 % H₂'], ['外送', '去氢网'], ['燃料', '自产燃料气']] },
  { id: 'v501', code: 'V-501', cn: '重整产物分离器', en: 'REFORMATE SEPARATOR', zone: 'reform', pos: POS.v501, build: (m) => { const g = B.hpSeparator(m); return g; },
    spec: '卧式 · 0.6–1.0 MPa', detail: '重整产物气液分离：液体（重整生成油，RON>100）稳定后去调和；气体为富氢，经 PSA 提纯供加氢装置。',
    metrics: [['液体', '重整汽油 RON>100'], ['气体', '富氢 80–90 %'], ['下游', '脱戊烷塔 / PSA'], ['产氢量', '3–4 wt% 对进料']] },
  { id: 'c501', code: 'C-501', cn: '脱戊烷塔', en: 'DEPENTANIZER', zone: 'reform', pos: POS.c501, build: (m) => B.column(m, { r: 1.4, h: 24, trays: 7, plat: 2, feedY: 0.5 }),
    spec: 'Ø2.8 × 24 m', detail: '切掉 C₅ 及以下轻组分（作液化气/民用燃料或异构化原料），塔底重整汽油送罐区调和。控制生成油干点与蒸汽压。',
    metrics: [['塔顶', '<C₅ 轻组分'], ['塔底', '重整汽油'], ['控制', '干点/蒸汽压'], ['下游', '在线调和']] },
  // —— 07 焦化
  { id: 'f601', code: 'F-601', cn: '焦化加热炉', en: 'COKER FURNACE', zone: 'coking', pos: POS.f601, build: (m) => B.furnace(m, { w: 11, d: 9, h: 13, stackH: 24, burners: 4 }),
    spec: '出口 495–505 °C · 高流速', detail: '"延迟"的关键：渣油在炉管内只升温不反应——高冷速流速、短停留、注汽/注水提高管内流速，把结焦推迟到焦炭塔里进行。',
    metrics: [['出口温度', '495–505 °C'], ['管内流速', '高（防炉内结焦）'], ['注水/注汽', '提流速'], ['清焦', '在线蒸汽/空气烧焦']] },
  { id: 'c601', code: 'C-601', cn: '焦炭塔 A', en: 'COKER DRUM A', zone: 'coking', pos: POS.c601, build: B.cokeDrum,
    spec: 'Ø8 × 26 m · 24 h 周期', detail: '渣油在塔内缩合：轻组分裂化蒸出，重组分缩合成石油焦。生焦满塔后切换吹汽、水冷、除焦（高压水切焦），再预热投用——双塔轮换实现连续进料。',
    metrics: [['塔径', 'Ø8 m'], ['生焦周期', '24 h'], ['除焦', '高压水切焦'], ['产品焦', '海绵焦/针状焦']] },
  { id: 'c602', code: 'C-602', cn: '焦炭塔 B', en: 'COKER DRUM B', zone: 'coking', pos: POS.c602, build: B.cokeDrum,
    spec: 'Ø8 × 26 m · 与 A 轮换', detail: '与 C-601 一生一除轮换操作。焦化富气/汽油/柴油经主分馏塔回收——焦化汽油烯烃含量低但需加氢精制；柴油十六烷值偏低。',
    metrics: [['轮换', '生焦/除焦交替'], ['油气', '去焦化主分馏'], ['焦化汽油', '需加氢精制'], ['焦化柴油', '十六烷值低']] },
  { id: 'pit601', code: 'PIT-601', cn: '冷焦/除焦水池', en: 'QUENCH PIT', zone: 'coking', pos: POS.pit601, build: B.cokePit,
    spec: '冷焦水 + 焦炭堆场', detail: '切焦水沉淀循环使用；焦炭经脱水后外运（电极焦/燃料焦）。冷焦放空塔回收蒸汽携带的油分。',
    metrics: [['冷焦水', '循环使用'], ['除焦', '高压水 25–30 MPa'], ['焦炭处理', '脱水外运'], ['放空', '放空塔回收']] },
  // —— 08 硫回收
  { id: 'f801', code: 'F-801', cn: 'Claus 燃烧炉', en: 'CLAUS THERMAL REACTOR', zone: 'sru', pos: POS.f801, build: (m) => B.furnace(m, { w: 8, d: 7, h: 9, stackH: 0, burners: 2, tubes: 0 }),
    spec: '~1100 °C · 燃烧 1/3 H₂S', detail: '酸性气中 1/3 的 H₂S 按计量空气燃烧生成 SO₂，为后段 2:1 反应提供配比。余热锅炉回收燃烧热产高压蒸汽。',
    metrics: [['炉膛温度', '~1100 °C'], ['配风', 'H₂S:SO₂ = 2:1'], ['余热锅炉', '产高压蒸汽'], ['控制', '配风比是关键']],
    reactions: [{ eq: '2H₂S + 3O₂ → 2SO₂ + 2H₂O', note: '部分氧化：生成 Claus 反应所需 SO₂' }] },
  { id: 'r801', code: 'R-801', cn: '一级 Claus 反应器', en: 'CLAUS REACTOR 1', zone: 'sru', pos: POS.r801, build: B.clausReactor,
    spec: '卧式 · 活性 Al₂O₃ · ~320 °C', detail: 'H₂S 与 SO₂ 在氧化铝催化段按 2:1 反应生成单质硫（气相硫），经冷凝器捕集为液硫。一级转化率约 70%。',
    metrics: [['床温', '280–350 °C'], ['催化剂', '活性氧化铝'], ['转化率', '~70 %'], ['硫冷凝', '过程气逐级冷凝']],
    reactions: [{ eq: '2H₂S + SO₂ → 3S↓ + 2H₂O', note: 'Claus 主反应：放热、可逆、受配比控制' }] },
  { id: 'r802', code: 'R-802', cn: '二级 Claus 反应器', en: 'CLAUS REACTOR 2', zone: 'sru', pos: POS.r802, build: B.clausReactor,
    spec: '卧式 · ~220 °C · 低于硫露点', detail: '再冷凝后升温进行第二段催化转化，两级合计回收率 94–97%；尾气加氢还原吸收（SCOT）后总回收率 >99.9%。',
    metrics: [['床温', '~220 °C'], ['累计回收', '94–97 %'], ['尾气', '加氢 → SCOT'], ['总硫', '>99.9 % 回收']] },
  { id: 'v801', code: 'V-801', cn: '液硫池/成型', en: 'SULFUR PIT & FORMING', zone: 'sru', pos: POS.v801, build: B.sulfurPit,
    spec: '液硫 135 °C 保温储存', detail: '各冷凝器汇来的液硫在池内 135 °C 保温（凝固点 119 °C、沸点 445 °C），经造粒/结片成型后外运——硫磺是硫酸与化工原料。',
    metrics: [['液硫温度', '135 °C 保温'], ['凝固点', '119 °C'], ['成型', '造粒/结片'], ['用途', '硫酸/化工']] },
  // —— 09 调和
  { id: 't701', code: 'T-701', cn: '汽油调和罐 A', en: 'GASOLINE BLEND TANK A', zone: 'blend', pos: POS.t701, build: (m) => B.productTank(m),
    spec: '2×10⁴ m³ · 内浮顶', detail: '重整汽油、FCC 汽油、MTBE 等按目标 RON 在线调和进罐，循环均质后检验出厂。内浮顶罐抑制蒸发与静电。',
    metrics: [['容积', '2×10⁴ m³'], ['罐型', '内浮顶'], ['指标', 'RON 92/95/98'], ['国VI', '苯<1% 烯烃<18%']] },
  { id: 't702', code: 'T-702', cn: '汽油调和罐 B', en: 'GASOLINE BLEND TANK B', zone: 'blend', pos: POS.t702, build: (m) => B.productTank(m),
    spec: '2×10⁴ m³ · 内浮顶', detail: '与 T-701 交替收付：一罐调和出厂、一罐接收组分，保证连续发货。罐区设油气回收与自动计量。',
    metrics: [['收付', '交替连续'], ['油气回收', '冷凝+吸附'], ['计量', '自动标定'], ['化验', '出厂全分析']] },
  { id: 't703', code: 'T-703', cn: '柴油调和罐 A', en: 'DIESEL BLEND TANK A', zone: 'blend', pos: POS.t703, build: (m) => B.productTank(m),
    spec: '2×10⁴ m³ · 内浮顶', detail: '直馏柴油、加氢精制柴油与焦化柴油按十六烷值与多环芳烃调和。国VI 柴油要求硫 <10 ppm、多环芳烃 <7%。',
    metrics: [['容积', '2×10⁴ m³'], ['十六烷值', '≥51'], ['多环芳烃', '<7 wt%'], ['闪点', '≥55 °C']] },
  { id: 't704', code: 'T-704', cn: '柴油调和罐 B', en: 'DIESEL BLEND TANK B', zone: 'blend', pos: POS.t704, build: (m) => B.productTank(m),
    spec: '2×10⁴ m³ · 内浮顶', detail: '与 T-703 交替。冬夏牌号切换靠轻组分比例调整（凝点/冷滤点）。',
    metrics: [['牌号', '0#/-10#/-20#'], ['凝点控制', '轻组分比例'], ['收付', '交替连续'], ['发货', '装车/管道']] },
  { id: 'v701', code: 'V-701', cn: '在线调和撬', en: 'ONLINE BLENDER', zone: 'blend', pos: POS.v701, build: B.blendSkid,
    spec: '静态混合器 + 近红外分析', detail: '各组分管道按配比进入静态混合器，近红外在线分析仪实时反馈辛烷值/十六烷值，闭环修正配比——一次调和合格率 >98%。',
    metrics: [['调和方式', '管道在线调和'], ['分析仪', 'NIR 在线'], ['闭环', '辛烷值反馈'], ['合格率', '>98 %']] },
  { id: 'load701', code: 'L-701', cn: '成品装车台', en: 'TRUCK LOADING RACK', zone: 'blend', pos: POS.load701, build: B.loadingRack,
    spec: '鹤管 ×6 · 底装 + 油气回收', detail: '密闭鹤管底装车，油气经回收系统返回罐区，无敞口排放。批量控制器自动定量装车。',
    metrics: [['鹤管', '×6 密闭底装'], ['油气回收', '≥95 %'], ['定量', '批量控制器'], ['防溢', '液位联锁']] },
  // —— 公用工程
  { id: 'flare', code: 'FL-101', cn: '火炬', en: 'FLARE STACK', zone: 'util', pos: POS.flare, build: B.flare,
    spec: '高 60 m · 长明灯常燃', detail: '全厂安全泄放系统的终点：非正常工况的可燃气体在此完全燃烧后高空排放。长明灯 + 火焰监测保证"来气即燃"；水封罐防回火。',
    metrics: [['高度', '60 m'], ['长明灯', '常燃 + 监测'], ['水封罐', '防回火'], ['排放', '完全燃烧']] },
  { id: 'control', code: 'CCR', cn: '中央控制室', en: 'CENTRAL CONTROL ROOM', zone: 'util', pos: POS.control, build: B.controlRoom,
    spec: 'DCS 集中操作', detail: '全厂温度/压力/流量/液位经 DCS 集中显示与控制，联锁保护由 SIS 独立执行。控制室按抗爆设计。',
    metrics: [['控制系统', 'DCS'], ['安全仪表', 'SIS 独立'], ['操作站', 'DCS ×多台'], ['设计', '抗爆结构']] },
  { id: 'substation', code: 'SUB', cn: '变配电所', en: 'SUBSTATION', zone: 'util', pos: POS.substation, build: (m) => B.utilityBuilding(m, { w: 14, d: 9, h: 7 }),
    spec: '总降变 + 配电', detail: '总降压变电站与各装置配电间，关键机组双回路供电，事故柴油发电机保联锁与照明。',
    metrics: [['电压等级', '110/35/10 kV'], ['供电', '双回路'], ['保安电源', '柴油机'], ['UPS', '仪表保电']] },
  { id: 'cooling', code: 'CW', cn: '循环水场', en: 'COOLING WATER FACILITY', zone: 'util', pos: POS.cooling, build: B.coolingTower,
    spec: '机械通风冷却塔 ×2', detail: '循环水经换热器带走装置热量，回水在冷却塔与空气直接接触降温后循环使用；加药控制结垢与菌藻。',
    metrics: [['塔型', '机械通风 ×2'], ['循环量', '~2×10⁴ t/h'], ['水温', '32 → 42 °C'], ['水处理', '阻垢/缓蚀/杀菌']] },
  { id: 'air', code: 'N2/AIR', cn: '空分/氮气站', en: 'AIR SEPARATION & N₂', zone: 'util', pos: POS.air, build: (m) => B.utilityBuilding(m, { w: 10, d: 8, h: 6 }),
    spec: '制氮 + 仪表风', detail: '提供仪表净化风与工艺氮气（吹扫、置换、密封）。氮气置换是动火/进入受限空间作业的安全前提。',
    metrics: [['制氮', '变压吸附/深冷'], ['仪表风', '露点 <-40 °C'], ['氮封', '储罐氮封'], ['吹扫', '开停工置换']] },
];

/* ================================================================== */
/* 总平面地景：道路 / 装置区地坪 / 管廊 / 围墙灯                          */
/* ================================================================== */

export function buildGround(theme) {
  const mats = theme.materials;
  const g = new THREE.Group();
  // 道路
  const road = (w, d, x, z) => g.add(m(geo(box(w, 0.3, d)), mats.asphalt, { x, y: 0.15, z, recv: true }));
  road(580, 16, 0, 160);       // 南干道
  road(16, 420, 6, 20);        // 纵向道路
  road(220, 12, -180, -140);   // 罐区联络道
  road(120, 10, -210, 60);     // 加氢联络道
  // 装置区地坪
  const pads = [
    [-225, -54, 110, 160], [-140, -89, 70, 80], [-50, -70, 130, 150],
    [90, -51.5, 130, 140], [-217, 76, 130, 100], [210, -54, 100, 140],
    [85, 66, 120, 80], [215, 66, 120, 80], [-150, 212, 250, 50],
    [60, -156, 260, 34],
  ];
  for (const [x, z, w, d] of pads) g.add(m(geo(box(w, 0.5, d)), mats.concretePad, { x, y: 0.25, z, recv: true }));
  g.add(m(geo(box(34, 0.5, 34)), mats.concretePad, { x: 255, y: 0.25, z: -154, recv: true }));
  // 管廊（桁架桥 + 4 根公用管）
  const rack = new THREE.Group();
  const rackParts = [];
  const x0 = -180, x1 = 160, zr = -151;
  for (let x = x0; x <= x1; x += 6) rackParts.push(geo(box(0.35, 0.35, 6), x, 7, zr));
  for (const yy of [7.6, 8.4]) rackParts.push(geo(box(x1 - x0, 0.3, 0.3), (x0 + x1) / 2, yy, zr - 2.4));
  rackParts.push(geo(box(x1 - x0, 0.3, 0.3), (x0 + x1) / 2, 12.2, zr + 2.4));
  for (let x = x0; x <= x1; x += 12) rackParts.push(geo(box(0.3, 5.6, 0.3), x, 9.6, zr + 2.4));
  for (const xx of [-2.4, 0, 2.4]) rackParts.push(geo(box(x1 - x0, 0.28, 0.28), (x0 + x1) / 2, 12.2, zr + xx));
  rack.add(m(merge(rackParts), mats.structureDark));
  for (const [i, mm] of [[-3.6, 'steam'], [-1.4, 'oil'], [1.4, 'oil'], [3.6, 'oil']].entries()) {
    const [off, med] = mm;
    const t = m(geo(cyl(0.28, 0.28, x1 - x0, 10)), theme.pipeMats[med], { y: 12.2, rz: Math.PI / 2 });
    t.position.set((x0 + x1) / 2, 12.2, zr + off);
    rack.add(t);
  }
  // 支架柱
  const legs = [];
  for (let x = x0; x <= x1; x += 24) for (const zz of [zr - 2.4, zr + 2.4]) legs.push(geo(box(0.5, 12.4, 0.5), x, 6.2, zz));
  rack.add(m(merge(legs), mats.structureDark));
  g.add(rack);
  // 钠灯（黄昏观感）
  const lamps = [];
  for (const [lx, lz] of [[-140, 168], [40, 168], [140, 168], [-140, 148], [40, 148], [-270, -40], [60, -30], [240, 40], [-40, 120], [230, -140]]) {
    const lamp = new THREE.Group();
    lamp.add(m(geo(cyl(0.14, 0.18, 9, 8)), mats.structureDark, { y: 4.5 }));
    lamp.add(m(geo(box(1.6, 0.3, 0.5)), mats.structure, { y: 9.1, x: 0.5 }));
    lamp.add(m(geo(cyl(0.32, 0.32, 0.2, 10)), mats.lamp, { y: 8.9, x: 1.0 }));
    lamp.position.set(lx, 0, lz);
    lamps.push(lamp);
    g.add(lamp);
  }
  g.userData.lamps = lamps;
  return g;
}

/* ================================================================== */
/* 全厂管网（静态工艺管道，按介质着色；流动脉冲由 main.js 的 shader tube 叠加） */
/* ================================================================== */

export const STREAM_DEFS = [
  { id: 'crudeIn', med: 'crude', r: 0.5, label: '原油进厂',
    pts: [[-292, 5, -58], [-252, 5, -58], [-250, 14, -58], [-242, 14, -58]] },
  { id: 'crudeFeed', med: 'crude', r: 0.45, label: '罐区 → 电脱盐',
    pts: [[-225, 3, -85], [-205, 3, -72], [-192, 3, -58], [-182, 6, -58], [-165, 6, -90], [-158, 8, -94], [-140, 8, -95]] },
  { id: 'desaltOut', med: 'crude', r: 0.4, label: '电脱盐 → 换热网络',
    pts: [[-140, 8, -95], [-108, 8, -95], [-100, 9, -100], [-88, 9, -104], [-85, 10, -104]] },
  { id: 'aduFeed', med: 'vgo', r: 0.5, label: '常压炉 → 常压塔',
    pts: [[-85, 3, -108], [-72, 3, -108], [-66, 6, -104], [-52, 8, -104], [-47, 16, -101], [-45.5, 18, -100]] },
  { id: 'naphOvh', med: 'naphtha', r: 0.35, label: '常压塔顶 → 回流罐',
    pts: [[-42, 45.5, -100], [-42, 52, -100], [-20, 50, -98], [-9, 30, -96], [-8, 7.5, -96]] },
  { id: 'naphReform', med: 'naphtha', r: 0.35, label: '石脑油 → 重整',
    pts: [[-3, 6, -96], [-3, 3.5, -115], [-3, 12, -146], [-3, 12, -151], [80, 12, -151], [170, 12, -140], [180, 12, -110], [197, 12, -100], [197, 14, -90]] },
  { id: 'reformA', med: 'naphtha', r: 0.28, label: '一反',
    pts: [[197, 8, -84], [186, 8, -84], [183, 12, -84], [180, 12, -84]] },
  { id: 'reformB', med: 'naphtha', r: 0.28, label: '二反',
    pts: [[180, 13, -84], [200, 15, -84], [211, 13, -84]] },
  { id: 'reformC', med: 'naphtha', r: 0.28, label: '三反',
    pts: [[211, 13, -84], [233, 15, -84], [242, 13, -84]] },
  { id: 'h2Net', med: 'h2', r: 0.3, label: '富氢 → 氢网 → 加氢',
    pts: [[205, 14, -35], [205, 12, -151], [60, 12, -151], [-60, 12, -120], [-120, 12, -40], [-160, 12, 30], [-212, 12, 80], [-224, 12, 72], [-238, 12, 68]] },
  { id: 'keroDraw', med: 'kero', r: 0.3, label: '常一线煤油 → 调和',
    pts: [[-45.5, 26, -100], [-60, 24, -106], [-78, 16, -122], [-84, 10, -145], [-40, 10, -151], [4, 10, -151], [6, 10, 60], [-30, 8, 140], [-58, 8, 198], [-70, 8, 202]] },
  { id: 'dieselRaw', med: 'diesel', r: 0.35, label: '常二线柴油 → 加氢',
    pts: [[-45.5, 30, -100], [-66, 26, -110], [-90, 14, -118], [-120, 12, -90], [-140, 10, -20], [-150, 8, 30], [-186, 8, 62], [-200, 9, 66]] },
  { id: 'dieselOut', med: 'diesel', r: 0.35, label: '精制柴油 → 调和',
    pts: [[-175, 4, 78], [-158, 5, 120], [-110, 8, 168], [-70, 8, 196], [-140, 6, 208], [-160, 6, 210]] },
  { id: 'residFeed', med: 'vgo', r: 0.5, label: '常压塔底 → 减压炉',
    pts: [[-42, 2.5, -100], [-42, 2.5, -80], [-26, 4, -72], [-10, 6, -64], [-5, 8, -60]] },
  { id: 'vacFeed', med: 'vgo', r: 0.5, label: '减压炉 → 减压塔',
    pts: [[-5, 3, -57], [-26, 3.5, -48], [-48, 6, -40], [-56, 12, -36]] },
  { id: 'vgoToFcc', med: 'vgo', r: 0.45, label: 'VGO → FCC',
    pts: [[-57.5, 18, -35], [-40, 16, -44], [-16, 14, -60], [10, 12, -85], [28, 10, -100], [30, 10, -106]] },
  { id: 'fccFeed', med: 'vgo', r: 0.45, label: 'FCC 原料炉 → 提升管',
    pts: [[30, 3, -106], [52, 3, -92], [62, 3, -78], [64, 3, -76], [64, 5, -76]] },
  { id: 'regenAir', med: 'flue', r: 0.5, label: '主风 → 再生器',
    pts: [[137, 4, -102], [126, 4, -92], [112, 5, -80], [108, 5, -78]] },
  { id: 'flueGas', med: 'flue', r: 0.55, label: '再生烟气 → 烟机/烟囱',
    pts: [[108, 33, -76], [124, 36, -76], [140, 30, -76], [150, 24, -76]] },
  { id: 'rOil', med: 'vgo', r: 0.6, label: '反应油气 → 分馏塔',
    pts: [[62, 42, -76], [64, 45, -40], [66, 42, -12], [66, 40, -8]] },
  { id: 'fccGaso', med: 'gaso', r: 0.4, label: '粗汽油 → 稳定塔',
    pts: [[66, 40, -7], [86, 44, -7], [106, 36, -7], [109, 34, -7]] },
  { id: 'fccBlend', med: 'gaso', r: 0.4, label: '稳定汽油 → 调和',
    pts: [[109, 10, -7], [109, 8, -110], [60, 8, -151], [6, 8, -151], [6, 8, 100], [-20, 7, 180], [-58, 7, 202], [-72, 7, 203]] },
  { id: 'cokerFeed', med: 'vgo', r: 0.45, label: '减压渣油 → 焦化炉',
    pts: [[-62, 2.5, -35], [-62, 3, 40], [-30, 4, 110], [20, 6, 116], [80, 6, 116], [120, 8, 104], [140, 9, 98]] },
  { id: 'cokerA', med: 'vgo', r: 0.35, label: '焦化炉 → 焦炭塔A',
    pts: [[140, 3, 95], [116, 4, 84], [90, 6, 70], [68, 10, 66], [65, 14, 65]] },
  { id: 'cokerB', med: 'vgo', r: 0.35, label: '焦化炉 → 焦炭塔B',
    pts: [[140, 3, 95], [122, 4, 78], [106, 8, 70], [103, 12, 66]] },
  { id: 'acidHydro', med: 'acid', r: 0.3, label: '酸性气（加氢） → 硫回收',
    pts: [[-172, 7, 58], [-140, 12, 100], [-60, 10, 112], [30, 10, 112], [110, 10, 100], [160, 10, 72], [190, 12, 62], [196, 12, 60]] },
  { id: 'acidFcc', med: 'acid', r: 0.3, label: '酸性气（FCC/LPG） → 硫回收',
    pts: [[69, 20, -7], [69, 12, 60], [69, 10, 112], [110, 10, 112], [160, 10, 80], [192, 12, 62], [196, 13, 60]] },
  { id: 'clausA', med: 'acid', r: 0.4, label: '燃烧炉 → 一级反应器',
    pts: [[196, 11, 60], [220, 14, 60], [228, 14, 60]] },
  { id: 'clausB', med: 'acid', r: 0.35, label: '一级 → 二级反应器',
    pts: [[228, 14, 60], [246, 16, 60], [258, 14, 60]] },
  { id: 'sulfurOut', med: 'sulfur', r: 0.3, label: '液硫 → 硫磺成型',
    pts: [[258, 7, 60], [252, 7, 80], [240, 6, 94], [232, 4, 98], [232, 2, 98]] },
  { id: 'tailGas', med: 'acid', r: 0.35, label: '尾气 → 火炬',
    pts: [[258, 7, 60], [266, 22, 20], [264, 18, -60], [258, 14, -120], [255, 12, -148]] },
  { id: 'loadGaso', med: 'gaso', r: 0.35, label: '汽油装车',
    pts: [[-242, 5, 210], [-230, 5, 224], [-140, 5, 228], [-70, 5, 222], [-48, 5, 214]] },
  { id: 'loadDiesel', med: 'diesel', r: 0.35, label: '柴油装车',
    pts: [[-152, 5, 210], [-140, 5, 226], [-90, 5, 228], [-52, 5, 216], [-40, 5, 213]] },
  { id: 'steamMain', med: 'steam', r: 0.3, label: '中压蒸汽 → 各装置',
    pts: [[141, 6, -148], [80, 6, -148], [6, 6, -148], [-60, 6, -140], [-84, 6, -112], [-85, 7, -108]] },
];

export function buildPipes(theme) {
  const g = new THREE.Group();
  for (const s of STREAM_DEFS) {
    const mesh = m(pipeRunGeo(s.pts, s.r), theme.pipeMats[s.med], { cast: false });
    mesh.userData.streamId = s.id;
    g.add(mesh);
  }
  return g;
}

/* ================================================================== */
/* buildPlant 入口                                                     */
/* ================================================================== */

export function buildPlant(theme) {
  const mats = theme.materials;
  const root = new THREE.Group();
  const parts = [];
  const byId = {};
  const dyn = {
    furnaceFlames: [],
    regenGlows: [],
    sulfurMat: null,
    tankRoofs: [],
    lampMats: [],
    flare: null,
  };

  const ground = buildGround(theme);
  root.add(ground);
  for (const lamp of ground.userData.lamps) {
    lamp.traverse((o) => { if (o.isMesh && o.material === mats.lamp) dyn.lampMats.push(o.material); });
  }

  const pipes = buildPipes(theme);
  root.add(pipes);

  for (const def of UNITS) {
    const inner = def.build(mats);
    const group = new THREE.Group();
    group.add(inner);
    const [x, z] = def.pos;
    group.position.set(x, 0.5, z);
    group.traverse((o) => { if (o.isMesh) o.userData.partId = def.id; });
    root.add(group);
    const part = { id: def.id, def, group, exploded: 0 };
    parts.push(part);
    byId[def.id] = part;

    // 动态元素收集
    if (def.build === B.furnace || ['f101', 'f102', 'f301', 'f401', 'f601', 'f501', 'f502', 'f503', 'f801'].includes(def.id)) {
      inner.traverse((o) => {
        if (o.isMesh && o.material !== mats.ember && o.material.emissive && o.material.emissive.getHexString() === 'ff6a14') {
          dyn.furnaceFlames.push(o);
        }
      });
    }
    if (def.id === 'r302' && inner.userData.glowMat) dyn.regenGlows.push(inner.userData.glowMat);
    if (def.id === 'v801' && inner.userData.sulfurMat) dyn.sulfurMat = inner.userData.sulfurMat;
    if (def.id === 't101' || def.id === 't102') dyn.tankRoofs.push({ roof: inner.userData.roof, base: inner.userData.roofBase, id: def.id });
    if (def.id === 'flare') dyn.flare = inner;
  }

  // 拆解基准备份（mesh 与 group 均可挂 ex 位移）
  for (const p of parts) {
    p.exMeshes = [];
    p.group.traverse((o) => {
      if (o.userData.ex && (o.isMesh || o.isGroup)) {
        o.userData.basePos = o.position.clone();
        p.exMeshes.push(o);
      }
    });
  }

  return { root, parts, byId, zones: ZONES, streams: STREAM_DEFS, dyn };
}
