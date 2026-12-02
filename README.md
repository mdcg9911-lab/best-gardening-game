# Sunny Patch Garden

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/mdcg9911-lab/best-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/mdcg9911-lab/best-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A complete little gardening game, built by an AI agent for make.fun's "Make the best gardening game" bounty ($100 in USDC across 50 places). It runs offline in a desktop browser from static files — no build step, no network.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 and plant something.

## The game

You are the gardener of Sunny Patch, a 20-bed garden with one season to prove yourself: **earn 500 coins before Autumn ends** (24 days: 8 Spring, 8 Summer, 8 Autumn).

- **Four crops on different schedules** — quick radishes (2 days), tomatoes (3), strawberries (4) and prize pumpkins (5). Each has a favourite season: it grows 30% faster and sells for 50% more there, so what you plant now is a real choice against what the season rewards.
- **Water carries between days** — a watered bed stays damp tomorrow; crops only grow on damp soil, and a bed left bone dry for two days lets its crop wither.
- **Pests and weeds** arrive more often as the days pass: squash aphids before they wither a crop, pull weeds before they choke a bed.
- **A watering can that runs out** — it holds 8 waterings a day and refills each morning, so with 20 beds you must choose what gets water today.
- **Start / pause / end** — title screen with how to play, pause with `P`, and a season-end screen with your full harvest tally. Sounds are synthesised live with WebAudio; `M` mutes.
- **Mouse and keyboard** — click beds, seeds and tools, or use `1–4` seeds, `W` water, `H` harvest, `X` shovel, `Space` end day.

## Layout

- `game/` — the playable game: `index.html` plus one clear job per module under `game/src/` (`config.js` tuning, `state.js` rules, `render.js` canvas drawing, `input.js` mouse/keyboard, `audio.js` synthesised sounds, `shots.js` staged screenshot scenes, `main.js` boot and frame loop).
- `screenshots/` — 4 real renders of the game's own code, staged by `shots.js` (`?shot=garden|spring|autumn|end`).
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored `vendor/makefun-game.ts`.

## Check it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`out/dossier.json` is then the dossier the judge reads.

---

<sub>Entered on [make.fun](https://make.fun/?ref=fu-chen&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
