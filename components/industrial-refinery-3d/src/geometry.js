import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function seededRandom(seed = 1) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function makeMesh(geometry, material, parent, position = [0, 0, 0], rotation = [0, 0, 0]) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(...position);
  object.rotation.set(...rotation);
  object.castShadow = true;
  object.receiveShadow = true;
  if (parent) parent.add(object);
  return object;
}

export function makeBox(parent, material, size, position, rotation) {
  return makeMesh(new THREE.BoxGeometry(...size), material, parent, position, rotation);
}

export function makeCylinder(parent, material, radiusTop, radiusBottom, height, position, segments = 24, openEnded = false) {
  return makeMesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments, 1, openEnded), material, parent, position);
}

export function makeSphere(parent, material, radius, position, widthSegments = 24, heightSegments = 16) {
  return makeMesh(new THREE.SphereGeometry(radius, widthSegments, heightSegments), material, parent, position);
}

export function makeTorus(parent, material, radius, tube, position, rotation = [Math.PI / 2, 0, 0], radialSegments = 8, tubularSegments = 40) {
  return makeMesh(new THREE.TorusGeometry(radius, tube, radialSegments, tubularSegments), material, parent, position, rotation);
}

export function makeDome(parent, material, radius, height, position, segments = 32) {
  const geometry = new THREE.SphereGeometry(radius, segments, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  geometry.scale(1, height / radius, 1);
  return makeMesh(geometry, material, parent, position);
}

export function makeCone(parent, material, radius, height, position, segments = 24, openEnded = false) {
  return makeMesh(new THREE.ConeGeometry(radius, height, segments, 1, openEnded), material, parent, position);
}

export function makePipe(parent, material, points, radius = 0.16, tubularSegments = 12) {
  const curve = roundedCurve(points.map((point) => point.isVector3 ? point : new THREE.Vector3(...point)), Math.max(0.18, radius * 2.5));
  const geometry = new THREE.TubeGeometry(curve, Math.max(12, points.length * tubularSegments), radius, 7, false);
  return { mesh: makeMesh(geometry, material, parent), curve };
}

export function roundedCurve(points, corner = 0.7) {
  if (points.length < 2) throw new Error('A pipe needs at least two points.');
  const curve = new THREE.CurvePath();
  let current = points[0].clone();
  for (let index = 1; index < points.length - 1; index += 1) {
    const point = points[index];
    const incoming = point.clone().sub(points[index - 1]);
    const outgoing = points[index + 1].clone().sub(point);
    if (incoming.lengthSq() < 0.0001 || outgoing.lengthSq() < 0.0001) continue;
    incoming.normalize();
    outgoing.normalize();
    const distance = Math.min(corner, incoming.dot(point.clone().sub(points[index - 1])) * 0.45, outgoing.dot(points[index + 1].clone().sub(point)) * 0.45);
    const before = point.clone().addScaledVector(incoming, -distance);
    const after = point.clone().addScaledVector(outgoing, distance);
    curve.add(new THREE.LineCurve3(current, before));
    curve.add(new THREE.QuadraticBezierCurve3(before, point, after));
    current = after;
  }
  curve.add(new THREE.LineCurve3(current, points[points.length - 1].clone()));
  curve.updateArcLengths();
  return curve;
}

export function makeLadder(parent, material, height, position, rotationY = 0) {
  const ladder = new THREE.Group();
  ladder.position.set(...position);
  ladder.rotation.y = rotationY;
  const spacing = 0.42;
  const rails = height > 24 ? 4 : 2;
  for (let index = 0; index < rails; index += 1) {
    const offset = (index - (rails - 1) / 2) * 0.52;
    makeBox(ladder, material, [0.055, height, 0.055], [offset, height / 2, 0]);
  }
  for (let y = 0.25; y < height; y += spacing) {
    makeBox(ladder, material, [(rails - 1) * 0.52 + 0.1, 0.035, 0.05], [0, y, 0]);
  }
  for (let y = 1.2; y < height; y += 3.2) {
    makeBox(ladder, material, [0.9, 0.035, 0.035], [0, y, -0.25], [0.35, 0, 0]);
  }
  parent.add(ladder);
  return ladder;
}

export function makePlatform(parent, material, radius, y, depth = 1.1, segments = 32) {
  makeCylinder(parent, material, radius, radius, 0.1, [0, y, 0], segments, true);
  makeTorus(parent, material, radius, 0.035, [0, y + 0.55, 0], [Math.PI / 2, 0, 0], 5, segments);
  makeTorus(parent, material, radius, 0.035, [0, y + 0.27, 0], [Math.PI / 2, 0, 0], 5, segments);
  const posts = 12;
  for (let index = 0; index < posts; index += 1) {
    const angle = index / posts * Math.PI * 2;
    makeBox(parent, material, [0.035, 0.55, 0.035], [Math.cos(angle) * radius, y + 0.28, Math.sin(angle) * radius]);
  }
  for (let index = 0; index < 3; index += 1) {
    const angle = index / 3 * Math.PI * 2 + 0.35;
    const radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    const tangent = new THREE.Vector3(-Math.sin(angle), 0, Math.cos(angle));
    makeBox(parent, material, [depth, 0.08, 0.65], [radial.x * (radius + depth * 0.38), y, radial.z * (radius + depth * 0.38)], [0, -angle, 0]);
    for (let step = 0; step < 5; step += 1) {
      const point = radial.clone().multiplyScalar(radius + 0.35 + step * 0.24).addScaledVector(tangent, -0.3);
      makeBox(parent, material, [0.26, 0.045, 0.7], [point.x, y - step * 0.2, point.z], [0, -angle, 0]);
    }
  }
}

export function makeBoltRing(parent, material, radius, y, count = 16, boltRadius = 0.055) {
  const geometry = new THREE.CylinderGeometry(boltRadius, boltRadius, 0.07, 6);
  for (let index = 0; index < count; index += 1) {
    const angle = index / count * Math.PI * 2;
    makeMesh(geometry, material, parent, [Math.cos(angle) * radius, y, Math.sin(angle) * radius]);
  }
}

export function makeNozzle(parent, material, radius, length, position, direction = [1, 0, 0]) {
  const nozzle = new THREE.Group();
  nozzle.position.set(...position);
  const directionVector = new THREE.Vector3(...direction).normalize();
  nozzle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), directionVector);
  makeCylinder(nozzle, material, radius * 0.72, radius, length, [0, length / 2, 0], 12);
  makeCylinder(nozzle, material, radius * 1.28, radius * 1.28, 0.09, [0, length, 0], 12);
  makeBoltRing(nozzle, material, radius * 1.03, length + 0.07, 8, radius * 0.13);
  parent.add(nozzle);
  return nozzle;
}

