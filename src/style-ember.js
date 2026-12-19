// Style « Mistral » : palette chaude en dégradé jaune → orange → rouge,
// blocs carrés, identité d'atelier. Inspiration libre, aucun logo recopié.

import { creerPersonnage } from './generateur-personnage.js';

// Palette Mistral : dégradé chaud du jaune au rouge orangé, en blocs carrés.
// 4 couleurs comme le jeu, mais dans un dégradé chaud signature.
export const PALETTE_MISTRAL = {
  nom: 'Braise (atelier)',
  couleurs: ['#FFF3B0', '#FFCA3A', '#FF6B35', '#C1121F'],
  roles: [
    'jaune pâle (lumière, éclat)',
    'jaune doré (corps clair)',
    'orange vif (corps, énergie)',
    'rouge profond (contour, ancrage)',
  ],
  description:
    'Dégradé chaud jaune → orange → rouge, blocs carrés francs. ' +
    'Identité d\'atelier : chaleureux, artisanal, énergétique.',
};

// Mapping des index de palette : dans le style Mistral, on inverse la logique
// du jeu. Au lieu de 0=contour sombre, 1=corps, 2=highlight, 3=crème,
// on a : 0=rouge profond (contour), 1=orange (corps), 2=jaune doré (highlight), 3=jaune pâle (lumière).
// C'est le même schéma que le jeu (0=plus sombre, 3=plus clair), juste avec des teintes chaudes.

export const CORRESPONDANCE_MISTRAL = {
  // Index jeu → index Mistral (même rôle, teinte différente)
  0: 3, // contour sombre → rouge profond
  1: 2, // corps → orange vif  
  2: 1, // highlight → jaune doré
  3: 0, // crème → jaune pâle
};

/**
 * Convertit une grille de pixels du jeu vers la palette Mistral.
 * Les index sont remappés pour préserver les rôles (contour, corps, etc.)
 * tout en changeant les teintes.
 */
export function convertirVersMistral(pixelsJeu) {
  return pixelsJeu.map((ligne) =>
    ligne
      .split('')
      .map((c) => {
        if (c === '.') return '.';
        const idx = parseInt(c, 10);
        return String(CORRESPONDANCE_MISTRAL[idx] ?? idx);
      })
      .join('')
  );
}

/**
 * Crée un personnage dans le style Mistral.
 * Génère d'abord avec le générateur standard puis convertit la palette.
 */
export function creerPersonnageMistral(description) {
  // Générer avec la palette Chonk (structure ஏப), puis convertir
  const base = creerPersonnage(description, 'chonk');
  const pixelsMistral = convertirVersMistral(base.pixels);
  return {
    ...base,
    pixels: pixelsMistral,
    palette: PALETTE_MISTRAL.couleurs,
    paletteNom: PALETTE_MISTRAL.nom,
    style: 'ember',
  };
}

/**
 * Génère un motif de blocs carrés dans le style Mistral (pour fonds, transitions).
 * Dégradé diagonal du jaune (haut-gauche) au rouge (bas-droite).
 */
export function motifBlocsMistral(largeur, hauteur, tailleBloc = 8) {
  const pixels = [];
  const nbBlocsX = Math.ceil(largeur / tailleBloc);
  const nbBlocsY = Math.ceil(hauteur / tailleBloc);

  for (let by = 0; by < nbBlocsY; by++) {
    const ligne = [];
    for (let bx = 0; bx < nbBlocsX; bx++) {
      // Dégradé diagonal : 0 (jaune pâle) en haut-gauche → 3 (rouge) en bas-droite
      const t = (bx / nbBlocsX + by / nbBlocsY) / 2;
      const idx = Math.min(3, Math.floor(t * 4));
      // Index dans la palette Mistral : 0=jaune pâle, 3=rouge
      // Mais dans nos grilles, 0=contour... on utilise les index palette directement
      ligne.push(String(3 - idx)); // inversé : 3=jaune pâle (clair), 0=rouge (sombre)
    }
    pixels.push(ligne);
  }

  // Convertir en grille de caractères en répétant chaque bloc
  const grille = [];
  for (let y = 0; y < hauteur; y++) {
    let ligne = '';
    for (let x = 0; x < largeur; x++) {
      const bx = Math.floor(x / tailleBloc);
      const by = Math.floor(y / tailleBloc);
      ligne += pixels[by][bx];
    }
    grille.push(ligne);
  }
  return grille;
}
