# Pocket Studio

[Create a cartridge](https://guillaumevele.github.io/chonk-studio/pocket/#village) · [Play the campaign](https://guillaumevele.github.io/chonk-studio/pocket/ville.html) · [Play on Pocket 01](https://guillaumevele.github.io/chonk-studio/pocket/stick.html)

Build a small game in your browser or connect an MCP client for longer stories. The current games and workshop use French. All the stories, characters and sound effects ship with the project.

## Take a game home

Select a game, change the title, colour and rules, then press **Essayer**. You can rename the cast and write two endings under **Personnages, histoire et fins**. **Exporter le jeu** saves one offline HTML file. **Projet MCP** saves its editable JSON. To continue, open **Mes cartouches → Ouvrir un projet JSON** with a single project from the workshop. Keep a copy of your JSON before changing devices.

Use arrows and A/B, a gamepad or the touch controls. P pauses. In the campaign, visit the houses on the first island. At a shared doorstep A takes you inside and B talks to the neighbour. Walk to the stove, workbench or bed and press A. Return to the entrance or use B to leave. Outdoors, B can also track a hidden keepsake after the opening conversation.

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
| swim | current | Gentle | Regular | Strong |
| brawl | supplies | 1 health | 2 health | 3 health |
| pulse | volley | Vertical | Alternating | Fan |

## Run a longer pass on an existing game

```sh
node production.mjs expand demo --passes=5 --batch=3 --lots=1
node production.mjs expand job=YOUR_JOB_ID
node production.mjs optimize roman-long.json --batch=3 --passes=5
```

The first command pauses after one batch with exit code 2. Use the printed job ID and the same output folder to resume. Each expansion inserts at most twelve stops, up to 24 chapters total. Local simulation can check a route, vary an existing rule and detect fragile controls. For a different story, supply new dialogue, goals, choices and consequences. The scripts do not call a paid model. Your MCP client may have its own costs.

## Reproduce the checks

- `npm test` exercises both endings, input interruptions, collisions, interiors and previous saves.
- `npm run test:studio` builds the offline workshop and checks Chrome imports, mobile layouts and exported games. Use a clean folder for generated outputs. This test needs Google Chrome.
- `node test7.mjs demo` calls the actual MCP server. Choose a new output directory for each run. On Windows with Chrome, run `node jeux7.mjs demo village race swim brawl pulse` and `node story6.mjs demo/Jeux/La-ville-qui-oubliait-la-mer-VII.html` to replay the games with sampled rendering.

Saves use local browser storage. Two files or origins can have separate saves. Where the previous save is available, the new island simulation preserves completed chapters and restarts an incompatible island in progress. This virtual console does not certify performance on physical hardware.

[ISC license](LICENSE). Exported games include notices for Three.js, DM Sans and Fraunces.
