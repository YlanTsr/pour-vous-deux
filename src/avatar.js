import * as THREE from 'three';
import { borne, mix, lisse, amorti, cloche, hasard, bruit, matiere, volume, profil, recoudre, fusion, placer } from './outils.js';

const RAD = Math.PI / 180, Y = new THREE.Vector3(0, 1, 0);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/* ------------------------------------------------------------------ tête */

/** Point de la surface du visage dans la direction (azimut, élévation), en degrés. 0,0 = plein face. */
function surface(t, az, el, out = V()) {
  const a = az * RAD, e = el * RAD, R = t.rayon;
  const dx = Math.sin(a) * Math.cos(e), dy = Math.sin(e), dz = Math.cos(a) * Math.cos(e);
  const face = lisse(-0.1, 0.6, dz);
  let x = dx * R * t.largeur, y = dy * R * t.hauteur, z = dz * R * t.profondeur;
  x *= 1 + t.joues * cloche(dy, -0.38, 0.3) * lisse(-0.4, 0.3, dz);
  x *= 1 - t.machoire * lisse(-0.25, -0.95, dy);
  z *= 1 - 0.05 * lisse(0.3, 1, dz);
  // nez : arête fine qui s'élargit vers la pointe
  const arete = el > -12 ? Math.pow(lisse(15, -12, el), 1.6) : lisse(-27, -12, el);
  const larg = mix(4, t.nezLarge * 52, lisse(6, -14, el));
  let av = t.nez * arete * cloche(az, 0, larg);
  av += t.nez * 0.2 * (cloche(az, t.nezLarge * 60, 3.4) + cloche(az, -t.nezLarge * 60, 3.4)) * cloche(el, -15.5, 4);
  // orbites, pommettes, menton
  av -= 0.012 * (cloche(az, 20, 9) + cloche(az, -20, 9)) * cloche(el, 4, 8);
  av += 0.008 * (cloche(az, 21, 13) + cloche(az, -21, 13)) * cloche(el, 19, 6);
  av += 0.012 * (cloche(az, 33, 11) + cloche(az, -33, 11)) * cloche(el, -19, 10);
  av += t.menton * cloche(az, 0, 17) * cloche(el, -53, 10);
  return out.set(x + dx * av * face * 0.35, y + dy * av * face * 0.2, z + av * face);
}

const elev = (y) => Math.asin(borne(y, -1, 1)) / RAD, azim = (x, z) => Math.atan2(x, z) / RAD;

/** Implantation des cheveux : élévation minimale selon l'azimut. */
function implantation(c, az) {
  const a = Math.abs(az);
  if (c.cheveux.type === 'ras') {
    const centre = 41 + 6 * c.cheveux.golfes, golfe = 25 * c.cheveux.golfes;
    const front = centre + golfe * cloche(a, 33, 13);
    const cote = mix(front, 6, lisse(46, 70, a));
    return mix(cote, -34, lisse(84, 118, a));
  }
  return mix(mix(50 - 0.004 * a * a, 4, lisse(30, 72, a)), -38, lisse(74, 110, a));
}

function textureTete(c) {
  const L = 768, H = 384, cv = document.createElement('canvas');
  cv.width = L; cv.height = H;
  const ctx = cv.getContext('2d'), im = ctx.createImageData(L, H), d = im.data;
  const rgb = (h) => { const k = new THREE.Color(h).getHex(); return [k >> 16, (k >> 8) & 255, k & 255]; };
  const peau = rgb(c.peau), joue = rgb(c.joues), chev = rgb(c.cheveux.couleur), barbe = c.barbe && rgb(c.barbe.couleur);
  for (let j = 0; j < H; j++) for (let i = 0; i < L; i++) {
    const phi = (i / L) * 2 * Math.PI, th = (j / H) * Math.PI;
    const x = -Math.cos(phi) * Math.sin(th), y = Math.cos(th), z = Math.sin(phi) * Math.sin(th);
    const az = azim(x, z), el = elev(y), a = Math.abs(az), k = (j * L + i) * 4;
    let r = peau[0], g = peau[1], b = peau[2];
    const mel = (q, v) => { r = mix(r, q[0], v); g = mix(g, q[1], v); b = mix(b, q[2], v); };
    mel(joue, 0.5 * cloche(a, 33, 12) * cloche(el, -14, 9));
    mel(joue, 0.3 * cloche(a, 0, 8) * cloche(el, -13, 6));
    mel(joue, 0.22 * cloche(a, 20, 11) * cloche(el, 5, 9));
    if (c.cheveux.type === 'ras') {
      const grain = bruit(x * 95 + 200, y * 95 + 200, z * 95 + 200), gros = bruit(x * 9 + 50, y * 9 + 50, z * 9 + 50);
      const bord = implantation(c, az) + (gros - 0.5) * 7;
      let v = lisse(bord - 2.5, bord + 8, el) * c.cheveux.densite;
      const tonsure = cloche(Math.acos(borne(y * 0.9 + -z * 0.42, -1, 1)) / RAD, 0, 21);
      v *= 1 - c.cheveux.calvitie * tonsure;
      v *= 1 - 0.42 * c.cheveux.calvitie * lisse(48, 72, el) * lisse(-0.4, 0.5, z);
      mel(chev, borne(v * (0.72 + 0.56 * grain)));
      if (barbe) {
        const zone = lisse(-13, -25, el) * lisse(105, 75, a) + 0.7 * cloche(el, -23, 3) * cloche(a, 0, 14);
        mel(barbe, borne(zone * c.barbe.ombre * (0.6 + 0.8 * grain)));
      }
    } else {
      mel(chev, 0.92 * lisse(-2, 6, el - implantation(c, az) + 5 * (bruit(az * 0.9 + 90, 3, 1) - 0.5)));
    }
    d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = 255;
  }
  ctx.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function geoTete(c, echelle = 1, garder = null) {
  const g = new THREE.SphereGeometry(1, 104, 76), p = g.attributes.position, v = V();
  const el0 = new Float32Array(p.count), az0 = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    az0[i] = azim(p.getX(i), p.getZ(i)); el0[i] = elev(p.getY(i));
    surface(c.tete, az0[i], el0[i], v).multiplyScalar(echelle);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  if (garder) {
    const idx = g.index.array, r = [];
    for (let i = 0; i < idx.length; i += 3) if ([0, 1, 2].every((k) => garder(az0[idx[i + k]], el0[idx[i + k]]))) r.push(idx[i], idx[i + 1], idx[i + 2]);
    g.setIndex(r);
  }
  g.computeVertexNormals();
  recoudre(g, 105, 77);
  return g;
}

function textureOeil(y) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = '#fbf6ef'; c.fillRect(0, 0, 512, 256);
  c.translate(128, 128);
  const R = 50, g = c.createRadialGradient(0, 8, 6, 0, 0, R);
  g.addColorStop(0, y.irisClair); g.addColorStop(0.62, y.iris); g.addColorStop(1, y.iris);
  c.beginPath(); c.arc(0, 0, R, 0, 7); c.fillStyle = g; c.fill();
  const al = hasard(5);
  for (let i = 0; i < 90; i++) {
    const a = al() * 6.283, r1 = 22 + al() * 6, r2 = 36 + al() * 10;
    c.strokeStyle = al() > 0.45 ? y.irisClair : y.iris; c.globalAlpha = 0.45; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); c.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); c.stroke();
  }
  c.globalAlpha = 0.8; c.strokeStyle = '#1d1713'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, R - 1, 0, 7); c.stroke();
  c.globalAlpha = 1; c.fillStyle = '#0c0807'; c.beginPath(); c.arc(0, 0, 23, 0, 7); c.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/* --------------------------------------------------------------- cheveux */

