import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { borne, mix, lisse, amorti, cloche, hasard, matiere, volume, fusion, placer, toile, lueur } from './outils.js';
import { Personnage } from './avatar.js';
import { PAPA, MAMAN } from './personnages.js';
import { Particules } from './particules.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const R = 7, AVANT = 7.4, ETAGES = [2.85, 4.95, 7.05];         // salle en fer à cheval, trois balcons
const SCENE_Y = 0.35, SCENE_Z = 8, OUV = 3.25, HAUTEUR = 6.3;  // cadre de scène
const PORTES = [-1.75, 0, 1.75], FOND = 10.9, CYCLE = 16;
const solY = (z) => (z < 0 ? -z * 0.16 : -z * 0.15);

/* ------------------------------------------------------- fer à cheval */

const LONG = 2 * AVANT + Math.PI * R;
/** Point à l'abscisse s du fer à cheval, avec la normale tournée vers la salle. */
function fer(s) {
  if (s < AVANT) return { x: -R, z: AVANT - s, nx: 1, nz: 0 };
  if (s > LONG - AVANT) return { x: R, z: s - (LONG - AVANT), nx: -1, nz: 0 };
  const a = (s - AVANT) / R; return { x: -Math.cos(a) * R, z: -Math.sin(a) * R, nx: Math.cos(a), nz: Math.sin(a) };
}
/** Balaye un profil [avancée, hauteur] le long du fer à cheval. */
function balaye(prof, y, { pas = 0.36, motif = 1.6 } = {}) {
  const N = Math.round(LONG / pas), P = [], U = [], I = [], M = prof.length;
  let lg = [0]; for (let j = 1; j < M; j++) lg.push(lg[j - 1] + Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]));
  for (let i = 0; i <= N; i++) { const s = (i / N) * LONG, f = fer(s); for (let j = 0; j < M; j++) { P.push(f.x + f.nx * prof[j][0], y + prof[j][1], f.z + f.nz * prof[j][0]); U.push(s / motif, lg[j] / lg[M - 1]); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < M - 1; j++) { const a = i * M + j, b = a + M; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}

/* ------------------------------------------------------------ textures */

const or = (c, y0, y1) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#fff0b8'); g.addColorStop(0.35, '#e2ac4c'); g.addColorStop(0.7, '#a96c22'); g.addColorStop(1, '#f0c469'); return g; };
const repete = (t, x = 1, y = 1) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };

const texBalcon = () => repete(toile(512, 256, (c, l, h) => {
  const f = c.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#fff1d6'); f.addColorStop(0.5, '#f1d9b4'); f.addColorStop(1, '#cfa67a'); c.fillStyle = f; c.fillRect(0, 0, l, h);
  c.fillStyle = or(c, 0, 26); c.fillRect(0, 0, l, 24); c.fillStyle = or(c, h - 40, h); c.fillRect(0, h - 38, l, 38);
  for (let i = 0; i < 32; i++) { c.fillStyle = or(c, h - 52, h - 36); c.beginPath(); c.arc(i * 16 + 8, h - 44, 6, 0, TAU); c.fill(); }
  c.lineCap = 'round';
  const trait = (w, d) => { c.lineWidth = w + 5; c.strokeStyle = 'rgba(90,45,15,.4)'; c.save(); c.translate(2, 4); d(); c.stroke(); c.restore(); c.lineWidth = w; c.strokeStyle = or(c, 40, 200); d(); c.stroke(); };
  for (const x of [128, 384]) { // guirlande + médaillon
    trait(11, () => { c.beginPath(); c.moveTo(x - 118, 52); c.quadraticCurveTo(x, 235, x + 118, 52); });
    trait(6, () => { c.beginPath(); c.moveTo(x - 110, 60); c.quadraticCurveTo(x, 150, x + 110, 60); });
    for (let i = 0; i <= 10; i++) { const u = i / 10, px = mix(x - 118, x + 118, u), py = 52 * (1 - u) ** 2 + 2 * u * (1 - u) * 235 + 52 * u * u; c.fillStyle = or(c, py - 12, py + 12); c.beginPath(); c.arc(px, py, 9 + 4 * Math.sin(Math.PI * u), 0, TAU); c.fill(); }
  }
  for (const x of [0, 256, 512]) { c.fillStyle = 'rgba(90,45,15,.4)'; c.beginPath(); c.ellipse(x + 3, 110, 35, 50, 0, 0, TAU); c.fill(); c.fillStyle = or(c, 55, 160); c.beginPath(); c.ellipse(x, 105, 34, 49, 0, 0, TAU); c.fill(); c.fillStyle = '#a3192b'; c.beginPath(); c.ellipse(x, 105, 23, 37, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,190,170,.35)'; c.beginPath(); c.ellipse(x - 7, 92, 8, 14, 0.3, 0, TAU); c.fill(); }
}));

const texLoge = () => repete(toile(512, 512, (c, l, h) => {
  const f = c.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#5d0d1b'); f.addColorStop(0.45, '#a02032'); f.addColorStop(1, '#4a0915'); c.fillStyle = f; c.fillRect(0, 0, l, h);
  c.fillStyle = 'rgba(255,170,120,.1)'; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { c.beginPath(); c.ellipse(i * 64 + (j % 2) * 32, j * 60, 11, 19, 0, 0, TAU); c.fill(); }
  c.fillStyle = or(c, 90, 512); c.beginPath(); c.moveTo(150, 512); c.lineTo(150, 230); c.arc(256, 230, 106, Math.PI, 0); c.lineTo(362, 512); c.fill();
  const g = c.createRadialGradient(256, 330, 10, 256, 330, 210); g.addColorStop(0, '#ffcf87'); g.addColorStop(0.5, '#c8622e'); g.addColorStop(1, '#5a1417'); c.fillStyle = g; c.beginPath(); c.moveTo(166, 512); c.lineTo(166, 232); c.arc(256, 232, 90, Math.PI, 0); c.lineTo(346, 512); c.fill();
  c.fillStyle = or(c, 0, 30); c.fillRect(0, 0, l, 16);
}));

const texCiel = () => toile(1024, 512, (c, l, h) => {
  const al = hasard(12), f = c.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#0d1544'); f.addColorStop(0.35, '#22307a'); f.addColorStop(0.62, '#5a4c9a'); f.addColorStop(0.85, '#c9829a'); f.addColorStop(1, '#f0b48a'); c.fillStyle = f; c.fillRect(0, 0, l, h);
  for (let i = 0; i < 26; i++) { const x = al() * l, y = h * (0.45 + al() * 0.5), r = 30 + al() * 60; for (const dx of [0, -l, l]) for (let k = 0; k < 7; k++) { const g = c.createRadialGradient(x + dx + (k - 3) * r * 0.5, y - Math.sin(k) * 9, 0, x + dx + (k - 3) * r * 0.5, y, r * 0.75); g.addColorStop(0, 'rgba(255,214,200,.17)'); g.addColorStop(1, 'rgba(255,200,200,0)'); c.fillStyle = g; c.fillRect(x + dx + (k - 3) * r * 0.5 - r, y - r, r * 2, r * 2); } }
  for (let i = 0; i < 420; i++) { const y = Math.pow(al(), 1.3) * h * 0.72, r = 0.6 + al() * al() * 2.6; c.fillStyle = `rgba(255,${235 + al() * 20 | 0},${190 + al() * 60 | 0},${0.5 + al() * 0.5})`; c.beginPath(); c.arc(al() * l, y, r, 0, TAU); c.fill(); }
});

/* ------------------------------------------------- comédie de boulevard */

// [instant, x, z] ; z > FOND + .3 : l'acteur est derrière la porte
const D = FOND + 0.75, S = 9.4, G = 10.0;
const ROLES = {
  amant: [[0, -1.75, D], [0.5, -1.75, G], [1.9, -0.45, S], [4.15, -0.45, S], [5.0, 1.75, G], [5.35, 1.75, D], [6.2, -1.75, D], [6.7, -1.75, G], [8.0, -0.15, S + 0.1], [8.7, -0.15, S + 0.1], [9.2, 0, G], [9.5, 0, D], [10.2, 1.75, D], [10.6, 1.75, G], [11.5, 0.22, S], [11.9, 0.22, S], [12.6, -1.75, G], [12.9, -1.75, D], [13.4, 1.75, D], [13.7, 1.75, G], [14.6, 0, G], [14.9, 0, D], [16, -1.75, D]],
  mari: [[0, 0, D], [4.0, 0, D], [4.2, 0, G], [4.9, 0, S], [5.6, 0.5, S], [7.6, 0.9, S], [8.4, 0.75, S], [9.4, -0.6, S], [9.9, -1.75, G], [10.2, -1.75, D], [10.5, 0, D], [10.8, 0, G], [11.5, -0.22, S], [11.9, -0.22, S], [12.4, -0.3, S], [13.1, -1.75, G], [13.4, -1.75, D], [13.7, 1.75, D], [14.05, 1.75, G], [14.95, 0, G], [15.25, 0, D], [16, 0, D]],
  dame: [[0, 1.75, D], [0.9, 1.75, D], [1.3, 1.75, G], [2.3, 0.3, S], [4.15, 0.3, S], [5.2, 1.15, S], [6.0, -0.9, S], [10.4, -1.05, S], [12, 1.1, S], [14.8, 0.75, S - 0.2], [15.3, 1.75, G], [15.6, 1.75, D], [16, 1.75, D]],
};
const GAGS = [4.25, 8.15, 11.6, 14.3];
const rireA = (u) => { let r = 0; for (const g of GAGS) for (const k of [0, CYCLE]) r = Math.max(r, lisse(g - 0.05, g + 0.35, u + k) * lisse(g + 2.3, g + 0.9, u + k)); return r; };

function acteur({ habit, bas, peau, cheveux, genre }) {
  const g = new THREE.Group(), corps = new THREE.Group(), p = []; g.add(corps);
  if (genre === 'dame') p.push([volume([[0.03, 0.36, 0.36], [0.25, 0.31, 0.31], [0.5, 0.2, 0.2], [0.66, 0.125, 0.115], [0.82, 0.165, 0.14], [0.95, 0.12, 0.09], [0.98, 0.05, 0.05]], { seg: 26, etages: 18, pli: (a, t) => 1 + 0.06 * Math.sin(a * 9) * lisse(0.5, 0, t) }), null, habit]);
  else p.push([volume(genre === 'mari' ? [[0.38, 0.2, 0.18], [0.55, 0.24, 0.24, 0, 0.03], [0.75, 0.215, 0.19, 0, 0.01], [0.92, 0.17, 0.12], [0.97, 0.06, 0.06]] : [[0.36, 0.2, 0.17], [0.6, 0.155, 0.13], [0.82, 0.165, 0.12], [0.93, 0.13, 0.09], [0.97, 0.05, 0.05]], { seg: 24, etages: 16 }), null, habit]);
  p.push([new THREE.SphereGeometry(0.19, 26, 20), placer(0, 1.14, 0, 0, 0, 0, 1, 1.06, 0.97), peau], [new THREE.SphereGeometry(0.04, 12, 10), placer(0, 1.12, 0.19), genre === 'dame' ? peau : '#e08a72']);
  for (const s of [-1, 1]) p.push([new THREE.SphereGeometry(0.036, 12, 10), placer(s * 0.07, 1.18, 0.162, 0, 0, 0, 1, 1.25, 0.6), '#ffffff'], [new THREE.SphereGeometry(0.019, 10, 8), placer(s * 0.066, 1.18, 0.185), '#20130f'], [new THREE.SphereGeometry(0.036, 10, 8), placer(s * 0.115, 1.1, 0.145, 0, 0, 0, 1, 0.8, 0.5), '#ea8b7c']);
  p.push([new THREE.TorusGeometry(0.05, 0.011, 6, 16, Math.PI), placer(0, 1.075, 0.172, -0.2, 0, Math.PI), '#7d1f27']);
  if (genre === 'mari') {
    for (const s of [-1, 1]) p.push([new THREE.TorusGeometry(0.055, 0.021, 8, 14, 2.4), placer(s * 0.055, 1.055, 0.19, 0, 0, s > 0 ? 0.75 : 0), cheveux]);
    p.push([new THREE.CylinderGeometry(0.145, 0.13, 0.27, 24), placer(0, 1.44, 0), '#241a2b'], [new THREE.CylinderGeometry(0.235, 0.235, 0.022, 28), placer(0, 1.31, 0), '#241a2b'], [new THREE.CylinderGeometry(0.139, 0.137, 0.05, 24), placer(0, 1.35, 0), '#b7263a']);
  } else if (genre === 'amant') {
    p.push([volume([[0, 0.185, 0.185], [0.1, 0.15, 0.15], [0.24, 0.07, 0.07, 0.07], [0.34, 0.03, 0.03, 0.16], [0.33, 0.01, 0.01, 0.2]], { seg: 20, etages: 14 }), placer(0, 1.22, -0.02, -0.18), habit], [new THREE.SphereGeometry(0.045, 12, 10), placer(0.2, 1.53, -0.08), '#ffffff'], [new THREE.TorusGeometry(0.18, 0.026, 8, 26), placer(0, 1.235, -0.015, Math.PI / 2 - 0.18), '#ffffff']);
  } else {
    p.push([new THREE.SphereGeometry(0.205, 22, 16, 0, TAU, 0, 1.7), placer(0, 1.165, -0.03, -0.55), cheveux], [new THREE.SphereGeometry(0.1, 16, 12), placer(0, 1.39, -0.06), cheveux]);
  }
  const m = matiere('#ffffff', { vertexColors: true, rough: 0.75, rim: 0.8 });
  corps.add(new THREE.Mesh(fusion(p), m));
  const membre = (l, r, c, bout, cb) => { const o = new THREE.Mesh(fusion([[new THREE.CapsuleGeometry(r, l, 4, 10), placer(0, -l / 2, 0), c], [new THREE.SphereGeometry(1, 12, 10), placer(0, -l - (cb ? 0.02 : 0.03), cb ? 0.035 : 0, 0, 0, 0, ...(cb ? [0.055, 0.042, 0.095] : [0.046, 0.05, 0.046])), bout]]), m); corps.add(o); return o; };
  const bras = [-1, 1].map((s) => { const b = membre(0.3, 0.042, habit, peau); b.position.set(s * 0.18, 0.88, 0); return b; });
  const jambes = genre === 'dame' ? [] : [-1, 1].map((s) => { const j = membre(0.33, 0.062, bas, '#2a1a18', true); j.position.set(s * 0.085, 0.42, 0); return j; });
  g.userData = { corps, bras, jambes, genre, cap: 0 }; g.scale.setScalar(1.32);
  return g;
}

/* --------------------------------------------------------------- théâtre */

export class Theatre {
  constructor({ rendu, calme }) {
    this.calme = calme; const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#12030a'); s.fog = new THREE.Fog('#2a0810', 13, 34);
    this.camera = new THREE.PerspectiveCamera(52, 0.46, 0.15, 60);
    this.or = matiere('#e6b152', { rough: 0.36, metalness: 0.45, rim: 0.6, emissive: '#5a2e08', emissiveIntensity: 0.32 });
    this.velours = matiere('#b3142a', { rough: 0.9, rim: 1.9 });
    this._salle(); this._fauteuils(); this._cadre(); this._plateau(); this._couple(); this._lumieres();
    this.poussieres = new Particules(160); s.add(this.poussieres.points);
    this.t = 0; this.angle = Math.PI; this.site = 0; this.vAngle = 0; this.moment = ''; this.ouverture = 0; this._rideauAt(0);
    this.maj(0.016);
  }

  _salle() {
    const s = this.scene, tb = texBalcon(), tl = texLoge();
    const matB = matiere('#ffffff', { map: tb, rough: 0.5, rim: 0.4, emissive: '#ffffff', emissiveMap: tb, emissiveIntensity: 0.1 }), matL = matiere('#ffffff', { map: tl, rough: 0.9, rim: 0, emissive: '#ffffff', emissiveMap: tl, emissiveIntensity: 0.3 });
    const front = [], ors = [], sols = [], loges = [];
    ETAGES.forEach((y) => {
      front.push([balaye([[0.05, 0], [0.2, 0.08], [0.29, 0.2], [0.3, 0.33], [0.22, 0.47], [0.16, 0.55]].reverse(), y)]);
      ors.push([balaye([[0.24, 0.6], [0.26, 0.565], [0.17, 0.535]], y)], [balaye([[0.05, 0.02], [0.13, -0.03], [0.1, -0.1], [0, -0.13]], y)]);
      sols.push([balaye([[-0.12, 0.64], [0.02, 0.655], [0.2, 0.64], [0.24, 0.6]], y)], [balaye([[-1.75, 0.02], [-0.1, 0.02]], y)], [balaye([[0.02, -0.13], [-1.75, -0.13]], y)], [balaye([[-0.1, 0.02], [-0.1, 0.64]], y)]);
      loges.push([balaye([[-1.75, 0], [-1.75, 2.0]], y)]);
    });
    loges.push([balaye([[-0.02, -1.3], [-0.02, 2.75]], 0)]);
    ors.push([balaye([[-1.4, 0.35], [-0.6, 0.42], [-0.2, 0.3], [0.1, 0.18], [0.12, 0.02], [0, -0.1], [-1.75, -0.12]], 9.15)]);
    const dbl = (m) => { m.side = THREE.DoubleSide; return m; };
    const rouge = matiere('#8f1424', { rough: 0.95, rim: 0.8 });
    s.add(new THREE.Mesh(fusion(front), dbl(matB)), new THREE.Mesh(fusion(ors), dbl(this.or.clone())), new THREE.Mesh(fusion(sols), dbl(rouge)), new THREE.Mesh(fusion(loges), dbl(matL)));
    // colonnettes et appliques
    const pas = 1.6, n = Math.floor(LONG / pas), col = new THREE.InstancedMesh(new THREE.LatheGeometry([[0.075, 0], [0.08, 0.05], [0.045, 0.1], [0.036, 0.5], [0.036, 1.1], [0.05, 1.18], [0.085, 1.26], [0.09, 1.34]].map((q) => new THREE.Vector2(...q)), 10), this.or, n * 3), globe = new THREE.InstancedMesh(new THREE.SphereGeometry(0.052, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffe3ae' }), n * 6), bras = new THREE.InstancedMesh(new THREE.TorusGeometry(0.085, 0.012, 6, 14, Math.PI), this.or, n * 3);
    const lum = []; let k = 0, kg = 0;
    for (const y of ETAGES) for (let i = 0; i < n; i++, k++) {
      const f = fer((i + 0.5) * (LONG / n)), ry = Math.atan2(f.nx, f.nz);
      col.setMatrixAt(k, placer(f.x - f.nx * 0.03, y + 0.62, f.z - f.nz * 0.03));
      const px = f.x + f.nx * 0.36, pz = f.z + f.nz * 0.36; bras.setMatrixAt(k, placer(px, y + 0.3, pz, 0, ry, Math.PI));
      for (const q of [-1, 1]) { const gx = px + f.nz * q * 0.085, gz = pz - f.nx * q * 0.085; globe.setMatrixAt(kg++, placer(gx, y + 0.36, gz)); }
      lum.push(px + f.nx * 0.05, y + 0.36, pz + f.nz * 0.05);
    }
    s.add(col, globe, bras);
    // coupole : un ciel de nuit parisien
    const ciel = texCiel(); this.coupole = new THREE.Mesh(new THREE.SphereGeometry(8.6, 48, 20, 0, TAU, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ map: ciel, side: THREE.BackSide, color: '#b9b4d0', fog: false })); this.coupole.scale.y = 0.42; this.coupole.position.set(0, 9.35, 0); s.add(this.coupole);
    const plafond = new THREE.Mesh(new THREE.RingGeometry(6.2, 14, 48), dbl(matiere('#6d1020', { rough: 0.95 }))); plafond.rotation.x = Math.PI / 2; plafond.position.set(0, 9.52, 0); s.add(plafond);
    const couronne = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.16, 10, 72), this.or); couronne.rotation.x = Math.PI / 2; couronne.position.y = 9.48; s.add(couronne);
    const sol = new THREE.PlaneGeometry(14, 15, 1, 30), ps = sol.attributes.position; for (let i = 0; i < ps.count; i++) { const z = ps.getY(i) * -1; ps.setXYZ(i, ps.getX(i), solY(z), z); } sol.computeVertexNormals();
    const ms = new THREE.Mesh(sol, dbl(matiere('#5e0f1c', { rough: 1, rim: 0.3 }))); ms.receiveShadow = true; s.add(ms);
    // lustre
    const L = this.lustre = new THREE.Group(); L.position.set(0, 4.55, -4.5); s.add(L);
    const arm = [], gouttes = [], bulbes = [];
    for (const [r, y, nb] of [[0.95, 0, 16], [0.64, 0.3, 11], [0.34, 0.56, 7]]) {
      arm.push([new THREE.TorusGeometry(r, 0.022, 8, 48), placer(0, y, 0, Math.PI / 2)]);
      for (let i = 0; i < nb; i++) { const a = (i / nb) * TAU, x = Math.sin(a) * r, z = Math.cos(a) * r; arm.push([new THREE.CylinderGeometry(0.014, 0.022, 0.07, 8), placer(x, y + 0.05, z)]); bulbes.push([x, y + 0.14, z]); for (let j = 1; j < 4; j++) gouttes.push([x * (1 - j * 0.1), y - 0.075 * j, z * (1 - j * 0.1), 0.027 + 0.005 * j]); }
      for (let i = 0; i < nb * 2; i++) { const a = ((i + 0.5) / nb) * Math.PI; gouttes.push([Math.sin(a) * r, y - 0.06, Math.cos(a) * r, 0.022]); }
    }
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.42 * Math.sqrt(1 - i / 26); gouttes.push([Math.sin(a) * r, -0.12 - i * 0.017, Math.cos(a) * r, 0.035]); }
    arm.push([new THREE.CylinderGeometry(0.02, 0.02, 3, 8), placer(0, 2.2, 0)], [new THREE.CylinderGeometry(0.02, 0.02, 3.2, 8), placer(0, 5.2, 0)], [new THREE.SphereGeometry(0.13, 16, 12), placer(0, 0.72, 0)]);
    L.add(new THREE.Mesh(fusion(arm), this.or));
    const cr = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshStandardMaterial({ color: '#fff3dd', roughness: 0.08, metalness: 0.1, emissive: '#ffd9a0', emissiveIntensity: 0.55, flatShading: true }), gouttes.length); gouttes.forEach(([x, y, z, r], i) => cr.setMatrixAt(i, placer(x, y, z, 0, i, 0, r * 0.7, r * 1.5, r * 0.7)));
    const fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.026, 8, 8), new THREE.MeshBasicMaterial({ color: '#fff2cf' }), bulbes.length); bulbes.forEach(([x, y, z], i) => fl.setMatrixAt(i, placer(x, y, z, 0, 0, 0, 1, 1.9, 1)));
    L.add(cr, fl);
    const pts = (p, taille, op, parent) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ map: lueur(), color: '#ffb45e', size: taille, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); parent.add(m); return m; };
    this.lueurs = pts(lum, 0.85, 0.5, s); this.lueursLustre = pts(bulbes.flat(), 0.42, 0.7, L); this.nimbe = pts([0, 0.2, 0], 5, 0.33, L);
  }

  _fauteuils() {
    const s = this.scene, al = hasard(3), rouge = '#c0182f', fonce = '#8d0f20', dore = '#dca24a';
    const boite = (l, h, p, r, seg = 2) => new RoundedBoxGeometry(l, h, p, seg, r);
    const fauteuil = (fin) => fusion([
      [boite(0.56, 0.17, 0.5, 0.07, fin), placer(0, 0.38, 0.05), rouge], [boite(0.56, 0.66, 0.15, 0.07, fin), placer(0, 0.72, -0.24, -0.13), rouge],
      [new THREE.CylinderGeometry(0.28, 0.28, 0.13, fin * 10, 1, false, -Math.PI / 2, Math.PI), placer(0, 1.0, -0.278, Math.PI / 2 - 0.13, 0, Math.PI, 1, 1, 0.42), rouge],
      [new THREE.TorusGeometry(0.283, 0.017, 3 + fin, 6 + fin * 5, Math.PI), placer(0, 1.0, -0.282, -0.13, 0, 0, 1, 0.45, 1), dore],
      ...[-1, 1].flatMap((k) => [[boite(0.075, 0.07, 0.46, 0.03, 1), placer(k * 0.31, 0.62, 0.02), fonce], [new THREE.BoxGeometry(0.045, 0.56, 0.38), placer(k * 0.31, 0.31, 0.0), '#5a2b14'], [new THREE.CylinderGeometry(0.04, 0.04, 0.05, fin * 6), placer(k * 0.31, 0.61, 0.25, Math.PI / 2), dore]]),
    ]);
    const m = matiere('#ffffff', { vertexColors: true, rough: 0.88, rim: 1.7 }), places = [], gens = [];
    for (let r = -6; r <= 6; r++) {
      if (r === 1) continue; // allée devant papa et maman
      const z = r * 0.96;
      for (let i = -7; i < 7; i++) {
        const x = (i + 0.5) * 0.68, zz = z + x * x * 0.018; if (Math.hypot(x, Math.min(0, zz)) > R - 0.65) continue;
        places.push(placer(x, solY(zz), zz, 0, -x * 0.03, 0));
        if ((Math.abs(x) > 3.3 && r !== 0 || r < -4) && al() < 0.62 && !(Math.abs(x) < 1.4)) gens.push([x, solY(zz) + 0.46, zz + 0.02, -x * 0.03, 0.92]);
      }
    }
    const rang = (p) => { const x = Math.abs(p.elements[12]), z = Math.abs(p.elements[14]); return x < 1.2 && z < 0.3 ? 2 : x < 1.8 && z < 2.6 ? 1 : 0; };
    const beau = fauteuil(2), simple = fauteuil(1); // détail et ombres seulement autour de papa et maman
    for (const n of [0, 1, 2]) { const proche = n === 2, l = places.filter((p) => rang(p) === n), im = new THREE.InstancedMesh(n ? beau : simple, m, l.length); l.forEach((p, i) => im.setMatrixAt(i, p)); im.castShadow = proche; im.receiveShadow = true; s.add(im); }
    // balcons : dossiers et public
    const dos = [], pas = 0.62;
    for (const y of ETAGES) for (let d = 1.2; d < LONG - 1.2; d += pas) { const q = fer(d), ry = Math.atan2(q.nx, q.nz); dos.push(placer(q.x - q.nx * 0.95, y + 0.02, q.z - q.nz * 0.95, 0, ry, 0, 0.95)); if (al() < 0.5) gens.push([q.x - q.nx * 0.82, y + 0.46, q.z - q.nz * 0.82, ry + (q.z > 0 ? Math.sign(q.x) * -0.5 : 0), 0.92]); }
    const dg = fusion([[boite(0.56, 0.95, 0.13, 0.06, 1), placer(0, 0.6, -0.1, -0.1), rouge]]); const ib = new THREE.InstancedMesh(dg, m, dos.length); dos.forEach((p, i) => ib.setMatrixAt(i, p)); s.add(ib);
    const N = this.nbGens = gens.length; this.gens = gens.map((g) => ({ g, ph: al() * 6.28, am: 0.6 + al() * 0.7 }));
    const blanc = matiere('#ffffff', { rough: 0.85, rim: 0.9 }), corps = new THREE.InstancedMesh(volume([[-0.05, 0.19, 0.16], [0.2, 0.18, 0.15], [0.42, 0.215, 0.13], [0.54, 0.12, 0.09], [0.6, 0.05, 0.05]], { seg: 12, etages: 8 }), blanc, N), tetes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.165, 14, 11), blanc, N), chev = new THREE.InstancedMesh(new THREE.SphereGeometry(0.18, 14, 9, 0, TAU, 0, 1.55), blanc, N);
    const c = new THREE.Color(), H = ['#27304f', '#4c2a4d', '#1f4a4c', '#6b5a3a', '#3a3a44', '#7a3b2c', '#d8c7a4', '#2d3b2f'], P = ['#f0c4a2', '#d99c74', '#8a5638', '#f5d2b8', '#b97b52'], Ch = ['#2a1b15', '#5b3520', '#a9773f', '#8d8a88', '#d9d2c8', '#1c1614', '#74331d'];
    for (let i = 0; i < N; i++) { const pick = (a) => c.set(a[Math.floor(al() * a.length)]); corps.setColorAt(i, pick(H)); tetes.setColorAt(i, pick(P)); chev.setColorAt(i, pick(Ch)); }
    this.public = [corps, tetes, chev]; for (const q of this.public) { q.frustumCulled = false; s.add(q); }
  }

  _cadre() {
    const s = this.scene, H = HAUTEUR, W = OUV, y0 = SCENE_Y;
    const trou = (w, h) => { const p = new THREE.Path(); p.moveTo(-w, y0 - 1); p.lineTo(-w, h - 0.9); p.quadraticCurveTo(-w, h, -w + 1.1, h); p.quadraticCurveTo(0, h + 0.55, w - 1.1, h); p.quadraticCurveTo(w, h, w, h - 0.9); p.lineTo(w, y0 - 1); p.closePath(); return p; };
    const mur = new THREE.Shape([[-9, -1.5], [9, -1.5], [9, 10.5], [-9, 10.5]].map((q) => new THREE.Vector2(...q))); mur.holes.push(trou(W + 0.5, H + 0.5));
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(mur, { depth: 0.3, bevelEnabled: false, curveSegments: 14 }), matiere('#8c1526', { rough: 0.9, rim: 0.2 })); m.position.z = SCENE_Z - 0.35; s.add(m);
    const cadre = new THREE.Shape(trou(W + 0.55, H + 0.55).getPoints(14)); cadre.holes.push(trou(W + 0.03, H + 0.03));
    const c = new THREE.Mesh(new THREE.ExtrudeGeometry(cadre, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.13, bevelSize: 0.13, bevelSegments: 4, curveSegments: 14 }), this.or); c.position.z = SCENE_Z - 0.62; s.add(c);
    const orn = [], pts = trou(W + 0.29, H + 0.29).getSpacedPoints(76); for (const p of pts) if (p.y > y0) orn.push([new THREE.SphereGeometry(0.068, 10, 8), placer(p.x, p.y, SCENE_Z - 0.76)]);
    for (const k of [-1, 1]) orn.push([new THREE.TorusGeometry(0.4, 0.075, 8, 26, 4.7), placer(k * 0.5, H + 1.15, SCENE_Z - 0.62, 0, 0, k > 0 ? -1.1 : 1.1 - 1.56)]); // volutes
    for (const [x, y, r, rz] of [[-0.27, H + 1.27, 0.26, 0.12], [0.27, H + 1.27, 0.26, -0.12]]) { // masques rieurs
      orn.push([new THREE.SphereGeometry(1, 20, 14), placer(x, y, SCENE_Z - 0.68, 0, 0, rz, r, r * 1.25, 0.14)]);
    }
    s.add(new THREE.Mesh(fusion(orn), this.or));
    const traits = []; for (const [x, rz] of [[-0.27, 0.12], [0.27, -0.12]]) for (const q of [[-0.095, 0.09, 0.7], [0.095, 0.09, 0.7], [0, -0.03, 1.55]]) traits.push([new THREE.TorusGeometry(0.052 * q[2], 0.017, 6, 14, Math.PI), placer(x + q[0], H + 1.27 + q[1], SCENE_Z - 0.835, 0, 0, rz + (q[2] > 1 ? Math.PI : 0))]);
    s.add(new THREE.Mesh(fusion(traits), matiere('#3c0a12', { rough: 0.8 })));
    // lambrequin festonné
    const g = new THREE.PlaneGeometry(1, 1, 140, 16), p = g.attributes.position, col = [], rg = new THREE.Color('#a81228'), do_ = new THREE.Color('#e9b659');
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = 0.5 - p.getY(i), a = Math.abs(Math.sin(u * Math.PI * 5)), lg = 0.62 + 0.5 * Math.pow(a, 0.75); p.setXYZ(i, mix(-W - 0.1, W + 0.1, u), H + 0.62 - v * (lg + 0.5), SCENE_Z - 0.16 + 0.055 * Math.sin(u * 210) * (0.4 + v * 0.6) - 0.12 * a * v); const k = v > 0.925 ? do_ : rg; col.push(k.r, k.g, k.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); s.add(new THREE.Mesh(g, matiere('#ffffff', { vertexColors: true, rough: 0.85, rim: 1.4, side: THREE.DoubleSide })));
    // rideau
    this.rideaux = [-1, 1].map((k) => { const q = new THREE.PlaneGeometry(1, 1, 110, 22), c2 = [], n = q.attributes.position.count; for (let i = 0; i < n; i++) { const v = 0.5 - q.attributes.position.getY(i), e = v > 0.955 ? do_ : rg; c2.push(e.r, e.g, e.b); } q.setAttribute('color', new THREE.Float32BufferAttribute(c2, 3)); q.userData.base = q.attributes.position.array.slice(); const me = new THREE.Mesh(q, matiere('#ffffff', { vertexColors: true, rough: 0.82, rim: 1.6, side: THREE.DoubleSide })); me.frustumCulled = false; s.add(me); return { me, q, k }; });
  }

  _rideauAt(o) {
    for (const { q, k } of this.rideaux) {
      const p = q.attributes.position, b = q.userData.base, W = OUV + 0.15;
      for (let i = 0; i < p.count; i++) {
        const u = b[i * 3] + 0.5, v = 0.5 - b[i * 3 + 1]; // u : du bord vers le centre, v : du haut vers le bas
        const taille = 0.9 * cloche(v, 0.62, 0.2), serre = mix(1.02, 0.2 - 0.07 * taille + 0.05 * v, o), souffle = 0.02 * Math.sin(this.t * 0.9 + u * 5) * v * (1 - o);
        const pli = Math.sin(u * 62 + Math.sin(u * 9) * 1.2) * mix(0.075, 0.13, o) + Math.sin(u * 23) * 0.04;
        p.setXYZ(i, k * (W - u * W * serre), mix(HAUTEUR + 0.7, SCENE_Y + 0.02, v), SCENE_Z + 0.42 + pli * (0.45 + 0.55 * v) + souffle);
      }
      p.needsUpdate = true; q.computeVertexNormals();
    }
  }

  _plateau() {
    const s = this.scene, y = SCENE_Y, al = hasard(6);
    const planches = repete(toile(512, 256, (c) => { for (let i = 0; i < 8; i++) { const k = 0.86 + 0.28 * al(); c.fillStyle = `rgb(${188 * k | 0},${122 * k | 0},${70 * k | 0})`; c.fillRect(0, i * 32, 512, 30.5); for (let j = 0; j < 12; j++) { c.fillStyle = 'rgba(80,35,10,.15)'; c.fillRect(al() * 512, i * 32 + al() * 29, 40 + al() * 130, 1); } c.fillStyle = 'rgba(50,20,8,.6)'; c.fillRect(al() * 512, i * 32, 2, 31); } }), 3, 2);
    const sol = new THREE.Mesh(new THREE.BoxGeometry(9, 0.12, 4.4), matiere('#ffffff', { map: planches, rough: 0.55, rim: 0 })); sol.position.set(0, y - 0.06, SCENE_Z + 1.75); s.add(sol);
    const nez = new THREE.Mesh(new THREE.BoxGeometry(2 * OUV + 1.6, 1.3, 0.3), matiere('#7c1322', { rough: 0.8 })); nez.position.set(0, y - 0.66, SCENE_Z - 0.5); s.add(nez);
    const rampe = [], lum = []; for (let i = -6; i <= 6; i++) { rampe.push([new THREE.SphereGeometry(0.12, 14, 8, 0, TAU, 0, Math.PI / 2), placer(i * 0.48, y, SCENE_Z - 0.42, 0, 0, 0, 1, 1, 0.55)]); lum.push(i * 0.48, y + 0.1, SCENE_Z - 0.28); }
    s.add(new THREE.Mesh(fusion(rampe), this.or));
    const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.Float32BufferAttribute(lum, 3)); this.rampe = new THREE.Points(gp, new THREE.PointsMaterial({ map: lueur(), color: '#ffc67a', size: 0.75, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.add(this.rampe);
    // décor : un salon à trois portes qui claquent
    const papier = toile(1024, 900, (c, l, h) => {
      for (let i = 0; i < 24; i++) { c.fillStyle = i % 2 ? '#a9d3c6' : '#c4e3d5'; c.fillRect(i * l / 24, 0, l / 24 + 1, h); }
      c.fillStyle = 'rgba(214,120,110,.6)'; for (let i = 0; i < 12; i++) for (let j = 0; j < 11; j++) { const x = (i * 2 + 1) * l / 24, yy = j * 70 + 30 + (i % 2) * 35; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.257) * 7, yy + Math.sin(k * 1.257) * 7, 5, 0, TAU); c.fill(); } }
      c.fillStyle = '#fbf3e2'; c.fillRect(0, h - 170, l, 170); c.fillStyle = '#e2cda8'; c.fillRect(0, h - 178, l, 12); c.fillRect(0, h - 26, l, 8); c.fillStyle = '#fbf3e2'; c.fillRect(0, 0, l, 34); c.fillStyle = '#dfb566'; c.fillRect(0, 34, l, 9);
    });
    const mur = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 6.68), matiere('#ffffff', { map: papier, rough: 0.9, rim: 0 })); mur.position.set(0, y + 3.34, FOND); mur.rotation.y = Math.PI; s.add(mur);
    const noir = new THREE.MeshBasicMaterial({ color: '#1a0a14' }), cadreM = matiere('#fffaf0', { rough: 0.6, rim: 0.3 });
    this.portes = PORTES.map((x, i) => {
      const t = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 2.3), noir); t.rotation.y = Math.PI; t.position.set(x, y + 1.15, FOND - 0.012); s.add(t);
      s.add(new THREE.Mesh(fusion([[new THREE.BoxGeometry(0.13, 2.4, 0.1), placer(x - 0.55, y + 1.2, FOND - 0.04)], [new THREE.BoxGeometry(0.13, 2.4, 0.1), placer(x + 0.55, y + 1.2, FOND - 0.04)], [new THREE.BoxGeometry(1.36, 0.17, 0.14), placer(x, y + 2.42, FOND - 0.05)]]), cadreM));
      const pv = new THREE.Group(); pv.position.set(x + 0.48, y, FOND - 0.05); s.add(pv);
      const cp = ['#e0574a', '#f0b23e', '#3f7fae'][i], pan = [[new THREE.BoxGeometry(0.96, 2.28, 0.05), placer(-0.48, 1.14, 0), cp], [new THREE.SphereGeometry(0.045, 12, 10), placer(-0.86, 1.08, -0.06), '#fff0c0']];
      for (const [h, yy] of [[0.95, 1.63], [0.75, 0.6]]) pan.push([new THREE.BoxGeometry(0.66, h, 0.03), placer(-0.48, yy, -0.025), new THREE.Color(cp).lerp(new THREE.Color('#ffffff'), 0.22)]);
      pv.add(new THREE.Mesh(fusion(pan), matiere('#ffffff', { vertexColors: true, rough: 0.55, rim: 0.3 }))); return { pv, x, o: 0 };
    });
    const deco = []; // portraits et plante
    for (const k of [-1, 1]) { deco.push([new THREE.TorusGeometry(0.2, 0.035, 8, 28), placer(k * 0.875, y + 1.95, FOND - 0.03, 0, 0, 0, 0.82, 1.15, 1), '#e2ab4c'], [new THREE.CircleGeometry(0.19, 24), placer(k * 0.875, y + 1.95, FOND - 0.02, 0, Math.PI, 0, 0.82, 1.15, 1), '#5d3a4a'], [new THREE.SphereGeometry(0.075, 12, 10), placer(k * 0.875, y + 1.98, FOND - 0.03, 0, 0, 0, 1, 1.15, 0.3), '#f0c9a8'], [new THREE.SphereGeometry(0.12, 12, 8), placer(k * 0.875, y + 1.82, FOND - 0.025, 0, 0, 0, 1, 0.6, 0.2), k > 0 ? '#2f5f7d' : '#8e2b3a']); }
    s.add(new THREE.Mesh(fusion(deco), matiere('#ffffff', { vertexColors: true, rough: 0.6 })));
    this.acteurs = { amant: acteur({ habit: '#6fa8dc', bas: '#f4f0ff', peau: '#f3c7a5', cheveux: '#5b3520', genre: 'amant' }), mari: acteur({ habit: '#6d2a52', bas: '#33304a', peau: '#eab48f', cheveux: '#3a2018', genre: 'mari' }), dame: acteur({ habit: '#f27fa0', bas: '#f27fa0', peau: '#f7d0b4', cheveux: '#d9822f', genre: 'dame' }) };
    for (const k in this.acteurs) s.add(this.acteurs[k]);
  }

  _couple() {
    const s = this.scene, p = this.papa = new Personnage(PAPA), m = this.maman = new Personnage(MAMAN);
    p.groupe.position.set(-0.335, 0.5, 0.07); m.groupe.position.set(0.335, 0.5, 0.07); p.groupe.rotation.y = 0.06; m.groupe.rotation.y = -0.06; s.add(p.groupe, m.groupe);
    for (const [q, cle, x, y, z, f] of [[p, 'gauche', -0.07, 0.725, 0.3, 'repos'], [m, 'droite', 0.075, 0.755, 0.3, 'pose'], [p, 'droite', -0.47, 0.655, 0.4, 'pose'], [m, 'gauche', 0.4, 0.68, 0.33, 'pose']]) { const b = q.mains[cle]; b.local = false; b.cible.set(x, y, z); q.pose(cle, f); b.base = b.cible.clone(); }
    const oriente = (y, z) => { const Yy = V(...y).normalize(), X = V().crossVectors(Yy, V(...z)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Yy, V().crossVectors(X, Yy))); };
    this.qMains = { pg: oriente([0.75, 0.1, 0.65], [0, 1, 0]), md: oriente([-0.8, -0.1, 0.6], [0, -1, 0]), pd: oriente([0.1, -0.12, 1], [0, -1, -0.1]), mg: oriente([-0.45, -0.15, 0.9], [0, -1, -0.1]) };
    p.mains.gauche.quat = this.qMains.pg; m.mains.droite.quat = this.qMains.md; p.mains.droite.quat = this.qMains.pd; m.mains.gauche.quat = this.qMains.mg;
  }

  _lumieres() {
    const s = this.scene;
    this.ambiance = new THREE.HemisphereLight('#ffd3a6', '#6a1f2c', 0.85); s.add(this.ambiance);
    const l = this.cle = new THREE.SpotLight('#ffe0b4', 0, 0, 0.34, 0.8, 1.2); l.position.set(-1.6, 4.6, 7.2); l.target.position.set(0, 1.1, 0); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.camera.near = 3; l.shadow.camera.far = 13; l.shadow.bias = -0.0006; l.shadow.normalBias = 0.014; s.add(l, l.target);
    this.haut = new THREE.PointLight('#ffc27d', 14, 18, 1.35); this.haut.position.set(0, 5.2, -3.4); s.add(this.haut);
    this.feux = new THREE.SpotLight('#fff0d8', 0, 0, 0.62, 0.7, 1.1); this.feux.position.set(0, 6.4, 3.4); this.feux.target.position.set(0, 1.2, 10); s.add(this.feux, this.feux.target);
  }

  cadrer(aspect) { this.camera.aspect = aspect; this.camera.fov = 2 * Math.atan(Math.max(0.485, 0.223 / aspect)) * 180 / Math.PI; this.camera.updateProjectionMatrix(); }

  commencer() { this.t = 0; this.moment = 'rideau'; this.ouverture = 0; this.angle = Math.PI; this.site = 0; this.vAngle = 0; this.touche = false; this.aBouge = false; this._rideauAt(0); }

  pointer(x, y, debut) {
    if (debut) { this.touche = true; this._p = [x, y]; this.vAngle = 0; return; }
    if (!this.touche || this.t < 6.5) return;
    if (this.moment !== 'fin') { this.libre = true; if (this.moment === 'comedie') this.moment = 'travelling'; }
    const dx = x - this._p[0], dy = y - this._p[1]; this._p = [x, y];
    this.angle -= dx * 1.5; this.vAngle = -dx * 1.5 * 30; this.site = borne(this.site - dy * 0.42, -0.12, 0.6); this.repos = 0;
  }
  lacher() { this.touche = false; }

  maj(dt) {
    const t = this.t += dt, c = this.camera, { papa, maman } = this;
    // ---- rideau
    const o = this.calme ? lisse(1.5, 2.5, t) : lisse(2.3, 6, t);
    if (Math.abs(o - this.ouverture) > 0.0005 || (o === 0 && t < 3)) { this.ouverture = o; this._rideauAt(o); }
    if (this.moment === 'rideau' && t > 6.4) this.moment = 'comedie';
    if (this.moment === 'comedie' && t > 13.2) this.moment = 'travelling';
    // ---- caméra : le rideau, recul au-dessus des fauteuils, puis tour jusqu'aux visages
    const recul = this.calme ? 1 : lisse(1.8, 7.2, t);
    if (this.moment === 'travelling' && !this.libre) { const u = this.calme ? 1 : lisse(13.2, 20.5, t); this.angle = Math.PI * (1 - u) + 0.16 * u; if (t > 21) this.moment = 'fin'; }
    else if (this.libre && this.moment === 'travelling' && t > 21) this.moment = 'fin';
    if (!this.touche) { this.angle += this.vAngle * dt; this.vAngle *= Math.exp(-3.2 * dt); }
    this.repos = (this.repos ?? 0) + dt;
    const derive = this.moment === 'fin' ? 0.13 * Math.sin((t - 21) * 0.23) : 0, a = this.angle + derive, dos = (1 - Math.cos(a)) / 2, face = 1 - dos;
    const cote = Math.sin(a) ** 2, ray = mix(3.95, 3.15, dos) + 0.1 * cote;
    _p.set(Math.sin(a) * ray, mix(1.55, 2.28, lisse(0, 1, dos)) + 0.2 * cote, Math.cos(a) * ray);
    const versScene = lisse(0.55, 1, dos), versSalle = lisse(0.5, 1, face);
    _r.set(0, mix(mix(2.0, 1.46, versSalle), 2.02, versScene), mix(0, 8, versScene)); _r.y += this.site * 4;
    if (recul < 1) { _p.lerp(_d.set(0, 2.3, 3.9), 1 - recul); _r.lerp(_d.set(0, 2.75, 9), 1 - recul); }
    c.position.copy(_p); c.lookAt(_r);
    c.rotation.z += 0.004 * Math.sin(t * 0.7);
    // ---- comédie
    const u = Math.max(0, t - 5.2) % CYCLE, joue = t > 5.2, rire = joue ? rireA(u) : 0, attente = lisse(0.6, 0, joue ? 1 : 0);
    for (const q of this.portes) q.v = 0;
    let vedette = null;
    for (const n in this.acteurs) {
      const g = this.acteurs[n], k = ROLES[n], d = g.userData; let i = 0; while (i < k.length - 2 && k[i + 1][0] <= u) i++;
      const A = k[i], B = k[i + 1], f = lisse(0, 1, borne((u - A[0]) / Math.max(0.01, B[0] - A[0]))), x = mix(A[1], B[1], f), z = mix(A[2], B[2], f), dist = Math.hypot(B[1] - A[1], B[2] - A[2]), vit = dist / Math.max(0.05, B[0] - A[0]);
      g.visible = joue && z < FOND + 0.3; const marche = borne(vit * 0.55), pas = Math.sin(u * 17 + (n === 'mari' ? 1 : 0)), sursaut = GAGS.reduce((s, e) => s + Math.max(0, Math.sin(borne((u - e) / 0.34) * Math.PI)), 0) * (n === 'dame' ? 0.7 : 1);
      g.position.set(x, SCENE_Y + Math.abs(pas) * 0.085 * marche + sursaut * 0.3, z);
      const cap = marche > 0.12 ? Math.atan2(B[1] - A[1], B[2] - A[2]) : Math.PI + (n === 'amant' ? -0.45 : n === 'mari' ? 0.5 * Math.sin(u * 3.2) : 0.4); let e = cap - d.cap; e = Math.atan2(Math.sin(e), Math.cos(e)); d.cap += e * (1 - Math.exp(-11 * dt)); g.rotation.y = d.cap;
      d.corps.rotation.set(0.16 * marche - sursaut * 0.2, 0, 0.07 * pas * marche + 0.03 * Math.sin(t * 2.2)); d.corps.scale.set(1 - 0.06 * sursaut, 1 + 0.09 * sursaut, 1);
      d.jambes.forEach((j, q) => { j.rotation.x = (q ? 1 : -1) * pas * 0.95 * marche; });
      d.bras.forEach((b, q) => { const sg = q ? 1 : -1; b.rotation.x = -sg * pas * 0.9 * marche - (n === 'amant' ? 1.2 : 0.5) * (1 - marche) * (0.6 + 0.4 * Math.sin(t * 5 + q)); b.rotation.z = sg * (0.28 + 2.3 * sursaut + (n === 'mari' ? 0.5 * (1 - marche) : 0)); });
      if (z > 10.1 && z < FOND + 0.62) for (const q of this.portes) if (Math.abs(q.x - x) < 0.25 && dist > 0.05) q.v = 1;
      if (g.visible && (!vedette || n === 'amant')) vedette = g;
    }
    for (const q of this.portes) { q.o = amorti(q.o, q.v, q.v ? 16 : 11, dt); q.pv.rotation.y = -q.o * 1.75; }
    // ---- papa et maman
    if (vedette) _v.lerp(vedette.position, 1 - Math.exp(-5 * dt)); else _v.set(0, 1.4, 9);
    const secousse = Math.sin(t * 15), complice = joue ? lisse(0.75, 0.95, Math.sin((u / CYCLE) * TAU * 2 - 2.6)) * (1 - rire) : 0;
    for (const [q, s] of [[papa, 1], [maman, -1]]) {
      const w = q === papa ? rire : Math.max(rire * 0.95, rireA((u + CYCLE - 0.12) % CYCLE)), sec = Math.sin(t * 15 + q.phase);
      if (complice > 0.3) (q === papa ? maman : papa).tete.getWorldPosition(q.regard = q === papa ? _g1 : _g2); else q.regard = _g3.copy(_v).setY(1.75);
      q.cible.ouvert = borne(w * (0.78 + 0.2 * sec)); q.cible.sourire = borne(0.66 + 0.34 * w + 0.25 * complice); q.cible.plisse = borne(w * 0.82 + complice * 0.45); q.cible.sourcils = borne(0.15 + w * 0.5 + 0.2 * complice);
      q.penche.set(-0.09 - 0.05 * w + 0.018 * w * sec, s * 0.05 * complice, s * (-0.075 - 0.02 * complice) + 0.012 * w * secousse);
      const r = q.rotationTete, tr = (q === papa ? -0.05 : 0.02) - 0.16 * w + 0.03 * w * sec;
      r.set(amorti(r.x, tr, 9, dt), amorti(r.y, s * mix(borne(_v.x * s * 0.09, -0.12, 0.12), 0.62, complice), 4, dt), amorti(r.z, q === papa ? -0.05 - 0.05 * complice : 0.15 + 0.06 * Math.sin(t * 0.35) + 0.04 * complice - 0.05 * w, 4, dt));
    }
    // maman cache son rire, papa se tape la cuisse
    const mg = maman.mains.gauche, gros = lisse(0.75, 1, rire) * (GAGS.indexOf(GAGS.find((e) => u - e > 0 && u - e < 2.4)) % 2 === 1 ? 1 : 0); this._mg = amorti(this._mg ?? 0, gros, 6, dt);
    maman.tete.localToWorld(_d.set(0.075, -0.2, 0.3)); mg.cible.copy(mg.base).lerp(_d, this._mg); mg.quat = _qa.copy(this.qMains.mg).slerp(_qb.copy(QBOUCHE), this._mg);
    const pd = papa.mains.droite; pd.cible.copy(pd.base); pd.cible.y += rire * 0.11 * Math.max(0, Math.sin(t * 11));
    papa.maj(t, dt); maman.maj(t, dt);
    // ---- public
    const [co, te, ch] = this.public;
    for (let i = 0; i < this.nbGens; i++) {
      const { g, ph, am } = this.gens[i], w = rire * am, y = g[1] + 0.028 * w * Math.abs(Math.sin(t * 9 + ph)), inc = -0.12 * w + 0.03 * Math.sin(t * 0.7 + ph), rz = 0.05 * Math.sin(t * 0.5 + ph * 3);
      _m.makeRotationFromEuler(_e.set(inc, g[3], rz, 'YXZ')).scale(_d.setScalar(g[4])).setPosition(g[0], y, g[2]); co.setMatrixAt(i, _m); _m2.makeTranslation(0, 0.74, 0.02); _m2.premultiply(_m); te.setMatrixAt(i, _m2); _m2.makeRotationX(-0.42).setPosition(0, 0.755, 0.005).premultiply(_m); ch.setMatrixAt(i, _m2);
    }
    for (const q of this.public) q.instanceMatrix.needsUpdate = true;
    // ---- lumières : poursuite sur le rideau, puis la scène éclaire les visages
    const nuit = lisse(0.2, 1.4, t), lev = o, vac = 1 + 0.05 * Math.sin(t * 2.3) + 0.12 * rire * Math.sin(t * 6);
    this.ambiance.intensity = nuit * mix(0.05, 0.9, lev); this.haut.intensity = nuit * mix(0.4, 15, lev); this.cle.intensity = 34 * lev * vac;
    this.feux.intensity = nuit * mix(20, 40, lev); this.feux.angle = mix(0.2, 0.62, lev); this.feux.penumbra = mix(0.35, 0.8, lev); this.feux.target.position.set(mix(0.9 * Math.sin(t * 1.5) * lisse(2.6, 1, t), 0, lev), mix(2.4, 1.3, lev), 9.5);
    this.rampe.material.opacity = 0.75 * lev; this.lueurs.material.opacity = (0.08 + 0.46 * lev) * nuit; this.lueursLustre.material.opacity = 0.75 * lev; this.nimbe.material.opacity = 0.3 * lev; this.lustre.rotation.y = 0.05 * Math.sin(t * 0.2);
    // ---- poussières d'or dans la lumière
    if (lev > 0.3 && Math.random() < dt * 14) { const r = () => Math.random() - 0.5; this.poussieres.jette(r() * 5, 1.2 + Math.random() * 3.4, r() * 5 + 0.5, r() * 0.1, -0.03, r() * 0.1, 0.014 + Math.random() * 0.02, 4 + Math.random() * 4); }
    this.poussieres.maj(dt, t);
  }
}
const _p = V(), _r = V(), _d = V(), _v = V(0, 1.4, 9), _g1 = V(), _g2 = V(), _g3 = V(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion();
const QBOUCHE = (() => { const Yy = V(-0.55, 0.82, 0.1).normalize(), X = V().crossVectors(Yy, V(0, 0.1, -1)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Yy, V().crossVectors(X, Yy))); })();
