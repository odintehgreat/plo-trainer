# Posterior benchmark

Run `npm run benchmark:posterior` on Node 24. The harness compares batch sizes 1 and 4 with equal raw deal budgets, three seeds, and 2/6/10 seats. It reports elapsed time, ESS, candidate EV means and across-seed ranges. Synthetic call evidence is intentionally held constant; this is not calibration against real players. Showdown-only isolates outer sampling cost. Results have not yet been measured in this environment. Future work: equal wall-time comparisons, more seeds, realistic lines, future-street workloads and device measurements.


## Automated benchmark and fresh drills

CI now executes the equal-raw-deal posterior benchmark after build, exposing measurements in Actions logs. No default batch change before measured evidence. Targeted drills can generate fresh legal decisions at the original street using original table configuration and opponent profiles, with check/call hero traversal and bounded retries. Think-first hides coaching until a prediction is committed. Matching street is not yet matching exact strategic weakness, and fresh drills do not grade or persist attempts. Previous CI run 52373862802 passed.


## Measured sampling and layout regression checks

CI run 52374397335 measured batch 1 versus 4 at 800 raw deals: 2 seats 391.5/80.5 ms and ESS 797.3/199.8; 6 seats 479.0/121.4 ms and ESS 789.4/199.3; 10 seats 525.6/163.6 ms and ESS 784.8/199.1. Three seeds, synthetic preflop calls, showdown-only; not equal wall time or representative of dense action evidence. Provisional response policy selects single draws for weak evidence and batches of four for six or more live seats with at least two observations per opponent on average. Dense-line threshold is heuristic, not empirically validated. Explicit benchmark overrides retained. Added separate Chromium layout workflow at 390/820/1440 px over three consecutive hands, asserting hero center below board center and saving screenshots. Not pixel-baseline comparisons; actual execution pending.


## Future-street benchmarks and cross-browser checks

Added turn-decision benchmarks generated through legal play with actual bot action observations, comparing batch 1/4 and showdown-only/future betting under a 1s soft budget across 2/6/10 configured seats and three seeds. Reports actual live count, evidence length, proposals, ESS, EV and margins; minimum proposal floor and early precision stopping mean actual wall times can differ. No new sampling threshold change before measurements. Visual workflow now runs Chromium and WebKit separately on Ubuntu 24.04, correcting prior install failure on Ubuntu 26.04 with pinned Playwright 1.56.1. Adds board/hero bounding-box non-overlap checks and separate screenshots. Showdown animation and physical iPad testing remain outstanding. Prior regression CI passed; prior visual workflow failed before browser launch.


## Adaptive allocation and settlement presentation

Response sampling now adapts batch size using prior ESS/proposal ratio after 64 proposals, preserving batch-mean importance correction and explicit fixed benchmark overrides. Thresholds .45/.85 are provisional; timed benchmark run 52374955986 had passed tests/lint/build but measurements were not yet accessible. Showdown runouts skip redundant already-visible street frames; pot-to-winner chip animations support multiple winners and reduced-motion preference. Browser script adds a seeded check/call settlement path and screenshot in both engines; contested showdown is not guaranteed and animation timing is not asserted. Latest browser results pending.


## Adaptive validation and staged showdown

Timed benchmark run 52374955986 passed. At 10 configured/6 live seats, future rollout exceeded 1s budget (~3.0–3.2s) because of 64-proposal floor; removed that floor (one proposal minimum), preserving low-ESS warnings. Single draws yielded ~395 ESS versus ~285 for batch four in 10-seat showdown-only; future batch four yielded ~59 versus ~50 ESS, both low. Added adaptive mode and fixed 512-proposal reference gaps to benchmark; reference is noisy, not ground truth. Showdown opponents reveal clockwise after dealer, folded cards remain hidden, pot award chips stagger by pot index; winner labels wait for reveals, but board highlight and settlement summary may appear earlier. Browser test speed selector changed after both engines timed out selecting speed; verification pending. Deterministic animation fixtures still outstanding.


## Continuation efficiency and synchronized settlement

Continuation equity skips remaining showdown rank evaluations once hero is beaten, while preserving all action likelihood weights and random draws. Response EV reuses baseline settlement when no future rollout changes state. Showdown presentation now waits for opponent reveals before highlighting winning combinations and displaying award summary, and delays final stacks/next-hand controls until staggered chip awards finish. Pure timeline test covers side pots and instant mode. Previous regression run 52375288500 passed; browser run 52375288351 failed on speed selector, corrected in prior commit; current browser and benchmark runs pending. Timeline unit tests are not browser animation verification.


## Evaluator optimization and browser audit

Replaced five-card sorting/group filtering with rank histogram evaluation, preserving category and kicker order; added 20,000 seeded legal-hand parity comparisons against previous implementation. Actual speedup not measured yet. Browser audit: run 52375570546 failed in both engines waiting for Fold; tests now accept already-settled hands (opponents can fold first), seed initial deal, avoid unnecessary fourth deal, and wait for final settlement label before screenshot. Settlement display tracks result identity to avoid stale paid state when review changes hands, and instant review shows final stacks immediately. Previous regression run 52375288500 passed; newer runs pending at inspection. No claim of successful browser validation.


## Exhaustive evaluator and multiway layout matrix

Added exhaustive five-card evaluator parity and canonical category frequency verification for all 2,598,960 legal combinations, plus three alternating timed passes of both implementations with checksum validation. CI runs this benchmark; results pending. Added 27 layout cases per browser (2–10 seats at 390/820/1440px), seeded manual mode, checking seat count, pairwise seat/board overlap, horizontal overflow, hero card count and action visibility; screenshots saved even on failure. Existing consecutive-hand and settlement tests retained. Manual mode intentionally exposes cards; stress matrix does not validate opponent secrecy or all multiway settlement paths. Last completed regression run 52375570506 passed; last completed visual run failed, newer runs pending.
