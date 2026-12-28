# Posterior benchmark

Run `npm run benchmark:posterior` on Node 24. The harness compares batch sizes 1 and 4 with equal raw deal budgets, three seeds, and 2/6/10 seats. It reports elapsed time, ESS, candidate EV means and across-seed ranges. Synthetic call evidence is intentionally held constant; this is not calibration against real players. Showdown-only isolates outer sampling cost. Results have not yet been measured in this environment. Future work: equal wall-time comparisons, more seeds, realistic lines, future-street workloads and device measurements.


## Automated benchmark and fresh drills

CI now executes the equal-raw-deal posterior benchmark after build, exposing measurements in Actions logs. No default batch change before measured evidence. Targeted drills can generate fresh legal decisions at the original street using original table configuration and opponent profiles, with check/call hero traversal and bounded retries. Think-first hides coaching until a prediction is committed. Matching street is not yet matching exact strategic weakness, and fresh drills do not grade or persist attempts. Previous CI run 52373862802 passed.


## Measured sampling and layout regression checks

CI run 52374397335 measured batch 1 versus 4 at 800 raw deals: 2 seats 391.5/80.5 ms and ESS 797.3/199.8; 6 seats 479.0/121.4 ms and ESS 789.4/199.3; 10 seats 525.6/163.6 ms and ESS 784.8/199.1. Three seeds, synthetic preflop calls, showdown-only; not equal wall time or representative of dense action evidence. Provisional response policy selects single draws for weak evidence and batches of four for six or more live seats with at least two observations per opponent on average. Dense-line threshold is heuristic, not empirically validated. Explicit benchmark overrides retained. Added separate Chromium layout workflow at 390/820/1440 px over three consecutive hands, asserting hero center below board center and saving screenshots. Not pixel-baseline comparisons; actual execution pending.
