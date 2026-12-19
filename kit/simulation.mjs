// Port du moteur de mouvement de Radio retour (fonction A1 de index.html), piloté par physique.json.
// Vérifié identique image par image au code du jeu par tests/equivalence.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const RACINE = path.dirname(fileURLToPath(import.meta.url));
export const PHYS = JSON.parse(fs.readFileSync(path.join(RACINE, 'physique.json'), 'utf8'));
const G = PHYS.gravite.unites_par_image_carre, VMAX = PHYS.gravite.vitesse_chute_max;
const VX = PHYS.mouvement.vitesse_x_unites_par_image, TOL = PHYS.atterrissage.tolerance_x_unites;
const T = PHYS.unite.tuile_unites;

// Construit un niveau exécutable à partir d'un objet niveau (grille de caractères).
export function construire(niv) {
  const c = { niv, largeur: niv.grille[0].length * T, sols: [], objets: [], total: 0, capacite: niv.personnage?.capacite || null };
  niv.grille.forEach((ln, p) => {
    for (let m = 0; m < ln.length; m++) {
      const l = ln[m], x = m * T + T / 2, y = (p + 1) * T;
      if (l === '@') c.depart = { x, y };
      if (l === 'R') c.radio = { x, y };
      if (l === 'V' || l === 'S') c.objets.push({ x, y, c: l, bit: 1 << c.total++ });
      if ('#=B~'.includes(l)) { const a = m; while (ln[m + 1] === l) m++; c.sols.push({ a: a * T, b: (m + 1) * T, y: p * T, c: l }); }
    }
  });
  c.tout = (1 << c.total) - 1;
  return c;
}
export const etatInitial = lv => ({ ...lv.depart, vy: 0, sol: true, dir: 1, pris: 0, temps: PHYS.saut.coyote_images, tampon: 0, marche: false, fin: false });
const solide = (s, e) => s.c !== '~' || e.pris !== 0;

// Une image de jeu. dir : -1, 0, 1 ; saut : appui A cette image. Modifie e.
export function pas(lv, e, dir, saut) {
  if (e.fin) return;
  e.effet = ''; e.marche = !!dir; if (dir) e.dir = dir;
  if (saut) e.tampon = PHYS.saut.tampon_images;
  if (e.tampon > 0 && e.temps > 0) { e.vy = lv.capacite === 'essor' ? PHYS.saut.vy_initial_capacite_essor : PHYS.saut.vy_initial; e.sol = false; e.temps = e.tampon = 0; e.effet = 'saut'; }
  if (e.tampon > 0) e.tampon--;
  if (e.temps > 0) e.temps--;
  e.x = Math.max(10, Math.min(lv.largeur - 10, e.x + dir * VX));
  const avant = e.y;
  e.vy = Math.min(VMAX, e.vy + G); e.y += e.vy; e.sol = false;
  if (e.vy >= 0) {
    for (const s of lv.sols) {
      if (!solide(s, e) || !(e.x >= s.a - TOL && e.x <= s.b + TOL) || avant > s.y || e.y < s.y) continue;
      e.y = s.y;
      if (s.c === 'B') { e.vy = PHYS.rebond_bol.vy; e.effet = 'bol'; e.temps = e.tampon = 0; }
      else { e.vy = 0; e.sol = true; e.temps = PHYS.saut.coyote_images; }
      break;
    }
  }
  if (e.y > PHYS.niveau.chute_mortelle_y) { Object.assign(e, etatInitial(lv), { pris: e.pris, effet: 'retour' }); return; }
  const r = lv.capacite === 'aimant' ? PHYS.collecte.rayon_capacite_aimant_unites : PHYS.collecte.rayon_unites;
  for (const o of lv.objets) if (!(e.pris & o.bit) && Math.abs(o.x - e.x) <= r && Math.abs(o.y - e.y) <= r) { e.pris |= o.bit; e.effet = 'note'; }
  if (e.pris === lv.tout && Math.abs(e.x - lv.radio.x) < PHYS.arrivee.dx && Math.abs(e.y - lv.radio.y) < PHYS.arrivee.dy) { e.fin = true; e.effet = 'fin'; }
}
