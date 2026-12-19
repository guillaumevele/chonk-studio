// Outil de critique : relit un sprite ou un niveau contre la direction artistique
// du jeu « Radio retour » et dit quoi corriger.

import { PALETTES, PORTEE_SAUT, TUILE, LEGENDE } from './game-data.js';

// --- Critique de sprite ----------------------------------------------------

/**
 * Critique un sprite (grille de pixels) contre la direction artistique du jeu.
 * @param {string[]} pixels - grille de pixels
 * @param {string[]} palette - palette hex utilisée
 * @param {string} paletteAttendue - 'chonk' ou 'echo'
 * @returns {{note: number, pointsForts: string[], pointsFaibles: string[], suggestions: string[]}}
 */
export function critiquerSprite(pixels, palette, paletteAttendue = 'chonk') {
  const pointsForts = [];
  const pointsFaibles = [];
  const suggestions = [];
  let note = 10;

  const hauteur = pixels.length;
  const largeur = Math.max(...pixels.map((l) => l.length));

  // 1. Dimensions : les sprites du jeu font environ 16-24 px de large, 14-19 px de haut
  if (largeur < 8 || largeur > 32) {
    pointsFaibles.push(`Largeur ${largeur}px hors de la fourchette du jeu (8-32px).`);
    suggestions.push('Réduire ou agrandir le sprite pour rester dans les proportions du jeu.');
    note -= 2;
  } else {
    pointsForts.push(`Largeur ${largeur}px dans les proportions du jeu.`);
  }

  if (hauteur < 8 || hauteur > 24) {
    pointsFaibles.push(`Hauteur ${hauteur}px hors de la fourchette du jeu (8-24px).`);
    suggestions.push('Ajuster la hauteur pour correspondre aux standards du jeu.');
    note -= 2;
  } else {
    pointsForts.push(`Hauteur ${hauteur}px correcte.`);
  }

  // 2. Palette : vérifier que les couleurs correspondent à la palette attendue
  const paletteJeu = PALETTES[paletteAttendue]?.couleurs ?? PALETTES.chonk.couleurs;
  const paletteNormalisee = palette.map((c) => c.toUpperCase());
  const paletteJeuNormalisee = paletteJeu.map((c) => c.toUpperCase());

  const couleursIdentiques = paletteNormalisee.filter((c) => paletteJeuNormalisee.includes(c)).length;
  if (couleursIdentiques === palette.length) {
    pointsForts.push('Palette identique à celle du jeu.');
  } else if (couleursIdentiques > 0) {
    pointsFaibles.push(`Seulement ${couleursIdentiques}/${palette.length} couleurs de la palette du jeu.`);
    suggestions.push(`Utiliser exactement la palette ${paletteAttendue} : ${paletteJeu.join(', ')}.`);
    note -= 1;
  } else {
    pointsFaibles.push('Aucune couleur de la palette du jeu utilisée.');
    suggestions.push(`Adopter la palette ${paletteAttendue} pour rester cohérent avec le jeu.`);
    note -= 3;
  }

  // 3. Contour : les sprites du jeu ont un contour sombre (index 0)
  const texte = pixels.join('');
  const nbContour = (texte.match(/0/g) || []).length;
  const nbTotal = texte.replace(/\./g, '').length;
  const ratioContour = nbTotal > 0 ? nbContour / nbTotal : 0;

  if (ratioContour < 0.05) {
    pointsFaibles.push('Presque pas de contour (index 0). Les sprites du jeu ont un contour marqué.');
    suggestions.push('Ajouter un contour sombre (index 0) autour de la silhouette pour la lisibilité.');
    note -= 2;
  } else if (ratioContour > 0.5) {
    pointsFaibles.push('Trop de contour : la silhouette est noyée.');
    suggestions.push('Réduire le contour pour laisser respirer les couleurs de corps.');
    note -= 1;
  } else {
    pointsForts.push(`Contour présent (${Math.round(ratioContour * 100)}% des pixels).`);
  }

  // 4. Lisibilité : vérifier qu'il y a assez de contraste (pixels non transparents)
  const nbRemplis = nbTotal;
  const ratioRemplissage = nbRemplis / (largeur * hauteur);
  if (ratioRemplissage < 0.15) {
    pointsFaibles.push(`Sprite très creux (${Math.round(ratioRemplissage * 100)}% rempli).`);
    suggestions.push('Étoffer la silhouette pour une meilleure présence à l\'écran.');
    note -= 1;
  } else if (ratioRemplissage > 0.85) {
    pointsFaibles.push(`Sprite très dense (${Math.round(ratioRemplissage * 100)}% rempli), manque d\'air.`);
    suggestions.push('Aérer le sprite, laisser des espaces transparents.');
    note -= 1;
  } else {
    pointsForts.push(`Bon remplissage (${Math.round(ratioRemplissage * 100)}%).`);
  }

  // 5. Symétrie (bonus) : les personnages du jeu sont plutôt symétriques
  let symétrique = true;
  for (let y = 0; y < hauteur; y++) {
    const ligne = pixels[y].padEnd(largeur, '.');
    for (let x = 0; x < Math.floor(largeur / 2); x++) {
      const gauche = ligne[x];
      const droite = ligne[largeur - 1 - x];
      // On tolère les différences de couleur mais pas de présence/absence
      if ((gauche === '.') !== (droite === '.')) {
        symétrique = false;
        break;
      }
    }
    if (!symétrique) break;
  }
  if (symétrique) {
    pointsForts.push('Silhouette symétrique, cohérente avec les personnages du jeu.');
  } else {
    suggestions.push('Envisager une silhouette plus symétrique (sauf queue ou accessoire asymétrique volontaire).');
  }

  // 6. Utilisation des 4 couleurs
  const couleursUtilisees = new Set(texte.replace(/\./g, '').split(''));
  if (couleursUtilisees.size < 3) {
    pointsFaibles.push(`Seulement ${couleursUtilisees.size} couleurs utilisées sur 4 possibles.`);
    suggestions.push('Exploiter les 4 couleurs de la palette pour plus de profondeur (contour, corps, highlight, crème).');
    note -= 1;
  } else {
    pointsForts.push(`${couleursUtilisees.size} couleurs utilisées sur 4.`);
  }

  return {
    note: Math.max(0, note),
    pointsForts,
    pointsFaibles,
    suggestions,
  };
}

