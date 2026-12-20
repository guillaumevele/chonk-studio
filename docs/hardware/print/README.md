# Chonk · Étui microSD / microSD case

[Kingston Canvas Select Plus, microSDHC](https://www.kingston.com/en/memory-cards/disco-canvas-select-plus-microsd-card) — 11 × 15 × 1 mm. Toutes les cotes ci-dessous sont nominales, en mm. All dimensions below are nominal, in mm.

## Français

Cartouche de rangement pour une seule carte retirée du lecteur. Le couvercle couvre la carte et coulisse jusqu'à une butée arrière. Aucune connectique. Ne jamais introduire l'étui ou son couvercle dans un lecteur.

**Nomenclature** — 1 bac `chonk_tray.stl` (23 × 25,4 × 6,6), 1 couvercle `chonk_lid.stl` (19,2 × 23,8 × 3,2), PLA pour les deux pièces, une étiquette facultative de 11 × 13 dans le creux de 12 × 14 × 0,4. Aucune vis. Carte exclue.

**Impression et essai**

1. Imprimer séparément à 100 %, faces planes sur le plateau, glissières et poignée vers le haut. Point de départ proposé pour le dépôt de filament, buse de 0,4 et couches de 0,2. Inspecter dans le trancheur le dessous des deux rebords en porte-à-faux de 1,4. Prévoir des supports amovibles si nécessaire. Éliminer résidus, bavures et surépaisseur de première couche.
2. À vide, engager le bord sans poignée du côté de l'encoche de 8. Pousser jusqu'à la butée. Effectuer dix allers-retours avec le doigt sur la poignée. Rejeter toute pièce qui coince, raye ou déraille. Mesurer les jeux avant de les modifier.
3. Essayer à plat avec un gabarit lisse de 11 × 15 × 1. Le logement de 11,8 × 15,8 × 1,4 laisse 0,4 par bord et 0,4 au-dessus, couvercle au repos. Vérifier la fermeture sans pression, puis retirer entièrement le couvercle et soulever le gabarit par l'encoche. Tester ensuite avec une carte sans données importantes.
4. Jeu des rails de 0,3 par côté et 0,4 en hauteur. Recouvrement minimal théorique de 0,8 en butée latérale. Si le coulissement reste serré après nettoyage, augmenter SLIDE par pas de 0,05 pour la largeur ou LIFT pour la hauteur puis régénérer et retester. Ne jamais forcer.

**Limites** — Prototype numérique sans essai physique. Aucun verrou côté ouverture. Conserver à plat dans une boîte fermée pour le transport. Aucune qualification contre les chocs, la poussière, l'eau ou les décharges électrostatiques.

## English

Storage cartridge for one microSD removed from its reader. The lid shields the card and slides against a rear stop. No electrical interface. Never insert either printed part into a reader.

**Bill of materials** — 1 tray `chonk_tray.stl` (23 × 25.4 × 6.6), 1 lid `chonk_lid.stl` (19.2 × 23.8 × 3.2), PLA for both parts, optional 11 × 13 label in the 12 × 14 × 0.4 recess. No screws. Card excluded.

**Print and test**

1. Print separately at 100%, flat faces down, rails and grip up. Suggested FDM starting point is a 0.4 nozzle and 0.2 layers. Preview the two 1.4 rail overhangs in the slicer. Use removable supports if needed. Clear residue, burrs and first-layer flare.
2. With the tray empty, insert the plain end of the lid from the 8-wide notch. Slide to the rear stop. Use the finger grip for ten full cycles. Reject binding, scratches or derailment. Measure actual clearance before adjusting.
3. Test on a flat surface with a smooth 11 × 15 × 1 blank. The 11.8 × 15.8 × 1.4 pocket allows 0.4 per edge and 0.4 above with the lid resting on its seat. Check that the lid closes without pressure. Remove the lid completely and lift the blank through the notch. Then test with a spare card without important data.
4. Rail clearance is 0.3 per side with 0.4 vertical play. Theoretical minimum overlap at maximum lateral displacement is 0.8. If still tight after cleaning, increase SLIDE for width or LIFT for height in 0.05 increments, regenerate and retest. Never force it.

**Limits** — Digital prototype without physical testing. No latch at the open end. Transport flat inside a closed box. No impact, dust, water or electrostatic discharge rating.

## Régénération / Regeneration

Modifier les constantes en tête de `chonk.py`. Depuis ce dossier, la commande suivante réécrit les deux STL et contrôle les fichiers relus (arêtes opposées, continuité des sommets, coque unique, volume positif, dimensions et jeux par coupes). Python 3 standard, sans option -O.

Edit the constants at the top of `chonk.py`. From this folder, run the command below to overwrite both STL files and check the exported meshes (opposite edge pairs, vertex continuity, single shell, positive volume, dimensions and sectional clearances). Standard Python 3 without -O.

```sh
python3 chonk.py
```
