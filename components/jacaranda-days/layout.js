/** Shared blueprint for the diorama, so every module builds on the same corner. */
import * as THREE from 'three';

export const L = {
  half: 12.4, // slab half size
  roadStart: 7.2, // curb line on +x and +z
  curbR: 1.7, // rounded sidewalk corner radius
  walkY: 0.24, // sidewalk surface height
  roadY: 0.03,
  building: {
    x0: -9.6,
    x1: 0.6,
    z0: -9.6,
    z1: 0.6,
    r: 2.8, // rounded street corner
    baseY: 0.24,
    h: 11.5,
    corniceY: 11.15,
    parapetTop: 12.25,
    groundTop: 4.3,
    firstTop: 7.95,
  },
  trees: [
    {id: 'bench', pos: [-9.95, 4.75], h: 8.3, spread: 5.4, lean: [1.9, 0.05, -0.1], seed: 111, scale: 1.0},
    {id: 'backFar', pos: [-10.55, -10.15], h: 9.4, spread: 4.2, lean: [0.2, 0.03, -0.18], seed: 888, scale: 0.95},
    {id: 'hero', pos: [6.0, -5.2], h: 15.0, spread: 6.7, lean: [-0.32, 0.06, -0.12], seed: 444, scale: 1.34},
    {id: 'left', pos: [-11.0, -2.55], h: 8.8, spread: 4.7, lean: [0.35, 0.03, 0.08], seed: 555, scale: 1.02},
    {id: 'backLeft', pos: [-6.6, -11.0], h: 9.6, spread: 4.8, lean: [-0.08, 0.03, -0.28], seed: 666, scale: 1.04},
    {id: 'backRight', pos: [3.5, -10.9], h: 10.8, spread: 5.3, lean: [0.16, 0.04, -0.22], seed: 777, scale: 1.12},
  ],
  bench: {x: -7.75, z: 3.95, rot: 0.03}, // faces the street (+z)
  rack: {x: -5.15, z: 2.65, rot: -0.22},
  pot: {x: -4.05, z: 2.35},
  board: {x: 3.85, z: 2.35, rot: -0.62},
  bike: {x: 2.55, z: 4.55, rot: 1.18},
  lamps: [
    {x: -10.35, z: 6.35},
    {x: -1.9, z: 6.6},
    {x: 6.75, z: 2.4},
    {x: 6.5, z: -7.5},
  ],
};

/** Plan shape (in shape space: y = -z) of the building footprint with its rounded corner. */
export function buildingPlan(inset = 0) {
  const {x0, x1, z0, z1, r} = L.building;
  const a = x0 + inset;
  const b = x1 - inset;
  const c = z0 + inset;
  const d = z1 - inset;
  const rr = Math.max(0.05, r - inset);
  const s = new THREE.Shape();
  s.moveTo(a, -d);
  s.lineTo(b - rr, -d);
  s.absarc(b - rr, -d + rr, rr, -Math.PI / 2, 0, false);
  s.lineTo(b, -c);
  s.lineTo(a, -c);
  s.closePath();
  return s;
}

