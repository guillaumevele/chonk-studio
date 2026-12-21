# Pocket Studio

**[Make a game](https://guillaumevele.github.io/chonk-studio/pocket/#village)** · **[Play on Pocket 01](https://guillaumevele.github.io/chonk-studio/pocket/stick.html)** · [24-chapter story](https://guillaumevele.github.io/chonk-studio/pocket/ville.html) · [MCP guide](pocket/README.md) · [Français](README.fr.md)

**One handheld, as many cartridges as you can imagine.** Start with one of ten games, change how a current pulls a diver or how long a kart can boost, then write two endings. Export a single HTML file you can play offline.

[Race](https://guillaumevele.github.io/chonk-studio/pocket/#race) · [Grow a garden](https://guillaumevele.github.io/chonk-studio/pocket/#village) · [Rescue a ray](https://guillaumevele.github.io/chonk-studio/pocket/#swim) · [Street brawl](https://guillaumevele.github.io/chonk-studio/pocket/#brawl) · [Arcade shooter](https://guillaumevele.github.io/chonk-studio/pocket/#pulse)

<p align="center"><a href="https://guillaumevele.github.io/chonk-studio/pocket/pocket.mp4"><img src="docs/pocket/pocket.gif" width="640" alt="A kart on the coast, a gardener heading home and a diver freeing a ray."></a></p>

[Watch five games with sound · 15.5 s](https://guillaumevele.github.io/chonk-studio/pocket/pocket.mp4) · [Download the project](https://github.com/guillaumevele/chonk-studio/archive/refs/heads/main.zip)

Use the [Pocket Studio MCP server](pocket/) to revise an existing game, connect chapters and test branching stories before export. The clip shows automated playthroughs and a virtual console. The workshop and games currently use French.

## Chonk Studio and the first prototypes

[Platformer workshop](https://guillaumevele.github.io/chonk-studio/) · [Build a shell](https://guillaumevele.github.io/chonk-studio/hardware/pocket/index.html?lang=en) · [Connect an agent to Chonk Studio](docs/CONNECTION.md)

<details><summary>Watch the original platformers</summary>

<p align="center"><a href="https://raw.githubusercontent.com/guillaumevele/chonk-studio/main/docs/chonk-studio.mp4"><img src="docs/chonk-studio.gif" width="720" alt="Four Chonk Studio games in action, from the rings of Orbite to the rooftops of Neon Pier"></a></p>

[Download the demo with sound · 17 seconds](https://raw.githubusercontent.com/guillaumevele/chonk-studio/main/docs/chonk-studio.mp4)

</details>

**Play all four games.** Unzip the project, open a cartridge in your browser and press Enter or tap A. No server needed.

[Cat · Orbite](examples/orbit.html) · [Reef Patrol](examples/reef.html) · [Fold the Sky](examples/rift.html) · [Bassline Express](examples/pulse.html)

The first cartridge started with [a sentence](#from-one-sentence-to-a-visual-direction) and a purple shell. Try changing its [editable project](examples/orbit.json). The video shows excerpts from four robot playtests.

An independent project inspired by [Le Chonk](https://mistral.ai/news/mistral-large-4-oss/). Works with Mistral Vibe and other MCP clients. No affiliation with Mistral AI.

## First game from the ZIP

Extract the entire folder. To play right away, open [START.html](START.html). The workshop and exported games run offline.

To connect an agent to the MCP server, open a terminal in the extracted folder beside `package.json`. The first install uses npm and an internet connection. Run these commands with Node.js 20 or later.

```sh
npm ci
node src/cli.js config vibe
npm run demo
```

The second command prints the Vibe configuration. Add it to your client using the [connection guide](docs/CONNECTION.md). The last command builds a demo and prints its address after **Play**. Other clients are covered below.

## Play first

In the workshop, choose a weapon and a shell. Watch the robot try your changes, then select **Play on the console**. No installation or account required for the workshop.

In the workshop choose **Block run** to try a jump with Space or A, then **Illustrated run** to keep the same rhythm with art. Set the time and water in each world. Use Radio or T to call a local guide while playing. [Example agent request](docs/AGENTS.md#start-with-movement).

| To do this | Use |
|---|---|
| Start or pause | Enter / START |
| Move and jump | Arrow keys and Space / A |
| Power | X / B |
| Attack when equipped | C / on-screen weapon |
| Explore the case | Drag the 3D console |

**Save game** gives you a standalone HTML file. **Editable project** saves the JSON you can hand to an agent or rebuild locally. Switching between 3D and flat restarts the game.

## Start from a playable example

Open the [offline gallery](examples/GALERIE.html) and choose [Bassline Express](examples/pulse.html) for rhythm, [Fold the Sky](examples/rift.html) for gravity puzzles or [Reef Patrol](examples/reef.html) for ranged combat. Each game ships with editable JSON. Ask your agent to call `start({"idea":"A night train","mode":"studio","reference":5})`. References 5, 6 and 7 follow the same order as the gallery.

For a transparent sprite sheet and a looping APNG, call `render_creation({"effect":{"kind":"impact","frames":9,"size":48,"seed":1140}})` without a draft. Choose projectile, impact, pickup, aura or dust, 6 to 12 frames, 16 to 96 pixels, an optional three or four tone palette and a separate core colour. [Example projects and parameters](examples/README.md).

<p align="center"><img src="docs/console.gif" width="56%" alt="Veille de brume on the rotating handheld"><img src="docs/attack.png" width="38%" alt="A fox launches a light orb at a moth in a slowed replay"></p>

## Ask an agent

> Make a game about a lighthouse keeper. Draw a new hero and a moth with two wing poses. Use a bow, a moon-shaped badge and four different islands. Playtest it, fix any blocked route and give me the game and workshop.

The first npm install downloads dependencies. After installation, `build fog` runs the robot before printing **Play**. The reported 103.65 seconds are simulated game time. Wall time depends on the computer.

### Local npm archive

From the source root, beside `package.json`, run `npm pack`. It creates `chonk-mcp-2.2.0.tgz` locally. Copy that archive into a new empty folder. If you already have the archive, start here. Run these four commands from that folder, outside `node_modules`.

```sh
npm init -y
npm install ./chonk-mcp-2.2.0.tgz
node node_modules/chonk-mcp/src/cli.js config vibe
node node_modules/chonk-mcp/src/cli.js build fog
```

Open the file URL printed after **Play**. Narrow portrait screens start in flat view. Tap **3D** to inspect the case. Press Enter, then hold Right and press Space. The command creates a new folder under `games/` beside your installation. Your client can also use `--out ./my-games` on either `build` or `config`.

To start the installed server directly from that same folder on macOS or Linux, run `CHONK_PROFILE=studio node node_modules/chonk-mcp/src/index.js`. It waits for a client sending one JSON-RPC message per line over stdio. For Vibe, use the configuration printed above and let the client start the server.

### Source checkout

At the repository root beside `package-lock.json`, run these commands.

```sh
npm ci
node src/cli.js config vibe
npm run demo
```

### Connect a client

On Windows, follow the [PowerShell steps](docs/CONNECTION.md#powershell) for the variable and timeout instead of the shell assignments below.

Choose one installation route. Use Node.js 20 or later and npm. Set `cli=src/cli.js` in a source checkout or `cli=node_modules/chonk-mcp/src/cli.js` in the folder where you installed the npm archive. Use the same terminal for the commands below.

| Client | Connect |
| --- | --- |
| Claude Code | Run `node "$cli" config claude-add \| claude mcp add-json --scope project chonk -` in the project. Restart with `MCP_TOOL_TIMEOUT=900000 claude` and approve the project server. |
| Claude Desktop on macOS | Merge `node "$cli" config desktop` into `~/Library/Application Support/Claude/claude_desktop_config.json`. Quit completely and reopen. |
| Codex | Merge `node "$cli" config codex` into `~/.codex/config.toml`. Restart and run `codex mcp get chonk`. |
| Vibe | Merge `node "$cli" config vibe` into `~/.vibe/config.toml`, then restart Vibe. |

For a full export, install FFmpeg and run `npx playwright install chromium` if needed. [Connection and timeout details](docs/CONNECTION.md) cover the Desktop policy and clients without a configurable timeout.

### Direct MCP client

Keep one stdio session open and send one JSON object per line. Call `initialize` with `{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"local","version":"1"}}` in `params`. After the response send the `notifications/initialized` notification, then call `tools/list`. Use `tools/call` with `params.name` and `params.arguments` for the steps below.

1. Call `start` with `{"mode":"studio","direct":true,"idea":"A dragon pushes a crate in a workshop"}`. Without a `reference`, the verb selects the challenge and course. An explicit reference keeps its rules.
2. Parse the JSON in `result.content[0].text`. Inspect `studio.story.action`, `studio.challenge` and any `storyReview` warnings. Fallbacks remain flagged at export. Only call `validate_creation` if changing fields, then keep the new `draft`.
3. Send `{"draft":"ID"}` to `playtest` and `critique`. If `won` and `passes` are true and the result looks right, call `export_creation` with `{"draft":"ID","htmlOnly":true}`. Open the returned `page`. The manual server writes to `sorties/` by default. Set `CHONK_OUTPUT` to override it.

### From one sentence to a visual direction

Try this in Vibe or another MCP client.

```json
{"idea":"A cat catches stars in space","mode":"studio","reference":5,"direct":true}
```

Check that the mission says **Catch the stars**. Ask your agent to paint the shell purple with `validate_creation` using `{"edit":{"draft":"INITIAL_ID","skin":{"paint":"#6657CB"}}}`. Run `playtest` and `critique` on the updated draft. If the robot finishes the course and the check passes, call `export_creation` in the same session with the latest draft ID.

```json
{"draft":"LATEST_DRAFT_ID","htmlOnly":true,"workshop":true}
```

This mode builds the game and workshop without rendering a video. Open the `index.html` file from the result. The generated configuration uses `games/`. Starting the server directly without `CHONK_OUTPUT` uses `sorties/` in the working directory. To share the game, send just its HTML file.

Pass it to `start`. Inspect the hero, three drawings, lighting, materials and 16 colour slots in the cartridge. Use `render_creation` with the draft and `landscape:1` for a five-second preview. Change the drawings with `edit.direction`. For a directed draft, review `studio.story` when present. Its subject, action in both languages and target pixels drive the opening challenge. Local vocabulary is limited. Check `storyReview` for uncertain wording and supply both mission lines with `edit.story`. Use `edit.world.biome` for snow, desert, ocean, forest, city, volcano, space, night, garden, club, metro, hall, museum, library, workshop or kitchen. Set it to null for the ordinary backdrop. A `fallback` uses words from the prompt and a generated emblem. Draw unfamiliar creatures with `edit.hero`. When changing a shell, set `paint:null` for the stock colour or supply light paint for `blanche` and dark paint for `noire`. The server silently plays candidate courses before drawing. The accepted seed drives the crossings, lighting ramps and three-channel theme. The opening challenge varies with the verb. A platforming course follows it. Give your character a name in `identity` to shape the music. Ask your agent to inspect the native-size PNG returned by `critique` before exporting.

![The same rhythm course in a tidal harbour, a forge and a suspended garden](docs/directions.png)

With `direct:true`, you get a themed variation on an existing course. Check the character, mission and scenery against your idea. If the variation works for you, send its `draft` to `playtest`, then `critique` and `export_creation`. Use `validate_creation` for an actual edit such as the shell colour above. Passing only the draft ID makes no change. Reserve `asExample:true` for intentionally exporting an unchanged example, labelled as a demo.

[Other stdio clients](docs/CONNECTION.md) · [Agent guide](docs/AGENTS.md) · [Three creative briefs](docs/RECIPES.md)

The client designs the game. Chonk Studio offers six tools, `start`, `validate_creation`, `playtest`, `critique`, `render_creation` and `export_creation`. The server requires no model key. The robot uses the same physics as the game. Inspect its actual hits and retries, then check the feel yourself.

## Remix from the source checkout

```sh
npm run demo
npm run remix -- fog --weapon blade --shell noire --title "Low Tide"
node src/cli.js check examples/fog.json
npm run workshop -- examples/fog.json
```

`sea`, `space` and `clock` are built-in names. `fog` opens `examples/fog.json`. Use file paths for `examples/pulse.json`, `examples/rift.json`, `examples/reef.json` or your own `creation.json`.

Each build prints a new local URL. Add `--full` for screenshots, animated poses and a trailer. Video needs FFmpeg and WebGPU or WebGL2. Only the first full Studio preview needs a Chromium download, and only if Chrome is absent and no compatible Playwright browser is cached. Installation, the workshop, HTML-only export and the isolated pixel previews do not download a browser. Set `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` to disable automatic downloads.

## Inside Veille de brume

[Editable cartridge](examples/fog.json) · [Workshop](docs/workshop.png) · [Character animation](docs/poses.png)

A fox carries the last spark from a harbour to a lighthouse. Grapple stars to earn shields, then fight the guardian. The raised pendant echoes the lighthouse on the first pier.

![Four playable worlds, showing the harbour, crystal pass, windy cliffs and final beacon](docs/worlds.png)

## Hatch a named hero

Call `start` with this example. The name seeds the silhouette, colours, accessory and poses. Explicit hero keywords take priority.

```json
{"idea":"Cross the clouds","mode":"studio","reference":6,"identity":{"name":"Léon","description":"blue rabbit with a crown"}}
```

For a French name and game title, replace `identity` with `{"autoName":true,"autoTitle":true,"seed":1140}`. Each switch works independently. Generated names skip occupied names in this cartridge. To generate another hero, use `identity` in `validate_creation.edit` with the latest `draft`. The resulting pixels remain editable in JSON.

Call `render_creation` with `{"draft":"DRAFT_ID","birth":true}` for the APNG and four PNGs. Game exports include them too. Replay hatching at the title or press Enter to skip. With reduced motion enabled, playback is opt-in.

## Watch an idle world

Call `render_creation` with `{"draft":"DRAFT_ID","landscape":1}`. The server returns a five-second APNG, PNGs at the start and after 30 seconds, the palette and animation periods. World numbers start at 1. This preview runs without a browser.

For a coral reef or a foggy harbour, describe it in the opening request with `direct:true`. To edit an existing draft, send `{"draft":"DRAFT_ID","world":{"number":1,"motif":"reef","sky":"polar"}}` under `validate_creation.edit`. For the harbour use `"motif":"mist"` and `"sky":"night"`. Set `motif` to `null` to restore automatic selection from the world name.

Set `sky`, `near`, `far` and `motion` in `validate_creation.edit.world`. Try `{"number":1,"sky":"polar","near":"crystals","motion":"comet","seed":1155}` for a snowy pass. Watch the little resident hide as the hero draws near. An explicit seed preserves the layout across game title changes. Each backdrop uses at most 16 colours. Characters, combat effects and text have separate palettes.

## Develop

Run `npm test` only at the source checkout root after `npm ci`. The GitHub ZIP includes the tests. The packaged npm archive excludes them. From the installation folder, run `node node_modules/chonk-mcp/src/cli.js check fog` to verify a cartridge. From the source root only, use `npm run test:workshop` for the optional Chrome smoke test and `npm start` to launch the default stdio server. The default profile includes the legacy pixel tools. [Connection details and local data](docs/CONNECTION.md).

The bundled scene includes [Three.js](studio/console/THREE-LICENSE.txt). Its notice travels with the exported game.
