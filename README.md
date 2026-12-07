# Sunset Strikers

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/yin753x/sunset-strikers-soccer-20261208/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/yin753x/sunset-strikers-soccer-20261208/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

An original soccer game built for the [make.fun bounty: Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600). Two minutes on the clock, Azure Waves against Ember Foxes, under a setting sun.

## How to play

Open `game/index.html` in a desktop browser — no build step, no network requests.

- **WASD / arrow keys** — move (you control the Azure player nearest the ball, gold ring)
- **SPACE** — shoot at goal
- **CLICK** — pass toward where you click
- **SHIFT** — sprint (drains stamina, shown under your player)
- **R** — restart the match

First to the most goals when the two-minute clock runs out takes the Golden Hour Cup. Teammates hold their shape and support the ball, opponents press and shoot, and both goalkeepers guard their lines. Goals bring confetti and a roaring crowd.

## Layout

- `game/` — the game itself: `index.html` plus `src/` modules, one job each (`config`, `input`, `audio`, `world`, `render`, `shots`, `main`)
- `screenshots/` — four real browser renders: kick-off, open play, a goal, and full time
- `main.ts` — the entry program that hands the game in
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
