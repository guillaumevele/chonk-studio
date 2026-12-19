// Générateur et validateur de niveaux pour « Radio retour ».
// Format : grille de 15 lignes, caractères . # = @ R V S B ~ (voir LEGENDE).

import {
  TUILE,
  PHYSIQUE,
  PORTEE_SAUT,
  PORTEE_REBOND,
  DIMENSIONS_NIVEAU,
} from './game-data.js';

// --- Générateur ------------------------------------------------------------

const LARGEURS_PAR_DIFFICULTE = { 1: 70, 2: 90, 3: 110 };
const COLLECTIBLES_PAR_DIFFICULTE = { 1: 2, 2: 3, 3: 4 };

// Graine déterministe à partir d'une chaîne (pour des niveaux reproductibles)
function seedDepuis(chaine) {
  let s = 0;
  for (const c of chaine) s = (s * 31 + c.charCodeAt(0)) & 0xffff;
  return s;
}
function multRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

/**
 * Génère un niveau jouable et valide par construction.
 * Stratégie : on part du sol, puis on ajoute des plateformes chacune
 * à portée de saut d'une plateforme déjà placée. Les collectibles et
 * la radio sont posés sur des plateformes accessibles.
 */
export function creerNiveau(description, difficulte = 1) {
  const d = Math.max(1, Math.min(3, Math.round(difficulte)));
  const largeur = LARGEURS_PAR_DIFFICULTE[d];
  const nbCollectibles = COLLECTIBLES_PAR_DIFFICULTE[d];
  const lignes = DIMENSIONS_NIVEAU.lignes;
  const rand = multRandom(seedDepuis(description + difficulte));

  const g = Array.from({ length: lignes }, () => Array(largeur).fill('.'));
  const ligneSol = 13;

  // 1. Sol continu avec des trous franchissables (largeur <= 4 cases)
  const nbTrous = d;
  const positionsTrous = [];
  for (let i = 0; i < nbTrous; i++) {
    const centre = Math.floor((largeur / (nbTrous + 1)) * (i + 1) + (rand() * 8 - 4));
    const demiTaille = d === 1 ? 1 : d === 2 ? 2 : 2; // trou de 2 à 4 cases
    positionsTrous.push({ debut: Math.max(5, centre - demiTaille), fin: Math.min(largeur - 6, centre + demiTaille) });
  }
  for (let x = 0; x < largeur; x++) {
    const dansTrou = positionsTrous.some((t) => x >= t.debut && x <= t.fin);
    if (!dansTrou) g[ligneSol][x] = '#';
  }

  // 2. Départ à gauche sur le sol
  const departX = 3;
  g[ligneSol - 1][departX] = '@';

  // 3. Plateformes construites par accessibilité guarantee
  // On maintient une liste de « points d'ancrage » accessibles (case x, case y du sol)
  const ancrages = [{ x: departX, y: ligneSol }]; // le sol de départ
  // Ajouter des ancrages sur le sol de part et d'autre des trous
  for (let x = 0; x < largeur; x += 4) {
    if (g[ligneSol][x] === '#') ancrages.push({ x, y: ligneSol });
  }

  const plateformes = []; // {x0, x1, y}

  // Plateformes basses (1 à 3 cases au-dessus du sol)
  const nbPlateformesBasses = 3 + d * 2;
  for (let i = 0; i < nbPlateformesBasses; i++) {
    // Choisir un ancrage au hasard
    const ancrage = ancrages[Math.floor(rand() * ancrages.length)];
    const porteeX = PORTEE_SAUT.distanceCases; // ~5 cases
    const porteeY = Math.max(1, PORTEE_SAUT.hauteurCases - 1); // ~3 cases (marge de sécurité)

    const dirX = rand() < 0.5 ? -1 : 1;
    const distX = 2 + Math.floor(rand() * (porteeX - 2));
    const montéeY = 1 + Math.floor(rand() * porteeY);

    const px = Math.max(2, Math.min(largeur - 8, ancrage.x + dirX * distX));
    const py = Math.max(2, ancrage.y - montéeY);
    const longueur = 3 + Math.floor(rand() * 4);

    // Vérifier que la plateforme ne chevauche pas l'existant
    let ok = true;
    for (let x = px; x < px + longueur; x++) {
      if (x >= largeur - 1) { ok = false; break; }
      if (g[py][x] !== '.') { ok = false; break; }
    }
    if (!ok) continue;

    for (let x = px; x < px + longueur; x++) g[py][x] = '=';
    plateformes.push({ x0: px, x1: px + longueur - 1, y: py });
    // La nouvelle plateforme devient un ancrage
    ancrages.push({ x: px + Math.floor(longueur / 2), y: py });
  }

  // Plateformes hautes (accessibles depuis les plateformes basses)
  const nbHautes = d;
  for (let i = 0; i < nbHautes; i++) {
    if (plateformes.length === 0) break;
    const base = plateformes[Math.floor(rand() * plateformes.length)];
    const porteeY = Math.max(1, PORTEE_SAUT.hauteurCases - 1);
    const montéeY = 1 + Math.floor(rand() * porteeY);
    const py = Math.max(2, base.y - montéeY);
    const px = Math.max(2, Math.min(largeur - 6, base.x0 + Math.floor(rand() * 3) - 1));
    const longueur = 3 + Math.floor(rand() * 3);

    let ok = true;
    for (let x = px; x < px + longueur; x++) {
      if (x >= largeur - 1 || g[py][x] !== '.') { ok = false; break; }
    }
    if (!ok) continue;

    for (let x = px; x < px + longueur; x++) g[py][x] = '=';
    plateformes.push({ x0: px, x1: px + longueur - 1, y: py });
    ancrages.push({ x: px + Math.floor(longueur / 2), y: py });
  }

  // 4. Bols rebondissants (difficulté >= 2), placés sur le sol
  if (d >= 2) {
    const nbBols = d - 1;
    for (let i = 0; i < nbBols; i++) {
      const bx = 10 + Math.floor(rand() * (largeur - 20));
      if (g[ligneSol][bx] === '#' && g[ligneSol - 1][bx] === '.') {
        g[ligneSol - 1][bx] = 'B';
      }
    }
  }

  // 5. Cartouches sur des plateformes accessibles
  const positionsCollectibles = [];
  // Sur les plateformes
  for (const p of plateformes) {
    for (let x = p.x0; x <= p.x1; x++) {
      if (g[p.y - 1] && g[p.y - 1][x] === '.') {
        positionsCollectibles.push({ x, y: p.y - 1 });
      }
    }
  }
  // Sur le sol (hors trous)
  for (let x = 5; x < largeur - 5; x++) {
    if (g[ligneSol][x] === '#' && g[ligneSol - 1][x] === '.') {
      positionsCollectibles.push({ x, y: ligneSol - 1 });
    }
  }

  // Mélange déterministe
  for (let i = positionsCollectibles.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [positionsCollectibles[i], positionsCollectibles[j]] = [positionsCollectibles[j], positionsCollectibles[i]];
  }

  const typesCollectibles = ['V', 'S'];
  let places = 0;
  for (const pos of positionsCollectibles) {
    if (places >= nbCollectibles) break;
    if (Math.abs(pos.x - departX) < 4 && pos.y >= ligneSol - 2) continue; // pas trop près du départ
    if (g[pos.y][pos.x] !== '.') continue;
    g[pos.y][pos.x] = typesCollectibles[places % 2];
    places++;
  }

  // 6. Radio à droite, sur une plateforme accessible ou au sol
  const radioX = largeur - 4;
  let radioY = ligneSol - 1; // par défaut sur le sol

  // Chercher une plateforme dont la portée horizontale inclut radioX
  const plateformesDroite = plateformes
    .filter((p) => p.x0 <= radioX && p.x1 >= radioX)
    .sort((a, b) => a.y - b.y);
  if (plateformesDroite.length > 0) {
    const p = plateformesDroite[0];
    const candidateY = p.y - 1;
    if (g[candidateY] && g[candidateY][radioX] === '.') {
      radioY = candidateY;
    }
  }

  // Si le sol à radioX a un trou, combler pour assurer un appui
  if (g[ligneSol][radioX] !== '#') {
    for (let x = radioX - 2; x <= radioX + 1; x++) {
      if (x >= 0 && x < largeur && g[ligneSol][x] === '.') g[ligneSol][x] = '#';
    }
    // Si on était sur une plateforme, vérifier qu'elle tient toujours
    if (radioY !== ligneSol - 1) {
      const toujoursLa = plateformesDroite.length > 0 && g[radioY] && g[radioY][radioX] === '.';
      if (!toujoursLa) radioY = ligneSol - 1;
    }
  }

  // Dernière vérification : la case cible doit être libre
  if (g[radioY][radioX] !== '.') {
    radioY = ligneSol - 1;
    // Si même le sol est occupé, trouver une case libre au-dessus
    while (radioY > 0 && g[radioY][radioX] !== '.') radioY--;
  }
  g[radioY][radioX] = 'R';

  const grille = g.map((ligne) => ligne.join(''));
  return { grille, largeur, hauteur: lignes, difficulte: d, description };
}

