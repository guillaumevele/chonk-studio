#!/usr/bin/env node
// Local pixel art and game tools for Le Chonk.
// pour le jeu de plateforme pixel art « Radio retour ».
// Transport : stdio. SDK officiel @modelcontextprotocol/sdk.

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { writeFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

import {
  PALETTES,
  PHYSIQUE,
  PORTEE_SAUT,
  PORTEE_REBOND,
  LEGENDE,
  SPRITES_JEU,
  NIVEAU_REFERENCE,
  TUILE,
} from './game-data.js';
import { encoderPNG, rendreSprite, rendreNiveau } from './png.js';
import { nameField } from '../studio/identity.js';
import { creerPersonnage } from './generateur-personnage.js';
import { creerNiveau, validerNiveau } from './niveaux.js';
import { genererEvolution, rendreEvolution } from './animation.js';
import { creerPaysage } from './paysage.js';
import { PALETTE_MISTRAL, creerPersonnageMistral, motifBlocsMistral } from './style-ember.js';
import { themeField } from './theme.js';
import { instructions } from '../studio/director.js';
import { outputRoot } from './output.js';
import { registerCreation } from './create.js';
import { critiquerSprite, critiquerNiveau } from './critique.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const RACINE = join(__dirname, '..');
const DOSSIER_SORTIES = outputRoot(process.env.CHONK_OUTPUT, 'sorties');

const filename = z.string().regex(/^[A-Za-z0-9_-]{1,80}$/).describe('File stem, letters, digits, underscores or hyphens.');
const theme = themeField(['chonk','echo','ember']).optional().describe('Color theme, default chonk.');
const rows = z.array(z.string().min(1).max(120)).min(1).max(32);
const colors = z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).length(4).optional().describe('Four hex colors.');
const themes = {...PALETTES, ember:{nom:'Braise', couleurs:[...PALETTE_MISTRAL.couleurs].reverse()}};
function outputDir() {
  mkdirSync(DOSSIER_SORTIES,{recursive:true});
  return mkdtempSync(join(DOSSIER_SORTIES,'art-'));
}

const COULEURS_CASES = {
  '#': '#3A3A38',
  '=': '#B9B9B4',
  '@': '#FA500F',
  'R': '#FFAF01',
  'V': '#76DCCA',
  'S': '#FFF3C4',
  'B': '#FA500F',
  '~': '#486DAE',
};

const serveur = new McpServer({
  name: 'chonk-mcp',
  version: '2.2.0',
}, {instructions:instructions.join(' ')});

const studioOnly=process.env.CHONK_PROFILE==='studio';
registerCreation(serveur,DOSSIER_SORTIES,studioOnly);
if(!studioOnly){
// --- Outil : palette -------------------------------------------------------

serveur.tool(
  'palette',
  'List color themes from dark to light.',
  {},
  async () => ({
    content: [
      {
        type: 'text',
        text: JSON.stringify(
          {
            themes,
          },
          null, 2
        ),
      },
    ],
  })
);

// --- Outil : lister_sprites ------------------------------------------------

serveur.tool(
  'lister_sprites',
  'List built-in sprites, dimensions and palettes.',
  {},
  async () => {
    const liste = Object.entries(SPRITES_JEU).map(([id, s]) => ({
      id,
      nom: s.nom,
      source: s.source,
      largeur: s.largeur,
      hauteur: s.hauteur,
      palette: s.palette,
    }));
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              sprites: liste,
              commentaire: `${liste.length} sprites extraits du code source du jeu (u1.poses dans index.html, p.pixels dans bleu.html).`,
            },
            null, 2
          ),
        },
      ],
    };
  }
);

// --- Outil : infos_jeu -----------------------------------------------------

serveur.tool(
  'infos_jeu',
  'Read the original grid physics, tile legend and sample level.',
  {},
  async () => ({
    content: [
      {
        type: 'text',
        text: JSON.stringify(
          {
            physique: PHYSIQUE,
            porteeSaut: PORTEE_SAUT,
            porteeRebond: PORTEE_REBOND,
            legende: LEGENDE,
            tuilePx: TUILE,
            niveauReference: NIVEAU_REFERENCE,
            commentaire: 'Constantes extraites de la fonction A1 (physique) et de la grille du niveau « Radio retour » dans index.html.',
          },
          null, 2
        ),
      },
    ],
  })
);

// --- Outil : creer_personnage ----------------------------------------------

