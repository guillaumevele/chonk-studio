# Pocket Studio · Connecter un agent

[Retour au projet](../README.fr.md) · [English](README.md) · [Atelier](https://guillaumevele.github.io/pocket-studio/pocket/#race) · [Campagne](https://guillaumevele.github.io/pocket-studio/pocket/ville.html)

Tu peux [créer une course personnalisée](https://guillaumevele.github.io/pocket-studio/pocket/gift.html?lang=fr) sans installer le serveur. Dans l’atelier, ouvre le fichier JSON avec **Mes cartouches → Ouvrir un projet JSON**. Clique sur **Essayer** puis sur **Exporter le jeu**. Offre le HTML et conserve le JSON.

## Reprendre un jeu existant

Conserve le JSON de création. Le HTML est la copie jouable. Dans le dossier `pocket`, après `npm ci`, tu peux traiter plusieurs projets en une passe.

```sh
npm run refine -- roman.json
npm run refine -- --remix roman.json roman-long.json
```

Le bilan `refine-*/index.json` sous le dossier de sortie relie chaque fichier aux nouvelles cartouches, recettes et preuves. L’outil continue si un fichier échoue et renvoie un code non nul à la fin. Il lit uniquement les fichiers JSON indiqués. Le bilan contient des chemins locaux, garde-le privé.

Dans un agent MCP, appelle `world_optimize` avec `edition` et soit `draft`, soit le contenu JSON dans `source`. Cela fonctionne aussi avec une recette de score Arcade comportant le champ `game`. Exemple de demande complète pour trois jeux.

```json
{"edition":"remix","selection":[2],"source":{"mode":"library","name":"Ma soirée","missions":[{"id":"race"},{"id":"watch"},{"id":"soar"}]}}
```

Une variante validée inclut `diff`, la liste des réglages modifiés, et `restoreProject`, le chemin du JSON compatible. Dans `diff`, `missions[0]` désigne la première mission et `{"absent":true}` un réglage non précisé. Pour revenir au jeu initial, rouvre ce JSON. Les fichiers d’origine restent intacts.

Pour essayer un changement en cours de course, [commence directement au deuxième ou troisième tour](practice.md) avec `world_practice`. Le pilote a déjà parcouru les tours précédents. L’exercice est hors classement.

- **refresh** recompile la version compatible avec le moteur actuel. Les paramètres de la recette et la clé de sauvegarde du projet sont conservés. Une sauvegarde de navigateur reste liée au stockage local accessible. Le JSON ne contient ni progression ni classement.
- **remix** ajoute une proposition jouable séparée quand un changement passe les contrôles. Les missions sélectionnées conservent les choix explicites de l’auteur. Sans `selection`, toutes sont examinées. Si aucune proposition ne convient, lis `missions` et ses refus. Utilise `world_revise` pour imposer un autre réglage.
- Le pilote rejoue les parcours et les reprises. Huit séquences de commandes répétitives par capacité servent à écarter de nouveaux raccourcis. Le bilan détaille les étapes et les fins. Pour Arcade, la variante change la graine et le niveau ou la bande dorée. Ses épreuves de score sont distinctes.
- `world_preview` avec `scene: "action"`, `draft` et `number` montre les trois étapes du parcours principal. Compare les images du brouillon compatible et de la variante. Vérifie le contraste, les repères et le plaisir de jouer toi-même.
- Pour une édition graphique distincte, ajoute `art: "print"` à `world_export`, `world_preview` en partie ou `world_optimize` avec `edition`. Cette option de rendu sur les mondes 3D est à redonner à chaque export. Les textes et les commandes restent inchangés. Elle ajoute une passe graphique.
- Pour deux joueurs sur le même clavier, envoie `duel: true` à `world_export` avec un brouillon `library` contenant uniquement une mission `race`. Ouvre `duel.html`. Chacun court contre ses propres adversaires sur le même tracé. Départ et pause communs, chronos séparés. Les sessions restent en mémoire.

Pour une recherche de robustesse par lots, omets `edition` et garde le parcours `draft` puis `job` décrit plus bas. Après changement de moteur, repars de l’original du lot. Les projets de plateforme historiques `creation.json` ont leur propre serveur Chonk et se reprennent avec `validate_creation`, champ `studio`.

## Jouer à Pocket Six

Sur l’écran titre, la **Bibliothèque** montre les cartouches disponibles. Ouvre une cartouche, puis choisis **Jouer** ou **Reprendre**. La sélection seule ne démarre aucune nouvelle partie. Sur téléphone, laisse la console de face pour que les commandes suivent l’orientation. Le pouce gauche dirige, le droit agit.

Au clavier, les flèches dirigent, **Espace** remplace A et **X** remplace B. Pendant l’action, tu peux aussi maintenir **Maj** pour B. Dans les dialogues, utilise Espace ou X pour répondre. **P** met en pause. En course, **E** utilise un objet et **R** maintient la vue arrière.

Dans l’atelier, ouvre **Mes cartouches** puis **Personnaliser Pocket Six**. Sélectionne au moins deux jeux et change leur ordre. **Garder le projet** conserve le JSON modifiable pour l’atelier ou pour `world_create`. **Offrir** crée un seul fichier HTML avec une carte et les jeux sélectionnés.

## Choisir la langue du jeu

[Jouer à Lou’s Sky Run en anglais](https://guillaumevele.github.io/pocket-studio/pocket/sky.html) · [Personnaliser le vol](https://guillaumevele.github.io/pocket-studio/pocket/?lang=en&remix=sky)

Le sélecteur en haut de page règle la langue de l’atelier et de la carte. Le menu **Jeu** près de **Ta cartouche** change les commandes et le récit intégré. Les textes que tu as écrits restent intacts.

Pour les onze jeux de l’atelier, passe `project.lang` à `en` ou `fr` (par défaut) dans `world_create`, en mode `studio`, `library` ou `campaign`. Pour créer deux versions, garde le même identifiant de projet et fournis une traduction de tes textes. Les trois épisodes RPG intégrés existent aussi dans les deux langues, dialogues et duels compris. Indique `lang` à la création. La carte cadeau suit la langue du projet, sauf si tu règles `gift.lang`.

**Composer une collection.** Garde au moins deux parcours distincts dans la même langue de jeu. Dans **Mes cartouches → Composer une collection**, choisis de deux à sept parcours, nomme la collection et règle leur ordre. Partage le HTML et conserve le JSON pour le rouvrir dans l’atelier ou avec `world_create`. L’export rapide des derniers parcours reste disponible. Pour partir d’une collection toute prête, choisis **Personnaliser Pocket Six** et change l’ordre des six jeux.

**Offrir une surprise.** Dans l’atelier, ajoute un message et choisis **Après la première étape**. Avec le MCP, passe `"reveal": "first_goal"` dans `gift` lors de `world_export`. Par défaut le texte apparaît dès l’ouverture. En mode différé, le joueur peut toujours le lire à l’avance et le retrouver en pause. Le texte est inclus dans le HTML cadeau et la carte imprimée. Le JSON du projet et la sauvegarde restent sans dédicace.

Essaie cette collection dans `world_create`.

```json
{"project":{"mode":"studio","lang":"fr","games":[{"id":"watch","rules":{"horde":2,"arsenal":"ladder","station":"hall"}},"pulse","soar"]}}
```

Dans **Zombies**, combine le rythme de la horde avec un armement et un lieu. Avec `arsenal`, choisis la carabine (`classic`), la rotation à chaque élimination (`ladder`), le tir automatique (`rapid`), la dispersion (`scatter`) ou la précision (`precision`). Avec `station`, choisis le quai (`platform`) ou ouvre aussi la billetterie (`hall`). Le défi **Une seule vie** (`"survival":true` dans `rules`) retire la seconde chance avec tout armement. Les anciennes recettes gardent la carabine, le quai et la seconde chance.

Dans [Pocket Six](https://guillaumevele.github.io/pocket-studio/pocket/six-fr.html), utilise gauche et droite à l’accueil pour passer d’un jeu à l’autre. Dans les réglages, choisis l’un des onze motifs pour le garder, ou **Auto** pour que la console s’habille aux couleurs de chaque jeu.

## Cacher un secret, relever un hameau

Deux règles ajoutent un lieu qui n’existait pas. Elles restent coupées tant que le projet ne les demande pas, et un ancien JSON n’en reçoit aucune. Une chose change pour tous les hameaux : le potager a maintenant sa parcelle clôturée, à l’écart du chemin. Un village laissé en cours recommence, et ses victoires restent. Dans l’atelier, une nouvelle cartouche démarre avec elles. Cherche **Passage secret** et **Chantier**.

`"secret": "on"` fonctionne dans six jeux. Chacun donne un indice, une entrée, quelque chose à rapporter et un dernier acte différent. On peut gagner sans le trouver. Évite d’en parler dans une fin, car certains joueurs passeront à côté.

| Jeu | Comment entrer | Ce que tu rapportes | Le dernier acte |
| --- | --- | --- | --- |
| `race` | Rouler sur la plaque qui brille à gauche | Un raccourci par la cave, une accélération et un bouclier si tu n’as pas d’objet | Des obstacles traversent la route et les piliers de la cave se balancent |
| `swim` | Tourner le volant au fond de l’eau, puis sonner la cloche du ferry | Une baleine à suivre et de l’air qui dure plus longtemps | La nuit tombe et des méduses barrent la sortie |
| `soar` | Entrer dans la grotte qui chante, avant le phare | Avec trois cloches éveillées sur quatre, une allée libre entre les lanternes | Le crépuscule et des lanternes qui montent de la mer |
| `brawl` | Casser la porte clouée de la troisième rue, puis suivre les tambours | Des gants d’or qui frappent plus fort et toute ta vie | Une panne de courant, avec des lanternes qui tombent sur tout le monde |
| `pulse` | Briser la comète de glace derrière la garde | Un second canon si tu attrapes au moins 8 éclats sur 15 | La reine lève un vent solaire qui te déporte |
| `watch` | Se placer sur la grille entre deux vagues et maintenir B | Toute ta vie et, une fois lancé, le tram 13 de ton côté | La brume. Le tram balaie les rails |

`"build": "on"` appartient à `village`. Ramasse du bois et des pierres, retrouve trois pages d’un carnet et monte trois bâtiments, chacun en trois étapes. L’un est le moulin en ruine. Sur les deux terrains vides, tu choisis un puits ou un poulailler, puis un kiosque ou une cabane. Le moulin donne du pain pour les voisins. Le puits double chaque récolte. Le poulailler laisse une carotte et une fleur chaque matin. Avec le kiosque, les cadeaux comptent davantage. La cabane double tes trouvailles. Tu peux aussi lancer la fête en laissant les terrains vides.

Envoie ceci à `world_create`. Tu obtiens un vol avec une grotte, un hameau à relever et un sauvetage vu de côté.

```json
{
  "project": {
    "mode": "studio",
    "lang": "fr",
    "name": "Le long week-end",
    "games": [
      {
        "id": "soar",
        "title": "La page manquante",
        "hero": "Nina",
        "rules": { "wind": 1, "secret": "on" },
        "ending": "La pianiste du port ouvre le colis. C’est la page perdue au printemps. Elle la joue avant même de s’asseoir.",
        "alternate": "Le colis atterrit sur le pont du bac. À l’arrivée sur l’île, tout l’équipage fredonne la mélodie."
      },
      { "id": "village", "rules": { "build": "on", "climate": 2 } },
      "fog"
    ]
  }
}
```

- La seule valeur acceptée est `"on"`. Pour couper la règle, ne l’écris pas. Dans un brouillon existant, utilise `world_revise` avec `clearRules: ["secret"]` ou `clearRules: ["build"]`.
- `secret` se joue dans la plongée classique. Le serveur le refuse à côté de `"rescue": "expedition"` et explique pourquoi.
- Pour l’ajouter à un jeu existant, appelle `world_revise` avec le brouillon, le numéro de mission et `remix: {"rules": {"secret": "on"}}`. Les autres règles restent en place.

## Régler les jeux

| Jeu | Règle | 1 | 2 | 3 |
| --- | --- | --- | --- | --- |
| village | climate | Soleil | Alternance | Pluie et double récolte |
| race | turbo | Court | Classique | Prolongé |
| race | circuit | Corniche des agrumes | Col des sapins | Baie des néons |
| swim | current | Faible | Changeant | Puissant |
| brawl | supplies | 1 point de vie | 2 points de vie | 3 points de vie |
| watch | horde | Lente | Mixte | Rapide |
| pulse | volley | Verticale | Alternée | Éventail |
| soar | wind | Brise | Alizé | Rafales |

Certaines règles prennent un mot au lieu d’un niveau. `race` accepte aussi `"pit": "crew"`, trois gestes à faire à la main avant le feu vert. `world_catalog` donne les règles de tous les jeux.

## Ce que le serveur vérifie avant d’écrire un fichier

`world_export` lance deux contrôles. Si l’un des deux échoue, aucun fichier n’est écrit.

**Il joue la partie.** Un pilote utilise les mêmes boutons que le joueur et doit atteindre toutes les fins, avec deux reprises de sauvegarde en route. Sur son trajet principal, il doit trouver le secret. Sur l’autre, il ne le cherche pas et doit gagner quand même. Dans un hameau en chantier, les trois bâtiments doivent être terminés. `world_playtest` lance cette partie seule. Chaque parcours indique alors `"secret": "found"` (trouvé) ou `"left alone"` (laissé), ou le nombre de bâtiments dans `built`.

**Il cherche ce qui flotte.** Pour les sept jeux dessinés de côté (`fog`, `fold`, `reef`, `beat`, `moon`, `echo` et `tide`), [stage-check.js](worlds/stage-check.js) construit la scène en 3D sans navigateur et suit le trajet principal. Il cherche une surface sous chaque personnage, sauf si sa pose est un vol, un saut ou une nage. Chaque objet plein posé par le kit de décor doit toucher quelque chose à l’ouverture de la scène, sauf si le code le déclare en l’air. Les plus fins et ceux qui restent hors de l’image sont ignorés, comme les lanternes de papier et les autres formes lumineuses. Si un personnage flotte, l’erreur donne son nom et l’instant. Pour un objet, elle donne la position.

Les autres jeux apparaissent avec `checked: false`. Personne ne les a regardés, alors ouvre `world_preview` et juge toi-même. Le résultat est dans `report.staging` et `rapport.json`. Voici ce que renvoie l’exemple ci-dessus. `looks` compte les poses regardées, `props` les objets pleins de la scène.

```json
{
  "staging": [
    { "mission": 1, "id": "soar", "checked": false, "reason": "Seen from above or behind: this check covers side-on worlds." },
    { "mission": 2, "id": "village", "checked": false, "reason": "Seen from above or behind: this check covers side-on worlds." },
    { "mission": 3, "id": "fog", "checked": true, "passed": true, "looks": 86, "props": 175, "loose": [], "floating": [] }
  ]
}
```

## Se défier sur la même console

Ouvre **Défis** sur la couverture. Choisis **Détente**, **Normal** ou **Expert** et entre un pseudo. Chaque niveau garde sa partie en cours. Le classement local retient les dix meilleurs joueurs, avec une seule victoire par pseudo, celle qui a donné le meilleur résultat. Les scores et pseudos restent dans ce navigateur et ne partent pas avec le cadeau. Le stockage peut être temporaire en navigation privée ou si tu ouvres directement un fichier.

- **[Le dernier tram](https://guillaumevele.github.io/pocket-studio/pocket/tram-fr.html)**. Pivote avec gauche et droite, avance et recule avec haut et bas. Maintiens **A** pour tirer. **B** recharge et libère une onde si elle est prête. Rejoins les balises dorées. [Changer la horde](https://guillaumevele.github.io/pocket-studio/pocket/?lang=fr#watch).
- **[La reine des aurores](https://guillaumevele.github.io/pocket-studio/pocket/aurora-fr.html)**. Maintiens **B** pour absorber les tirs, puis relâche pour riposter. Le réglage `rules.volley` change les salves de la reine.
- **[Course](https://guillaumevele.github.io/pocket-studio/pocket/coupe.html)**. Choisis ton véhicule, attends le feu vert et accélère avec A. Maintiens R ou bas pour voir tes poursuivants. Utilise l’objet de ta caisse avec E ou A + haut. Seuls les temps réalisés sur le podium comptent.
- **[Vol](https://guillaumevele.github.io/pocket-studio/pocket/vol.html)**. Pilote avec les flèches et accélère avec A. Avant chaque arche, presse L, la gâchette haute droite ou **Looping** quand le bouton apparaît. Tu pars avec 3 000 points. Une boucle en rapporte 300, une seconde de vol coûte 10 points et un échec en coûte 200. À gauche, amerris en freinant avec B. À droite, largue la partition avec A au-dessus du bac.

Le pilote automatique vérifie le port sans figure et le bac avec trois figures. Le joueur reste libre sur les deux trajets. Pour offrir le jeu, utilise **Offrir** dans l’atelier ou ajoute à **world_export** un objet **gift** avec **to** et, si tu le souhaites, **from**, **message** et **lang** (fr ou en). Toute personne qui reçoit le HTML cadeau peut lire la dédicace.

## Installer le serveur Pocket

Avec Node.js 20 ou plus récent, pars de la racine du dépôt.

~~~sh
cd pocket
npm ci
node -p "require('node:path').resolve('src/univers.js')"
~~~

La dernière commande affiche le chemin absolu à donner au client. Dans les réglages MCP du client, choisis le transport **stdio**, la commande **node** et ce chemin comme seul argument. Définis la variable **CHONK_OUTPUT** avec le chemin absolu d’un dossier où tu peux écrire. Ce serveur s’appelle **pocket-studio**. Le [serveur Chonk historique](../docs/GUIDE-CHONK.fr.md) utilise un autre point d’entrée.

Le serveur fonctionne localement. Un navigateur est nécessaire aux aperçus et aux rendus. Ton client peut faire appel à un modèle payant et transmettre le texte que tu lui fournis. Utilise des prénoms fictifs pour les essais.

Pour essayer le client fourni avec Chrome installé, exécute `npm run quick` dans le dossier `pocket`, ou `npm run quick -- --en` pour jouer en anglais.

## Créer une cartouche arcade

Avec `arcade_create {}`, tu obtiens **Le facteur de minuit**, **Dernière bande** et **Sous la patte** en français. Vise l’enveloppe sur chaque toit pour gagner un timbre. Trois timbres donnent droit à un sauvetage en planeur. Au billard, prends le losange turquoise avant le premier rebond pour ménager la bande. Dès le deuxième tableau de la pince, si tu as subi un choc, relâche tôt sur la carpe de jade pour gagner 50 points de plus ou descends au centre pour effacer un choc.

Pour le **Défi du jour**, livre cinq lettres, gagne deux couronnes, puis vide le premier tableau de la pince avec le médaillon. Les trois scores s’additionnent. Tu peux reprendre à la dernière étape validée le même jour sur le même navigateur si le stockage local est disponible. « Jeu libre » te ramène à ta variante. Les anciennes sauvegardes restent accessibles dans leur fichier d’origine. La bande d’or utilise son propre record de billard et sa propre progression quotidienne.

Pour offrir une tournée, essaie `arcade_create {"game":"midnight","cushion":"gold","recipient":"Lou"}`. Après la première couronne, touche la bande dorée en premier, puis une deuxième bande. Le bouton marque une courte pause si la trajectoire mène à la couronne sans tomber dans une brèche. Tu dois relâcher pour tirer. Sans trajectoire accessible aux deux commandes, la bande imposée disparaît. Le jeu seul accepte aussi `{"game":"bank","cushion":"gold"}`. Omettre `cushion` conserve le billard classique.

Le chat répond par une carte PNG à la fin du défi de minuit. Il a sept réponses, une par jour de la semaine. Le prénom facultatif figure dans les fichiers partagés. Utilise un surnom de 16 caractères au plus. Le dessin ne modifie aucun score. Le rapport distingue le premier pas où le pilote valide l’étape (`firstClear`) de celui où il finit les trois objectifs libres (`firstMastery`). Pour la bande d’or, `button.holds` donne les durées des appuis à 60 pas par seconde sur la graine du jeu libre.

Demande à ton agent d’appeler `arcade_create` avec `{"game":"midnight","lang":"fr","level":1,"seed":37}`. Choisis `fox`, `bank`, `claw` ou `ray` pour un seul jeu. La cartouche classique `trio` commence par les six étoiles de Nacre. Utilise `fr` ou `en`, un niveau de 1 à 3 et une graine de 1 à 2147483647 pour le jeu libre. Le défi utilise la date locale d’entrée et le niveau choisi.

Après contrôle automatique, ouvre `jeu.html` hors ligne. Le dossier contient aussi `rapport.json` et `projet.json`. Modifie un champ du projet et envoie son contenu directement à `arcade_create` pour obtenir une nouvelle cartouche sans modifier l’originale. Cette recette est indépendante des campagnes de `world_create`.

## Créer la suite du Grand Prix

Donne à l’agent le fichier [lou.json](../docs/pocket/lou.json), ou celui que tu viens de créer, et demande-lui de conserver l’original.

Sur le Col des sapins, sélectionne **Neige évolutive** dans l’atelier ou utilise `rules: {circuit: 2, snow: "tracks"}`. La neige tassée est plus rapide et moins adhérente. Changer de circuit désactive cette option. Les anciennes courses gardent leur conduite d’origine. Pour retrouver une chaussée sèche sans quitter le col, appelle `world_revise` avec le brouillon, le numéro de mission et `clearRules: ["snow"]` comme seule modification.

> Garde le pilote et le circuit. Raccourcis le turbo, écris deux fins inédites et vérifie que les deux parcours aboutissent et peuvent reprendre. Exporte la suite séparément.

| Outil | Ce qu’il faut vérifier |
| --- | --- |
| world_catalog | La mécanique existe dans le catalogue. |
| world_create | Le contenu du fichier passe dans le paramètre **project**. Conserve le JSON, car le brouillon en mémoire expire. |
| world_revise | Pour changer la mission 1, utilise **number** à 1 et **mission** avec la mission complète révisée. Préserve **hero** et **seed**, passe **rules.turbo** de 3 à 1 et modifie **ending** et **alternate**. |
| world_playtest | Avec le nouveau **draft**, vérifie la réussite et la reprise de chaque parcours. La simulation ne mesure pas le plaisir de jouer. |
| world_export | Récupère le jeu, le projet et le rapport. Active **console** pour la console virtuelle et **split** pour des fichiers distincts par mission. |

Pour regarder une scène, utilise **world_preview**. Pour relier plusieurs épisodes, utilise **world_expand** avec **before** et **pages**. [Exemples d’escales](escales.json) · [Tableau des réglages](#régler-les-jeux)

## La quatrième note

Lance **world_create** avec ces paramètres pour jouer à une campagne de cinq missions.

```json
{"project":{"mode":"studio","adventure":"reef","lang":"fr"},"playNow":true}
```

Joue quatre chapitres par parcours. Amarrer le filet change la traversée. Guide la famille au large pour rejoindre l’hydravion ou à la nurserie pour rallier les bassins de lys. Les deux chemins mènent au village puis aux cloches. **world_revise** permet de réécrire un chapitre et **world_expand** d’ajouter des escales. Garde le JSON exporté pour la suite.

Pour la plongée seule, utilise <code>{"mode":"studio","games":[{"id":"swim","rules":{"rescue":"expedition"}}]}</code> comme projet. Omettre rescue conserve la plongée classique. Appuie sur B pour appeler et maintiens le bouton près du filet. Au clavier utilise X. Avec **world_playtest**, les deux pilotes essaient chacun une décision sur le filet et une sortie. Le rapport rescue indique les notes, les retours à une poche d’air et le passage de la famille.

## Chercher les victoires trop faciles

Lance **world_playtest** avec l’identifiant du brouillon et **challenge** à true. Pour chaque mission et chaque trait accessible, le serveur compare le pilote à huit façons de jouer sans regarder l’écran, dont rester immobile, maintenir une touche et alterner deux actions. Chaque essai s’arrête après trois minutes simulées au maximum.

Dans **challenge.cases**, lis **shortcuts** pour connaître les commandes gagnantes, puis **trials** pour voir les étapes atteintes et la fin. Une victoire répétitive peut être voulue, notamment pour l’accessibilité. Le contrôle laisse **passed** et l’export inchangés.

Essaie **world_revise** sur une mission Forge avec <code>{"remix":{"rules":{"style":"dodge"}}}</code> en ajoutant **draft** et **number**. Dans l’atelier, choisis **Esquive et riposte**. Quand le cercle se fixe, sors de la cible. Reviens frapper le poing après son impact. Pour la fin musicale, reste au centre et pare. Relance le test sur le nouveau brouillon et compare les deux rapports.

## Reprendre une production longue

Dans le dossier Pocket, la première commande ci-dessous arrête volontairement la passe après un lot avec le code de sortie 2. Pour reprendre, remplace IDENTIFIANT par la valeur affichée et conserve le même dossier de sortie.

~~~sh
node production.mjs expand demo --passes=5 --batch=3 --lots=1
node production.mjs expand job=IDENTIFIANT
~~~

Pour travailler sur une aventure existante, commence par une copie. Les outils **world_produce** et **world_optimize** exécutent des séries limitées, avec reprise. Le scénario dépend des dialogues, des choix et des conséquences que tu fournis.

~~~sh
node production.mjs optimize roman-long.json --batch=3 --passes=5
~~~

## Contrôler le résultat

Dans le dossier Pocket après installation, lance **node test7.mjs essai** avec un nouveau dossier de destination pour chaque essai. La commande appelle le serveur MCP réel. **npm test** vérifie notamment les variantes et la reprise. **npm run test:studio** utilise Chrome pour tester les imports et les exports de l’atelier. Les sauvegardes dépendent du navigateur et de l’emplacement des fichiers. Garde tes projets JSON en lieu sûr.

**npm test** couvre aussi les secrets, le chantier, les textes anglais et les objets qui flottent. Chaque contrôle se lance seul depuis ce dossier.

- `node secret-test.mjs` passe par la cave sur les trois circuits. `node secrets-test.mjs` fait de même pour les cinq autres secrets.
- `node hamlet-test.mjs` termine des villages avec et sans chantier.
- `node english-test.mjs` joue chaque jeu en anglais, puis le joue mal pour faire apparaître les avertissements et les défaites. Il affiche toute ligne qui contient encore des accents ou des mots français courants. Les épisodes RPG ont leur contrôle dans `node languages-test.mjs`. Aucun des deux ne juge le style.
- `node grounding-test.mjs` cherche ce qui flotte sur plusieurs graines et personnages. Ajoute un jeu, par exemple `fog`, pour ne tester que lui, ou `--all` pour essayer les sept personnages.

[Licence ISC](LICENSE) · Les jeux exportés incluent les mentions relatives à Three.js, DM Sans et Fraunces.
