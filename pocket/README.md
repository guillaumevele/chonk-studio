# Pocket Studio

[Create a cartridge](https://guillaumevele.github.io/pocket-studio/pocket/?lang=en#village) · [Play the campaign, in French](https://guillaumevele.github.io/pocket-studio/pocket/ville.html) · [Play on Pocket 01](https://guillaumevele.github.io/pocket-studio/pocket/reef-en.html)

Build a small game in your browser or connect an MCP client for longer stories. Open the local workshop with `npm ci` and `npm run studio:offline`, then open `Pocket-Studio.html` in your browser. The links above point to the published edition, which may have different features.

[Play Lou’s Sky Run](https://guillaumevele.github.io/pocket-studio/pocket/sky.html) · [Edit the flight](https://guillaumevele.github.io/pocket-studio/pocket/?lang=en&remix=sky) · [Français](README.fr.md)

## Revisit existing games

Keep the editable project JSON. In the `pocket` directory, after `npm ci`, process one or several files with `npm run refine -- roman.json` or `npm run refine -- --remix roman.json roman-long.json`. Find paths to each output and proof in `refine-*/index.json` under the output directory. This local log contains file paths. A failed input does not stop the next one and sets a nonzero exit code.

Call `world_optimize` with `edition` and either a `draft` or the JSON object in `source`. Arcade score recipes need a `game` field. Platformer `creation.json` files belong to the separate Chonk server and its `validate_creation` tool. HTML files are playable exports.

```json
{"edition":"remix","selection":[2],"source":{"mode":"library","lang":"en","name":"After hours","missions":[{"id":"race"},{"id":"watch"},{"id":"soar"}]}}
```

A verified remix includes `diff`, the changed settings, and `restoreProject`, the path to the compatible JSON. In the diff, `missions[0]` is the first mission and `{"absent":true}` marks an unspecified setting. Reopen that JSON to go back. The original files stay untouched.

To try a change mid-race, [start at lap two or three](practice.md) with `world_practice`. The pilot has driven the preceding laps. Practice runs are unranked.

- **refresh** rebuilds the compatible edition. Save keys stay stable. Browser storage still needs to be accessible at the same origin. A JSON project does not carry player progress.
- **remix** also tries an independent playable variation. Omit `selection` to consider every mission. Explicit mission settings are kept. Look for changes and rejected proposals in the receipt. Each accepted route must preserve its endings, pass checkpoint replay and avoid new wins from the eight repetitive input patterns per trait. Arcade uses separate score tests and changes the seed plus the level or gold cushion.
- Use `world_preview` with `scene: "action"`, `draft` and `number` to see all three stages of the main pilot route. Compare visibility and play both versions. Automated runs do not rate enjoyment.
- Pass `art: "print"` to `world_export`, in-game `world_preview`, or a `world_optimize` edition for a separate print treatment of the 3D world. This adds a rendering pass. Supply it again for future exports.
- Use `world_export` with `duel: true` and one `race` in a `library` to add `duel.html`. Two keyboard players race on parallel copies of the course with separate opponents. Both start and pause together. Sessions live in memory.

Keep the existing `draft` then `job` flow without `edition` for robustness batches. After an engine update, start a new job from the original recipe.

## Playing Pocket Six

On the title screen, open **Library** to browse the available cartridges. Open a cartridge, then choose **Play** or **Resume**. Browsing alone leaves your progress intact. On a phone, keep the front view to let the controls adapt to orientation. Steer with your left thumb and use the action buttons with your right.

Use the arrows to move, **Space** for A and **X** for B. During gameplay, **Shift** also works for B. Answer dialogue with Space or X. **P** pauses. In a race, press **E** to use an item and hold **R** to look behind.

In the workshop, open **My games** and choose **Customize Pocket Six**. Pick at least two games and put them in order. **Save project** keeps editable JSON for the workshop or `world_create`. **Give as a gift** bundles your selection with a printable card in one HTML file.

## Choose the game language

The selector at the top changes the editor and gift card language. The **Game** selector beside **Your cartridge** changes the game controls and built-in story. Your own writing stays as you wrote it.

For the 11 workshop games, set `project.lang` to `en` or `fr` (default) in `world_create`. This works with `studio`, `library` and `campaign`. To release both versions, reuse the project ID and supply translated copies of any custom lines. The three built-in RPG episodes also exist in both languages, including dialogue and duels: set `lang` when you create one. The gift card follows the project language unless you set `gift.lang`.

**Make a collection.** Save at least two distinct courses in the same game language. Open **My games → Arrange collection**, pick two to seven courses, name the collection and set the order. Share the HTML. Keep the JSON to reopen it in the workshop or with `world_create`. You can still export the most recent courses in one click. To start from a finished collection, choose **Customize Pocket Six** and reorder the six games.

**Hide a surprise.** Add a note and choose **After the first milestone** in the workshop, or pass `"reveal": "first_goal"` inside `gift` when calling `world_export`. The default shows the note immediately. Players can read a delayed note early or revisit it on pause. The gift HTML and printed card contain the full text. The project JSON and game saves omit it.

Try this collection with `world_create`.

```json
{"project":{"mode":"studio","lang":"en","games":[{"id":"watch","rules":{"horde":2,"arsenal":"ladder","station":"hall"}},"pulse","soar"]}}
```

In **Zombies**, combine horde speed, weapon and location. Set `arsenal` to `classic` for a carbine, `ladder` to switch weapons after every elimination, `rapid` for automatic fire, `scatter` for spread or `precision` for precision fire. Choose `platform` or `hall` for `station` to play on the platform alone or open the ticket hall too. The **One life** challenge (`"survival":true` in `rules`) removes the second chance with any weapon. Existing recipes keep the carbine, platform and second chance.

- **[Last Tram](https://guillaumevele.github.io/pocket-studio/pocket/tram.html)**. Turn with left and right, move with up and down. Hold **A** to fire. **B** reloads and releases a shockwave when charged. Stand on the gold beacons between waves. [Edit the horde](https://guillaumevele.github.io/pocket-studio/pocket/?lang=en#watch).
- **[Aurora Queen](https://guillaumevele.github.io/pocket-studio/pocket/aurora.html)**. Hold **B** to absorb enemy shots, then release for a counterattack. `rules.volley` changes the queen’s firing pattern.
- **[Race the cup](https://guillaumevele.github.io/pocket-studio/pocket/cup.html)**. Pick a vehicle, collect an item and look back before using it.

## Hide a secret, rebuild a hamlet

Two rules add a place that wasn’t there before. Both are off unless the project asks for them, so an older JSON gets neither. One thing did change for every hamlet: the vegetable garden now has its own fenced plot, away from the main path. A village you had left halfway starts again, and its victories stay. In the workshop, a new cartridge starts with them on. Look for **Secret** and **Building**.

`"secret": "on"` works in six games. Each one gives a clue, a way in, something to take back with you and a different last act. You can win without finding it. An ending shouldn’t mention it either, since some players will drive straight past.

| Game | How you get in | What you leave with | The last act |
| --- | --- | --- | --- |
| `race` | Drive over the glowing plate on the left | A shortcut through the cellar, a burst of speed and a shield if your hands are empty | Things roll across the road and the cellar pillars start to swing |
| `swim` | Turn the wheel on the sea bed, then ring the bell inside the ferry | A whale to follow, and air that lasts longer | Night falls and jellyfish drift across the way out |
| `soar` | Fly into the singing cave before the lighthouse | With three of the four bells awake, an open lane between the lanterns | Dusk, with wish lanterns rising from the sea |
| `brawl` | Punch through the boarded door in the third street, then follow the drums | Golden gloves that hit harder, and full health | A blackout, with lanterns falling on everyone |
| `pulse` | Break the ice comet behind the guard | A second gun if you catch at least 8 of the 15 shards | The queen raises a solar wind that pushes you sideways |
| `watch` | Stand on the grate between two waves and hold B | Full health, and tram 13 on your side once it’s running | Fog. The tram sweeps the rails |

`"build": "on"` belongs to `village`. Pick up wood and stone, find three pages of a notebook and raise three buildings, each in three steps. One is the ruined mill. On the two empty lots you choose a well or a henhouse, then a bandstand or a treehouse. The mill bakes bread for the neighbours. The well doubles every harvest. The henhouse leaves a carrot and a flower each morning. The bandstand makes gifts count for more. The treehouse doubles what you find. You can still hold the party with the lots empty.

Send this to `world_create`. It holds a flight with a cave in it, a hamlet to rebuild and a side-on rescue.

```json
{
  "project": {
    "mode": "studio",
    "lang": "en",
    "name": "The Long Weekend",
    "games": [
      {
        "id": "soar",
        "title": "The Missing Page",
        "hero": "Nina",
        "rules": { "wind": 1, "secret": "on" },
        "ending": "The harbour pianist opens the parcel. It’s the page she lost last spring. She plays it before she’s even sat down.",
        "alternate": "The parcel lands on the ferry deck. By the time the boat reaches the island, the whole crew can hum it."
      },
      { "id": "village", "rules": { "build": "on", "climate": 2 } },
      "fog"
    ]
  }
}
```

- The only accepted value is `"on"`. Leave the rule out to turn it off. In an existing draft, use `world_revise` with `clearRules: ["secret"]` or `clearRules: ["build"]`.
- `secret` belongs to the classic dive. The server refuses it next to `"rescue": "expedition"` and says why.
- To add one to a game you already have, call `world_revise` with the draft, the mission number and `remix: {"rules": {"secret": "on"}}`. The other rules stay.

## What can I make?

- **Quick start** (`npm run quick`) lets you name a game and play it on the virtual console.
- **Workshop** lets you tune the rules, characters and endings. Try a different course seed or create a collection. In [Pocket Six](https://guillaumevele.github.io/pocket-studio/pocket/six.html), each game has its own design. Choose any of the eleven faceplates in Settings or select **Auto** to match the current game.
- **MCP** lets a connected agent turn a brief into a project using the available game types and rules. Ask it to list the supported mechanics first, tell you which requests do not fit, test the routes and return the HTML and editable project. The server runs locally. Your choice of agent determines which services see your brief.

Try this with a connected agent.

> Make a game about a night courier who has to decide whether to return a sealed letter. Use the village setting. Give the courier a partner and write two endings in French. Before exporting, explain what the player can actually do and show the result of testing each ending.

The simulator checks whether routes can be finished. It cannot tell you whether the story works or whether a human will enjoy the game.

## Pass the controller

Open **Challenges** (**Défis** in French) on the game's title screen. Pick **Relaxed**, **Normal** or **Expert** and enter a nickname. Each mission keeps separate attempts by difficulty. Returning to a level resumes its unfinished run. A local top ten keeps each player's best winning result at that level. The nickname and scores stay in the browser, outside the gift and project files. File URLs and private browsing may not retain them. This is a shared-device challenge, with no online leaderboard.

**[Fly the mail plane](https://guillaumevele.github.io/pocket-studio/pocket/vol.html)**. Steer with the arrow keys, use **A** to accelerate and **B** to brake. Before each arch, press **L**, the right shoulder button, or **Looping** when it appears. The three optional loops add 300 points each. Start with 3,000 points, lose 10 per second and 200 per missed attempt. Land to the left with **B**, or release the parcel above the ferry on the right with **A**. The simulator tests the harbour route without tricks and the ferry route with three loops. Both routes are open to either play style.

## Race on three tracks

Choose **Racing** (Course) in the workshop. Pick a track and set the boost duration separately. In a turn, hold A (accelerate) and B (brake) together to drift. Drive through a crate, then press **A + Up** or **E** to use the item. Hold **Down** or **R** to look back.

On Pine Pass only, set `rules: {circuit: 2, snow: "tracks"}` or select **Dynamic snow** in the editor. Packed snow is faster but offers less grip. Changing tracks clears this setting. Existing races keep their original handling. To keep Pine Pass and return to dry conditions, use `world_revise` with the draft, mission number and `clearRules: ["snow"]` alone.

To compare all three tracks with the same seed, ask your agent to run `world_create` with `project.mode` set to `studio` and three games using `id: "race"`, `seed: 247` and `rules.circuit` set to 1, 2 and 3. Use `world_revise` with `remix: {rules: {circuit: 3}}` to switch an existing race to Neon Bay while keeping its boost setting. Keep the project's JSON for the next edit. The new handling restarts unfinished races imported from the previous engine while keeping wins and progress in other games.

## Make a quick arcade game

The default cartridge includes **Midnight Mail**, **Last Cushion** and **Dream Claw**. Land on an envelope to earn a stamp. Three stamps unlock a rescue glider. In billiards, take the turquoise diamond before the first bounce to protect that cushion. From the second claw board onward, if you have a strike, release early on the jade carp for 50 extra points or lower the claw to its center to clear a strike.

In the offline **Daily challenge**, deliver five letters, win two crowns, then collect a medallion and clear the first claw board. Your score combines all three legs. Resume after your last completed leg on the same day and difficulty when local storage is available. Free play returns you to your variant. Older saves stay available to the original files. Golden Cushion keeps its own billiards record and daily progress.

To make a gift, try `arcade_create {"game":"midnight","lang":"en","cushion":"gold","recipient":"Lou"}`. After the first crown, hit the gold cushion first, then bank once more. When aiming with one button, the cue briefly holds a safe line to the crown. Release to shoot. If no gold route works with both controls, the restriction lifts. For a single game use `{"game":"bank","lang":"en","cushion":"gold"}`. Omit `cushion` for the original table.

Finish the midnight challenge to get a PNG postcard from the cat. There are seven replies, one per weekday. The optional recipient appears in the shared files. Use a nickname of up to 16 characters. The illustration never affects scoring. The report shows when the pilot first clears the relay target (`firstClear`) and all three free-play goals (`firstMastery`). For Golden Cushion, `button.holds` records button durations in 60 Hz simulation steps on the free-play seed.

Ask your agent to call `arcade_create` with `{"game":"midnight","lang":"en","level":1,"seed":37}`. Use `{}` for the default French cartridge. Pick `fox`, `bank`, `claw` or `ray` for a single game. The classic `trio` starts with six stars in Nacre. Choose `fr` or `en`, levels 1 to 3 and seeds 1 to 2147483647 for free play. The challenge uses the local date on entry and your chosen level.

After automated checks, open `jeu.html` offline. Its folder also holds `rapport.json` and `projet.json`. Change one field in the project and pass its contents directly to `arcade_create` for a new cartridge. The original stays intact. Arcade recipes are independent of `world_create` campaigns.

## Make a cartridge with the included MCP client

Run `npm ci`, then `npm run quick` with Google Chrome installed. For English controls and games, use `npm run quick -- --en`. Choose a game and give it a title. The client sends that template and title to the local MCP server. The game opens on the virtual console once the server has played and restored both routes.

The terminal prints the paths to the console, the standalone game, its editable JSON and the test report. Look for a new folder under `sorties`, or set `CHONK_OUTPUT` to choose another location. Close the window to end the client session. Run it again for a new cartridge. For individual characters, endings and settings, import the JSON into the workshop.

## Take a game home

Select a game, change the title, colour and rules, then press **Preview**. Rename the cast and write two endings under **Characters, story and endings**. **Export game** saves one offline HTML file. **MCP project** saves its editable JSON. To continue, open **My games → Open a JSON project** with a single project from the workshop. Keep a copy of your JSON before changing devices.

Use arrows and A/B, a gamepad or the touch controls. P pauses. In the campaign, visit the houses on the first island. At a shared doorstep A takes you inside and B talks to the neighbour. Walk to the stove, workbench or bed and press A. Return to the entrance or use B to leave. Outdoors, B can also track a hidden keepsake after the opening conversation.

## Make a game for someone

1. Open your local workshop. Pick a game and write a challenge for someone you know. For example, have a pilot carry a half-finished song to the port. A piano on shore and a violin on the ferry give you two different endings.
2. Select **Offrir** or **Give as a gift**. Add the recipient, a short note and an optional signature. The editor checks both routes and downloads one HTML file. The recipient can print the illustrated A6 postcard and open the game in the same file. Reload to see the card again.
3. Keep the editable JSON for yourself. Only the dedicated file includes the card. Names you put in the story itself will of course also appear in the story and project. The recipient can read the message in the file, so share it privately.

With an MCP agent, call `world_export` with your draft ID and an optional `gift` object.

```json
{
  "draft": "<draft ID from world_create>",
  "gift": {
    "to": "Lou",
    "message": "I saved the kart for you. If you win, I get to try the coupe.",
    "from": "Sam",
    "lang": "en"
  }
}
```

The response adds a `gift` path to `cadeau.html` alongside the ordinary files. It contains the whole project as a playable game, even with `split` enabled. The card follows the project language. Set `gift.lang` to `fr` or `en` to choose another. Only `to` is required. Names support up to 32 UTF-16 units and the note up to 180, as in the editor. Spaces and line breaks are condensed. When using an agent, its provider may see the message. Use the offline workshop to keep it on your device.

For a complete example, create an empty folder called `demo` then run `node cadeau-vol.mjs demo`. This asks the local server to create, test and export the flight story with its two endings. Open the HTML with a WebGL 2 browser. You can also import the JSON into the workshop, rewrite the endings and make another gift.

## Connect a local agent

Run `npm ci` in this folder with Node.js 20 or later. Give your stdio MCP client the command `node` and the absolute path to `pocket/src/univers.js` as its only argument. Set `CHONK_OUTPUT` to an absolute, writable folder for exports. Preview and pixel rendering use a local browser. Other tools can produce ordinary HTML cartridges without a running browser.

Try asking your agent to build a coastal relay. Give the diver a reason to make the crossing, let the rescue determine the next stop, and offer a choice of kart or coupé for the trip home. Ask it to test both routes before exporting each game and the connected story.

1. Call `world_catalog` for the supported mechanics. Use `world_create` with this example. Keep the returned `project` on disk. A `draft` is temporary.
2. Use `world_revise` with the draft, a one-based mission number and a `remix` object. Change the cast, goal, seed or mechanics. Call `world_expand` with `before` and custom `pages` to insert playable stops. See [the twelve sample stops](escales.json).
3. Use `world_playtest` for route and resume checks, then `world_preview` to inspect a scene. Use `world_export` with `console` and `split` enabled for the collection, the separate cartridges and the virtual console. `world_produce` and `world_optimize` run bounded production passes and support resume.

```json
{
  "project": {
    "mode": "studio",
    "lang": "en",
    "format": "branches",
    "games": [
      { "id": "swim", "rules": { "current": 1 } },
      { "id": "race", "rules": { "turbo": 3 } },
      { "id": "village", "rules": { "climate": 3 } }
    ]
  }
}
```

| Game | Rule | 1 | 2 | 3 |
| --- | --- | --- | --- | --- |
| village | climate | Sunny | Mixed | Rain and double harvest |
| race | turbo | Short | Standard | Extended |
| race | circuit | Tangerine Coast | Pine Pass | Neon Bay |
| swim | current | Gentle | Changing | Strong |
| brawl | supplies | 1 health | 2 health | 3 health |
| watch | horde | Slow | Mixed | Fast |
| pulse | volley | Vertical | Alternating | Fan |
| soar | wind | Breeze | Trade winds | Gusts |

Some rules take a word instead of a level. `race` also accepts `"pit": "crew"`, three jobs to do by hand before the lights. `world_catalog` lists the rules of every game.

## What the server checks before it writes a file

`world_export` runs two checks. If either one fails, no file is written.

**It plays the game.** A pilot uses the same buttons as a player and has to reach every ending, with the save reloaded at two checkpoints on the way. On its main route it must find the secret. On the other route it doesn’t go looking and still has to win. In a hamlet with a building site, all three buildings have to be finished. You can run this part alone with `world_playtest`. Each run then carries `"secret": "found"` or `"left alone"`, or the number of buildings in `built`.

**It looks for anything floating.** For the seven games drawn from the side (`fog`, `fold`, `reef`, `beat`, `moon`, `echo` and `tide`), [stage-check.js](worlds/stage-check.js) builds the 3D scene without a browser and follows the main route. Under each character it looks for a surface, unless the pose is a flight, a leap or a swim. Each solid prop placed by the scenery kit has to touch something when the scene opens, unless the code marks it as airborne. Very thin ones and those outside the frame are skipped, and so are paper lanterns and other glowing shapes. If a character floats, the error gives its name and the moment it happens. For a prop, it gives the position.

Other games are listed with `checked: false`. That means nobody looked, so open `world_preview` and see for yourself. The result goes into `report.staging` and `rapport.json`. Here is what the example above returns. `looks` counts the poses checked, `props` the solid objects in the scene.

```json
{
  "staging": [
    { "mission": 1, "id": "soar", "checked": false, "reason": "Seen from above or behind: this check covers side-on worlds." },
    { "mission": 2, "id": "village", "checked": false, "reason": "Seen from above or behind: this check covers side-on worlds." },
    { "mission": 3, "id": "fog", "checked": true, "passed": true, "looks": 86, "props": 175, "loose": [], "floating": [] }
  ]
}
```

## The Fourth Note

Call **world_create** with the following arguments to play a five-mission campaign.

```json
{"project":{"mode":"studio","adventure":"reef","lang":"en"},"playNow":true}
```

Play four chapters per route. Securing the net changes the crossing. Lead the family to open water for the seaplane or down to the nursery for the lily puzzle. Both paths lead to the village and the bells. Use **world_revise** to rewrite a chapter or **world_expand** to add stops. Keep the exported JSON to continue editing.

For the diving mission alone use <code>{"mode":"studio","games":[{"id":"swim","rules":{"rescue":"expedition"}}],"lang":"en"}</code> as the project. Omit rescue to keep the original dive. Press B to signal and hold it at the net. On a keyboard use X. In **world_playtest**, the two pilots try different net choices and exits. The rescue report includes the notes, air resets and whether the pass was cleared.

## Look for easy wins

Call **world_playtest** with your draft ID and **challenge** set to true. For each mission and reachable trait the server compares the pilot with eight fixed input patterns, including idling, holding a button and alternating actions. Each trial runs for up to three simulated minutes.

Read **challenge.cases** and check **shortcuts** for winning patterns. Open **trials** for milestones and endings. A simple win can be intentional, particularly for accessibility. These findings leave **passed** and export eligibility unchanged.

Try **world_revise** on a Forge mission with <code>{"remix":{"rules":{"style":"dodge"}}}</code> plus **draft** and **number**. In the workshop, pick **Dodge and counter**. Leave the circle once the target locks. Move back in after impact and hit the fist. For the musical ending, stand your ground and parry. Rerun the test on the new draft and compare both reports.

## Run a longer pass on an existing game

```sh
node production.mjs expand demo --passes=5 --batch=3 --lots=1
node production.mjs expand job=YOUR_JOB_ID
node production.mjs optimize roman-long.json --batch=3 --passes=5
```

The first command pauses after one batch with exit code 2. Use the printed job ID and the same output folder to resume. Each expansion inserts at most twelve stops, up to 24 chapters total. Local simulation can check a route, vary an existing rule and detect fragile controls. For a different story, supply new dialogue, goals, choices and consequences. The scripts do not call a paid model. Your MCP client may have its own costs.

## Reproduce the checks

- `npm test` includes the server checks for gifts and ordinary exports. `npm run test:gift` exercises both examples offline in a local Chrome installation. It also checks A6 print layout, project round trips, keyboard and touch, French and English controls and the first kart pickup. The suite creates fresh folders under `../livraison` and `../preuves`. The full editor suite includes these browser checks.

- `npm test` also covers the secrets, the building site, the English text and the floating props. Run any of them on its own from this folder.
  - `node secret-test.mjs` races through the cellar on all three tracks. `node secrets-test.mjs` does the same job for the five other secrets.
  - `node hamlet-test.mjs` finishes villages with and without the building site.
  - `node english-test.mjs` plays each game in English, then plays it badly to bring up the warnings and defeats. It lists every line that still contains accents or common French words. The RPG episodes have their own check in `node languages-test.mjs`. Neither one judges the writing.
  - `node grounding-test.mjs` runs the floating check on several seeds and characters. Add a game such as `fog` to test only that one, or `--all` to try all seven characters.
- `npm run test:flight` checks acrobatic flight and the score and replay rules. `node podium-test.mjs --browser` checks the challenge panel. To exercise the exported files, run `node cadeau-test.mjs --browser demo1` then `node defis-visite.mjs ../livraison/demo1 ../proof-demo1` with a fresh name and Chrome installed.
- `npm test` exercises both endings, input interruptions, collisions, interiors and previous saves.
- `npm run test:studio` builds the offline workshop and checks Chrome imports, mobile layouts and exported games. Use a clean folder for generated outputs. This test needs Google Chrome.
- `npm run test:console` checks eleven faceplates, automatic matching across six games, three viewing angles, both control modes, pause and recovery and the actual game edges in Chrome.
- `node test7.mjs demo` calls the actual MCP server. Choose a new output directory for each run. On Windows with Chrome, run `node jeux7.mjs demo village race swim brawl pulse` and `node story6.mjs demo/Jeux/La-ville-qui-oubliait-la-mer-VIII.html` to replay the games with sampled rendering.
- `node test-sillage.mjs voyage` starts a long production, restarts the server and checks the final 24 chapters against a second run. Keep the same engine, project and output folder when resuming. Old v3 jobs are recalculated in a separate folder. If a checkpoint is inconsistent, start a fresh run from the project JSON and keep the original job for inspection.
- `node hud8.mjs hud-check` runs the village counter layout check in Chrome on Windows. The screenshots go into a new sibling directory named `hud-check`.

Saves use local browser storage. Two files or origins can have separate saves. Where the previous save is available, the new island simulation preserves completed chapters and restarts an incompatible island in progress. This virtual console does not certify performance on physical hardware.

[ISC license](LICENSE). Exported games include notices for Three.js, DM Sans and Fraunces.
