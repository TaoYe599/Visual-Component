import * as THREE from 'three';
import {clamp, lerp, smoothstep} from './geometry.js';
import {windUniforms} from './materials.js';

/**
 * THE LIGHT OF SYDNEY — three graded lighting moods.
 * Every value below is interpolated, including the UI ink colours, so the
 * whole composition breathes between daylight, golden hour and after dark.
 */
export const MOODS = {
  day: {
    label: 'Daylight',
    sunColor: 0xfffaf1,
    sunI: 3.25,
    sunPos: [-16, 24, 17],
    hemiSky: 0xdce8ff,
    hemiGround: 0xbfb3a4,
    hemiI: 0.60,
    fillColor: 0xaebfe0,
    fillI: 0.12,
    moon: 0.12,
    stars: 0,
    bloom: 0.06,
    exposure: 0.95,
    street: 0,
    window: 0.03,
    pendant: 0,
    goose: 0,
    magazine: 0,
    skyTop: 0xa7bddf,
    skyMid: 0xd5d8ea,
    skyLow: 0xe9dfee,
    sunGlow: 0xfff6e2,
    haze: 0.45,
    fog: 0xe6dfea,
    ink: 0x2d3037,
    soft: 0x62636c,
    accent: 0x6a4a8e,
    line: 0xc8c0cd,
    bg: 0xefe7e2,
  },
  golden: {
    label: 'Golden hour',
    sunColor: 0xffb877,
    sunI: 3.2,
    sunPos: [25, 8, 12],
    hemiSky: 0xf3cdbd,
    hemiGround: 0x8f7468,
    hemiI: 0.62,
    fillColor: 0xc9a8b8,
    fillI: 0.2,
    moon: 0.4,
    stars: 0.1,
    bloom: 0.26,
    exposure: 1.0,
    street: 0.26,
    window: 0.5,
    pendant: 0.65,
    goose: 0.55,
    magazine: 0.25,
    skyTop: 0x9a7fa6,
    skyMid: 0xdfa9b0,
    skyLow: 0xecc0ce,
    sunGlow: 0xffc07a,
    haze: 0.9,
    fog: 0xf0c9b9,
    ink: 0x3a2a35,
    soft: 0x745667,
    accent: 0x8b4f70,
    line: 0xcbb0b4,
    bg: 0xe9d3c8,
  },
  night: {
    label: 'After dark',
    sunColor: 0x9fb6e8,
    sunI: 0.5,
    sunPos: [-18, 26, -14],
    hemiSky: 0x2a3350,
    hemiGround: 0x241f2a,
    hemiI: 0.34,
    fillColor: 0x8e9cd0,
    fillI: 0.12,
    moon: 1,
    stars: 1,
    bloom: 0.38,
    exposure: 1.04,
    street: 1,
    window: 1,
    pendant: 1,
    goose: 1,
    magazine: 0.75,
    skyTop: 0x0c1120,
    skyMid: 0x23243c,
    skyLow: 0x4a3f52,
    sunGlow: 0x8a86b8,
    haze: 0.5,
    fog: 0x1a1e30,
    ink: 0xf5ecdd,
    soft: 0xc2b4cb,
    accent: 0xd7b3ef,
    line: 0x5a5268,
    bg: 0x0f1320,
  },
};

const NUM = ['sunI', 'hemiI', 'fillI', 'moon', 'stars', 'bloom', 'exposure', 'street', 'window', 'pendant', 'goose', 'magazine', 'haze'];
const COL = ['sunColor', 'hemiSky', 'hemiGround', 'fillColor', 'skyTop', 'skyMid', 'skyLow', 'sunGlow', 'fog', 'ink', 'soft', 'accent', 'line', 'bg'];
const VEC = ['sunPos'];

function makeState(m) {
  const s = {};
  for (const k of NUM) s[k] = m[k];
  for (const k of COL) s[k] = new THREE.Color(m[k]);
  for (const k of VEC) s[k] = new THREE.Vector3(...m[k]);
  return s;
}

function copyState(dst, src) {
  for (const k of NUM) dst[k] = src[k];
  for (const k of COL) dst[k].copy(src[k]);
  for (const k of VEC) dst[k].copy(src[k]);
}

