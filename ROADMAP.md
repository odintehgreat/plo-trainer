# Roadmap — PLOmetry

## Vision

A customizable four-card Pot-Limit Omaha laboratory, strategic simulator and interactive coach for two to ten players. Teach mathematical and opponent-dependent reasoning rather than presenting unsupported prescriptions. Current baseline: configurable 2–10-player browser-based equity sandbox, React/TypeScript/Vite and WASM worker, hosted on Cloudflare Pages. Known, random and partially known hands calculate. See ARCHITECTURE.md.

This is a living, ambitious roadmap, not a gated execution contract. Milestones may overlap, be reordered, split or discarded. Ordinary implementation is autonomous under AGENTS.md. Prefer useful vertical slices and proportionate validation. No dates or mandatory release gates are implied.

## Current next iteration

**M19.2 — Preflop profile credibility:** start with LAG/TAG and loose/tight-passive contrasts by position, holding, stack and faced raise; test open, limp, 3-bet, 4-bet and blind defense on identical legal spots. Tune only after identifying specific deficits, and keep independent seeds and diverse fields for validation. First deliverable: before/after audits of candidate position-aware ranges, premium-hand safety and net simulated returns.

**Useful parallel refinement (M19.3):** build a forced-prefix flop/turn/river scenario battery so rare continuation lines and expensive river decisions get sufficient matched opportunities even when ordinary hands end early. Compare draw bets, value bets, bluff catches and folds against different player types, using the same cards/price/position.

## M19 — Verifiable opponent archetypes and game-aware coaching (primary development phase)

The established practice UI is the baseline. Most iterative work now belongs in the engine. Define how each archetype seeks value and where it is exploitable, measure actual decisions rather than target settings, and require evidence before teaching a specific exploit.

- [x] M19.1 — Shared HUD v2 legal opportunity ledger for simulated, manual and imported hands; per-position HUD, offline holding/price/initiative/crowd/position action distributions, seven-style two-seed profile benchmark, relative contracts with minimum support and matched Coach/river safety regression. [Baseline audit](audits/2026-12-29-profile-baseline.md). No default strategy weights changed.
- [ ] M19.2 — Preflop range credibility: position and opponent-specific RFI, steal/defense, 3-/4-bets, cold calls, limps, effective stack, nut potential and premium holdings; cross-play and held-out seed comparisons.
- [ ] M19.3 — Street-by-street decision contracts and matched forced-prefix scenarios: flop initiative, c-bet and donk/check-raise lines; turn double barrels, probe/delayed c-bets, draws/price; river blockers, value thresholds, bluff-catch discipline, sizing. Validate separate bodies of opportunity-rich scenarios and naturally reached hands.
- [ ] M19.4 — Versioned opponent-policy refinement: tune each archetype against its own coherent win mechanism; check realized frequencies, return variance, sizing, and tradeoffs across table size/depth/opposition. Retain old policy semantics for inference and replay.
- [ ] M19.5 — Game-aware Coach: compare identical legal hero decisions against distinct opponents and table compositions; use model-derived fold equity/value/price evidence, progressively add comparable observed history (size, position, initiative, crowd and sample support), and teach one plain-English action/reason. Never treat pooled HUD fold frequencies as probabilities for a different line.
- [ ] M19.6 — Authorized real-player calibration (extends M18.4): fit on earlier complete histories, use later holdouts and public prediction baselines, separate shown-card selection bias from unknown cards, verify return/safety in fresh simulated fields. Do not fabricate data or population targets.
- [ ] M19.7 — Contrast drills and regression dashboards: identify which table/position/street evidence changes the best modeled action; track profile-contract results over versions and seeds without declaring sparse samples verified.

## M18 — Real regulars, empirical profiles and opponent-aware learning (continuing foundations)

The objective is to model how distinct regulars seek to win, not merely assign aggression/fold probabilities. A style can have exploitable weaknesses without making systematically irrational decisions. Optimize against diverse opponents, measure performance and fit contextual behavior to authorized real histories; do not equate winning in one synthetic pool with being a winning online reg.

