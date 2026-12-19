// Générateur de décors parallaxe en pixel art, en couches qui se répètent sans couture.
// 4 couches : ciel (dégradé), lointain (montagnes), milieu (collines/arbres), premier plan (herbe).

import { hexVersRgb } from './png.js';

function bruit1D(seed, x) {
  const s = Math.sin(x * 12.9898 + seed * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

function coucheCiel(largeur, hauteur, couleurs) {
  const [haut, bas] = couleurs.map(hexVersRgb);
  const pixels = [];
  for (let y = 0; y < hauteur; y++) {
    const t = y / (hauteur - 1);
    const r = Math.round(haut[0] + (bas[0] - haut[0]) * t);
    const g = Math.round(haut[1] + (bas[1] - haut[1]) * t);
    const b = Math.round(haut[2] + (bas[2] - haut[2]) * t);
    const ligne = [];
    for (let x = 0; x < largeur; x++) ligne.push([r, g, b, 255]);
    pixels.push(ligne);
  }
  return pixels;
}

function coucheLointain(largeur, hauteur, couleur, seed, amplitude = 0.4) {
  const rgb = hexVersRgb(couleur);
  const pixels = Array.from({ length: hauteur }, () =>
    Array.from({ length: largeur }, () => [0, 0, 0, 0])
  );
  const nbPeriodes = 3;
  const periode = largeur / nbPeriodes;
  for (let x = 0; x < largeur; x++) {
    const xMod = (x % periode) / periode;
    const h = 0.5 + 0.3 * Math.sin(xMod * Math.PI * 2) + 0.15 * Math.sin(xMod * Math.PI * 4 + 1.3);
    const hauteurSil = Math.floor(hauteur * (1 - amplitude - h * amplitude));
    for (let y = Math.max(0, hauteurSil); y < hauteur; y++) {
      pixels[y][x] = [rgb[0], rgb[1], rgb[2], 255];
    }
    if (hauteurSil > 0 && hauteurSil < hauteur) {
      pixels[hauteurSil][x] = [Math.min(255, rgb[0] + 30), Math.min(255, rgb[1] + 30), Math.min(255, rgb[2] + 30), 255];
    }
  }
  return pixels;
}

function coucheMilieu(largeur, hauteur, couleur, seed) {
  const rgb = hexVersRgb(couleur);
  const pixels = Array.from({ length: hauteur }, () =>
    Array.from({ length: largeur }, () => [0, 0, 0, 0])
  );
  const nbCollines = 2;
  const periode = largeur / nbCollines;
  for (let x = 0; x < largeur; x++) {
    const xMod = (x % periode) / periode;
    const h = 0.5 + 0.5 * Math.cos(xMod * Math.PI * 2);
    const hauteurColline = Math.floor(hauteur * (0.3 + h * 0.5));
    for (let y = hauteur - hauteurColline; y < hauteur; y++) {
      if (y >= 0) pixels[y][x] = [rgb[0], rgb[1], rgb[2], 255];
    }
    if (x % 7 === 0 && hauteurColline > 4) {
      const arbreH = 3 + Math.floor(bruit1D(seed, x) * 3);
      const baseY = hauteur - hauteurColline;
      for (let ay = 1; ay <= arbreH; ay++) {
        const yy = baseY - ay;
        if (yy >= 0) {
          const vert = [Math.min(255, rgb[0] + 20), Math.min(255, rgb[1] + 40), Math.min(255, rgb[2] + 10), 255];
          pixels[yy][x] = vert;
          if (ay < arbreH) {
            if (x > 0) pixels[yy][x - 1] = vert;
            if (x < largeur - 1) pixels[yy][x + 1] = vert;
          }
        }
      }
    }
  }
  return pixels;
}

function couchePremierPlan(largeur, hauteur, couleur, seed) {
  const rgb = hexVersRgb(couleur);
  const pixels = Array.from({ length: hauteur }, () =>
    Array.from({ length: largeur }, () => [0, 0, 0, 0])
  );
  const hauteurHerbe = Math.max(2, Math.floor(hauteur * 0.3));
  for (let x = 0; x < largeur; x++) {
    for (let y = hauteur - hauteurHerbe; y < hauteur; y++) {
      pixels[y][x] = [rgb[0], rgb[1], rgb[2], 255];
    }
    const brinH = 1 + Math.floor(bruit1D(seed, x % 5) * 3);
    for (let b = 0; b < brinH; b++) {
      const yy = hauteur - hauteurHerbe - 1 - b;
      if (yy >= 0) {
        pixels[yy][x] = [Math.min(255, rgb[0] + 40), Math.min(255, rgb[1] + 60), Math.min(255, rgb[2] + 20), 255];
      }
    }
    if (x % 11 === 3) {
      const yy = hauteur - hauteurHerbe - 2;
      if (yy >= 0) {
        pixels[yy][x] = [255, 220, 100, 255];
        if (yy > 0) pixels[yy - 1][x] = [255, 255, 255, 255];
      }
    }
  }
  return pixels;
}

function composerCouches(couches, largeur, hauteur) {
  const rgba = new Uint8Array(largeur * hauteur * 4);
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < largeur; x++) {
      const idx = (y * largeur + x) * 4;
      let r = 0, g = 0, b = 0, a = 0;
      for (const couche of couches) {
        const px = couche[y]?.[x];
        if (px && px[3] > 0) {
          const alpha = px[3] / 255;
          r = Math.round(px[0] * alpha + r * (1 - alpha));
          g = Math.round(px[1] * alpha + g * (1 - alpha));
          b = Math.round(px[2] * alpha + b * (1 - alpha));
          a = Math.max(a, px[3]);
        }
      }
      rgba[idx] = r;
      rgba[idx + 1] = g;
      rgba[idx + 2] = b;
      rgba[idx + 3] = a;
    }
  }
  return rgba;
}

