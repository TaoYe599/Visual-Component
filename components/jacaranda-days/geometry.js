import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

/** Deterministic PRNG (mulberry32) — the same diorama for every load and capture. */
export function rng(seed = 1862) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const rand = (r, a = 0, b = 1) => a + (b - a) * r();
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const easeOut = (t) => 1 - Math.pow(1 - t, 3);

/** Canvas texture helper. Draw in CSS pixels; the canvas is scaled by `scale`. */
export function canvasTex(w, h, draw, opts = {}) {
  const {
    colorSpace = THREE.SRGBColorSpace,
    repeat = null,
    wrap = THREE.RepeatWrapping,
    anisotropy = 8,
    scale = 1,
  } = opts;
  const c = document.createElement('canvas');
  c.width = Math.round(w * scale);
  c.height = Math.round(h * scale);
  const g = c.getContext('2d');
  g.scale(scale, scale);
  draw(g, w, h, c);
  const t = new THREE.CanvasTexture(c);
  if (colorSpace) t.colorSpace = colorSpace;
  t.wrapS = t.wrapT = wrap;
  t.anisotropy = anisotropy;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  t.needsUpdate = true;
  t.userData.canvas = c;
  return t;
}

/** Height (grayscale) canvas -> tangent-space normal map. */
export function normalFromHeight(canvas, strength = 2.4) {
  const w = canvas.width;
  const h = canvas.height;
  const g = canvas.getContext('2d');
  const src = g.getImageData(0, 0, w, h).data;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const og = out.getContext('2d');
  const img = og.createImageData(w, h);
  const at = (x, y) => {
    x = (x + w) % w;
    y = (y + h) % h;
    return src[(y * w + x) * 4] / 255;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      img.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  og.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(out);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

/** Draw grain / paper speckle into a canvas context. */
export function grain(g, w, h, amount = 0.06, seed = 7) {
  const r = rng(seed);
  g.save();
  for (let i = 0; i < w * h * 0.06; i++) {
    const a = r() * amount;
    g.fillStyle = r() > 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 1.5, 1 + r() * 1.5);
  }
  g.restore();
}

/** Rounded-rectangle path (no fill) in canvas. */
export function canvasRoundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/* ---------------------------------------------------------------- geometry */

export function box(parent, w, h, d, x, y, z, mat, opts = {}) {
  const {rx = 0, ry = 0, rz = 0, shadow = true, receive = true} = opts;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = shadow;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

export function cylinder(parent, rTop, rBottom, h, seg, x, y, z, mat, opts = {}) {
  const {rx = 0, ry = 0, rz = 0, shadow = true, receive = true} = opts;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, h, seg, 1, false), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = shadow;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

export function tube(parent, points, radius, mat, opts = {}) {
  const {segments = 24, radial = 6, closed = false, shadow = true, taper = null} = opts;
  const curve = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))), closed, 'catmullrom', 0.4);
  const geom = new THREE.TubeGeometry(curve, segments, radius, radial, closed);
  if (taper) {
    // taper the tube's end by scaling its last ring towards the curve point
    const pos = geom.attributes.position;
    const end = curve.getPoint(closed ? 0 : 1);
    for (let i = 0; i < pos.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(pos, i);
      const d = v.distanceTo(end);
      if (d < taper.length) v.lerp(end, (1 - d / taper.length) * taper.amount);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geom.computeVertexNormals();
  }
  const m = new THREE.Mesh(geom, mat);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Extrude a plan (XZ) shape upward from y0 by `height`. */
export function extrudePlan(shape, height, mat, opts = {}) {
  const {bevel = 0, curveSegments = 16, y = 0} = opts;
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments,
  });
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat);
  m.position.y = y;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Arc points on the XZ plane. */
export function arcPoints(cx, cz, r, a0, a1, steps, y = 0) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + (a1 - a0) * (i / steps);
    pts.push(new THREE.Vector3(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r));
  }
  return pts;
}

/** Offset a closed/open XZ polyline outward by `d` (average vertex normal). */
export function offsetPolyline(pts, d) {
  return pts.map((p, i) => {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const t = new THREE.Vector3().subVectors(next, prev);
    const n = new THREE.Vector3(t.z, 0, -t.x).normalize();
    return new THREE.Vector3(p.x + n.x * d, p.y, p.z + n.z * d);
  });
}

