import * as THREE from 'three';
import {canvasTex, normalFromHeight, grain, rng, TAU, canvasRoundRect} from './geometry.js';

/** Uniforms shared by the wind-sway shaders (canopy + its shadow pass). */
export const windUniforms = {
  uTime: {value: 0},
  uWind: {value: 1},
};

function woodTexture(base, streak, accent, seed) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    const r = rng(seed);
    for (let i = 0; i < 220; i++) {
      const x = r() * w;
      g.strokeStyle = `rgba(${streak},${0.05 + r() * 0.14})`;
      g.lineWidth = 0.6 + r() * 2.2;
      g.beginPath();
      g.moveTo(x, 0);
      for (let y = 0; y < h; y += 32) g.lineTo(x + Math.sin(y * 0.02 + i) * 4 + (r() - 0.5) * 2, y);
      g.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const x = r() * w;
      const y = r() * h;
      g.strokeStyle = `rgba(${accent},0.25)`;
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(x, y, 4 + r() * 10, 14 + r() * 26, 0, 0, TAU);
      g.stroke();
    }
    grain(g, w, h, 0.04, seed + 3);
  });
}

function woodHeight(seed) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 256, 256);
  const r = rng(seed);
  for (let i = 0; i < 700; i++) {
    g.fillStyle = `rgba(${r() > 0.5 ? 110 : 160},${r() > 0.5 ? 110 : 160},${r() > 0.5 ? 110 : 160},0.25)`;
    g.fillRect(r() * 256, r() * 256, 1, 6 + r() * 30);
  }
  return c;
}

