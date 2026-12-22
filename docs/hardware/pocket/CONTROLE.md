# Pocket 01 · Contrôle des pièces avant impression

**Décision de montage** — La coque centrée passe le contrôle numérique ci-dessous. Imprimer d’abord les deux témoins et mesurer les composants réels. La console de table fonctionne sur secteur dans le scénario prévu. La croix et les deux disques sont des pièces collées. Les commandes de jeu passent par le tactile ou une manette externe.

## Refaire le contrôle

Placer `verifier.py` près des dix STL de l’édition centrée, après extraction. En présence de `pocket.zip` dans le même dossier, le contrôle vérifie aussi l’identité binaire de chaque STL avec son entrée d’archive. La présence de l’archive est facultative. Ce script lit directement les triangles livrés, indépendamment du générateur de pièces.

```sh
python -m pip install numpy==2.3.5 manifold3d==4.0.0
python -X utf8 verifier.py
```

[Journal de mesure](mesures.txt) produit sur Windows avec Python 3.12. Le contrôle s’arrête en cas d’erreur. Les cotes sont en millimètres.

## Ce que couvre le contrôle

- Les dix STL sont des volumes fermés d’un seul tenant. Les deux témoins et le guide ne restent pas dans la console.
- Les neuf pièces imprimées du montage, quatre tiges M3, huit bandes de mousse et cinq gabarits d’électronique donnent 26 volumes. Aucune des 325 paires ne dépasse 0,001 mm³ d’intersection. Ce seuil numérique tolère l’arrondi des sommets STL.
- Le corps mesure 184 × 112 × 48,2 hors décors, vis et pieds. Les pieds inclinés à 16° sont centrés à ±56. La gorge théorique de 49,4 laisse 1,2 au total. Contrôler le maintien au toucher.
- La descente rectiligne du châssis par-dessus le dos d’écran, la carte, le refroidisseur et le bloc de ports reste libre pour les quatre enveloppes étudiées. Deux volumes de passage latéraux de 48 × 60 × 20 et un volume supérieur de 90 × 48 × 16 sont dégagés dans la coque. Ce sont des sondes géométriques. Elles ne valident ni la forme des prises, ni le trajet des câbles.
- Cinq contre-épreuves déclenchent bien la détection. Le déplacement de 1 mm du verre, d’un pied, d’un bouton ou de la grille provoque une interférence. Un refroidisseur relevé de 11 mm touche également la grille.

## Hypothèses et réserves

Le repère a pour origine le centre de la façade. X pointe vers la droite en vue avant, Y vers le haut et Z vers le dos. Les documents du fabricant donnent des cotes indicatives.

| Élément | Modèle vérifié | Contrôle sur pièces réelles |
|---|---|---|
| [Touch Display 2, 5 pouces](https://pip-assets.raspberrypi.com/categories/1083-raspberry-pi-touch-display-2/documents/RP-009106-MM-8-touch-display-2-product-brief.pdf#page=4) | Verre 143,4 × 91,46 R5, face à Z 3,8. Dos simplifié et centré de 122,74 × 72,96 jusqu’à Z 19,7. | Mesurer le bord de la vitre. Les 0,7 de lentille et deux mousses de 0,6 occupent exactement la butée de 1,9. Contrôler sans serrer ni courber le verre. |
| [Raspberry Pi 5](https://pip-assets.raspberrypi.com/categories/892-raspberry-pi-5/documents/RP-008347-DS-1-raspberry-pi-5-mechanical-drawing.pdf) | Carte 85 × 56 centrée à X 18,79. USB-A à gauche en vue arrière. Hypothèses de carte épaisse de 1,6 et bloc de ports 18 × 55 × 16,5. | Mesurer la carte montée sur ses quatre entretoises, les connecteurs et l’accès à la microSD. La réserve au-dessus du bloc supposé est de 7,2. |
| [Active Cooler](https://datasheets.raspberrypi.com/cooling/raspberry-pi-active-cooler-mechanical-drawing.pdf) | Enveloppe 63,5 × 42,5 × 13,7. Centre XY estimé à (8, 3). Une carte à Z 19,7 avec une épaisseur de 1,6 et un refroidisseur posé à plat laisserait 10 jusqu’à la grille. | Déduire tout décalage d’appui sur les puces, les coussinets et les fixations. Vérifier la hauteur montée et le libre passage de l’air. |

## Avant fermeture

Suivre [le guide du kit](assembly.txt) et la [documentation du constructeur](https://www.raspberrypi.com/documentation/accessories/touch-display-2.html). Présenter hors tension le montage avec les vraies nappes, l’alimentation GPIO de l’écran et les prises prévues. Vérifier l’insertion et le retrait des fiches, le dégagement de la nappe DSI, les câbles du ventilateur, le jeu des pieds et la prise des quatre écrous borgnes. Les tiges sont contrôlées sans leurs têtes, rondelles ni écrous. Si un appui ou un pincement apparaît, garder le montage ouvert et reprendre les cotes. La stabilité, le refroidissement, le tactile, la fluidité des jeux et l’impression elle-même restent à vérifier sur un exemplaire physique.
