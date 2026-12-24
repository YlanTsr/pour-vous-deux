import * as THREE from 'three';
import { borne, mix, lisse, amorti, cloche, hasard, matiere, volume, fusion, placer, toile, lueur } from './outils.js';
import { Personnage } from './avatar.js';
import { PAPA, MAMAN } from './personnages.js';
import { Particules } from './particules.js';
import LETTRES from './lettres.json';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), HAUT = V(0, 1, 0);
const CHOC = V(0, 1.24, 0.1), MECHE = V(0, 1.075, 0.05);

function enseigne() {
  const parties = [];
  LETTRES.forEach((l, k) => {
    const p = new THREE.ShapePath();
    for (const [t, ...a] of l.c) t === 'M' ? p.moveTo(...a) : t === 'L' ? p.lineTo(...a) : t === 'Q' ? p.quadraticCurveTo(...a) : t === 'C' ? p.bezierCurveTo(...a) : p.currentPath && p.currentPath.closePath();
    const g = new THREE.ExtrudeGeometry(p.toShapes(true), { depth: 0.07, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.009, bevelSegments: 2, curveSegments: 7 });
    parties.push([g, placer(-l.largeur * 0.27, 2.86 - k * 0.52, -1.42, 0, 0, 0, 0.54)]);
  });
  return fusion(parties);
}

function verre() {
  const g = new THREE.Group(), L = (p, s = 28) => new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(...q)), s);
  const cristal = matiere('#fff6ea', { rough: 0.08, rim: 5, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide });
  const m = new THREE.Mesh(L([[0, 0.003], [0.04, 0.003], [0.041, 0.006], [0.012, 0.011], [0.0052, 0.024], [0.0052, 0.086], [0.014, 0.096], [0.036, 0.117], [0.045, 0.146], [0.0435, 0.178], [0.038, 0.208]]), cristal);
  const vin = new THREE.Mesh(L([[0, 0.0975], [0.0125, 0.099], [0.0335, 0.119], [0.0418, 0.144], [0.0418, 0.149], [0, 0.149]]), matiere('#7a0f22', { rough: 0.18, rim: 0.8 }));
  vin.castShadow = true; m.renderOrder = 3; g.add(vin, m); g.scale.setScalar(1.12);
  return g;
}

function chaise() {
  const tube = (pts, r, n = 30) => [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), n, r, 8)];
  return fusion([
    [new THREE.CylinderGeometry(0.25, 0.24, 0.045, 32), placer(0, 0.4, 0)],
    tube([[-0.2, 0.4, -0.16], [-0.215, 0.7, -0.235], [-0.17, 0.98, -0.29], [0, 1.07, -0.3], [0.17, 0.98, -0.29], [0.215, 0.7, -0.235], [0.2, 0.4, -0.16]], 0.0175, 40),
    tube([[-0.12, 0.4, -0.2], [-0.125, 0.68, -0.25], [0, 0.88, -0.29], [0.125, 0.68, -0.25], [0.12, 0.4, -0.2]], 0.0125),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => tube([[a * 0.17, 0.4, b * 0.16], [a * 0.19, 0.2, b * 0.18], [a * 0.215, 0, b * 0.22]], 0.0165, 8)),
  ]);
}

export class Restaurant {
  constructor() {
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(0);
    this.camera = new THREE.PerspectiveCamera(40, 0.46, 0.5, 30);
    this._decor(); this._table(); this._couple(); this._lumieres();
    this.poussieres = new Particules(200); s.add(this.poussieres.points);
    s.traverse((o) => { if (o.isMesh && o.userData.ombre === undefined && !o.isSprite) { o.receiveShadow = true; } });
    this.t = 0; this.doigt = 0; this.eclat = 0; this.vise = V(0, 1.4, 0); this.touche = false; this.dejaTouche = false; this.sombreDepuis = 0;
    this.decouvert = { papa: 0, maman: 0 }; this.tempsEclaire = 0; this.finale = -1; this.surprise = { papa: 0, maman: 0 };
    this.prochain = 3; this.action = null; this.bougie = 0; this.extinction = 0; this.rayon = new THREE.Raycaster(); this._av = V();
  }