/** Tube effilé et enroulé en tire-bouchon le long d'un chemin. */
function meche(chemin, r0, ressort, phase, pasTour) {
  const courbe = new THREE.CatmullRomCurve3(chemin), M = 42, S = 4, centres = [];
  const long = courbe.getLength(), tours = (long / pasTour) * Math.PI * 2, T = V(), U = V(), W = V(), ref = V(0.3, 0.1, 1).normalize();
  for (let i = 0; i <= M; i++) {
    const t = i / M, p = courbe.getPoint(t); courbe.getTangent(t, T);
    U.crossVectors(T, ref).normalize(); W.crossVectors(T, U);
    const h = ressort * lisse(0.02, 0.5, t) * (1 - 0.25 * t), a = phase + tours * t;
    centres.push(p.addScaledVector(U, Math.cos(a) * h).addScaledVector(W, Math.sin(a) * h));
  }
  const P = [], N = [], I = [], TT = []; U.set(1, 0, 0);
  for (let i = 0; i <= M; i++) {
    T.subVectors(centres[Math.min(M, i + 1)], centres[Math.max(0, i - 1)]).normalize();
    U.addScaledVector(T, -U.dot(T)); if (U.lengthSq() < 1e-6) U.set(0, 0, 1).addScaledVector(T, -T.z); U.normalize(); W.crossVectors(T, U);
    const t = i / M, r = r0 * (0.75 + 0.25 * lisse(0, 0.2, t)) * (1 - 0.8 * Math.pow(t, 5));
    for (let k = 0; k < S; k++) {
      const a = (k / S) * 2 * Math.PI, nx = U.x * Math.cos(a) + W.x * Math.sin(a), ny = U.y * Math.cos(a) + W.y * Math.sin(a), nz = U.z * Math.cos(a) + W.z * Math.sin(a);
      P.push(centres[i].x + nx * r, centres[i].y + ny * r, centres[i].z + nz * r); N.push(nx, ny, nz); TT.push(t);
      if (i < M) { const b = i * S + k, d = i * S + ((k + 1) % S); I.push(b, d, b + S, d, d + S, b + S); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setIndex(I);
  g.userData.t = TT;
  return g;
}

function geoBoucles(c) {
  const al = hasard(21), R = c.tete.rayon, sombre = new THREE.Color(c.cheveux.couleur), clair = new THREE.Color(c.cheveux.reflet);
  const parties = [], N = c.cheveux.nombre * 2.1, d = V(), v = V(), but = V(), s = V(), col = new THREE.Color();
  const racines = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N, ph = i * 2.399963, q = Math.sqrt(1 - y * y);
    const az = azim(Math.sin(ph) * q, Math.cos(ph) * q), el = elev(y);
    if (el > implantation(c, az) + 4) racines.push([az, el]);
  }
  for (let az = -72; az <= 72; az += 5.5) racines.push([az, implantation(c, az) + 2.5 + al() * 2]);
  for (let el = 56; el < 88; el += 4) for (const s of [-1, 1]) racines.push([12 + s * 7 / Math.cos(el * RAD), el]);
  for (const [az, el] of racines) {
    const p = surface(c.tete, az, el).multiplyScalar(1.03), couche = al(), raie = 0.05;
    const cote = p.x - raie * lisse(-0.6, 0.6, p.z / R) >= 0 ? 1 : -1;
    const fin = -c.cheveux.longueur * (0.86 + 0.16 * al()) + (p.z > 0 ? 0.02 : 0), pts = [];
    v.set(p.z < 0 ? p.x / R : cote * 0.7, 0.35, p.z < 0 ? -0.5 : 0.1);
    for (let k = 0; k < 60; k++) {
      pts.push(p.clone());
      if (p.y < fin) break;
      const arr = lisse(0.15, -0.25, p.z / R), lat = cote * (p.y > 0.1 * R ? 0.75 : p.y > -0.6 * R ? 0.2 : -0.06);
      but.set(mix(lat, (p.x / R) * (p.y > 0 ? 0.5 : 0.08), arr), -1, p.z > 0 ? -0.16 : 0.03);
      v.lerp(but, 0.32).normalize(); p.addScaledVector(v, 0.022);
      d.copy(p).normalize();
      surface(c.tete, azim(d.x, d.z), elev(d.y), s);
      const m = Math.hypot(s.x, s.y, s.z) * (1.07 + couche * 0.13);
      if (p.length() < m && p.y > -0.75 * R) p.setLength(m);
      if (p.y < -0.6 * R) { const rr = Math.hypot(p.x, p.z), mn = R * (0.8 + couche * 0.25); if (rr < mn) { p.x *= mn / rr; p.z *= mn / rr; } }
      if (p.z > 0.05 * R) { const w = R * (0.93 + couche * 0.12) * lisse(0.93, 0.1, p.y / R); if (Math.abs(p.x) < w) p.x = cote * w; p.z = Math.min(p.z, mix(0.45 * R, 1.1 * R, lisse(0.1, 0.85, p.y / R))); }
    }
    if (pts.length < 6) continue;
    for (let l = 0; l < 2; l++) for (let k = 1; k < pts.length - 1; k++) pts[k].lerp(but.addVectors(pts[k - 1], pts[k + 1]).multiplyScalar(0.5), 0.5);
    const g = meche(pts.filter((_, k) => k % 2 === 0 || k === pts.length - 1), 0.0125 + al() * 0.0055, 0.013 + al() * 0.012, al() * 6.28, 0.062 + al() * 0.03);
    const ton = 0.12 + 0.55 * al(), n = g.attributes.position.count, C = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) {
      const t = g.userData.t[k];
      col.copy(sombre).lerp(clair, borne(ton * (0.35 + 0.9 * t) + 0.22 * cloche(t, 0.22, 0.12))).multiplyScalar(0.72 + 0.34 * couche);
      col.toArray(C, k * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    parties.push([g]);
  }
  return fusion(parties);
}

/* ----------------------------------------------------------------- mains */

function geoMain(pose, miroir) {
  const parties = [], doigt = (pts, r) => {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), 10, r, 8);
    parties.push([g], [new THREE.SphereGeometry(r, 8, 6), placer(...pts[pts.length - 1])]);
  };
  parties.push([new THREE.SphereGeometry(1, 18, 14), placer(0, 0.045, 0, 0, 0, 0, 0.041, 0.055, 0.021)]);
  parties.push([new THREE.SphereGeometry(1, 12, 10), placer(0, 0.004, 0, 0, 0, 0, 0.03, 0.03, 0.022)]);
  [-0.03, -0.01, 0.01, 0.03].forEach((x, i) => {
    const l = [0.82, 0.97, 1, 0.9][i], y = 0.08;
    if (pose === 'prise') doigt([[x, y, 0], [x, y + 0.034 * l, 0.008], [x, y + 0.036 * l, 0.036], [x, y + 0.008, 0.05]], 0.0112);
    else if (pose === 'pose') doigt([[x, y, 0], [x * 1.15, y + 0.03 * l, 0.004], [x * 1.22, y + 0.062 * l, 0.016]], 0.0108);
    else doigt([[x, y, 0], [x * 1.05, y + 0.034 * l, 0.011], [x * 1.02, y + 0.05 * l, 0.034]], 0.0112);
  });
  if (pose === 'prise') doigt([[0.03, 0.026, 0.004], [0.052, 0.052, 0.022], [0.04, 0.076, 0.042]], 0.0125);
  else doigt([[0.03, 0.022, 0.004], [0.053, 0.048, 0.012], [0.059, 0.076, 0.02]], 0.0125);
  const g = fusion(parties);
  if (miroir) {
    const p = g.attributes.position, n = g.attributes.normal, x = g.index.array;
    for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); }
    for (let i = 0; i < x.length; i += 3) { const k = x[i]; x[i] = x[i + 1]; x[i + 1] = k; }
  }
  return g;
}

