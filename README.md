# Pocket Studio

**[Play The Mountain Bell](https://guillaumevele.github.io/chonk-studio/pocket/col-en.html)** · [Browse games](https://guillaumevele.github.io/chonk-studio/pocket/play.html?lang=en) · **[Make a game](https://guillaumevele.github.io/chonk-studio/pocket/?lang=en)** · [Build the console](#pocket-01) · [Local MCP](#local-mcp) · [Français](README.fr.md)

[![Watch the 10-second film. Six games, six shells and an exploded view of the virtual handheld.](docs/pocket/film.jpg)](https://guillaumevele.github.io/chonk-studio/pocket/Pocket-Studio.mp4)

I loved my Game Boy as a kid. Now I want to build a handheld for my nephew. Imagine unwrapping a racing game on your birthday and finding out you’re the driver. Next year I can give him another adventure for the same console.

**Pocket Studio** is an open-source workshop for making games you can give someone. Share **one HTML file** they can play offline. Keep the JSON project so you can change the story, tune the turbo and make a sequel. The browser workshop works without AI. You can also connect an AI assistant to the local MCP server.

[Watch the film · 10 seconds](https://guillaumevele.github.io/chonk-studio/pocket/Pocket-Studio.mp4) · [Try the virtual handheld](https://guillaumevele.github.io/chonk-studio/pocket/stick.html) · [Play six games](https://guillaumevele.github.io/chonk-studio/pocket/six.html) · [Print edition](https://guillaumevele.github.io/chonk-studio/pocket/estampe-en.html)

## Pick a cartridge

<p><a href="https://guillaumevele.github.io/chonk-studio/pocket/col-en.html"><img src="docs/pocket/col.jpg" width="49%" alt="Race through the snow in The Mountain Bell"></a> <a href="https://guillaumevele.github.io/chonk-studio/pocket/tram.html"><img src="docs/pocket/tram.jpg" width="49%" alt="Defend the waterfront station in Last Tram"></a></p>

**[The Mountain Bell](https://guillaumevele.github.io/chonk-studio/pocket/col-en.html)** · Take the kart or the coupe. The slope changes your speed. Every car packs down the snow, leaving a faster, slicker line for the next lap. Finish on the podium with each vehicle to see both endings.

- **[Practise lap three](https://guillaumevele.github.io/chonk-studio/pocket/col-en-practice.html)** on a track already marked by the pack. In solo play, hold **R** to look back. Release to face forward.
- **[Race a friend](https://guillaumevele.github.io/chonk-studio/pocket/col-en-duel.html)** on one keyboard. You each run a parallel time trial against your own opponents.
- **[Make your own version](https://guillaumevele.github.io/chonk-studio/pocket/?lang=en#race)**. Download the [race project](docs/pocket/col-en.json) with GitHub’s **Download raw file** button. In the workshop, choose **My games → Open a JSON project**.

**[Last Tram](https://guillaumevele.github.io/chonk-studio/pocket/tram.html)** · Five missions, four weapons. In *Changing guard*, each kill switches your weapon. Defend the platform, then fight your way into the ticket hall. [Change the horde in the workshop](https://guillaumevele.github.io/chonk-studio/pocket/?lang=en#watch).

[Fly a seaplane](https://guillaumevele.github.io/chonk-studio/pocket/sky.html) · [Take on Aurora Queen](https://guillaumevele.github.io/chonk-studio/pocket/aurora.html) · [Race three tracks](https://guillaumevele.github.io/chonk-studio/pocket/cup.html) · [Give someone their first flight](https://guillaumevele.github.io/chonk-studio/pocket/?lang=en&gift=flight)


## Give someone their own game

Lou and her family are fictional characters in the demos. In [Lou’s original Grand Prix](https://guillaumevele.github.io/chonk-studio/pocket/lou.html), a racetrack sketched on the back of a postcard becomes a real race. Here’s how to put someone else behind the wheel.

<p><a href="https://guillaumevele.github.io/chonk-studio/pocket/lou.html"><img src="docs/pocket/lou.jpg" width="49%" alt="Play Le Grand Prix de Lou, a seaside kart race in French"></a> <a href="https://guillaumevele.github.io/chonk-studio/pocket/gift.html"><img src="docs/pocket/postcard.jpg" width="49%" alt="Personalise the printable postcard for Lou’s race"></a></p>

1. **Name the driver.** Enter a name on the [postcard](https://guillaumevele.github.io/chonk-studio/pocket/gift.html) and choose **Save my race project**. In the [workshop](https://guillaumevele.github.io/chonk-studio/pocket/?lang=en#race), choose **My games → Open a JSON project**.
2. **Make it personal.** Tune the turbo. Write an ending only the two of you will understand. Select **Preview** to try it, then **MCP project** to keep an editable copy.
3. **Wrap it up.** Choose **Give as a gift**, add a note and share the downloaded HTML file. The recipient can print the card and play the game from that file. Anyone with the file can read the note.

You can also [dive](https://guillaumevele.github.io/chonk-studio/pocket/#swim), [plant a garden](https://guillaumevele.github.io/chonk-studio/pocket/#village) or [play a 24-chapter story in French](https://guillaumevele.github.io/chonk-studio/pocket/ville.html).

## Pocket 01

[![Pocket 01 tabletop design, assembled and exploded views. Open the shell designer.](docs/pocket/pocket-01.jpg)](https://guillaumevele.github.io/chonk-studio/hardware/pocket/index.html?lang=en)

The film shows a virtual handheld. [Explore the exploded 3D view](https://guillaumevele.github.io/chonk-studio/hardware/pocket/assembly.html?lang=en) of the **plug-in tabletop prototype** described by the CAD files. I haven’t built it yet. It uses touch controls. The printed buttons are decorative. Fit, cooling and gameplay on the Pi still need testing.

The design calls for a **Raspberry Pi 5**, a **5-inch Touch Display 2**, a microSD card, cooling, USB-C power and a printed shell. [See the parts list and build sequence](docs/BUILD.md) · [Design a shell](https://guillaumevele.github.io/chonk-studio/hardware/pocket/index.html?lang=en) · [Explore the phone grip](https://guillaumevele.github.io/chonk-studio/hardware/grip/index.html?lang=en)

## Local MCP

Give your assistant [the race project](docs/pocket/col-en.json) and try this.

> Keep Lou and the mountain pass. Give the turbo a longer burst. Test both vehicles, let me practise the final lap in the coupe and save the new game separately.

Use `world_optimize` with `refresh` to rebuild an existing project or `remix` to try a separate variant. Use `world_practice` to start a race on lap two or three. Your AI provider may see what you include in the prompt.

With Node.js 20 or later, install Pocket from the repository root.

~~~sh
cd pocket
npm ci
~~~

Configure your stdio client to run **node** with the absolute path to **pocket/src/univers.js** as its only argument. Set **CHONK_OUTPUT** to a writable absolute folder. [Tool examples and longer production runs](pocket/README.md)

Looking for **Chonk Studio**, the original platformer engine at the repository root? [Open its workshop](https://guillaumevele.github.io/chonk-studio/) or [connect its separate MCP server](docs/GUIDE-CHONK.md).

## One idea for later

I’d love to let two kids swap games, change one rule and predict what will happen before they play again. That’s an idea for a future learning activity. There’s no education mode today.

[ISC license](LICENSE) · [Pocket license](pocket/LICENSE) · Independent project by Guillaume Velé.
