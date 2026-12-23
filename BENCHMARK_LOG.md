# BENCHMARK LOG — POOL BURN (evaluate.py, measured 23 Dec 2026)
Baseline v1 (first solver): pool-differential objective only, drafted diff not
tracked, double-role picks legal in solver lines, filler calls with no evidence.
- v1: solver line contained 2 TOP picks in one game; final pool diff 2 -> 0.
- Cycle 1: cumulative drafted-comfort objective + trap/burn reweight -> diff +5.
- Cycle 2: role-filled penalty + choke-kill tightening -> diff +13 (illegal comp) -> +10 legal.
- Cycle 3: zero-signal filler calls with honest evidence; evaluate 614/614.
- Cycle 4: solver grid beam2x2 +11 / beam4x3 +13 / beam12x4 +10 / beam24x4 +10 / beam48x5 +12.
- Cycle 5: beam16x3 selected: diff +13, fastest of the +13 configs in local runs.
Final: evaluate.py 614 passed, 0 failed (600-series invariant fuzz, 100-state
recommendation legality, CSV/edge cases, 5 solver cycles).
