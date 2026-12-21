[![Pocket Studio. Make a game. Make it theirs. Watch the 14-second film.](docs/pocket/film.jpg)](https://guillaumevele.github.io/chonk-studio/pocket/Pocket-Studio.mp4)

<p align="center"><strong><a href="https://guillaumevele.github.io/chonk-studio/pocket/lou.html">Play</a></strong> · <a href="https://guillaumevele.github.io/chonk-studio/pocket/#race">Create</a> · <a href="#pocket-01">Console</a> · <a href="#local-mcp">MCP</a> · <a href="README.fr.md">Français</a></p>

**Pocket Studio** started with a question. I love making games on my laptop. What would it take to hand one to a friend across the table, or wrap one up for a kid’s birthday?

My idea is to build the console once and keep making new cartridges for it. Each game fits in **one offline HTML file**. You can play on a computer today, try the [virtual handheld](https://guillaumevele.github.io/chonk-studio/pocket/stick.html) or explore the printable prototype below.

## A game for Lou

Every summer Lou draws a racetrack on the back of a postcard. This year, Lou gets to drive it. Three laps, two endings, and a card to put in the envelope.

<p><a href="https://guillaumevele.github.io/chonk-studio/pocket/lou.html"><img src="docs/pocket/lou.jpg" width="49%" alt="Play Le Grand Prix de Lou, a seaside kart race in French"></a> <a href="https://guillaumevele.github.io/chonk-studio/pocket/gift.html"><img src="docs/pocket/postcard.jpg" width="49%" alt="Personalise the printable postcard for Lou’s race"></a></p>

1. **Play.** [Start the race](https://guillaumevele.github.io/chonk-studio/pocket/lou.html). Pick a car, steer with the arrows and hold A to accelerate.
2. **Make it personal.** Put a name on the [postcard](https://guillaumevele.github.io/chonk-studio/pocket/gift.html) and choose **Save my race project**. In the [workshop](https://guillaumevele.github.io/chonk-studio/pocket/#race), choose **Mes cartouches → Ouvrir un projet JSON**. Your friend is now the driver. Tune the turbo and write an ending only the two of you will get.
3. **Give it to them.** Choose **Essayer**, then **Exporter le jeu**. Send the HTML file separately or open it on a device. [Print a postcard](https://guillaumevele.github.io/chonk-studio/pocket/gift.html) to go with it. Keep the JSON to make a sequel.

The public workshop and games are in French. Try a [dive](https://guillaumevele.github.io/chonk-studio/pocket/#swim), a [garden](https://guillaumevele.github.io/chonk-studio/pocket/#village) or the [24-chapter story](https://guillaumevele.github.io/chonk-studio/pocket/ville.html).

## Pocket 01

[![Pocket 01 tabletop design, assembled and exploded views. Open the shell designer.](docs/pocket/pocket-01.jpg)](https://guillaumevele.github.io/chonk-studio/hardware/pocket/index.html?lang=en)

The goal is a handheld you can take anywhere. The [film](https://guillaumevele.github.io/chonk-studio/pocket/Pocket-Studio.mp4) shows a virtual design and a preview of the editor. The CAD files above describe an earlier **plug-in tabletop prototype**. Its controls are on the touchscreen. The printed buttons are decorative. Physical fit, cooling and gameplay on the Pi still need testing.

The design calls for a **Raspberry Pi 5**, a **5-inch Touch Display 2**, a microSD card, cooling, USB-C power and a printed shell. [See the parts list and build sequence](docs/BUILD.md) · [Design a shell](https://guillaumevele.github.io/chonk-studio/hardware/pocket/index.html?lang=en) · [Explore the phone grip](https://guillaumevele.github.io/chonk-studio/hardware/grip/index.html?lang=en)

## Local MCP

An agent can revise a cartridge, link games into a story and simulate routes before export. Give it [Lou’s project](docs/pocket/lou.json) and try this request.

> Open Lou’s project. Keep the driver and the track. Shorten the turbo, write two new endings, test both routes and export the sequel as a separate game.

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
