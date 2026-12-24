import * as THREE from 'three';

/** Petites poussières lumineuses : sillage du doigt, étincelles du toast. */
export class Particules {
  constructor(n = 180) {
    this.n = n; this.i = 0;
    this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.d = new Float32Array(n * 2); this.vie = new Float32Array(n); this.max = new Float32Array(n).fill(1); this.g = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('d', new THREE.BufferAttribute(this.d, 2).setUsage(THREE.DynamicDrawUsage));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { h: { value: 800 }, couleur: { value: new THREE.Color('#ffd08a') } },
      vertexShader: 'attribute vec2 d; uniform float h; varying float a; void main(){ a = d.y; vec4 q = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * q; gl_PointSize = d.x * h * projectionMatrix[1][1] / -q.z; }',
      fragmentShader: 'uniform vec3 couleur; varying float a; void main(){ float r = length(gl_PointCoord - .5) * 2.; float f = exp(-r*r*7.) + .8*exp(-r*r*60.); if (a < .003 || r > 1.) discard; gl_FragColor = vec4(couleur * f * a, 1.); }',
    }));
    this.points.frustumCulled = false;
  }
  jette(x, y, z, vx, vy, vz, taille, duree, gravite = 0) {
    const i = this.i = (this.i + 1) % this.n;
    this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.d[i * 2] = taille; this.vie[i] = this.max[i] = duree; this.g[i] = gravite;
  }
  maj(dt, t) {
    for (let i = 0; i < this.n; i++) {
      if (this.vie[i] <= 0) { this.d[i * 2 + 1] = 0; continue; }
      this.vie[i] -= dt; const k = i * 3, f = Math.exp(-1.6 * dt);
      this.v[k] = this.v[k] * f + Math.sin(t * 1.3 + i) * 0.05 * dt; this.v[k + 1] = this.v[k + 1] * f - this.g[i] * dt; this.v[k + 2] *= f;
      for (let j = 0; j < 3; j++) this.p[k + j] += this.v[k + j] * dt;
      const u = Math.max(0, this.vie[i] / this.max[i]);
      this.d[i * 2 + 1] = Math.min(1, (1 - u) * 8) * u * (0.72 + 0.28 * Math.sin(t * 9 + i * 2.1));
    }
    this.points.geometry.attributes.position.needsUpdate = this.points.geometry.attributes.d.needsUpdate = true;
  }
}
