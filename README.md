# Pocket Studio

I loved my Game Boy as a kid. Now I want to build a handheld for my little cousin. Imagine unwrapping a racing game on your birthday and finding out you’re the driver. Next time I see him, I can give him another adventure for the same console.

**[Play The Mountain Bell](https://guillaumevele.github.io/pocket-studio/pocket/col-en.html)** · **[Make a game for someone](https://guillaumevele.github.io/pocket-studio/pocket/gift.html)** · [Français](README.fr.md)

[![Watch the 22-second film. A handheld snaps together. A kart race leads to a seaplane in a cave full of bells, a zombie king at the last tram stop, then the sea. One typed sentence becomes a snow race with an ice cave. A windmill goes up, the console comes apart and closes again, then twelve painted consoles spell Pocket Studio.](docs/pocket/film.webp)](https://guillaumevele.github.io/pocket-studio/pocket/Pocket-Studio.mp4)

[Watch the film (22 seconds, with sound)](https://guillaumevele.github.io/pocket-studio/pocket/Pocket-Studio.mp4)

**Pocket Studio** is an open-source workshop for making games you can give someone. Share **one HTML file** they can play offline. Keep the JSON project so you can change the story, tune the turbo and make a sequel. The browser workshop works without AI. You can also connect an AI assistant to the local MCP server.

[Browse games](https://guillaumevele.github.io/pocket-studio/pocket/play.html?lang=en) · [Play six games](https://guillaumevele.github.io/pocket-studio/pocket/six.html) · [Print edition](https://guillaumevele.github.io/pocket-studio/pocket/estampe-en.html) · [Virtual handheld](https://guillaumevele.github.io/pocket-studio/pocket/reef-en.html) · [Build the console](#pocket-01) · [Local MCP](#local-mcp)

[![Pocket 01 turns, opens into its layers and closes again. The parts are a face, a screen, a chassis with two feet, a Raspberry Pi, its cooler and a rear grille.](docs/hardware/pocket/exploded.webp)](https://guillaumevele.github.io/pocket-studio/hardware/pocket/assembly.html?lang=en)

**Pocket 01** is the console I’m designing to play them on. Every printed part comes from a Python file you can edit. It’s a digital prototype for now. [Take it apart in 3D](https://guillaumevele.github.io/pocket-studio/hardware/pocket/assembly.html?lang=en) or [see what’s inside](#pocket-01).

## Pick a cartridge

<p><a href="https://guillaumevele.github.io/pocket-studio/pocket/col-en.html"><img src="docs/pocket/col.jpg" width="49%" alt="Race through the snow in The Mountain Bell"></a> <a href="https://guillaumevele.github.io/pocket-studio/pocket/tram.html"><img src="docs/pocket/tram.jpg" width="49%" alt="Defend the waterfront station in Last Tram"></a></p>

**[The Mountain Bell](https://guillaumevele.github.io/pocket-studio/pocket/col-en.html)** · Take the kart or the coupe. The slope changes your speed. Every car packs down the snow, leaving a faster, slicker line for the next lap. Finish on the podium with each vehicle to see both endings.

- **[Practise lap three](https://guillaumevele.github.io/pocket-studio/pocket/col-en-practice.html)** on a track already marked by the pack. In solo play, hold **R** to look back. Release to face forward.
- **[Race a friend](https://guillaumevele.github.io/pocket-studio/pocket/col-en-duel.html)** on one keyboard. You each run a parallel time trial against your own opponents.
- **[Make your own version](https://guillaumevele.github.io/pocket-studio/pocket/?lang=en#race)**. Download the [race project](docs/pocket/col-en.json) with GitHub’s **Download raw file** button. In the workshop, choose **My games → Open a JSON project**.

**[Last Tram](https://guillaumevele.github.io/pocket-studio/pocket/tram.html)** · Five missions, four weapons. In *Changing guard*, each kill switches your weapon. Defend the platform, then fight your way into the ticket hall. [Change the horde in the workshop](https://guillaumevele.github.io/pocket-studio/pocket/?lang=en#watch).

[Fly a seaplane](https://guillaumevele.github.io/pocket-studio/pocket/sky.html) · [Take on Aurora Queen](https://guillaumevele.github.io/pocket-studio/pocket/aurora.html) · [Race three tracks](https://guillaumevele.github.io/pocket-studio/pocket/cup.html) · [Give someone their first flight](https://guillaumevele.github.io/pocket-studio/pocket/?lang=en&gift=flight)

### Find what’s hidden

[![A hamlet with a finished windmill, a striped bandstand, a fenced vegetable garden, a goose and her goslings. Play The Miller’s Notebook.](docs/pocket/hamlet.jpg)](https://guillaumevele.github.io/pocket-studio/pocket/hamlet.html)

**[The Miller’s Notebook](https://guillaumevele.github.io/pocket-studio/pocket/hamlet.html)** · Grow a vegetable patch, gather wood and stone, find three lost pages and raise the mill. Then choose what to build next. A well or a henhouse. A bandstand or a treehouse. The hamlet keeps what you built, and the next day changes with it.

Six other games now have a secret. There’s one clue, one way in, then a last act where the world changes. You can finish every game without finding it.

| Game | The clue | What happens next |
| --- | --- | --- |
| [Race](https://guillaumevele.github.io/pocket-studio/pocket/col-en.html) | A plate on the edge of the track | It opens a cellar you can drive through. On the last lap, the obstacles start rolling. |
| [Dive](https://guillaumevele.github.io/pocket-studio/pocket/?lang=en#swim) | A wheel on a wreck | You swim inside a sunken ferry. Its bell calls a whale, then night falls. |
| [Seaplane](https://guillaumevele.github.io/pocket-studio/pocket/sky.html) | A cave that sings | Four bells hang inside. At dusk you fly between wish lanterns. |
| [Street fight](https://guillaumevele.github.io/pocket-studio/pocket/?lang=en#brawl) | Light under a boarded door | Behind it there’s a workshop and a pair of golden gloves. Then the lights go out. |
| [Aurora Queen](https://guillaumevele.github.io/pocket-studio/pocket/aurora.html) | A comet made of ice | Collect enough of its shards and you get a second gun. The queen answers with a solar wind. |
| [Last Tram](https://guillaumevele.github.io/pocket-studio/pocket/tram.html) | Someone knocking under a grate | From the third mission, tram 13 is waiting below the quay, passengers still aboard. Later it runs again. |

## Give someone their own game

Lou and her family are fictional characters in the demos. In [Lou’s original Grand Prix](https://guillaumevele.github.io/pocket-studio/pocket/lou-en.html), a racetrack sketched on the back of a postcard becomes a real race. It starts in the pit, where you pump the tyre, tighten the wheel and wipe the visor. Rush the job and you’ll feel it on the track. Here’s how to put someone else behind the wheel.

<p><a href="https://guillaumevele.github.io/pocket-studio/pocket/lou-en.html"><img src="docs/pocket/lou-en.jpg" width="49%" alt="Play Lou’s Grand Prix, a seaside kart race"></a> <a href="https://guillaumevele.github.io/pocket-studio/pocket/gift.html"><img src="docs/pocket/postcard-en.jpg" width="49%" alt="Personalise the printable postcard for Lou’s race"></a></p>

1. **Name the driver.** Enter a name on the [postcard](https://guillaumevele.github.io/pocket-studio/pocket/gift.html) and choose **Save my race project**. In the [workshop](https://guillaumevele.github.io/pocket-studio/pocket/?lang=en#race), choose **My games → Open a JSON project**.
2. **Make it personal.** Tune the turbo. Write an ending only the two of you will understand. Select **Preview** to try it, then **MCP project** to keep an editable copy.
3. **Wrap it up.** Choose **Give as a gift**, add a note and share the downloaded HTML file. The recipient can print the card and play the game from that file. Anyone with the file can read the note.

You can also [dive](https://guillaumevele.github.io/pocket-studio/pocket/?lang=en#swim), [plant a garden](https://guillaumevele.github.io/pocket-studio/pocket/?lang=en#village) or [play a 24-chapter story in French](https://guillaumevele.github.io/pocket-studio/pocket/ville.html).

## Pocket 01

[![Pocket 01 tabletop design, assembled and exploded views. Open the shell designer.](docs/pocket/pocket-01.jpg)](https://guillaumevele.github.io/pocket-studio/hardware/pocket/index.html?lang=en)

**I haven’t built it yet.** Pocket 01 is a plug-in tabletop console with touch controls. The printed D-pad and buttons are decorative. The film shows the 3D model.

| Part | Why it’s there |
| --- | --- |
| **Raspberry Pi 5** and active cooler | Opens the games in a browser, like any other computer |
| **5-inch Touch Display 2** | Screen and controls in one part |
| **microSD card** | Copy another HTML file to change games |
| **Official USB-C power supply** | No battery to source, charge or enclose |
| **PETG shell**, four M3 screws | Comes apart when you want to change something |

**Checked on the model.** The ten STL files are closed solids. None of the 325 pairs of parts collide. I also moved five parts out of place on purpose, and the check caught each one. Run [verifier.py](docs/hardware/pocket/verifier.py) yourself or read the [report in French](docs/hardware/pocket/CONTROLE.md).

**Still to test on a real one.** Fit, heat, touch alignment and frame rate on the Pi.

[Parts list and build sequence](docs/BUILD.md) · [Download the printable parts](https://guillaumevele.github.io/pocket-studio/hardware/pocket/pocket.zip)

### Make it yours

[![Six shells for Pocket 01, each running a different game. Racing stripes, a ginger cat, constellations, waves, scales and a clear purple shell that shows what’s inside. Open the shell designer.](docs/hardware/pocket/shells.webp)](https://guillaumevele.github.io/pocket-studio/hardware/pocket/index.html?lang=en)

- **Paint a shell.** Pick one of [42 starting points](https://guillaumevele.github.io/pocket-studio/hardware/pocket/index.html?lang=en) and change the colours, graphics and plastic. Clear shells show the board inside.
- **Take a better picture.** Turn the console in the [3D view](https://guillaumevele.github.io/pocket-studio/hardware/pocket/assembly.html?lang=en) and wait a second. The light settles into soft shadows, printed layers and brushed metal. The [source](docs/hardware/pocket/source/model.mjs) is there to change.
- **Change the shape.** Edit the dimensions in [pocket.py](docs/hardware/pocket/pocket.py) and generate new STL files.
- **Rewrite a game.** Its story, rules and opponents live in the JSON project. Use the workshop, a text editor or the MCP server.
- **Add a secret or a building site.** Write `"secret":"on"` in the rules of one of those six games, or `"build":"on"` in a village. The workshop has a switch for each. [See how they work](pocket/README.md#hide-a-secret-rebuild-a-hamlet).
- **Start smaller.** Design a [phone grip](https://guillaumevele.github.io/pocket-studio/hardware/grip/index.html?lang=en), draw a [charm](https://guillaumevele.github.io/pocket-studio/hardware/maker.html?lang=en) or print a [microSD case](docs/hardware/print/README.md). These are design studies too.

## Local MCP

Give your assistant [the race project](docs/pocket/col-en.json) and try this.

> Keep Lou and the mountain pass. Give the turbo a longer burst. Test both vehicles, let me practise the final lap in the coupe and save the new game separately.

Ask for a game in English or French. Its menus, story templates and gift card follow that language.

Use `world_optimize` with `refresh` to rebuild an existing project or `remix` to try a separate variant. Use `world_practice` to start a race on lap two or three. Your AI provider may see what you include in the prompt.

**Before the server exports a game, it plays it.** A simulated pilot has to reach every ending and reloads the save along the way. If the game has a secret, the pilot must find it on one route. On the other it doesn’t go looking, and still has to win. If there’s a building site, every building has to be finished.

**It also looks at the picture.** In seven side-on games, the server builds the 3D scene, follows the characters and checks what’s holding them up. An owl has to sit on a branch or be flying. Solid pieces of scenery have to touch something too. If one floats for no reason, the export stops and points to it. The other games don’t have this check yet, and the report says so. I added that check after spotting one of my owls hanging in mid-air.

With Node.js 20 or later, install Pocket from the repository root.

~~~sh
cd pocket
npm ci
~~~

Add the server to your MCP client. Many clients read this JSON. Replace both paths with absolute paths on your computer. **CHONK_OUTPUT** is the folder where your games are saved.

~~~json
{
  "mcpServers": {
    "pocket-studio": {
      "command": "node",
      "args": ["/path/to/pocket-studio/pocket/src/univers.js"],
      "env": { "CHONK_OUTPUT": "/path/to/pocket-games" }
    }
  }
}
~~~

Start by asking for the supported mechanics. [Tool examples and longer production runs](pocket/README.md)

Looking for **Chonk Studio**, the original platformer engine at the repository root? [Open its workshop](https://guillaumevele.github.io/pocket-studio/) or [connect its separate MCP server](docs/GUIDE-CHONK.md).

## One idea for later

I’d love to let two kids swap games, change one rule and predict what will happen before they play again. That’s an idea for a future learning activity. There’s no education mode today.

[ISC license](LICENSE) · [Pocket license](pocket/LICENSE) · Independent project by Guillaume Velé.