// --- Critique de niveau ----------------------------------------------------

/**
 * Critique un niveau contre les principes de level design du jeu.
 * @param {string[]} grille - grille du niveau
 * @returns {{note: number, pointsForts: string[], pointsFaibles: string[], suggestions: string[]}}
 */
export function critiquerNiveau(grille) {
  const pointsForts = [];
  const pointsFaibles = [];
  const suggestions = [];
  let note = 10;

  const texte = grille.join('');
  const largeur = Math.max(...grille.map((l) => l.length));
  const hauteur = grille.length;

  // 1. Dimensions
  if (hauteur !== 15) {
    pointsFaibles.push(`Hauteur ${hauteur} lignes au lieu de 15 (standard du jeu).`);
    suggestions.push('Utiliser 15 lignes pour correspondre au format du jeu (144px / 16px par tuile + marge).');
    note -= 1;
  } else {
    pointsForts.push('Hauteur standard de 15 lignes.');
  }

  if (largeur < 40) {
    pointsFaibles.push(`Niveau très court (${largeur} cases).`);
    suggestions.push('Allonger le niveau pour offrir un vrai parcours.');
    note -= 1;
  } else if (largeur > 120) {
    pointsFaibles.push(`Niveau très long (${largeur} cases), risque de fatigue.`);
    suggestions.push('Envisager de raccourcir ou de découper en plusieurs niveaux.');
    note -= 1;
  } else {
    pointsForts.push(`Longueur ${largeur} cases correcte.`);
  }

  // 2. Éléments présents
  const nbDepart = (texte.match(/@/g) || []).length;
  const nbRadio = (texte.match(/R/g) || []).length;
  const nbV = (texte.match(/V/g) || []).length;
  const nbS = (texte.match(/S/g) || []).length;
  const nbBols = (texte.match(/B/g) || []).length;
  const nbPlateformes = (texte.match(/=/g) || []).length;
  const nbSol = (texte.match(/#/g) || []).length;

  if (nbDepart !== 1) {
    pointsFaibles.push(`${nbDepart} point(s) de départ (@) au lieu de 1.`);
    note -= 2;
  } else {
    pointsForts.push('Un seul point de départ.');
  }

  if (nbRadio !== 1) {
    pointsFaibles.push(`${nbRadio} radio(s) (R) au lieu de 1.`);
    note -= 2;
  } else {
    pointsForts.push('Une seule radio (objectif clair).');
  }

  const nbCollectibles = nbV + nbS;
  if (nbCollectibles === 0) {
    pointsFaibles.push('Aucune cartouche à collecter : pas d\'objectif intermédiaire.');
    suggestions.push('Ajouter 2 à 4 cartouches (V/S) pour rythmer le parcours.');
    note -= 2;
  } else if (nbCollectibles > 6) {
    pointsFaibles.push(`${nbCollectibles} cartouches, c'est beaucoup.`);
    suggestions.push('Réduire à 4-5 cartouches maximum pour garder le rythme.');
    note -= 1;
  } else {
    pointsForts.push(`${nbCollectibles} cartouche(s) à collecter, bon rythme.`);
  }

  // 3. Variété des plateformes
  if (nbPlateformes === 0 && nbSol < largeur * 2) {
    pointsFaibles.push('Presque pas de plateformes ni de sol : niveau trop vide.');
    suggestions.push('Ajouter des plateformes (=) et du sol (#) pour structurer le parcours.');
    note -= 2;
  } else {
    pointsForts.push(`Structuration : ${nbPlateformes} cases de plateforme, ${nbSol} cases de sol.`);
  }

  // 4. Verticalité : le jeu encourage lexploration verticale
  const lignesAvecContenu = grille.filter((l) => l.replace(/\./g, '').length > 0).length;
  if (lignesAvecContenu < 5) {
    pointsFaibles.push(`Seulement ${lignesAvecContenu} lignes utilisées sur ${hauteur} : niveau trop plat.`);
    suggestions.push('Exploiter la verticalité : plateformes en hauteur, passages en dessous.');
    note -= 1;
  } else {
    pointsForts.push(`Bonne exploitation verticale (${lignesAvecContenu}/${hauteur} lignes utilisées).`);
  }

  // 5. Bols rebondissants
  if (nbBols > 0) {
    pointsForts.push(`${nbBols} bol(s) rebondissant(s) : mécanique avancée présente.`);
  } else if (largeur > 80) {
    suggestions.push('Envisager d\'ajouter un bol (B) pour varier les trajectoires sur un niveau long.');
  }

  // 6. Densité de contenu
  const nbCasesRemplies = texte.replace(/\./g, '').length;
  const ratioDensite = nbCasesRemplies / (largeur * hauteur);
  if (ratioDensite < 0.05) {
    pointsFaibles.push(`Niveau très vide (${Math.round(ratioDensite * 100)}% de cases remplies).`);
    suggestions.push('Densifier le level design : plus de plateformes, d\'obstacles, de collectibles.');
    note -= 2;
  } else if (ratioDensite > 0.4) {
    pointsFaibles.push(`Niveau très dense (${Math.round(ratioDensite * 100)}%), risque d\'illlisibilité.`);
    suggestions.push('Aérer le niveau pour que le joueur lise bien les plateformes.');
    note -= 1;
  } else {
    pointsForts.push(`Densité équilibrée (${Math.round(ratioDensite * 100)}%).`);
  }

  return {
    note: Math.max(0, note),
    pointsForts,
    pointsFaibles,
    suggestions,
  };
}

// Studio uses the cartridge renderer at native resolution. Keep findings
// separate from inspection prompts so a clean check never invents a flaw.
import {physics} from '../studio/physics.js'
import {painter} from '../studio/art.js'
import {ratio,skies} from '../studio/design.js'
import {encoderPng} from '../kit/rendu.mjs'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'

export function inspectCartridge(game,report){
  const checks=[]
  const inspect=(risk,evidence,ok,repair,major=false)=>checks.push({risk,evidence,ok,...(ok?{}:{repair,major})})
  const d=game.direction
  inspect('Unreachable exit',{won:report.won,stopped:report.stopped,impossible:report.impossible},
    report.won&&!report.impossible.length,'Shorten the failed crossing or replace X with p and replay.',true)
  const tracks=game.oneButton?physics(game).levels.map(l=>l.events.map(e=>e.step).join(',')):game.worlds.map(w=>w.track)
  const repeated=tracks.flatMap((track,i)=>tracks.indexOf(track)<i?[i+1]:[])
  inspect('Repeated obstacle sequence',repeated,!repeated.length,game.oneButton?'Vary the melody or number of events.':'Change the marked tracks and their heights.')
  const silent=game.worlds.flatMap((w,i)=>w.music.some(Boolean)?[]:[i+1])
  inspect('Silent lead channel',silent,!silent.length,'Write at least one audible melody note in these worlds.')
  const outside=d?[...new Set([...game.inks,game.weapon?.color].filter(c=>c&&!d.palette.some(s=>s.toLowerCase()===c.toLowerCase())))]:[]
  inspect('Hero or weapon outside the ramp',outside,!outside.length,'Pick hero and weapon inks from direction.palette.')
  const contrast=ratio(game.inks[0],game.inks[2])
  inspect('Hero body blends into outline',contrast,contrast>=2,'Separate hero ink 2 from the outline by at least 2:1.')
  const weak=game.worlds.flatMap((w,i)=>{
    const haze=d&&w.sky===d.sky?d.palette[1]:skies[w.sky][1]
    return Math.max(ratio(game.inks[2],haze),ratio(game.inks[0],haze))<3?[i+1]:[]
  })
  inspect('Silhouette lost against sky',weak,!weak.length,'Change the shadow or sky behind the hero.')
  const frozen=game.frames.slice(2,6).map(f=>f.join('')).filter((v,i,a)=>a.indexOf(v)===i).length
  inspect('Frozen walk cycle',frozen,frozen>=2,'Draw different contact and passing poses.')
  const findings=checks.filter(c=>!c.ok)
  return {checks,findings,blocked:findings.some(x=>x.major)}
}

export function nativeSheet(dir,game){
  const sim=physics(game),width=160*game.worlds.length,height=174
  const pixels=Buffer.alloc(width*height*4)
  let column=0
  const ctx={fillRect(x,y,w,h){
    const rgba=parseInt(this.fillStyle.slice(1)+'ff',16)
    for(let b=Math.max(0,y);b<Math.min(height,y+h);b++)
      for(let a=Math.max(0,x);a<Math.min(160,x+w);a++)pixels.writeUInt32BE(rgba,(b*width+column+a)*4)
  }}
  const art=painter(ctx,game,sim,skies,true)
  for(const [i,w] of art.worlds.entries()){
    column=160*i
    const s=sim.fresh(i)
    art.paint(s,'landscape',120)
    art.sprite(game.hero,32,110)
    ctx.fillStyle=w.palette[10];ctx.fillRect(0,144,160,30)
    ctx.fillStyle=w.palette[1];ctx.fillRect(0,145,160,28)
    for(let j=0;j<7;j++)art.sprite(game.frames[[0,2,3,4,5,6,9][j]],14+j*22,168)
  }
  const image=encoderPng(width,height,pixels)
  const path=dir?join(dir,'native.png'):null
  if(path)writeFileSync(path,image)
  return {...(path?{path}:{data:Buffer.from(image).toString('base64')}),width,height,scale:1,read:'Open at 100%. Inspect silhouettes, floor seams, rain under roofs, palette and walk contacts. Report observed flaws and correct major ones before delivery.'}
}
