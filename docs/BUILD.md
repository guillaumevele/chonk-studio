# Pocket 01 · From a file to an object

[Back to Pocket Studio](../README.md) · [Français](BUILD.fr.md) · [Open the shell designer](https://guillaumevele.github.io/chonk-studio/hardware/pocket/index.html?lang=en)

**Start with the game.** Take a laptop to a friend’s place, disconnect from the network and open your exported HTML in a browser. Let them play a round. Keep the project JSON so you can change the next cartridge without rebuilding anything.

[![Pocket 01 on a stand and the layers of its shell](pocket/pocket-01.jpg)](hardware/pocket/assembly.txt)

## What the files describe

The film imagines a portable console with a stick. The parts in this repository belong to a **tabletop design with external power**. Its D-pad and two buttons are fixed decorations. The plan uses touch input. There is no battery, functional cartridge slot or automatic installer.

**Status: digital prototype.** Fit, heat, touch alignment and frame rate on this hardware have yet to be verified on a physical build. Check the dimensions and availability before buying or printing anything. For a gift today, share the [game and postcard](https://guillaumevele.github.io/chonk-studio/pocket/gift.html). The open electronics and loose parts are for an adult-led prototyping project.

## Parts for one tabletop prototype

| Part | Quantity and purpose |
| --- | --- |
| Computer | One [Raspberry Pi 5](https://www.raspberrypi.com/products/raspberry-pi-5/) and one compatible active cooler |
| Display | One **5-inch** [Touch Display 2](https://www.raspberrypi.com/products/touch-display-2/), the Pi 5 display ribbon, GPIO power cable and four M2.5 mounting screws from the kit |
| Power and storage | Official Pi 5 USB-C power supply, one microSD with Raspberry Pi OS and a way to write the card |
| Frame | Access to a 3D printer or print service, PETG, one face, one chassis, one grille and two stands |
| Trim | One cross, two button discs, one pixel detail, suitable adhesive and optional paint. Colours and patterns are separate from the STL geometry. |
| Fixings | Four low-profile M3 × 55 screws, four M3 washers, four M3 cap nuts, soft non-conductive foam and non-slip feet |
| Fit checks | Calipers, a short M3 screw, the two corner test prints and an optional alignment jig |

## A first build, in order

1. **Check the electronics first.** Follow the [official display guide](https://www.raspberrypi.com/documentation/accessories/touch-display-2.html). Verify the screen and touch orientation in landscape and test the exported HTML in the Pi browser before fitting the shell.
2. **Check one corner.** Read the [assembly notes](hardware/pocket/assembly.txt). Print [test-face](hardware/pocket/test-face.stl) and [test-rim](hardware/pocket/test-rim.stl) at actual size. Verify clearances with a dummy first. Stop if anything presses on the glass, board or cables.
3. **Print matching parts.** [Get the parts ZIP](https://guillaumevele.github.io/chonk-studio/hardware/pocket/pocket.zip) and use the [orientation guide](hardware/pocket/guide.txt). Use the same revision of the face, cross and discs. For dimensions, see the [parametric source](hardware/pocket/pocket.py).
4. **Dry-fit with power disconnected.** Follow the assembly notes for mounting, insulation and cable clearance. Check stability, ventilation, thermal behaviour and touch responsiveness before longer sessions. Record any adjustments.
5. **Change games.** Copy another trusted HTML file to the device and open it in the browser. The microSD running the OS stays in place. Keep your editable JSON separately.

## Smaller projects

[Design a phone grip](https://guillaumevele.github.io/chonk-studio/hardware/grip/index.html?lang=en) · [Draw a charm](https://guillaumevele.github.io/chonk-studio/hardware/maker.html?lang=en) · [Print a microSD storage case](hardware/print/README.md)

The grip and case are design studies. The case stores a loose card. Only the bare microSD fits into a reader.
