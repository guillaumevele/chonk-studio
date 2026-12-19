// Générateur d'animation d'évolution : chaton → jeune → Chonk.
// Pour chaque transition : anticipation (écrasement), éclat (flash), rebond (overshoot).
// Produit : frames RGBA, planche PNG, APNG animé, timeline JSON.

import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { creerPersonnage } from './generateur-personnage.js';
import { rendreSprite, encoderPNG, hexVersRgb } from './png.js';
import { encoderAPNG, assemblerPlanche } from './apng.js';

/**
 * Applique une transformation géométrique à une grille de pixels.
 * @param {string[]} pixels - grille source
 * @param {object} opts - { echelleX, echelleY, decalageY, écrasement }
 * @returns {string[]} nouvelle grille
 */
function transformerGrille(pixels, { echelleX = 1, echelleY = 1, decalageY = 0, écrasement = 0 } = {}) {
  const h = pixels.length;
  const w = Math.max(...pixels.map((l) => l.length));
  const nouvelleH = Math.max(1, Math.round(h * echelleY * (1 - écrasement)));
  const nouvelleW = Math.max(1, Math.round(w * echelleX * (1 + écrasement * 0.5)));

  const resultat = Array.from({ length: nouvelleH }, () => Array(nouvelleW).fill('.'));

  for (let y = 0; y < nouvelleH; y++) {
    for (let x = 0; x < nouvelleW; x++) {
      // Mapping inverse : quelle case source correspond ?
      const srcX = Math.floor(x / echelleX / (1 + écrasement * 0.5));
      const srcY = Math.floor(y / echelleY / (1 - écrasement)) + decalageY;
      if (srcY >= 0 && srcY < h && srcX >= 0 && srcX < w) {
        const c = pixels[srcY][srcX];
        if (c && c !== '.') resultat[y][x] = c;
      }
    }
  }
  return resultat.map((l) => l.join(''));
}

/**
 * Applique un effet de flash (remplace toutes les couleurs par une couleur claire).
 */
function appliquerFlash(pixels, intensite = 1) {
  if (intensite <= 0) return pixels;
  return pixels.map((ligne) =>
    ligne
      .split('')
      .map((c) => {
        if (c === '.') return c;
        // Flash : tout devient la couleur la plus claire (index 3) ou reste si intensite faible
        return intensite > 0.5 ? '3' : c;
      })
      .join('')
  );
}

/**
 * Génère les frames d'une transition d'évolution entre deux tailles.
 * @param {string[]} pixelsBase - grille de base (taille normale)
 * @param {number} echelleDebut - échelle de départ (ex: 0.5 pour chaton)
 * @param {number} echelleFin - échelle d'arrivée (ex: 1.0 pour Chonk)
 * @param {number} nbFrames - nombre de frames (min 8)
 * @returns {{frames: string[][], delaisMs: number[], phases: string[]}}
 */
