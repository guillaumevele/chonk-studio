#!/usr/bin/env node
// verifier.mjs : contrôle un sprite ou un niveau JSON de Radio retour.
//   node verifier.mjs fichier.json [autre.json ...]      sortie 0 = tout est bon, 1 = fautes listées en clair, 2 = usage
// Niveau : structure, éléments obligatoires, puis recherche EXHAUSTIVE sur la physique réelle (simulation.mjs, identique à A1 du jeu) :
//   les cartouches et la radio sont atteignables, avec les pièges comptés comme mortels (donc évitables).
// Sprite : grille rectangulaire, index 0 à 3 ou '.', palette exacte, taille maximale de sa catégorie, pas de pixel isolé.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PHYS, construire, etatInitial, pas } from './simulation.mjs';

const RACINE = path.dirname(fileURLToPath(import.meta.url));
const PALETTES = JSON.parse(fs.readFileSync(path.join(RACINE, 'palette.json'), 'utf8')).palettes;
const T = PHYS.unite.tuile_unites;

// ============ SPRITES ============
const TAILLE_MAX = { // tirées des sprites réels du jeu (le plus grand de chaque catégorie)
  personnage: [26, 18], ennemi: [16, 16], objet: [34, 18], decor: [32, 20], effet: [8, 8],
  accessoire: [8, 8], interface: [16, 16], piege: [16, 10],
};
export function verifierSprite(sp) {
  const f = [];
  if (sp.type !== 'sprite') f.push('champ "type" absent ou différent de "sprite"');
  if (typeof sp.nom !== 'string' || !/^[a-z0-9_]+$/.test(sp.nom || '')) f.push('"nom" doit être en minuscules, chiffres et _ (ex. chonk_pose0)');
  const cat = sp.categorie;
  if (!TAILLE_MAX[cat]) f.push(`"categorie" inconnue "${cat}" (attendu : ${Object.keys(TAILLE_MAX).join(', ')})`);
  const pal = PALETTES[sp.palette];
  if (!pal) f.push(`"palette" inconnue "${sp.palette}" (attendu : ${Object.keys(PALETTES).join(', ')})`);
  else if (!Array.isArray(sp.couleurs) || sp.couleurs.length !== 4 || sp.couleurs.some((c, i) => String(c).toLowerCase() !== pal.couleurs[i].toLowerCase()))
    f.push(`"couleurs" doit être exactement la palette "${sp.palette}" : ${pal.couleurs.join(' ')}`);
  const { largeur: w, hauteur: h, grille: g } = sp;
  if (!Number.isInteger(w) || !Number.isInteger(h) || w < 1 || h < 1) { f.push('"largeur" et "hauteur" doivent être des entiers positifs'); return f; }
  if (sp.transparent !== '.') f.push('"transparent" doit valoir "."');
  if (!Array.isArray(g) || g.length !== h) { f.push(`"grille" doit avoir ${h} lignes (a ${Array.isArray(g) ? g.length : 'aucune'})`); return f; }
  let opaques = 0; const px = new Set();
  g.forEach((ln, y) => {
    if (typeof ln !== 'string' || ln.length !== w) { f.push(`ligne ${y} : longueur ${ln?.length} au lieu de ${w}`); return; }
    for (let x = 0; x < w; x++) {
      const c = ln[x];
      if (c === '.') continue;
      if (!/[0-3]/.test(c)) f.push(`ligne ${y} colonne ${x} : caractère "${c}" hors palette (seuls . 0 1 2 3 sont permis)`);
      else { opaques++; px.add(x + ',' + y); }
    }
  });
  if (f.length) return f;
  if (!opaques) f.push('sprite vide');
  const m = TAILLE_MAX[cat];
  if (m && (w > m[0] || h > m[1])) f.push(`taille ${w}x${h} trop grande pour la catégorie "${cat}" (max ${m[0]}x${m[1]}, d'après les sprites du jeu)`);
  if (cat === 'personnage' && (w < 8 || h < 8)) f.push(`personnage ${w}x${h} trop petit : il ne se lit plus (min 8x8)`);
  if (sp.ancrage && (sp.ancrage.x < 0 || sp.ancrage.x >= w)) f.push(`ancrage.x ${sp.ancrage.x} hors de la largeur ${w}`);
  // pixel isolé (aucun voisin sur 8 directions) : bruit qui ne se lit pas à 1x
  if (['personnage', 'ennemi', 'objet', 'accessoire'].includes(cat) && opaques > 1) {
    for (const k of px) {
      const [x, y] = k.split(',').map(Number); let v = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && px.has((x + dx) + ',' + (y + dy))) v++;
      if (!v) f.push(`pixel isolé en colonne ${x}, ligne ${y} : bruit illisible à 1x`);
    }
  }
  return f;
}

