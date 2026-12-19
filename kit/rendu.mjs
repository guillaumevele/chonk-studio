#!/usr/bin/env node
// rendu.mjs : transforme un sprite ou un niveau JSON en PNG agrandi. Aucune dépendance (écriture PNG à la main).
// Usage :
//   node rendu.mjs sprites/assis.json                      -> rendus/assis.png (x8)
//   node rendu.mjs niveaux/radio-retour.json               -> rendus/radio-retour.png (x4)
//   node rendu.mjs <fichier.json> sortie.png --echelle 10 [--fond "#hex"] [--sans-contour] [--quadrillage]
//   node rendu.mjs --tout                                  -> rend tous les sprites et niveaux dans rendus/
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

export const RACINE = path.dirname(fileURLToPath(import.meta.url));
const lireJson = p => JSON.parse(fs.readFileSync(p, 'utf8'));

// ---------- PNG à la main ----------
const TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xffffffff; for (const x of b) c = TABLE[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function morceau(type, data) {
  const t = Buffer.from(type, 'ascii'), l = Buffer.alloc(4), c = Buffer.alloc(4);
  l.writeUInt32BE(data.length); c.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([l, t, data, c]);
}
export function encoderPng(w, h, rgba) {
  const brut = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { brut[y * (w * 4 + 1)] = 0; rgba.copy(brut, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), morceau('IHDR', ihdr), morceau('IDAT', zlib.deflateSync(brut, { level: 9 })), morceau('IEND', Buffer.alloc(0))]);
}

// ---------- Image indexée (pixels de la console 160x144) ----------
// Une image = tableau de lignes d'indices : -1 = transparent, 0..3 = couleur de palette.
class Toile {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Int8Array(w * h).fill(-1); }
  r(x, y, w, h, i) { for (let yy = Math.max(0, y); yy < Math.min(this.h, y + h); yy++) for (let xx = Math.max(0, x); xx < Math.min(this.w, x + w); xx++) this.d[yy * this.w + xx] = i; }
  px(x, y, i) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = i; }
}

// Contour du jeu : croix de 4 voisins en couleur 0, dessinée AVANT les pixels du sprite
function poserSprite(t, sp, cx, bas, { dir = 1, contour = sp.contour } = {}) {
  const { largeur: w, hauteur: h, grille } = sp;
  const ax = sp.ancrage?.x ?? Math.floor(w / 2);
  const pts = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ch = grille[y][x]; if (ch === sp.transparent) continue;
    const X = cx + (dir === 1 ? x - ax : ax - x - 1), Y = bas - h + y;
    pts.push([X, Y, +ch]);
  }
  if (contour) for (const [X, Y] of pts) { t.px(X - 1, Y, 0); t.px(X + 1, Y, 0); t.px(X, Y - 1, 0); t.px(X, Y + 1, 0); t.px(X, Y, 0); }
  for (const [X, Y, c] of pts) t.px(X, Y, c);
}

// ---------- Décor : recopie des fonctions de dessin du jeu (vérifiées pixel à pixel dans tests/) ----------
export function dessinerMur(t, decor, largeur, hauteur) {
  const s = decor === 'soir';
  t.r(0, 0, largeur, hauteur, 3);
  for (let n = 0; n < Math.ceil(hauteur / 10) + 1; n++) for (let r = -1; r < Math.ceil(largeur / 18) + 1; r++) {
    const u = 18 * r + (n % 2) * 9, f = 10 * n - 3;
    t.r(u, f, 17, 9, s ? 1 : 2); t.r(u + 1, f, 16, 8, s ? 2 : 3);
    const d = (r + 1) * 31 + n * 19;
    if (d % 4 === 0) for (let b = 1; b < 6; b += 2) for (let v = 1; v < 7; v += 2) t.r(u + 1 + b, f + v, 1, 1, s ? 3 : 2);
    if (d % 3 === 0) { t.r(u + 12, f + 4, 2, 1, s ? 1 : 2); t.r(u + 11, f + 5, 1, 1, s ? 1 : 2); }
  }
}
export function dessinerSol(t, a, y, s, bas) {
  t.r(a, y, s, bas - y, 1); t.r(a, y, s, 1, 0); t.r(a, y + 1, s, 3, 3); t.r(a, y + 4, s, 3, 2);
  for (let n = 0; n < s; n += 4) { t.r(a + n, y + 3, 1, 1, 2); t.r(a + n + 2, y + 4, 1, 1, 3); }
  t.r(a, y + 9, s, 1, 2);
}
export function dessinerPlateforme(t, M, A, V) {
  t.r(M, A, V, 6, 0); t.r(M + 1, A + 1, V - 2, 1, 3); t.r(M + 1, A + 2, V - 2, 1, 2); t.r(M + 1, A + 3, V - 2, 2, 1);
  for (let F = 3; F < V - 2; F += 8) t.r(M + F, A + 3, 2, 1, 2);
  for (let F = 3; F < V - 3; F += 32) { t.r(M + F, A + 6, 3, 2, 0); t.r(M + F + 1, A + 6, 1, 1, 1); }
}