- [ ] M18.1 — Real history data path (initial English PokerStars four-card cash text importer, local pseudonymization, validation, duplicate handling, version 2 normalized export/restore, unambiguous timestamp/source provenance, namespace-scoped identities, and action-time review implemented): add other formats and larger offline datasets. Use own or authorized histories; do not scrape restricted sites or assume forum posts represent a population.
- [ ] M18.2 — Contextual regular strategies (initial versioned archetypes, initiative, table mix, credible draws/value, selective blocker bluffs, contextual sizing and opponent-aware Coach implemented; imported 5–6 seat profile seeds supported): refine position/stack/board-dependent ranges and intelligent counters. Separate player-type intentions, actual observed statistics and simulated decisions.
- [x] M18.3 — Initial win-rate-aware league: reproducible seven-style cross-play matrix at two/six seats and 25/100 BB, frozen opponent references, duplicate seat-balanced deals with independent training/holdout seeds, optional accounting-only rake, contextual errors/opportunities and BB/100 uncertainty. Browser worker, configurable field and JSON export implemented. Tight-passive two-seat improvement retained after holdout; passive/loose-passive and multiway candidates rejected. Continue iterating on remaining losses, richer contexts and genuinely new independent validation panels rather than treating synthetic wins as empirical skill.
- [ ] M18.4 — Empirical contextual fit and holdout (initial dated whole-hand holdout, hierarchical public action/size predictors, train-only reference archetypes, held-out contextual scores, earlier-history Coach evidence, opt-in training-only seeds and synthetic benchmark implemented): fit private-hand-aware profiles to chronologically separated permitted histories, validate action and chosen-size prediction by table/position/street/price/initiative, handle selection bias and sparse samples, compare individual vs pool estimates, learn adaptive opponent weaknesses without showdown leakage. Coach should distinguish observed evidence from hypothetical model evidence.
- [ ] M18.5 — Case studies and targeted learning (53 distinct source-linked public hands, 192 validated decisions, ten concept groups, separate choice/Coach/outcome reveals, imported decision review and local confidence/retry journal implemented): curate public decision facts and independently sourced analysis, present alternate player assumptions, show original action/outcome only when known, and extend retries into paired opponent contrast drills for recurring uncertainties. Forum examples are teaching material, not population calibration data.

## Graphical practice experience (M16; maintenance priority)

Make practice feel like playing at a poker table with a coach, not operating a text ledger. Reuse the existing card and table components and betting engine; preserve hidden information and the sandbox as a separate mode. The integrated baseline is complete; maintain and refine it as new evidence becomes useful.

- [x] M16.1 — Integrated graphical practice table: render the actual practice hand in a dedicated table, with 2–10 seats, hero cards, hidden opponent cards, community cards, dealer/position, stacks, pot, folded/all-in states and active-seat highlight. Replace the text-only primary practice display.
- [x] M16.2 — Table-native controls: deal/redeal, fold/check/call, legal bet/raise sizing, minimum and pot-fraction shortcuts, additional/raise-to dual display, pot/max and seed controls adjacent to the table. Keep the hero fixed near the bottom and adapt layout to tablet and mobile.
- [ ] M16.3 — Visible action sequence (paced single-action playback, pause/step and instant mode implemented; action/pot pulses and card-deal animations implemented; felt-level proportional wager piles at all widths, wager-directed chip motion and round-end collection into the pot and presentation-only staged all-in board reveal implemented; pot-directed chip animation and delayed settlement controls implemented; engine settlement remains atomic): show opponent actions one at a time with seat-local bet/call/raise/fold labels, chip contributions and street transitions; offer adjustable pacing and skip/fast-forward. Do not reveal private cards.
- [ ] M16.4 — Contextual graphical coach (dedicated default practice workspace and adjacent coach implemented; last discussed opponent highlight implemented; optional hero made-hand highlight implemented; straight/flush draw highlights implemented; selectable public pot-eligibility highlights and automatic side-pot-aware call coaching, modeled EV comparison and current SPR implemented; single plain-language poker recommendation with tentative confidence, starting-hand-specific and villain-aware preflop reasons and optional numerical evidence implemented): display current decision, pot odds, estimated equity, candidate EV and opponent interpretation beside/below the table, with relevant seat/card highlights. Keep advanced assumptions expandable and avoid obscuring play.
- [x] M16.5 — Graphical showdown and replay: reveal eligible hands, highlight winning two-hole/three-board combinations, show separate main/side-pot piles, per-pot award flights and stack changes; legal five-seat three-winner fixture and folded-card privacy checks implemented; reuse the table for checkpoint review and alternative branches.
- [ ] M16.6 — Usability pass (responsive seat wrapping, touch targets and keyboard focus implemented; source-level overflow and accessibility audit completed; clockwise responsive grid and reserved compact wager rows implemented to address measured wide-table overlaps; expanded geometry and chip-collection browser checks added; both browsers passed the revised grid matrix; multiway payout animation and side-pot layout checks passed; capped-call coaching and keyboard-selectable pot checks passed in both browsers; optional BB presentation implemented and Chromium passed; observer-based payout check and new BB/pot-fraction checks reached sensitivity selector in both browsers; selector timed out and explicit accessible name added; paired confidence and raise-to checks reached the sensitivity clear assertion in both browsers; immediate clearing and wait-for-detachment added; prior Chromium reached aggression sensitivity header and timed out, WebKit timed out on transient collection; native disabled-state check and keyboard focus/profile reload added; collection insertion observer and simplified coach/recommendation checks added): responsive 2–10-seat layout, touch targets, keyboard accessibility, reduced-motion support, and regression coverage for hidden information, action order and mobile/tablet presentation.

