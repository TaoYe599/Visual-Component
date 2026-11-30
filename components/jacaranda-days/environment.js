import * as THREE from 'three';
import {TAU, rng, rand} from './geometry.js';

const skyVert = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const skyFrag = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uMid;
  uniform vec3 uLow;
  uniform vec3 uSunGlow;
  uniform vec3 uSunDir;
  uniform float uHaze;
  varying vec3 vWorld;
  void main() {
    vec3 d = normalize(vWorld);
    float h = d.y;
    vec3 col = mix(uLow, uMid, smoothstep(-0.06, 0.32, h));
    col = mix(col, uTop, smoothstep(0.16, 0.78, h));
    // low sun bloom near the horizon
    float sunAmt = pow(max(dot(d, normalize(uSunDir)), 0.0), 9.0);
    float horizon = smoothstep(0.55, 0.0, abs(h - 0.03));
    col += uSunGlow * (sunAmt * 0.55 + horizon * uHaze * 0.12);
    // very soft tonal banding to keep the gradient from looking digital
    col += vec3(0.012, 0.010, 0.018) * sin(h * 26.0 + d.x * 5.0);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createEnvironment(scene, renderer, T) {
  // ------------------------------------------------------------------ sky
  const uniforms = {
    uTop: {value: new THREE.Color(0xbfcfe6)},
    uMid: {value: new THREE.Color(0xe4e4ee)},
    uLow: {value: new THREE.Color(0xf6eef0)},
    uSunGlow: {value: new THREE.Color(0xfff2d6)},
    uSunDir: {value: new THREE.Vector3(0.5, 0.6, 0.6)},
    uHaze: {value: 0.55},
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: skyVert,
    fragmentShader: skyFrag,
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: true,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(95, 40, 24), skyMat);
  sky.frustumCulled = false;
  sky.renderOrder = -100;
  scene.add(sky);

  // --------------------------------------------------------------- lights
  const sun = new THREE.DirectionalLight(0xfff6e4, 3.2);
  sun.position.set(14, 24, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -22;
  sun.shadow.camera.right = 22;
  sun.shadow.camera.top = 22;
  sun.shadow.camera.bottom = -22;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 90;
  sun.shadow.bias = -0.00045;
  sun.shadow.normalBias = 0.022;
  sun.target.position.set(0, 2, 0);
  scene.add(sun);
  scene.add(sun.target);

  const hemi = new THREE.HemisphereLight(0xdce8ff, 0xbfae9a, 0.85);
  scene.add(hemi);

  const fill = new THREE.DirectionalLight(0xaebfe0, 0.16);
  fill.position.set(-14, 9, -12);
  fill.visible = true;
  scene.add(fill);

  // ----------------------------------------------------------------- moon
  const moonGroup = new THREE.Group();
  moonGroup.position.set(-33, 29, -50);
  scene.add(moonGroup);
  const haloMat = new THREE.SpriteMaterial({
    map: T.moon,
    color: 0xdfe7ff,
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.setScalar(30);
  moonGroup.add(halo);
  const moonMat = new THREE.SpriteMaterial({
    map: T.moon,
    color: 0xfff8e6,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
    toneMapped: false,
    fog: false,
  });
  const moon = new THREE.Sprite(moonMat);
  moon.scale.setScalar(15);
  moonGroup.add(moon);

  // ---------------------------------------------------------------- stars
  const r = rng(31337);
  const N = 820;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const az = r() * TAU;
    const el = Math.asin(0.08 + r() * 0.9);
    const R = 82;
    pos[i * 3] = Math.cos(el) * Math.cos(az) * R;
    pos[i * 3 + 1] = Math.sin(el) * R;
    pos[i * 3 + 2] = Math.cos(el) * Math.sin(az) * R;
    c.setHSL(0.58 + r() * 0.16, rand(r, 0.05, 0.4), rand(r, 0.72, 1));
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const starsMat = new THREE.PointsMaterial({
    size: 1.9,
    sizeAttenuation: false,
    map: T.star,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
    fog: false,
    toneMapped: false,
  });
  const stars = new THREE.Points(sg, starsMat);
  stars.frustumCulled = false;
  scene.add(stars);

  scene.fog = new THREE.Fog(0xe7e1e6, 55, 150);

  return {sky, uniforms, sun, hemi, fill, moonGroup, moon, halo, moonMat, haloMat, stars, starsMat};
}

