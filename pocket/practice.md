# Essayer un tour de course

Demande à ton agent de reprendre ton projet et de te faire essayer le dernier tour en coupé. Il utilise le JSON de création dans `world_create` puis le brouillon obtenu avec `world_practice`.

```json
{"draft":"<identifiant retourné par world_create>","number":1,"stage":3,"vehicle":"coupe"}
```

Ouvre le fichier HTML indiqué dans `page`. Choisis **Piloter** pour entrer en piste, déjà lancé. Dans le menu de pause, **Recommencer** te ramène au même point. Les temps et les positions reflètent le début de course du pilote. L’exercice est hors classement et ne modifie aucune progression.

- `number` désigne la mission de course, à partir de 1. Par défaut, la première mission du projet.
- `stage` demande le deuxième ou le troisième tour, soit 2 ou 3.
- `vehicle` vaut `kart` par défaut, ou `coupe`. Le rendu `art` accepte aussi `print`.
- Les commandes du pilote sont rejouées à chaque départ. Le tassement de la neige reflète donc les passages précédents. `packedCells` compte les cellules affectées sur le circuit avec traces.
- La course est isolée du reste de la campagne. Si plusieurs talents mènent à cette mission, le premier accessible est indiqué dans `trait`. Le fichier ne lit pas ta sauvegarde personnelle.

## Practice a lap

Load the project JSON with `world_create`, then call `world_practice` with its draft and the lap you want. Open `page` offline and select **Drive**. Pause and choose **Restart** to repeat the same rolling start. The simulation replays the pilot’s inputs, including the snow already packed by the field. This standalone session uses the first reachable trait. It neither loads nor updates personal saves or leaderboards.

Use a race mission number starting at 1, set `stage` to 2 or 3, and choose `kart` or `coupe` as the vehicle. The default is mission 1 with the kart. The print finish is available with `art` set to `print`.

```sh
node practice-test.mjs
```
