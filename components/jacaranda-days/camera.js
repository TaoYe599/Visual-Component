import * as THREE from 'three';
import {clamp, lerp, easeInOut} from './geometry.js';

/** Camera framings. theta = azimuth around the diorama, phi = polar from +Y. */
export const VIEWS = {
  overview: {theta: 0.72, phi: 1.32, radius: 40, target: [-2.4, 3.5, 0.2]},
  bench: {theta: 1.46, phi: 1.31, radius: 9.6, target: [-7.1, 1.4, 3.4]},
  edit: {theta: 1.22, phi: 1.38, radius: 7.2, target: [-7.5, 2.0, 2.6]},
  harbour: {theta: 1.5, phi: 1.35, radius: 6.6, target: [-7.7, 1.05, 3.8]},
  orbit: {theta: 0.45, phi: 1.32, radius: 40, target: [-1.2, 3.8, 0.1]},
};

export function createCameraRig(camera, dom) {
  camera.fov = 38;
  camera.near = 0.1;
  camera.far = 420;
  camera.updateProjectionMatrix();

  const start = VIEWS.overview;
  const cur = {theta: start.theta, phi: start.phi, radius: start.radius, target: new THREE.Vector3(...start.target)};
  const dst = {theta: start.theta, phi: start.phi, radius: start.radius, target: new THREE.Vector3(...start.target)};
  let tween = null;
  let mode = 'overview';
  let autoOrbit = false;
  let locked = false;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let moved = 0;
  let frameScale = 1;

  function apply() {
    const sp = Math.sin(cur.phi);
    const rad = cur.radius * frameScale;
    camera.position.set(
      cur.target.x + rad * sp * Math.sin(cur.theta),
      cur.target.y + rad * Math.cos(cur.phi),
      cur.target.z + rad * sp * Math.cos(cur.theta),
    );
    camera.lookAt(cur.target);
  }

  function snapshot() {
    return {theta: cur.theta, phi: cur.phi, radius: cur.radius, target: cur.target.clone()};
  }

  function setView(name, opts = {}) {
    const v = VIEWS[name];
    if (!v) return;
    const target = new THREE.Vector3(...v.target);
    let theta = v.theta;
    // take the short way around
    if (Math.abs(theta - cur.theta) > Math.PI) theta += theta > cur.theta ? -Math.PI * 2 : Math.PI * 2;
    const to = {theta, phi: v.phi, radius: v.radius, target};
    autoOrbit = false;
    mode = name;
    dst.theta = to.theta;
    dst.phi = to.phi;
    dst.radius = to.radius;
    dst.target.copy(target);
    if (opts.instant || opts.noTween) {
      cur.theta = to.theta;
      cur.phi = to.phi;
      cur.radius = to.radius;
      cur.target.copy(target);
      dst.theta = to.theta;
      dst.phi = to.phi;
      dst.radius = to.radius;
      dst.target.copy(target);
      tween = null;
      if (name === 'orbit') autoOrbit = true;
      apply();
      return;
    }
    tween = {from: snapshot(), to, t: 0, dur: opts.dur ?? 1.5, onDone: opts.onDone};
    if (opts.lock !== undefined) locked = opts.lock;
    dom.dispatchEvent(new CustomEvent('camera-move'));
  }

  function setLocked(v) {
    locked = v;
    if (v) dragging = false;
  }

  function onDown(e) {
    if (locked) return;
    dragging = true;
    moved = 0;
    lastX = e.clientX;
    lastY = e.clientY;
    try {
      dom.setPointerCapture(e.pointerId);
    } catch {}
    dom.classList.add('dragging');
  }
  function onMove(e) {
    if (!dragging || locked) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    dst.theta -= dx * 0.0052;
    dst.phi = clamp(dst.phi - dy * 0.0034, 0.42, 1.45);
  }
  function onUp() {
    dragging = false;
    dom.classList.remove('dragging');
  }
  function onWheel(e) {
    if (locked) return;
    e.preventDefault();
    dst.radius = clamp(dst.radius * Math.exp(e.deltaY * 0.0011), 9.5, 46);
  }

  dom.addEventListener('pointerdown', onDown);
  dom.addEventListener('pointermove', onMove);
  dom.addEventListener('pointerup', onUp);
  dom.addEventListener('pointercancel', onUp);
  dom.addEventListener('pointerleave', onUp);
  dom.addEventListener('wheel', onWheel, {passive: false});

  function update(dt) {
    if (tween) {
      tween.t += dt;
      const k = easeInOut(clamp(tween.t / tween.dur, 0, 1));
      cur.theta = lerp(tween.from.theta, tween.to.theta, k);
      cur.phi = lerp(tween.from.phi, tween.to.phi, k);
      cur.radius = lerp(tween.from.radius, tween.to.radius, k);
      cur.target.lerpVectors(tween.from.target, tween.to.target, k);
      if (tween.t >= tween.dur) {
        const done = tween.onDone;
        cur.theta = tween.to.theta;
        cur.phi = tween.to.phi;
        cur.radius = tween.to.radius;
        cur.target.copy(tween.to.target);
        tween = null;
        if (mode === 'orbit') autoOrbit = true;
        if (done) done();
      }
    } else {
      if (autoOrbit && !dragging && !locked) {
        dst.theta += dt * 0.085;
        mode = 'orbit';
      }
      const k = 1 - Math.exp(-dt * 5.5);
      cur.theta += (dst.theta - cur.theta) * k;
      cur.phi += (dst.phi - cur.phi) * k;
      cur.radius += (dst.radius - cur.radius) * k;
      cur.target.lerp(dst.target, k);
    }
    apply();
  }

  apply();

  return {
    update,
    setView,
    setLocked,
    get mode() {
      return mode;
    },
    get moved() {
      return moved;
    },
    get isDragging() {
      return dragging;
    },
    get moving() {
      return !!tween;
    },
    get radius() {
      return cur.radius * frameScale;
    },
    resetMoved() {
      moved = 0;
    },
    setFrameScale(s) {
      const v = Math.max(1, Math.min(2.2, s));
      if (Math.abs(v - frameScale) < 0.001) return;
      frameScale = v;
      apply();
    },
    views: VIEWS,
  };
}