- [x] M16.7 — Continuous table play: carry settled stacks forward, rotate dealer, post blinds, optionally rebuy busted opponents or remove them; stop on hero bust. Session-local, explicit next-hand control.

- [x] M16.8 — Local session persistence and dashboard (initial): restore active hand and random cursor, retain up to 50 earlier hands with reviews, show net chips per seat across retained hands. Full history export and lifetime metrics pending.

- [x] M16.9 — Session analytics: retained-hand cumulative net chart, VPIP, PFR, postflop aggression factor and positional results.

After M16.1–M16.9, resume side-pot-aware call EV (M2.7/M6.2) and optional decision quizzes (M11.1). Integrate improvements into the graphical experience rather than adding disconnected panels.

## M17 — Poker-statistics-aligned opponent modeling and coaching (next priority batch)

Replace opaque aggression/fold inputs with interpretable poker statistics and calibrated, situation-dependent policies. Distinguish target profile statistics, observed empirical frequencies, private-hand conditional action probabilities, and the coach's posterior predictive probabilities. Use established poker HUD conventions as a starting point, with PLO-specific calibration rather than importing hold'em population averages.

- [ ] M17.1 — Statistics dictionary and opportunity ledger (initial per-seat VPIP/PFR/RFI/3-bet, showdown and street action counts implemented; same-policy comparable first check/facing-wager opportunity counts for coaching implemented; remaining opportunity definitions pending): define numerators, denominators, exclusions and street/position splits for VPIP, PFR, RFI, limp, cold call, 3-bet, 4-bet, fold to 3-bet, steal and blind defense; postflop c-bet, fold/call/raise versus c-bet, check-raise, donk bet, delayed c-bet, barrel, aggression factor and aggression frequency; WTSD, W$SD, WWSF and net bb/100. Distinguish heads-up from multiway opportunities, forced blinds, short all-ins and incomplete hands.
- [ ] M17.2 — Profile editor (five editable target statistics, optional street mean-size targets and fitted street-specific wager preferences stored per seat; positional targets pending): configurable target VPIP/PFR and opportunity-conditioned frequencies by position and street, coherent presets, sample-size indicators, validation of incompatible targets, and advanced legacy parameters clearly labeled as internal policy weights rather than percentages of observed actions.
- [ ] M17.3 — Calibration harness (five-target coordinate search, worker, cancellation, progress, independent holdout and Wilson intervals implemented; seeded same-opportunity river audit, independent training/holdout JSON export, conditional preflop/river splits and per-street sizing calibration implemented; broader table/stack and predictive calibration pending): seeded simulated PLO batches, realized versus target metrics, opportunity counts and uncertainty intervals, train/holdout seeds, reproducible exports, and iterative fitting with documented residual errors. Calibrate separately by table size, stack depth and opponent mix; do not claim population realism without evidence.
- [ ] M17.4 — Contextual action and sizing policy (five-target contextual fit, strength-dependent sizing mixture and hypothetical sizing/aggression perturbations implemented; persistent sizing editor and observed legal-range sizing implemented; versioned river made-hand/texture/eligible-price policy and weak-call suppression implemented; versioned six-class preflop policy with position, field, price, depth and exact raise-tier context, independent holdout and class-sensitive continuation implemented; richer class-conditioned goals and line fitting pending; exact initiative, deeper texture and betting-line effects, calibrated sizing distributions and later-street targets pending): private four-card strength, nut potential, blockers, draws, board texture, position, price, SPR, number of opponents, public betting line and legal sizing. Fit street-specific tendencies and conditional sizing distributions; never inspect other private cards or future runouts.
- [ ] M17.5 — Posterior range and predictive action model (automatic worker updates and selected legal size and recorded exact-action response calibration against actual completed simulated hands implemented; larger independent predictive validation pending): update weighted four-card combinations after each observed action and size; integrate conditional fold/call/raise probabilities over the posterior range. Recompute on each new street and candidate bet size, respecting card removal and multiway dependence. Keep observed fold-to-c-bet distinct from predictive fold equity.
- [ ] M17.6 — Graphical HUD and coaching (posterior range bars in adjacent coach and dynamic legal bet slider implemented; seat-local observed VPIP/PFR/flop c-bet/fold-to-c-bet and explicit goals and modeled decision-contrast explanations implemented; paired hypothetical fold/aggression/sizing sensitivity, selected-wager response bars with reach-specific ESS, selectable opponent focus and compact poker-native recommendation, opportunity-conditioned historical corroboration, sampled weaker-call/draw-fold evidence, focused tendency profile and named preflop steal/value/isolation/reraise reasoning implemented; predictive calibration and richer price matching pending): show profile targets versus realized statistics with opportunity counts, positional/street filters, posterior range composition, and predicted fold/call/raise for each candidate size. Explain what changed after each action and why; hide private-hand conditional probabilities during play.
- [ ] M17.7 — Consistent decision EV (unified check/call/aggressive candidate EV, fixed-policy future rollout and paired fold/aggression/sizing sensitivity implemented; paired main-coach gaps with simultaneous approximate sampling margins implemented; preflop class-based same-street legal continuation and explicit strategy recommendation implemented; initial postflop same-street made-hand/draw/price continuation implemented; richer range-aware continuation pending; persistent street-specific sizing profiles implemented; optimized future-street trees pending): use the same calibrated policy for live bots, inference and counterfactual response simulation; compare fold/check/call/bet/raise with side-pot eligibility, uncertainty and explicit future-action assumptions. Avoid substituting VPIP or historical fold rates directly for current fold equity.
- [ ] M17.8 — Validation and compatibility (paired weighted-moment, all-alternative separation, low-ESS and retrospective first-response/Brier fixtures implemented): fixtures for metric denominators, action probability normalization, sizing likelihoods, hidden-information invariance, posterior calibration and seeded replay. Version policy observations and migrate legacy profiles/sessions without silently reinterpreting historical actions.
- [ ] M17.9 — Learning feedback (first-response calibration in completed decision review and session dashboard implemented): compare learner decisions with modeled alternatives, track opportunity-based statistics by position and street, identify recurring patterns with adequate sample sizes, and distinguish descriptive tendencies from strategic errors.
- [ ] M17.10 — Reference audit (PokerTracker, DriveHUD and Hand2Note conventions reviewed; PLO-specific trainer comparison pending): review current poker training/HUD documentation (including PLO-specific products), record sources and metric definitions, identify meaningful differences across products, and avoid unsupported claims of solver equivalence or real-world population calibration.

