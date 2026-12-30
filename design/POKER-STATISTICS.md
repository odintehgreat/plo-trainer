# Poker statistics conventions (M17)
Reference audit: 2026-12-28.

Sources:
- [PokerTracker 4 basic HUD](https://docs.pokertracker.com/pt4/tutorials/the-hud/basic-hud-guide/)
- [PokerTracker statistical reference](https://pokertracker.com/guides/PT3/general/statistical-reference-guide)
- [DriveHUD 2 definitions](https://drivehud.com/dh2-knowledge-base/what-are-the-hud-stat-definitions/)
- [Hand2Note custom stats](https://hand2note3.hand2note.com/Help/pages/CustomStats/Introduction/)

HUD products distinguish hand frequencies from conditional opportunities and derived ratios. Definitions vary, especially aggression frequency and cold calls. No external PLO population targets were established by this review; PLO-specific trainer comparison remains outstanding.

## Premium starting-hand policy

Double-suited AA raise/reraise behavior is a strategic prior, not a fitted PFR/3-bet target or a population frequency. Versioned observations preserve historical likelihood and exclude earlier untagged preflop decisions from comparable opportunities, while descriptive VPIP/PFR and sizing still pool retained hands. Validate the new behavior by starting-hand class, position, table size, effective stack, open/limp/raise tier and legal opportunity. Report opportunity counts, actual action and size distributions, independent holdout seeds and uncertainty rather than inferring a premium-hand action rate from pooled PFR. See [premium preflop audit](../audits/2026-12-28-premium-preflop.md).

## Contextual holdout reports (V2)

Each report is one selected seat in simulated completed hands at one configured table size. Dealer rotates; each training hand has an independent deterministic initial deal seed, and the holdout uses an independent seed and twice as many hands. Preflop action rows count all decisions by exclusive starting-hand tier, actual seat position, unraised/raised/reraised state, effective starting stack band (≤25, >25–<150, ≥150 BB), and live crowd. Opening numerator counts aggression before any voluntary preflop call/raise; denominator requires legal aggression at such an opportunity. Limp = voluntary call while unraised / facing-wager opportunities while unraised. Three-bet/further raise = aggression / eligible raise opportunities facing one/two-or-more wager increases. Continue = call or raise / facing-wager opportunities. Action splits include checks and use all row opportunities; repeated decisions in a hand are dependent. Short all-in wager increases count toward the raise tier; earlier saved hands without the new ledger value are unknown-raised rather than reconstructed. These contextual opportunity definitions differ from the first-opportunity-per-hand pooled HUD. River splits are facing-wager decisions classified using actual legal PLO rank, price on eligible committed pot (<15%, 15–<30%, ≥30%) and live crowd.

Wager sizing targets are mean normalized legal-range positions per street; report flexible/fixed/unknown counts, equal-width small (<1/3), middle (1/3–<2/3), large (≥2/3) buckets and optional approximate 95% mean interval. Action holdout intervals are approximate Wilson intervals; raw counts support custom analyses, sparse rows are not calibrated. Objective discounts very sparse goals by n/(n+20) with scarcity penalty; preflop and flop targets fit separately so later-street sampling noise cannot dictate preflop weights. No external population data or solved frequencies enter fitting.

## Win-rate league (M18.3)

Net BB/100 = 100 × focal net chips / (big blind × number of replays). A duplicate deal block replays the same deck from every focal seat; per-seat RNG and initial stacks are held constant. Average returns within each block first, then compute sample SE and approximate ±1.96 SE across distinct deals, not across dependent replays. The candidate-minus-baseline interval uses the same deal blocks. Across matchups sharing a seed, cell changes are dependent; do not present an unadjusted pooled significance test. Optional capped rake is an illustrative payout deduction, not an action-price or site-specific rake strategy model. Opportunity counts include premium/strong unraised legal raises, class-specific folds facing a wager, credible made-hand betting opportunities, recognized nuts folds and expensive board-only river calls; large wins/losses and return splits are diagnostics, not automatic error labels. See [league audit](../audits/2026-12-29-opponent-league.md).

## Implemented measurement
Completed hands only; per seat and optional position filter. VPIP = hands with voluntary preflop contribution / dealt hands; PFR = hands with preflop aggression / dealt hands. Forced blinds excluded. WTSD = contested showdowns / flops seen; W$SD = positive payout at contested showdown / contested showdowns; WWSF = positive payout / flops seen. Split awards count as wins. HUD v2 AFq = bets and raises / bets, raises, calls and folds (checks excluded); Aggressive action = bets and raises / all actions including checks. AF = bets and raises / calls (undefined with zero calls). Fold facing wager = folds / recorded fold, call or raise decisions; this is not fold to c-bet. RFI and 3-bet are first legal opportunity counters for humans and bots reconstructed through the public betting engine; short raises currently count as raises, and a prior limp excludes RFI. Zero opportunities are omitted, not reported as zero percent.

### Observed aggressive wager sizing (M17.2/M17.4)

For a recorded bet or raise with flexible action-time additional-chip legal bounds min < max, normalized size = (amount − min)/(max − min). The displayed per-seat mean equally weights flexible events (not hands or chips), pooled over completed retained hands, with street and hand-specific position filters. Fixed min=max events, including some short all-ins, have no discretionary size and are counted separately. Missing/invalid bounds are counted separately, not imputed. Bot action observations already include bounds; new human/manual bets and raises carry public bounds without inventing an inferred profile. Legacy sessions remain readable. This project-specific measure is not pot-fraction sizing, and observed means are not equivalent to the configurable −1…+1 conditional sizing bias or calibrated population data.

### Opponent-aware plain-language coaching

The recommendation compares modeled legal actions in ordinary poker terms. Specific named check/call/fold predictions require at least 200 overall and reached-seat effective samples and at least 65% unconditional reach × action frequency. A free-card prediction also requires <=35% modeled further aggression on the current street. A historical tendency may corroborate a model prediction when the first comparable decision per completed prior hand (same seat, action-time policy, street and heads-up/multiway category) has at least 20 opportunities and its approximate Wilson lower bound exceeds 50%. Check opportunities require legal aggression; facing-wager opportunities require a positive call. Record complete fold/call/raise responses rather than ignoring raises. This is not a calibrated player population estimate.

Sampled hand-specific evidence uses current public-board PLO ranks and direct straight/flush draw proxies, never actual hidden holdings or future cards. Fold rate among reached drawing holdings and currently weaker fraction among calls use their own weighted denominators and effective sample sizes; report joint path share as well. A draw-fold claim requires effective draw count >=200, conditional fold rate >=65%, joint draw-fold paths >=15%; a weaker-call claim requires effective call count >=200, weaker fraction >=65%, joint weaker-call paths >=20%. These thresholds are conservative teaching heuristics, not confidence guarantees. A current weaker hand may improve or tie; a draw completion is not necessarily a winning out. Other live opponents remain part of EV. When unsupported, explain general poker reasoning rather than specific holdings.

The optional focused tendency profile separates configured targets and weights, all-policy retained VPIP/PFR/flop c-bet and legal-range sizing, comparable same-policy decisions, and selected-action modeled holding evidence. Current and subsequent hands are excluded from historical claims. More granular position/price/texture conditioning, prediction calibration and performance benchmarks remain pending.

### River-specific behavior and validation

Earlier-street draw bonuses end on the river, but the old scalar policy still left a large high-card call interval. The versioned river policy conditions on exact legal made rank, shared board-only ranks, board danger, public eligible price, crowd, position and configured style. Its credibility/weak-call caps are deliberately heuristic; rare cheap bluff-catching remains, and recognized nuts never fold. Old action-time likelihoods are preserved, and prior river observations under the old policy are excluded from matched same-policy counts. Audit and reproducible benchmark: [River calling audit](../audits/2026-12-28-river-policy.md). Next measure conditional decisions by street/price/hand strength and table size, with independent holdout before fitting detailed river goals or claiming realism.

## HUD v2: actual legal opportunities (M19.1)

The same ledger measures imported and simulated/manual histories. Reconstruct each simulated prefix from starting stacks and blinds, verify actual actor, legal action/amount, street progression and final commitments/fold status. Imported histories use their validated replay. Do not use observation probabilities as denominators. Inconsistent or incomplete retained histories are skipped with a count; league runs fail loudly.

- Preflop: RFI and steal count first legal unopened aggression opportunity (CO/BTN/SB, including HU BTN/SB); prior limp excludes RFI. Limp counts first unraised facing-blind opportunity; cold call counts first raise faced without prior voluntary contribution, excluding blind seats. 3-/4-bet require legal aggression facing one/two wager increases; short all-in increases count. Fold/call/raise to 3-bet count original opener facing the first 3-bet, to 4-bet the original 3-bettor facing the 4-bet. Blind defense counts first response to an unopened late-position raise before an intervening call/raise. Response denominators include legal call/fold even if a further raise is impossible.
- Postflop: strict c-bet chain requires the last preflop aggressor to open flop betting, then consecutive unraised continuation bets. First qualifying fold/call/raise response to the original c-bet before another raise (including the raising response); no response is assigned after a raise changes the wager. Check-raise opportunity requires earlier check and legal raise. Donk is first bet into previous street aggressor before they act; initiative bet counts that aggressor's legal opening opportunity. Turn delayed c-bet and probe: after a checked-through flop, original aggressor's opening opportunity or opponent's opening opportunity before original aggressor acts. AFq excludes checks; all-action aggression includes them. Bet when free and raise when legal require legal aggression. Fold/call/raise facing wager count all actual facing decisions. Counts are per hand/line or per decision as stated; zero opportunities are absent.
- Position HUD uses dealt position (not seat number). Offline contextual action split rows count mutually exclusive actual actions, group by legal mask/eligible price, holding, initiative, crowd, dealt position, active relative postflop position and selected combinations. Relative live position considers opponents with chips. Holding labels are heuristic categories, not equity; overlapping context rows cannot be summed. No unknown opponent cards reconstructed from imports.

Earlier passages on inferring human check legality and preliminary bot-only metrics describe the initial implementation, superseded here. Definition changes make v1/v2 comparisons non-identical; replay the same histories under v2 before comparing.

## Profile targets
VPIP, PFR, 3-bet, flop c-bet and fold to flop c-bet can be entered per seat. Values are illustrative goals, not measured statistics or direct probabilities. PFR cannot exceed VPIP. Existing policy weights remain active until calibration is implemented.


## Initial calibration and continuation HUD

Initial calibration fits two legacy weights to VPIP/PFR using 25 candidates and 100 seeded hands each, then evaluates 200 independent holdout hands. All seats play the actual bot policy with rotating dealers and reset stacks; applying the fitted weights is explicit. Other targets are not fitted. Runs are synchronous after a short UI yield and may block on large tables. HUD now tracks continuation opportunities and first responses on flop/turn/river, excluding intervening raises and ending continuation after a raise; historical human check legality is inferred. Seat HUD uses prior completed retained hands, shows opportunity counts and configured goals. Definitions follow PokerTracker statistical reference (https://www.pokertracker.com/guides/PT3/general/statistical-reference-guide), with the stated conservative continuation convention. No claim of calibrated real-world population behavior.


## Contextual fitting and background calibration

Calibration now fits five context weights against VPIP/PFR/3-bet/flop c-bet/fold-to-flop-c-bet using seeded coordinate search with opportunity penalties and independent holdout. Preflop raised-pot proxy uses current wager above big blind; flop weights apply to all flop decisions, not exclusively c-bets. Targets are approximate and coupled. Worker supports cancellation, progress and 100–5000 hands per candidate, with approximate Wilson intervals (not adjusted for within-hand dependence). Live sizing mixes 25% uniform exploration and 75% min/mid/max buckets weighted by hand strength and aggression; observed size likelihood is included in posterior inference when recorded, legacy observations remain action-only. Response EV uses the same action thresholds and stops at reraises. Exact initiative and texture-specific sizing remain pending. Seed replay across policy versions is not guaranteed.


## Dynamic sizing and posterior coaching

Live practice now has a one-chip-step slider bounded by current legal additional-chip minimum and maximum, synchronized with numeric input and size presets. Pot/max selects rather than immediately commits. The adjacent coach automatically recomputes public posterior range buckets and sequential response estimates for min/mid/max and selected legal size using a debounced cancellable worker. Range bars show preflop heuristic strength or postflop made-hand categories, plus overlapping direct flush-draw frequency; they do not identify bluff intent or straight draws. Effective sample sizes are shown. No private opponent cards enter the worker. Estimates retain the immediate-showdown/fold-to-reraise assumptions; browser validation pending.


## Unified action comparison and richer range features

Unified response simulation now includes check or call alongside legal aggressive sizes, using shared posterior proposals and common random numbers. Fold baseline is zero when facing a wager. Every candidate assumes hero folds to any subsequent opponent aggression in the current round and otherwise runs directly to showdown with side-pot settlement; no future betting. Approximate weighted sampling margins are displayed, not solver guarantees. Posterior range bars now include theoretical board nuts, direct straight completions, wraps (>8 available completion cards), ace-high flush draw proxy and conservative missed-turn-draw river proxy (river category below straight). Draws overlap categories; ace-high does not guarantee nut outs. Conditioning toggle provides comparison against uniform holdings. No browser validation yet.


## Future-street rollout and perimeter table

Response EV now optionally simulates remaining betting streets by default, using the shared bot policy, a fixed Balanced hero continuation, sampled private holdings and only the revealed street prefix for each decision. Current-round aggression still uses the conservative fold baseline. Future Δ reports incremental modeled value relative to immediate showdown; it is not an optimal implied-odds calculation. A toggle restores the previous baseline. Desktop table seats follow an elliptical perimeter with hero at bottom; narrow layouts fall back to wrapped seats. Per-seat HUD is hidden in this layout to limit clutter; session HUD remains available. Browser and latest CI validation pending.


## Continuation strategy and table interaction

Future-street hero continuation now uses a deterministic strength/price/position/opponent-count heuristic, with legal value sizing for stronger made hands; opponents retain their configured contextual policies. Strength includes existing draw proxies but is not equity or exact nut potential, and opponent-specific hero adaptation remains pending. Added legality regression fixture. Desktop wagers are placed on an inner ellipse and action chips animate toward the corresponding wager marker when present; narrow screens retain seat-local wagers. Betting controls precede playback controls and event history. Browser review and latest CI pending.


## Equity-aware continuation and card presentation

Future hero decisions now use 12 independent public-information equity samples with split-pot shares, known-card removal and opponent strength weighting based on configured fold tendencies. This is a coarse range proxy, not the full action-conditioned posterior; exact nut potential and reverse implied odds remain pending. Inner samples never use the outer rollout's hidden opponent cards or future board. Added seeded royal-flush fixture. Card faces, backs, staggered entry/reveal and winner animation refined; dealer marker sits on the inner perimeter with mobile fallback and reduced-motion support. Dealer movement across remounted hands is not guaranteed. Browser review pending; nested sampling may increase worker latency.


## Action-conditioned continuation and concise coaching

Future hero equity now conditions independent live-opponent samples on initial public observations and simulated subsequent actions, including aggressive sizing where available. Log-weight scaling avoids underflow; unsupported inner samples fall back to uniform holdings. Folded holdings are not sampled in the inner model, unobserved seats use a strength proxy, and the 12-proposal budget remains noisy; latency and calibration are not benchmarked. Compact recommendation line shows current made hand, direct draw completions, pot odds, modeled all-fold probability and EV when relevant; these are contextual facts rather than causal attribution. No actual hidden cards or future runout enter inner equity. Added seeded conditioning fixture.


## Budgeted simulation and comparative coaching

Response simulation now checks an elapsed-time budget between complete joint proposals (minimum 64), preserving shared proposals across candidates. Default 600 maximum proposals / 1.8s soft budget; optional deep mode 2400 / 12s. Actual proposal counts, effective samples and elapsed response time are reported in details. Low ESS suppresses highlighting and offers refinement. Skip future betting when fewer than two live stacks can act. Corrected extreme sizing likelihood weights to match the existing sampler's actual bucket probabilities. Comparative coaching reports modeled chip advantage over the nearest evaluated alternative only when the existing conservative separation criterion passes. Time budgets exclude range calculation and may overrun a single expensive proposal; no measured device benchmark yet. Time-limited sample counts can vary by device.


## Adaptive stopping and opponent sensitivity

Adaptive response stopping checks every 64 proposals for at least 400 effective samples and margins within one big blind, in addition to the existing time cap. Fixed-count calls return zero timing metadata to preserve seeded equality; prior CI failure was solely nondeterministic elapsedMs (100/101 tests passed). Added optional per-opponent sensitivity sweep of fold policy weights ±0.2, with identical seeded proposals and historical evidence held fixed, using showdown-only EV and uncertainty labels. This is not a calibrated change in observed fold frequency. Actual device benchmarks and improved proposal distributions remain outstanding.


## Posterior proposals and decision feedback

Outer response and range models use four uniform candidate deals per conditioned proposal, selecting proportional to action likelihood and weighting by the batch mean likelihood. This preserves the target in importance-weighted expectations while reducing expensive rollout work on low-likelihood deals; unconditioned sampling remains single-draw. ESS counts selected batches, not raw deals; actual speed and variance improvements require benchmarks. Learning journal now records actual non-quiz hero choices when a separated recommendation and matching evaluated action are available, with street-level modeled gaps and clearly lower-EV counts, retained locally for 200 decisions. Not a solver grade or complete decision history. Fixed sensitivity syntax error from prior CI (101/101 tests passed before lint failed).


## Benchmark harness and targeted drills

Added a reproducible posterior benchmark CLI comparing uniform and likelihood-selected batches at equal raw-deal counts, reporting runtime, ESS and EV variation across seeds and 2/6/10 seats. No measured results yet. Learning journal retains original checkpoints for newly recorded separated decisions and offers up to five highest-gap review drills; older records lack checkpoints. Review uses existing counterfactual tools, with decision-time remaining stack as comparison baseline rather than actual final outcome. Fixed sensitivity fold option TypeScript error (prior CI 103/103 tests and lint passed, build failed).


## Automated benchmark and fresh drills

CI now executes the equal-raw-deal posterior benchmark after build, exposing measurements in Actions logs. No default batch change before measured evidence. Targeted drills can generate fresh legal decisions at the original street using original table configuration and opponent profiles, with check/call hero traversal and bounded retries. Think-first hides coaching until a prediction is committed. Matching street is not yet matching exact strategic weakness, and fresh drills do not grade or persist attempts. Previous CI run 52373862802 passed.

## Prospective response calibration from retained practice hands (M17.5/M17.8/M17.9)

The exact executed pre-action forecast, if available, is stored with the decision. The original completed-hand action log supplies labels only after settlement. Opponent opportunities are eligible nonfolded players with chips at the checkpoint; a predicted probability of being reached is scored against whether that seat actually acted before or at the first opposing bet/raise, before the hero acts again, and on the same street. The aggression category includes opening bets. An actually reached opponent is scored for one mutually exclusive fold/call/check/raise outcome only if the conditional probabilities had nonzero modeled reach and sum to one. Otherwise report unsupported reach rather than invent probabilities. Decisions without exact snapshots (including folds, immediate play before results, manual mode, unrevealed Think first decisions and old saves) are missing; do not include them as failures or successes.

Binary reach Brier = mean squared difference between predicted reach and observed 0/1. Four-class action Brier = mean sum of squared differences between conditional probabilities and the observed one-hot class (range 0–2); only supported reached actions enter this mean. Expected counts are summed action probabilities on those same opportunities. Reliability bins use [0,.2), [.2,.4), [.4,.6), [.6,.8), [.8,1] with counts, mean forecast and observed fraction. Aggregate by original table size and street; the first-action model window, not total later-street aggression, defines the denominator. Global ESS below 200 is marked low support; per-seat ESS is displayed separately. Keep all these observed results descriptive: the simulated data are correlated within hands, settings may differ and retained decisions are selected by users. No policy refit, no human-population claim, no future leakage.

## Regular policy V1 and return measure

The same public action context and current holding assessment feed live decisions, posterior action likelihood and modeled responses. Funded responders are nonfolded opponents who can continue beyond the current wager; configured tight/sticky/aggressive counts are hypotheses, not empirical frequencies. Actual latest aggressor is recorded as public initiative. Draw potential discounts incomplete, possibly dominated draws; it is not equity. River board-only calls remain capped. Fold/raise/call probabilities are normalized by the same one-roll partition. Net BB/100 is 100 times mean settled stack change in big blinds across completed independent reset-stack simulation hands, excluding rake. Approximate SE uses the sample standard deviation of individual normalized hand outcomes. Do not infer winning skill from one seed or from matched HUD targets.


## Imported empirical samples (M18.1/M18.2)

Reports group normalized complete hands by pseudonym and dealt table size, with opportunity counts rather than averaged percentages. VPIP/PFR are per dealt hand, RFI/3-bet count first opportunity per player per hand, flop c-bet is the preflop aggressor's first legal check/bet opportunity when no one has bet, and fold to c-bet is the first response before another player raises (the raising response itself counts). Position rows repeat the first-opportunity counts. Street, prior price and heads-up/crowd rows count recorded action decisions; the raise column pools bets and raises (which can be dependent within hands). Missing showdown cards are unknown, not assigned to holdings. No selected forum hand contributes to metrics.

A 5–6 seat imported player can get a tentative archetype only after 80 dealt hands and separated VPIP/PFR threshold rules; these are provisional classifications, not proof of skill. At least 20 opportunities are required for each secondary target copied into an editable preset. The fitter still evaluates against synthetic hands and independent simulation seeds; the public prediction model now supports chronological holdouts, while private-hand-aware policy fitting to authorized real data remains pending. Low counts, sampling bias, stakes, rake, pool and game types can materially change observed frequencies. Never compare a small collection of selected winning/losing hand posts to an unselected population.


## Chronological public-context predictions (M18.4)

Completed dated hands are split as whole records by UTC timestamp (ties kept together, undated excluded). Legal choice classes are fold/call when facing a wager, check otherwise, and bet/raise grouped as aggression when legal. Forced check-only and free-fold decisions are omitted and counted. Train-only counts are stratified by legal mask, starting table size, street, positional label, eligible call price (free, <15%, 15–<30%, ≥30%), initiative (own, other, none) and live crowd. Flexible aggressive sizing is the same normalized legal-range fraction as above; fixed sizes never enter its denominator.

The hierarchy starts at equal legal probabilities, adds pooled counts at broad through exact-context levels, then optionally individual alias/table counts at broad through exact levels, with fixed pseudocounts 8/24/40; no holdout parameter tuning. Conditional size mean uses the same shrinkage with .5 root prior and only flexible bets/raises. Report mean negative log probability (floor 1e-9), multiclass Brier sum, top-choice proportion and conditional flexible size mean absolute error. Opportunities, not hands, are action-score denominators; decisions within a hand are dependent. Groups can be small and overlap. These are descriptive held-out metrics, not estimates of EV, population frequencies or significance. The frozen and current baseline integrate uniformly sampled public-board-compatible four-card holdings, assuming an illustrative homogeneous opposing field; actual prior ranges are not inferred. All real data stays local. See [audit](../audits/2026-12-29-empirical-fit.md).
