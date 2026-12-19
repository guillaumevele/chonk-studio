// Encodeur PNG minimal en Node pur (zlib natif, aucune dépendance externe).
// Supporte le format RGBA 8 bits, sans entrelacement.

import { deflateSync } from 'node:zlib';

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = crc32.table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
  }
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

/**
 * Encode une image RGBA en PNG.
 * @param {number} largeur - largeur en pixels
 * @param {number} hauteur - hauteur en pixels
 * @param {Uint8Array} rgba - tableau de pixels RGBA (4 octets par pixel)
 * @returns {Buffer} le fichier PNG
 */
export function encoderPNG(largeur, hauteur, rgba) {
  // En-tête IHDR
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(largeur, 0);
  ihdr.writeUInt32BE(hauteur, 4);
  ihdr[8] = 8;  // profondeur : 8 bits
  ihdr[9] = 6;  // type : RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filtre
  ihdr[12] = 0; // entrelacement

  // Données image : chaque ligne précédée d'un octet de filtre (0 = aucun)
  const stride = largeur * 4;
  const raw = Buffer.alloc((stride + 1) * hauteur);
  for (let y = 0; y < hauteur; y++) {
    raw[y * (stride + 1)] = 0; // filtre : aucun
    Buffer.from(rgba.buffer, y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });

  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** Convertit une couleur hex (#RRGGBB) en triplet RGB. */
export function hexVersRgb(hex) {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

/**
 * Rend une grille de pixels (sprite) en buffer RGBA agrandi.
 * @param {string[]} pixels - lignes de caractères ('.' = transparent, '0'-'3' = index palette)
 * @param {string[]} palette - couleurs hex de la palette
 * @param {number} echelle - facteur d'agrandissement (entier >= 1)
 * @param {string} fond - couleur hex de fond (défaut : transparent)
 * @returns {{largeur: number, hauteur: number, rgba: Uint8Array}}
 */
export function rendreSprite(pixels, palette, echelle = 8, fond = null) {
  const h = pixels.length;
  const w = Math.max(...pixels.map((l) => l.length));
  const W = w * echelle;
  const H = h * echelle;
  const rgba = new Uint8Array(W * H * 4);

  const fondRgb = fond ? hexVersRgb(fond) : null;
  const paletteRgb = palette.map(hexVersRgb);

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const px = Math.floor(x / echelle);
      const py = Math.floor(y / echelle);
      const ch = pixels[py]?.[px] ?? '.';
      const idx = (y * W + x) * 4;
      if (ch === '.' || ch === ' ') {
        if (fondRgb) {
          rgba[idx] = fondRgb[0];
          rgba[idx + 1] = fondRgb[1];
          rgba[idx + 2] = fondRgb[2];
          rgba[idx + 3] = 255;
        }
        // sinon transparent (0,0,0,0)
      } else {
        const ci = parseInt(ch, 10);
        const rgb = paletteRgb[ci] ?? [255, 0, 255];
        rgba[idx] = rgb[0];
        rgba[idx + 1] = rgb[1];
        rgba[idx + 2] = rgb[2];
        rgba[idx + 3] = 255;
      }
    }
  }
  return { largeur: W, hauteur: H, rgba };
}

/**
 * Rend une grille de niveau en buffer RGBA agrandi.
 * Chaque case de la grille fait TUILE*echelle pixels.
 * @param {string[]} grille - lignes de la grille de niveau
 * @param {object} couleursCases - mapping caractère -> couleur hex
 * @param {number} echelle - facteur d'agrandissement par pixel de tuile
 * @param {number} tuile - taille d'une case en pixels (défaut 16)
 * @returns {{largeur: number, hauteur: number, rgba: Uint8Array}}
 */
export function rendreNiveau(grille, couleursCases, echelle = 2, tuile = 16) {
  const h = grille.length;
  const w = Math.max(...grille.map((l) => l.length));
  const casePx = tuile * echelle;
  const W = w * casePx;
  const H = h * casePx;
  const rgba = new Uint8Array(W * H * 4);

  // Fond ciel dégradé simple
  for (let y = 0; y < H; y++) {
    const t = y / H;
    const r = Math.round(0x1a + t * 0x30);
    const g = Math.round(0x1a + t * 0x20);
    const b = Math.round(0x2e + t * 0x30);
    for (let x = 0; x < W; x++) {
      const idx = (y * W + x) * 4;
      rgba[idx] = r;
      rgba[idx + 1] = g;
      rgba[idx + 2] = b;
      rgba[idx + 3] = 255;
    }
  }

  const couleurs = Object.fromEntries(
    Object.entries(couleursCases).map(([k, v]) => [k, hexVersRgb(v)])
  );

  for (let gy = 0; gy < h; gy++) {
    const ligne = grille[gy];
    for (let gx = 0; gx < ligne.length; gx++) {
      const ch = ligne[gx];
      const rgb = couleurs[ch];
      if (!rgb) continue;
      for (let dy = 0; dy < casePx; dy++) {
        for (let dx = 0; dx < casePx; dx++) {
          const x = gx * casePx + dx;
          const y = gy * casePx + dy;
          const idx = (y * W + x) * 4;
          rgba[idx] = rgb[0];
          rgba[idx + 1] = rgb[1];
          rgba[idx + 2] = rgb[2];
          rgba[idx + 3] = 255;
        }
      }
    }
  }
  return { largeur: W, hauteur: H, rgba };
}
