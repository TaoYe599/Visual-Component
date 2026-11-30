import * as THREE from 'three';

/**
 * 炼厂材质系统。themeK: 0 = 黄昏工业实景（默认），1 = 日景工程图。
 * 介质色与 DESIGN.md §1.1 全页统一（3D 流动 / 2D 原理图 / 图例一致）。
 */

export const MEDIUM = {
  crude:   { color: '#4a3a26', cn: '原油', flow: '#7a6244' },
  naphtha: { color: '#a89050', cn: '石脑油', flow: '#d9c37a' },
  kero:    { color: '#a09058', cn: '煤油', flow: '#e8d9a0' },
  diesel:  { color: '#9a6a30', cn: '柴油', flow: '#c98a3a' },
  vgo:     { color: '#5a4028', cn: '减压蜡油/渣油', flow: '#8a6a48' },
  gaso:    { color: '#b45a24', cn: '汽油', flow: '#ff8a3d' },
  lpg:     { color: '#4a9a70', cn: '液化气', flow: '#9ae6b4' },
  h2:      { color: '#5a8aa8', cn: '氢气', flow: '#8fd0ff' },
  acid:    { color: '#7a8a2e', cn: '酸性气', flow: '#c8d84a' },
  sulfur:  { color: '#c8a020', cn: '硫磺', flow: '#ffd23f' },
  steam:   { color: '#5a8a96', cn: '蒸汽/水', flow: '#7ec8d8' },
  flue:    { color: '#7a7d80', cn: '烟气', flow: '#b0b4b8' },
  oil:     { color: '#6a7280', cn: '润滑油/公用', flow: '#9aa2ac' },
};

const SPECS = {
  // 设备壳体（塔器/容器抛光钢）
  steel: {
    dark: '#8f969c', light: '#c8ccd0', metalness: [0.85, 0.5], roughness: [0.38, 0.42],
    envMapIntensity: [1.15, 0.55],
  },
  // 塔器银灰漆
  towerPaint: {
    dark: '#a3a9ae', light: '#d4d8db', metalness: [0.62, 0.4], roughness: [0.42, 0.46],
    envMapIntensity: [1.0, 0.5],
  },
  // 白漆罐体
  tankWhite: {
    dark: '#c0c6ca', light: '#e2e5e8', metalness: [0.5, 0.35], roughness: [0.4, 0.45],
    envMapIntensity: [1.05, 0.5],
  },
  // 保温层（铝皮包裹）
  insulation: {
    dark: '#a8a296', light: '#ccc8be', metalness: [0.45, 0.3], roughness: [0.5, 0.55],
    envMapIntensity: [0.95, 0.45],
  },
  // 混凝土结构/框架
  concrete: {
    dark: '#5e6266', light: '#9a9c9e', metalness: [0.05, 0.03], roughness: [0.92, 0.9],
    envMapIntensity: [0.35, 0.3],
  },
  concretePad: {
    dark: '#484c50', light: '#888a8c', metalness: [0.04, 0.03], roughness: [0.95, 0.92],
    envMapIntensity: [0.3, 0.28],
  },
  asphalt: {
    dark: '#2b2e33', light: '#66686b', metalness: [0.03, 0.02], roughness: [0.98, 0.96],
    envMapIntensity: [0.22, 0.24],
  },
  // 钢结构（管廊桁架/梯子/栏杆）
  structure: {
    dark: '#6a7076', light: '#a4a8ab', metalness: [0.72, 0.45], roughness: [0.52, 0.55],
    envMapIntensity: [0.8, 0.4],
  },
  structureDark: {
    dark: '#464b50', light: '#828689', metalness: [0.7, 0.42], roughness: [0.58, 0.6],
    envMapIntensity: [0.7, 0.36],
  },
  // 管道镀锌钢
  pipeSteel: {
    dark: '#9aa2a8', light: '#c4c8cc', metalness: [0.8, 0.5], roughness: [0.36, 0.42],
    envMapIntensity: [1.0, 0.5],
  },
  // 检修红 / 消防红
  paintRed: {
    dark: '#8a3226', light: '#b0503c', metalness: [0.35, 0.25], roughness: [0.5, 0.55],
    envMapIntensity: [0.6, 0.35],
  },
  paintYellow: {
    dark: '#b8901e', light: '#d8b43a', metalness: [0.35, 0.25], roughness: [0.5, 0.55],
    envMapIntensity: [0.6, 0.35],
  },
  // 加热炉炉体（锈蚀钢板）
  furnaceShell: {
    dark: '#7a6252', light: '#a8907e', metalness: [0.4, 0.3], roughness: [0.62, 0.64],
    envMapIntensity: [0.7, 0.4],
  },
  furnaceRust: {
    dark: '#5a4130', light: '#8a6a52', metalness: [0.3, 0.24], roughness: [0.78, 0.76],
    envMapIntensity: [0.55, 0.35],
  },
  // 炉管 / 转油线（高温合金，氧化色）
  tubeAlloy: {
    dark: '#6a5a4c', light: '#9a8878', metalness: [0.8, 0.5], roughness: [0.42, 0.48],
    envMapIntensity: [0.9, 0.45],
  },
  // 催化剂
  catalyst: {
    dark: '#b0a088', light: '#c8bca4', metalness: [0.08, 0.06], roughness: [0.85, 0.82],
    envMapIntensity: [0.4, 0.35],
  },
  catalystBed: {
    dark: '#8a8478', light: '#a8a296', metalness: [0.06, 0.05], roughness: [0.9, 0.88],
    envMapIntensity: [0.35, 0.32],
  },
  // 瓷球支撑
  ceramic: {
    dark: '#c8c2b4', light: '#ddd8cc', metalness: [0.04, 0.03], roughness: [0.6, 0.6],
    envMapIntensity: [0.5, 0.4],
  },
  // 硫磺
  sulfur: {
    dark: '#c8a020', light: '#e0c040', metalness: [0.15, 0.1], roughness: [0.5, 0.5],
    envMapIntensity: [0.6, 0.4], emissive: '#8a6a10', emissiveIntensity: [0.25, 0.1],
  },
  // 玻璃（控制室窗，黄昏泛光）
  glassWarm: {
    dark: '#3a3830', light: '#8a98a8', metalness: [0.2, 0.15], roughness: [0.2, 0.2],
    envMapIntensity: [0.8, 0.5], emissive: '#ffb763', emissiveIntensity: [0.55, 0.06],
  },
  // 建筑墙体
  building: {
    dark: '#6e7076', light: '#b0b2b6', metalness: [0.2, 0.15], roughness: [0.7, 0.7],
    envMapIntensity: [0.5, 0.35],
  },
  buildingDark: {
    dark: '#3e4147', light: '#7e8286', metalness: [0.24, 0.18], roughness: [0.72, 0.7],
    envMapIntensity: [0.45, 0.32],
  },
  // 钠灯（黄昏点光源观感）
  lamp: {
    dark: '#ffb763', light: '#d8dde2', metalness: [0.05, 0.04], roughness: [0.4, 0.45],
    envMapIntensity: [0.3, 0.3], emissive: '#ffb055', emissiveIntensity: [2.6, 0.15],
  },
  // 指示灯
  ledGreen: {
    dark: '#2a5a3a', light: '#4a8a5a', metalness: [0.1, 0.08], roughness: [0.4, 0.45],
    envMapIntensity: [0.3, 0.3], emissive: '#3aff88', emissiveIntensity: [1.8, 0.3],
  },
  ledAmber: {
    dark: '#6a4a18', light: '#8a7a3a', metalness: [0.1, 0.08], roughness: [0.4, 0.45],
    envMapIntensity: [0.3, 0.3], emissive: '#ffb020', emissiveIntensity: [1.8, 0.3],
  },
  // 火焰（再生器窥孔/炉膛/火炬共用基色，运行时调强度）
  ember: {
    dark: '#ff7a28', light: '#ff9a4a', metalness: [0.0, 0.0], roughness: [1, 1],
    envMapIntensity: [0.1, 0.1], emissive: '#ff6a14', emissiveIntensity: [2.4, 0.6],
  },
};

