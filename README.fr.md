# Pocket Studio

**[Créer un jeu](https://guillaumevele.github.io/chonk-studio/pocket/#village)** · **[Jouer sur Pocket 01](https://guillaumevele.github.io/chonk-studio/pocket/stick.html)** · [Campagne de 24 chapitres](https://guillaumevele.github.io/chonk-studio/pocket/ville.html) · [Guide du MCP](pocket/README.md) · [English](README.md)

**Une console, autant de cartouches que tu veux.** Choisis un des dix jeux de départ, règle la force du courant ou la durée du turbo, puis écris deux fins. Emporte chaque jeu dans un seul fichier HTML jouable hors ligne.

[Course](https://guillaumevele.github.io/chonk-studio/pocket/#race) · [Village](https://guillaumevele.github.io/chonk-studio/pocket/#village) · [Plongée](https://guillaumevele.github.io/chonk-studio/pocket/#swim) · [Bagarre](https://guillaumevele.github.io/chonk-studio/pocket/#brawl) · [Tir](https://guillaumevele.github.io/chonk-studio/pocket/#pulse)

<p align="center"><a href="https://guillaumevele.github.io/chonk-studio/pocket/pocket.mp4"><img src="docs/pocket/pocket.gif" width="640" alt="Un kart traverse la corniche, Lou rentre chez lui et une plongeuse libère une raie."></a></p>

[Voir les cinq jeux avec le son · 15,5 s](https://guillaumevele.github.io/chonk-studio/pocket/pocket.mp4) · [Télécharger le projet](https://github.com/guillaumevele/chonk-studio/archive/refs/heads/main.zip)

Le [serveur MCP de Pocket Studio](pocket/) permet de reprendre une création, de relier ses chapitres et de tester les embranchements avant l’export. La démo montre des parties pilotées dans un navigateur et une console virtuelle. Les commandes changent réellement le cours de la partie.

## Chonk Studio et les premiers prototypes

[Atelier de jeux de plateforme](https://guillaumevele.github.io/chonk-studio/?lang=fr) · [Préparer une coque](https://guillaumevele.github.io/chonk-studio/hardware/pocket/index.html?lang=fr) · [Connecter un agent à Chonk Studio](#branchement-du-client)

<details><summary>Voir la première démo</summary>

<p align="center"><a href="https://raw.githubusercontent.com/guillaumevele/chonk-studio/main/docs/chonk-studio.mp4"><img src="docs/chonk-studio.gif" width="720" alt="Quatre jeux Chonk Studio, des anneaux d’Orbite aux toits de Neon Pier"></a></p>

[Télécharger la démo en anglais avec le son · 17 s](https://raw.githubusercontent.com/guillaumevele/chonk-studio/main/docs/chonk-studio.mp4)

</details>

**Essaie les quatre jeux.** Décompresse le projet, ouvre une cartouche dans ton navigateur et appuie sur Entrée ou touche A. Aucun serveur requis.

[Cat · Orbite](examples/orbit.html) · [Reef Patrol](examples/reef.html) · [Fold the Sky](examples/rift.html) · [Bassline Express](examples/pulse.html)

La première cartouche reprend [cette idée](#de-lidée-à-la-direction-artistique) en anglais avec une coque violette. Tu peux modifier [son projet](examples/orbit.json). La vidéo montre des extraits de quatre parties jouées par le robot.

Un projet indépendant inspiré du [Chonk de Mistral](https://mistral.ai/news/mistral-large-4-oss/), compatible avec Mistral Vibe et les autres clients MCP. Sans affiliation avec Mistral AI.

## Première partie depuis le ZIP

Décompresse le dossier entier. Pour jouer tout de suite, ouvre [START.html](START.html). L’atelier et les jeux exportés fonctionnent hors ligne.

Pour connecter un agent au serveur MCP, ouvre un terminal dans le dossier décompressé, à côté de `package.json`. La première installation utilise npm et une connexion Internet. Lance ces commandes avec Node.js 20 ou plus.

```sh
npm ci
node src/cli.js config vibe
npm run demo
```

La deuxième commande affiche la configuration de Vibe. Reporte-la dans ton client en suivant le [guide de connexion](docs/CONNECTION.md). La dernière crée une démo et affiche son adresse après **Play**. Les autres clients sont décrits plus bas.

## Partir d’une cartouche

Ouvre la [galerie hors ligne](examples/GALERIE.html). Choisis [Bassline Express](examples/pulse.html) pour le rythme, [Fold the Sky](examples/rift.html) pour les énigmes de gravité ou [Reef Patrol](examples/reef.html) pour le tir à l’arc. Demande à ton agent de lancer `start({"idea":"Un train de nuit","mode":"studio","reference":5})`. Les références 5, 6 et 7 suivent l’ordre de la galerie.

Pour une feuille de sprites et un APNG, utilise `render_creation({"effect":{"kind":"impact","frames":9,"size":48,"seed":1140}})`. [Projets, paramètres et exemples](examples/README.md).

## Joue tout de suite

Dans l’atelier, choisis une arme et une coque. Regarde le robot essayer les changements, puis sélectionne **Jouer sur la console**. L’atelier fonctionne hors ligne, sans compte ni installation.

Dans l’atelier, choisis **Course en blocs** et saute avec Espace ou A. Passe à **Course illustrée** pour conserver le rythme avec le décor et le héros. Règle l’heure et l’eau par monde. En partie, Radio ou T appelle le guide local. [Exemple pour un agent](docs/AGENTS.md#start-with-movement).

| Action | Commande |
|---|---|
| Démarrer ou mettre en pause | Entrée / START |
| Se déplacer et sauter | Flèches et Espace / A |
| Déclencher le pouvoir | X / B |
| Attaquer avec une arme | C / bouton à l’écran |
| Examiner la coque | Faire glisser la console 3D |

**Enregistrer le jeu** produit un fichier HTML autonome. **Projet modifiable** conserve le JSON à transmettre à un agent ou à retravailler en local. Passer de la 3D à la vue plate relance la partie.

<p align="center"><img src="docs/console.gif" width="56%" alt="Veille de brume sur la console 3D"><img src="docs/attack.png" width="38%" alt="Le renard lance un orbe sur le papillon au ralenti"></p>

## Avec un agent

> Imagine une gardienne de phare, dessine son personnage et anime les ailes d’un papillon en deux poses. Donne-lui un arc, une lune en relief sur la coque et quatre îles différentes à parcourir. Teste le jeu, corrige les passages bloqués et livre le jeu et l’atelier.

L’installation npm télécharge les dépendances. Une fois installé, `build fog` fait jouer le robot avant d’afficher **Play**. Les 103,65 s affichées correspondent à la durée simulée de la partie. Le temps de calcul dépend de la machine.

### Archive npm locale

À la racine des sources, à côté de `package.json`, lance `npm pack`. Cette commande crée localement `chonk-mcp-2.2.0.tgz`. Copie cette archive dans un nouveau dossier vide. Si tu as déjà l’archive, commence ici. Lance les quatre commandes depuis ce dossier, à l’extérieur de `node_modules`.

```sh
npm init -y
npm install ./chonk-mcp-2.2.0.tgz
node node_modules/chonk-mcp/src/cli.js config vibe
node node_modules/chonk-mcp/src/cli.js build fog
```

Ouvre l’adresse affichée après **Play**. Sur un téléphone étroit en portrait, la vue plate s’ouvre par défaut. Touche **3D** pour examiner la coque. Appuie sur Entrée, maintiens la flèche droite et saute avec Espace. Le jeu est enregistré dans un sous-dossier de `games/` à côté de l’installation. Pour choisir une autre destination, ajoute `--out ./mes-jeux` à la commande `build` ou `config`.

Pour lancer directement le serveur installé depuis ce même dossier sous macOS ou Linux, utilise `CHONK_PROFILE=studio node node_modules/chonk-mcp/src/index.js`. Il attend un client sur l’entrée standard, avec un message JSON-RPC par ligne. Pour Vibe, utilise la configuration affichée plus haut et laisse le client démarrer le serveur.

### Dépôt source

À la racine du dépôt, à côté de `package-lock.json`, lance ces commandes.

```sh
npm ci
node src/cli.js config vibe
npm run demo
```

### Branchement du client

Sous Windows, suis les [étapes PowerShell](docs/CONNECTION.md#powershell) pour définir la variable et le délai à la place des commandes de shell ci-dessous.

Choisis une seule méthode avec Node.js 20 ou plus et npm. Dans le terminal, définis `cli=src/cli.js` à la racine du dépôt ou `cli=node_modules/chonk-mcp/src/cli.js` dans le dossier où tu as installé l’archive npm. Garde ce terminal pour la suite.

| Client | Branchement |
| --- | --- |
| Claude Code | Lance `node "$cli" config claude-add \| claude mcp add-json --scope project chonk -` dans le projet. Redémarre avec `MCP_TOOL_TIMEOUT=900000 claude` puis approuve le serveur du projet. |
| Claude Desktop sur macOS | Fusionne la sortie de `node "$cli" config desktop` avec `~/Library/Application Support/Claude/claude_desktop_config.json`. Quitte complètement puis relance l’application. |
| Codex | Fusionne la sortie de `node "$cli" config codex` avec `~/.codex/config.toml`. Redémarre puis vérifie avec `codex mcp get chonk`. |
| Vibe | Fusionne la sortie de `node "$cli" config vibe` avec `~/.vibe/config.toml` puis relance Vibe. |

Pour l’export complet, installe FFmpeg et lance au besoin `npx playwright install chromium`. Le [guide de connexion](docs/CONNECTION.md) précise les délais et la configuration administrée de Desktop.

### Client MCP direct

Dans la même session stdio, envoie un objet JSON par ligne. Appelle `initialize` avec `{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"local","version":"1"}}` dans `params`. Après la réponse, envoie la notification `notifications/initialized`, puis `tools/list`. Utilise ensuite `tools/call` avec `params.name` et `params.arguments`.

1. Appelle `start` avec `{"mode":"studio","direct":true,"idea":"Un dragon pousse une caisse dans un atelier"}`. Sans `reference`, le verbe choisit le défi et le parcours. Une référence explicite conserve ses règles.
2. Lis le JSON dans `result.content[0].text`. Vérifie `studio.story.action`, `studio.challenge` et les réserves de `storyReview`. Un repli reste signalé à l’export. Avec `validate_creation`, modifie seulement les champs à corriger et conserve le nouveau `draft`. Si rien ne change, saute cette étape.
3. Passe `{"draft":"ID"}` à `playtest` puis à `critique`. Si `won` et `passes` sont vrais et le rendu convient, appelle `export_creation` avec `{"draft":"ID","htmlOnly":true}`. Utilise le chemin `page`. Le serveur manuel écrit dans `sorties/` par défaut. Définis `CHONK_OUTPUT` pour changer ce dossier.

### De l’idée à la direction artistique

Dans Vibe ou un autre client MCP, passe cet objet à `start`.

```json
{"idea":"Un chat attrape les étoiles dans l’espace","mode":"studio","reference":5,"direct":true}
```

Vérifie que la mission est **Attrape les étoiles**. Demande à ton agent de peindre la coque en violet avec `validate_creation` en utilisant `{"edit":{"draft":"ID_INITIAL","skin":{"paint":"#6657CB"}}}`. Lance ensuite `playtest` et `critique` sur le nouveau brouillon. Si le robot termine le parcours et que la vérification passe, appelle `export_creation` dans la même session avec le dernier identifiant obtenu.

```json
{"draft":"ID_DU_DERNIER_BROUILLON","htmlOnly":true,"workshop":true}
```

Ce mode crée le jeu et l’atelier sans générer de vidéo. Ouvre le fichier `index.html` indiqué par l’agent. La configuration générée utilise `games/`. Un lancement direct du serveur sans `CHONK_OUTPUT` utilise `sorties/` dans le dossier de travail. Pour partager le jeu, envoie seulement son fichier HTML.

La cartouche contient le héros, trois dessins, la lumière, les matières et 16 emplacements de couleur. Appelle `render_creation` avec le brouillon et `landscape:1` pour voir cinq secondes de décor animé. Modifie les dessins avec `edit.direction`. Examine `studio.story` quand ce champ est présent. Il décrit le sujet, l’action dans les deux langues et les pixels de la cible du premier défi. Le vocabulaire local est limité. Si `storyReview` signale un doute, vérifie les deux langues et complète `edit.story`. Pour le décor, règle `edit.world.biome` sur `snow`, `desert`, `ocean`, `forest`, `city`, `volcano`, `space`, `night`, `garden`, `club`, `metro`, `hall`, `museum`, `library`, `workshop` ou `kitchen`. La valeur `null` rétablit le décor ordinaire. En cas de `fallback`, le serveur compose un emblème et conserve les mots de l’idée. Dessine les créatures inconnues avec `edit.hero`. Pour changer la coque, choisis `paint:null` pour la teinte d’origine ou donne une teinte claire pour `blanche`, sombre pour `noire`. Le serveur rejoue les parcours en silence avant de dessiner. La graine retenue règle les obstacles, les rampes de couleur et le thème à trois voix. Le défi initial varie selon le verbe. Après ce défi, le jeu reste un parcours de plateforme. Le nom choisi dans `identity` participe à la mélodie. Demande à l’agent de regarder la planche à taille réelle jointe à `critique` avant l’export.

![Un même parcours rythmique dans un port, une forge et un jardin suspendu](docs/directions.png)

Avec `direct:true`, tu reçois une variation jouable d’un parcours existant. Vérifie que le personnage, la mission et le décor correspondent à ton idée. Si la variation te convient, passe son `draft` à `playtest`, puis à `critique` et à `export_creation`. Utilise `validate_creation` pour une vraie modification, comme la couleur de la coque ci-dessus. Un identifiant seul ne change rien. Réserve `asExample:true` à l’export volontaire d’un exemple inchangé, identifié comme démonstration.

[Autres clients stdio](docs/CONNECTION.md) · [Guide de création pour l’agent](docs/AGENTS.md) · [Trois idées à explorer](docs/RECIPES.md)

L’agent dessine et écrit les données du jeu. Le serveur local lui propose six outils, `start`, `validate_creation`, `playtest`, `critique`, `render_creation` et `export_creation`. Il ne demande aucune clé de modèle. Le robot utilise la même physique que le jeu. Ses impacts et ses chutes donnent des repères pour régler la difficulté.

## Depuis le terminal à la racine du dépôt

```sh
npm run demo
npm run remix -- fog --weapon blade --shell noire --title "Marée basse"
node src/cli.js check examples/fog.json
npm run workshop -- examples/fog.json
```

`sea`, `space` et `clock` sont des noms intégrés. `fog` ouvre `examples/fog.json`. Utilise un chemin pour `examples/pulse.json`, `examples/rift.json`, `examples/reef.json` ou ton propre `creation.json`.

Chaque commande de création imprime une nouvelle adresse locale. Ajoute `--full` pour les captures, les poses animées et la bande-annonce. La vidéo demande FFmpeg et WebGPU ou WebGL2. Chromium se télécharge uniquement au premier aperçu complet de Studio, si Chrome est absent et que Playwright ne dispose d’aucun navigateur compatible en cache. L’installation, l’atelier, l’export HTML seul et les aperçus pixel isolés ne téléchargent aucun navigateur. Pour bloquer le téléchargement automatique, indique `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1`.

## Dans Veille de brume

[Cartouche modifiable](examples/fog.json) · [Atelier](docs/workshop.png) · [Animations](docs/poses.png)

Un renard porte la dernière étincelle du port au phare. Accroche les étoiles pour gagner des boucliers, puis affronte le gardien. La breloque reprend le motif du phare sur la première jetée.

![Les quatre mondes, du Quai des braises au Dernier feu](docs/worlds.png)

## Faire naître un héros

Appelle `start` avec cet exemple. Le nom détermine le dessin, les couleurs, l’accessoire et les poses. La description du héros prime sur le nom pour les détails reconnus.

```json
{"idea":"Une traversée des nuages","mode":"studio","reference":6,"identity":{"name":"Léon","description":"lapin bleu avec une couronne"}}
```

Pour générer un prénom et un titre français, remplace `identity` par `{"autoName":true,"autoTitle":true,"seed":1140}`. Les deux options sont indépendantes. Les noms déjà utilisés dans la cartouche sont évités. Pour changer le dessin à partir d’un autre nom, passe `identity` dans `validate_creation.edit` avec le dernier `draft`. Les pixels restent modifiables dans le JSON.

Avec `render_creation`, envoie `{"draft":"ID_DU_BROUILLON","birth":true}` pour récupérer l’APNG et quatre PNG. L’export du jeu les inclut aussi. L’ouverture se rejoue au titre et Entrée permet de la passer. Si la réduction des animations est active, seule la lecture volontaire est proposée.

## Observer un monde au repos

Avec `render_creation`, envoie `{"draft":"ID_DU_BROUILLON","landscape":1}`. Le serveur renvoie un APNG de cinq secondes, deux PNG pris au début et à trente secondes, la palette et les périodes d’animation. Le premier monde porte le numéro 1. Aucun navigateur nécessaire pour ce rendu.

Pour un récif de corail ou un port dans la brume, décris le lieu dès le premier appel avec `direct:true`. Sur un brouillon existant, envoie `{"draft":"ID_DU_BROUILLON","world":{"number":1,"motif":"reef","sky":"polar"}}` dans `validate_creation.edit`. Pour le port, utilise `"motif":"mist"` et `"sky":"night"`. Remets `motif` à `null` pour retrouver le choix automatique à partir du nom du monde.

Dans `validate_creation.edit.world`, associe `sky`, `near`, `far` et `motion`. Essaie `{"number":1,"sky":"polar","near":"crystals","motion":"comet","seed":1155}` pour une passe enneigée. Le héros fait se cacher la petite bête du premier plan. Une graine explicite conserve la disposition quand le titre change. Le décor seul est limité à 16 couleurs par monde. Le héros, les effets de combat et le texte conservent leurs couleurs.

## Développement

Lance `npm test` uniquement à la racine du dépôt source après `npm ci`. Le ZIP GitHub contient la suite de tests. L’archive npm l’exclut. Depuis le dossier d’installation, lance `node node_modules/chonk-mcp/src/cli.js check fog` pour vérifier une cartouche. Depuis la racine des sources uniquement, `npm run test:workshop` teste le parcours dans Chrome et `npm start` lance le serveur stdio par défaut avec les outils historiques de pixel art.

La scène intègre [Three.js](studio/console/THREE-LICENSE.txt). La notice accompagne le jeu exporté.
