# Pocket 01 · Du fichier à l’objet

[Retour à Pocket Studio](../README.fr.md) · [English](BUILD.md) · [Ouvrir le configurateur de coque](https://guillaumevele.github.io/chonk-studio/hardware/pocket/index.html?lang=fr)

**Commence par le jeu.** Emporte ton ordinateur chez un ami, coupe la connexion et ouvre le fichier HTML exporté dans un navigateur. Passe-lui les commandes. Garde le projet JSON pour créer la cartouche suivante sans refaire la console.

[![Pocket 01 sur son support et détail des couches de la coque](pocket/pocket-01.jpg)](hardware/pocket/assembly.txt)

## Ce que permettent les plans

Le film imagine une console portable avec un joystick. Les pièces du dépôt correspondent à un **modèle de table sur secteur**. La croix et les deux boutons sont des décors fixes. Les commandes prévues sont tactiles. Il n’y a ni batterie, ni lecteur de cartouches fonctionnel, ni installation automatique.

**Le prototype est numérique.** L’ajustement des pièces, la température, l’alignement du tactile et la fluidité du jeu restent à vérifier sur un exemplaire physique. Vérifie les cotes et la disponibilité du matériel avant tout achat ou impression. Pour un cadeau aujourd’hui, privilégie [le jeu et sa carte](https://guillaumevele.github.io/chonk-studio/pocket/gift.html?lang=fr). Réserve la manipulation de l’électronique ouverte et des petites pièces au prototypage encadré par un adulte.

## Matériel pour un prototype de table

| Élément | Quantité et usage |
| --- | --- |
| Ordinateur | Un [Raspberry Pi 5](https://www.raspberrypi.com/products/raspberry-pi-5/) et un refroidisseur actif compatible |
| Écran | Un [Touch Display 2](https://www.raspberrypi.com/products/touch-display-2/) de **5 pouces**, la nappe pour Pi 5, le câble GPIO et les quatre vis M2,5 du kit |
| Alimentation et stockage | Alimentation USB-C officielle Pi 5, une microSD avec Raspberry Pi OS et de quoi écrire la carte |
| Structure | Imprimante 3D ou service d’impression, PETG, une façade, un châssis, une grille et deux pieds |
| Décor | Une croix, deux disques, un pixel, une colle adaptée et éventuellement de la peinture. Les fichiers STL ne codent ni les couleurs ni les motifs. |
| Fixations | Quatre vis M3 × 55 à tête basse, quatre rondelles M3, quatre écrous borgnes M3, mousse souple non conductrice et patins antidérapants |
| Ajustement | Pied à coulisse, une vis M3 courte, deux essais d’angle imprimés et un gabarit d’alignement facultatif |

## Les étapes du premier montage

1. **Vérifier l’électronique.** Suis la [notice officielle de l’écran](https://www.raspberrypi.com/documentation/accessories/touch-display-2.html). Vérifie l’affichage et le tactile en paysage, puis essaie le HTML exporté dans le navigateur du Pi avant de poser la coque.
2. **Commencer par un angle.** Lis la [notice de montage](hardware/pocket/assembly.txt). Imprime [test-face](hardware/pocket/test-face.stl) et [test-rim](hardware/pocket/test-rim.stl) à taille réelle. Vérifie d’abord les jeux sur un gabarit. Arrête si une pièce appuie sur le verre, la carte ou les câbles.
3. **Imprimer les pièces assorties.** [Télécharge le ZIP](https://guillaumevele.github.io/chonk-studio/hardware/pocket/pocket.zip), puis suis le [guide de positionnement](hardware/pocket/guide.txt). Utilise la même révision pour la façade, la croix et les disques. Pour les cotes, consulte la [source paramétrique](hardware/pocket/pocket.py).
4. **Faire un montage à blanc hors tension.** Suis la notice pour les fixations, l’isolation et le passage des câbles. Vérifie ensuite la stabilité, la ventilation, la température et le tactile avant un usage prolongé. Note les ajustements nécessaires.
5. **Changer de jeu.** Copie un autre fichier HTML de confiance sur l’appareil et ouvre-le dans le navigateur. La microSD du système reste en place. Conserve les projets JSON à part.

## Projets plus courts

[Dessiner une poignée de téléphone](https://guillaumevele.github.io/chonk-studio/hardware/grip/index.html?lang=fr) · [Créer une breloque](https://guillaumevele.github.io/chonk-studio/hardware/maker.html?lang=fr) · [Imprimer un étui pour microSD](hardware/print/README.md)

La poignée et l’étui sont des études de conception. L’étui sert au rangement. Seule la microSD nue entre dans un lecteur.
