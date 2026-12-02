[![BLENDSMITH — Build a Word Game People Want to Play](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/yansz54/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/yansz54/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# BLENDSMITH — the Word Blender

**Forge 12 portmanteaus a game: 72 blends, 3 rounds, 30 seconds a blend, green-letter feedback, hints, streaks.**

Two words walk into a blender. Type the ONE word they become.

## The twist

No anagrams, no grids, no Wordle clone. Each round shows two (sometimes three)
everyday words — SMOKE + FOG, BREAKFAST + LUNCH, TURKEY + DUCK + CHICKEN — and
the definition is your only clue. Type the portmanteau they melt into. A letter
typed in its right place turns green at once; ENTER forges the word.

- **72 real portmanteaus** in a hand-checked bank, 3 tiers of 24: famous blends
  (SMOG, BRUNCH, SPORK, MOTEL), trickier ones (INFOMERCIAL, BREATHALYZER,
  CYBERSPACE), rare ones (MODEM, BIT, PIXEL, TURDUCKEN).
- **3 rounds, 12 blends a game** — THE FORGE, THE FOUNDRY, MASTER SMITH —
  30 seconds per blend, 3 lives.
- **Readable feedback on every guess**: green letters sit right, wrong submits
  say how many letters sit right and cost 5 seconds, three wrong submits (or the
  timer) cost a life and reveal the word with its meaning.
- **Hints** (TAB or the HINT key) reveal one letter for 25 points; **streaks**
  pay +25 per forged word in a row; time left pays +5 a second.
- **A forged-word bank** on screen lists every blend you made this game with
  its source words and points, plus a 12-dot round map and your best blend.

## Play it

Serve `game/` with any static server and open `index.html` — no install, no
network, keyboard and mouse. `?seed=N` deals the same game every time;
`?shot=start|play|late|end&seed=N` stages a screenshot scene.

Controls: type letters · ENTER forge · TAB hint (−25 pts) · ESC pause ·
SPACE start / play again. The on-screen keyboard is clickable too.

## Files

- `game/index.html` — the page shell (canvas + status line)
- `game/src/main.js` — boot, loop, screens (title / play / paused / over)
- `game/src/world.js` — the rules: dealing, scoring, streaks, hints, lives
- `game/src/blends.js` — the 72-blend word bank with definitions
- `game/src/render.js` — everything drawn on the canvas
- `game/src/input.js` — keyboard input, one queue in arrival order
- `game/src/config.js` — the numbers that shape a game
- `game/src/random.js` — seeded random (mulberry32) + shuffle
- `game/src/shots.js` — the deterministic screenshot scenes
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with the vendored make.fun library
- `screenshots/` — 1-play (cover), 2-howto, 3-late, 4-end

## License

MIT — see `LICENSE`.
