// Données extraites du jeu « Radio retour » (lecture seule).
// Source locale du jeu, labo/jeu/.

export const TUILE = 16; // pixels par case de la grille

export const PALETTES = {
  chonk: {
    nom: 'Chonk (Radio retour)',
    couleurs: ['#1F1F1F', '#FA500F', '#FFAF01', '#FFF3C4'],
    roles: ['contour / encre', 'corps orange', 'highlights jaune', 'crème (ventre, museau)'],
  },
  echo: {
    nom: 'Écho (Onde bleue)',
    couleurs: ['#201B3F', '#486DAE', '#76DCCA', '#FFF3CE'],
    roles: ['contour / nuit', 'corps bleu', 'highlights turquoise', 'crème'],
  },
};

// Physique du jeu (extraite de index.html, fonction A1)
export const PHYSIQUE = {
  sautVy: -6.15,        // vélocité initiale d'un saut normal
  sautEssorVy: -6.95,   // avec capacité « essor »
  gravite: 0.29,        // accélération par frame
  chuteMax: 8,          // vélocité de chute maximale
  vitesseX: 2,          // déplacement horizontal par frame
  rebondBolVy: -8.55,   // vélocité après rebond sur un bol (B)
  chuteMortelle: 272,   // y au-delà duquel le joueur retombe au départ
  porteeObjet: 18,      // distance de ramassage des cartouches
  porteeAimant: 32,     // avec capacité « aimant »
};

// Hauteur et longueur de saut calculées (en pixels puis en cases de 16px)
function porteeSaut(vyInitial) {
  // Temps pour atteindre l'apex : t = |vy| / g
  // Hauteur max : h = vy² / (2g)
  // Durée totale du saut (montée + descente à même niveau) : 2t
  const g = PHYSIQUE.gravite;
  const tApex = Math.abs(vyInitial) / g;
  const hauteur = (vyInitial * vyInitial) / (2 * g);
  const dureeTotal = 2 * tApex;
  const distanceX = dureeTotal * PHYSIQUE.vitesseX;
  return {
    hauteurPx: Math.round(hauteur * 10) / 10,
    hauteurCases: Math.floor(hauteur / TUILE),
    distancePx: Math.round(distanceX * 10) / 10,
    distanceCases: Math.floor(distanceX / TUILE),
  };
}

export const PORTEE_SAUT = porteeSaut(PHYSIQUE.sautVy);
export const PORTEE_REBOND = porteeSaut(PHYSIQUE.rebondBolVy);

// Légende de la grille de niveau
export const LEGENDE = {
  '.': 'vide',
  '#': 'sol (bloc solide)',
  '=': 'plateforme (traversable par en dessous)',
  '@': 'départ du joueur',
  'R': 'radio (objectif final)',
  'V': 'cartouche V (à collecter)',
  'S': 'cartouche Small (à collecter)',
  'B': 'bol rebondissant (propulse vers le haut)',
  '~': 'pont (apparaît quand toutes les cartouches sont prises)',
};

// Sprites extraits du jeu — format grille de pixels :
// chaque caractère est un index de palette ('.' = transparent, '0'-'3' = couleur)
// Les poses de Chonk viennent de u1.poses dans index.html (24×18).
// Les pixels d'Écho viennent de bleu.html (24×18).

export const SPRITES_JEU = {
  chonk_assis_0: {
    nom: 'Chonk assis (frame 0)',
    source: 'index.html — u1.poses[0]',
    largeur: 24,
    hauteur: 18,
    palette: 'chonk',
    pixels: [
      '....11......11............',
      '....11......11............',
      '....1111..1111............',
      '....1111..1111............',
      '..11222222222211..........',
      '..11222222222211..........',
      '111122002200221111........',
      '111122002200221111........',
      '112222220022222211........',
      '11222222002222221111......',
      '..11111111111111..11......',
      '..11111111111111..11......',
      '..11222222222211..11......',
      '..11222222222211..11......',
      '..11112222221111..11......',
      '..11112222221111..11......',
      '11111111111111111111......',
      '11111111111111111111......',
    ],
  },
  chonk_marche_1: {
    nom: 'Chonk marche (frame 1)',
    source: 'index.html — u1.poses[1]',
    largeur: 24,
    hauteur: 18,
    palette: 'chonk',
    pixels: [
      '....11......11............',
      '....11......11............',
      '....1111..1111............',
      '....1111..1111............',
      '..11222222222211..........',
      '..11222222222211..........',
      '111122002200221111........',
      '111122002200221111........',
      '112222220022222211........',
      '112222220022222211.11.....',
      '..11111111111111...11.....',
      '..11111111111111..111.....',
      '..11222222222211..111.....',
      '..11222222222211..11......',
      '..11112222221111..11......',
      '..11112222221111..11......',
      '11111111111111111111......',
      '11111111111111111111......',
    ],
  },
  echo_debout: {
    nom: 'Écho debout',
    source: 'bleu.html — p.pixels',
    largeur: 22,
    hauteur: 18,
    palette: 'echo',
    pixels: [
      '....22......22......',
      '....22......22......',
      '....2222..2222......',
      '....2332222332......',
      '..11222222222211....',
      '..11222222222211....',
      '1111220022002211..11',
      '1111220022002211..11',
      '11222222002222221111',
      '11222222002222221111',
      '..11111111111111..11',
      '..11111000111111..11',
      '..11220333022211..11',
      '..112201320222111111',
      '..1112200022211111..',
      '..11112222221111....',
      '..11111....11111....',
      '..33333....33333....',
    ],
  },
};

// Niveau de référence extrait du jeu (Radio retour)
export const NIVEAU_REFERENCE = {
  id: 'radio-retour',
  titre: 'Radio retour',
  decor: 'matin',
  grille: [
    '..........................................................................................',
    '..........................................................................................',
    '.......................................................................................R..',
    '....============..=============..=================..================..====================',
    '..........................................................................................',
    '..........................................................................................',
    '====......S...............................................................................',
    '....===============.......................................................................',
    '.....................===============..=================..===============..============....',
    '..........................................................................................',
    '..........................................................................................',
    '......................................................................................====',
    '..@.........V.............................................................................',
    '#####################..###################..#################..############..#############',
    '..........................................................................................',
  ],
};

// Dimensions standards d'un niveau
export const DIMENSIONS_NIVEAU = {
  lignes: 15,
  colonnesMin: 60,
  colonnesMax: 120,
};
