import * as THREE from 'three';

/**
 * De'Longhi Dedica EC685 材质系统。
 * 每种表面同时携带深色（工作室夜景）与浅色（白模技术图）两套参数，
 * 主题切换时按 themeK 插值，不在交互中途替换材质实例。
 * 颜色取自实机照片：EC685.M 不锈钢拉丝外壳、黑色 ABS 塑料、镀铬冲煮头/手柄、
 * 铝加热块、白色硅胶水管、透明水箱、橙色除垢灯、白色 LED 按键灯。
 */
const SPECS = {
  // 不锈钢拉丝外壳（侧板/背板/顶盖）
  steel: {
    dark: '#8d959b', light: '#cbc4b2', metalness: [0.92, 0.28], roughness: [0.34, 0.52],
    envMapIntensity: [1.25, 0.3],
  },
  steelBrushed: {
    dark: '#79828a', light: '#c1b9a4', metalness: [0.78, 0.24], roughness: [0.55, 0.66],
    envMapIntensity: [0.6, 0.24],
  },
  // 深色塑料（前面板、底座、水箱槽框、旋钮）
  plastic: {
    dark: '#191c1f', light: '#8f8a79', metalness: [0.12, 0.04], roughness: [0.55, 0.7],
    envMapIntensity: [0.55, 0.14],
  },
  plasticMatte: {
    dark: '#22262a', light: '#a19a86', metalness: [0.08, 0.03], roughness: [0.68, 0.8],
    envMapIntensity: [0.5, 0.12],
  },
  // 亮黑 ABS（手柄、旋钮、奶泡器）
  absBlack: {
    dark: '#0d0f12', light: '#6e695a', metalness: [0.2, 0.05], roughness: [0.4, 0.6],
    envMapIntensity: [0.7, 0.16],
  },
  // 镀铬（冲煮头外圈、手柄卡口、咖啡出口、蒸汽管）
  chrome: {
    dark: '#aeb9bd', light: '#d0c9b8', metalness: [1.0, 0.5], roughness: [0.14, 0.38],
    envMapIntensity: [1.35, 0.42],
  },
  // 铝加热块本体（5513220931 铸铝）
  aluminium: {
    dark: '#95999e', light: '#c6bfa9', metalness: [0.86, 0.3], roughness: [0.4, 0.58],
    envMapIntensity: [1.05, 0.3],
  },
  aluminiumCast: {
    dark: '#6f747a', light: '#b2ab96', metalness: [0.8, 0.24], roughness: [0.62, 0.75],
    envMapIntensity: [0.9, 0.24],
  },
  // 铜加热元件引脚 / 接线端子
  copper: {
    dark: '#9a5a3a', light: '#b98a68', metalness: [0.9, 0.24], roughness: [0.34, 0.55],
    envMapIntensity: [1.15, 0.32],
  },
  // 钢结构件（底盘、塔架、卡扣）
  frameSteel: {
    dark: '#4d545a', light: '#a5a29a', metalness: [0.8, 0.2], roughness: [0.48, 0.66],
    envMapIntensity: [0.85, 0.22],
  },
  frameDark: {
    dark: '#2a3035', light: '#8b8880', metalness: [0.7, 0.14], roughness: [0.55, 0.7],
    envMapIntensity: [0.7, 0.18],
  },
  // 螺丝（内六角/十字/防盗梅花）
  screwSteel: {
    dark: '#b8bfc4', light: '#a8a59c', metalness: [1.0, 0.42], roughness: [0.22, 0.46],
    envMapIntensity: [1.3, 0.4],
  },
  screwBlack: {
    dark: '#3a3f44', light: '#8f8c85', metalness: [0.85, 0.3], roughness: [0.3, 0.5],
    envMapIntensity: [0.95, 0.3],
  },
  // 白色硅胶水管（实机为半透明白硅胶）
  silicone: {
    dark: '#c8ccce', light: '#e6e4dc', metalness: [0.05, 0.02], roughness: [0.5, 0.66],
    envMapIntensity: [0.5, 0.16],
  },
  // 黑色高压管（泵出口）
  hose: {
    dark: '#14161a', light: '#7d7b75', metalness: [0.1, 0.03], roughness: [0.52, 0.68],
    envMapIntensity: [0.45, 0.12],
  },
  // 橡胶（脚垫、密封圈、卡扣护套）
  rubber: {
    dark: '#101215', light: '#7a776f', metalness: [0.04, 0.02], roughness: [0.9, 0.92],
    envMapIntensity: [0.3, 0.08],
  },
  // 水箱透明 PET
  tankGlass: {
    dark: '#9fb9c0', light: '#b8cfcd', metalness: [0.1, 0.02], roughness: [0.1, 0.24],
    envMapIntensity: [1.4, 0.4], transparent: true, opacity: [0.32, 0.4],
  },
  // 水箱里的水
  water: {
    dark: '#3e6f86', light: '#8fb8bd', metalness: [0.05, 0.02], roughness: [0.15, 0.3],
    envMapIntensity: [0.9, 0.3], transparent: true, opacity: [0.55, 0.55],
  },
  // PCB 与电子元件
  pcb: {
    dark: '#153a28', light: '#7f9a86', metalness: [0.2, 0.05], roughness: [0.6, 0.74],
    envMapIntensity: [0.4, 0.12],
  },
  chip: {
    dark: '#0b0d0f', light: '#6b6963', metalness: [0.3, 0.08], roughness: [0.5, 0.66],
    envMapIntensity: [0.5, 0.12],
  },
  // 白色 LED 按键灯（B2/B4/B6）
  ledWhite: {
    dark: '#f5f6f7', light: '#efece4', metalness: [0.05, 0.02], roughness: [0.3, 0.5],
    envMapIntensity: [0.2, 0.1], emissive: '#eaf3ff', emissiveIntensity: [0.35, 0.06],
  },
  // 橙色除垢灯 B7
  ledOrange: {
    dark: '#3a1e08', light: '#e0cdbf', metalness: [0.05, 0.02], roughness: [0.3, 0.5],
    envMapIntensity: [0.2, 0.1], emissive: '#ff8a1e', emissiveIntensity: [0.5, 0.1],
  },
  // 咖啡液
  coffee: {
    dark: '#2e1a0e', light: '#6b4226', metalness: [0.05, 0.02], roughness: [0.2, 0.4],
    envMapIntensity: [0.5, 0.2], transparent: true, opacity: [0.92, 0.9],
  },
  milk: {
    dark: '#e8e2d8', light: '#f4f1ea', metalness: [0.02, 0.02], roughness: [0.35, 0.5],
    envMapIntensity: [0.4, 0.15], transparent: true, opacity: [0.94, 0.94],
  },
  // 白模主题下的地面
  ground: {
    dark: '#0d1013', light: '#d8d5cc', metalness: [0.2, 0.02], roughness: [0.9, 0.88],
    envMapIntensity: [0.35, 0.1],
  },
  accent: {
    dark: '#e8590c', light: '#c2410c', metalness: [0.3, 0.05], roughness: [0.4, 0.6],
    envMapIntensity: [0.4, 0.15], emissive: '#c2410c', emissiveIntensity: [0.35, 0.12],
  },
};

