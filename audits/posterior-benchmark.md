# Posterior benchmark

Run `npm run benchmark:posterior` on Node 24. The harness compares batch sizes 1 and 4 with equal raw deal budgets, three seeds, and 2/6/10 seats. It reports elapsed time, ESS, candidate EV means and across-seed ranges. Synthetic call evidence is intentionally held constant; this is not calibration against real players. Showdown-only isolates outer sampling cost. Results have not yet been measured in this environment. Future work: equal wall-time comparisons, more seeds, realistic lines, future-street workloads and device measurements.


## Automated benchmark and fresh drills

CI now executes the equal-raw-deal posterior benchmark after build, exposing measurements in Actions logs. No default batch change before measured evidence. Targeted drills can generate fresh legal decisions at the original street using original table configuration and opponent profiles, with check/call hero traversal and bounded retries. Think-first hides coaching until a prediction is committed. Matching street is not yet matching exact strategic weakness, and fresh drills do not grade or persist attempts. Previous CI run 52373862802 passed.