function genererTransition(pixelsBase, echelleDebut, echelleFin, nbFrames = 10) {
  const frames = [];
  const delaisMs = [];
  const phases = [];

  const h = pixelsBase.length;
  const w = Math.max(...pixelsBase.map((l) => l.length));

  // Structure d'une transition (10 frames) :
  // 0-1: idle au départ (2 frames, 120ms chacun)
  // 2-3: anticipation — écrasement progressif (2 frames, 80ms)
  // 4: éclat — flash blanc (1 frame, 60ms)
  // 5-6: apparition à la nouvelle taille avec overshoot (2 frames, 80ms)
  // 7-8: rebond — oscillation qui se stabilise (2 frames, 100ms)
  // 9: idle à l'arrivée (1 frame, 150ms)

  const totalFrames = Math.max(8, nbFrames);

  for (let i = 0; i < totalFrames; i++) {
    const t = i / (totalFrames - 1); // 0 → 1
    let echelle, écrasement = 0, flash = 0, decalageY = 0, delai = 100, phase = '';

    if (t < 0.2) {
      // Phase 1 : idle au départ
      echelle = echelleDebut;
      phase = 'idle-depart';
      delai = 120;
    } else if (t < 0.4) {
      // Phase 2 : anticipation (écrasement)
      const p = (t - 0.2) / 0.2; // 0 → 1
      echelle = echelleDebut;
      écrasement = p * 0.3; // jusqu'à 30% d'écrasement
      phase = 'anticipation';
      delai = 80;
    } else if (t < 0.5) {
      // Phase 3 : éclat (flash)
      echelle = echelleDebut + (echelleFin - echelleDebut) * 0.3;
      flash = 1;
      phase = 'eclat';
      delai = 60;
    } else if (t < 0.7) {
      // Phase 4 : apparition avec overshoot
      const p = (t - 0.5) / 0.2; // 0 → 1
      // Overshoot : dépasse la cible puis revient
      const overshoot = Math.sin(p * Math.PI) * 0.15;
      echelle = echelleDebut + (echelleFin - echelleDebut) * (p + overshoot);
      phase = 'apparition';
      delai = 80;
    } else if (t < 0.9) {
      // Phase 5 : rebond (oscillation amortie)
      const p = (t - 0.7) / 0.2; // 0 → 1
      const oscillation = Math.sin(p * Math.PI * 3) * (1 - p) * 0.1;
      echelle = echelleFin * (1 + oscillation);
      écrasement = Math.abs(oscillation) * 0.5;
      phase = 'rebond';
      delai = 100;
    } else {
      // Phase 6 : idle à l'arrivée
      echelle = echelleFin;
      phase = 'idle-arrivee';
      delai = 150;
    }

    let frame = transformerGrille(pixelsBase, { echelleX: echelle, echelleY: echelle, écrasement, decalageY });
    if (flash > 0) frame = appliquerFlash(frame, flash);

    // Padder à une taille fixe pour que toutes les frames aient les mêmes dimensions
    frames.push(frame);
    delaisMs.push(delai);
    phases.push(phase);
  }

  return { frames, delaisMs, phases };
}

/**
 * Normalise toutes les frames à la même dimension (la plus grande).
 */
function normaliserFrames(frames) {
  const maxH = Math.max(...frames.map((f) => f.length));
  const maxW = Math.max(...frames.map((f) => Math.max(...f.map((l) => l.length))));

  return frames.map((frame) => {
    const resultat = [];
    for (let y = 0; y < maxH; y++) {
      let ligne = frame[y] ?? '';
      // Padder à gauche et à droite pour centrer
      const padLeft = Math.floor((maxW - ligne.length) / 2);
      const padRight = maxW - ligne.length - padLeft;
      ligne = '.'.repeat(Math.max(0, padLeft)) + ligne + '.'.repeat(Math.max(0, padRight));
      resultat.push(ligne);
    }
    return resultat;
  });
}

/**
 * Génère une animation d'évolution complète (chaton → jeune → Chonk).
 * @param {string} description - description du personnage de base
 * @param {string} paletteKey - 'chonk', 'echo', ou 'mistral'
 * @param {object} paletteCustom - palette personnalisée (optionnel)
 * @returns {{frames: string[][], delaisMs: number[], phases: string[], palette: string[], timeline: object}}
 */
export function genererEvolution(description, paletteKey = 'chonk', paletteCustom = null) {
  // Générer le personnage de base (taille normale = Chonk)
  const base = creerPersonnage(description, paletteKey);
  const palette = paletteCustom ?? base.palette;

  // Trois tailles : chaton (0.55), jeune (0.8), Chonk (1.0)
  const tailles = [
    { nom: 'chaton', echelle: 0.55 },
    { nom: 'jeune', echelle: 0.8 },
    { nom: 'chonk', echelle: 1.0 },
  ];

  const toutesFrames = [];
  const tousDelais = [];
  const toutesPhases = [];

  // Transition 1 : chaton → jeune
  const t1 = genererTransition(base.pixels, tailles[0].echelle, tailles[1].echelle, 10);
  toutesFrames.push(...t1.frames);
  tousDelais.push(...t1.delaisMs);
  toutesPhases.push(...t1.phases.map((p) => `chaton-jeune:${p}`));

  // Pause entre les deux transitions
  toutesFrames.push(t1.frames[t1.frames.length - 1]);
  tousDelais.push(200);
  toutesPhases.push('pause');

  // Transition 2 : jeune → Chonk
  const t2 = genererTransition(base.pixels, tailles[1].echelle, tailles[2].echelle, 10);
  toutesFrames.push(...t2.frames);
  tousDelais.push(...t2.delaisMs);
  toutesPhases.push(...t2.phases.map((p) => `jeune-chonk:${p}`));

  // Normaliser les dimensions
  const framesNorm = normaliserFrames(toutesFrames);

  // Timeline JSON pour le jeu
  const timeline = {
    nom: `evolution-${description.slice(0, 20).replace(/\W+/g, '-')}`,
    description,
    palette,
    frameLargeur: Math.max(...framesNorm.map((f) => f[0]?.length ?? 0)),
    frameHauteur: framesNorm[0]?.length ?? 0,
    nbFrames: framesNorm.length,
    dureeTotaleMs: tousDelais.reduce((a, b) => a + b, 0),
    frames: framesNorm.map((f, i) => ({
      index: i,
      phase: toutesPhases[i],
      dureeMs: tousDelais[i],
      pixels: f,
    })),
  };

  return {
    frames: framesNorm,
    delaisMs: tousDelais,
    phases: toutesPhases,
    palette,
    timeline,
  };
}

