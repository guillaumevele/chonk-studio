# Pocket Studio

**[Jouer à La cloche du col](https://guillaumevele.github.io/chonk-studio/pocket/col-fr.html)** · [Tous les jeux](https://guillaumevele.github.io/chonk-studio/pocket/play.html?lang=fr) · **[Créer un jeu](https://guillaumevele.github.io/chonk-studio/pocket/?lang=fr)** · [Fabriquer la console](#pocket-01) · [MCP local](#mcp-local) · [English](README.md)

[![Voir le film de 10 secondes. Six jeux, six coques et une vue éclatée de la console virtuelle.](docs/pocket/film-fr.jpg)](https://guillaumevele.github.io/chonk-studio/pocket/Pocket-Studio.mp4)

Petit, j’adorais ma Game Boy. Aujourd’hui, j’aimerais construire une console pour mon neveu. J’imagine sa tête en découvrant le jour de son anniversaire que le pilote du jeu, c’est lui. L’année suivante, je pourrai lui offrir une nouvelle aventure sur la même console.

**Pocket Studio** est un atelier open source pour créer des jeux à offrir. Partage **un seul fichier HTML**, jouable hors ligne. Garde le projet JSON pour réécrire l’histoire, ajuster le turbo et inventer la suite. L’atelier fonctionne dans le navigateur, sans IA intégrée. Tu peux aussi connecter un assistant IA au serveur MCP local.

[Voir le film · 10 secondes](https://guillaumevele.github.io/chonk-studio/pocket/Pocket-Studio.mp4) · [Essayer la console virtuelle](https://guillaumevele.github.io/chonk-studio/pocket/stick.html) · [Jouer aux six jeux](https://guillaumevele.github.io/chonk-studio/pocket/six-fr.html) · [Édition Estampe](https://guillaumevele.github.io/chonk-studio/pocket/estampe-fr.html)

## Choisis une cartouche

<p><a href="https://guillaumevele.github.io/chonk-studio/pocket/col-fr.html"><img src="docs/pocket/col.jpg" width="49%" alt="Prendre le départ dans la neige de La cloche du col"></a> <a href="https://guillaumevele.github.io/chonk-studio/pocket/tram-fr.html"><img src="docs/pocket/tram.jpg" width="49%" alt="Défendre le quai du Dernier tram à la tombée du jour"></a></p>

**[La cloche du col](https://guillaumevele.github.io/chonk-studio/pocket/col-fr.html)** · Choisis le kart ou le coupé. La pente influe sur ta vitesse. Chaque voiture tasse la neige et laisse une trace plus rapide, mais plus glissante au tour suivant. Monte sur le podium avec chaque véhicule pour découvrir les deux fins.

- **[Entraîne-toi au troisième tour](https://guillaumevele.github.io/chonk-studio/pocket/col-fr-practice.html)** sur la piste déjà marquée par le peloton. En solo, maintiens **R** pour regarder derrière toi. Relâche pour retrouver la vue avant.
- **[Jouez à deux](https://guillaumevele.github.io/chonk-studio/pocket/col-fr-duel.html)** sur un seul clavier. Vous disputez deux contre-la-montre en parallèle, chacun avec ses adversaires.
- **[Crée ta version](https://guillaumevele.github.io/chonk-studio/pocket/?lang=fr#race)**. Télécharge [le projet de course](docs/pocket/col-fr.json) avec le bouton **Download raw file** de GitHub. Dans l’atelier, choisis **Mes cartouches → Ouvrir un projet JSON**.

**[Le dernier tram](https://guillaumevele.github.io/chonk-studio/pocket/tram-fr.html)** · Cinq missions, quatre armes. Dans *La relève*, tu changes d’arme à chaque élimination. Défends le quai puis fraie-toi un chemin jusqu’à la billetterie. [Modifier la horde dans l’atelier](https://guillaumevele.github.io/chonk-studio/pocket/?lang=fr#watch).

[Piloter un hydravion](https://guillaumevele.github.io/chonk-studio/pocket/vol.html) · [Affronter la reine des aurores](https://guillaumevele.github.io/chonk-studio/pocket/aurora-fr.html) · [Courir sur trois circuits](https://guillaumevele.github.io/chonk-studio/pocket/coupe.html) · [Offrir un premier vol](https://guillaumevele.github.io/chonk-studio/pocket/?lang=fr&gift=flight)


## Un jeu à offrir

Lou et sa famille sont les personnages fictifs de nos démos. Dans [le Grand Prix de Lou](https://guillaumevele.github.io/chonk-studio/pocket/lou.html), le circuit dessiné au dos d’une carte postale devient une vraie course. À toi de passer le volant à quelqu’un de ton choix.

<p><a href="https://guillaumevele.github.io/chonk-studio/pocket/lou.html"><img src="docs/pocket/lou.jpg" width="49%" alt="Jouer au Grand Prix de Lou, une course de kart au bord de la mer"></a> <a href="https://guillaumevele.github.io/chonk-studio/pocket/gift.html?lang=fr"><img src="docs/pocket/postcard.jpg" width="49%" alt="Personnaliser la carte postale de la course"></a></p>

1. **Choisis le pilote.** Inscris un prénom sur [la carte](https://guillaumevele.github.io/chonk-studio/pocket/gift.html?lang=fr) et clique sur **Télécharger ma course**. Dans [l’atelier](https://guillaumevele.github.io/chonk-studio/pocket/?lang=fr#race), choisis **Mes cartouches → Ouvrir un projet JSON**.
2. **Personnalise la course.** Règle le turbo et glisse dans l’une des fins une phrase que vous êtes deux à comprendre. Clique sur **Essayer** pour jouer, puis sur **Projet MCP** pour garder une copie modifiable.
3. **Prépare le cadeau.** Choisis **Offrir**, écris un mot et partage le fichier HTML téléchargé. La personne qui le reçoit peut imprimer la carte et jouer depuis ce fichier. Ton mot est lisible par quiconque possède le fichier.

Tu peux aussi [plonger avec une raie](https://guillaumevele.github.io/chonk-studio/pocket/#swim), [cultiver un jardin](https://guillaumevele.github.io/chonk-studio/pocket/#village) ou [explorer une ville en 24 chapitres](https://guillaumevele.github.io/chonk-studio/pocket/ville.html).

## Pocket 01

[![Pocket 01 sur son support et en vue éclatée. Ouvrir le configurateur de coque.](docs/pocket/pocket-01.jpg)](https://guillaumevele.github.io/chonk-studio/hardware/pocket/index.html?lang=fr)

Le film montre une console virtuelle. [Explore la vue éclatée en 3D](https://guillaumevele.github.io/chonk-studio/hardware/pocket/assembly.html?lang=fr) du **prototype de table sur secteur** décrit par les plans. Je ne l’ai pas encore fabriqué. Les commandes sont tactiles et les boutons imprimés sont décoratifs. L’assemblage, le refroidissement et le jeu sur le Pi restent à tester.

Le projet prévoit un **Raspberry Pi 5**, un **Touch Display 2 de 5 pouces**, une microSD, un refroidisseur, une alimentation USB-C et une coque imprimée. [Matériel et étapes de montage](docs/BUILD.fr.md) · [Dessiner sa coque](https://guillaumevele.github.io/chonk-studio/hardware/pocket/index.html?lang=fr) · [Découvrir la poignée pour téléphone](https://guillaumevele.github.io/chonk-studio/hardware/grip/index.html?lang=fr)

## MCP local

Donne à ton assistant [le projet de course](docs/pocket/col-fr.json) et essaie cette demande.

> Garde Lou et le tracé du col. Prolonge la durée du turbo. Teste les deux véhicules, laisse-moi essayer le dernier tour en coupé et enregistre le nouveau jeu à part.

Avec `world_optimize`, choisis `refresh` pour reconstruire un projet existant ou `remix` pour essayer une variante séparée. Utilise `world_practice` pour démarrer la course au deuxième ou au troisième tour. Ton fournisseur d’IA peut voir le contenu de ta demande.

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