export function buildMaterials(T) {
  const rep = (tex, x, y = x, rot = 0) => {
    const t = tex.clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(x, y);
    t.rotation = rot;
    t.needsUpdate = true;
    return t;
  };
  const rough = (base, amount, seed) => {
    // grayscale roughness variation to keep surfaces from looking plastic
    return canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = `rgb(${base},${base},${base})`;
      g.fillRect(0, 0, w, h);
      const r = rng(seed);
      for (let i = 0; i < 6000; i++) {
        const v = base + (r() - 0.5) * amount;
        g.fillStyle = `rgba(${v},${v},${v},0.5)`;
        g.fillRect(r() * w, r() * h, 1.5, 1.5);
      }
    }, {colorSpace: THREE.NoColorSpace});
  };

  const pavingMap = rep(T.paving, 0.5, 0.5);
  const pavingN = rep(T.pavingN, 0.5, 0.5);
  const asphaltMap = rep(T.asphalt, 0.18, 0.18);
  const asphaltN = rep(T.asphaltN, 0.18, 0.18);
  const plasterMap = rep(T.plaster, 0.32, 0.32);
  const plasterN = rep(T.plasterN, 0.32, 0.32);
  const corrMap = rep(T.corrugated, 5, 1.2);
  const corrN = rep(T.corrugatedN, 5, 1.2);

  const purpleWood = woodTexture('#8a63a8', '58,40,72', '198,166,222', 61);
  const walnutWood = woodTexture('#4b3527', '28,18,12', '92,64,44', 71);

  const M = {};

  M.stucco = new THREE.MeshStandardMaterial({
    map: plasterMap,
    normalMap: plasterN,
    normalScale: new THREE.Vector2(0.35, 0.35),
    color: 0xf2e8d6,
    roughness: 0.94,
    metalness: 0,
    envMapIntensity: 0.35,
  });
  M.stuccoLight = new THREE.MeshStandardMaterial({
    map: plasterMap,
    normalMap: plasterN,
    normalScale: new THREE.Vector2(0.25, 0.25),
    color: 0xf7efdf,
    roughness: 0.9,
    metalness: 0,
    envMapIntensity: 0.35,
  });
  M.stuccoDouble = new THREE.MeshStandardMaterial({
    map: plasterMap,
    normalMap: plasterN,
    normalScale: new THREE.Vector2(0.25, 0.25),
    color: 0xf7efdf,
    roughness: 0.9,
    metalness: 0,
    envMapIntensity: 0.35,
    side: THREE.DoubleSide,
  });
  M.stone = new THREE.MeshStandardMaterial({
    map: pavingMap,
    normalMap: pavingN,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: rough(210, 26, 5),
    roughness: 0.9,
    metalness: 0,
    color: 0xdcd2bf,
    envMapIntensity: 0.3,
  });
  M.stoneSide = new THREE.MeshStandardMaterial({color: 0xcfc3ae, roughness: 0.95, metalness: 0});
  M.asphalt = new THREE.MeshStandardMaterial({
    map: asphaltMap,
    normalMap: asphaltN,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.98,
    metalness: 0.02,
    color: 0x9aa0a6,
    envMapIntensity: 0.15,
  });
  M.curb = new THREE.MeshStandardMaterial({color: 0xc7bda9, roughness: 0.9});
  M.gutter = new THREE.MeshStandardMaterial({color: 0x6f6a60, roughness: 0.96});
  M.paint = new THREE.MeshStandardMaterial({color: 0xe8e2d2, roughness: 0.65, metalness: 0});
  M.grate = new THREE.MeshStandardMaterial({color: 0x2b2d30, roughness: 0.62, metalness: 0.7});
  M.soil = new THREE.MeshStandardMaterial({color: 0x3a2c22, roughness: 1});
  M.earth = new THREE.MeshStandardMaterial({
    map: T.earth,
    roughness: 1,
    metalness: 0,
    color: 0xac8a68,
  });
  M.roots = new THREE.MeshStandardMaterial({color: 0x4a3527, roughness: 0.95});
  M.bark = new THREE.MeshStandardMaterial({color: 0x6a5242, roughness: 0.92, metalness: 0, vertexColors: true});
  M.barkDark = new THREE.MeshStandardMaterial({color: 0x4c3a2e, roughness: 0.95});
  M.ironWhite = new THREE.MeshStandardMaterial({color: 0xf7f2e8, roughness: 0.42, metalness: 0.24, envMapIntensity: 0.7});
  M.ironWhiteRod = new THREE.MeshStandardMaterial({color: 0xf3ede1, roughness: 0.5, metalness: 0.15});
  M.metalBlack = new THREE.MeshStandardMaterial({color: 0x22252a, roughness: 0.38, metalness: 0.72, envMapIntensity: 0.8});
  M.metalDarkSoft = new THREE.MeshStandardMaterial({color: 0x2c3035, roughness: 0.62, metalness: 0.35});
  M.awning = new THREE.MeshStandardMaterial({
    map: corrMap,
    normalMap: corrN,
    normalScale: new THREE.Vector2(0.8, 0.8),
    color: 0x9aa0a8,
    roughness: 0.55,
    metalness: 0.55,
    side: THREE.DoubleSide,
    envMapIntensity: 0.9,
  });
  M.awningEdge = new THREE.MeshStandardMaterial({color: 0x30343a, roughness: 0.5, metalness: 0.5});
  M.filigree = new THREE.MeshStandardMaterial({
    map: T.filigree,
    transparent: false,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
    color: 0xfaf6ec,
    roughness: 0.45,
    metalness: 0.15,
    envMapIntensity: 0.5,
  });
  M.glass = new THREE.MeshPhysicalMaterial({
    color: 0xd7e6ee,
    metalness: 0,
    roughness: 0.08,
    transparent: true,
    opacity: 0.26,
    envMapIntensity: 1.5,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  M.glassDoor = new THREE.MeshPhysicalMaterial({
    color: 0xc9dde6,
    metalness: 0,
    roughness: 0.1,
    transparent: true,
    opacity: 0.32,
    envMapIntensity: 1.4,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  M.interior = new THREE.MeshBasicMaterial({map: T.interior, color: 0xffffff, toneMapped: true});
  M.interior2 = new THREE.MeshBasicMaterial({map: T.interior, color: 0xffffff, toneMapped: true});
  // Cool daylight reflection laid over the warm interior; theme.js fades it at dusk.
  M.sheen = new THREE.MeshBasicMaterial({
    color: 0x9fb7cd,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: true,
  });
  M.woodPurple = new THREE.MeshStandardMaterial({
    map: purpleWood,
    normalMap: normalFromHeight(woodHeight(61), 1.2),
    normalScale: new THREE.Vector2(0.3, 0.3),
    color: 0xddc9ee,
    roughness: 0.62,
    metalness: 0.02,
  });
  M.woodWalnut = new THREE.MeshStandardMaterial({
    map: walnutWood,
    normalMap: normalFromHeight(woodHeight(71), 1.2),
    normalScale: new THREE.Vector2(0.3, 0.3),
    color: 0x8f735f,
    roughness: 0.72,
  });
  M.woodPale = new THREE.MeshStandardMaterial({color: 0xd9c9ae, roughness: 0.8});
  M.ceramic = new THREE.MeshStandardMaterial({color: 0xf6f2e9, roughness: 0.32, metalness: 0.02, envMapIntensity: 0.9});
  M.terracotta = new THREE.MeshStandardMaterial({color: 0xb27150, roughness: 0.86, metalness: 0});
  M.brass = new THREE.MeshStandardMaterial({color: 0xb08b52, roughness: 0.3, metalness: 0.85, envMapIntensity: 1.1});
  M.blackGloss = new THREE.MeshStandardMaterial({color: 0x121417, roughness: 0.18, metalness: 0.4, envMapIntensity: 1.2});
  M.chalk = new THREE.MeshStandardMaterial({map: T.chalk, roughness: 0.95, metalness: 0});
  M.paperStudio = new THREE.MeshStandardMaterial({map: T.studio, roughness: 0.82, metalness: 0, emissiveMap: T.studio, emissive: 0xffb87a, emissiveIntensity: 0});
  M.paperVogue = new THREE.MeshStandardMaterial({map: T.vogue, roughness: 0.82, metalness: 0, emissiveMap: T.vogue, emissive: 0xffb87a, emissiveIntensity: 0});
  M.paperEdge = new THREE.MeshStandardMaterial({color: 0xefe6d2, roughness: 0.95, metalness: 0});
  M.frameDark = new THREE.MeshStandardMaterial({color: 0x2a241f, roughness: 0.45, metalness: 0.25});
  M.numerals = new THREE.MeshBasicMaterial({map: T.numbers, transparent: true, depthWrite: false, toneMapped: false, color: 0x2b2118});
  M.petal = new THREE.MeshStandardMaterial({
    map: T.petal,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0,
    color: 0xffffff,
    vertexColors: false,
  });
  // Lambert keeps the huge alpha-tested flower canopy cheap: no PBR
  // roughness/metalness work per fragment, which matters at this overdraw.
  M.canopy = new THREE.MeshLambertMaterial({
    map: T.flower,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    color: 0xffffff,
    emissive: 0x3a2454,
    emissiveIntensity: 0.08,
  });
  M.leaf = new THREE.MeshLambertMaterial({
    map: T.leaf,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    color: 0x8fa478,
  });
  M.flowerGround = new THREE.MeshLambertMaterial({
    map: T.flower,
    alphaTest: 0.3,
    side: THREE.DoubleSide,
    color: 0xcdb9e0,
  });
  M.bulb = new THREE.MeshBasicMaterial({color: 0xffe6bd, toneMapped: true});
  M.lampGlass = new THREE.MeshBasicMaterial({color: 0xdfe9ff, toneMapped: true, transparent: true, opacity: 0.9});
  M.groundShadow = new THREE.MeshBasicMaterial({color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false});
  M.bikeWhite = new THREE.MeshStandardMaterial({color: 0xefe9dd, roughness: 0.3, metalness: 0.28, envMapIntensity: 0.9});
  M.rubber = new THREE.MeshStandardMaterial({color: 0x2a2927, roughness: 0.92, metalness: 0});
  M.flagCloth = new THREE.MeshStandardMaterial({color: 0xd9ccb4, roughness: 0.9, side: THREE.DoubleSide});

  // Canopy wind sway: applied in object space before the instance matrix.
  const windInject = (shader) => {
    shader.uniforms.uTime = windUniforms.uTime;
    shader.uniforms.uWind = windUniforms.uWind;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWind;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 iPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
          float sway = sin(uTime * 0.85 + iPos.x * 0.55 + iPos.z * 0.37) * 0.055
                     + sin(uTime * 1.63 + iPos.y * 0.9 + iPos.x * 0.2) * 0.028;
          sway *= uWind * (0.45 + max(iPos.y, 0.0) * 0.055);
          transformed.x += sway;
          transformed.z += sway * 0.55;
          transformed.y += sin(uTime * 1.1 + iPos.x * 1.7) * 0.012 * uWind;
        #endif`,
      );
  };
  M.canopy.onBeforeCompile = windInject;
  M.canopy.customProgramCacheKey = () => 'jacaranda-canopy';

  const depth = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: T.flower,
    alphaTest: 0.3,
  });
  depth.onBeforeCompile = windInject;
  depth.customProgramCacheKey = () => 'jacaranda-canopy-depth';
  M.canopyDepth = depth;

  const leafDepth = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, map: T.leaf, alphaTest: 0.4});
  M.leafDepth = leafDepth;

  const filigreeDepth = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, map: T.filigree, alphaTest: 0.32});
  M.filigreeDepth = filigreeDepth;

  M.textures = T;
  return M;
}

/** Animated glow registry: each entry is a MeshBasicMaterial scaled by mood. */
export function makeWindowGlowMaterial(T) {
  return new THREE.MeshBasicMaterial({map: T.interior, color: 0xffffff, toneMapped: true});
}

