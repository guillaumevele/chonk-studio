# Chonk Studio agent guide

The player can use any stdio host. In Vibe with server alias `chonk`, use the six names prefixed with `chonk_`. In another client use the names returned by tool discovery. The server validates and renders your designs. You draw the art and write the game data.

## Art direction before the first draft

For a themed remix call `start` with `{"idea":"A fox tends a lighthouse above a reef","mode":"studio","reference":5,"direct":true}`. Read `artDirection.match`. Inspect `studio.story` when present. Compare its subject with the hero silhouette and its action with the object drawn in the opening. The player's named species takes priority over an unrelated template description. Change the story with `validate_creation` and `edit.story` (subject, action pair, effect and prop grid together). The action reuses the reference power. A fallback builds a title and an emblem from the words. Replace the emblem or hero with original pixels if the meaning is missing. Run `playtest` before export. On a narrow portrait screen flat view opens first, with a 3D switch. You can omit `direct` to see the proposal beside the original template before generating.

Look for `storyReview` in the start result. If present, supply a faithful translation or a missing action with `edit.story`. Keep the target noun tied to the idea. Check the first playable frame as well as the title. Use `edit.world` with a one-based number and `biome` set to `snow`, `desert`, `ocean`, `forest`, `city`, `volcano`, `space`, `night`, `garden`, `club`, `metro`, `hall`, `museum`, `library`, `workshop` or `kitchen`. Add `weather:"rain"` for rain. Clear either field with null. A biome takes priority over an automatic background. Clear it to use the ordinary motif renderer.

Use `studio.direction` as editable data. Send the complete revised direction with `validate_creation` in `edit.direction` alongside `edit.draft`. Keep three distinct named pixel drawings and one distinct surprise per world in order. Palette slots 0 to 3 set the sky, 4 to 9 set landscape depth, 10 to 15 set ink, bark, leaf, rim, gold and snow. The hero uses 10, 11, 13 and 15. Use `identity.description` for a specific hero colour at creation. A local world landmark, motion or different sky overrides the plan. Later hero edits can change the inks separately.

Check each world with `render_creation` and its one-based landscape number. Compare the opening with the reveal after two seconds. Redesign the course, music, enemies and ending for the player, then playtest and export. Preserve creation.json to continue in another client.

## Replay and review

The directed route is tested before it receives any art. Inspect `route.requested`, `route.rejected` and `route.accepted`. Keep the seed with the cartridge. Changing the idea, name or identity seed creates a different candidate. A rhythm game locks its tempo to 100 BPM to preserve input timing. The square lead uses each world’s music, the triangle bass and generated drum hits live in `score`. No audio file is needed.

After edits call `critique`. Open the second content item, an inline PNG at 100% scale. Compare the character with the backgrounds and check the walk poses. Examine at least five possible defects against `review.checks`. Name the observed problems and their evidence. Record clean checks honestly. Fix blocked jumps, re-run the robot and review the new sheet. The MCP result `passes` describes whether the game clears the playability gate. Unreachable exits block export. Inspect `meetsRecommendations` and `advice` even when the game passes. A clean run without a retry can still be appropriate for a beginner.

## A five minute exercise

Ask for a fox that guides a light through four harbours. Change the fox’s weapon, the light on the first pier and the console. Keep the four-stage journey. The player wants an editable copy.

1. Call `start` with `{"idea":"A fox carries a light through four harbours","mode":"studio","reference":4}`. Read the returned cartridge. This is a sample. An unchanged example cannot be exported unless the player specifically wants the demo and you set asExample to true. For an original game replace the sample art, routes, music, guardian and ending.
2. Copy the draft ID into this edit. Values in angle brackets below are placeholders.

```json
{"edit":{"draft":"<id>","title":"The Tide Keeper","weapon":{"kind":"bow","color":"#80fff2","cooldown":36},"skin":{"form":"large","shell":"noire","paint":"#14243c","finish":"matte","pattern":"plain","charm":true,"pendant":["..x..",".xxx.","xxxxx","..x.."]},"world":{"number":1,"name":"Lantern Pier","sky":"night","far":"sun","near":"ships","music":[55,62,70,74,0,70,62,55]}}}
```

