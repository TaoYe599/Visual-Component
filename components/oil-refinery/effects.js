import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { OutlinePass } from 'three/addons/postprocessing/OutlinePass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

/**
 * 后期链：RenderPass → GTAO（体积感）→ OutlinePass（悬停/选中描边）
 *        → UnrealBloomPass（火焰/钠灯/指示辉光）→ OutputPass。
 * 黄昏主题辉光更强；日景压低。
 */
export function createEffects({ renderer, scene, camera }) {
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));

  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.8;
  gtao.updateGtaoMaterial({
    radius: 7,
    distanceExponent: 1.1,
    thickness: 1.2,
    scale: 1.0,
    samples: 8,
    distanceFallOff: 1.0,
    screenSpaceRadius: false,
  });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
  composer.addPass(gtao);

  const outline = new OutlinePass(new THREE.Vector2(4, 4), scene, camera);
  outline.edgeStrength = 2.8;
  outline.edgeGlow = 0.7;
  outline.edgeThickness = 1.4;
  outline.visibleEdgeColor.set('#ffb35c');
  outline.hiddenEdgeColor.set('#7a4a16');
  composer.addPass(outline);

  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.42, 0.5, 0.86);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const resize = (w, h, pr) => {
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    outline.setSize(w, h);
    gtao.setSize(w, h);
  };

  const applyTheme = (k) => {
    bloom.strength = 0.46 - 0.3 * k;
    bloom.threshold = 0.86 + 0.06 * k;
    outline.edgeStrength = 2.8 - 0.8 * k;
    outline.edgeGlow = 0.7 - 0.3 * k;
    gtao.blendIntensity = 0.85 - 0.3 * k;
  };

  const setQuality = ({ ao }) => {
    if (ao !== undefined) gtao.enabled = ao;
  };

  const setHover = (objects) => {
    outline.selectedObjects = objects || [];
  };

  return { composer, outline, bloom, gtao, resize, applyTheme, setQuality, setHover };
}
