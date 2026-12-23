# 🔥 POOL BURN — Ban to Protect. Pick to Burn.

**40 champions burn before Game 5 of a Fearless Bo5 — and the standard target ban
protects the opponent's best champion for exactly that Game 5.** Bans return next
game. Picks never do. Pool Burn prices that asymmetry so a coach makes the right
call in 7 seconds: what a ban protects, what a pick burns, whose pool dies first.

Built for **Cloud9 × JetBrains: Sky's The Limit Hackathon 2026 — Category 2
(LoL Macro Scouting & Draft Management)** + Bonus: Best AI-Powered Workflow Story.

![Pool Burn hero](gallery/1-hero.png)

## The problem in numbers
- 10 picks per game × 4 games = **40 champions burned** before Game 5, plus 10 bans.
- A player with 4 comfort champions (≥3/5) in a Bo5 has a **death game: Game 5** —
  they run out exactly when the series is decided.
- Banning their signature does not remove it from the series. It **saves** it,
  untouched, for the thinnest pool state of the series.

## What it does
- **The 7-Second Call** — one verdict (BAN/PICK + champion) with its evidence, no scrolling.
- **Protect-Value bans** — shield your own future comfort from being burned by an
  opponent pick; every ban shows what it saves and what it costs.
- **Burn-Value + Trap Picks** — pick their signature at your 2/5 to delete their 5/5 forever.
- **Exhaustion Clocks** — per player: comfort options left vs games left, and the
  exact game their pool dies.
- **Series Solver** — beam search (16×3) over your decisions to Game 5 against a
  greedy opponent; reports drafted-comfort differential, decisions evaluated, ms.
- **The Furnace** — full 20-action draft board, Bo3/Bo5 Fearless law enforced:
  picks burn series-wide, bans return. Undo, auto-draft, role filters.
- **Coach Brief + CSV import** — one-click text brief for staff; import real pools
  (`YOU,MID,Player,Ahri,5`), stored only in the browser.

![The Furnace draft board](gallery/2-warroom.png)
![Calls with evidence + exhaustion clocks](gallery/3-calls-clocks.png)

## Honest data & guardrails
- Built-in teams are **fictional and labelled SAMPLE** on every screen.
- **No GRID data is used or claimed.** Real prep enters through coach CSV import.
- Deterministic engine, no black box: every recommendation lists its evidence.
- The human coach decides; nothing auto-applies in a live draft.
- Champion names are factual references; no Riot art/assets. Not endorsed by
  Riot, Cloud9, JetBrains or GRID.

## Run it
Static, zero dependencies, works offline after load:
```bash
python3 -m http.server 8000   # then open http://localhost:8000
python3 evaluate.py           # 614 checks: 600-series invariant fuzz + solver cycles
```
Demo mode for capture: `?autodraft=1&solve=1&brief=1`

## Architecture
| File | Role |
|---|---|
| `engine.js` | Pure deterministic core: Fearless law, clocks, recommendations, solver, CSV, brief. Runs in browser + Node. |
| `app.js` | Thin UI shell over the engine. |
| `index.html` / `style.css` | The furnace: verdict-first layout, ember canvas. |
| `evaluate.py` | Local benchmark: invariant fuzzing + 5 solver tuning cycles. |
| `AI_SHOWCASE.md` | AI workflow story (bonus prize). |
| `.junie/guidelines.md` | JetBrains Junie project guidelines committed as tooling evidence. |

## Verification (measured, reproducible)
- `evaluate.py`: **614 passed, 0 failed** — 600 seeded full-Bo5 series asserting
  burned champions never return, bans always return, exactly 10 burn per game;
  recommendation legality at all 100 draft states; CSV/edge cases.
- Solver tuning: beam 16 × branch 3 → **+13 drafted-comfort differential** on the
  sample series (see BENCHMARK_LOG.md for all 5 cycles).

## License
MIT — see LICENSE.