export function createTheme({env, reg, M, scene, renderer, setBloom}) {
  const cur = makeState(MOODS.day);
  const start = makeState(MOODS.day);
  const dst = makeState(MOODS.day);
  let t = 1;
  let mood = 'day';
  let lastCss = '';
  let lastCssAt = 0;

  const dayWindow = new THREE.Color(0x8aa0b4);
  const warmWindow = new THREE.Color(0xffc98e);
  const daySheen = new THREE.Color(0x9fb7cd);
  const duskSheen = new THREE.Color(0xdcb7ad);
  const warmBulb = new THREE.Color(0xffd9a5);
  const streetLens = new THREE.Color(0xdfe9ff);
  const tmp = new THREE.Color();

  function applyCss(force = false) {
    // Writing five custom properties on :root invalidates style for the whole
    // editorial column. Doing that every frame cost ~3 ms of the mood tween,
    // so the palette is stepped at ~14 Hz; the last frame always lands exactly
    // on the destination palette.
    const now = performance.now();
    if (!force && t < 1 && now - lastCssAt < 70) return;
    lastCssAt = now;
    const s = `${cur.ink.getHexString()}${cur.soft.getHexString()}${cur.accent.getHexString()}${cur.line.getHexString()}${cur.bg.getHexString()}`;
    if (s === lastCss) return;
    lastCss = s;
    const st = document.documentElement.style;
    st.setProperty('--ink', `#${cur.ink.getHexString()}`);
    st.setProperty('--soft', `#${cur.soft.getHexString()}`);
    st.setProperty('--accent', `#${cur.accent.getHexString()}`);
    st.setProperty('--line', `#${cur.line.getHexString()}`);
    st.setProperty('--bg', `#${cur.bg.getHexString()}`);
  }

  function apply(forceCss = false) {
    const e = env;
    e.sun.intensity = cur.sunI;
    e.sun.color.copy(cur.sunColor);
    e.sun.position.copy(cur.sunPos);
    e.hemi.color.copy(cur.hemiSky);
    e.hemi.groundColor.copy(cur.hemiGround);
    e.hemi.intensity = cur.hemiI;
    e.fill.color.copy(cur.fillColor);
    e.fill.intensity = cur.fillI;
    e.moonMat.opacity = clamp(0.05 + cur.moon * 0.95, 0, 1);
    e.haloMat.opacity = cur.moon * 0.55;
    e.moonGroup.visible = cur.moon > 0.02;
    e.starsMat.opacity = cur.stars * 0.95;
    e.uniforms.uTop.value.copy(cur.skyTop);
    e.uniforms.uMid.value.copy(cur.skyMid);
    e.uniforms.uLow.value.copy(cur.skyLow);
    e.uniforms.uSunGlow.value.copy(cur.sunGlow);
    e.uniforms.uSunDir.value.copy(cur.sunPos).normalize();
    e.uniforms.uHaze.value = cur.haze;
    scene.fog.color.copy(cur.fog);
    renderer.setClearColor(cur.bg, 1);
    renderer.toneMappingExposure = cur.exposure;

    // Lights stay in the scene all day: toggling visibility changes the
    // forward-lighting shader variant mid-transition, which three.js answers
    // with a multi-second recompile. Intensities alone carry the mood change.
    if (reg.street) for (const L of reg.street) L.light.intensity = L.base * cur.street;
    if (reg.pendants) for (const p of reg.pendants) p.light.intensity = p.base * cur.pendant;
    if (reg.gooseneck) reg.gooseneck.spot.intensity = reg.gooseneck.base * cur.goose;
    if (reg.interiors) {
      for (const p of reg.interiors) p.light.intensity = p.base * cur.window * 0.7;
    }

    // windows warm up while the street goes cool
    if (reg.windowMats) {
      for (const m of reg.windowMats) {
        m.color.copy(dayWindow).lerp(warmWindow, clamp((cur.window - 0.02) * 1.35, 0, 1)).multiplyScalar(0.72 + 1.6 * cur.window);
      }
    }
    M.sheen.opacity = clamp(0.58 - cur.window * 0.72, 0, 0.62);
    M.sheen.color.copy(daySheen).lerp(duskSheen, clamp(cur.window * 1.6, 0, 1));

    const bulbK = Math.max(cur.pendant, cur.goose);
    M.bulb.color.copy(warmBulb).multiplyScalar(0.06 + 2.6 * bulbK);
    M.lampGlass.color.copy(streetLens).multiplyScalar(0.12 + 2.1 * cur.street);
    M.paperStudio.emissiveIntensity = cur.magazine * 1.1;
    M.paperVogue.emissiveIntensity = cur.magazine * 1.1;
    M.canopy.emissiveIntensity = 0.05 + cur.moon * 0.21;
    // the carved date reads dark by day, warm-lit by night
    M.numerals.color.setRGB(0.15 + 0.38 * cur.street, 0.12 + 0.31 * cur.street, 0.085 + 0.24 * cur.street);

    windUniforms.uWind.value = 0.75 + 0.55 * Math.sin(performance.now() * 0.00013);

    if (setBloom) setBloom(cur.bloom);
    applyCss(forceCss);
  }

  function setMood(name, instant = false) {
    if (!MOODS[name]) return;
    mood = name;
    document.body.dataset.mood = name;
    copyState(start, cur);
    copyState(dst, makeState(MOODS[name]));
    t = instant ? 1 : 0;
    if (instant) {
      copyState(cur, dst);
      apply(true);
    }
  }

  function update(dt) {
    // a slow breathing breeze, independent of any theme tween
    windUniforms.uWind.value = 0.75 + 0.55 * Math.sin(performance.now() * 0.00013);
    if (t < 1) {
      t = Math.min(1, t + dt / 1.35);
      const k = smoothstep(0, 1, t);
      for (const key of NUM) cur[key] = lerp(start[key], dst[key], k);
      for (const key of COL) cur[key].copy(start[key]).lerp(dst[key], k);
      for (const key of VEC) cur[key].copy(start[key]).lerp(dst[key], k);
      apply(t >= 1);
    }
  }

  setMood('day', true);
  return {
    setMood,
    update,
    apply,
    get mood() {
      return mood;
    },
    get transitioning() {
      return t < 1;
    },
    get values() {
      return cur;
    },
  };
}