  _decor() {
    const s = this.scene, al = hasard(8);
    const papier = toile(512, 512, (c) => {
      c.fillStyle = '#4b2440'; c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 5000; i++) { c.fillStyle = al() > 0.5 ? 'rgba(255,220,220,.03)' : 'rgba(0,0,0,.05)'; c.fillRect(al() * 512, al() * 512, 2, 1 + al() * 7); }
      const lune = (x, y, r) => { c.save(); c.translate(x, y); c.rotate(-0.4); c.fillStyle = '#94684e'; c.beginPath(); c.arc(0, 0, r, 0.9, 5.4); c.arc(r * 0.42, 0, r * 0.8, 5.05, 1.25, true); c.fill(); c.restore(); };
      const etoile = (x, y, r) => { c.fillStyle = '#845a49'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * 0.3 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); };
      lune(128, 128, 30); lune(384, 384, 30); etoile(384, 128, 17); etoile(128, 384, 17);
      for (const [x, y] of [[0, 0], [256, 256], [512, 0], [0, 512], [512, 512], [256, 0], [0, 256], [256, 512], [512, 256]]) etoile(x, y, 7);
    });
    papier.wrapS = papier.wrapT = THREE.RepeatWrapping; papier.repeat.set(7, 6);
    const mur = new THREE.Mesh(new THREE.PlaneGeometry(9, 7.6), matiere('#ffffff', { map: papier, rough: 0.9, rim: 0 })); mur.position.set(0, 3.4, -1.5); s.add(mur);
    const lambris = [], bois = '#4a2a22';
    lambris.push([new THREE.BoxGeometry(9, 1.02, 0.05), placer(0, 0.5, -1.48)], [new THREE.BoxGeometry(9, 0.05, 0.12), placer(0, 1.04, -1.44)], [new THREE.BoxGeometry(9, 0.16, 0.09), placer(0, 0.08, -1.45)]);
    for (let i = -6; i <= 6; i++) for (const [w, h, x, y] of [[0.5, 0.025, 0, 0.88], [0.5, 0.025, 0, 0.26], [0.025, 0.62, -0.25, 0.57], [0.025, 0.62, 0.25, 0.57]]) lambris.push([new THREE.BoxGeometry(w, h, 0.03), placer(i * 0.66 + x, y, -1.445)]);
    s.add(new THREE.Mesh(fusion(lambris), matiere(bois, { rough: 0.55, rim: 0.2 })));
    const parquet = toile(512, 512, (c) => {
      for (let i = 0; i < 8; i++) for (let j = -1; j < 4; j++) {
        const k = 0.8 + 0.4 * al(); c.fillStyle = `rgb(${94 * k | 0},${54 * k | 0},${36 * k | 0})`;
        const y0 = j * 170 + (i % 2) * 85; c.fillRect(i * 64, y0, 63, 168.5);
        for (let q = 0; q < 14; q++) { c.fillStyle = 'rgba(30,10,5,.16)'; c.fillRect(i * 64 + al() * 60, y0 + al() * 60, 1, 50 + al() * 100); }
      }
    });
    parquet.wrapS = parquet.wrapT = THREE.RepeatWrapping; parquet.repeat.set(5, 4);
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(9, 8), matiere('#ffffff', { map: parquet, rough: 0.5, rim: 0 })); sol.rotation.x = -Math.PI / 2; sol.position.z = 2.4; s.add(sol);
    const lettres = new THREE.Mesh(enseigne(), matiere('#e0ab5c', { rough: 0.32, rim: 0.7, metalness: 0.3 })); lettres.castShadow = true; s.add(lettres);
    // un paquet de Noël oublié au pied de la table
    const pq = new THREE.Group(), ruban = matiere('#e7c37a', { rough: 0.35, rim: 0.8 });
    pq.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.26), matiere('#a01c2c', { rough: 0.6 })), new THREE.Mesh(fusion([
      [new THREE.BoxGeometry(0.045, 0.224, 0.264)], [new THREE.BoxGeometry(0.304, 0.224, 0.045)],
      ...[-1, 1].map((k) => [new THREE.TorusGeometry(0.042, 0.013, 8, 22), placer(k * 0.045, 0.138, 0, 0, 0.3 * k, k * 0.75, 1.15, 0.8, 1.7)]), [new THREE.SphereGeometry(0.02, 12, 10), placer(0, 0.122, 0)]]), ruban));
    pq.position.set(0.56, 0.11, 0.74); pq.rotation.y = -0.5; pq.traverse((o) => { o.castShadow = true; }); s.add(pq);
  }

  _table() {
    const s = this.scene, t = this.table = new THREE.Group(); t.position.set(0, 0, 0.26); s.add(t);
    const plis = (a, k) => 1 + (0.045 * Math.sin(a * 11) + 0.022 * Math.sin(a * 17 + 1)) * lisse(0.93, 0.3, k);
    const nappe = new THREE.Mesh(volume([[0.03, 0.475, 0.475], [0.25, 0.45, 0.45], [0.5, 0.425, 0.425], [0.7, 0.408, 0.408], [0.748, 0.402, 0.402], [0.76, 0.385, 0.385], [0.762, 0.2, 0.2], [0.762, 0.002, 0.002]], { seg: 160, etages: 40, pli: plis }), matiere('#f7ecdb', { rough: 0.9, rim: 0.7 }));
    nappe.castShadow = true; t.add(nappe);
    const L = (p) => new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(...q)), 40), assiette = L([[0, 0.006], [0.062, 0.006], [0.075, 0.01], [0.112, 0.02], [0.115, 0.0225], [0.111, 0.0235], [0.076, 0.0145], [0, 0.0125]]);
    const vais = [], mets = [], al = hasard(4), couverts = [];
    for (const k of [-1, 1]) {
      vais.push([assiette, placer(k * 0.215, 0.762, 0.0)]);
      mets.push([new THREE.SphereGeometry(1, 18, 12), placer(k * 0.23, 0.786, -0.015, 0, k, 0, 0.042, 0.017, 0.03), '#8a4526']);
      for (let i = 0; i < 7; i++) mets.push([new THREE.SphereGeometry(0.0115, 10, 8), placer(k * 0.215 + (al() - 0.5) * 0.05, 0.786 + al() * 0.007, 0.035 + al() * 0.025), i % 3 ? '#6d9a3f' : '#e08a35']);
      mets.push([new THREE.SphereGeometry(1, 14, 10), placer(k * 0.18, 0.785, 0.005, 0, 0, 0, 0.027, 0.02, 0.027), '#f0d18a']);
      const an = k * 0.6;
      couverts.push([new THREE.CylinderGeometry(0.0035, 0.0045, 0.15, 8), placer(k * 0.345, 0.768, 0.06, Math.PI / 2, 0, an)], [new THREE.SphereGeometry(1, 12, 8), placer(k * 0.345 + Math.sin(-an) * 0.0, 0.768, -0.02, 0, -an, 0, 0.011, 0.0035, 0.023)]);
    }
    const mv = new THREE.Mesh(fusion(vais), matiere('#fdf7ee', { rough: 0.25, rim: 0.4 })), mm = new THREE.Mesh(fusion(mets), matiere('#ffffff', { vertexColors: true, rough: 0.55 })), mc = new THREE.Mesh(fusion(couverts), matiere('#e9e2d6', { rough: 0.25, metalness: 0.3 }));
    // bougeoir, éteint comme il se doit
    const laiton = matiere('#d6a552', { rough: 0.3, metalness: 0.3, rim: 0.7 }), bz = MECHE.z - 0.26;
    const boug = new THREE.Mesh(L([[0, 0], [0.047, 0.002], [0.049, 0.008], [0.02, 0.016], [0.009, 0.03], [0.013, 0.055], [0.0085, 0.08], [0.0085, 0.11], [0.024, 0.122], [0.025, 0.127], [0.016, 0.13], [0.0155, 0.15], [0, 0.15]]), laiton); boug.position.set(0, 0.762, bz);
    const cire = new THREE.Mesh(volume([[0.13, 0.0125, 0.0125], [0.28, 0.0122, 0.0122], [0.297, 0.0105, 0.0105], [0.3, 0.004, 0.004]], { seg: 16, etages: 8 }), this.matCire = matiere('#fff3dc', { rough: 0.6, emissive: '#ff9a45', emissiveIntensity: 0 })); cire.position.copy(boug.position);
    const mch = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.016, 6), matiere('#241a14')); mch.position.set(0, MECHE.y - 0.008, bz);
    for (const m of [mv, mm, mc, boug, cire]) m.castShadow = true;
    t.add(mv, mm, mc, boug, cire, mch);
    this.flamme = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.17), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, f: { value: 0 } },
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec2 u; uniform float t, f; void main(){ vec2 p = (u - vec2(.5,.16)) * vec2(1.,1.); p.x += sin(t*7. + p.y*9.)*.022*p.y*4.; float y = p.y / .62; float l = .2 * pow(max(0., y + .13), .5) * pow(max(0., 1. - y), 1.1);
        float d = abs(p.x) / max(l, .001); float c = smoothstep(1.05, .25, d) * step(-.13, y) * step(y, 1.); vec3 k = mix(vec3(1.,.42,.08), vec3(1.,.93,.7), smoothstep(1., .1, d) * smoothstep(1.05, .2, y)); k = mix(vec3(.2,.35,1.)*.5, k, smoothstep(-.12,.12,y)); gl_FragColor = vec4(k * c * f * 1.6, 1.); }`,
    })); this.flamme.position.set(0, MECHE.y + 0.052, bz); this.flamme.renderOrder = 4; t.add(this.flamme);
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: lueur(), color: '#ff9d4a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); this.halo.scale.setScalar(1.5); this.halo.position.set(0, MECHE.y + 0.05, bz); t.add(this.halo);
  }

  _couple() {
    const s = this.scene, p = this.papa = new Personnage(PAPA), m = this.maman = new Personnage(MAMAN);
    p.groupe.position.set(-0.53, 0.5, -0.13); p.groupe.rotation.y = 0.82;
    m.groupe.position.set(0.53, 0.5, -0.13); m.groupe.rotation.y = -0.82;
    const g = chaise(), mt = matiere('#3a1d14', { rough: 0.4, rim: 0.5 });
    for (const q of [p, m]) { const c = new THREE.Mesh(g, mt); c.position.copy(q.groupe.position).setY(0); c.rotation.y = q.groupe.rotation.y; c.castShadow = true; s.add(c, q.groupe); }
    // mains jointes sur la nappe, au premier plan
    const a = p.mains.droite, b = m.mains.gauche; a.local = b.local = false;
    a.cible.set(-0.055, 0.8, 0.4); b.cible.set(0.062, 0.852, 0.385); p.pose('droite', 'repos'); m.pose('gauche', 'pose');
    a.quat = base(V(0.9, 0.15, -0.1), V(0.1, 0.25, -1), 1); b.quat = base(V(-0.95, -0.05, 0.05), V(0, -1, -0.12), 1);
    this.verres = [this._verre(p, 'gauche', -1), this._verre(m, 'droite', 1)];
    // volumes simplifiés pour savoir ce que le doigt éclaire
    const inv = new THREE.MeshBasicMaterial({ visible: false }), cibles = this.cibles = [];
    const ajoute = (geo, x, y, z) => { const q = new THREE.Mesh(geo, inv); q.position.set(x, y, z); q.userData.ombre = false; s.add(q); q.updateMatrixWorld(); cibles.push(q); return q; };
    ajoute(new THREE.SphereGeometry(0.3, 12, 10), -0.48, 1.45, -0.08); ajoute(new THREE.SphereGeometry(0.33, 12, 10), 0.48, 1.42, -0.08);
    ajoute(new THREE.CapsuleGeometry(0.27, 0.35, 4, 10), -0.53, 0.8, -0.13); ajoute(new THREE.CapsuleGeometry(0.24, 0.35, 4, 10), 0.53, 0.8, -0.13);
    ajoute(new THREE.CylinderGeometry(0.4, 0.46, 0.77, 16), 0, 0.385, 0.26);
    ajoute(new THREE.PlaneGeometry(30, 30), 0, 3, -1.48); const so = ajoute(new THREE.PlaneGeometry(30, 30), 0, 0, 0); so.rotation.x = -Math.PI / 2; so.updateMatrixWorld();
  }

  _verre(perso, cle, cote) {
    const g = verre(); this.scene.add(g);
    const main = perso.mains[cle]; main.local = false; main.quat = new THREE.Quaternion(); main.pole.set(cote * -0.2 * (cle === 'gauche' ? 1 : 1), -1, -0.1); perso.pose(cle, 'prise');
    return { g, perso, cle, cote, main, toast: 0, boire: 0, repos: V(cote * 0.15, 0.764, 0.07), pos: V(), haut: V(0, 1, 0), rate: 0 };
  }

  _lumieres() {
    const s = this.scene, l = this.spot = new THREE.SpotLight('#ffe2b8', 0, 0, 0.145, 1, 2);
    l.position.set(-0.9, 3.2, 5.2); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.camera.near = 2.5; l.shadow.camera.far = 9; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.012; l.shadow.radius = 3;
    s.add(l, l.target);
    this.appoint = new THREE.PointLight('#ffb978', 0, 2.6, 1.6); s.add(this.appoint);
    this.feu = new THREE.PointLight('#ffb673', 0, 7, 1.3); this.feu.position.copy(MECHE).add(V(0, 0.1, 0.16)); s.add(this.feu);
    this.ambiance = new THREE.HemisphereLight('#ffdcb8', '#8a4a4a', 0); s.add(this.ambiance);
    this.face = new THREE.PointLight('#ffd0a0', 0, 9, 1.2); this.face.position.set(-0.35, 2.1, 2.6); s.add(this.face);
  }

  cadrer(aspect) {
    const c = this.camera, d = 6.2; c.aspect = aspect;
    const t = Math.max(0.93 / d / aspect, 1.75 / d);
    c.fov = 2 * Math.atan(t) * 180 / Math.PI; c.position.set(0, 1.72, d); c.lookAt(0, 1.5, 0); c.updateProjectionMatrix(); c.updateMatrixWorld();
  }

  /** x, y entre -1 et 1. */
  pointer(x, y) {
    this.rayon.setFromCamera({ x, y }, this.camera);
    const h = this.rayon.intersectObjects(this.cibles, false)[0];
    if (h) this._cible = h.point.clone();
    if (!this.touche && this._cible) { this.vise.copy(this._cible); this._av.copy(this._cible); }
    this.touche = true; this.dejaTouche = true;
  }
  lacher() { this.touche = false; }

  demarrerFinale() { if (this.finale < 0) { this.finale = 0; this.action = null; } }

  maj(dt) {
    const t = this.t += dt, L = this.poussieres, { papa, maman, spot } = this;
    // ---- lumière du doigt
    this.doigt = amorti(this.doigt, this.touche ? 1 : 0, this.touche ? 9 : 1.9, dt);
    if (!this.touche && this.doigt < 0.004) this.doigt = 0;
    if (this._cible) this.vise.lerp(this._cible, 1 - Math.exp(-13 * dt));
    const v = this.vise, viv = this.doigt * (0.97 + 0.03 * Math.sin(t * 11) * Math.sin(t * 5.3)), jour = this.bougie;
    spot.intensity = 175 * viv * (1 - 0.45 * jour); spot.target.position.copy(v); spot.position.set(-0.9 + v.x * 0.55, 3.1 + (v.y - 1.4) * 0.35, 5.3);
    this.appoint.intensity = 0.85 * viv * (1 - 0.4 * jour); this.appoint.position.set(v.x + 0.12, v.y - 0.1, v.z + 0.85);
    if (this.touche && this._cible) {
      const dep = this._av.distanceTo(v); this._sil = (this._sil || 0) + dep * 26 + dt * 3;
      while (this._sil > 1) { this._sil--; const r = () => Math.random() - 0.5; L.jette(v.x + r() * 0.22, v.y + r() * 0.22, v.z + 0.35 + r() * 0.3, r() * 0.12, 0.05 + r() * 0.1, r() * 0.1, 0.02 + Math.random() * 0.03, 1.2 + Math.random() * 1.6); }
    }
    this._av.copy(v);
    // ---- découverte
    const vus = [['papa', papa, -0.48, 1.45], ['maman', maman, 0.48, 1.42]];
    for (const [n, , x, y] of vus) {
      const e = this.doigt * lisse(0.62, 0.2, Math.hypot(v.x - x, (v.y - y) * 0.9));
      if (e > 0.45 && this.touche) { if (this.decouvert[n] === 0) this.surprise[n] = 1; this.decouvert[n] += dt; }
      this[n + 'Lum'] = e;
    }
    if (this.touche) this.tempsEclaire += dt;
    if (this.finale < 0 && ((this.decouvert.papa > 1.1 && this.decouvert.maman > 1.1 && this.tempsEclaire > 6.5) || this.tempsEclaire > 15)) this.demarrerFinale();
    // ---- regards luisants quand la lumière retombe
    this.sombreDepuis = this.touche || !this.dejaTouche || this.finale >= 0 ? 0 : this.sombreDepuis + dt;
    const luit = 0.8 * lisse(0.9, 1.8, this.sombreDepuis) * lisse(9, 6, this.sombreDepuis); papa.lueurYeux(luit); maman.lueurYeux(luit);
    // ---- petites actions
    if (this.finale < 0) {
      if (!this.action && (this.prochain -= dt) < 0) { this.action = { n: ['boireP', 'rire', 'boireM', 'pencher'][this._na = ((this._na ?? -1) + 1) % 4], t: 0 }; this.prochain = 1.4 + Math.random() * 1.6; }
      if (this.action && (this.action.t += dt) > 4) this.action = null;
    }
    const ac = this.action, k = ac ? ac.t : 0, env = (a, b, c, d) => lisse(a, b, k) * lisse(d, c, k);
    const rire = ac && ac.n === 'rire' ? env(0.1, 0.5, 2.6, 3.4) : 0, penche = ac && ac.n === 'pencher' ? env(0, 1, 2.8, 3.9) : 0;
    const [vp, vm] = this.verres;
    vp.boire = ac && ac.n === 'boireP' ? env(0.2, 1.1, 2.7, 3.7) : 0; vp.rate = ac && ac.n === 'boireP' ? lisse(1.75, 1.35, k) : 0;
    vm.boire = ac && ac.n === 'boireM' ? env(0.2, 1.1, 2.4, 3.4) : 0; vp.toast = vm.toast = 0;
    // ---- le toast, puis la bougie
    let joie = 0;
    if (this.finale >= 0) {
      const f0 = this.finale, f = this.finale += dt;
      vp.toast = vm.toast = lisse(0.15, 1.3, f) * lisse(3.7, 2.6, f);
      vp.boire = lisse(2.7, 3.5, f) * lisse(5.6, 4.7, f); vm.boire = lisse(2.8, 3.6, f) * lisse(5.4, 4.5, f); joie = lisse(0.2, 0.9, f) * lisse(2.9, 2.3, f) + 0.75 * lisse(5.3, 6, f);
      if (f0 < 1.42 && f >= 1.42) for (let i = 0; i < 70; i++) { const a = Math.random() * 6.28, b = Math.random() * 6.28, r = 0.25 + Math.random() * 0.9; L.jette(0, CHOC.y + 0.16, CHOC.z + 0.05, Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r + 0.25, Math.sin(a) * Math.cos(b) * r * 0.6, 0.02 + Math.random() * 0.045, 0.9 + Math.random() * 1.5, 0.75); }
      if (f > 1.42 && f < 2.3) { const u = (f - 1.42) / 0.88; L.jette(Math.sin(u * 9) * 0.03 * (1 - u), mix(CHOC.y + 0.16, MECHE.y, u * u), mix(CHOC.z + 0.05, MECHE.z, u), 0, 0, 0, 0.075, 0.35); }
      this.bougie = lisse(2.25, 4.6, f);
    }
    if (this.extinction > 0) { this.extinction += dt; this.bougie *= lisse(1.06, 1, this.extinction); this.doigt *= lisse(1.6, 1, this.extinction); }
    const vac = 0.92 + 0.05 * Math.sin(t * 9.1) + 0.03 * Math.sin(t * 23), souffle = this.extinction ? 1 + 0.5 * Math.sin(this.extinction * 40) * lisse(0.4, 1, this.extinction) : 1;
    const eclat = this.finale >= 0 ? lisse(0.1, 0.9, this.finale) * lisse(4, 2.4, this.finale) : 0;
    this.feu.intensity = 1.25 * this.bougie * vac * souffle + 0.5 * eclat; this.ambiance.intensity = 0.85 * this.bougie + 0.05 * eclat; this.face.intensity = 4.2 * this.bougie + 1.1 * eclat; this.matCire.emissiveIntensity = 0.5 * this.bougie;
    this.flamme.material.uniforms.t.value = t; this.flamme.material.uniforms.f.value = lisse(0, 0.06, this.bougie) * souffle; this.halo.material.opacity = 0.42 * lisse(0, 0.3, this.bougie) * vac;
    // ---- personnages
    for (const [n, p] of vus) {
      const autre = p === papa ? maman : papa, s = p === papa ? 1 : -1, lum = this[n + 'Lum'], verreP = p === papa ? vp : vm;
      this.surprise[n] = Math.max(0, this.surprise[n] - dt * 0.9); const su = this.surprise[n];
      const boit = verreP.boire, amour = joie + penche * 0.6;
      if (luit > 0.02) p.regard = _r1.set(0, 1.5, 6); else if (this.doigt > 0.25 && this.finale < 0) p.regard = _r1.copy(v).add(V(0, 0, 1.4)); else autre.tete.getWorldPosition(p.regard = p === papa ? _r1b : _r2b);
      const vers = this.finale < 0 ? this.doigt * lisse(1.3, 0.2, Math.abs(v.x - p.groupe.position.x)) : 0;
      p.cible.sourire = borne(0.55 + 0.35 * lum + rire * 0.45 + amour * 0.45 - boit * 0.5); p.cible.ouvert = borne(rire * (0.55 + 0.25 * Math.sin(t * 13 + p.phase)) + su * 0.45 + joie * (0.42 + 0.1 * Math.sin(t * 8 + p.phase)) - boit) * (1 - boit);
      p.cible.sourcils = borne(su * 1.2 + (luit > 0.02 ? 0.9 : 0) + rire * 0.35 + joie * 0.4, 0, 1.1); p.cible.plisse = borne(rire * 0.85 + joie * 0.5 + boit * 0.4 + cloche(su, 0.72, 0.13) * 0.9 + lum * 0.1);
      const cad = rire * 0.035 * Math.sin(t * 13 + p.phase);
      p.penche.set(0.1 + 0.05 * amour - 0.05 * rire + cad * 0.6, s * 0.03, 0);
      p.rotationTete.set(amorti(p.rotationTete.x, -0.02 - 0.16 * rire - 0.1 * boit + 0.05 * amour - 0.1 * vers * (v.y - 1.4) + cad, 7, dt), amorti(p.rotationTete.y, s * (luit > 0.02 ? -0.5 : mix(mix(0.24, 0.02, joie), -0.3, vers)), 5, dt), amorti(p.rotationTete.z, s * (-0.05 - 0.07 * amour), 5, dt));
    }
    for (const r of this.verres) this._tenir(r, t);
    papa.maj(t, dt); maman.maj(t, dt);
    for (const r of this.verres) this._poserVerre(r);
    L.maj(dt, t);
  }

  _tenir(r) {
    const p = r.perso, s = -r.cote, pos = r.pos, haut = r.haut;
    const rebond = this.finale > 1.4 ? -0.035 * Math.exp(-(this.finale - 1.42) * 5) * Math.sin((this.finale - 1.42) * 16) : 0;
    pos.copy(r.repos); _u.copy(CHOC); _u.x = r.cote * (0.052 + Math.abs(rebond)); pos.lerp(_u, r.toast); pos.y += 0.05 * Math.sin(Math.PI * r.toast) * 0.4;
    haut.set(-r.cote * 0.1 * r.toast, 1, 0);
    if (r.boire > 0) { // le bord du verre rejoint les lèvres… parfois après avoir trouvé le nez
      const R = p.c.tete.rayon; _u.set(s * 0.0, -R * (0.5 - 0.42 * r.rate), R * (1.06 + 0.12 * r.rate)); p.tete.localToWorld(_u);
      p.tete.getWorldQuaternion(_q); _w.set(0, 0.62, -0.72).applyQuaternion(_q).normalize(); _w.lerp(HAUT, 1 - r.boire).normalize();
      const b = r.boire; _x.copy(_u).addScaledVector(_w, -0.232); _x.y -= 0.004;
      pos.lerp(_x, b); pos.y -= 0.03 * Math.sin(Math.PI * b); haut.lerp(_w, b).normalize();
    } else haut.normalize();
    // la main s'enroule autour du ballon du verre
    _f.set(-r.cote * 0.62, 0.12, 0.78 * (1 - r.boire * 1.2)).normalize();
    r.main.quat.copy(base2(haut, _f, r.main.s));
    const e = p.c.nom === 'papa' ? 1.14 : 0.92;
    _u.set(0, 0.086 * e, 0.036 * e).applyQuaternion(r.main.quat);
    r.main.cible.copy(pos).addScaledVector(haut, 0.112).sub(_u);
  }
  _poserVerre(r) { // recale le verre sur la main réelle (bras tendu, respiration)
    const e = r.perso.c.nom === 'papa' ? 1.14 : 0.92, m = r.main.main; m.updateWorldMatrix(true, false);
    _u.set(0, 0.086 * e, 0.036 * e); m.localToWorld(_u); r.g.quaternion.setFromUnitVectors(HAUT, r.haut); r.g.position.copy(_u).addScaledVector(r.haut, -0.112);
    if (r.toast + r.boire < 0.02) r.g.position.y = Math.max(r.g.position.y, 0.764);
  }
}
const _r1 = V(), _r1b = V(), _r2b = V(), _u = V(), _w = V(), _x = V(), _f = V(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _q2 = new THREE.Quaternion();
/** Quaternion de main : y = direction des doigts, z = paume. */
function base(y, z) { const Yy = y.clone().normalize(), X = V().crossVectors(Yy, z).normalize(), Z = V().crossVectors(X, Yy); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Yy, Z)); }
/** Main qui serre un objet d'axe `haut`, pouce vers le haut (s = +1 main gauche, -1 main droite). */
function base2(haut, doigts, s) { const X = V().copy(haut).multiplyScalar(-s), Yy = doigts.clone().addScaledVector(X, -doigts.dot(X)).normalize(), Z = V().crossVectors(X, Yy); return _q2.setFromRotationMatrix(_m.makeBasis(X, Yy, Z)); }