serveur.tool(
  'creer_personnage',
  'Generate a preset sprite using French keywords such as chaton, monstre or ailes.',

  {
    nom:nameField.optional().describe('Stable name for an original 18 x 16 Studio character. Omit to use the classic preset.'),
    description: z.string().max(4096,'Description limited to 4096 characters. Shorten it and retry.').describe('French character keywords.'),
    palette: theme,
    nom_fichier: filename.optional(),
  },
  async ({ description, palette, nom, nom_fichier }) => {
    let perso;
    if (nom) {
      perso = creerPersonnage(description, palette, nom);
      if (palette === 'ember') perso.palette = themes.ember.couleurs;
    } else if (palette === 'ember') {
      perso = creerPersonnageMistral(description);
    } else {
      perso = creerPersonnage(description, palette);
    }

    let cheminPng = null;
    if (nom_fichier) {
      const dir = outputDir();
      const { largeur, hauteur, rgba } = rendreSprite(perso.pixels, perso.palette, 12, '#1F1F1F');
      const png = encoderPNG(largeur, hauteur, rgba);
      cheminPng = join(dir, `${nom_fichier}.png`);
      writeFileSync(cheminPng, png);
    }

    const commentaire =
      `Personnage « ${perso.type} » généré en ${perso.largeur}×${perso.hauteur} ` +
      `avec la palette ${perso.paletteNom ?? palette ?? (nom ? 'du nom' : 'chonk')}. ` +
      (cheminPng ? `Aperçu rendu dans ${cheminPng}.` : 'Pas d\'aperçu demandé.');

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              ...(nom ? {nom, accessoire:perso.accessoire} : {}),
              type: perso.type,
              largeur: perso.largeur,
              hauteur: perso.hauteur,
              palette: perso.palette,
              pixels: perso.pixels,
              png: cheminPng,
              commentaire,
            },
            null, 2
          ),
        },
      ],
    };
  }
);

// --- Outil : creer_niveau --------------------------------------------------

serveur.tool(
  'creer_niveau',
  'Generate a legacy grid from a description and difficulty. For playable exports use start.',
  {
    description: z.string().max(4096,'Description limited to 4096 characters. Shorten it and retry.').describe('Course description.'),
    difficulte: z.number().int().min(1).max(3).describe('1 easy, 2 medium, 3 hard.'),
    nom_fichier: filename.optional(),
  },
  async ({ description, difficulte, nom_fichier }) => {
    const niveau = creerNiveau(description, difficulte);
    const validation = validerNiveau(niveau.grille);

    let cheminPng = null;
    if (nom_fichier) {
      const dir = outputDir();
      const { largeur, hauteur, rgba } = rendreNiveau(niveau.grille, COULEURS_CASES, 3, TUILE);
      const png = encoderPNG(largeur, hauteur, rgba);
      cheminPng = join(dir, `${nom_fichier}.png`);
      writeFileSync(cheminPng, png);
    }

    const commentaire =
      `Niveau ${niveau.largeur}×${niveau.hauteur} généré (difficulté ${difficulte}). ` +
      `Validation : ${validation.valide ? 'VALIDE' : 'INVALIDE'}` +
      (validation.erreurs.length > 0 ? ` / ${validation.erreurs.length} erreur(s).` : '.') +
      (cheminPng ? ` Aperçu dans ${cheminPng}.` : '');

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              grille: niveau.grille,
              largeur: niveau.largeur,
              hauteur: niveau.hauteur,
              difficulte: niveau.difficulte,
              validation,
              png: cheminPng,
              commentaire,
            },
            null, 2
          ),
        },
      ],
    };
  }
);

// --- Outil : valider_niveau ------------------------------------------------

serveur.tool(
  'valider_niveau',
  'Estimate legacy grid reachability. Use validate_creation for console courses.',
  {
    grille: rows.describe('Legacy grid rows.'),
  },
  async ({ grille }) => {
    const validation = validerNiveau(grille);
    const commentaire = validation.valide
      ? `Niveau valide : ${validation.details.nbSegmentsAccessibles}/${validation.details.nbSegmentsSol} segments accessibles, ${validation.details.nbCollectibles} collectible(s).`
      : `Niveau invalide : ${validation.erreurs.length} erreur(s) / ${validation.erreurs.join('; ')}`;
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({ ...validation, commentaire }, null, 2),
        },
      ],
    };
  }
);

// --- Outil : apercu_png ----------------------------------------------------

