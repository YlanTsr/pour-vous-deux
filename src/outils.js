import * as THREE from 'three';

export const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const lisse = (a, b, v) => { const t = borne((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const amorti = (a, b, vitesse, dt) => mix(a, b, 1 - Math.exp(-vitesse * dt));
export const cloche = (x, c, s) => Math.exp(-((x - c) * (x - c)) / (2 * s * s));

export function hasard(graine) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hache(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function bruit(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const c = (i, j, k) => hache(xi + i, yi + j, zi + k);
  return mix(
    mix(mix(c(0, 0, 0), c(1, 0, 0), u), mix(c(0, 1, 0), c(1, 1, 0), u), v),
    mix(mix(c(0, 0, 1), c(1, 0, 1), u), mix(c(0, 1, 1), c(1, 1, 1), u), v), w);
}

/** Matière mate avec un liseré doux sur les bords : c'est ce qui donne l'aspect « figurine de film d'animation ». */
export function matiere(couleur, { rim = 0.9, rough = 0.75, ...reste } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: couleur, roughness: rough, dithering: true, ...reste });
  if (rim > 0) {
    const r = rim.toFixed(3);
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
        float frange = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 2.6);
        outgoingLight += frange * ${r} * (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * vec3(1.15, 1.0, 0.9);
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'rim' + r;
  }
  return m;
}

/** Interpolation Catmull-Rom d'un tableau d'anneaux [y, rx, rz, ox, oz]. */
export function profil(anneaux, t) {
  const n = anneaux.length - 1, x = borne(t) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i;
  const p = (k) => anneaux[borne(k, 0, n)];
  const a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2), res = [];
  for (let k = 0; k < 5; k++) {
    const [A, B, C, D] = [a[k] || 0, b[k] || 0, c[k] || 0, d[k] || 0];
    res.push(0.5 * (2 * B + (C - A) * f + (2 * A - 5 * B + 4 * C - D) * f * f + (3 * B - A - 3 * C + D) * f * f * f));
  }
  res[1] = Math.max(res[1], 0.0005); res[2] = Math.max(res[2], 0.0005);
  return res;
}

/** Volume lissé passant par des anneaux elliptiques. `pli(angle, t)` module le rayon (tissu, jupe, nappe). */
export function volume(anneaux, { seg = 28, etages = 26, pli = null, bouts = true } = {}) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= etages; j++) {
    const t = j / etages, [y, rx, rz, ox, oz] = profil(anneaux, t);
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2, k = pli ? pli(a, t) : 1;
      pos.push(ox + Math.sin(a) * rx * k, y, oz + Math.cos(a) * rz * k);
      uv.push(i / seg, t);
    }
  }
  const L = seg + 1;
  for (let j = 0; j < etages; j++) for (let i = 0; i < seg; i++) {
    const a = j * L + i, b = a + 1, c = a + L, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  if (bouts) for (const [t, sens] of [[0, -1], [1, 1]]) {
    const [y, , , ox, oz] = profil(anneaux, t), c = pos.length / 3, base = t * etages * L;
    pos.push(ox, y, oz); uv.push(0.5, t);
    for (let i = 0; i < seg; i++) sens > 0 ? idx.push(c, base + i, base + i + 1) : idx.push(c, base + i + 1, base + i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  recoudre(g, L, etages + 1);
  return g;
}

/** Moyenne les normales des deux bords d'une surface refermée sur elle-même (évite une couture visible). */
export function recoudre(g, L, lignes) {
  const n = g.attributes.normal, v = new THREE.Vector3();
  for (let j = 0; j < lignes; j++) {
    const a = j * L, b = a + L - 1;
    v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
  }
}

/** Fusionne des géométries [geo, matrice?, couleur?] en une seule, avec couleurs par sommet si fournies. */
export function fusion(parties) {
  let nv = 0, ni = 0;
  const avecCouleur = parties.some((p) => p[2] !== undefined || p[0].attributes.color);
  for (const [g] of parties) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2);
  const C = avecCouleur ? new Float32Array(nv * 3) : null, I = new Uint32Array(ni);
  let ov = 0, oi = 0;
  const v = new THREE.Vector3(), nm = new THREE.Matrix3(), col = new THREE.Color();
  for (const [g, m, c] of parties) {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, gc = g.attributes.color;
    if (m) nm.getNormalMatrix(m);
    if (c !== undefined && c !== null) col.set(c);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); v.toArray(P, (ov + i) * 3);
      v.fromBufferAttribute(n, i); if (m) v.applyMatrix3(nm).normalize(); v.toArray(N, (ov + i) * 3);
      if (u) { U[(ov + i) * 2] = u.getX(i); U[(ov + i) * 2 + 1] = u.getY(i); }
      if (C) {
        const k = (ov + i) * 3;
        if (gc) { C[k] = gc.getX(i); C[k + 1] = gc.getY(i); C[k + 2] = gc.getZ(i); }
        else if (c !== undefined && c !== null) { C[k] = col.r; C[k + 1] = col.g; C[k + 2] = col.b; }
        else { C[k] = C[k + 1] = C[k + 2] = 1; }
      }
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) I[oi++] = g.index.getX(i) + ov;
    else for (let i = 0; i < p.count; i++) I[oi++] = i + ov;
    ov += p.count;
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.BufferAttribute(P, 3));
  r.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  r.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  if (C) r.setAttribute('color', new THREE.BufferAttribute(C, 3));
  r.setIndex(new THREE.BufferAttribute(I, 1));
  return r;
}

const _q = new THREE.Quaternion(), _e = new THREE.Euler();
export function placer(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)).clone(), new THREE.Vector3(sx, sy, sz));
}

export function toile(l, h, dessin) {
  const c = document.createElement('canvas'); c.width = l; c.height = h;
  dessin(c.getContext('2d'), l, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/** Tache lumineuse douce, partagée par toutes les lueurs. */
let _lueur;
export const lueur = () => (_lueur ||= toile(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.55)');
  g.addColorStop(0.45, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
}));
