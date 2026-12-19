// Animation d'évolution v2 — utilise les sprites Mistral dessinés à la main.
// Phases par transition (12 frames) :
//   0-1  : idle (sprite du palier actuel)
//   2-3  : anticipation (écrasement progressif du sprite)
//   4-5  : particules de blocs Mistral (explosion de carrés colorés, PAS d'écran blanc)
//   6-7  : révélation (sprite du nouveau palier apparaît progressivement)
//   8-9  : rebond (overshoot puis retour)
//   10-11: idle (nouveau palier settled)

import { SPRITES_MISTRAL, PALETTE_MISTRAL_SPRITES } from './sprites-ember.js';

const LARGEUR = 20;
const HAUTEUR = 18;

/**
 * Écrase une grille verticalement (anticipation).
 */
function ecraser(grille, facteur) {
  // facteur 0 = normal, 0.3 = écrasé à 70%
  const h = grille.length;
  const nouvelleH = Math.max(1, Math.round(h * (1 - facteur)));
  const resultat = [];
  for (let y = 0; y < nouvelleH; y++) {
    const srcY = Math.floor(y / (1 - facteur));
    resultat.push(grille[Math.min(srcY, h - 1)]);
  }
  // Padder en bas pour garder 18 lignes
  while (resultat.length < HAUTEUR) {
    resultat.push('.'.repeat(LARGEUR));
  }
  return resultat;
}

/**
 * Étire une grille verticalement (rebond overshoot).
 */
function etirer(grille, facteur) {
  const h = grille.length;
  const nouvelleH = Math.min(HAUTEUR, Math.round(h * (1 + facteur)));
  const resultat = [];
  for (let y = 0; y < nouvelleH; y++) {
    const srcY = Math.floor(y / (1 + facteur));
    resultat.push(grille[Math.min(srcY, h - 1)]);
  }
  while (resultat.length < HAUTEUR) {
    resultat.push('.'.repeat(LARGEUR));
  }
  return resultat.slice(0, HAUTEUR);
}

/**
 * Génère des particules de blocs Mistral pour l'éclat.
 * Retourne une grille avec des carrés colorés dispersés.
 */
function genererParticules(frame, intensite = 1) {
  const grille = Array.from({ length: HAUTEUR }, () => Array(LARGEUR).fill('.'));
  const couleurs = ['1', '2', '3']; // orange, doré, pâle — pas de blanc plein

  // Graine déterministe basée sur la frame
  let seed = frame * 7919 + 13;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };

  const nbParticules = Math.floor(20 * intensite);
  for (let i = 0; i < nbParticules; i++) {
    const cx = Math.floor(rand() * LARGEUR);
    const cy = Math.floor(rand() * HAUTEUR);
    const taille = 1 + Math.floor(rand() * 2); // blocs de 1-2 px
    const couleur = couleurs[Math.floor(rand() * couleurs.length)];

    for (let dy = 0; dy < taille; dy++) {
      for (let dx = 0; dx < taille; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        if (x >= 0 && x < LARGEUR && y >= 0 && y < HAUTEUR) {
          grille[y][x] = couleur;
        }
      }
    }
  }

  return grille.map((l) => l.join(''));
}

/**
 * Combine deux grilles (particules par-dessus sprite).
 */
function combiner(base, overlay) {
  const resultat = [];
  for (let y = 0; y < HAUTEUR; y++) {
    let ligne = '';
    for (let x = 0; x < LARGEUR; x++) {
      const o = overlay[y]?.[x] ?? '.';
      const b = base[y]?.[x] ?? '.';
      ligne += o !== '.' ? o : b;
    }
    resultat.push(ligne);
  }
  return resultat;
}

/**
 * Génère une transition d'évolution entre deux paliers.
 * @param {string} palierDepart - 'chaton', 'chat', ou 'gros'
 * @param {string} palierArrivee - 'chaton', 'chat', ou 'gros'
 * @param {number} nbFrames - nombre de frames (défaut 12)
 * @returns {{frames: string[][], delaisMs: number[], phases: string[]}}
 */
