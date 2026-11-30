import * as THREE from 'three';

export class FlowSystem {
  constructor(routes) {
    this.routes = routes;
    this.visible = true;
    this.playing = true;
    this.speed = 1;
    this.load = 1;
    this.filter = 'all';
    this.time = 0;
    this.particles = [];

    let total = 0;
    for (const route of routes) {
      const count = Math.max(5, Math.min(14, Math.round(route.curve.getLength() / 7)));
      for (let index = 0; index < count; index += 1) {
        this.particles.push({ route, phase: index / count, offset: (index % 3 - 1) * 0.11 });
      }
      total += count;
    }

    this.positions = new Float32Array(total * 3);
    this.colors = new Float32Array(total * 3);
    this.alphas = new Float32Array(total);
    this.sizes = new Float32Array(total);
    const color = new THREE.Color();
    this.particles.forEach((particle, index) => {
      color.set(particle.route.color);
      this.colors[index * 3] = color.r;
      this.colors[index * 3 + 1] = color.g;
      this.colors[index * 3 + 2] = color.b;
      this.sizes[index] = particle.route.major ? 1.5 : 1.0;
      this.alphas[index] = 1;
    });

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    geometry.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphas, 1).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(this.sizes, 1));
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      uniforms: { uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) } },
      vertexShader: `
        attribute float aAlpha;
        attribute float aSize;
        varying vec3 vColor;
        varying float vAlpha;
        uniform float uPixelRatio;
        void main() {
          vColor = color;
          vAlpha = aAlpha;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(aSize * uPixelRatio * (170.0 / -mvPosition.z), 1.5, 11.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          float core = smoothstep(0.5, 0.08, d);
          float halo = smoothstep(0.5, 0.2, d) * 0.45;
          float alpha = (core + halo) * vAlpha;
          if (alpha < 0.02) discard;
          gl_FragColor = vec4(vColor * (1.0 + core * 0.8), alpha);
        }
      `
    });
    this.points = new THREE.Points(geometry, material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 8;
    this.update(0);
  }

  setVisible(value) {
    this.visible = value;
    this.points.visible = value;
  }

  setPlaying(value) {
    this.playing = value;
  }

  setSpeed(value) {
    this.speed = value;
  }

  setLoad(value) {
    this.load = value;
  }

  setFilter(value) {
    this.filter = value;
  }

  update(delta) {
    if (this.playing) this.time += delta * this.speed * this.load;
    let changed = false;
    const point = new THREE.Vector3();
    this.particles.forEach((particle, index) => {
      const route = particle.route;
      const active = this.visible && (this.filter === 'all' || route.stage === this.filter);
      const alpha = active ? (route.minor ? 0.65 : 1) : 0;
      if (this.alphas[index] !== alpha) {
        this.alphas[index] = alpha;
        changed = true;
      }
      if (!active) return;
      const t = (particle.phase + this.time * (route.major ? 0.032 : 0.045)) % 1;
      route.curve.getPointAt(t, point);
      this.positions[index * 3] = point.x;
      this.positions[index * 3 + 1] = point.y + 0.24 + particle.offset;
      this.positions[index * 3 + 2] = point.z;
    });
    this.points.geometry.attributes.position.needsUpdate = true;
    if (changed) this.points.geometry.attributes.aAlpha.needsUpdate = true;
  }

  dispose() {
    this.points.geometry.dispose();
    this.points.material.dispose();
  }
}
