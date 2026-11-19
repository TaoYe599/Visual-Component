import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { OutlinePass } from 'three/addons/postprocessing/OutlinePass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

/**
 * 后期链：RenderPass → GTAO（环境光遮蔽，体积感的关键）→ OutlinePass
 *        → UnrealBloomPass（LED/水流辉光）→ OutputPass。
 * 深色主题辉光更强；白模下 GTAO 减弱、辉光压低。
 */
export function createEffects({ renderer, scene, camera }) {
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 8 }));
  composer.addPass(new RenderPass(scene, camera));

  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = 0.9;
  gtao.updateGtaoMaterial({
    radius: 14,
    distanceExponent: 1.2,
    thickness: 1.2,
    scale: 1.1,
    samples: 12,
    distanceFallOff: 1.0,
    screenSpaceRadius: false,
  });
  gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
  composer.addPass(gtao);

  const outline = new OutlinePass(new THREE.Vector2(4, 4), scene, camera);
  outline.edgeStrength = 3.2;
  outline.edgeGlow = 0.9;
  outline.edgeThickness = 1.6;
  outline.visibleEdgeColor.set('#ffb35c');
  outline.hiddenEdgeColor.set('#7a4a16');
  composer.addPass(outline);

  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.34, 0.4, 0.9);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const resize = (w, h, pr) => {
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    outline.setSize(w, h);
    gtao.setSize(w, h);
  };

  const applyTheme = (k) => {
    bloom.strength = 0.38 - 0.28 * k;
    bloom.threshold = 0.9 + 0.04 * k;
    outline.edgeStrength = 3.2 - 1.0 * k;
    outline.edgeGlow = 0.9 - 0.45 * k;
    gtao.blendIntensity = 0.95 - 0.35 * k;
  };

  const setQuality = ({ ao }) => {
    if (ao !== undefined) gtao.enabled = ao;
  };

  /** 悬停描边（暖白）与选中描边（琥珀）分通道。 */
  const setHover = (objects) => {
    outline.selectedObjects = objects || [];
  };

  return { composer, outline, bloom, gtao, resize, applyTheme, setQuality, setHover };
}
