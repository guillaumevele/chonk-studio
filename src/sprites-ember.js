// Sprites Mistral — Tour 3 : paliers vraiment distincts.
// Structure basée sur le sprite de référence du jeu, mais avec des proportions
// volontairement exagérées pour chaque palier :
//
//   CHATON : tête géante (~60% de la hauteur), corps minuscule, grands yeux
//   CHAT   : proportions équilibrées
//   GROS   : ventre énorrme qui déborde (~70%), tête petite, pattes courtes
//
// Améliorations lecture « Chonk » :
//   - Yeux : pixel sombre '0' + pixel de lumière '3' (reflet) — plus de rouge plein 2×2
//   - Joues : pixels '3' (pâle) de chaque côté du museau
//   - Collier : bande '2' (doré) avec médaillon '3' (pâle) au cou
//
// Palette Mistral :
//   '0' = #C1121F  rouge profond   → yeux, nez, contour le plus sombre
//   '1' = #FF6B35  orange vif      → contour, oreilles, ombre (droite)
//   '2' = #FFCA3A  jaune doré      → corps, collier
//   '3' = #FFF3B0  jaune pâle      → lumière (gauche), joues, reflet œil, médaillon

export const PALETTE_MISTRAL_SPRITES = ['#C1121F', '#FF6B35', '#FFCA3A', '#FFF3B0'];
export const LARGEUR_SPRITE = 20;
export const HAUTEUR_SPRITE = 18;

// ============================================================================
// CHATON — tête géante, corps minuscule
// ============================================================================
// Lignes 0-3  : oreilles (grandes, triangulaires)
// Lignes 4-10 : têteÉNORME (yeux avec reflet, joues, museau)
// Lignes 11-12: collier avec médaillon
// Lignes 13-17: tout petit corps + pattes

const CHATON_ASSIS = [
  '....11......11......',  // 0  oreilles pointes
  '....13......11......',  // 1  oreille gauche éclairée
  '....1331..1111......',  // 2  oreilles s'élargissent
  '...133331.11111.....',  // 3  bases oreilles
  '..13333333311111....',  // 4  dessus tête (lumière à gauche)
  '..133222222222111...',  // 5  front
  '.13322222222222111..',  // 6  haut du visage
  '.1322033220332211...',  // 7  yeux : 0=sombre, 3=reflet lumière
  '.1322033220332211...',  // 8  yeux (2e ligne)
  '.1332222002222211...',  // 9  museau (00 = nez)
  '.1333222222222111...',  // 10 joues pâles (3) de chaque côté
  '..11122222222111....',  // 11 collier doré
  '..11111333211111....',  // 12 médaillon pâle au centre du collier
  '...11122222111......',  // 13 tout petit corps
  '...11122222111......',  // 14 corps
  '....111222111.......',  // 15 pattes courtes
  '....11111111...1....',  // 16 sol + bout queue
  '....11111111..11....',  // 17 sol + queue
];

// ============================================================================
// CHAT — proportions équilibrées
// ============================================================================
// Lignes 0-3  : oreilles
// Lignes 4-8  : tête
// Lignes 9-10 : collier + médaillon
// Lignes 11-17: corps développé + queue

const CHAT_ASSIS = [
  '...11........11.....',  // 0
  '...13........11.....',  // 1
  '...133......111.....',  // 2
  '..13333....1111.....',  // 3
  '..3333333333311.....',  // 4  dessus tête
  '.33322222222211.....',  // 5  front
  '.3220332203322111...',  // 6  yeux avec reflet
  '.3220332203322111...',  // 7  yeux
  '.3322222002222111...',  // 8  museau
  '.3333222222222111...',  // 9  joues
  '..11122222222111....',  // 10 collier
  '..11113332111111....',  // 11 médaillon
  '..113222222221111...',  // 12 corps haut
  '..113222222221111...',  // 13 corps
  '..111322222211111...',  // 14 corps bas
  '..111132222111111...',  // 15 pattes
  '.11111111111111111..',  // 16 sol
  '.1111111111111111.1.',  // 17 sol + queue
];

