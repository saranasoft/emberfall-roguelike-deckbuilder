# Emberfall — a roguelike deckbuilder

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/saranasoft/emberfall-roguelike-deckbuilder/rank.svg)
![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/saranasoft/emberfall-roguelike-deckbuilder/reward.svg)

Entry for the [make.fun "Make the best roguelike deckbuilder game" bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

You are the ash-witch, climbing a burning spire of 15 floors to dethrone the
Cinder King. Every card you play stokes your **Heat**; Kindle cards grow
stronger the hotter you run, and at full Heat you **Ignite** — bonus energy,
fresh cards, attacks that burn half again as hot — but the fire bites back
at each turn's end.

## What's inside

- A branching map of 15 floors: fights, elites, shops, shrines, events, boss
- 44 cards across attacks, skills, powers and curses, with upgrades,
  rarity frames, painted art windows and keyword chips
- 11 enemy types with readable intents (attack / defend / buff / debuff),
  speech-bubble telegraphs, lunge attacks and status chips
- Combat juice: fireball projectiles, slash arcs, shockwave rings, damage
  numbers that pop, burning foes, shield bubbles, targeting reticles,
  a flame-crowned Ignition state and a cast-animated ash-witch
- A living hall: ember moon, burning skyline, stained-glass arches with
  light shafts, banners, a glowing rune circle and drifting embers
- Burn, Vulnerable, Weak, Strength, Dexterity and Block systems
- Relics, potions, gold, card drafting, shop removal, rest-or-upgrade shrines
- Seeded runs (`?seed=N` replays the same spire), synthesized WebAudio sound
- Keyboard and mouse: 1–5 play cards, E ends the turn, D opens the deck

## Play

Serve the folder and open the game:

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` through any static file server. No build step, no
network requests, no dependencies — plain canvas and ES modules.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

writes `out/dossier.json` and copies `game/` and `screenshots/` beside it.

## Layout

- `game/` — the playable game (`index.html` + `src/` modules, one job each:
  cards, enemies, state, combat, rooms, render, input, audio, shots)
- `main.ts` — the entry program that builds the dossier
- `vendor/makefun-game.ts` — the kit library, unchanged
- `screenshots/` — real renders of the game
- `shots.json` — the screenshot staging queries

MIT licensed. Original art, names and sounds; any resemblance to other
deckbuilders is the genre talking.
