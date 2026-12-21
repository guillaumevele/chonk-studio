[![Pocket Studio. Crée un jeu. Offre-le. Voir le film de 14 secondes.](docs/pocket/film-fr.jpg)](https://guillaumevele.github.io/chonk-studio/pocket/Pocket-Studio.mp4)

<p align="center"><strong><a href="https://guillaumevele.github.io/chonk-studio/pocket/lou.html">Jouer</a></strong> · <a href="https://guillaumevele.github.io/chonk-studio/pocket/#race">Créer</a> · <a href="#pocket-01">Console</a> · <a href="#mcp-local">MCP</a> · <a href="README.md">English</a></p>

J’aime créer des jeux sur mon ordinateur. Avec **Pocket Studio**, j’ai voulu aller plus loin. Imagine une console que tu peux passer à tes amis après le dîner ou offrir à un enfant avec un jeu qui porte son prénom.

Une seule console, autant de cartouches que tu veux. Chaque jeu tient dans **un fichier HTML jouable hors ligne**. Tu peux déjà jouer sur ordinateur et essayer la [console virtuelle](https://guillaumevele.github.io/chonk-studio/pocket/stick.html).

## Le Grand Prix de Lou

Chaque été, Lou dessine un circuit au dos d’une carte postale. Cette année, Lou va pouvoir y courir. Trois tours, deux fins et une carte à glisser dans l’enveloppe.

<p><a href="https://guillaumevele.github.io/chonk-studio/pocket/lou.html"><img src="docs/pocket/lou.jpg" width="49%" alt="Jouer au Grand Prix de Lou, une course de kart au bord de la mer"></a> <a href="https://guillaumevele.github.io/chonk-studio/pocket/gift.html?lang=fr"><img src="docs/pocket/postcard.jpg" width="49%" alt="Personnaliser la carte postale de la course"></a></p>

1. **Joue.** [Lance la course](https://guillaumevele.github.io/chonk-studio/pocket/lou.html). Choisis ta voiture, dirige-la avec les flèches et maintiens A pour accélérer.
2. **Personnalise la course.** Inscris un prénom sur [la carte](https://guillaumevele.github.io/chonk-studio/pocket/gift.html?lang=fr) et clique sur **Télécharger ma course**. Dans [l’atelier](https://guillaumevele.github.io/chonk-studio/pocket/#race), choisis **Mes cartouches → Ouvrir un projet JSON**. Le pilote porte déjà ce prénom. Règle le turbo et glisse dans l’une des fins une phrase que vous êtes deux à comprendre.
3. **Offre-le.** Clique sur **Essayer**, puis **Exporter le jeu**. Envoie le fichier HTML à part ou ouvre-le sur un appareil. [Imprime la carte](https://guillaumevele.github.io/chonk-studio/pocket/gift.html?lang=fr) pour accompagner le cadeau. Garde le JSON pour créer la suite.

Tu peux aussi [plonger avec une raie](https://guillaumevele.github.io/chonk-studio/pocket/#swim), [cultiver un jardin](https://guillaumevele.github.io/chonk-studio/pocket/#village) ou [explorer une ville en 24 chapitres](https://guillaumevele.github.io/chonk-studio/pocket/ville.html).

## Pocket 01

[![Pocket 01 sur son support et en vue éclatée. Ouvrir le configurateur de coque.](docs/pocket/pocket-01.jpg)](https://guillaumevele.github.io/chonk-studio/hardware/pocket/index.html?lang=fr)

À terme, j’aimerais pouvoir glisser cette console dans un sac et l’emporter partout. Le [film](https://guillaumevele.github.io/chonk-studio/pocket/Pocket-Studio.mp4) montre une console virtuelle et un aperçu du prochain éditeur. Les plans disponibles correspondent à un premier **prototype de table sur secteur**. Les commandes sont tactiles, les boutons imprimés sont décoratifs. L’assemblage, le refroidissement et le jeu sur le Pi restent à tester.

Le projet prévoit un **Raspberry Pi 5**, un **Touch Display 2 de 5 pouces**, une microSD, un refroidisseur, une alimentation USB-C et une coque imprimée. [Matériel et étapes de montage](docs/BUILD.fr.md) · [Dessiner sa coque](https://guillaumevele.github.io/chonk-studio/hardware/pocket/index.html?lang=fr) · [Découvrir la poignée pour téléphone](https://guillaumevele.github.io/chonk-studio/hardware/grip/index.html?lang=fr)

## MCP local

Un agent peut reprendre une cartouche, relier des jeux et simuler plusieurs parcours avant l’export. Donne-lui [le projet de Lou](docs/pocket/lou.json) avec cette demande.

> Ouvre le projet de Lou. Garde le pilote et le circuit. Raccourcis le turbo, écris deux nouvelles fins, teste les deux parcours et exporte la suite dans un fichier séparé.

Avec Node.js 20 ou plus récent, installe Pocket depuis la racine du dépôt.

~~~sh
cd pocket
npm ci
~~~

Dans ton client MCP en mode stdio, lance **node** avec le chemin absolu de **pocket/src/univers.js** pour seul argument. Donne à **CHONK_OUTPUT** le chemin absolu d’un dossier accessible en écriture. [Exemples et productions longues](pocket/README.fr.md)

Tu cherches **Chonk Studio**, le premier moteur de jeux de plateforme à la racine du dépôt ? [Ouvre son atelier](https://guillaumevele.github.io/chonk-studio/?lang=fr) ou [connecte son serveur MCP distinct](docs/GUIDE-CHONK.fr.md).

## Une piste pour la suite

J’aimerais que deux enfants puissent échanger leurs jeux, changer une règle et prédire ce qui va se passer avant de rejouer. C’est une piste pour un futur atelier pédagogique. Il n’y a pas de mode éducatif aujourd’hui.

[Licence ISC](LICENSE) · [Licence Pocket](pocket/LICENSE) · Projet indépendant de Guillaume Velé.