const PALETTES_STYLE = {
  nature: { ciel: ['#87CEEB', '#E0F6FF'], lointain: '#6B8E9E', milieu: '#4A7C59', premierPlan: '#2D5A27' },
  ember: { ciel: ['#FFD700', '#FF6B35'], lointain: '#E85D2A', milieu: '#C44536', premierPlan: '#8B2E1F' },
  nuit: { ciel: ['#0F0F23', '#1A1A3E'], lointain: '#2D2D5E', milieu: '#1E1E3E', premierPlan: '#0A0A1A' },
  chonk: { ciel: ['#FFF3C4', '#FFAF01'], lointain: '#FA500F', milieu: '#C43D0A', premierPlan: '#1F1F1F' },
};

export function creerPaysage(description, options = {}) {
  const { largeur = 320, hauteur = 180, palette = null, style = 'nature' } = options;
  const pal = palette ?? PALETTES_STYLE[style] ?? PALETTES_STYLE.nature;
  const seed = description.split('').reduce((a, c) => a + c.charCodeAt(0), 0);

  const echellePixel = 4;
  const w = Math.floor(largeur / echellePixel);
  const h = Math.floor(hauteur / echellePixel);

  const ciel = coucheCiel(w, h, pal.ciel);
  const lointain = coucheLointain(w, h, pal.lointain, seed, 0.35);
  const milieu = coucheMilieu(w, h, pal.milieu, seed + 1);
  const premierPlan = couchePremierPlan(w, h, pal.premierPlan, seed + 2);

  const composePetit = composerCouches([ciel, lointain, milieu, premierPlan], w, h);

  const rgba = new Uint8Array(largeur * hauteur * 4);
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < largeur; x++) {
      const srcX = Math.floor(x / echellePixel);
      const srcY = Math.floor(y / echellePixel);
      const srcIdx = (srcY * w + srcX) * 4;
      const dstIdx = (y * largeur + x) * 4;
      rgba[dstIdx] = composePetit[srcIdx];
      rgba[dstIdx + 1] = composePetit[srcIdx + 1];
      rgba[dstIdx + 2] = composePetit[srcIdx + 2];
      rgba[dstIdx + 3] = composePetit[srcIdx + 3];
    }
  }

  const commentaire =
    `Paysage parallaxe « ${description} » en 4 couches (ciel dégradé ${pal.ciel.join('→')}, ` +
    `lointain ${pal.lointain}, milieu ${pal.milieu}, premier plan ${pal.premierPlan}), ` +
    `style ${style}, ${largeur}×${hauteur}px, couches répétables sans couture.`;

  return {
    couches: { ciel, lointain, milieu, premierPlan },
    compose: rgba,
    largeur,
    hauteur,
    palette: pal,
    style,
    commentaire,
  };
}

export function genererTuileCouche(typeCouche, largeurTuile, hauteurTuile, couleur, seed = 0) {
  switch (typeCouche) {
    case 'lointain': return coucheLointain(largeurTuile, hauteurTuile, couleur, seed);
    case 'milieu': return coucheMilieu(largeurTuile, hauteurTuile, couleur, seed);
    case 'premier-plan': return couchePremierPlan(largeurTuile, hauteurTuile, couleur, seed);
    default: throw new Error(`Type de couche inconnu : ${typeCouche}`);
  }
}