// ============ NIVEAUX ============
const CARS = '.#=B~@RVS';
export function verifierStructure(n) {
  const f = [];
  if (n.type !== 'niveau') f.push('champ "type" absent ou différent de "niveau"');
  if (n.format !== 'chonk-niveau-1') f.push('"format" doit valoir "chonk-niveau-1"');
  if (typeof n.id !== 'string' || !/^[a-z0-9-]+$/.test(n.id || '')) f.push('"id" doit être en minuscules, chiffres et tirets');
  if (typeof n.titre !== 'string' || !n.titre) f.push('"titre" manquant');
  if (!['matin', 'midi', 'soir'].includes(n.decor)) f.push(`"decor" doit être matin, midi ou soir (a "${n.decor}")`);
  if (typeof n.replique !== 'string' || !n.replique) f.push('"replique" manquante (phrase de victoire)');
  const pers = n.personnage;
  if (!pers || typeof pers !== 'object') f.push('"personnage" manquant');
  else {
    if (!PALETTES[pers.palette]) f.push(`personnage.palette inconnue "${pers.palette}"`);
    if (![null, undefined, 'bond', 'essor', 'aimant'].includes(pers.capacite)) f.push(`personnage.capacite "${pers.capacite}" inconnue (null, bond, essor, aimant)`);
  }
  const g = n.grille;
  if (!Array.isArray(g) || !g.length || g.some(l => typeof l !== 'string')) { f.push('"grille" doit être un tableau de chaînes'); return f; }
  if (g.length !== 15) f.push(`la grille doit avoir 15 lignes (a ${g.length}) : l'écran du jeu est calé sur 15`);
  const L = g[0].length;
  if (L < 30 || L > 120) f.push(`la grille doit avoir entre 30 et 120 colonnes (a ${L})`);
  g.forEach((l, i) => { if (l.length !== L) f.push(`ligne ${i} : ${l.length} colonnes au lieu de ${L}`); });
  g.forEach((l, i) => { for (let c = 0; c < l.length; c++) if (!CARS.includes(l[c])) { f.push(`ligne ${i} colonne ${c} : caractère "${l[c]}" inconnu (permis : ${CARS})`); break; } });
  if (f.length) return f;
  const cnt = ch => g.reduce((s, l) => s + [...l].filter(c => c === ch).length, 0);
  for (const [ch, nom] of [['@', 'départ @'], ['R', 'radio R'], ['V', 'cartouche V'], ['S', 'cartouche S (Small)']])
    if (cnt(ch) !== 1) f.push(`il faut exactement 1 ${nom} (trouvé ${cnt(ch)}) : le HUD du jeu a un emplacement pour V et un pour S`);
  if (g[14].replace(/\./g, '')) f.push('la ligne 14 (dernière) doit rester vide : c\'est le vide sous le sol, la chute y est mortelle');
  if (!Array.isArray(n.ennemis)) f.push('"ennemis" doit être un tableau (peut être vide)');
  if (!Array.isArray(n.pieges)) f.push('"pieges" doit être un tableau (peut être vide)');
  return f;
}