Execution order: M17.1 and M17.10 establish definitions; M17.2–M17.4 establish measurable opponent behavior; M17.5–M17.7 integrate the model into graphical coaching; M17.8 runs throughout; M17.9 closes the learning loop. M18 and M19 extend this batch as the backend development priority and supersedes isolated M7.8/M8.3 and M8.5/M8.10 work, while retaining those milestone IDs as cross-references.

## Priority delivery path — playable coaching prototype

1. Finish core betting: M5.4–M5.8, including legal sizes, all-ins, settlement, action order and synchronized streets.
2. Deliver M10.1–M10.4 as a vertical slice: deal hidden hands, run simple legal-action bots, complete hands and settle chips at 2–10 seats.
3. Integrate M6.1–M6.2 and M11.2/M11.4/M11.5/M11.7: pot odds, simplified EV, candidate-action feedback and opponent-action interpretation prompts during play.
4. Iterate on replay, profiles, range inference and deeper EV using actual prototype experience. The coach now conditions equity on modeled bot actions and supports counterfactual branches. Posterior hands now drive candidate-action response estimates and seeded practice is available. Eligible-pot call EV and modeled action comparison are implemented. Paired opponent sensitivity also covers future actions. Everyday recommendations now use paired uncertainty. Aggression and sizing sensitivity plus graphical response predictions are implemented. Persistent sizing preferences, observed sizing and selectable opponent focus are implemented. A single poker-native coach recommendation and optional evidence are implemented. Next, deepen opponent-specific reasoning, sizing calibration and teaching feedback. Defer exhaustive M7–M9 modeling and advanced research until justified by prototype experience.

The numbered milestones below remain a capability inventory, not execution order. M16 is the immediate priority.

## M1 — Multiway table and scenario customization

- [x] M1.1 — 2–10 seats.
- [x] M1.2 — Dynamic layout.
- [x] M1.3 — Add/remove/reposition.
- [x] M1.4 — Hero/button/positions.
- [x] M1.5 — Known/unknown/partial cards (including constrained partial-hand equity).
- [x] M1.6 — Randomization.
- [x] M1.7 — Card validation.
- [x] M1.8 — Reusable scenario model.
- [x] M1.9 — Responsive UI (initial wrapped table and mobile picker implemented; continued polish).

