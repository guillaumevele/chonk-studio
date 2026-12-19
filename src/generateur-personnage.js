// Générateur procédural de personnages en pixel art, dans la direction
// artistique du jeu « Radio retour » : grille 24×18, palette 4 couleurs,
// contour sombre (index 0), corps (1), highlights (2), crème (3).

import { portrait } from './portrait.js';
import { PALETTES } from './game-data.js';

const LARGEUR = 24;
const HAUTEUR = 18;

// --- Motifs de base -------------------------------------------------------
// Chaque motif est une grille 24×18. On part d'une silhouette puis on
// applique des modificateurs selon les mots-clés de la description.

function grilleVide() {
  return Array.from({ length: HAUTEUR }, () => Array(LARGEUR).fill('.'));
}

function dessinerRect(g, x0, y0, x1, y1, c) {
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++)
      if (y >= 0 && y < HAUTEUR && x >= 0 && x < LARGEUR) g[y][x] = c;
}

function dessinerPixel(g, x, y, c) {
  if (y >= 0 && y < HAUTEUR && x >= 0 && x < LARGEUR) g[y][x] = c;
}

// Silhouette de base « chat » : corps rond, oreilles, queue.
// Inspirée des proportions de Chonk (gros corps, petites oreilles, grosse queue).
function silhouetteChat(g, { corpulent = 1, queue = true, oreilles = true } = {}) {
  const cx = 12; // centre horizontal
  const bas = HAUTEUR - 1;

  // Corps : ellipse remplie
  const rx = 8 + corpulent * 2;
  const ry = 6 + corpulent;
  const cy = bas - ry;
  for (let y = 0; y < HAUTEUR; y++) {
    for (let x = 0; x < LARGEUR; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) {
        // Contour si sur le bord
        const dx2 = (x - cx) / (rx - 1);
        const dy2 = (y - cy) / (ry - 1);
        g[y][x] = dx2 * dx2 + dy2 * dy2 <= 1 ? '1' : '0';
      }
    }
  }

  // Ventre crème
  for (let y = cy; y < bas; y++) {
    for (let x = cx - 3; x <= cx + 3; x++) {
      const dx = (x - cx) / 4;
      const dy = (y - (cy + 2)) / (ry - 2);
      if (dx * dx + dy * dy <= 1 && g[y][x] === '1') g[y][x] = '3';
    }
  }

  // Oreilles
  if (oreilles) {
    const oy = cy - ry + 1;
    // Oreille gauche
    dessinerPixel(g, cx - 5, oy, '0');
    dessinerPixel(g, cx - 6, oy + 1, '0');
    dessinerPixel(g, cx - 5, oy + 1, '1');
    dessinerPixel(g, cx - 4, oy + 1, '0');
    dessinerPixel(g, cx - 5, oy + 2, '0');
    dessinerPixel(g, cx - 4, oy + 2, '1');
    dessinerPixel(g, cx - 3, oy + 2, '0');
    // Oreille droite
    dessinerPixel(g, cx + 5, oy, '0');
    dessinerPixel(g, cx + 6, oy + 1, '0');
    dessinerPixel(g, cx + 5, oy + 1, '1');
    dessinerPixel(g, cx + 4, oy + 1, '0');
    dessinerPixel(g, cx + 5, oy + 2, '0');
    dessinerPixel(g, cx + 4, oy + 2, '1');
    dessinerPixel(g, cx + 3, oy + 2, '0');
  }

  // Yeux
  const ey = cy - 2;
  dessinerPixel(g, cx - 3, ey, '0');
  dessinerPixel(g, cx - 2, ey, '0');
  dessinerPixel(g, cx + 2, ey, '0');
  dessinerPixel(g, cx + 3, ey, '0');
  dessinerPixel(g, cx - 3, ey + 1, '2');
  dessinerPixel(g, cx + 3, ey + 1, '2');

  // Museau
  dessinerPixel(g, cx, ey + 2, '3');
  dessinerPixel(g, cx - 1, ey + 3, '0');
  dessinerPixel(g, cx, ey + 3, '3');
  dessinerPixel(g, cx + 1, ey + 3, '0');

  // Pattes
  dessinerRect(g, cx - 5, bas - 1, cx - 3, bas, '0');
  dessinerRect(g, cx + 3, bas - 1, cx + 5, bas, '0');

  // Queue
  if (queue) {
    const qx = cx + rx - 1;
    const qy = cy;
    dessinerPixel(g, qx, qy, '0');
    dessinerPixel(g, qx + 1, qy - 1, '0');
    dessinerPixel(g, qx + 2, qy - 2, '0');
    dessinerPixel(g, qx + 2, qy - 3, '1');
    dessinerPixel(g, qx + 1, qy - 3, '1');
    dessinerPixel(g, qx + 1, qy - 2, '1');
    dessinerPixel(g, qx, qy - 1, '1');
  }
}

