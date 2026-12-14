# Cog & Cabbage — Clockwork Garden Defence

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/sura19/tacticsgame-entry-v3/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/sura19/tacticsgame-entry-v3/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A complete, original turn-based tactics game in a bright daylight
garden: **6 gardeners, 12 combo abilities, 8 clockwork pest kinds,
2 bosses, 6 campaign missions, 3 modes and 9 draftable upgrades.**
Clockwork crows, gear rats and a Grand Magpie are eating the cabbages;
a scarecrow, a beekeeper, a pruner, a seed-slinger, a herbalist and an
irrigator push back — literally. No library, no build step, no network
request: open `game/index.html` (or serve the folder) and play with
keyboard and mouse.

## How to play

- Click a gardener: **blue dots** are movement (terrain costs apply),
  **red rings** are pests in attack range, **purple tiles** are an
  armed ability's range. Each gardener moves **and** acts once per
  round, in any order — turn order inside your phase is the game.
- Hover any pest for the **damage preview**: damage, hit chance, crit,
  every cover/mark/high-ground reason, and the counter-attack, all
  shown before you commit. Every miss explains itself in the battle
  log ("missed — flowerbed cover (−25%) saved Tin Crow").
- **END TURN** hands over to the pest AI, which plays by the same
  rules: crows hunt your weakest gardener, wasps fly over hedges,
  spitters keep range and set you burning, hedgehogs roll you back,
  snail tanks shrug off damage, the Tin Fox leaps, and the Grand
  Magpie summons two crows every 3rd round.
- Keys: `1–6` select · `E` end turn · `Space` wait · `U` undo move ·
  `Esc` cancel · `H` help · `M` mute.

## Depth: combos, terrain, upgrades, modes

Six classes with distinct silhouettes and **two abilities each**, built
to chain: **Pippa** bee-marks (+20% hit, +2 damage for everyone) →
**Wren** pollens a cluster marked + rooted → **Moss** bramble-snares
it → **Wren** scatters seeds over the whole 3×3. **Bram** and **Otto**
push pests 2 tiles — into compost heaps (4 damage), hedges (3) or the
fence — while **Aldo** snips roots and leaps hedges to finish marked
targets. Honeycomb shields, mends and sprinkler surges keep the crew
standing; abilities cool down, so timing matters.

Terrain is rules, not paint: flowerbed cover (−25% to be hit), trellis
high ground (+10% hit, +1 damage, 2 to climb), watering channels
(slow and exposed), hedges that block and bruise, compost heaps that
punish anything pushed in, and sprinklers that heal gardeners while
short-circuiting clockwork pests at round start.

After each cleared garden you **draft 1 of 3 upgrades** from a pool of
nine (Sharper Shears, Bee Balm, Heavy Hose, Sun Catcher, …); every
upgrade is a real rule the combat code checks. Three modes share one
engine: **Campaign** (6 missions: rout, hedge maze, defend the gate,
compost corner, two boss fights), **Skirmish** (endless scaling waves
with score and a draft after each wave) and **Boss Rush** (the Tin Fox
and the Grand Magpie back to back). Star rating by gardeners standing;
synthesized WebAudio cues, mutable.

Deterministic states for screenshots: `?shot=cover|draft|boss|terrain&seed=20261214`;
`?autotest=1` runs a DOM-click self-test (select, move, undo, ability
arm, enemy phase, help, mode switching) and reports in `#status`.

## Structure (one job per file)

- `main.ts` — entry program: copies `game/` + `screenshots/` to the
  output and writes `dossier.json` via the vendored make.fun library.
- `vendor/makefun-game.ts` — kit library, copied unchanged.
- `game/index.html`, `game/style.css` — page shell and bright garden theme.
- `game/src/main.js` — state, turn flow, input, modes, upgrade draft.
- `game/src/render.js` — board, overlays, turn order, preview, log, HUD, unit art.
- `game/src/data-heroes.js` — the six gardeners and their twelve abilities.
- `game/src/data-enemies.js` — eight clockwork pest kinds, two bosses.
- `game/src/data-missions.js` — six campaign gardens, boss rush, skirmish generator.
- `game/src/data-upgrades.js` — the nine draftable upgrades.
- `game/src/terrain.js` — garden tile kinds and their rules.
- `game/src/board.js` — movement flood-fill, ranges, push resolution.
- `game/src/combat.js` — hit maths with named reasons, previews, miss explanations.
- `game/src/abilities.js` — resolving the twelve abilities.
- `game/src/enemy-ai.js` — pest move/target scoring, same rules as the player.
- `game/src/audio.js` — synthesized sound cues.
- `game/src/shots.js` — deterministic screenshot states.
- `screenshots/` — four real renders of the game (cover first by name).

Run the entry program with Node 22: `MAKEFUN_OUTPUT_DIR=out node main.ts`.
MIT licensed.