// ---------- Chargement des sprites du kit ----------
const cacheSp = {};
export function sprite(nom) {
  if (!cacheSp[nom]) cacheSp[nom] = lireJson(path.join(RACINE, 'sprites', nom + '.json'));
  return cacheSp[nom];
}
export function palettes() { return lireJson(path.join(RACINE, 'palette.json')).palettes; }

function hexVersRgb(h) { return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); }

export function toileVersRgba(t, couleurs, echelle, fond) {
  const W = t.w * echelle, H = t.h * echelle, buf = Buffer.alloc(W * H * 4);
  const rgb = couleurs.map(hexVersRgb), f = fond ? hexVersRgb(fond) : null;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = t.d[Math.floor(y / echelle) * t.w + Math.floor(x / echelle)], o = (y * W + x) * 4;
    if (v < 0) { if (f) { buf[o] = f[0]; buf[o + 1] = f[1]; buf[o + 2] = f[2]; buf[o + 3] = 255; } else buf[o + 3] = 0; }
    else { buf[o] = rgb[v][0]; buf[o + 1] = rgb[v][1]; buf[o + 2] = rgb[v][2]; buf[o + 3] = 255; }
  }
  return { W, H, buf };
}

// ---------- Rendu d'un sprite ----------
export function rendreSprite(sp, { echelle = 8, fond = '#808080', contour = true } = {}) {
  const marge = 2;
  const t = new Toile(sp.largeur + 2 * marge, sp.hauteur + 2 * marge);
  poserSprite(t, sp, marge + (sp.ancrage?.x ?? 0), marge + sp.hauteur, { contour: contour && sp.contour });
  return toileVersRgba(t, sp.couleurs, echelle, fond);
}

