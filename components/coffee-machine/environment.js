import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const V3 = THREE.Vector3;

/**
 * 两种摄影棚：
 * - 深色（k=0）：暖黑工作室，金属靠环境反射读材质
 * - 白模（k=1）：暖纸面技术图（对齐 teardown 参考例的米色纸面 + 奶油模型观感）
 * 地面用着色器画：柔和径向衰减 + 细点阵网格 + 跑道式刻度线，随主题同步换色。
 */
export const BG = { dark: '#101113', light: '#eae1cf' };

const GROUND_VERT = /* glsl */ `
  varying vec3 vW;
  void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const GROUND_FRAG = /* glsl */ `
  uniform vec3 uBg; uniform vec3 uTone; uniform vec3 uMark; uniform float uK;
  varying vec3 vW;
  void main(){
    // 以机器为中心的径向衰减
    float d = length(vW.xz);
    vec3 col = mix(uTone, uBg, smoothstep(180.0, 900.0, d));
    // 细点阵（近处可读，远处淡出）
    vec2 g = abs(fract(vW.xz / 40.0) - 0.5) * 40.0;
    float dotg = 1.0 - smoothstep(0.6, 1.4, min(g.x, g.y));
    float fade = 1.0 - smoothstep(220.0, 620.0, d);
    col = mix(col, uMark, dotg * fade * 0.5);
    // 前方两条细刻度线（制图感）
    float line = step(abs(vW.z - 260.0), 1.2) + step(abs(vW.z - 320.0), 0.8);
    col = mix(col, uMark, line * fade * 0.8);
    gl_FragColor = vec4(col, 1.0);
  }`;

export function createEnvironment({ scene, renderer }) {
  scene.background = new THREE.Color(BG.dark);
  scene.fog = new THREE.Fog(BG.dark, 1200, 3200);

  // 定制暖色环境反射（棚灯箱 + 侧条 + 地面），金属质感的关键
  const buildEnvScene = () => {
    const env = new THREE.Scene();
    env.background = new THREE.Color('#2a2c2e');
    const box = (w, h, pos, k, warm = 1) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.97 * warm, 0.92 * warm).multiplyScalar(k), side: THREE.DoubleSide }),
      );
      m.position.copy(pos);
      m.lookAt(0, 0, 0);
      env.add(m);
    };
    box(16, 10, new V3(3, 14, 4), 2.6, 1.0);    // 顶部主光箱
    box(4, 14, new V3(-13, 5, 6), 2.2, 0.96);   // 左侧冷条
    box(4, 14, new V3(13, 5, -5), 1.8, 1.0);    // 右侧条
    box(18, 3, new V3(0, 3, 14), 1.4);          // 前低位补光
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(40, 32),
      new THREE.MeshBasicMaterial({ color: '#3a3a38', side: THREE.DoubleSide }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -3;
    env.add(floor);
    return env;
  };
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(buildEnvScene(), 0.04).texture;
  scene.environmentIntensity = 0.9;
  pmrem.dispose();

  // 主灯：右上前方，VSM 软阴影
  const key = new THREE.DirectionalLight('#fff1e0', 1.9);
  key.position.set(340, 520, 420);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 100;
  key.shadow.camera.far = 2000;
  const E = 420;
  Object.assign(key.shadow.camera, { left: -E, right: E, top: E, bottom: -E });
  key.shadow.radius = 9;
  key.shadow.blurSamples = 16;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.8;
  scene.add(key, key.target);

  const fill = new THREE.DirectionalLight('#c8d6ee', 0.5);
  fill.position.set(-460, 260, -220);
  scene.add(fill);

  const rim = new THREE.DirectionalLight('#e8edf6', 0.9);
  rim.position.set(-140, 430, -560);
  scene.add(rim);

  scene.add(new THREE.HemisphereLight('#d8d3c8', '#191b1d', 0.55));

  // 地面：着色器绘制 + 接触阴影层
  const toneDark = '#17181b', toneLight = '#e0d5bd';
  const markDark = '#3a3d42', markLight = '#c3b393';
  const groundMat = new THREE.ShaderMaterial({
    vertexShader: GROUND_VERT,
    fragmentShader: GROUND_FRAG,
    uniforms: {
      uBg: { value: new THREE.Color(BG.dark) },
      uTone: { value: new THREE.Color(toneDark) },
      uMark: { value: new THREE.Color(markDark) },
      uK: { value: 0 },
    },
    toneMapped: false,
  });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(2000, 72), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = false;
  scene.add(ground);

  const shade = new THREE.Mesh(
    new THREE.CircleGeometry(2000, 72),
    new THREE.ShadowMaterial({ color: '#000000', opacity: 0.5 }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = 0.5;
  shade.receiveShadow = true;
  scene.add(shade);

  /** themeK 0→1 同步背景/雾/地面/灯光。 */
  const applyTheme = (k) => {
    const bg = new THREE.Color(BG.dark).lerp(new THREE.Color(BG.light), k);
    scene.background.copy(bg);
    scene.fog.color.copy(bg);
    scene.environmentIntensity = 0.9 - 0.25 * k;
    groundMat.uniforms.uBg.value.copy(bg);
    groundMat.uniforms.uTone.value.copy(new THREE.Color(toneDark).lerp(new THREE.Color(toneLight), k));
    groundMat.uniforms.uMark.value.copy(new THREE.Color(markDark).lerp(new THREE.Color(markLight), k));
    groundMat.uniforms.uK.value = k;
    shade.material.opacity = 0.5 - 0.22 * k;
    key.intensity = 1.9 - 0.4 * k;
    fill.intensity = 0.5 + 0.7 * k;
  };

  return { key, fill, rim, ground, shade, applyTheme };
}
