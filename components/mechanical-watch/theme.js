import * as THREE from 'three';
import { brushedTexture, genevaTexture, perlageTexture } from './geometry.js';

const SPECS = {
  polishedSteel: { dark: '#c2d0d2', light: '#f1efe7', metal: [1, 0.28], rough: [0.16, 0.42], env: [1.35, 0.5] },
  brushedSteel: { dark: '#78898d', light: '#d4d2ca', metal: [0.94, 0.18], rough: [0.34, 0.58], env: [1.1, 0.34], map: 'brushed' },
  satinSteel: { dark: '#a4b3b5', light: '#e3e0d7', metal: [0.88, 0.16], rough: [0.28, 0.52], env: [1.1, 0.38] },
  darkSteel: { dark: '#17232a', light: '#777a75', metal: [0.84, 0.12], rough: [0.38, 0.66], env: [0.9, 0.22] },
  rhodium: { dark: '#a8b3b3', light: '#d8d6cd', metal: [0.92, 0.2], rough: [0.31, 0.55], env: [1.05, 0.35], map: 'perlage' },
  bridge: { dark: '#b6c0be', light: '#e4e0d5', metal: [0.92, 0.16], rough: [0.27, 0.5], env: [1.15, 0.36], map: 'geneva' },
  brass: { dark: '#b49352', light: '#d6c69f', metal: [0.9, 0.16], rough: [0.29, 0.52], env: [1.15, 0.34] },
  gold: { dark: '#d6b166', light: '#e9d9ad', metal: [0.94, 0.18], rough: [0.22, 0.44], env: [1.25, 0.42] },
  copper: { dark: '#a86443', light: '#c8a68d', metal: [0.82, 0.1], rough: [0.34, 0.6], env: [0.9, 0.24] },
  bluedSteel: { dark: '#163e68', light: '#7e97a6', metal: [0.92, 0.22], rough: [0.2, 0.42], env: [1.3, 0.4] },
  ruby: { dark: '#a30d45', light: '#dca2ae', metal: [0.12, 0.02], rough: [0.13, 0.3], env: [1.1, 0.4], emissive: '#5d001e', glow: [0.36, 0.04] },
  lume: { dark: '#a4f2df', light: '#d4ece3', metal: [0.05, 0], rough: [0.28, 0.48], env: [0.35, 0.15], emissive: '#55e6cc', glow: [1.8, 0.12] },
  dial: { dark: '#071620', light: '#d9d7cf', metal: [0.42, 0.05], rough: [0.38, 0.62], env: [0.7, 0.2] },
  black: { dark: '#05090c', light: '#565a56', metal: [0.25, 0.02], rough: [0.5, 0.74], env: [0.5, 0.16] },
  gasket: { dark: '#11191c', light: '#696c67', metal: [0.02, 0], rough: [0.88, 0.9], env: [0.15, 0.08] },
  slot: { dark: '#020406', light: '#3e4442', metal: [0.1, 0], rough: [0.8, 0.85], env: [0.1, 0.05] },
  cyan: { dark: '#67e8e0', light: '#88bdb8', metal: [0.35, 0.04], rough: [0.22, 0.4], env: [0.6, 0.2], emissive: '#2ed7cf', glow: [1.35, 0.1] },
};

export function createMaterials() {
  const textures = {
    brushed: brushedTexture(),
    geneva: genevaTexture(),
    perlage: perlageTexture(),
  };
  const materials = {};
  const entries = [];
  for (const [name, spec] of Object.entries(SPECS)) {
    const material = new THREE.MeshStandardMaterial({
      color: spec.dark,
      metalness: spec.metal[0],
      roughness: spec.rough[0],
      envMapIntensity: spec.env[0],
      map: spec.map ? textures[spec.map] : null,
      emissive: spec.emissive || '#000000',
      emissiveIntensity: spec.glow?.[0] || 0,
    });
    materials[name] = material;
    entries.push({ material, spec });
  }
  materials.glass = new THREE.MeshPhysicalMaterial({
    color: '#9ddbe2',
    metalness: 0,
    roughness: 0.06,
    transparent: true,
    opacity: 0.09,
    depthWrite: false,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.4,
    side: THREE.DoubleSide,
  });
  materials.ghost = new THREE.MeshBasicMaterial({
    color: '#74e5df',
    transparent: true,
    opacity: 0.07,
    depthWrite: false,
    wireframe: true,
  });
  return {
    materials,
    textures,
    setTheme(k) {
      for (const { material, spec } of entries) {
        material.color.set(spec.dark).lerp(new THREE.Color(spec.light), k);
        material.metalness = THREE.MathUtils.lerp(spec.metal[0], spec.metal[1], k);
        material.roughness = THREE.MathUtils.lerp(spec.rough[0], spec.rough[1], k);
        material.envMapIntensity = THREE.MathUtils.lerp(spec.env[0], spec.env[1], k);
        if (spec.glow) material.emissiveIntensity = THREE.MathUtils.lerp(spec.glow[0], spec.glow[1], k);
      }
      materials.glass.color.set('#91d9e1').lerp(new THREE.Color('#f7f5ee'), k);
      materials.glass.opacity = THREE.MathUtils.lerp(0.09, 0.055, k);
      materials.glass.envMapIntensity = THREE.MathUtils.lerp(1.4, 0.55, k);
    },
  };
}