3. Call `validate_creation` with this object. Use the returned ID for the next edit. Earlier drafts stay unchanged. Optional top-level `compact:true` omits the full game from successful replies. Omit it when you need the full JSON. A rejected edit leaves the previous ID usable.
4. Call `playtest` with `{"draft":"<latest>","metricsOnly":true}`, then `critique` with `{"draft":"<latest>"}`. Read won, stopped, hard, impossible, combat and advice. If critique proposes a suggestedCall, review the edit, apply it and repeat both checks. A robot win only proves a route exists.
5. Where Chrome is available, use `render_creation` with the latest draft. Inspect the scenes, silhouettes, animation and the slowed first successful strike. A missing attack preview can mean zero hits. A fallback screen for an unreached world only illustrates scenery.
6. Call `export_creation` with `{"draft":"<latest>","htmlOnly":true,"workshop":true}`. Open the local page, test jump, power, attack, pause and restart when possible. Return the HTML, JSON and workshop paths. Say explicitly if the game has only been simulated. Never publish from this workflow.

## Start with movement

For a one-button game call `start` with `{"idea":"A courier skips across a reef","direct":true,"reference":7,"identity":{"autoName":true},"blocks":true}`. This enables `oneButton`. Keep the returned draft. Playtest it, then use `validate_creation` with `{"edit":{"draft":"<id>","blocks":false,"world":{"number":1,"hour":9,"water":true}}}`. Run playtest again. Use `export_creation` with `htmlOnly:true` and `workshop:true` to play both versions. Compare at least one landing. A or Space makes the body jump. A low pass scores three and a high pass one. The clasp opens once on the third crossing. The score determines crossing times. In this mode only the length of the track matters. Combat, the guardian and the power challenges return when you set both switches to false.

Each illustrated level has an offline radio guide. Press T or tap Radio to talk, then Escape or tap outside to resume. The guide remembers a previous contact and a landing in the current run. Set `includeDialogue:true` in export_creation for a separate dialogue.json copy of the embedded script. Regenerate after editing the hero or world in creation.json. Local hour 20 through 5 turns off music while keeping effects. The hour and water fields are optional per-world overrides. The editor offers both.

## Design vocabulary

| Element | Rules |
|---|---|
| Identity | title and each ending up to 22 characters. Ending order is French, English. |
| Hero | Equal rows of dots and 0,1,2,3. Width 8 to 18, height 8 to 16. Use at least 16 filled pixels and two inks. Keep feet anchored. Four hex inks from outline to highlight. |
| Animation | Nine optional extra poses in order of second idle, four walks, jump, fall, hurt and victory. Enemy and boss take two poses each. Keep at least 63% silhouette overlap with the first pose and vary adjacent frames. Changing hero clears omitted pose sets. |
| Weapon | Replace the whole weapon. blade reaches 30 pixels, bow flies straight, orb arcs. Optional cooldown 30 to 90 ticks at 60 Hz. Optional poses are three hero grids for wind-up, release and recovery. Omit poses for procedural weapon motion. Set weapon to null in an edit to disarm. Spikes are environmental hazards. |
| Console | Use form auto, haut or large. Pick noire with dark paint or blanche with light paint. Finish matte or gloss, pattern stripes, dots or plain. Toggle antenna and charm. Raised badge has 5 rows of 7. Pendant has 4 rows of 5 with x at the top centre and every x edge-connected. Empty cells are dots. Clear paint, pendant or badge with null in an edit. |
| Worlds | 3 to 6 worlds. Edit a single world by number starting at 1. Submit the full studio JSON to change the number of worlds. Draw a unique landmark on a hero-size grid for each world. The optional motif field supports teapot, lilies, moonrise, reef and mist. Try reef with polar sky and whale motion for a submerged scene, or mist with night sky and a lighthouse landmark for a foggy harbour. Set motif to null in an edit to restore name-based selection. Check the scenery with render_creation using draft and landscape:1 before export. Change sky, far and near using start.options. Use 4 to 16 MIDI steps, 0 for rest or 1 to 90 for notes. |
| Track | 6 to 14 events. Give heights one digit per event from 0 to 3, changing by at most one. Edit both fields when changing length. Use g for a narrow gap, G for a wide gap, p for a stepping stone, w for patrol, f for flyer, h for hopper, c for crystal or cannon, ! for spikes and . for rest. Reserve X for magnet, beat or gravity. |
| Power | Each world opens with a skill challenge. Magnet hooks stars, gravity inverts, saber parries, ice slides and beat creates steps. C attacks independently of the power. The last world ends with a guardian. |

## Recovery

- Save creation.json at milestones. A session remembers the most recent 64 drafts. After restart or eviction, send `{"studio": <contents of creation.json>}` to validate_creation. A draft ID is local to one server process.
- Avoid stale IDs. Chain each successful edit from its predecessor. Branch from the earlier ID only when comparing alternatives.
- Browser unavailable or preview too slow? Export with htmlOnly and workshop enabled. Report the engine as untested until someone opens the game.
- In the complete profile, character and level are for the older radio kit. Keep them separate from studio and edit.
- The robot measures its own run. Human difficulty, fun, reading comfort and browser support still require playtesting.
