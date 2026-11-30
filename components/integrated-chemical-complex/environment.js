import * as THREE from 'three';

const V3 = THREE.Vector3;

/**
 * 两套环境：k=0 黄昏工业实景（默认开场），k=1 日景工程图。
 * 黄昏：低角度暖橙主光 + 冷蓝天空半球 + 地平线渐变天穹 + 星点 + 钠灯时段。
 * 日景：高角度白光，天空亮灰蓝，雾远推。
 */

export const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
export const SKY_FRAG = /* glsl */ `
  uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHorizon; uniform float uSunX; uniform float uSunZ;
  varying vec3 vDir;
  void main(){
    vec3 d = normalize(vDir);
    float h = clamp(d.y, -0.05, 1.0);
    vec3 col = mix(uMid, uTop, smoothstep(0.08, 0.55, h));
    col = mix(uHorizon, col, smoothstep(-0.02, 0.22, h));
    // 太阳方位的暖色增亮
    vec2 sd = normalize(vec2(uSunX, uSunZ));
    vec2 dxz = normalize(d.xz);
    float az = max(0.0, dot(dxz, sd)) * (1.0 - smoothstep(0.0, 0.5, abs(d.y)));
    col += vec3(0.9, 0.42, 0.14) * pow(az, 5.0) * 0.55;
    gl_FragColor = vec4(col, 1.0);
  }`;