serveur.tool(
  'apercu_png',
  'Write a scaled PNG of a sprite or grid.',
  {
    type: z.enum(['sprite', 'niveau']).describe('Preview type.'),
    donnees: rows.describe('Pixel or tile rows.'),
    palette: colors,
    echelle: z.number().int().min(1).max(32).optional().describe('Integer pixel scale.'),
    nom_fichier: filename,
  },
  async ({ type, donnees, palette, echelle, nom_fichier }) => {
    const dir = outputDir();
    let resultat;

    if (type === 'sprite') {
      const pal = palette ?? PALETTES.chonk.couleurs;
      const ech = echelle ?? 8;
      resultat = rendreSprite(donnees, pal, ech, '#1F1F1F');
    } else {
      const ech = echelle ?? 3;
      if (Math.max(...donnees.map(row=>row.length))*donnees.length*(ech*TUILE)**2 > 8_000_000) throw Error('Reduce scale: maximum 8 megapixels.');
      resultat = rendreNiveau(donnees, COULEURS_CASES, ech, TUILE);
    }

    const png = encoderPNG(resultat.largeur, resultat.hauteur, resultat.rgba);
    const cheminPng = join(dir, `${nom_fichier}.png`);
    writeFileSync(cheminPng, png);

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              chemin: cheminPng,
              largeur: resultat.largeur,
              hauteur: resultat.hauteur,
              type,
              commentaire: `Aperçu ${type} rendu en ${resultat.largeur}×${resultat.hauteur}px dans ${cheminPng}.`,
            },
            null, 2
          ),
        },
      ],
    };
  }
);

// --- Outil : animer_evolution ----------------------------------------------

serveur.tool(
  'animer_evolution',
  'Write a character evolution as a sprite sheet, animated PNG and JSON timeline.',


  {
    description: z.string().max(4096,'Description limited to 4096 characters. Shorten it and retry.').describe('Base character keywords.'),
    palette: theme,
    nom_fichier: filename,
    echelle: z.number().int().min(1).max(16).optional().describe('Scale, default 6.'),
  },
  async ({ description, palette = 'chonk', nom_fichier, echelle = 6 }) => {
    const dir = outputDir();

    let evolution;
    if (palette === 'ember') {
      // Générer avec le style Mistral
      evolution = genererEvolution(description, 'chonk', PALETTE_MISTRAL.couleurs);
      // Remplacer les pixels par la version Mistral
      const { convertirVersMistral } = await import('./style-ember.js');
      evolution.frames = evolution.frames.map((f) => convertirVersMistral(f));
      evolution.palette = PALETTE_MISTRAL.couleurs;
      evolution.timeline.palette = PALETTE_MISTRAL.couleurs;
      evolution.timeline.frames = evolution.timeline.frames.map((fr, i) => ({
        ...fr,
        pixels: evolution.frames[i],
      }));
    } else {
      evolution = genererEvolution(description, palette);
    }

    const resultat = rendreEvolution(evolution, nom_fichier, dir, echelle);

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              ...resultat,
              timeline: evolution.timeline,
              commentaire: resultat.commentaire,
            },
            null, 2
          ),
        },
      ],
    };
  }
);

// --- Outil : creer_paysage -------------------------------------------------

serveur.tool(
  'creer_paysage',
  'Generate four pixel-art parallax layers and a composite PNG.',

  {
    description: z.string().max(4096,'Description limited to 4096 characters. Shorten it and retry.').describe('Landscape description.'),
    style: themeField(['nature','ember','nuit','chonk']).optional().describe('Theme, default nature.'),
    largeur: z.number().int().min(64).max(1024).optional().describe('Width in pixels, default 320.'),
    hauteur: z.number().int().min(64).max(512).optional().describe('Height in pixels, default 180.'),
    nom_fichier: filename,
  },
  async ({ description, style = 'nature', largeur = 320, hauteur = 180, nom_fichier }) => {
    const dir = outputDir();

    const paysage = creerPaysage(description, { largeur, hauteur, style });
    const png = encoderPNG(paysage.largeur, paysage.hauteur, paysage.compose);
    const cheminPng = join(dir, `${nom_fichier}.png`);
    writeFileSync(cheminPng, png);

    // Rendre aussi chaque couche séparément pour inspection
    const cheminsCouches = {};
    for (const [nom, couche] of Object.entries(paysage.couches)) {
      const h = couche.length;
      const w = couche[0]?.length ?? 0;
      const rgba = new Uint8Array(w * h * 4);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const px = couche[y][x];
          const idx = (y * w + x) * 4;
          rgba[idx] = px[0];
          rgba[idx + 1] = px[1];
          rgba[idx + 2] = px[2];
          rgba[idx + 3] = px[3];
        }
      }
      // Agrandir ×4 pour visibilité
      const ech = 4;
      const W = w * ech;
      const H = h * ech;
      const grandRgba = new Uint8Array(W * H * 4);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const srcIdx = (Math.floor(y / ech) * w + Math.floor(x / ech)) * 4;
          const dstIdx = (y * W + x) * 4;
          grandRgba[dstIdx] = rgba[srcIdx];
          grandRgba[dstIdx + 1] = rgba[srcIdx + 1];
          grandRgba[dstIdx + 2] = rgba[srcIdx + 2];
          grandRgba[dstIdx + 3] = rgba[srcIdx + 3];
        }
      }
      const pngCouche = encoderPNG(W, H, grandRgba);
      const cheminCouche = join(dir, `${nom_fichier}-couche-${nom}.png`);
      writeFileSync(cheminCouche, pngCouche);
      cheminsCouches[nom] = cheminCouche;
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(
            {
              png: cheminPng,
              couches: cheminsCouches,
              largeur: paysage.largeur,
              hauteur: paysage.hauteur,
              style: paysage.style,
              palette: paysage.palette,
              commentaire: paysage.commentaire,
            },
            null, 2
          ),
        },
      ],
    };
  }
);