// ============================================================================
// GROS — ventre énorme qui déborde, tête petite, pattes courtes
// ============================================================================
// Lignes 0-2  : petites oreilles
// Lignes 3-5  : petite tête
// Ligne 6     : collier (serré autour du cou épais)
// Lignes 7-15 : VENTRE ÉNORME (déborde sur les côtés)
// Lignes 16-17: pattes courtes + sol

const GROS_ASSIS = [
  '......11..11........',  // 0  petites oreilles rapprochées
  '......13..11........',  // 1
  '.....1333.111.......',  // 2
  '.....33333311.......',  // 3  petite tête
  '....3322222211......',  // 4  front
  '....3203322031......',  // 5  yeux avec reflet (petits)
  '...1112222222111....',  // 6  collier serré (cou épais)
  '..113333332111111...',  // 7  médaillon + début ventre
  '.11332222222221111..',  // 8  ventre qui déborde à gauche
  '.1332222222222221111',  // 9  ventre MAX (déborde des deux côtés)
  '.1332222222222221111',  // 10 ventre MAX
  '.1332222222222221111',  // 11 ventre MAX
  '.1133222222222221111',  // 12 ventre
  '..113322222222221111',  // 13 ventre qui redescend
  '..111332222222211111',  // 14 bas ventre
  '...1111322222111111.',  // 15 pattes courtes
  '...1111111111111111.',  // 16 sol
  '...11111111111111.1.',  // 17 sol + bout queue
];

// ============================================================================
// Variantes de marche (décalage des pattes)
// ============================================================================

function genereMarche(assis, frame) {
  const resultat = [...assis];
  const h = assis.length;
  const decalage = [0, 1, 0, -1][frame % 4];
  for (let y = h - 3; y < h; y++) {
    let ligne = resultat[y];
    if (decalage > 0) ligne = '.' + ligne.slice(0, -1);
    else if (decalage < 0) ligne = ligne.slice(1) + '.';
    resultat[y] = ligne;
  }
  return resultat;
}

function genereSaut(assis) {
  const resultat = [...assis];
  const h = assis.length;
  // Pattes arrière tendues vers le bas
  for (let y = h - 2; y < h; y++) {
    resultat[y] = '.' + resultat[y].slice(0, -1);
  }
  return resultat;
}

function genereChute(assis) {
  const resultat = [...assis];
  const h = assis.length;
  // Pattes avant tendues
  for (let y = h - 2; y < h; y++) {
    resultat[y] = resultat[y].slice(1) + '.';
  }
  return resultat;
}

// ============================================================================
// Monstres
// ============================================================================

const MONSTRE_PIQUANT_0 = [
  '....................',
  '..1..............1..',
  '..11............11..',
  '...11..........11...',
  '....111111111111....',
  '...11222222222211...',
  '..1122222222222211..',
  '..1220332222033211..',  // yeux avec reflet
  '..1220332222033211..',
  '..1222222002222211..',
  '..1222222002222211..',
  '..1122222222222211..',
  '...11222222222211...',
  '....1122222222211...',
  '.....11.11.11.11....',
  '.....1..1..1..1.....',
  '....................',
  '....................',
];

const MONSTRE_PIQUANT_1 = [
  '....................',
  '...1............1...',
  '...11..........11...',
  '....11........11....',
  '....111111111111....',
  '...11222222222211...',
  '..1122222222222211..',
  '..1220332222033211..',
  '..1220332222033211..',
  '..1222222002222211..',
  '..1222222002222211..',
  '..1122222222222211..',
  '...11222222222211...',
  '....1122222222211...',
  '......11.11.11......',
  '......1..1..1.......',
  '....................',
  '....................',
];

