# 🏮 Lantern Tide — Mira's Last Cast at Gullhollow

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/nyaa-desu/makefun-fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/nyaa-desu/makefun-fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Mira lights Gullhollow's harbour lamps — and tonight the **lamp tax is due:
400 coins by dawn**, or the pier goes dark. You have **24 casts, dusk to
dawn**, one rod, and whatever Old Tam and Wren will do for you. Read the
bite, mind the surge, and fill the creel.

![Cover: the Gullhollow Leviathan leaping on a taut line](screenshots/1-cover.jpg)

## How to play

1. **Choose your water** — 4 spots (Gullhollow Pier, Reedbed Shallows, The
   Sunken Wreck, Lantern Rocks; later spots unlock as you earn), 6 baits,
   and a night that turns from dusk to midnight to dawn. Species tables
   change with spot + time + depth + bait, so *where and when* you cast is
   the strategy.
2. **Aim and cast** — ◀ ▶ / A D / mouse to aim, **hold SPACE** (or mouse)
   to charge power, release to cast. Wind pushes the cast; land in the
   sweet-spot ring for a rare-fish bonus. Farther casts reach deeper water.
3. **Read the bite** — a fish shadow circles the bobber and nibbles dip it
   gently. Press SPACE only on the **big dip and the “!”**: early scares the
   fish, late loses it, a PERFECT strike hooks fast and fights easier.
4. **Fight it** — hold SPACE to reel, **release when it telegraphs a
   surge**. The tension meter has safe / strain / SNAP zones; overstress
   snaps the line, slack lets the hook fall out. Species fight their own
   way: dashers run, divers pull deep, jumpers leap to shake the hook, the
   stubborn just lean.
5. **Count the catch** — every fish lands with a catch card (species,
   weight, length, value, rarity stars, NEW SPECIES stamp) and joins the
   creel; the HUD always shows caught count, creel value and coins.
6. **Log, sell, upgrade** — `B` opens Mira's logbook (16-species grid with
   silhouettes, best weights) and tonight's **ledger: every catch, its
   value, and what the day was worth**. Sell the creel to **Old Tam**, fill
   his and **Wren's** 3 orders, and buy Wren's tackle: 9 upgrades across
   rod (cast distance + reel), line (tension limit) and lantern (bite
   window + rare attraction) — gear that visibly changes the cast.
7. **Dawn** — after 24 casts the tide ends: total worth, best catch, lamp
   tax paid or not, and a grade from S to D. Fish another tide.

## Content

- **16 named species**, each drawn from its own shape, colours and pattern
  (bars, spots, plates, patches, a glowing lateral line…): Lantern Sprat,
  Amber Perch, Grey Mullet, Reedbed Bream, Silt Eel, Tide Mackerel,
  Gullhollow Bass, Wreck Codling, Moon Ray, Ember Gurnard, Silver Sea
  Trout, Harbour Conger, Lantern Opah, Bell Sturgeon, Widow's Koi, and
  **The Gullhollow Leviathan** — midnight only, glow lure only, good luck.
- **4 spots · 3 times of night · 3 depths · 6 baits/lures**
- **9 gear upgrades** (3 lines × 3 tiers) · **3 named quests**
- WebAudio-synthesized sound throughout: cast whoosh, plips, nibble ticks,
  bite splash, reel clicks, tension creak, catch jingles, coins, and a
  looping wash of waves. `M` mutes.
- One art direction: warm lantern amber against deep teal night — moon road
  on the water, turning lighthouse beam, fireflies, splash crowns.

## Controls

| Input | Action |
|---|---|
| ◀ ▶ / A D / mouse | Aim the cast |
| Hold + release SPACE / mouse | Charge power, cast |
| SPACE / click on the big dip | Strike |
| Hold SPACE, release on surges | Reel / give line |
| 1–4 | Fishing spot |
| Q / E (Shift = buy 5) | Bait |
| B | Logbook, ledger, shop, orders |
| H / P / M | Help / pause / mute |
| Enter | Confirm / next tide |
| T | End the tide early (dawn summary) |

## Structure

Static files, no build step, no network requests, no external assets.
`game/index.html` opens in desktop Chrome from any static server.

```
game/src/
  data-species.js   16 species: look, rarity, value, habitat, fight style
  data-spots.js     4 spots, palettes, unlocks
  data-gear.js      6 baits, 9 upgrades, 3 quests, lamp tax
  state.js          one tide: coins, creel, logbook, derived stats, FX
  cast-and-bite.js  aim, charged cast, wind, depth, reading the bite
  fight-reel.js     tension, surges, slack, stamina, species fight patterns
  shop-and-log.js   record catch, sell to Tam, buy from Wren, quests, grade
  art-scene.js      sky, moon, sea, spots, lanterns, Mira and her rod
  art-fish.js       per-species fish painter (shape, pattern, fins, eye)
  render-ui.js      HUD, selectors, meters, catch card, logbook & shop
  audio-synth.js    all sound, synthesized with WebAudio
  input.js          keyboard + mouse
  shots.js          deterministic staged scenes for the screenshots
  rng.js            seeded randomness
  main.js           wiring, game loop, scripted autotest (?autotest=1)
```

Screenshots are real renders of the game's own code (`?shot=1..4`, seeded).