const color = (hex) => new THREE.Color(hex);

/** 钢板拉丝纹理：极细的横向条纹 + 轻微噪点。 */
function brushedTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y++) {
    const v = 236 + Math.floor(Math.sin(y * 2.7) * 6 + (Math.random() - 0.5) * 26);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 512, 1);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  for (let i = 0; i < 260; i++) {
    ctx.fillRect(Math.random() * 512, Math.random() * 512, Math.random() * 40 + 6, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/** 温杯盘上密集的横向防滑棱。 */
function cupRailTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) {
    ctx.fillStyle = y % 16 === 0 ? '#b9b9b9' : '#f2f2f2';
    ctx.fillRect(0, y, 64, 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createMaterials() {
  const brushed = brushedTexture();
  const rail = cupRailTexture();
  const materials = {};
  const list = [];
  for (const [key, spec] of Object.entries(SPECS)) {
    const mat = new THREE.MeshStandardMaterial({
      color: color(spec.dark),
      metalness: spec.metalness[0],
      roughness: spec.roughness[0],
      envMapIntensity: spec.envMapIntensity[0],
    });
    if (spec.transparent) {
      mat.transparent = true;
      mat.opacity = spec.opacity[0];
    }
    if (spec.emissive) {
      mat.emissive = color(spec.emissive);
      mat.emissiveIntensity = spec.emissiveIntensity[0];
    }
    mat.userData.spec = spec;
    materials[key] = mat;
    list.push(mat);
  }
  // 只有外壳类材质用拉丝纹理，避免所有金属共享同一张图
  materials.steel.map = brushed;
  materials.steelBrushed.map = brushed;
  materials.steelBrushed.map.repeat.set(1.2, 1.2);
  materials.cupRail = materials.chrome; // 温杯盘用镀铬材质 + 棱纹理（在模型里单独设 map）

  /**
   * themeK: 0 = 深色工作室, 1 = 白模技术图。
   * 返回当前帧插值后的状态，供环境与灯光同步过渡。
   */
  const applyTheme = (k) => {
    for (const mat of list) {
      const s = mat.userData.spec;
      mat.color.lerpColors(color(s.dark), color(s.light), k);
      mat.metalness = s.metalness[0] + (s.metalness[1] - s.metalness[0]) * k;
      mat.roughness = s.roughness[0] + (s.roughness[1] - s.roughness[0]) * k;
      mat.envMapIntensity = s.envMapIntensity[0] + (s.envMapIntensity[1] - s.envMapIntensity[0]) * k;
      if (s.transparent) mat.opacity = s.opacity[0] + (s.opacity[1] - s.opacity[0]) * k;
      if (s.emissive) mat.emissiveIntensity = s.emissiveIntensity[0] + (s.emissiveIntensity[1] - s.emissiveIntensity[0]) * k;
    }
  };
  return { materials, list, applyTheme, textures: { brushed, rail } };
}
