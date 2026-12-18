# Tidebound Duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/houshuai-cs/tidebound-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/houshuai-cs/tidebound-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

An original three-lane card duel against Keeper Maren, the lighthouse keeper.
She telegraphs her intent — a lane and a suit, light or HEAVY — and you decide
whether to answer it, bait it, or bleed and win elsewhere.

## How it plays

- Three lanes, three suits told apart by colour, shape and icon:
  Tide (blue circle), Storm (violet triangle), Ember (orange diamond).
- Play crew and spells into lanes with energy (3 growing to 6). A card in its
  home lane gains +1 power; a same-suit pair combos for +2, or +3 at home.
- The Keeper answers, bound to open with her telegraphed intent. Then every
  lane clashes: the stronger side deals the excess power (capped at 5) to the
  loser's life, and the wave sweeps the lane clean except Anchored cards.
- Each lane pays a different prize: Tide mends +3 life, Storm surges +1
  energy (the Keeper locks your priciest card +1 cost instead), Ember burns
  for +3 extra. Win a round and draft 1 of 3 permanent boons.
- At half life the Keeper's lantern flares: she telegraphs TWO strikes
  (HEAVY 6–8 plus a WAKE 3–4) and her home combos resonate for +5.
- Every lane centre carries one net badge (▲+5 / ▼-4 / ═0) that already
  counts the incoming telegraphed power, so the decision reads at a glance.
- 24 life each, best of three rounds, draw 2 a turn. Mouse or keyboard
  (1–7 select, Q/W/E lane, Space clash, M mute). Synthesised WebAudio sound,
  no audio files, no network requests — it plays fully offline.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Screenshot states are pinned with `?shot=table|title|win|loss`.
The make.fun entry program is `main.ts` (Node 22): it copies `game/` and
`screenshots/` to the output directory and writes the dossier.

## Layout

- `game/js/deck.js` — suits, lanes, card definitions, deck recipe
- `game/js/state.js` — rules, lane power, clash, sweep, screenshot tableau
- `game/js/ai.js` — Keeper Maren: intent telegraph and greedy turn planning
- `game/js/render.js` — DOM table, CSS/SVG cards, overlays
- `game/js/audio.js` — WebAudio synth sound effects
- `game/js/main.js` — turn flow and input
- `game/css/table.css` — the 1280×720 table, scaled to fit

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>

## v4 — Campaign & Daily
Three keepers guard the light: Keeper Maren (♥24), Captain Brine (♥28),
Herald Vex (♥32), each more aggressive than the last. Beating one unlocks
the next on the campaign map; progress and wins persist in localStorage.
A seeded Daily Challenge, a 3-step first-run tutorial, and an expanded
30-card pool (Mend / Zap / Surge / Echo / Anchor keywords) round it out.
