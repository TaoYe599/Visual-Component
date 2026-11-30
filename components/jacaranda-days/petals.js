import * as THREE from 'three';
import {rng, rand, TAU, clamp} from './geometry.js';
import {L} from './layout.js';

/**
 * Falling jacaranda petals — one instanced mesh, tumbling in 3D, drifting on
 * a light breeze and respawning from the tree crowns.
 */
export function buildFallingPetals(scene, M, count = 330) {
  const geo = new THREE.PlaneGeometry(0.1, 0.145);
  const mesh = new THREE.InstancedMesh(geo, M.petal, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  scene.add(mesh);

  const r = rng(77123);
  const P = [];
  const dummy = new THREE.Object3D();
  const trees = L.trees;

  function reset(p, initial) {
    const t = trees[Math.floor(r() * trees.length)];
    const ang = r() * TAU;
    const rad = Math.sqrt(r()) * t.spread * 0.75;
    p.x = t.x + Math.cos(ang) * rad + (r() - 0.5) * 1.5;
    p.z = t.z + Math.sin(ang) * rad + (r() - 0.5) * 1.5;
    p.y = initial ? rand(r, 0.5, 15) : t.h * rand(r, 0.75, 1.12) + 1.5;
    p.vy = rand(r, 0.18, 0.4) * t.scale;
    p.sway = rand(r, 0.3, 0.9);
    p.phase = r() * TAU;
    p.spin = rand(r, -2.4, 2.4);
    p.rx = r() * TAU;
    p.ry = r() * TAU;
    p.rz = r() * TAU;
    p.scale = rand(r, 0.55, 1.25);
    p.driftX = rand(r, -0.14, 0.14);
    p.driftZ = rand(r, -0.1, 0.18);
  }

  for (let i = 0; i < count; i++) {
    const p = {};
    reset(p, true);
    P.push(p);
  }

  const tmpColor = new THREE.Color();
  for (let i = 0; i < count; i++) {
    tmpColor.setHSL(0.75 + r() * 0.04, rand(r, 0.24, 0.48), rand(r, 0.6, 0.86));
    mesh.setColorAt(i, tmpColor);
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  let t = 0;
  function update(dt) {
    t += dt;
    const wind = 0.35 + Math.sin(t * 0.23) * 0.25 + Math.sin(t * 0.07) * 0.15;
    for (let i = 0; i < count; i++) {
      const p = P[i];
      p.y -= p.vy * dt * 3.0;
      p.x += (p.driftX + Math.sin(t * p.sway + p.phase) * 0.22) * dt * wind;
      p.z += (p.driftZ + Math.cos(t * p.sway * 0.8 + p.phase) * 0.16) * dt * wind;
      p.rx += p.spin * dt;
      p.ry += p.spin * 0.7 * dt;
      p.rz += p.spin * 1.3 * dt;
      const floor = p.x > L.roadStart || p.z > L.roadStart ? L.roadY : L.walkY;
      if (p.y < floor + 0.05 || Math.abs(p.x) > L.half + 2 || Math.abs(p.z) > L.half + 2) {
        reset(p, false);
      }
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.rx, p.ry, p.rz);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  update(0.016);
  return {mesh, update};
}