## M2 — Advanced equity engine

- [x] M2.1 — Multiway equity.
- [x] M2.2 — Exact enumeration.
- [x] M2.3 — Monte Carlo.
- [x] M2.4 — Partial information, including constrained random completions of partially known hands.
- [x] M2.5 — Dead cards.
- [x] M2.6 — Wins/ties/equity.
- [x] M2.7 — Side pots (automatic sampled call settlement with eligible/ineligible tiers and per-pot expected payout shares; assumes remaining live players match current wager and no future betting).
- [x] M2.8 — Accuracy/confidence (quality presets, timing and conservative per-player sampling bounds).
- [x] M2.9 — Cancellation/progress/cache (worker termination, sampled completion progress, indeterminate native progress, bounded session cache).
- [x] M2.10 — Correctness fixtures (PLO two-hole rule, multiway splits, known outs, dead cards and partial completion reference; continue expanding).

## M3 — Hand and board intelligence

- [x] M3.1 — Made hands (legal five-card breakdown and selected-seat highlights).
- [x] M3.2 — Nuts (board maximum and opponent-specific known-card bounds).
- [x] M3.3 — Draws/wraps (next-card straight/flush completions, wrap counts and interactive highlights; redraws/backdoors separate).
- [x] M3.4 — Nut draws (next-card theoretical board nuts among draw completions, exact uniform next-card probabilities; blocker-relative winning outs remain M3.6).
- [x] M3.5 — Redraws/backdoors (next-card rank improvements and runner-runner final-category counts).
- [x] M3.6 — Clean/dirty outs (next-street lead/tie/loss against known hands and conservative bounds for unknown hands; future-street equity remains separate).
- [x] M3.7 — Blockers (current strongest available two-card combination removal; weighted range effects deferred to M4).
- [x] M3.8 — Board texture (pairing, suit distribution and straight possibility).
- [x] M3.9 — Vulnerability (exact river lead retention, ties and losses against fully known opponents; unknown-range analysis deferred).
- [x] M3.10 — Runout visualization (interactive next-card matrix; two-card visualization remains an extension).
- [x] M3.11 — Preflop structure (rank patterns, suit groups, gaps, rundown/wheel connectivity and broadway counts).

## M4 — Ranges

- [x] M4.1 — Weighted four-card ranges (unordered combination model, additive relative weights, constrained enumeration and sampler; equity integration M4.7–9).
- [x] M4.2 — Builder (independent seat rules, reset controls and saved scenario persistence).
- [x] M4.3 — Hand-class filters (AAxx, double-suited, rundown, Broadway-heavy and any hand; expandable).
- [x] M4.4 — Percentage/weights (conditional combination coverage, total and average relative weight).
- [x] M4.5 — Positional ranges (editable illustrative templates, mapped from current seat or manual position).
- [x] M4.6 — Opening/calling/raising ranges (illustrative action-specific relative weights; betting history and calibrated inference remain future work).
- [x] M4.7 — Hand vs range (weighted Monte Carlo, fixed and dead cards).
- [x] M4.8 — Range vs range (independent weighted proposals conditioned on disjoint cards).
- [x] M4.9 — Multiway card removal (joint rejection, uniform-range fast path, restrictive-first proposals, ten-seat and incompatible-range fixtures; very low acceptance remains a limitation).
- [x] M4.10 — Visualization (interactive weighted rank, suit, pair and overlapping class distributions).
- [x] M4.11 — Import/export (standalone versioned range library and scenario portability).

## M5 — Betting mechanics

- [x] M5.1 — Blinds/stacks (configurable starting stacks, blinds and pairwise effective stacks; posting belongs to M5.2).
- [x] M5.2 — Contributions (automatic blind posting, chip-conserving manual ledger, remaining stacks and pot).
- [x] M5.3 — Streets (manual street progression and street/hand contribution separation; board synchronization and legal advancement remain).
- [x] M5.4 — Legal actions (seat-local fold/check/call/bet/raise validation; action order and round completion pending M5.8).
- [x] M5.5 — Pot-limit bounds (additional-chip sizing, minimum full raise, stack cap and short all-in allowance; full reopening edge cases pending M5.6).
- [x] M5.6 — All-ins/reopening (short raises, cumulative reopening, uncalled returns and all-in seat skipping; continue edge-case validation).
- [x] M5.7 — Side pots (contribution tiers, eligibility, split payouts and clockwise odd chips; pot-weighted equity remains M2.7).
- [x] M5.8 — Action order (dealer-relative turns, round completion and guarded manual advancement; board synchronization remains).
- [ ] M5.9 — Editable history.
- [ ] M5.10 — Rake/antes.
- [ ] M5.11 — Undo/branching.