/** Build a vertical ribbon wall (parapet, fascia) along a polyline with variable top. */
export function ribbonWall(parent, pts, yBottom, topFn, thickness, mat, opts = {}) {
  const {segments = pts.length - 1, close = false} = opts;
  const outer = [];
  const inner = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(n - 1, i + 1)];
    const t = new THREE.Vector3().subVectors(next, prev);
    const normal = new THREE.Vector3(t.z, 0, -t.x).normalize();
    outer.push(new THREE.Vector3(pts[i].x + normal.x * thickness * 0.5, 0, pts[i].z + normal.z * thickness * 0.5));
    inner.push(new THREE.Vector3(pts[i].x - normal.x * thickness * 0.5, 0, pts[i].z - normal.z * thickness * 0.5));
  }
  const pos = [];
  const push = (a, b, c, d) => {
    // quad a-b-c-d (a,b top; c,d bottom) — two triangles, outward winding handled by DoubleSide mat
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    pos.push(a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
  };
  for (let i = 0; i < n - 1; i++) {
    const t0 = yBottom + topFn(pts[i], i, n);
    const t1 = yBottom + topFn(pts[i + 1], i + 1, n);
    // outer face
    push(new THREE.Vector3(outer[i].x, t0, outer[i].z), new THREE.Vector3(outer[i + 1].x, t1, outer[i + 1].z),
      new THREE.Vector3(outer[i + 1].x, yBottom, outer[i + 1].z), new THREE.Vector3(outer[i].x, yBottom, outer[i].z));
    // inner face
    push(new THREE.Vector3(inner[i].x, yBottom, inner[i].z), new THREE.Vector3(inner[i + 1].x, yBottom, inner[i + 1].z),
      new THREE.Vector3(inner[i + 1].x, t1, inner[i + 1].z), new THREE.Vector3(inner[i].x, t0, inner[i].z));
    // top cap
    push(new THREE.Vector3(outer[i].x, t0, outer[i].z), new THREE.Vector3(inner[i].x, t0, inner[i].z),
      new THREE.Vector3(inner[i + 1].x, t1, inner[i + 1].z), new THREE.Vector3(outer[i + 1].x, t1, outer[i + 1].z));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Sweep a ribbon between two polylines (awning). `lift(u, v)` can displace y. */
export function sweepRibbon(parent, innerPts, outerPts, yInner, yOuter, mat, opts = {}) {
  const {corrugation = 0, freq = 160, vSeg = 3} = opts;
  const n = innerPts.length;
  const pos = [];
  const uvs = [];
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < vSeg; j++) {
      const v0 = j / vSeg;
      const v1 = (j + 1) / vSeg;
      const at = (idx, v) => {
        const p = new THREE.Vector3().lerpVectors(innerPts[idx], outerPts[idx], v);
        p.y = lerp(yInner, yOuter, v) + Math.sin(i * 0.7) * 0; // smooth slope
        if (corrugation) p.y += Math.sin((i / (n - 1)) * freq) * corrugation * (1 - v * 0.25);
        return p;
      };
      const a = at(i, v0);
      const b = at(i + 1, v0);
      const c = at(i + 1, v1);
      const d = at(i, v1);
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      pos.push(a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
      uvs.push(i / (n - 1), v0, (i + 1) / (n - 1), v0, (i + 1) / (n - 1), v1);
      uvs.push(i / (n - 1), v0, (i + 1) / (n - 1), v1, i / (n - 1), v1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Smooth capsule-ish profile for lampshades and pots (returns LatheGeometry). */
export function lathe(profile, segments = 20, mat) {
  const pts = profile.map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(pts, segments);
}

/** Compute the position/rotation needed to place a flat panel on a wall facing +x/+z. */
export function wallPanel(w, h, mat, x, y, z, rotY, opts = {}) {
  const {shadow = false} = opts;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z);
  m.rotation.y = rotY;
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

export function disposeTree(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) m.dispose();
    }
  });
}
