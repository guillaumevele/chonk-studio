# Trois cartouches à modifier

Ouvre [la galerie](GALERIE.html) hors ligne. Les aperçus rejouent les commandes du robot. Clique sur **Jouer** pour prendre la main. Entrée démarre ou suspend la partie. Les flèches déplacent le personnage, Espace le fait sauter, X déclenche le pouvoir et C utilise l’arme.

| Référence MCP | Jeu et projet | Première mission |
|---|---|---|
| 5 | [Bassline Express](pulse.html) · [JSON](pulse.json) | Frappe sur le temps pour faire apparaître les marches. Enchaîne les pulsations pour augmenter la valeur des pièces. |
| 6 | [Fold the Sky](rift.html) · [JSON](rift.json) | Attire le personnage vers le plafond pour saisir un losange. Garde une inversion pour franchir le gouffre. |
| 7 | [Reef Patrol](reef.html) · [JSON](reef.json) | Renvoie un boulet avec X, puis vise le gardien à l’arc avec C. |

Dans ces trois jeux, il faut réussir au moins une cible de pouvoir par monde. Le compteur passe à OK. Après un échec, la section recommence. Le réglage `requirePower` est facultatif. Les cartouches existantes gardent leurs règles.

Pour modifier un jeu avec un agent, appelle `start` avec `{"idea":"Une course sous la pluie","mode":"studio","reference":5}`. Passe le dernier `draft` à `validate_creation` dans `edit`, puis à `playtest`, `critique` et `export_creation`. Chaque monde accepte un motif animé `motion` parmi `kite`, `whale`, `windmill`, `manta`, `volcano`, `moth`, `jelly`, `comet` et `pulse`.

Pour obtenir seulement une animation, appelle `render_creation` avec le JSON ci-dessous, sans brouillon.

```json
{"effect":{"kind":"projectile","palette":["#14245a","#2261e7","#31ccff","#aff7ff"],"core":"#fffef7","frames":9,"size":48,"seed":1140}}
```

Les cinq types sont `projectile`, `impact`, `pickup`, `aura` et `dust`. La palette contient trois ou quatre tons du foncé au clair, plus un cœur séparé. Pour l’aura, `power` accepte `saber`, `magnet`, `gravity`, `beat` et `ice`. Le résultat contient les chemins de la feuille PNG horizontale et de l’APNG transparent, le point d’ancrage, les couleurs et la durée d’une image. Les options de la feuille s’appliquent à l’export isolé. Le jeu sélectionne automatiquement le même générateur à l’échelle de la console.

Depuis la racine, `node src/cli.js build examples/reef.json` crée une copie indépendante. Après modification des trois références, `node examples/build.mjs` régénère leurs HTML et la galerie.
