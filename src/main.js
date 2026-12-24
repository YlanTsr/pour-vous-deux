import * as THREE from 'three';
import { borne } from './outils.js';
import { Restaurant } from './restaurant.js';
import { Theatre } from './theatre.js';

const $ = (id) => document.getElementById(id), toile = $('scene'), noir = $('noir'), texte = $('texte'), phrase = $('phrase'), suite = $('suite'), bouton = $('bouton');
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

let rendu;
try { rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, powerPreference: 'high-performance' }); }
catch { dire("Ce téléphone n'arrive pas à afficher la 3D.", 'Ouvrez ce lien dans Safari ou Chrome, avec le système à jour.'); throw new Error('WebGL indisponible'); }
rendu.toneMapping = THREE.ACESFilmicToneMapping;
rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap;
rendu.setClearColor(0x000000, 1);

const restaurant = new Restaurant(), theatre = new Theatre({ rendu, calme });
let acte = restaurant, etape = 'noir', finesse = 1, menage = 1, chrono = 0, voile = 0, voileCible = 0;

function dire(a, b = '', btn = '') {
  phrase.textContent = a; suite.textContent = b; bouton.hidden = !btn; bouton.textContent = btn; texte.classList.add('visible');
}
const taire = () => { texte.classList.remove('visible'); setTimeout(() => { if (!texte.classList.contains('visible')) bouton.hidden = true; }, 600); };

function cadrer() {
  const l = innerWidth, h = innerHeight;
  finesse = Math.max(1, Math.min(devicePixelRatio || 1, 2) * menage);
  rendu.setPixelRatio(finesse); rendu.setSize(l, h, false);
  for (const a of [restaurant, theatre]) { a.cadrer(l / h); if (a.poussieres) a.poussieres.points.material.uniforms.h.value = h * finesse * 0.5; }
}
addEventListener('resize', cadrer); addEventListener('orientationchange', () => setTimeout(cadrer, 250));
cadrer();

// ---- doigt (ou souris)
const pos = (e) => [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2];
let actif = null;
toile.addEventListener('pointerdown', (e) => { if (actif !== null) return; actif = e.pointerId; try { toile.setPointerCapture(actif); } catch {} acte.pointer?.(...pos(e), true); });
toile.addEventListener('pointermove', (e) => { if (e.pointerId === actif) acte.pointer?.(...pos(e), false); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) toile.addEventListener(n, (e) => { if (e.pointerId === actif) { actif = null; acte.lacher?.(); } });
for (const n of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu']) toile.addEventListener(n, (e) => e.preventDefault(), { passive: false });

bouton.addEventListener('click', () => {
  if (etape === 'diner') { etape = 'souffle'; chrono = 0; restaurant.extinction = 0.001; taire(); }
  else if (etape === 'fin') { etape = 'retour'; chrono = 0; voileCible = 1; taire(); }
});

// ---- déroulé de la soirée
function avancer(dt) {
  chrono += dt; acte.maj(dt);
  if (etape === 'noir' && restaurant.finale > 5) { etape = 'diner'; dire('Un dîner tous les deux, dans le noir complet.', '', 'Et après le dîner ?'); }
  else if (etape === 'souffle' && chrono > 2.4) { acte = theatre; theatre.commencer?.(); etape = 'theatre'; chrono = 0; }
  else if (etape === 'theatre') {
    const m = theatre.moment;
    if (m === 'comedie' && theatre._dit !== 1) { theatre._dit = 1; dire('Puis une comédie, au théâtre.'); }
    else if (m === 'travelling' && theatre._dit !== 2) { theatre._dit = 2; taire(); }
    else if (m === 'fin') { etape = 'fin'; dire('Joyeux Noël, papa et maman.', 'Votre soirée à Paris vous attend.', 'Revoir la soirée'); }
  } else if (etape === 'retour' && chrono > 1.2) { location.reload(); etape = 'attente'; }
  voile = borne(voile + Math.sign(voileCible - voile) * dt * 1.1); noir.style.opacity = voile;
}

let avant = 0, lent = 0, mesures = 0;
function image(ms) {
  requestAnimationFrame(image);
  const brut = (ms - avant) / 1000; avant = ms;
  if (brut > 0.5) return; // retour d'arrière-plan
  avancer(Math.min(brut, 0.05)); rendu.render(acte.scene, acte.camera);
  // si le téléphone peine, on réduit un peu la finesse plutôt que la fluidité
  lent += brut; if (++mesures === 45) { if (lent / 45 > 0.026 && menage > 0.65) { menage -= 0.12; cadrer(); } lent = mesures = 0; }
}
toile.addEventListener('webglcontextlost', (e) => e.preventDefault());

// Tout est compilé pendant que l'écran est noir : aucune saccade ensuite.
rendu.render(theatre.scene, theatre.camera); rendu.render(restaurant.scene, restaurant.camera); // même tâche : seule la seconde image, noire, s'affiche
requestAnimationFrame((ms) => { avant = ms; image(ms); });

if (location.hostname === 'localhost') window.soiree = {
  restaurant, theatre, rendu, get etape() { return etape; }, get finesse() { return finesse; },
  avance(s, pas = 1 / 30) { for (let i = 0; i < s / pas; i++) avancer(pas); rendu.render(acte.scene, acte.camera); return etape; },
  vaTheatre() { acte = theatre; theatre.commencer(); etape = 'theatre'; chrono = 0; },
};
