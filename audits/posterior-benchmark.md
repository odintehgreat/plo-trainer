# Posterior benchmark

Run `npm run benchmark:posterior` on Node 24. The harness compares batch sizes 1 and 4 with equal raw deal budgets, three seeds, and 2/6/10 seats. It reports elapsed time, ESS, candidate EV means and across-seed ranges. Synthetic call evidence is intentionally held constant; this is not calibration against real players. Showdown-only isolates outer sampling cost. Results have not yet been measured in this environment. Future work: equal wall-time comparisons, more seeds, realistic lines, future-street workloads and device measurements.