## M6 — Decision mathematics

- [x] M6.1 — Pot odds (immediate whole-pot break-even threshold; side-pot-adjusted and future-action analysis remain).
- [x] M6.2 — Call/fold EV (automatic worker-backed pot-aware call/fold estimate, projected break-even share and per-pot payout details; separate future-action estimates).
- [x] M6.3 — Bet/raise EV (initial heads-up fold-or-call sensitivity model).
- [x] M6.4 — Fold equity (user-specified fold probability; predictive modeling pending).
- [x] M6.5 — Bluff thresholds (pure bluff break-even fold frequency).
- [ ] M6.6 — SPR.
- [ ] M6.7 — Implied odds.
- [ ] M6.8 — Realization.
- [x] M6.9 — Sizing comparison (minimum/midpoint/maximum legal sizes).
- [x] M6.10 — Multiway responses (independent sensitivity model plus joint posterior sequential fold/call/raise simulation with side-pot settlement; future betting pending).
- [ ] M6.11 — Future-street trees.
- [ ] M6.12 — Sensitivity.

## M7 — Opponent profiles

- [x] M7.1 — Extensible profiles (initial aggression/fold parameters).
- [x] M7.2 — Archetypes (tight/loose passive/aggressive, own-hand and board heuristics; calibration remains).
- [ ] M7.3 — Preflop looseness/aggression (preflop structure and positional policy implemented; calibration pending).
- [ ] M7.4 — Call/fold/raise (price-sensitive stochastic decisions implemented).
- [ ] M7.5 — Street bluff tendencies (street-dependent aggression heuristic implemented; explicit bluff model pending).
- [ ] M7.6 — Position (dealer-relative positional adjustment implemented).
- [ ] M7.7 — Draw chasing (direct straight/flush draw proxies implemented; exact draw equity pending).
- [ ] M7.8 — Sizing.
- [ ] M7.9 — Stack sensitivity (effective-stack and commitment proxy implemented; future-street EV pending).
- [x] M7.10 — Custom profiles (per-seat aggression and fold parameters, session-local).
- [x] M7.11 — Mixed tables (per-seat archetypes and overrides).

## M8 — Range inference

- [x] M8.1 — Profile priors (illustrative class-weight prior).
- [x] M8.2 — Action updates (public action likelihoods in the practice bot model; legacy class tilts remain illustrative).
- [ ] M8.3 — Sizing likelihood (initial pot-relative size tilt implemented; calibrated likelihood remains).
- [x] M8.4 — Board updates (action-time board likelihood applied to actual four-card combinations).
- [ ] M8.5 — Bluff/value distributions (relative value/draw/bluff narrative support implemented; calibrated distributions pending).
- [x] M8.6 — Multi-street history (action-time board snapshots and sequential narrative updates).
- [x] M8.7 — Bayesian updates (uniform deal prior reweighted by modeled action likelihoods; self-normalized importance sampling, not real-world calibration).
- [ ] M8.8 — Uncertainty (effective sample size and low-ESS warning implemented; robust weighted intervals and calibration pending).
- [ ] M8.9 — Showdown observations.
- [ ] M8.10 — Visualization.

## M9 — Exploitative strategy

- [ ] M9.1 — Weakness detection.
- [ ] M9.2 — Value thresholds.
- [ ] M9.3 — Bluff frequencies.
- [ ] M9.4 — Sizing.
- [ ] M9.5 — Overfold/overcall.
- [ ] M9.6 — Isolation/multiway.
- [ ] M9.7 — Draw profitability.
- [ ] M9.8 — Reference comparison.
- [x] M9.9 — Modeled EV (initial posterior response-round simulation; folds to reraises, otherwise immediate showdown).
- [ ] M9.10 — Assumption sensitivity.
- [ ] M9.11 — Explanations.

## M10 — Playable simulation

Product priority: deliver a playable two-to-ten-seat training loop as soon as core legal betting is available, with simple simulated opponents and contextual coaching first; refine profiles and inference iteratively rather than waiting for all M7–M9 research.