// --- Outil : critiquer -----------------------------------------------------

serveur.tool(
  'critiquer',
  'Score a sprite or grid and suggest improvements.',

  {
    type: z.enum(['sprite', 'niveau']).describe('Review type.'),
    donnees: rows.describe('Pixel or tile rows.'),
    palette: colors,
    palette_attendue: z.enum(['chonk', 'echo']).optional().describe('Reference theme, default chonk.'),
  },
  async ({ type, donnees, palette, palette_attendue = 'chonk' }) => {
    let critique;
    if (type === 'sprite') {
      const pal = palette ?? PALETTES[palette_attendue]?.couleurs ?? PALETTES.chonk.couleurs;
      critique = critiquerSprite(donnees, pal, palette_attendue);
    } else {
      critique = critiquerNiveau(donnees);
    }

    const commentaire =
      `Critique ${type} : note ${critique.note}/10. ` +
      `${critique.pointsForts.length} point(s) fort(s), ${critique.pointsFaibles.length} point(s) faible(s), ` +
      `${critique.suggestions.length} suggestion(s).`;

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({ ...critique, commentaire }, null, 2),
        },
      ],
    };
  }
);

// Theme previews

serveur.tool(
  'theme',
  'Draw a character, a block pattern or both in a selected theme.',

  {
    style: theme,
    type: z.enum(['personnage', 'motif', 'les-deux']).describe('Output selection.'),
    description: z.string().max(4096,'Description limited to 4096 characters. Shorten it and retry.').optional().describe('Character keywords.'),
    largeur: z.number().int().min(8).max(256).optional().describe('Pattern width, default 64.'),
    hauteur: z.number().int().min(8).max(256).optional().describe('Pattern height, default 64.'),
    nom_fichier: filename,
  },
  async ({ style = 'chonk', type, description = 'un chaton', largeur = 64, hauteur = 64, nom_fichier }) => {
    const dir = outputDir();
    const resultat = { palette: themes[style], fichiers: {} };

    if (type === 'personnage' || type === 'les-deux') {
      const perso = creerPersonnage(description, style === 'ember' ? 'chonk' : style);
      perso.palette = themes[style].couleurs;
      const { largeur: w, hauteur: h, rgba } = rendreSprite(perso.pixels, perso.palette, 12, '#1F1F1F');
      const png = encoderPNG(w, h, rgba);
      const chemin = join(dir, `${nom_fichier}-personnage.png`);
      writeFileSync(chemin, png);
      resultat.fichiers.personnage = chemin;
      resultat.personnage = {
        type: perso.type,
        pixels: perso.pixels,
        largeur: perso.largeur,
        hauteur: perso.hauteur,
      };
    }

    if (type === 'motif' || type === 'les-deux') {
      const motif = motifBlocsMistral(largeur, hauteur, 8);
      const paletteMotif = themes[style].couleurs;
      const { largeur: w, hauteur: h, rgba } = rendreSprite(motif, paletteMotif, 4);
      const png = encoderPNG(w, h, rgba);
      const chemin = join(dir, `${nom_fichier}-motif.png`);
      writeFileSync(chemin, png);
      resultat.fichiers.motif = chemin;
    }

    resultat.commentaire =
      `Style ${style} généré : palette ${themes[style].couleurs.join(' → ')}. ` +
      `Fichiers : ${Object.values(resultat.fichiers).join(', ')}.`;

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(resultat, null, 2),
        },
      ],
    };
  }
);

}

// --- Démarrage -------------------------------------------------------------

async function main() {
  // Allow the 14 MiB regression input to reach validation. Keep a hard cap
  // on the transport independently of the much smaller description limit.
  const transport = new StdioServerTransport(process.stdin,process.stdout,{maxBufferSize:20*1024*1024});
  await serveur.connect(transport);
  console.error('Serveur MCP Chonk v2.2.0 démarré (stdio).');
}

main().catch((err) => {
  console.error('Erreur fatale :', err);
  process.exit(1);
});