// ---------- Rendu d'un niveau : le monde entier, 1 tuile = 8 px (échelle de la console), 1 unité = 0,5 px ----------
export function rendreNiveau(niv, { echelle = 4, fond = null, quadrillage = false, personnage = null } = {}) {
  const lignes = niv.grille, H = lignes.length, L = lignes[0].length;
  const px = u => Math.round(u / 2);
  const W = L * 8, Ht = H * 8;
  const t = new Toile(W, Ht);
  const couleurs = palettes()[niv.personnage?.palette || 'chonk'].couleurs;
  dessinerMur(t, niv.decor, W, Ht);
  // segments de sol (mêmes règles que le moteur : suites de la même lettre)
  const segs = [], objets = [];
  let depart = null, radio = null;
  lignes.forEach((ln, p) => {
    for (let m = 0; m < ln.length; m++) {
      const l = ln[m];
      if (l === '@') depart = { x: m * 16 + 8, y: (p + 1) * 16 };
      if (l === 'R') radio = { x: m * 16 + 8, y: (p + 1) * 16 };
      if (l === 'V' || l === 'S') objets.push({ x: m * 16 + 8, y: (p + 1) * 16, c: l });
      if ('#=B~'.includes(l)) { const a = m; while (ln[m + 1] === l) m++; segs.push({ a: a * 16, b: (m + 1) * 16, y: p * 16, c: l }); }
    }
  });
  for (const s of segs) {
    const x = px(s.a), y = px(s.y), w = (s.b - s.a) / 2;
    if (s.c === '#') dessinerSol(t, x, y, w, Ht);
    else if (s.c === '=') dessinerPlateforme(t, x, y, w);
    else if (s.c === 'B') { for (let a = 0; a < w; a += 16) poserSprite(t, sprite('bol'), x + a + 8, y + 8, { contour: false }); }
    else if (s.c === '~') { t.r(x, y, w, 5, 0); t.r(x + 1, y + 1, w - 2, 1, 3); for (let a = 2; a < w; a += 4) t.r(x + a, y + 3, 2, 1, 2); }
  }
  if (radio) poserSprite(t, sprite('radio'), px(radio.x), px(radio.y), { contour: true });
  for (const o of objets) poserSprite(t, sprite(o.c === 'V' ? 'cartouche_v' : 'cartouche_small'), px(o.x), px(o.y) - 6, { contour: false });
  for (const q of niv.pieges || []) poserSprite(t, sprite('piege'), px(q.x), px(q.y), { contour: false });
  for (const m of niv.ennemis || []) poserSprite(t, sprite('monstre_pas0'), px(m.x), px(m.y), { contour: false });
  if (depart) {
    const nom = niv.personnage?.sprite === 'echo' ? 'echo' : 'chaton_pose0';
    poserSprite(t, personnage ?? sprite(nom), px(depart.x), px(depart.y), { contour: true });
  }
  const img = toileVersRgba(t, couleurs, echelle, fond);
  if (quadrillage) tracerQuadrillage(img, L, H, echelle);
  return img;
}
// Quadrillage : lignes fines toutes les tuiles, plus marquées toutes les 10 colonnes / 5 lignes
function tracerQuadrillage(img, L, H, e) {
  const mel = (x, y, a) => { if (x < 0 || y < 0 || x >= img.W || y >= img.H) return; const o = (y * img.W + x) * 4; for (let k = 0; k < 3; k++) img.buf[o + k] = Math.round(img.buf[o + k] * (1 - a) + 255 * a * (k === 0 ? 1 : 0.2)); img.buf[o + 3] = 255; };
  for (let c = 0; c <= L; c++) for (let y = 0; y < img.H; y++) mel(c * 8 * e, y, c % 10 === 0 ? 0.7 : 0.22);
  for (let r = 0; r <= H; r++) for (let x = 0; x < img.W; x++) mel(x, r * 8 * e, r % 5 === 0 ? 0.7 : 0.22);
}

// ---------- CLI ----------
export function rendreFichier(entree, sortie, opts = {}) {
  const j = lireJson(entree);
  const img = j.type === 'sprite' ? rendreSprite(j, { echelle: opts.echelle || 8, fond: opts.fond ?? '#808080', contour: opts.contour !== false })
    : j.type === 'niveau' ? rendreNiveau(j, { echelle: opts.echelle || 4, fond: opts.fond ?? null, quadrillage: !!opts.quadrillage })
      : (() => { throw new Error(`type inconnu dans ${entree} : "${j.type}"`); })();
  fs.mkdirSync(path.dirname(sortie), { recursive: true });
  fs.writeFileSync(sortie, encoderPng(img.W, img.H, img.buf));
  return { largeur: img.W, hauteur: img.H };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), opts = {};
  const pos = [];
  for (let i = 0; i < a.length; i++) {
    if (a[i] === '--echelle') opts.echelle = +a[++i];
    else if (a[i] === '--fond') opts.fond = a[++i];
    else if (a[i] === '--sans-contour') opts.contour = false;
    else if (a[i] === '--quadrillage') opts.quadrillage = true;
    else if (a[i] === '--tout') opts.tout = true;
    else pos.push(a[i]);
  }
  try {
    if (opts.tout) {
      let n = 0;
      for (const d of ['sprites', 'niveaux']) for (const f of fs.readdirSync(path.join(RACINE, d)).filter(f => f.endsWith('.json')).sort()) {
        rendreFichier(path.join(RACINE, d, f), path.join(RACINE, 'rendus', f.replace(/\.json$/, '.png')), { ...opts, quadrillage: d === 'niveaux' ? true : opts.quadrillage }); n++;
      }
      console.log(`${n} images écrites dans rendus/`);
    } else if (pos[0]) {
      const sortie = pos[1] || path.join(RACINE, 'rendus', path.basename(pos[0]).replace(/\.json$/, '.png'));
      const r = rendreFichier(pos[0], sortie, opts);
      console.log(`${sortie} (${r.largeur}x${r.hauteur})`);
    } else { console.error('Usage : node rendu.mjs <sprite-ou-niveau.json> [sortie.png] [--echelle N] [--fond "#hex"] [--sans-contour] [--quadrillage] | --tout'); process.exit(2); }
  } catch (e) { console.error('Erreur : ' + e.message); process.exit(2); }
}
