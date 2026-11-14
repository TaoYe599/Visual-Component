import * as THREE from 'three';

/**
 * A small, explicit material system. Every surface carries both the night and
 * the white-model palette so the theme switch can interpolate instead of
 * replacing meshes in the middle of an interaction.
 */
const MATERIAL_SPECS = {
  shell: {
    dark: '#303b42', light: '#c8c3b9', metalness: [0.64, 0.08], roughness: [0.42, 0.66],
    envMapIntensity: [1.05, 0.2],
  },
  shellDark: {
    dark: '#151e24', light: '#98948b', metalness: [0.7, 0.12], roughness: [0.5, 0.72],
    envMapIntensity: [0.95, 0.16],
  },
  shellMid: {
    dark: '#48565d', light: '#aaa69d', metalness: [0.52, 0.06], roughness: [0.46, 0.7],
    envMapIntensity: [0.9, 0.16],
  },
  shellLight: {
    dark: '#7a878b', light: '#d3cec4', metalness: [0.46, 0.03], roughness: [0.4, 0.62],
    envMapIntensity: [1, 0.2],
  },
  steel: {
    dark: '#718187', light: '#817d75', metalness: [0.92, 0.26], roughness: [0.28, 0.5],
    envMapIntensity: [1.25, 0.28],
  },
  darkSteel: {
    dark: '#090e12', light: '#615e58', metalness: [0.82, 0.12], roughness: [0.36, 0.68],
    envMapIntensity: [1.1, 0.16],
  },
  chrome: {
    dark: '#9eacaf', light: '#c4beb2', metalness: [1, 0.5], roughness: [0.17, 0.4],
    envMapIntensity: [1.25, 0.38],
  },
  copper: {
    dark: '#825035', light: '#ad785a', metalness: [0.88, 0.2], roughness: [0.33, 0.56],
    envMapIntensity: [1.2, 0.34],
  },
  pipe: {
    dark: '#9d5a36', light: '#bd8261', metalness: [0.48, 0.08], roughness: [0.48, 0.62],
    envMapIntensity: [0.85, 0.22],
  },
  lagging: {
    dark: '#b8864e', light: '#decbb7', metalness: [0.12, 0.02], roughness: [0.78, 0.86],
    envMapIntensity: [0.45, 0.12],
  },
  rubber: {
    dark: '#101518', light: '#625f59', metalness: [0.05, 0.02], roughness: [0.88, 0.92],
    envMapIntensity: [0.35, 0.08],
  },
  glass: {
    dark: '#061a20', light: '#a6cecb', metalness: [0.2, 0.02], roughness: [0.08, 0.2],
    envMapIntensity: [1.6, 0.5], transparent: true, opacity: [0.7, 0.58],
  },
  glow: {
    dark: '#03252d', light: '#a3d3d1', metalness: [0.1, 0], roughness: [0.24, 0.4],
    envMapIntensity: [0.25, 0.08], emissive: '#65eaff', emissiveIntensity: [2.6, 0.46],
  },
  glowHot: {
    dark: '#2b1205', light: '#e0cdbf', metalness: [0.1, 0], roughness: [0.28, 0.4],
    envMapIntensity: [0.2, 0.08], emissive: '#ff9f4d', emissiveIntensity: [2.2, 0.38],
  },
  glowWhite: {
    dark: '#22272a', light: '#f2eee4', metalness: [0.1, 0], roughness: [0.3, 0.5],
    envMapIntensity: [0.2, 0.2], emissive: '#fff4db', emissiveIntensity: [2.5, 0.2],
  },
  terrain: {
    dark: '#0b1217', light: '#d4d1c8', metalness: [0.18, 0.02], roughness: [0.92, 0.88],
    envMapIntensity: [0.4, 0.1],
  },
  terrainFar: {
    dark: '#0a0f13', light: '#c4c0b6', metalness: [0.08, 0.01], roughness: [0.98, 0.95],
    envMapIntensity: [0.25, 0.06],
  },
  line: {
    dark: '#70d8e7', light: '#55777c', metalness: [0.2, 0.05], roughness: [0.4, 0.6],
    envMapIntensity: [0.2, 0.1], emissive: '#0b6871', emissiveIntensity: [0.45, 0.02],
  },
};

const color = (hex) => new THREE.Color(hex);

function hazardTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0a0e10';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#c89642';
  for (let x = -160; x < 660; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x, 128);
    ctx.lineTo(x + 48, 0);
    ctx.lineTo(x + 96, 0);
    ctx.lineTo(x + 48, 128);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  for (let i = 0; i < 70; i++) {
    ctx.fillRect(Math.random() * 512, Math.random() * 128, 2, 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 1);
  texture.anisotropy = 8;
  return texture;
}

function grateTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(180,195,198,0.32)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 256; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(230,240,240,0.4)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1, 1, 254, 254);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(18, 2);
  texture.anisotropy = 8;
  return texture;
}

function signageTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#11191c';
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = '#7de8f4';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 988, 220);
  ctx.fillStyle = '#7de8f4';
  ctx.font = '600 52px monospace';
  ctx.fillText('UEG  //  PLANETARY ENGINE 07', 54, 105);
  ctx.fillStyle = 'rgba(230,241,240,0.74)';
  ctx.font = '36px monospace';
  ctx.fillText('太行山阵列  ·  NORTH CHINA ARRAY', 54, 169);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e7b060';
  ctx.font = '700 96px monospace';
  ctx.fillText('PE-07', 973, 193);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function numberTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0f171a';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(111,225,238,0.45)';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, 232, 232);
  ctx.fillStyle = '#d7e5e4';
  ctx.textAlign = 'center';
  ctx.font = '700 152px monospace';
  ctx.fillText('07', 128, 174);
  ctx.fillStyle = '#e4a755';
  ctx.font = '600 23px monospace';
  ctx.fillText('PLANETARY', 128, 217);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export function createMaterials() {
  const materials = {};
  const entries = [];
  const textures = {
    hazard: hazardTexture(),
    grate: grateTexture(),
    sign: signageTexture(),
    number: numberTexture(),
  };

  for (const [name, spec] of Object.entries(MATERIAL_SPECS)) {
    const material = new THREE.MeshStandardMaterial({
      color: spec.dark,
      metalness: spec.metalness[0],
      roughness: spec.roughness[0],
      envMapIntensity: spec.envMapIntensity[0],
      emissive: spec.emissive || '#000000',
      emissiveIntensity: spec.emissiveIntensity?.[0] || 0,
      transparent: !!spec.transparent,
      opacity: spec.opacity?.[0] ?? 1,
      depthWrite: !spec.transparent,
      side: THREE.FrontSide,
    });
    materials[name] = material;
    entries.push({
      material,
      darkColor: color(spec.dark),
      lightColor: color(spec.light),
      darkEmissive: spec.emissive ? color(spec.emissive) : null,
      lightEmissive: spec.emissive ? color(spec.emissive).offsetHSL(0.06, -0.28, 0.08) : null,
      darkMetalness: spec.metalness[0],
      lightMetalness: spec.metalness[1],
      darkRoughness: spec.roughness[0],
      lightRoughness: spec.roughness[1],
      darkEnv: spec.envMapIntensity[0],
      lightEnv: spec.envMapIntensity[1],
      darkEmissiveIntensity: spec.emissiveIntensity?.[0] || 0,
      lightEmissiveIntensity: spec.emissiveIntensity?.[1] || 0,
      darkOpacity: spec.opacity?.[0] ?? 1,
      lightOpacity: spec.opacity?.[1] ?? 1,
    });
  }

  // Textured surfaces are intentionally kept outside the interpolated palette:
  // warning chevrons and deck grating must stay legible in both themes.
  materials.hazard = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: textures.hazard,
    metalness: 0.28,
    roughness: 0.62,
    envMapIntensity: 0.5,
  });
  materials.grate = new THREE.MeshStandardMaterial({
    color: '#6e7a7d',
    map: textures.grate,
    metalness: 0.65,
    roughness: 0.48,
    transparent: true,
    alphaTest: 0.08,
    side: THREE.DoubleSide,
  });
  materials.sign = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: textures.sign,
    emissive: '#7de8f4',
    emissiveMap: textures.sign,
    emissiveIntensity: 0.45,
    roughness: 0.4,
    metalness: 0.2,
  });
  materials.number = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: textures.number,
    emissive: '#8debfa',
    emissiveMap: textures.number,
    emissiveIntensity: 0.2,
    roughness: 0.52,
    metalness: 0.22,
  });

  const theme = {
    value: 0,
    materials,
    entries,
    textures,
    apply(value) {
      const t = THREE.MathUtils.clamp(value, 0, 1);
      this.value = t;
      for (const entry of entries) {
        const m = entry.material;
        m.color.copy(entry.darkColor).lerp(entry.lightColor, t);
        m.metalness = THREE.MathUtils.lerp(entry.darkMetalness, entry.lightMetalness, t);
        m.roughness = THREE.MathUtils.lerp(entry.darkRoughness, entry.lightRoughness, t);
        m.envMapIntensity = THREE.MathUtils.lerp(entry.darkEnv, entry.lightEnv, t);
        if (entry.darkEmissive) {
          m.emissive.copy(entry.darkEmissive).lerp(entry.lightEmissive, t);
          m.emissiveIntensity = THREE.MathUtils.lerp(
            entry.darkEmissiveIntensity,
            entry.lightEmissiveIntensity,
            t,
          );
        }
        if (m.transparent) m.opacity = THREE.MathUtils.lerp(entry.darkOpacity, entry.lightOpacity, t);
      }
      materials.sign.emissiveIntensity = THREE.MathUtils.lerp(0.45, 0.06, t);
      materials.grate.color.set(t > 0.5 ? '#9b948a' : '#6e7a7d');
    },
    setEnvMap(envMap) {
      for (const material of Object.values(materials)) {
        if (material.isMeshStandardMaterial) material.envMap = envMap;
      }
    },
    dispose() {
      for (const material of Object.values(materials)) material.dispose();
      for (const texture of Object.values(textures)) texture.dispose();
    },
  };
  return theme;
}

export function screenSpaceSize(object, camera) {
  const box = new THREE.Box3().setFromObject(object);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const halfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  return (sphere.radius * 2) / (2 * sphere.center.distanceTo(camera.position) * halfHeight);
}