export function makeHandrail(parent, material, start, end, height = 0.9, posts = 4) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const direction = b.clone().sub(a);
  const length = direction.length();
  if (length < 0.01) return;
  const yaw = Math.atan2(direction.x, direction.z);
  const rail = new THREE.Group();
  rail.position.copy(a);
  rail.rotation.y = yaw;
  makeBox(rail, material, [0.04, 0.04, length], [0, height, length / 2]);
  makeBox(rail, material, [0.025, 0.025, length], [0, height * 0.5, length / 2]);
  for (let index = 0; index <= posts; index += 1) {
    makeBox(rail, material, [0.04, height, 0.04], [0, height / 2, length / posts * index]);
  }
  parent.add(rail);
}

export function makeStair(parent, material, start, end, width = 1.1, steps = 18) {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const direction = b.clone().sub(a);
  const length = Math.hypot(direction.x, direction.z);
  const yaw = Math.atan2(direction.x, direction.z);
  const stair = new THREE.Group();
  stair.position.copy(a);
  stair.rotation.y = yaw;
  for (let index = 0; index <= steps; index += 1) {
    const t = index / steps;
    makeBox(stair, material, [width, 0.06, length / steps + 0.04], [0, direction.y * t, length * t]);
  }
  const stringerY = -0.16;
  makeBox(stair, material, [0.08, 0.16, Math.hypot(length, direction.y)], [-width * 0.43, direction.y / 2 + stringerY, length / 2], [-Math.atan2(direction.y, length), 0, 0]);
  makeBox(stair, material, [0.08, 0.16, Math.hypot(length, direction.y)], [width * 0.43, direction.y / 2 + stringerY, length / 2], [-Math.atan2(direction.y, length), 0, 0]);
  makeHandrail(stair, material, [0, direction.y, 0], [0, 0, length], 0.9, Math.ceil(steps / 3));
  parent.add(stair);
  return stair;
}