const color = (hex) => new THREE.Color(hex.trim());

export function createMaterials() {
  const materials = {};
  const list = [];
  for (const [key, spec] of Object.entries(SPECS)) {
    const mat = new THREE.MeshStandardMaterial({
      color: color(spec.dark),
      metalness: spec.metalness[0],
      roughness: spec.roughness[0],
      envMapIntensity: spec.envMapIntensity[0],
    });
    if (spec.emissive) {
      mat.emissive = color(spec.emissive);
      mat.emissiveIntensity = spec.emissiveIntensity[0];
    }
    mat.userData.spec = spec;
    materials[key] = mat;
    list.push(mat);
  }
  // 介质管材：每条介质一个管材质（流动模式下统一加自发光）
  const pipeMats = {};
  for (const [key, m] of Object.entries(MEDIUM)) {
    const mat = new THREE.MeshStandardMaterial({
      color: color(m.color),
      metalness: 0.55,
      roughness: 0.45,
      envMapIntensity: 0.85,
    });
    mat.userData.isMedium = key;
    mat.userData.flowColor = m.flow;
    pipeMats[key] = mat;
  }

  const applyTheme = (k) => {
    for (const mat of list) {
      const s = mat.userData.spec;
      mat.color.lerpColors(color(s.dark), color(s.light), k);
      mat.metalness = s.metalness[0] + (s.metalness[1] - s.metalness[0]) * k;
      mat.roughness = s.roughness[0] + (s.roughness[1] - s.roughness[0]) * k;
      mat.envMapIntensity = s.envMapIntensity[0] + (s.envMapIntensity[1] - s.envMapIntensity[0]) * k;
      if (s.emissive) mat.emissiveIntensity = s.emissiveIntensity[0] + (s.emissiveIntensity[1] - s.emissiveIntensity[0]) * k;
    }
    for (const mat of Object.values(pipeMats)) {
      const fc = mat.userData.flowColor;
      mat.color.lerpColors(color(MEDIUM[mat.userData.isMedium].color), color('#c8ccd0'), k);
      mat.userData.flowColor = fc;
    }
  };
  return { materials, pipeMats, list, applyTheme };
}