// --- Validateur ------------------------------------------------------------

function analyserGrille(grille) {
  const sols = [];
  const objets = [];
  let depart = null;
  let radio = null;

  for (let y = 0; y < grille.length; y++) {
    const ligne = grille[y];
    for (let x = 0; x < ligne.length; x++) {
      const c = ligne[x];
      const px = x * TUILE + TUILE / 2;
      const py = (y + 1) * TUILE;
      if (c === '@') depart = { x: px, y: py, caseX: x, caseY: y };
      else if (c === 'R') radio = { x: px, y: py, caseX: x, caseY: y };
      else if (c === 'V' || c === 'S') objets.push({ x: px, y: py, caseX: x, caseY: y, type: c });
      else if ('#=B~'.includes(c)) {
        let x0 = x;
        while (x + 1 < ligne.length && ligne[x + 1] === c) x++;
        sols.push({
          a: x0 * TUILE,
          b: (x + 1) * TUILE,
          y: y * TUILE,
          c,
          caseY: y,
          caseX0: x0,
          caseX1: x,
        });
      }
    }
  }
  return { sols, objets, depart, radio };
}

function surSol(sols, px, py) {
  for (const s of sols) {
    if (s.c === '~') continue;
    if (px >= s.a - 6 && px <= s.b + 6 && Math.abs(py - s.y) < 1) return s;
  }
  return null;
}