export function createEnvironment({ scene, renderer }) {
  const dusk = {
    bg: '#1a2230', top: '#131b2e', mid: '#2e3550', horizon: '#c86428',
    fog: [560, 4600],
    keyColor: '#ffb27a', keyInt: 2.5, keyPos: [-620, 240, -160],
    fillColor: '#4a5a80', fillInt: 1.25,
    hemiSky: '#3a4a6e', hemiGnd: '#241c14', hemiInt: 1.2,
    envInt: 1.0,
  };
  const day = {
    bg: '#aebfd2', top: '#7fa4cc', mid: '#a8c0d8', horizon: '#dce6ea',
    fog: [900, 6400],
    keyColor: '#fff4e4', keyInt: 2.7, keyPos: [-360, 640, 300],
    fillColor: '#c8d4e2', fillInt: 1.0,
    hemiSky: '#bcd0e2', hemiGnd: '#4a4a44', hemiInt: 1.0,
    envInt: 1.15,
  };

  scene.fog = new THREE.Fog(dusk.bg, dusk.fog[0], dusk.fog[1]);

  // 天穹（大球，背面渲染）
  const skyMat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(dusk.top) },
      uMid: { value: new THREE.Color(dusk.mid) },
      uHorizon: { value: new THREE.Color(dusk.horizon) },
      uSunX: { value: -620 }, uSunZ: { value: -160 },
    },
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(6200, 40, 24), skyMat);
  sky.frustumCulled = false;
  scene.add(sky);

  // 黄昏星点
  const starGeo = new THREE.BufferGeometry();
  {
    const n = 420;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const az = Math.random() * Math.PI * 2;
      const el = Math.acos(Math.random() * 0.92); // 偏上半球
      const r = 5600;
      pos[i * 3] = r * Math.sin(el) * Math.cos(az);
      pos[i * 3 + 1] = r * Math.cos(el) * 0.9 + 300;
      pos[i * 3 + 2] = r * Math.sin(el) * Math.sin(az);
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  }
  const starMat = new THREE.PointsMaterial({ color: '#cfe0ff', size: 7, sizeAttenuation: true, transparent: true, opacity: 0.75, fog: false, depthWrite: false });
  const stars = new THREE.Points(starGeo, starMat);
  stars.frustumCulled = false;
  scene.add(stars);

  // 环境反射：黄昏厂区（天顶冷光带 + 地平线暖条 + 地面暗盘）
  const buildEnvScene = () => {
    const env = new THREE.Scene();
    env.background = new THREE.Color('#3a4150');
    const strip = (w, h, pos, col, k) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }),
      );
      m.position.copy(pos);
      m.lookAt(0, 0, 0);
      env.add(m);
    };
    strip(40, 26, new V3(0, 18, -10), '#9db2dc', 3.4);     // 天顶大面积冷光
    strip(34, 9, new V3(0, 4, 18), '#ff8a3d', 2.6);        // 地平线暖条（四面都有反射感）
    strip(34, 9, new V3(20, 4, 0), '#e8702a', 1.9);
    strip(34, 9, new V3(-20, 4, 0), '#d06530', 1.5);
    strip(30, 8, new V3(0, 7, 6), '#c8d4e8', 1.2);         // 中部补光带
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(60, 32),
      new THREE.MeshBasicMaterial({ color: '#4a4a48', side: THREE.DoubleSide }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -6;
    env.add(floor);
    return env;
  };
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(buildEnvScene(), 0.04).texture;
  scene.environmentIntensity = dusk.envInt;
  pmrem.dispose();

  // 主光（黄昏低角度，长影子）+ 补光 + 半球
  const key = new THREE.DirectionalLight(dusk.keyColor, dusk.keyInt);
  key.position.set(...dusk.keyPos);
  key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536);
  key.shadow.camera.near = 50;
  key.shadow.camera.far = 2400;
  const E = 420;
  Object.assign(key.shadow.camera, { left: -E, right: E, top: E, bottom: -E });
  key.shadow.radius = 6;
  key.shadow.blurSamples = 8;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 1.2;
  scene.add(key, key.target);

  const fill = new THREE.DirectionalLight(dusk.fillColor, dusk.fillInt);
  fill.position.set(500, 320, 420);
  scene.add(fill);

  const hemi = new THREE.HemisphereLight(dusk.hemiSky, dusk.hemiGnd, dusk.hemiInt);
  scene.add(hemi);

  // 地面：厂区地坪着色器（中心偏亮的混凝土 + 远处融入雾色 + 微网格）
  const GROUND_VERT = /* glsl */ `
    varying vec3 vW;
    void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const GROUND_FRAG = /* glsl */ `
    uniform vec3 uTone; uniform vec3 uBg; uniform vec3 uMark; uniform float uK;
    varying vec3 vW;
    void main(){
      float d = length(vW.xz);
      vec3 col = mix(uTone, uBg, smoothstep(260.0, 980.0, d));
      vec2 g = abs(fract(vW.xz / 48.0) - 0.5) * 48.0;
      float dotg = 1.0 - smoothstep(0.7, 1.6, min(g.x, g.y));
      float fade = 1.0 - smoothstep(240.0, 720.0, d);
      col = mix(col, uMark, dotg * fade * 0.35);
      gl_FragColor = vec4(col, 1.0);
    }`;
  const groundMat = new THREE.ShaderMaterial({
    vertexShader: GROUND_VERT,
    fragmentShader: GROUND_FRAG,
    uniforms: {
      uTone: { value: new THREE.Color('#23282c') },
      uBg: { value: new THREE.Color(dusk.bg) },
      uMark: { value: new THREE.Color('#33383e') },
      uK: { value: 0 },
    },
    toneMapped: false,
  });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(5200, 72), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = false;
  scene.add(ground);

  const shade = new THREE.Mesh(
    new THREE.CircleGeometry(3800, 64),
    new THREE.ShadowMaterial({ color: '#000000', opacity: 0.42 }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = 0.4;
  shade.receiveShadow = true;
  scene.add(shade);

  const applyTheme = (k) => {
    const mix = (a, b) => new THREE.Color(a).lerp(new THREE.Color(b), k);
    const bg = mix(dusk.bg, day.bg);
    scene.background = bg;
    scene.fog.color.copy(bg);
    scene.fog.near = dusk.fog[0] + (day.fog[0] - dusk.fog[0]) * k;
    scene.fog.far = dusk.fog[1] + (day.fog[1] - dusk.fog[1]) * k;
    skyMat.uniforms.uTop.value.copy(mix(dusk.top, day.top));
    skyMat.uniforms.uMid.value.copy(mix(dusk.mid, day.mid));
    skyMat.uniforms.uHorizon.value.copy(mix(dusk.horizon, day.horizon));
    starMat.opacity = 0.75 * (1 - k);
    key.color.copy(mix(dusk.keyColor, day.keyColor));
    key.intensity = dusk.keyInt + (day.keyInt - dusk.keyInt) * k;
    key.position.set(
      dusk.keyPos[0] + (day.keyPos[0] - dusk.keyPos[0]) * k,
      dusk.keyPos[1] + (day.keyPos[1] - dusk.keyPos[1]) * k,
      dusk.keyPos[2] + (day.keyPos[2] - dusk.keyPos[2]) * k,
    );
    fill.intensity = dusk.fillInt + (day.fillInt - dusk.fillInt) * k;
    hemi.intensity = dusk.hemiInt + (day.hemiInt - dusk.hemiInt) * k;
    hemi.color.copy(mix(dusk.hemiSky, day.hemiSky));
    hemi.groundColor.copy(mix(dusk.hemiGnd, day.hemiGnd));
    scene.environmentIntensity = dusk.envInt + (day.envInt - dusk.envInt) * k;
    groundMat.uniforms.uTone.value.copy(mix('#23282c', '#565c62'));
    groundMat.uniforms.uBg.value.copy(bg);
    groundMat.uniforms.uMark.value.copy(mix('#33383e', '#6a6e72'));
    shade.material.opacity = 0.42 - 0.16 * k;
  };
  applyTheme(0);

  return { key, fill, hemi, ground, shade, applyTheme };
}