- [x] M10.1 — Full hand play (manual or hero-only play against basic bots).
- [x] M10.2 — Configurable bots (initial table-wide passive/balanced/aggressive styles; per-seat profiles remain M7).
- [x] M10.3 — Stochastic legal decisions (own-hand and public-board heuristics; calibrated policies remain future work).
- [x] M10.4 — Hidden cards (opponent cards concealed until eligible showdown; manual mode optional).
- [ ] M10.5 — Adjustable table difficulty.
- [ ] M10.6 — Replay (hero decision snapshot navigation implemented; full action replay pending).
- [x] M10.7 — Decision checkpoints (session-local hero snapshots).
- [x] M10.8 — Repeatable seeds (practice seed with identical setup and actions; alternative branches remain fresh).
- [ ] M10.9 — Batch simulation.

## M11 — Interactive coaching

During play, offer candidate actions with assumptions and prompts about what opponent actions might mean, including alternative explanations and uncertainty. Coach reasoning rather than simply prescribing moves.

- [x] M11.1 — Decision quizzes (optional think-first mode commits a candidate action and written reasoning before revealing the model; actual action remains independently selectable; longitudinal grading pending).
- [ ] M11.2 — Action and sizing feedback (initial call/fold guidance and check/bet prompts implemented; multiway sizing sensitivity implemented; future-action and side-pot EV remain).
- [ ] M11.3 — EV comparison.
- [ ] M11.4 — Explain reasoning (estimated EV gap, additive outcome contributions, opponent response contrasts, eligible-pot context, uncertainty guard, matched fold/aggression/sizing sensitivity, and concise history/model-supported villain-specific interpretation implemented; predictive calibration pending).
- [ ] M11.5 — Reveal assumptions (showdown/future-rollout assumptions and paired future-street fold-policy sensitivity implemented; broader policy assumptions and validation pending).
- [x] M11.6 — Counterfactual branches (independent retrospective practice branch from a hero checkpoint; fresh future cards and bot randomness, no full EV comparison).
- [x] M11.7 — Hints (initial action-specific interpretation prompts; contextual hand-aware coaching remains).
- [x] M11.8 — Post-hand review (recompute coaching at earlier hero decisions without later information; independent alternatives implemented).
- [ ] M11.9 — Misconception detection.

## M12 — Personalized learning

- [ ] M12.1 — Scenario library (named local snapshots, JSON portability and initial curated educational presets implemented; expanded curriculum remains).
- [ ] M12.2 — Topic curriculum (ten curated preflop decision scenarios covering six classes, positions, stack depths and raise tiers implemented; postflop and progressive modules pending).
- [ ] M12.3 — Difficulty progression.
- [ ] M12.4 — Spaced practice.
- [ ] M12.5 — Skill tracking (local journal of committed predictions and reasoning implemented; model comparison and longitudinal grading pending).
- [ ] M12.6 — Weakness reports.
- [ ] M12.7 — Custom drills (local named scenario library implemented as foundation).
- [ ] M12.8 — Local persistence and export (scenario JSON implemented; learning progress remains).

## M13 — Advanced strategy research

- [ ] M13.1 — Explicit game abstractions.
- [ ] M13.2 — Small heads-up river games.
- [ ] M13.3 — Best-response benchmarks.
- [ ] M13.4 — CFR-family experiments.
- [ ] M13.5 — Exploitability where defined.
- [ ] M13.6 — Larger trees.
- [ ] M13.7 — Multiway research.
- [ ] M13.8 — External benchmark comparison.
- [ ] M13.9 — Compute budgets.

## M14 — Experiment laboratory

- [ ] M14.1 — Parameter sweeps.
- [ ] M14.2 — Compare policies.
- [ ] M14.3 — Reproducible tournaments of simulated agents without money.
- [ ] M14.4 — Confidence intervals.
- [ ] M14.5 — Scenario comparisons.
- [ ] M14.6 — Research exports.
- [ ] M14.7 — Performance profiling.

## M15 — Mature product

- [ ] M15.1 — Responsive/accessibility polish.
- [ ] M15.2 — Onboarding.
- [ ] M15.3 — Scenario sharing.
- [ ] M15.4 — Local-first persistence.
- [ ] M15.5 — Optional sync only if justified.
- [ ] M15.6 — Offline support.
- [ ] M15.7 — Performance.
- [ ] M15.8 — Documentation.
- [ ] M15.9 — Deployment observability.
- [ ] M15.10 — Feedback and ongoing iteration.

## Research boundaries

Exact equity is distinct from strategic EV and equilibrium. Label assumptions, uncertainty, sampling error and approximations. Full ten-player PLO equilibrium solving is an aspirational research direction, not a promised capability; start with tractable subgames and benchmark against known results. Opponent archetypes are configurable models, not claims about actual people. Preserve browser-first operation where practical; evaluate infrastructure and costs before adding dependencies. Use simulated play for education, not live real-money assistance.


