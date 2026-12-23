# Pocket Studio

Petit, j’adorais ma Game Boy. Aujourd’hui, j’aimerais construire une console pour mon petit cousin. J’imagine sa tête en découvrant le jour de son anniversaire que le pilote du jeu, c’est lui. La fois d’après, je pourrai lui offrir une nouvelle aventure sur la même console.

**[Jouer à La cloche du col](https://guillaumevele.github.io/pocket-studio/pocket/col-fr.html)** · **[Faire un jeu pour quelqu’un](https://guillaumevele.github.io/pocket-studio/pocket/gift.html?lang=fr)** · [English](README.md)

[![Voir le film de 22 secondes, en anglais. Une console s’assemble. Une course de kart mène à un hydravion dans une grotte pleine de cloches, au roi zombie du dernier tram, puis à la mer. Une phrase tapée devient une course dans la neige, avec une grotte de glace. Un moulin se relève, la console se démonte et se referme, puis douze consoles peintes écrivent Pocket Studio.](docs/pocket/film.webp)](https://guillaumevele.github.io/pocket-studio/pocket/Pocket-Studio.mp4)

[Voir le film (22 secondes, avec le son, en anglais)](https://guillaumevele.github.io/pocket-studio/pocket/Pocket-Studio.mp4)

**Pocket Studio** est un atelier open source pour créer des jeux à offrir. Partage **un seul fichier HTML**, jouable hors ligne. Garde le projet JSON pour réécrire l’histoire, ajuster le turbo et inventer la suite. L’atelier fonctionne dans le navigateur, sans IA intégrée. Tu peux aussi connecter un assistant IA au serveur MCP local.

[Tous les jeux](https://guillaumevele.github.io/pocket-studio/pocket/play.html?lang=fr) · [Jouer aux six jeux](https://guillaumevele.github.io/pocket-studio/pocket/six-fr.html) · [Édition Estampe](https://guillaumevele.github.io/pocket-studio/pocket/estampe-fr.html) · [Console virtuelle](https://guillaumevele.github.io/pocket-studio/pocket/stick.html) · [Fabriquer la console](#pocket-01) · [MCP local](#mcp-local)

[![Pocket 01 tourne, s’ouvre couche par couche et se referme. On voit la façade, l’écran, le châssis et ses deux pieds, un Raspberry Pi, son refroidisseur et la grille arrière.](docs/hardware/pocket/exploded.webp)](https://guillaumevele.github.io/pocket-studio/hardware/pocket/assembly.html?lang=fr)

**Pocket 01** est la console que je dessine pour y jouer. Toutes les pièces imprimées viennent d’un fichier Python modifiable. C’est encore un prototype numérique. [Démonte-la en 3D](https://guillaumevele.github.io/pocket-studio/hardware/pocket/assembly.html?lang=fr) ou [regarde ce qu’il y a dedans](#pocket-01).

## Choisis une cartouche

<p><a href="https://guillaumevele.github.io/pocket-studio/pocket/col-fr.html"><img src="docs/pocket/col.jpg" width="49%" alt="Prendre le départ dans la neige de La cloche du col"></a> <a href="https://guillaumevele.github.io/pocket-studio/pocket/tram-fr.html"><img src="docs/pocket/tram.jpg" width="49%" alt="Défendre le quai du Dernier tram à la tombée du jour"></a></p>

**[La cloche du col](https://guillaumevele.github.io/pocket-studio/pocket/col-fr.html)** · Choisis le kart ou le coupé. La pente influe sur ta vitesse. Chaque voiture tasse la neige et laisse une trace plus rapide, mais plus glissante au tour suivant. Monte sur le podium avec chaque véhicule pour découvrir les deux fins.

- **[Entraîne-toi au troisième tour](https://guillaumevele.github.io/pocket-studio/pocket/col-fr-practice.html)** sur la piste déjà marquée par le peloton. En solo, maintiens **R** pour regarder derrière toi. Relâche pour retrouver la vue avant.
- **[Jouez à deux](https://guillaumevele.github.io/pocket-studio/pocket/col-fr-duel.html)** sur un seul clavier. Vous disputez deux contre-la-montre en parallèle, chacun avec ses adversaires.
- **[Crée ta version](https://guillaumevele.github.io/pocket-studio/pocket/?lang=fr#race)**. Télécharge [le projet de course](docs/pocket/col-fr.json) avec le bouton **Download raw file** de GitHub. Dans l’atelier, choisis **Mes cartouches → Ouvrir un projet JSON**.

**[Le dernier tram](https://guillaumevele.github.io/pocket-studio/pocket/tram-fr.html)** · Cinq missions, quatre armes. Dans *La relève*, tu changes d’arme à chaque élimination. Défends le quai puis fraie-toi un chemin jusqu’à la billetterie. [Modifier la horde dans l’atelier](https://guillaumevele.github.io/pocket-studio/pocket/?lang=fr#watch).

[Piloter un hydravion](https://guillaumevele.github.io/pocket-studio/pocket/vol.html) · [Affronter la reine des aurores](https://guillaumevele.github.io/pocket-studio/pocket/aurora-fr.html) · [Courir sur trois circuits](https://guillaumevele.github.io/pocket-studio/pocket/coupe.html) · [Offrir un premier vol](https://guillaumevele.github.io/pocket-studio/pocket/?lang=fr&gift=flight)

### Trouve ce qui est caché

[![Un hameau avec son moulin relevé, un kiosque rayé, un potager clôturé, une oie et ses petits. Jouer au Carnet du meunier.](docs/pocket/hamlet.jpg)](https://guillaumevele.github.io/pocket-studio/pocket/hameau.html)

**[Le carnet du meunier](https://guillaumevele.github.io/pocket-studio/pocket/hameau.html)** · Cultive un potager, ramasse du bois et des pierres, retrouve trois pages perdues et relève le moulin. Choisis ensuite ce que tu construis. Un puits ou un poulailler. Un kiosque ou une cabane dans l’arbre. Le hameau garde ce que tu as bâti et le jour suivant en tient compte.

Six autres jeux ont maintenant un secret. Il y a un indice, une entrée, puis un dernier acte où le monde change. Tu peux finir chaque jeu sans le trouver.

| Jeu | L’indice | La suite |
| --- | --- | --- |
| [Course](https://guillaumevele.github.io/pocket-studio/pocket/col-fr.html) | Une plaque au bord de la piste | Elle ouvre une cave que tu traverses en voiture. Au dernier tour, les obstacles se mettent à rouler. |
| [Plongée](https://guillaumevele.github.io/pocket-studio/pocket/?lang=fr#swim) | Un volant sur une épave | Tu nages dans un ferry englouti. Sa cloche appelle une baleine, puis la nuit tombe. |
| [Hydravion](https://guillaumevele.github.io/pocket-studio/pocket/vol.html) | Une grotte qui chante | Quatre cloches t’attendent à l’intérieur. Au crépuscule, tu voles entre les lanternes. |
| [Bagarre](https://guillaumevele.github.io/pocket-studio/pocket/?lang=fr#brawl) | De la lumière sous une porte clouée | Derrière, un atelier et une paire de gants dorés. Puis la lumière s’éteint. |
| [La reine des aurores](https://guillaumevele.github.io/pocket-studio/pocket/aurora-fr.html) | Une comète de glace | Ramasse assez d’éclats et tu gagnes un second canon. La reine répond par un vent solaire. |
| [Le dernier tram](https://guillaumevele.github.io/pocket-studio/pocket/tram-fr.html) | Quelqu’un frappe sous une grille | À partir de la troisième mission, le tram 13 attend sous le quai, avec ses passagers à bord. Plus tard, il roule de nouveau. |

## Un jeu à offrir

Lou et sa famille sont les personnages fictifs de nos démos. Dans [le Grand Prix de Lou](https://guillaumevele.github.io/pocket-studio/pocket/lou.html), le circuit dessiné au dos d’une carte postale devient une vraie course. Elle commence au stand. Tu gonfles le pneu, tu serres la roue et tu essuies la visière. Si tu bâcles, tu le sentiras sur la piste. À toi de passer le volant à quelqu’un de ton choix.

<p><a href="https://guillaumevele.github.io/pocket-studio/pocket/lou.html"><img src="docs/pocket/lou.jpg" width="49%" alt="Jouer au Grand Prix de Lou, une course de kart au bord de la mer"></a> <a href="https://guillaumevele.github.io/pocket-studio/pocket/gift.html?lang=fr"><img src="docs/pocket/postcard.jpg" width="49%" alt="Personnaliser la carte postale de la course"></a></p>

1. **Choisis le pilote.** Inscris un prénom sur [la carte](https://guillaumevele.github.io/pocket-studio/pocket/gift.html?lang=fr) et clique sur **Télécharger ma course**. Dans [l’atelier](https://guillaumevele.github.io/pocket-studio/pocket/?lang=fr#race), choisis **Mes cartouches → Ouvrir un projet JSON**.
2. **Personnalise la course.** Règle le turbo et glisse dans l’une des fins une phrase que vous êtes deux à comprendre. Clique sur **Essayer** pour jouer, puis sur **Projet MCP** pour garder une copie modifiable.
3. **Prépare le cadeau.** Choisis **Offrir**, écris un mot et partage le fichier HTML téléchargé. La personne qui le reçoit peut imprimer la carte et jouer depuis ce fichier. Ton mot est lisible par quiconque possède le fichier.

Tu peux aussi [plonger avec une raie](https://guillaumevele.github.io/pocket-studio/pocket/?lang=fr#swim), [cultiver un jardin](https://guillaumevele.github.io/pocket-studio/pocket/?lang=fr#village) ou [explorer une ville en 24 chapitres](https://guillaumevele.github.io/pocket-studio/pocket/ville.html).

## Pocket 01

[![Pocket 01 sur son support et en vue éclatée. Ouvrir le configurateur de coque.](docs/pocket/pocket-01.jpg)](https://guillaumevele.github.io/pocket-studio/hardware/pocket/index.html?lang=fr)

**Je ne l’ai pas encore fabriquée.** Pocket 01 est une console de table, branchée sur secteur, avec des commandes tactiles. La croix et les boutons imprimés sont décoratifs. Le film montre le modèle 3D.

| Pièce | À quoi elle sert |
| --- | --- |
| **Raspberry Pi 5** et refroidisseur actif | Ouvre les jeux dans un navigateur, comme n’importe quel ordinateur |
| **Touch Display 2 de 5 pouces** | L’écran et les commandes en une seule pièce |
| **Carte microSD** | Copie un autre fichier HTML pour changer de jeu |
| **Alimentation USB-C officielle** | Aucune batterie à choisir, à charger ni à loger |
| **Coque en PETG**, quatre vis M3 | Se démonte quand tu veux changer quelque chose |

**Vérifié sur le modèle.** Les dix fichiers STL sont des volumes fermés. Aucune des 325 paires de pièces ne se chevauche. J’ai aussi déplacé cinq pièces exprès et le contrôle a signalé chaque erreur. Relance [verifier.py](docs/hardware/pocket/verifier.py) ou lis [le rapport](docs/hardware/pocket/CONTROLE.md).

**À tester en vrai.** L’ajustement, la chaleur, l’alignement du tactile et la fluidité sur le Pi.

[Matériel et étapes de montage](docs/BUILD.fr.md) · [Télécharger les pièces à imprimer](https://guillaumevele.github.io/pocket-studio/hardware/pocket/pocket.zip)

### À toi de bidouiller

[![Six coques pour Pocket 01, chacune avec un jeu différent. Lignes de course, chat roux, constellations, vagues, écailles et une coque violette translucide qui laisse voir l’intérieur. Ouvre l’atelier des coques.](docs/hardware/pocket/shells.webp)](https://guillaumevele.github.io/pocket-studio/hardware/pocket/index.html?lang=fr)

- **Décore une coque.** Pars d’un des [42 modèles](https://guillaumevele.github.io/pocket-studio/hardware/pocket/index.html?lang=fr), puis change les couleurs, les motifs et le plastique. Les coques translucides laissent voir la carte.
- **Prends une belle photo.** Tourne la console dans la [vue 3D](https://guillaumevele.github.io/pocket-studio/hardware/pocket/assembly.html?lang=fr) et attends une seconde. La lumière se pose, avec des ombres douces, les couches d’impression et le métal. Le [code](docs/hardware/pocket/source/model.mjs) est là pour être modifié.
- **Change la forme.** Modifie les dimensions dans [pocket.py](docs/hardware/pocket/pocket.py) et génère de nouveaux STL.
- **Réécris un jeu.** L’histoire, les règles et les adversaires sont dans le projet JSON. Passe par l’atelier, un éditeur de texte ou le serveur MCP.
- **Ajoute un secret ou un chantier.** Écris `"secret":"on"` dans les règles d’un de ces six jeux, ou `"build":"on"` dans un village. L’atelier a un réglage pour chacun. [Voir comment ils marchent](pocket/README.fr.md#cacher-un-secret-relever-un-hameau).
- **Commence plus petit.** Dessine une [poignée pour téléphone](https://guillaumevele.github.io/pocket-studio/hardware/grip/index.html?lang=fr), une [breloque](https://guillaumevele.github.io/pocket-studio/hardware/maker.html?lang=fr) ou imprime un [étui à microSD](docs/hardware/print/README.md). Ce sont aussi des études.

## MCP local

Donne à ton assistant [le projet de course](docs/pocket/col-fr.json) et essaie cette demande.

> Garde Lou et le tracé du col. Prolonge la durée du turbo. Teste les deux véhicules, laisse-moi essayer le dernier tour en coupé et enregistre le nouveau jeu à part.

Demande un jeu en français ou en anglais. Ses menus, ses modèles d’histoire et sa carte cadeau suivent cette langue.

Avec `world_optimize`, choisis `refresh` pour reconstruire un projet existant ou `remix` pour essayer une variante séparée. Utilise `world_practice` pour démarrer la course au deuxième ou au troisième tour. Ton fournisseur d’IA peut voir le contenu de ta demande.

**Avant d’exporter un jeu, le serveur y joue.** Un pilote simulé doit atteindre toutes les fins et recharge la sauvegarde en route. Si le jeu cache un secret, il doit le trouver sur un trajet. Sur l’autre, il ne le cherche pas et doit gagner quand même. S’il y a un chantier, tous les bâtiments doivent être terminés.

**Il regarde aussi l’image.** Dans sept jeux vus de côté, le serveur construit la scène en 3D, suit les personnages et vérifie ce qui les soutient. Un hibou est posé sur une branche ou il vole. Les pièces pleines du décor doivent toucher quelque chose, elles aussi. Si l’une d’elles flotte sans raison, l’export s’arrête et le signale. Les autres jeux n’ont pas encore ce contrôle, et le rapport le dit. J’ai ajouté ce contrôle après avoir vu un de mes hiboux suspendu dans le vide.

Avec Node.js 20 ou plus récent, installe Pocket depuis la racine du dépôt.

~~~sh
cd pocket
npm ci
~~~

Ajoute le serveur à ton client MCP. Beaucoup de clients lisent ce JSON. Remplace les deux chemins par des chemins absolus sur ton ordinateur. **CHONK_OUTPUT** est le dossier où tes jeux sont enregistrés.

~~~json
{
  "mcpServers": {
    "pocket-studio": {
      "command": "node",
      "args": ["/chemin/vers/pocket-studio/pocket/src/univers.js"],
      "env": { "CHONK_OUTPUT": "/chemin/vers/pocket-games" }
    }
  }
}
~~~

Commence par demander la liste des mécaniques disponibles. [Exemples et productions longues](pocket/README.fr.md)

Tu cherches **Chonk Studio**, le premier moteur de jeux de plateforme à la racine du dépôt ? [Ouvre son atelier](https://guillaumevele.github.io/pocket-studio/?lang=fr) ou [connecte son serveur MCP distinct](docs/GUIDE-CHONK.fr.md).

## Une piste pour la suite

J’aimerais que deux enfants puissent échanger leurs jeux, changer une règle et prédire ce qui va se passer avant de rejouer. C’est une piste pour un futur atelier pédagogique. Il n’y a pas de mode éducatif aujourd’hui.

[Licence ISC](LICENSE) · [Licence Pocket](pocket/LICENSE) · Projet indépendant de Guillaume Velé.
