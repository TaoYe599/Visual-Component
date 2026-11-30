import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutlinePass } from 'three/addons/postprocessing/OutlinePass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export function createEffects({ renderer, scene, camera }) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const outline = new OutlinePass(new THREE.Vector2(window.innerWidth, window.innerHeight), scene, camera);
  outline.edgeStrength = 3.8;
  outline.edgeGlow = 0.65;
  outline.edgeThickness = 1.15;
  outline.pulsePeriod = 0;
  outline.visibleEdgeColor.set('#79fff0');
  outline.hiddenEdgeColor.set('#1b6965');
  composer.addPass(outline);
  const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.3, 0.48, 0.88);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let selected = null;
  return {
    setSelected(object) {
      selected = object;
      outline.selectedObjects = object ? [object] : [];
      outline.edgeStrength = 3.8;
    },
    setHovered(object) {
      outline.selectedObjects = object ? [object] : selected ? [selected] : [];
      outline.edgeStrength = object ? 2.3 : 3.8;
    },
    setTheme(k) {
      outline.visibleEdgeColor.set('#79fff0').lerp(new THREE.Color('#177f78'), k);
      outline.hiddenEdgeColor.set('#1b6965').lerp(new THREE.Color('#7eb6b0'), k);
      bloom.strength = THREE.MathUtils.lerp(0.3, 0.12, k);
      bloom.threshold = THREE.MathUtils.lerp(0.88, 1.05, k);
    },
    resize(width, height, pixelRatio) {
      composer.setPixelRatio(pixelRatio);
      composer.setSize(width, height);
    },
    render() {
      composer.render();
    },
    info() {
      return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
    },
  };
}
