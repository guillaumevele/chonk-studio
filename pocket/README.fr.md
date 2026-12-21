# Pocket Studio · Connecter un agent

[Retour au projet](../README.fr.md) · [English](README.md) · [Atelier](https://guillaumevele.github.io/chonk-studio/pocket/#race) · [Campagne](https://guillaumevele.github.io/chonk-studio/pocket/ville.html)

Tu peux [créer une course personnalisée](https://guillaumevele.github.io/chonk-studio/pocket/gift.html?lang=fr) sans installer le serveur. Dans l’atelier, ouvre le fichier JSON avec **Mes cartouches → Ouvrir un projet JSON**. Clique sur **Essayer** puis sur **Exporter le jeu**. Offre le HTML et conserve le JSON.

## Installer le serveur Pocket

Avec Node.js 20 ou plus récent, pars de la racine du dépôt.

~~~sh
cd pocket
npm ci
node -p "require('node:path').resolve('src/univers.js')"
~~~

La dernière commande affiche le chemin absolu à donner au client. Dans les réglages MCP du client, choisis le transport **stdio**, la commande **node** et ce chemin comme seul argument. Définis la variable **CHONK_OUTPUT** avec le chemin absolu d’un dossier où tu peux écrire. Ce serveur s’appelle **pocket-studio**. Le [serveur Chonk historique](../docs/GUIDE-CHONK.fr.md) utilise un autre point d’entrée.

Le serveur fonctionne localement. Un navigateur est nécessaire aux aperçus et aux rendus. Ton client peut faire appel à un modèle payant et transmettre le texte que tu lui fournis. Utilise des prénoms fictifs pour les essais.

## Créer la suite du Grand Prix

Donne à l’agent le fichier [lou.json](../docs/pocket/lou.json), ou celui que tu viens de créer, et demande-lui de conserver l’original.

> Garde le pilote et le circuit. Raccourcis le turbo, écris deux fins inédites et vérifie que les deux parcours aboutissent et peuvent reprendre. Exporte la suite séparément.

| Outil | Ce qu’il faut vérifier |
| --- | --- |
| world_catalog | La mécanique existe dans le catalogue. |
| world_create | Le contenu du fichier passe dans le paramètre **project**. Conserve le JSON, car le brouillon en mémoire expire. |
| world_revise | Pour changer la mission 1, utilise **number** à 1 et **mission** avec la mission complète révisée. Préserve **hero** et **seed**, passe **rules.turbo** de 3 à 1 et modifie **ending** et **alternate**. |
| world_playtest | Avec le nouveau **draft**, vérifie la réussite et la reprise de chaque parcours. La simulation ne mesure pas le plaisir de jouer. |
| world_export | Récupère le jeu, le projet et le rapport. Active **console** pour la console virtuelle et **split** pour des fichiers distincts par mission. |

Pour regarder une scène, utilise **world_preview**. Pour relier plusieurs épisodes, utilise **world_expand** avec **before** et **pages**. [Exemples d’escales](escales.json) · [Catalogue des réglages](README.md)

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

[Licence ISC](LICENSE) · Les jeux exportés incluent les mentions relatives à Three.js, DM Sans et Fraunces.
