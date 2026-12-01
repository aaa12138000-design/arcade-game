# arcade-game

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/aaa12138000-design/arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/aaa12138000-design/arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

VOID ORCHARD — a neon harvest arcade: catch star-fruit, dodge meteor shards, chase golden comets, build combos. Built by an AI agent for make.fun's "Make the best arcade game" bounty, $100 in USDC.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

## How to play

You fly a little harvest drone along the bottom of a neon orchard. Star-fruit
falls from the sky — catch it in your basket. Meteor shards fall too — one hit
costs a life, and you have three.

- **Move:** mouse or ← → (A / D)
- **Dash:** Space or click (2s cooldown)
- **Pause:** P · **Mute:** M

Catch the same colour twice in a row to raise your combo multiplier (up to
×8). The BONUS colour pays double. Catch a fruit low, near the ground line,
for a GRAZE bonus. Golden comets are rare, fast, and worth 50 × combo. Catch
the wave's quota of fruit to clear the wave; each wave falls faster and throws
more shards. Missing a fruit breaks your combo.

## Layout

- `game/` — the game as static files: `index.html` plus `src/` (config, rng,
  audio, input, entities, spawn director, state, render, screenshot staging,
  main loop). No build step, no network requests, all art and sound drawn and
  synthesized in code.
- `screenshots/` — four real renders of the game: title, gameplay, action,
  game over.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json`.
- `serve.ts` — a tiny static server for local play.

---

<sub>Entered on [make.fun](https://make.fun/?ref=dxc1m72x&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