export function genererTransitionV2(palierDepart, palierArrivee, nbFrames = 12) {
  const spriteDepart = SPRITES_MISTRAL[palierDepart].poses.assis;
  const spriteArrivee = SPRITES_MISTRAL[palierArrivee].poses.assis;

  const frames = [];
  const delaisMs = [];
  const phases = [];

  const total = Math.max(10, Math.min(16, nbFrames));

  for (let i = 0; i < total; i++) {
    const t = i / (total - 1);
    let frame;
    let delai = 80;
    let phase = '';

    if (t < 0.15) {
      // Idle départ
      frame = spriteDepart;
      phase = 'idle-depart';
      delai = 100;
    } else if (t < 0.35) {
      // Anticipation : écrasement progressif
      const p = (t - 0.15) / 0.2;
      frame = ecraser(spriteDepart, p * 0.35);
      phase = 'anticipation';
      delai = 70;
    } else if (t < 0.55) {
      // Particules de blocs (éclat)
      const p = (t - 0.35) / 0.2;
      const intensite = Math.sin(p * Math.PI); // monte puis descend
      const particules = genererParticules(i, intensite);
      // Fond : sprite départ très estompé (on garde quelques pixels)
      const fondEstompe = spriteDepart.map((l) =>
        l.split('').map((c) => (c === '.' || c === '0' ? c : '.')).join('')
      );
      frame = combiner(fondEstompe, particules);
      phase = 'particules';
      delai = 60;
    } else if (t < 0.75) {
      // Révélation : nouveau sprite avec particules résiduelles
      const p = (t - 0.55) / 0.2;
      const intensite = (1 - p) * 0.5;
      const particules = genererParticules(i + 100, intensite);
      frame = combiner(spriteArrivee, particules);
      phase = 'revelation';
      delai = 70;
    } else if (t < 0.9) {
      // Rebond : overshoot puis retour
      const p = (t - 0.75) / 0.15;
      const oscillation = Math.sin(p * Math.PI * 2) * (1 - p) * 0.15;
      if (oscillation > 0) {
        frame = etirer(spriteArrivee, oscillation);
      } else {
        frame = ecraser(spriteArrivee, -oscillation);
      }
      phase = 'rebond';
      delai = 80;
    } else {
      // Idle arrivée
      frame = spriteArrivee;
      phase = 'idle-arrivee';
      delai = 120;
    }

    frames.push(frame);
    delaisMs.push(delai);
    phases.push(phase);
  }

  return { frames, delaisMs, phases };
}

/**
 * Génère l'évolution complète chaton → chat → gros.
 * @returns {{frames: string[][], delaisMs: number[], phases: string[], timeline: object}}
 */
export function genererEvolutionComplete() {
  const t1 = genererTransitionV2('chaton', 'chat', 12);
  const t2 = genererTransitionV2('chat', 'gros', 12);

  const toutesFrames = [...t1.frames, ...t2.frames];
  const tousDelais = [...t1.delaisMs, ...t2.delaisMs];
  const toutesPhases = [
    ...t1.phases.map((p) => `chaton-chat:${p}`),
    ...t2.phases.map((p) => `chat-gros:${p}`),
  ];

  const timeline = {
    nom: 'evolution-ember-v2',
    palette: PALETTE_MISTRAL_SPRITES,
    frameLargeur: LARGEUR,
    frameHauteur: HAUTEUR,
    nbFrames: toutesFrames.length,
    dureeTotaleMs: tousDelais.reduce((a, b) => a + b, 0),
    transitions: [
      { de: 'chaton', vers: 'chat', frames: t1.frames.length, debut: 0 },
      { de: 'chat', vers: 'gros', frames: t2.frames.length, debut: t1.frames.length },
    ],
    frames: toutesFrames.map((f, i) => ({
      index: i,
      phase: toutesPhases[i],
      dureeMs: tousDelais[i],
      pixels: f,
    })),
  };

  return {
    frames: toutesFrames,
    delaisMs: tousDelais,
    phases: toutesPhases,
    palette: PALETTE_MISTRAL_SPRITES,
    timeline,
  };
}