/* ------------------------------------------------------------ assemblage */

const L1 = 0.31, L2 = 0.3;
const reserve = new Map();
const partage = (cle, f) => { if (!reserve.has(cle)) reserve.set(cle, f()); return reserve.get(cle); };

export class Personnage {
  constructor(c) {
    this.c = c;
    this.groupe = new THREE.Group();
    this.buste = new THREE.Group(); this.groupe.add(this.buste);
    this.cou = new THREE.Group(); this.buste.add(this.cou);
    this.tete = new THREE.Group(); this.cou.add(this.tete);
    this.humeur = { sourire: 0.6, ouvert: 0, sourcils: 0, plisse: 0 };
    this.cible = { ...this.humeur };
    this.inclinaison = V(); this.rotationTete = V(); this.penche = V();
    this.regard = null; this._oeil = [0, 0]; this._clin = 1 + Math.random() * 2; this._ferme = 0;
    this.phase = c.nom === 'papa' ? 0 : 1.7;
    this.mats = partage(c.nom + 'mats', () => ({
      peau: matiere(c.peau, { rough: 0.6, rim: 0.7 }),
      tete: matiere('#ffffff', { map: textureTete(c), rough: 0.58, rim: 0.7 }),
      paupiere: matiere(new THREE.Color(c.peau).lerp(new THREE.Color(c.joues), 0.28), { rough: 0.6, rim: 0.3 }),
      haut: matiere(c.tenue.haut, { rough: 0.85, rim: 1.1 }),
      bas: matiere(c.tenue.bas, { rough: 0.85, rim: 1 }),
      chaussures: matiere(c.tenue.chaussures, { rough: 0.35, rim: 0.4 }),
      sourcil: matiere(c.sourcils.couleur, { rough: 0.9, rim: 0.3 }),
      cil: matiere('#20140f', { rough: 0.7, rim: 0 }),
      levre: matiere(c.levres, { rough: 0.42, rim: 0.4 }),
      bouche: matiere('#ffffff', { vertexColors: true, rough: 0.5, rim: 0, side: THREE.DoubleSide }),
      metal: matiere('#d9b25f', { rough: 0.3, rim: 0.5, metalness: 0.35 }),
      perle: matiere('#fff4e6', { rough: 0.25, rim: 0.6 }),
      cheveux: matiere('#ffffff', { vertexColors: true, rough: 0.5, rim: 0.9 }),
      crane: matiere(new THREE.Color(c.cheveux.couleur).multiplyScalar(0.55), { rough: 0.9, rim: 0.3 }),
    }));
    // Les yeux restent propres à chaque scène : dans le noir complet, ils peuvent luire un instant.
    const tex = partage(c.nom + 'iris', () => textureOeil(c.yeux));
    this.matOeil = matiere('#ffffff', { map: tex, rough: 0.22, rim: 0, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0 });
    this.matEclat = matiere('#ffffff', { rough: 0.4, rim: 0, emissive: '#ffffff', emissiveIntensity: 0 });
    this._corps(); this._visage(); this._bras(); this._jambes();
    this.groupe.traverse((o) => { if (o.isMesh) { o.castShadow = o.userData.ombre !== false; o.receiveShadow = true; } });
    this.maj(0, 0.016);
  }