/**
 * Rend une animation d'évolution en fichiers (planche PNG, APNG, timeline JSON).
 * @param {object} evolution - résultat de genererEvolution
 * @param {string} nomBase - nom de base pour les fichiers
 * @param {string} dossierSortie - dossier de sortie
 * @param {number} echelle - facteur d'agrandissement
 * @returns {{fichiers: object, commentaire: string}}
 */
export function rendreEvolution(evolution, nomBase, dossierSortie, echelle = 6) {
  mkdirSync(dossierSortie, { recursive: true });

  const { frames, delaisMs, palette, timeline } = evolution;
  const frameH = frames[0].length;
  const frameW = Math.max(...frames.map((f) => Math.max(...f.map((l) => l.length))));

  // Rendre chaque frame en RGBA
  const framesRgba = frames.map((f) => {
    const { largeur, hauteur, rgba } = rendreSprite(f, palette, echelle, '#1F1F1F');
    return { largeur, hauteur, rgba };
  });

  const fw = framesRgba[0].largeur;
  const fh = framesRgba[0].hauteur;

  // 1. Planche PNG (toutes les frames côte à côte)
  const planche = assemblerPlanche(fw, fh, framesRgba.map((f) => f.rgba));
  const planchePng = encoderPNG(planche.largeur, planche.hauteur, planche.rgba);
  const cheminPlanche = join(dossierSortie, `${nomBase}-planche.png`);
  writeFileSync(cheminPlanche, planchePng);

  // 2. APNG animé
  const apng = encoderAPNG(fw, fh, framesRgba.map((f) => f.rgba), delaisMs, 0);
  const cheminApng = join(dossierSortie, `${nomBase}-anime.png`);
  writeFileSync(cheminApng, apng);

  // 3. Timeline JSON
  const cheminTimeline = join(dossierSortie, `${nomBase}-timeline.json`);
  writeFileSync(cheminTimeline, JSON.stringify(timeline, null, 2));

  // 4. Frame individuelle (première et dernière pour comparaison)
  const premierePng = encoderPNG(fw, fh, framesRgba[0].rgba);
  const cheminPremiere = join(dossierSortie, `${nomBase}-frame-00.png`);
  writeFileSync(cheminPremiere, premierePng);

  const dernierePng = encoderPNG(fw, fh, framesRgba[framesRgba.length - 1].rgba);
  const cheminDerniere = join(dossierSortie, `${nomBase}-frame-${String(frames.length - 1).padStart(2, '0')}.png`);
  writeFileSync(cheminDerniere, dernierePng);

  const commentaire =
    `Évolution en ${frames.length} frames (${timeline.dureeTotaleMs}ms total) : ` +
    `chaton → jeune → Chonk, avec anticipation (écrasement), éclat (flash) et rebond (overshoot). ` +
    `Planche ${planche.largeur}×${planche.hauteur}px, APNG animé, timeline JSON.`;

  return {
    fichiers: {
      planche: cheminPlanche,
      apng: cheminApng,
      timeline: cheminTimeline,
      premiereFrame: cheminPremiere,
      derniereFrame: cheminDerniere,
    },
    commentaire,
    nbFrames: frames.length,
    dureeTotaleMs: timeline.dureeTotaleMs,
  };
}