## Table-first interface refinement

M16.6/M17.6: Continue reducing visual noise; validate table-first layout on desktop and touch devices, then move compact actionable coaching nearer the betting controls.


## Action-control coaching and table polish

M17.6/M16.6: Action-local EV and conservative highlighting delivered; validate live layout and interaction on desktop and touch. Next expand future-street decision modeling (M6.11/M17.7).


## Future-street rollout and perimeter table

M6.11/M17.7: Initial fixed-policy future-street rollout delivered; next validate continuation decisions, paired EV differences and policy sensitivity. M16.6: desktop elliptical seating delivered; responsive browser review and inward chip placement remain.


## Continuation strategy and table interaction

M17.7/M17.8: Initial heuristic continuation and legality fixture delivered; next improve actual equity/nut-aware decisions and validate paired rollout sensitivity. M16.6: inward wagers and action control ordering delivered; device review pending.


## Equity-aware continuation and card presentation

M17.7/M17.8: initial independent equity sampling delivered; next use action-conditioned continuation ranges and benchmark nested sampling cost and paired EV stability. M16.6: card and dealer presentation refined; browser review pending.


## Action-conditioned continuation and concise coaching

M17.7/M17.8: initial continuation action conditioning delivered; next benchmark latency, effective sample size and paired EV stability, including folded-card removal. M11.4/M17.6: concise contextual recommendation facts delivered; next add decision-specific counterfactual explanations.


## Budgeted simulation and comparative coaching

M17.8/M15.7: soft response budgets, actual timing diagnostics and optional refinement delivered; next run representative device benchmarks and improve low-ESS sampling. M11.4: comparative EV gap delivered; causal sensitivity explanations remain.


## Adaptive stopping and opponent sensitivity

M17.8/M14.7: adaptive precision stopping delivered; next benchmark fixed-count versus budgeted runs and improve proposal distributions for low ESS. M11.4/M11.5: optional opponent sensitivity sweep delivered; extend to future streets and paired uncertainty.


## Posterior proposals and decision feedback

M17.8/M14.7: likelihood-selected batch proposals delivered; next benchmark against uniform proposals with equal compute and validate multiway calibration. M11.2/M12.5: local decision feedback delivered; next add per-action trends and targeted drills.


## Benchmark harness and targeted drills

M17.8/M14.7: benchmark harness delivered; execute and analyze equal-budget comparisons before selecting default batch size. M11.9/M12.5: checkpoint-based targeted review delivered; next add blind retry and analogous generated situations.


## Automated benchmark and fresh drills

M17.8/M14.7: automated benchmark execution added; review measured logs and tune defaults only after evidence. M11.9/M12.5: fresh street-matched drills delivered; next match decision context and record attempts.


M16.6: validate fixed hero/board anchors across consecutive hands and narrow table widths.


## Measured sampling and layout regression checks

M17.8/M14.7: provisional sampling policy delivered; next benchmark dense action lines and future-street EV at equal wall time. M16.6: browser geometry checks and screenshots added; extend to overlap, showdown and WebKit.


## Future-street benchmarks and cross-browser checks

M17.8/M14.7: timed future-street benchmark added; analyze measured results and tune policy. M16.6: Chromium/WebKit geometry matrix added; validate results and add contested showdown coverage.


## Adaptive allocation and settlement presentation

M17.8/M14.7: validate adaptive ESS thresholds against timed benchmark results and compare adaptive versus fixed modes. M16.3/M16.5: validate settlement screenshots and add deterministic contested all-in animation fixtures.


## Adaptive validation and staged showdown

M17.8/M14.7: compare adaptive benchmark results and improve inner continuation cost. M16.3/M16.5: validate staged reveal and add deterministic side-pot fixtures and animation assertions.


## Continuation efficiency and synchronized settlement

M17.8/M14.7: measure rank short-circuit and settlement reuse; next improve evaluator throughput and paired EV uncertainty. M16.3/M16.5: validate synchronized settlement in browser and add deterministic contested fixture.


## Evaluator optimization and browser audit

M17.8/M14.7: benchmark histogram evaluator and expand parity to exhaustive five-card combinations. M16.6: verify corrected browser tests, then add deterministic multiway settlement and overflow checks.


## Exhaustive evaluator and multiway layout matrix

M17.8/M14.7: inspect exhaustive parity and measured speed; next validate complete Omaha ranking against independent evaluator. M16.6: resolve measured matrix failures and add multiway side-pot settlement fixture.