// Silhouette « monstre » : corps massif, cornes, yeux larges, dents.
function silhouetteMonstre(g, { cornes = true, dents = true, yeux = 2 } = {}) {
  const cx = 12;
  const bas = HAUTEUR - 1;

  // Corps trapu
  const rx = 9;
  const ry = 7;
  const cy = bas - ry;
  for (let y = 0; y < HAUTEUR; y++) {
    for (let x = 0; x < LARGEUR; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) {
        const dx2 = (x - cx) / (rx - 1);
        const dy2 = (y - cy) / (ry - 1);
        g[y][x] = dx2 * dx2 + dy2 * dy2 <= 1 ? '1' : '0';
      }
    }
  }

  // Cornes
  if (cornes) {
    const oy = cy - ry;
    for (const sida of [-1, 1]) {
      const bx = cx + sida * 6;
      dessinerPixel(g, bx, oy, '0');
      dessinerPixel(g, bx + sida, oy - 1, '0');
      dessinerPixel(g, bx + sida, oy - 2, '2');
      dessinerPixel(g, bx + sida * 2, oy - 3, '2');
      dessinerPixel(g, bx + sida * 2, oy - 4, '0');
    }
  }

  // Yeux (grands et méchants)
  const ey = cy - 2;
  for (const sida of [-1, 1]) {
    const ex = cx + sida * 4;
    dessinerRect(g, ex - 1, ey, ex + 1, ey + 1, '0');
    dessinerPixel(g, ex, ey, '2');
    dessinerPixel(g, ex, ey + 1, '3');
  }

  // Gueule avec dents
  const my = cy + 2;
  dessinerRect(g, cx - 4, my, cx + 4, my + 2, '0');
  dessinerRect(g, cx - 3, my + 1, cx + 3, my + 1, '3');
  if (dents) {
    for (let i = -3; i <= 3; i += 2) {
      dessinerPixel(g, cx + i, my, '3');
      dessinerPixel(g, cx + i, my + 2, '3');
    }
  }

  // Pattes larges
  dessinerRect(g, cx - 7, bas - 1, cx - 4, bas, '0');
  dessinerRect(g, cx + 4, bas - 1, cx + 7, bas, '0');

  // Pics sur le dos
  for (let i = -2; i <= 2; i++) {
    dessinerPixel(g, cx + i * 3, cy - ry + 1, '2');
    dessinerPixel(g, cx + i * 3, cy - ry, '0');
  }
}

// Silhouette « allié » : petit robot ou créature amie, antenne, écran.
function silhouetteAllie(g, { antenne = true } = {}) {
  const cx = 12;
  const bas = HAUTEUR - 1;

  // Corps carré arrondi
  const rx = 6;
  const ry = 6;
  const cy = bas - ry;
  for (let y = 0; y < HAUTEUR; y++) {
    for (let x = 0; x < LARGEUR; x++) {
      const dx = Math.abs(x - cx);
      const dy = Math.abs(y - cy);
      if (dx <= rx && dy <= ry) {
        const bord = dx === rx || dy === ry;
        g[y][x] = bord ? '0' : '1';
      }
    }
  }

  // Écran visage
  dessinerRect(g, cx - 4, cy - 3, cx + 4, cy + 1, '0');
  dessinerRect(g, cx - 3, cy - 2, cx + 3, cy, '2');
  // Yeux sur l'écran
  dessinerPixel(g, cx - 2, cy - 1, '0');
  dessinerPixel(g, cx + 2, cy - 1, '0');
  // Sourire
  dessinerPixel(g, cx - 1, cy + 1, '0');
  dessinerPixel(g, cx, cy + 2, '0');
  dessinerPixel(g, cx + 1, cy + 1, '0');

  // Antenne
  if (antenne) {
    dessinerPixel(g, cx, cy - ry - 1, '0');
    dessinerPixel(g, cx, cy - ry - 2, '0');
    dessinerPixel(g, cx, cy - ry - 3, '2');
    dessinerPixel(g, cx - 1, cy - ry - 3, '3');
    dessinerPixel(g, cx + 1, cy - ry - 3, '3');
  }

  // Bras
  dessinerRect(g, cx - rx - 2, cy - 1, cx - rx - 1, cy + 2, '0');
  dessinerRect(g, cx + rx + 1, cy - 1, cx + rx + 2, cy + 2, '0');
  dessinerPixel(g, cx - rx - 2, cy + 3, '2');
  dessinerPixel(g, cx + rx + 2, cy + 3, '2');

  // Pattes
  dessinerRect(g, cx - 4, bas - 1, cx - 2, bas, '0');
  dessinerRect(g, cx + 2, bas - 1, cx + 4, bas, '0');

  // Petit cœur sur le ventre (allié)
  dessinerPixel(g, cx, cy + 3, '3');
  dessinerPixel(g, cx - 1, cy + 4, '3');
  dessinerPixel(g, cx + 1, cy + 4, '3');
  dessinerPixel(g, cx, cy + 5, '3');
}