/**
 * Calcule si on peut sauter d'un segment source à un segment cible.
 * Utilise les distances bord-à-bord (pas centre-à-centre).
 */
function sautPossible(source, cible) {
  // Distance horizontale entre les bords les plus proches
  let dx;
  if (cible.b < source.a) dx = source.a - cible.b;
  else if (cible.a > source.b) dx = cible.a - source.b;
  else dx = 0; // chevauchement horizontal

  // Différence de hauteur (positive = cible plus haut)
  const dy = source.y - cible.y;

  // Portée selon le type de segment source
  const porteeX = source.c === 'B' ? PORTEE_REBOND.distancePx : PORTEE_SAUT.distancePx;
  const porteeY = source.c === 'B' ? PORTEE_REBOND.hauteurPx : PORTEE_SAUT.hauteurPx;

  // Marge de sécurité de 8px (demi-case) pour le départ/arrivée
  const marge = 8;

  // On peut sauter vers le haut jusqu'à porteeY, et vers le bas à n'importe quelle hauteur
  if (dy > porteeY + marge) return false; // trop haut
  if (dx > porteeX + marge) return false; // trop loin horizontalement

  return true;
}

export function validerNiveau(grille) {
  const erreurs = [];
  const avertissements = [];
  const { sols, objets, depart, radio } = analyserGrille(grille);

  // 1. Éléments obligatoires
  if (!depart) erreurs.push('Pas de point de départ (@) dans la grille.');
  if (!radio) erreurs.push('Pas de radio (R) dans la grille.');
  if (objets.length === 0) avertissements.push('Aucune cartouche (V/S) à collecter.');
  if (erreurs.length > 0) return { valide: false, erreurs, avertissements, details: {} };

  // 2. Départ sur un sol
  const solDepart = surSol(sols, depart.x, depart.y);
  if (!solDepart) {
    erreurs.push(`Le départ (@ en case ${depart.caseX},${depart.caseY}) n'est pas au-dessus d'un sol.`);
    return { valide: false, erreurs, avertissements, details: {} };
  }

  // 3. BFS d'accessibilité sur les segments de sol
  const accessibles = new Set([solDepart]);
  const file = [solDepart];

  while (file.length > 0) {
    const courant = file.shift();
    for (const cible of sols) {
      if (accessibles.has(cible)) continue;
      if (cible.c === '~') continue; // pont : nécessite toutes les cartouches, on l'ignore pour le BFS de base
      if (sautPossible(courant, cible)) {
        accessibles.add(cible);
        file.push(cible);
      }
    }
  }

  // 4. Chaque cartouche doit être au-dessus d'un segment accessible
  for (const obj of objets) {
    const solObj = surSol(sols, obj.x, obj.y);
    if (!solObj) {
      erreurs.push(`Cartouche ${obj.type} en case ${obj.caseX},${obj.caseY} : pas de sol en dessous.`);
    } else if (!accessibles.has(solObj)) {
      erreurs.push(`Cartouche ${obj.type} en case ${obj.caseX},${obj.caseY} : plateforme inaccessible.`);
    }
  }

  // 5. La radio doit être accessible
  const solRadio = surSol(sols, radio.x, radio.y);
  if (!solRadio) {
    erreurs.push(`La radio (R en case ${radio.caseX},${radio.caseY}) n'est pas au-dessus d'un sol.`);
  } else if (!accessibles.has(solRadio)) {
    erreurs.push(`Radio en case ${radio.caseX},${radio.caseY} : plateforme inaccessible.`);
  }

  // 6. Trous dans les lignes de sol (#) : largeur franchissable ?
  for (let y = 0; y < grille.length; y++) {
    const ligne = grille[y];
    if (!ligne.includes('#')) continue; // ne pas traiter les lignes sans sol
    let trouDebut = -1;
    for (let x = 0; x <= ligne.length; x++) {
      const c = x < ligne.length ? ligne[x] : '#';
      const estSol = c === '#' || c === 'B';
      if (!estSol && c === '.' && trouDebut === -1) {
        trouDebut = x;
      } else if (estSol && trouDebut !== -1) {
        const nbCases = x - trouDebut;
        const largeurPx = nbCases * TUILE;
        if (largeurPx > PORTEE_SAUT.distancePx) {
          erreurs.push(`Trou de ${nbCases} cases (ligne ${y}, cols ${trouDebut}-${x - 1}) trop large : ${largeurPx}px > ${Math.round(PORTEE_SAUT.distancePx)}px.`);
        } else if (largeurPx > PORTEE_SAUT.distancePx * 0.85) {
          avertissements.push(`Trou de ${nbCases} cases (ligne ${y}) proche de la limite de saut.`);
        }
        trouDebut = -1;
      }
    }
  }

  // 7. Bols avec plafond immédiat au-dessus
  for (const s of sols) {
    if (s.c !== 'B') continue;
    const auDessus = grille[s.caseY - 1]?.[s.caseX0];
    if (auDessus === '#' || auDessus === '=') {
      erreurs.push(`Bol (B) en case ${s.caseX0},${s.caseY} : plafond juste au-dessus, rebond bloqué.`);
    }
  }

  return {
    valide: erreurs.length === 0,
    erreurs,
    avertissements,
    details: {
      depart: { caseX: depart.caseX, caseY: depart.caseY },
      radio: { caseX: radio.caseX, caseY: radio.caseY },
      nbCollectibles: objets.length,
      nbSegmentsSol: sols.length,
      nbSegmentsAccessibles: accessibles.size,
      porteeSaut: PORTEE_SAUT,
      porteeRebond: PORTEE_REBOND,
    },
  };
}