  _mesh(parent, geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; }

  _corps() {
    const c = this.c, k = c.corps, M = this.mats;
    if (c.nom === 'papa') {
      const v = k.ventre, a = this.anneaux = [
        [-0.1, 0.25, 0.2], [0, 0.272, 0.222 + v * 0.4, 0, v * 0.5], [0.1, 0.276, 0.225 + v * 0.7, 0, v], [0.2, 0.272, 0.212 + v * 0.5, 0, v * 0.9],
        [0.32, 0.283, 0.196, 0, 0.022], [0.43, 0.302, 0.186, 0, 0.012], [0.52, 0.304, 0.166, 0, -0.004], [0.59, 0.238, 0.134, 0, -0.012], [0.63, 0.132, 0.112, 0, -0.006], [0.655, 0.108, 0.1, 0, 0]];
      const boutons = [], col = [];
      for (let i = 0; i < 6; i++) { const t = 0.2 + i * 0.125, [y, , rz, , oz] = profil(a, t); boutons.push([new THREE.SphereGeometry(0.0085, 10, 8), placer(0, y, oz + rz + 0.004, 0, 0, 0, 1, 1, 0.5)]); }
      const patte = new THREE.PlaneGeometry(0.036, 1, 1, 30), pp = patte.attributes.position;
      for (let i = 0; i < pp.count; i++) { const t = mix(0.08, 0.9, pp.getY(i) + 0.5), [y, , rz, , oz] = profil(a, t); pp.setXYZ(i, pp.getX(i), y, oz + rz + 0.0035); }
      patte.computeVertexNormals();
      for (const s of [-1, 1]) {
        const f = new THREE.PlaneGeometry(1, 1, 14, 8), q = f.attributes.position;
        for (let i = 0; i < q.count; i++) { // bande enroulée autour du cou, terminée en pointe devant
          const u = q.getX(i) + 0.5, w = 0.5 - q.getY(i), an = s * mix(0.16, 1.9, u), bas = mix(0.088, 0.045, lisse(0, 0.75, u)), rr = 0.108 + 0.03 * Math.pow(w, 0.8);
          q.setXYZ(i, Math.sin(an + s * -0.1 * w * (1 - u)) * rr, 0.667 - 0.03 * lisse(0.9, 0, u) - w * bas, Math.cos(an) * rr * (1 + 0.12 * w) - 0.002 + 0.012 * w);
        }
        if (s > 0) f.index.array.reverse();
        f.computeVertexNormals(); col.push([f]);
      }
      this._mesh(this.buste, partage('papaTorse', () => volume(a, { seg: 40, etages: 40 })), M.haut);
      this._mesh(this.buste, fusion([[patte], ...col]), partage('col', () => matiere(c.tenue.haut, { rough: 0.85, rim: 0.6, side: THREE.DoubleSide })));
      this._mesh(this.buste, fusion(boutons), partage('bouton', () => matiere('#7a5a44', { rough: 0.4 })));
      this._mesh(this.buste, partage('papaCou', () => volume([[0.56, 0.1, 0.085], [0.64, 0.096, 0.09], [0.72, 0.098, 0.094, 0, 0.004], [0.8, 0.105, 0.1, 0, 0.012]], { seg: 24, etages: 8 })), M.peau);
      this.cou.position.set(0, 0.7, 0); this.tete.position.set(0, 0.215, 0.022);
    } else {
      const a = this.anneaux = [
        [-0.1, 0.2, 0.175], [0, 0.205, 0.178], [0.1, 0.182, 0.155], [0.19, 0.158, 0.132, 0, 0.004], [0.28, 0.172, 0.142, 0, 0.014],
        [0.365, 0.19, 0.157, 0, 0.026], [0.43, 0.195, 0.14, 0, 0.016], [0.495, 0.196, 0.112, 0, 0.002], [0.535, 0.172, 0.094, 0, -0.003], [0.548, 0.155, 0.086, 0, -0.004]];
      this._mesh(this.buste, partage('mamanTorse', () => volume(a, { seg: 40, etages: 40 })), M.haut);
      this._mesh(this.buste, partage('mamanCou', () => volume([[0.46, 0.15, 0.09], [0.535, 0.158, 0.083], [0.575, 0.105, 0.07], [0.61, 0.066, 0.06], [0.68, 0.058, 0.057, 0, 0.006], [0.76, 0.066, 0.064, 0, 0.012]], { seg: 28, etages: 16 })), M.peau);
      const perles = [];
      for (let i = 0; i < 30; i++) { const t = (i / 30) * 6.2832; perles.push([new THREE.SphereGeometry(0.0088, 10, 8), placer(Math.sin(t) * 0.09, 0.588 - 0.022 * (Math.cos(t) * 0.5 + 0.5), Math.cos(t) * 0.076 + 0.004)]); }
      this._mesh(this.buste, fusion(perles), M.perle);
      this.cou.position.set(0, 0.655, 0.004); this.tete.position.set(0, 0.205, 0.022);
    }
  }