// --- Analyse de la description --------------------------------------------

function detecterType(description) {
  const d = description.toLowerCase();
  if (/monstre|ennemi|méchant|boss|creature|corne|dents|griffe/.test(d)) return 'monstre';
  if (/allié|ami|robot|assistant|compagne|compagon|guide|petit robot/.test(d)) return 'allie';
  if (/chaton|petit chat|bebe|jeune/.test(d)) return 'chaton';
  if (/chonk|gros chat|énorme|imposant|massif/.test(d)) return 'chonk';
  if (/chat|félin|minet|matou/.test(d)) return 'chat';
  return 'chat'; // défaut
}

function detecterOptions(description, type) {
  const d = description.toLowerCase();
  const opts = {};
  if (/sans queue/.test(d)) opts.queue = false;
  if (/sans oreilles/.test(d)) opts.oreilles = false;
  if (/corne/.test(d)) opts.cornes = true;
  if (/dent/.test(d)) opts.dents = true;
  if (/antenne/.test(d)) opts.antenne = true;
  if (/volant|aile/.test(d)) opts.ailes = true;
  if (/gros|énorme|massif|corpulent|round/.test(d)) opts.corpulent = 2;
  if (/petit|minuscule|chaton/.test(d)) opts.corpulent = 0;
  return opts;
}

// --- Génération ------------------------------------------------------------

/**
 * Génère un personnage en pixel art à partir d'une description textuelle.
 * @param {string} description - description libre du personnage souhaité
 * @param {string} paletteKey - 'chonk' ou 'echo'
 * @returns {{pixels: string[], palette: string[], largeur: number, hauteur: number, type: string}}
 */
export function creerPersonnage(description, paletteKey, nom) {
  if (nom) {
    const result = portrait(nom, description);
    const theme = PALETTES[paletteKey];
    return theme ? { ...result, palette: [...theme.couleurs], paletteNom: theme.nom } : result;
  }
  const palette = PALETTES[paletteKey] ?? PALETTES.chonk;
  const type = detecterType(description);
  const opts = detecterOptions(description, type);
  const g = grilleVide();

  switch (type) {
    case 'monstre':
      silhouetteMonstre(g, opts);
      break;
    case 'allie':
      silhouetteAllie(g, opts);
      break;
    case 'chaton':
      silhouetteChat(g, { corpulent: 0, ...opts });
      break;
    case 'chonk':
      silhouetteChat(g, { corpulent: 2, ...opts });
      break;
    default:
      silhouetteChat(g, { corpulent: 1, ...opts });
  }

  // Ailes si demandées (par-dessus tout)
  if (opts.ailes) {
    for (const sida of [-1, 1]) {
      const bx = 12 + sida * 10;
      for (let i = 0; i < 5; i++) {
        dessinerPixel(g, bx + sida * i, 6 + i, '0');
        dessinerPixel(g, bx + sida * i, 7 + i, '2');
        dessinerPixel(g, bx + sida * (i + 1), 6 + i, '0');
      }
    }
  }

  const pixels = g.map((ligne) => ligne.join(''));
  return {
    pixels,
    palette: palette.couleurs,
    paletteNom: palette.nom,
    largeur: LARGEUR,
    hauteur: HAUTEUR,
    type,
    description,
  };
}