export function makeConcreteTexture() {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const random = seededRandom(412);
  for (let index = 0; index < size * size; index += 1) {
    const x = index % size;
    const y = Math.floor(index / size);
    const seam = x % 64 === 0 || y % 64 === 0 ? -20 : 0;
    const value = 103 + random() * 28 + seam;
    data[index * 4] = value;
    data[index * 4 + 1] = value + 3;
    data[index * 4 + 2] = value + 4;
    data[index * 4 + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(24, 18);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function makeCoolingTowerGeometry(radius, height) {
  const points = [];
  for (let index = 0; index <= 24; index += 1) {
    const t = index / 24;
    const throat = Math.sin(t * Math.PI);
    const r = radius * (0.58 + throat * 0.42) + Math.pow(Math.abs(t - 0.55), 2) * radius * 0.14;
    points.push(new THREE.Vector2(r, t * height));
  }
  return new THREE.LatheGeometry(points, 36);
}

export function bakePart(group, unitId, partIndex) {
  group.updateMatrixWorld(true);
  const inverse = group.matrixWorld.clone().invert();
  const buckets = new Map();
  const sourceGeometries = new Set();
  group.traverse((object) => {
    if (!object.isMesh || object.isInstancedMesh) return;
    sourceGeometries.add(object.geometry);
    const geometry = object.geometry.clone();
    geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, object.matrixWorld));
    const key = object.material.uuid;
    if (!buckets.has(key)) buckets.set(key, { material: object.material, geometries: [] });
    buckets.get(key).geometries.push(geometry);
  });
  group.clear();
  sourceGeometries.forEach((geometry) => geometry.dispose());
  const meshes = [];
  for (const bucket of buckets.values()) {
    const geometry = mergeGeometries(bucket.geometries, false);
    if (!geometry) {
      bucket.geometries.forEach((item) => item.dispose());
      continue;
    }
    const mesh = new THREE.Mesh(geometry, bucket.material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.unitId = unitId;
    mesh.userData.partIndex = partIndex;
    group.add(mesh);
    meshes.push(mesh);
    bucket.geometries.forEach((item) => item.dispose());
  }
  return meshes;
}

export function bakeStatic(group) {
  group.updateMatrixWorld(true);
  const inverse = group.matrixWorld.clone().invert();
  const buckets = new Map();
  const sourceGeometries = new Set();
  group.traverse((object) => {
    if (!object.isMesh || object.isInstancedMesh) return;
    sourceGeometries.add(object.geometry);
    const geometry = object.geometry.clone();
    geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, object.matrixWorld));
    const key = object.material.uuid;
    if (!buckets.has(key)) buckets.set(key, { material: object.material, geometries: [] });
    buckets.get(key).geometries.push(geometry);
  });
  group.clear();
  sourceGeometries.forEach((geometry) => geometry.dispose());
  for (const bucket of buckets.values()) {
    const geometry = mergeGeometries(bucket.geometries, false);
    if (!geometry) {
      bucket.geometries.forEach((item) => item.dispose());
      continue;
    }
    const mesh = new THREE.Mesh(geometry, bucket.material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    bucket.geometries.forEach((item) => item.dispose());
  }
}

export function disposeObject(object) {
  const geometries = new Set();
  const materials = new Set();
  object.traverse((child) => {
    if (child.geometry) geometries.add(child.geometry);
    if (child.material) {
      const list = Array.isArray(child.material) ? child.material : [child.material];
      list.forEach((material) => materials.add(material));
    }
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
}
