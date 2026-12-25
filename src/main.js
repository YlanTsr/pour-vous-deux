import * as THREE from 'three';
import { Restaurant } from './restaurant.js';
import { Theatre } from './theatre.js';

const TEXTES = {
  diner: 'Est-ce que vous êtes prêts\nà tenter l’expérience…\ndans le noir\u00a0?',
  theatre: 'Un rendez-vous au théâtre\npour traverser les siècles,\nça vous dit\u00a0?',
  fin: 'Joyeux Noël,\non vous aime très fort\u00a0!',
  signature: 'Ylan, Séléna, Iordan',
};

// Chaque QR code ouvre sa scène : ?scene=diner (par défaut) ou ?scene=theatre
const auTheatre = new URLSearchParams(location.search).get('scene') === 'theatre';

const $ = (id) => document.getElementById(id), toile = $('scene'), texte = $('texte'), phrase = $('phrase'), suite = $('suite');
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

let rendu;
try { rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, powerPreference: 'high-performance' }); }
catch { dire("Ce téléphone n'arrive pas à afficher la 3D.", 'Ouvrez ce lien dans Safari ou Chrome, avec le système à jour.'); throw new Error('WebGL indisponible'); }
rendu.toneMapping = THREE.ACESFilmicToneMapping;
rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap;
rendu.setClearColor(0x000000, 1);

const acte = auTheatre ? new Theatre({ calme }) : new Restaurant();
if (auTheatre) toile.setAttribute('aria-label', 'Un couple au théâtre, devant une comédie. Glissez le doigt pour regarder autour.');
let etape = 'noir', finesse = 1, menage = 1;

function dire(a, b = '') { phrase.textContent = a; suite.textContent = b; texte.classList.add('visible'); }

function cadrer() {
  const l = innerWidth, h = innerHeight;
  finesse = Math.max(1, Math.min(devicePixelRatio || 1, 2) * menage);
  rendu.setPixelRatio(finesse); rendu.setSize(l, h, false);
  acte.cadrer(l / h); acte.poussieres.points.material.uniforms.h.value = h * finesse * 0.5;
}
addEventListener('resize', cadrer); addEventListener('orientationchange', () => setTimeout(cadrer, 250));
cadrer();

// ---- doigt (ou souris)
const pos = (e) => [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2];
let actif = null;
toile.addEventListener('pointerdown', (e) => { if (actif !== null) return; actif = e.pointerId; try { toile.setPointerCapture(actif); } catch {} acte.pointer(...pos(e), true); });
toile.addEventListener('pointermove', (e) => { if (e.pointerId === actif) acte.pointer(...pos(e), false); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) toile.addEventListener(n, (e) => { if (e.pointerId === actif) { actif = null; acte.lacher(); } });
for (const n of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu']) toile.addEventListener(n, (e) => e.preventDefault(), { passive: false });

// ---- textes
function avancer(dt) {
  acte.maj(dt);
  if (!auTheatre) { if (etape === 'noir' && acte.finale > 5) { etape = 'fin'; dire(TEXTES.diner); } }
  else if (etape === 'noir' && acte.t > 5.8) { etape = 'comedie'; dire(TEXTES.theatre); }
  else if (etape === 'comedie' && acte.t > 13.4) { etape = 'travelling'; texte.classList.remove('visible'); }
  else if (etape === 'travelling' && acte.moment === 'fin') { etape = 'fin'; dire(TEXTES.fin, TEXTES.signature); }
}

let avant = 0, lent = 0, mesures = 0;
function image(ms) {
  requestAnimationFrame(image);
  const brut = Math.min((ms - avant) / 1000, 1); avant = ms; // au retour d'arrière-plan, on reprend où on en était
  // petits pas de temps : si l'affichage ralentit, l'histoire garde son rythme
  const pas = Math.max(1, Math.ceil(brut / 0.04)); for (let i = 0; i < pas; i++) avancer(brut / pas);
  rendu.render(acte.scene, acte.camera);
  // si le téléphone peine, on réduit un peu la finesse plutôt que la fluidité
  lent += brut; if (++mesures === 45) { if (lent / 45 > 0.026 && menage > 0.65) { menage -= 0.12; cadrer(); } lent = mesures = 0; }
}
toile.addEventListener('webglcontextlost', (e) => e.preventDefault());

// Tout est compilé pendant que l'écran est noir : aucune saccade ensuite.
rendu.render(acte.scene, acte.camera);
if (auTheatre) { acte.commencer(); acte.maj(0); rendu.render(acte.scene, acte.camera); }
requestAnimationFrame((ms) => { avant = ms; image(ms); });

if (location.hostname === 'localhost') window.soiree = {
  acte, rendu, get etape() { return etape; }, get finesse() { return finesse; },
  avance(s, pas = 1 / 30) { for (let i = 0; i < s / pas; i++) avancer(pas); rendu.render(acte.scene, acte.camera); return etape; },
};