const MONSTRE_VOLANT_0 = [
  '....................',
  '....................',
  '..11............11..',
  '.1111..........1111.',
  '.111111......111111.',
  '..1111122222211111..',
  '...11222222222211...',
  '....1203320023211...',  // yeux avec reflet
  '....1203320023211...',
  '.....12222222211....',
  '......12222221......',
  '.......111111.......',
  '........1111........',
  '.........11.........',
  '....................',
  '....................',
  '....................',
  '....................',
];

const MONSTRE_VOLANT_1 = [
  '....................',
  '....................',
  '....................',
  '..11............11..',
  '.1111..........1111.',
  '.111111......111111.',
  '..1111122222211111..',
  '...11222222222211...',
  '....1203320023211...',
  '....1203320023211...',
  '.....12222222211....',
  '......12222221......',
  '.......111111.......',
  '........1111........',
  '.........11.........',
  '....................',
  '....................',
  '....................',
];

// ============================================================================
// Export
// ============================================================================

export const SPRITES_MISTRAL = {
  chaton: {
    nom: 'Chaton (palier 1) — tête géante, corps minuscule',
    poses: {
      assis: CHATON_ASSIS,
      marche: [0, 1, 2, 3].map((f) => genereMarche(CHATON_ASSIS, f)),
      saut: genereSaut(CHATON_ASSIS),
      chute: genereChute(CHATON_ASSIS),
    },
  },
  chat: {
    nom: 'Chat (palier 2) — proportions équilibrées',
    poses: {
      assis: CHAT_ASSIS,
      marche: [0, 1, 2, 3].map((f) => genereMarche(CHAT_ASSIS, f)),
      saut: genereSaut(CHAT_ASSIS),
      chute: genereChute(CHAT_ASSIS),
    },
  },
  gros: {
    nom: 'Gros Chat (palier 3) — ventre débordant, pattes courtes',
    poses: {
      assis: GROS_ASSIS,
      marche: [0, 1, 2, 3].map((f) => genereMarche(GROS_ASSIS, f)),
      saut: genereSaut(GROS_ASSIS),
      chute: genereChute(GROS_ASSIS),
    },
  },
  monstre_piquant: {
    nom: 'Monstre à pics',
    poses: { marche: [MONSTRE_PIQUANT_0, MONSTRE_PIQUANT_1] },
  },
  monstre_volant: {
    nom: 'Monstre volant',
    poses: { marche: [MONSTRE_VOLANT_0, MONSTRE_VOLANT_1] },
  },
};

// Validation
export function validerSprites() {
  const erreurs = [];

  function validerGrille(g, label) {
    if (!Array.isArray(g)) { erreurs.push(`${label}: pas un tableau`); return; }
    if (g.length > 0 && Array.isArray(g[0])) {
      for (let i = 0; i < g.length; i++) validerGrille(g[i], `${label}[${i}]`);
      return;
    }
    if (g.length !== HAUTEUR_SPRITE) {
      erreurs.push(`${label}: ${g.length} lignes au lieu de ${HAUTEUR_SPRITE}`);
    }
    for (let y = 0; y < g.length; y++) {
      if (typeof g[y] !== 'string') { erreurs.push(`${label} ligne ${y}: pas une chaîne`); continue; }
      if (g[y].length !== LARGEUR_SPRITE) {
        erreurs.push(`${label} ligne ${y}: ${g[y].length} colonnes au lieu de ${LARGEUR_SPRITE} — "${g[y]}"`);
      }
      for (const c of g[y]) {
        if (!['.', '0', '1', '2', '3'].includes(c)) {
          erreurs.push(`${label} ligne ${y}: caractère invalide '${c}'`);
        }
      }
    }
  }

  for (const [nomPalier, palier] of Object.entries(SPRITES_MISTRAL)) {
    for (const [nomPose, pose] of Object.entries(palier.poses)) {
      validerGrille(pose, `${nomPalier}.${nomPose}`);
    }
  }
  return erreurs;
}