  _visage() {
    const c = this.c, t = c.tete, M = this.mats, tete = this.tete, e = c.yeux;
    this._mesh(tete, partage(c.nom + 'tete', () => geoTete(c)), M.tete);
    // yeux
    this.yeux = []; this.sourcils = [];
    for (const s of [-1, 1]) {
      const g = new THREE.Group(), r = e.taille, p = surface(t, s * e.ecart, e.hauteur), dir = p.clone().normalize();
      g.position.copy(p).addScaledVector(dir, -r * 0.62); g.rotation.set(0.02, s * 0.2, 0); tete.add(g);
      const globe = this._mesh(g, partage('oeil' + r, () => new THREE.SphereGeometry(r, 36, 26)), this.matOeil);
      const eclat = fusion([[new THREE.SphereGeometry(r * 0.15, 10, 8), placer(-r * 0.24, r * 0.32, r * 0.915, 0, 0, 0, 1, 1, 0.45)], [new THREE.SphereGeometry(r * 0.075, 8, 6), placer(r * 0.22, -r * 0.2, r * 0.95, 0, 0, 0, 1, 1, 0.45)]]);
      this._mesh(g, eclat, this.matEclat).userData.ombre = false;
      const haut = new THREE.Group(), bas = new THREE.Group(); g.add(haut, bas);
      this._mesh(haut, partage('paupH' + r, () => new THREE.SphereGeometry(r * 1.075, 36, 14, 0, 6.2832, 0, Math.PI / 2)), M.paupiere);
      this._mesh(bas, partage('paupB' + r, () => new THREE.SphereGeometry(r * 1.06, 36, 14, 0, 6.2832, Math.PI / 2, Math.PI / 2)), M.paupiere);
      const cils = [[new THREE.TorusGeometry(r * 1.085, c.nom === 'maman' ? 0.0044 : 0.0025, 6, 30, Math.PI), placer(0, 0, 0, Math.PI / 2)]];
      if (c.nom === 'maman') for (let i = 0; i < 6; i++) {
        const a = (s > 0 ? 1 : -1) * (12 + i * 13) * RAD, d = V(Math.sin(a), 0, Math.cos(a));
        const cil = new THREE.ConeGeometry(0.0032, 0.021 + i * 0.0018, 5); cil.translate(0, 0.01, 0);
        const q = new THREE.Quaternion().setFromUnitVectors(Y, V(d.x * 1.1, 0.75, d.z * 0.8).normalize());
        cils.push([cil, new THREE.Matrix4().compose(d.multiplyScalar(r * 1.08), q, V(1, 1, 1))]);
      }
      this._mesh(haut, fusion(cils), M.cil).userData.ombre = false;
      this.yeux.push({ g, globe, haut, bas, s });
      // sourcil
      const sc = c.sourcils, az0 = s * (e.ecart + 0.5), el0 = e.hauteur + 17.5, centre = surface(t, az0, el0).multiplyScalar(1.012), pts = [];
      for (let i = 0; i <= 8; i++) { const u = i / 8 - 0.5; pts.push(surface(t, az0 + s * u * sc.longueur * 1.7, el0 + 3.6 - 15 * (u - 0.1) * (u - 0.1) - u * 2.2).multiplyScalar(1.012).sub(centre)); }
      const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, sc.epaisseur, 8), pv = tube.attributes.position, w = V(), q = V();
      const cb = new THREE.CatmullRomCurve3(pts);
      for (let i = 0; i < pv.count; i++) { const k = Math.floor(i / 9) / 22; cb.getPointAt(k, w); q.fromBufferAttribute(pv, i).sub(w).multiplyScalar(0.35 + 0.75 * Math.sin(Math.PI * mix(0.2, 0.97, k))); q.z *= 0.6; q.add(w); pv.setXYZ(i, q.x, q.y, q.z); }
      const m = this._mesh(tete, tube, M.sourcil, centre.x, centre.y, centre.z); m.userData.ombre = false;
      this.sourcils.push({ m, y: centre.y, s });
    }
    // oreilles
    for (const s of [-1, 1]) {
      const p = surface(t, s * 92, -3), R = t.rayon;
      const o = fusion([[new THREE.SphereGeometry(1, 18, 14), placer(0, 0, 0, 0, s * -0.35, s * -0.12, 0.022, R * 0.25, R * 0.165)], [new THREE.TorusGeometry(R * 0.145, 0.0115, 8, 24, 5), placer(s * 0.012, 0.008, 0.002, 0, Math.PI / 2 - s * 0.35, 1.2, 0.82, 1.25, 1)]]);
      this._mesh(tete, o, M.peau, p.x * 1.0, p.y, p.z);
      if (c.nom === 'maman') this._mesh(tete, new THREE.SphereGeometry(0.013, 12, 10), M.perle, p.x * 1.05, p.y - R * 0.3, p.z + 0.01);
    }
    // bouche animée
    this.NB = 25; this.NL = 15;
    const g = this.geoBouche = new THREE.BufferGeometry(), I = [], C = [];
    const dents = new THREE.Color('#fffaf0'), fond = new THREE.Color('#4c0f16'), langue = new THREE.Color('#cf5f66');
    for (let j = 0; j < this.NL; j++) for (let i = 0; i < this.NB; i++) {
      const v = j / (this.NL - 1), s = Math.abs((i / (this.NB - 1)) * 2 - 1);
      const k = v < 0.33 && s < 0.93 ? dents : v > 0.68 + 0.25 * s * s ? langue : fond; C.push(k.r, k.g, k.b);
      if (j < this.NL - 1 && i < this.NB - 1) { const a = j * this.NB + i; I.push(a, a + this.NB, a + 1, a + 1, a + this.NB, a + this.NB + 1); }
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.NB * this.NL * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.NB * this.NL * 3), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const mb = this._mesh(tete, g, M.bouche); mb.userData.ombre = false; mb.frustumCulled = false;
    this.NT = 56; const gl = this.geoLevre = new THREE.BufferGeometry(), J = [];
    for (let i = 0; i < this.NT; i++) for (let k = 0; k < 7; k++) { const a = i * 7 + k, b = i * 7 + ((k + 1) % 7), d = ((i + 1) % this.NT) * 7; J.push(a, b, d + k, b, d + ((k + 1) % 7), d + k); }
    gl.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.NT * 21), 3));
    gl.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.NT * 21), 3)); gl.setIndex(J);
    const ml = this._mesh(tete, gl, M.levre); ml.userData.ombre = false; ml.frustumCulled = false;
    // cheveux
    if (c.cheveux.type === 'boucles') {
      this.cheveux = new THREE.Group(); tete.add(this.cheveux);
      this._mesh(this.cheveux, partage('calotte', () => geoTete(c, 1.05, (az, el) => el > implantation(c, az) + 7)), M.crane);
      this._mesh(this.cheveux, partage('boucles', () => geoBoucles(c)), M.cheveux);
      this._ress = { x: 0, z: 0, vx: 0, vz: 0, px: 0, pz: 0 };
    }
  }

  _bouche() {
    const h = this.humeur, cle = Math.round(h.ouvert * 250) * 1000 + Math.round(h.sourire * 250);
    if (cle === this._cleBouche) return; this._cleBouche = cle;
    const { c, NB, NL, NT } = this, t = c.tete, el0 = -29.5, W = c.bouche.largeur * (0.82 + 0.26 * h.sourire - 0.05 * h.ouvert), v = V();
    const haut = (s) => el0 + h.sourire * 8.5 * s * s * (0.75 + 0.25 * Math.abs(s)) - 0.8 * (1 - s * s);
    const ecart = (s) => 0.6 + h.ouvert * 20 * Math.pow(1 - s * s, 0.62);
    const p = this.geoBouche.attributes.position, n = this.geoBouche.attributes.normal;
    for (let j = 0; j < NL; j++) for (let i = 0; i < NB; i++) {
      const s = (i / (NB - 1)) * 2 - 1, u = j / (NL - 1), k = j * NB + i;
      surface(t, s * W, haut(s) - ecart(s) * u, v); n.setXYZ(k, v.x / t.rayon, v.y / t.rayon, v.z / t.rayon);
      v.multiplyScalar(1.012 - 0.004 * Math.sin(Math.PI * u) * h.ouvert); p.setXYZ(k, v.x, v.y, v.z);
    }
    p.needsUpdate = n.needsUpdate = true;
    const pts = [], demi = NT / 2;
    for (let i = 0; i < NT; i++) {
      const enHaut = i < demi, s = enHaut ? (i / demi) * 2 - 1 : 1 - ((i - demi) / demi) * 2;
      pts.push(surface(t, s * W, haut(s) - (enHaut ? 0 : ecart(s))).multiplyScalar(1.013));
    }
    const lp = this.geoLevre.attributes.position, ln = this.geoLevre.attributes.normal, T = V(), U = V(), N = V();
    for (let i = 0; i < NT; i++) {
      T.subVectors(pts[(i + 1) % NT], pts[(i + NT - 1) % NT]).normalize(); N.copy(pts[i]).normalize(); U.crossVectors(T, N).normalize();
      const s = i < demi ? (i / demi) * 2 - 1 : 1 - ((i - demi) / demi) * 2, r = c.bouche.epaisseur * (0.42 + 0.58 * Math.sqrt(1 - s * s)) * (i < demi ? 0.85 : 1.1);
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * 6.2832, ca = Math.cos(a), sa = Math.sin(a), q = i * 7 + k;
        v.set(N.x * ca * 0.6 + U.x * sa, N.y * ca * 0.6 + U.y * sa, N.z * ca * 0.6 + U.z * sa);
        lp.setXYZ(q, pts[i].x + v.x * r, pts[i].y + v.y * r, pts[i].z + v.z * r); v.normalize(); ln.setXYZ(q, v.x, v.y, v.z);
      }
    }
    lp.needsUpdate = ln.needsUpdate = true;
  }

  _bras() {
    const c = this.c, k = c.corps, M = this.mats, r = k.bras, papa = c.nom === 'papa';
    const haut = partage(c.nom + 'bras', () => volume([[-0.02, r * 1.05, r * 1.1], [0.05, r * 1.16, r * 1.18], [0.15, r * 1.06, r * 1.12], [0.25, r * 0.93, r * 0.95], [L1 + 0.012, r * 0.9, r * 0.9]], { seg: 20, etages: 14 }));
    const avant = partage(c.nom + 'avant', () => volume([[-0.01, r * 0.8, r * 0.8], [0.06, r * 0.86, r * 0.84], [0.17, r * 0.72, r * 0.68], [0.255, r * 0.55, r * 0.48], [L2 + 0.012, r * 0.5, r * 0.42]], { seg: 20, etages: 14 }));
    this.mains = {};
    for (const [cle, s] of [['gauche', 1], ['droite', -1]]) {
      const epaule = V(s * (k.carrure - (papa ? 0.022 : 0.024)), papa ? 0.5 : 0.488, -0.008);
      const b = { s, epaule, haut: new THREE.Group(), avant: new THREE.Group(), main: new THREE.Group(), cible: V(s * 0.16, 0.12, 0.34), quat: null, pole: V(s * 0.75, -0.9, -0.35), local: true };
      this.buste.add(b.haut, b.avant, b.main);
      this._mesh(this.buste, partage(c.nom + 'epaule', () => new THREE.SphereGeometry(r * 1.13, 20, 16)), M.haut, epaule.x, epaule.y, epaule.z);
      this._mesh(b.haut, haut, M.haut);
      this._mesh(b.avant, partage(c.nom + 'coude', () => new THREE.SphereGeometry(r * (papa ? 0.93 : 0.9), 18, 14)), M.haut);
      if (papa) this._mesh(b.avant, partage('revers', () => { const g = new THREE.TorusGeometry(r * 0.84, 0.0135, 10, 28); g.rotateX(Math.PI / 2); g.scale(1, 2, 1); return g; }), M.haut, 0, 0.045, 0);
      else this._mesh(b.avant, partage('manche', () => volume([[-0.005, r * 0.92, r * 0.92], [0.05, r * 0.95, r * 0.95], [0.1, r * 1.02, r * 0.98]], { seg: 20, etages: 6 })), M.haut);
      this._mesh(b.avant, avant, M.peau);
      if (papa && s > 0) this._mesh(b.avant, partage('montre', () => fusion([[new THREE.TorusGeometry(r * 0.53, 0.007, 8, 26), placer(0, 0, 0, Math.PI / 2, 0, 0, 1.05, 0.92, 1.6)], [new THREE.CylinderGeometry(0.024, 0.024, 0.012, 22), placer(0, 0, -r * 0.53, Math.PI / 2)]])), M.metal, 0, L2 - 0.035, 0);
      const e = papa ? 1.14 : 0.92;
      b.formes = {};
      for (const pose of ['prise', 'pose', 'repos']) { const m = this._mesh(b.main, partage('main' + pose + s, () => geoMain(pose, s > 0)), M.peau); m.scale.setScalar(e); m.visible = pose === 'repos'; b.formes[pose] = m; }
      this.mains[cle] = b;
    }
  }

  _jambes() {
    const papa = this.c.nom === 'papa', M = this.mats, bas = [], pieds = [], peau = [];
    for (const s of [-1, 1]) {
      const x = s * (papa ? 0.13 : 0.085), rc = papa ? 0.108 : 0.078;
      if (papa) {
        bas.push([volume([[-0.06, rc, rc * 1.02], [0.12, rc * 1.03, rc], [0.3, rc * 0.86, rc * 0.84], [0.44, rc * 0.76, rc * 0.76]], { seg: 20, etages: 12 }), placer(x, -0.015, 0, Math.PI / 2 - 0.06)]);
        bas.push([new THREE.SphereGeometry(rc * 0.78, 18, 14), placer(x, 0.008, 0.435)]);
        bas.push([volume([[-0.43, 0.066, 0.07], [-0.2, 0.072, 0.075], [0, 0.082, 0.082]], { seg: 20, etages: 8 }), placer(x, 0, 0.44)]);
      } else {
        peau.push([volume([[-0.45, 0.034, 0.036], [-0.34, 0.04, 0.045], [-0.17, 0.056, 0.062, 0, -0.008], [0, 0.054, 0.054]], { seg: 18, etages: 12 }), placer(x, 0, 0.42)]);
      }
      const py = papa ? -0.445 : -0.465, pe = papa ? 1 : 0.8;
      pieds.push([new THREE.SphereGeometry(1, 20, 14), placer(x, py, 0.49, 0, s * 0.12, 0, 0.056 * pe, 0.042 * pe, 0.115 * pe)]);
      pieds.push([new THREE.SphereGeometry(1, 16, 12), placer(x, py + 0.012, 0.44, 0, 0, 0, 0.05 * pe, 0.05 * pe, 0.06 * pe)]);
    }
    if (!papa) {
      const jupe = volume([[-0.1, 0.2, 0.12], [0.05, 0.215, 0.13], [0.25, 0.205, 0.105, 0, -0.005], [0.4, 0.195, 0.092, 0, -0.008], [0.455, 0.186, 0.086, 0, 0.0], [0.492, 0.16, 0.066, 0, 0.012], [0.505, 0.1, 0.03, 0, 0.022]], { seg: 40, etages: 20, pli: (a, t) => 1 + 0.028 * Math.sin(a * 9) * t });
      bas.push([jupe, placer(0, 0, 0, Math.PI / 2, 0, 0)]);
      this._mesh(this.groupe, partage('mamanMollets', () => fusion(peau)), M.peau);
    }
    this.jambes = this._mesh(this.groupe, partage(this.c.nom + 'jambes', () => fusion(bas)), M.bas);
    this._mesh(this.groupe, partage(this.c.nom + 'pieds', () => fusion(pieds)), M.chaussures);
  }

  pose(cle, forme) { for (const k in this.mains[cle].formes) this.mains[cle].formes[k].visible = k === forme; }

  /** Place la main (cible en coordonnées du groupe ou du monde) par cinématique inverse. */
  _ik(b) {
    const H = _a.copy(b.cible);
    if (!b.local) this.groupe.worldToLocal(H);
    H.applyMatrix4(_inv.copy(this.buste.matrix).invert());
    const D = _b.subVectors(H, b.epaule); let d = D.length();
    const max = L1 + L2 - 0.004; if (d > max) { D.multiplyScalar(max / d); d = max; H.copy(b.epaule).add(D); }
    D.normalize();
    const x = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - x * x));
    const P = _c.copy(b.pole).addScaledVector(D, -b.pole.dot(D)).normalize();
    const coude = _d.copy(b.epaule).addScaledVector(D, x).addScaledVector(P, h);
    b.haut.position.copy(b.epaule); b.haut.quaternion.setFromUnitVectors(Y, _e.subVectors(coude, b.epaule).normalize());
    b.avant.position.copy(coude); b.avant.quaternion.setFromUnitVectors(Y, _e.subVectors(H, coude).normalize());
    b.main.position.copy(H);
    if (b.quat) {
      // orientation donnée en repère monde -> repère du buste
      this.buste.getWorldQuaternion(_q).invert(); b.main.quaternion.copy(_q).multiply(b.quat);
    } else b.main.quaternion.copy(b.avant.quaternion);
  }

  maj(t, dt) {
    const h = this.humeur, k = this.cible, ph = this.phase;
    for (const n in h) h[n] = amorti(h[n], k[n], 9, dt);
    // respiration, balancement
    const resp = Math.sin(t * 1.5 + ph);
    this.buste.rotation.set(this.penche.x + 0.008 * resp, this.penche.y, this.penche.z + 0.012 * Math.sin(t * 0.6 + ph));
    this.buste.scale.set(1, 1 + 0.004 * resp, 1 + 0.01 * resp);
    this.buste.updateMatrix();
    const r = this.rotationTete;
    this.cou.rotation.set(r.x + 0.02 * Math.sin(t * 0.8 + ph * 2), r.y + 0.03 * Math.sin(t * 0.5 + ph), r.z + 0.02 * Math.sin(t * 0.7 + ph), 'YXZ');
    this.groupe.updateWorldMatrix(true, true);
    // regard
    let ly = 0, lp = 0;
    if (this.regard) {
      const v = this.tete.worldToLocal(_a.copy(this.regard)); v.y -= 0.02;
      ly = borne(Math.atan2(v.x, Math.max(0.15, v.z)), -0.5, 0.5); lp = borne(Math.atan2(v.y, Math.hypot(v.x, v.z)), -0.36, 0.36);
    } else { ly = 0.12 * Math.sin(t * 0.43 + ph); lp = 0.06 * Math.sin(t * 0.61 + ph); }
    this._oeil[0] = amorti(this._oeil[0], ly, 14, dt); this._oeil[1] = amorti(this._oeil[1], lp, 14, dt);
    this._clin -= dt; if (this._clin < 0) { this._ferme = 1; this._clin = 1.6 + Math.random() * 3.6; }
    this._ferme = Math.max(0, this._ferme - dt * 6.5);
    const clin = Math.sin(Math.PI * borne(this._ferme)), pl = h.plisse;
    for (const o of this.yeux) {
      o.globe.rotation.set(-this._oeil[1], this._oeil[0] - o.s * 0.2 + o.s * 0.035 * -1, 0);
      o.haut.rotation.set(mix(-0.78 - 0.2 * h.sourcils + 0.42 * pl - this._oeil[1] * 0.5, 0.62, clin), 0, o.s * -0.1);
      o.bas.rotation.set(mix(0.82 - 0.68 * pl, 0.5, clin), 0, o.s * 0.06);
    }
    for (const b of this.sourcils) { b.m.position.y = b.y + 0.016 * h.sourcils - 0.004 * pl; b.m.rotation.z = b.s * (-0.1 * h.sourcils + 0.05); }
    this._bouche();
    if (this.cheveux) { // boucles : léger retard sur les mouvements de tête
      const s = this._ress, cx = this.cou.rotation.x + this.buste.rotation.x, cz = this.cou.rotation.z + this.buste.rotation.z, p = Math.min(dt, 0.033);
      s.vx += (-(s.x) * 90 - s.vx * 7) * p + (cx - s.px) * -3.4; s.vz += (-(s.z) * 90 - s.vz * 7) * p + (cz - s.pz) * -3.4;
      s.x += s.vx * p; s.z += s.vz * p; s.px = cx; s.pz = cz;
      this.cheveux.rotation.set(borne(s.x, -0.09, 0.09), 0, borne(s.z, -0.09, 0.09));
    }
    this._ik(this.mains.gauche); this._ik(this.mains.droite);
  }

  lueurYeux(v) { this.matOeil.emissiveIntensity = v; this.matEclat.emissiveIntensity = v * 1.4; }
}
const _a = V(), _b = V(), _c = V(), _d = V(), _e = V(), _q = new THREE.Quaternion(), _inv = new THREE.Matrix4();