function verifierElements(n, lv) {
  const f = [];
  const surSol = (x, y, marge = 0) => lv.sols.find(s => s.c !== 'B' && s.c !== '~' && s.y === y && x >= s.a + marge && x <= s.b - marge);
  if (lv.depart && !lv.sols.some(s => s.c !== '~' && s.y === lv.depart.y && lv.depart.x >= s.a && lv.depart.x <= s.b)) f.push(`le départ @ (ligne ${lv.depart.y / T - 1}) n'a pas de sol juste dessous : le chat tomberait`);
  if (lv.radio && !lv.sols.some(s => s.c !== 'B' && s.y === lv.radio.y && lv.radio.x >= s.a && lv.radio.x <= s.b)) f.push('la radio R n\'a pas de plateforme juste dessous : elle flotterait');
  (n.ennemis || []).forEach((m, i) => {
    const nom = `ennemi ${i + 1} (x=${m.x})`;
    if (![m.x, m.y, m.a, m.b].every(Number.isFinite)) { f.push(`${nom} : x, y, a, b doivent être des nombres`); return; }
    const s = lv.sols.find(s => (s.c === '#' || s.c === '=') && s.y === m.y && m.a >= s.a && m.b <= s.b);
    if (!s) f.push(`${nom} : aucun sol # ou = à y=${m.y} ne contient sa patrouille [${m.a}, ${m.b}]`);
    else {
      if (s.b - s.a < 64) f.push(`${nom} : plateforme de ${(s.b - s.a) / T} tuiles, trop étroite pour une patrouille (min 4)`);
      if (m.a !== s.a + 24 || m.b !== s.b - 24) f.push(`${nom} : le moteur fixe la patrouille à [début+24, fin-24] = [${s.a + 24}, ${s.b - 24}], pas [${m.a}, ${m.b}]`);
      if (m.x < m.a || m.x > m.b) f.push(`${nom} : x hors de sa patrouille`);
    }
    if (lv.depart && m.y === lv.depart.y && lv.depart.x > m.a - 14 && lv.depart.x < m.b + 14) f.push(`${nom} : sa zone de contact recouvre le départ`);
    if (lv.radio && m.y === lv.radio.y && lv.radio.x > m.a - 14 && lv.radio.x < m.b + 14) f.push(`${nom} : sa zone de contact recouvre la radio`);
  });
  if ((n.ennemis || []).length > 4) f.push('plus de 4 ennemis : le jeu n\'en a jamais eu plus de 3');
  (n.pieges || []).forEach((q, i) => {
    const nom = `piège ${i + 1} (x=${q.x})`;
    if (![q.x, q.y].every(Number.isFinite)) { f.push(`${nom} : x et y doivent être des nombres`); return; }
    if (!surSol(q.x, q.y, 14)) f.push(`${nom} : doit reposer sur un sol # ou = à y=${q.y}, à 14 u au moins des bords`);
    if (lv.depart && q.y === lv.depart.y && Math.abs(q.x - lv.depart.x) < 30) f.push(`${nom} : trop près du départ (< 30 u)`);
    if (lv.radio && q.y === lv.radio.y && Math.abs(q.x - lv.radio.x) < 30) f.push(`${nom} : trop près de la radio (< 30 u)`);
  });
  return f;
}

// Recherche exhaustive d'atteignabilité. Retourne { fin, pris (bits atteints), segmentsAtteints, ... }
export function atteignabilite(n, { pieges = true, limite = 40e6 } = {}) {
  const lv = construire(n);
  const nx = lv.largeur / 2 + 1, combos = 1 << lv.total;
  const classes = new Map(), liste = [];
  const cle = (y, vy, sol, temps) => ((Math.round(y * 1000) + 100000) * 40000 + (Math.round(vy * 1000) + 10000)) * 16 + (sol ? 8 : 0) + temps;
  const classe = (y, vy, sol, temps) => {
    const k = cle(y, vy, sol, temps); let id = classes.get(k);
    if (id === undefined) { id = liste.length; classes.set(k, id); liste.push({ y, vy, sol, temps, vu: new Uint8Array(nx) }); }
    return id;
  };
  const dangers = pieges ? (n.pieges || []) : [];
  const mortel = e => { for (const q of dangers) if (Math.abs(q.x - e.x) < 10 && e.y >= q.y - 6 && e.y <= q.y + 1) return true; return false; };
  const e0 = etatInitial(lv);
  const file = []; let tete = 0;
  const poser = (e) => { const id = classe(e.y, e.vy, e.sol, e.temps), xi = e.x / 2, b = 1 << e.pris; const v = liste[id].vu; if (v[xi] & b) return; v[xi] |= b; file.push(id * nx * combos + xi * combos + e.pris); };
  poser(e0);
  const e = {}; let etats = 0, fin = null, prisUnion = 0;
  const segAtteints = new Set(), abscisseMax = { x: 0 };
  while (tete < file.length) {
    const code = file[tete++]; etats++;
    if (etats > limite) throw new Error('recherche trop longue (niveau trop grand)');
    const pris = code % combos, xi = Math.floor(code / combos) % nx, id = Math.floor(code / combos / nx), c = liste[id];
    prisUnion |= pris;
    if (c.sol) { for (let i = 0; i < lv.sols.length; i++) { const s = lv.sols[i]; if (s.y === c.y && xi * 2 >= s.a - 6 && xi * 2 <= s.b + 6) segAtteints.add(i); } if (xi * 2 > abscisseMax.x) abscisseMax.x = xi * 2; }
    for (let dir = -1; dir <= 1; dir++) for (let saut = 0; saut <= (c.temps > 0 ? 1 : 0); saut++) {
      e.x = xi * 2; e.y = c.y; e.vy = c.vy; e.sol = c.sol; e.temps = c.temps; e.tampon = 0; e.pris = pris; e.fin = false; e.dir = 1;
      pas(lv, e, dir, !!saut);
      if (e.effet === 'retour') continue;
      if (mortel(e)) continue;
      if (e.fin) { fin = true; prisUnion |= e.pris; continue; }
      poser(e);
    }
  }
  return { lv, fin: !!fin, prisUnion, etats, segAtteints, abscisseMax: abscisseMax.x };
}

