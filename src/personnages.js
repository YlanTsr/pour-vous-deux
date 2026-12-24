/**
 * Portraits de papa et maman.
 * C'est LE fichier à retoucher pour améliorer la ressemblance : couleurs, proportions, cheveux.
 * Les longueurs sont en mètres (version « figurine »), les angles en degrés.
 */
export const PAPA = {
  nom: 'papa',
  tete: { rayon: 0.262, largeur: 1.02, hauteur: 1.1, profondeur: 1.0, joues: 0.07, machoire: -0.12, menton: 0.028, nez: 0.05, nezLarge: 0.135 },
  peau: '#e2ab86', joues: '#d9785f', levres: '#b8695a',
  yeux: { iris: '#5a3216', irisClair: '#94602f', taille: 0.052, ecart: 20, hauteur: 4 },
  sourcils: { couleur: '#3a2a20', epaisseur: 0.0125, longueur: 15 },
  cheveux: { type: 'ras', couleur: '#3b2d25', densite: 0.8, golfes: 0.95, calvitie: 0.6 },
  barbe: { ombre: 0.2, couleur: '#6b5648' },
  bouche: { largeur: 21, epaisseur: 0.0075 },
  corps: { carrure: 0.3, bras: 0.078, ventre: 0.045 },
  tenue: { haut: '#efe6d2', bas: '#232a3f', chaussures: '#3a2116' },
};

export const MAMAN = {
  nom: 'maman',
  tete: { rayon: 0.25, largeur: 0.97, hauteur: 1.03, profondeur: 0.97, joues: 0.04, machoire: 0.13, menton: 0.022, nez: 0.036, nezLarge: 0.1 },
  peau: '#f0c3a3', joues: '#e8847a', levres: '#c0484e',
  yeux: { iris: '#5f7f9c', irisClair: '#a9c3d2', taille: 0.055, ecart: 20.5, hauteur: 3 },
  sourcils: { couleur: '#6b432a', epaisseur: 0.0075, longueur: 15 },
  cheveux: { type: 'boucles', couleur: '#5b3520', reflet: '#a8703f', longueur: 0.365, nombre: 150 },
  bouche: { largeur: 20, epaisseur: 0.0095 },
  corps: { carrure: 0.215, bras: 0.05, ventre: 0 },
  tenue: { haut: '#2f6f86', bas: '#2f6f86', chaussures: '#7c1f2b' },
};
