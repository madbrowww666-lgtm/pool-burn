#!/usr/bin/env python3
"""POOL BURN local benchmark — adapted from ~/workspace/gerbang/templates/eval_coding.py.
Runs the real JS engine in Node: invariant fuzzing over full Bo5 series,
recommendation legality, solver tuning cycles. No network, no fake scores."""
import json, subprocess, sys, time

NODE_SUITE = r"""
const E = require('./engine.js');
let pass = 0, fail = 0; const failures = [];
function check(name, cond) { if (cond) pass++; else { fail++; failures.push(name); } }
function rng(seed) { let s = seed; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }

// 1) Full-series invariant fuzz: 600 seeded series, random legal actions.
for (let seed = 1; seed <= 600; seed++) {
  const rand = rng(seed);
  let s = E.newSeries(); let ok = true;
  for (let g = 1; g <= 5 && ok; g++) {
    const bannedThisGame = [];
    while (E.turn(s)) {
      const un = E.unavailable(s);
      const legal = E.CHAMPIONS.filter(c => !un[c.name]);
      const champ = legal[Math.floor(rand() * legal.length)].name;
      if (s.burned.includes(champ)) ok = false;               // burned never returns
      const t = E.turn(s);
      const r = E.applyAction(s, champ);
      if (!r.ok) { ok = false; break; }
      if (t.kind === 'BAN') bannedThisGame.push(champ);
      s = r.state;
    }
    if (s.bluePicks.length !== 5 || s.redPicks.length !== 5) ok = false;
    if (s.blueBans.length !== 5 || s.redBans.length !== 5) ok = false;
    if (g < 5) {
      const ng = E.nextGame(s); if (!ng.ok) { ok = false; break; }
      s = ng.state;
      // bans from last game are legal again unless they were also picked
      for (const b of bannedThisGame) if (!s.burned.includes(b) && !E.isAvailable(s, b)) ok = false;
      if (s.burned.length !== g * 10) ok = false;             // exactly 10 burn per game
    }
  }
  check('series-fuzz-' + seed, ok);
}

// 2) Recommendation legality at every state of a greedy series.
{
  let s = E.newSeries(); let legal = true; let states = 0;
  for (let g = 1; g <= 5; g++) {
    while (E.turn(s)) {
      const rec = E.recommend(s, 5); states++;
      for (const it of rec.items) if (!E.isAvailable(s, it.champion)) legal = false;
      if (rec.items.length && rec.items[0].evidence.length === 0) legal = false;
      s = E.applyAction(s, rec.items[0].champion).state;
    }
    if (g < 5) s = E.nextGame(s).state;
  }
  check('recommendation-legality-100-states', legal && states === 100);
}

// 3) Edge cases: illegal actions rejected, exhaustion math, CSV import.
{
  let s = E.newSeries();
  check('unknown-champion-rejected', !E.applyAction(s, 'NotAChamp').ok);
  s = E.applyAction(s, 'Ahri').state;
  check('duplicate-rejected', !E.applyAction(s, 'Ahri').ok);
  check('next-game-too-early-rejected', !E.nextGame(s).ok);
  const clock = E.exhaustion(E.newSeries(), 'OPP', 'MID');
  check('opp-mid-death-game-5', clock.comfortLeft === 4 && clock.deathGame === 5);
  const imp = E.importCSV('YOU,MID,TEST,Ahri,5\nOPP,ADC,TEST2,Lucian,9\nBAD,LINE\nYOU,MID,X,Nope,3');
  check('csv-import-applied-2', imp.applied === 2);
  check('csv-import-errors-reported', imp.errors.length === 2);
  check('csv-comfort-clamped', imp.teams[1].players[3].comfort['Lucian'] === 5);
  const brief = E.coachBrief(E.newSeries());
  check('brief-has-clocks-and-law', brief.includes('EXHAUSTION CLOCKS') && brief.includes('Ban to protect'));
}

// 4) Solver tuning cycles (the benchmark): beam x branch grid.
const cycles = [];
for (const [beam, branch] of [[2,2],[4,3],[12,4],[24,4],[48,5]]) {
  const t0 = Date.now();
  const sol = E.solveSeries(E.newSeries(), { beamWidth: beam, branch });
  cycles.push({ beam, branch, ms: Date.now() - t0, evaluated: sol.evaluated,
                draftedDifferential: sol.draftedDifferential, lineLength: sol.line.length });
  check('solver-beam-' + beam, sol.line.length === 50 && sol.draftedDifferential > 0);
}
console.log(JSON.stringify({ pass, fail, failures: failures.slice(0, 10), cycles }));
"""

def main():
    t0 = time.perf_counter()
    proc = subprocess.run(["node", "-e", NODE_SUITE], capture_output=True, text=True, timeout=300)
    if proc.returncode != 0:
        print(proc.stdout); print(proc.stderr, file=sys.stderr); return 1
    r = json.loads(proc.stdout.strip().splitlines()[-1])
    print(f"POOL BURN evaluate.py — {r['pass']} passed, {r['fail']} failed "
          f"({(time.perf_counter()-t0):.1f}s)")
    if r["failures"]:
        print("FAILURES:", r["failures"])
    print("\nSolver tuning cycles (beam x branch -> drafted-comfort differential):")
    for i, c in enumerate(r["cycles"], 1):
        print(f"  cycle {i}: beam={c['beam']} branch={c['branch']} "
              f"diff={c['draftedDifferential']:+d} evaluated={c['evaluated']} {c['ms']}ms")
    return 0 if r["fail"] == 0 else 1

if __name__ == "__main__":
    raise SystemExit(main())