const lig = (lv, y) => y / T, col = x => Math.floor(x / T);
function verifierAtteignable(n) {
  const f = [], infos = [];
  const sans = atteignabilite(n, { pieges: false });
  const avec = (n.pieges || []).length ? atteignabilite(n, { pieges: true }) : sans;
  const lv = avec.lv;
  const nom = c => c === 'V' ? 'Cartouche V' : 'Small (S)';
  for (const o of lv.objets) if (!(sans.prisUnion & o.bit)) f.push(`cartouche ${nom(o.c)} (colonne ${col(o.x)}, ligne ${lig(lv, o.y) - 1}) hors de portée : aucune suite de sauts de la physique réelle ne l'atteint`);
  const manque = f.length;
  const diag = () => {
    const non = lv.sols.map((s, i) => [s, i]).filter(([s, i]) => !sans.segAtteints.has(i) && s.c !== '~');
    if (non.length) f.push('plateformes jamais atteintes : ' + non.map(([s]) => `ligne ${lig(lv, s.y)} colonnes ${col(s.a)}-${col(s.b - 1)}`).join(' ; '));
    f.push(`point le plus à droite atteint en se posant : colonne ${col(sans.abscisseMax)} sur ${lv.largeur / T}. Cherche l'écart qui dépasse la portée de saut (voir physique.json, mesures).`);
  };
  if (!sans.fin && manque) { f.push('conséquence : la radio R ne s\'ouvre qu\'avec toutes les cartouches, elle est donc inatteignable tant qu\'une cartouche l\'est'); diag(); }
  else if (!sans.fin) {
    f.push(`radio R (colonne ${col(lv.radio.x)}, ligne ${lig(lv, lv.radio.y) - 1}) inatteignable, même sans pièges`);
    diag();
  } else if (!avec.fin) {
    f.push('piège inévitable : sans les pièges la radio est atteignable, avec elle ne l\'est plus. Un piège couvre tous les points d\'appui d\'un passage obligatoire (zone mortelle de 20 u de large sur 7 u de haut).');
  } else {
    for (const o of lv.objets) if (!(avec.prisUnion & o.bit)) f.push(`cartouche ${nom(o.c)} atteignable seulement en traversant un piège`);
  }
  if (f.length === 0) {
    infos.push(`atteignable : ${avec.etats} états de physique explorés`);
    const pts = lv.total + (n.ennemis || []).length;
    if (pts < 4) infos.push(`avertissement : ${pts} points possibles (cartouches + ennemis) : le palier Chonk demande 4`);
  }
  return { fautes: f, infos };
}

export function verifierNiveau(n) {
  let f = verifierStructure(n);
  if (f.length) return { fautes: f, infos: [] };
  const lv = construire(n);
  f = verifierElements(n, lv);
  if (f.length) return { fautes: f, infos: [] };
  return verifierAtteignable(n);
}

export function verifierFichier(fichier) {
  let j;
  try { j = JSON.parse(fs.readFileSync(fichier, 'utf8')); } catch (err) { return { fautes: ['JSON illisible : ' + err.message], infos: [] }; }
  if (j.type === 'sprite') return { fautes: verifierSprite(j), infos: [] };
  if (j.type === 'niveau') return verifierNiveau(j);
  return { fautes: [`champ "type" absent ou inconnu ("${j.type}") : attendu "sprite" ou "niveau"`], infos: [] };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (!args.length) { console.error('Usage : node verifier.mjs fichier.json [autre.json ...]'); process.exit(2); }
  let mauvais = 0;
  for (const a of args) {
    const r = verifierFichier(a);
    if (r.fautes.length) { mauvais++; console.log(`REFUSÉ ${a}`); r.fautes.forEach(x => console.log('  - ' + x)); }
    else { console.log(`OK     ${a}`); r.infos.forEach(x => console.log('  . ' + x)); }
  }
  console.log(mauvais ? `${mauvais} fichier(s) refusé(s) sur ${args.length}` : `${args.length} fichier(s) accepté(s)`);
  process.exit(mauvais ? 1 : 0);
}
