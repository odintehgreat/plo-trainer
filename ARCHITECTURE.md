# Architecture — PLOmetry

## Live response calibration, preflop drills and automatic deals

- `ResponseCoach` publishes completed public response rows and inference/future settings; the live panel keys estimates to the exact hand/action state and chosen size. `capturePrediction` copies only the executed action/risk row, global proposals and ESS, and each seat's reach, conditional action probabilities and reach-specific ESS into an optional checkpoint field before advancing the hand. No row exists for folds; acting before calculation, manual play, unrevealed Think first decisions and older saves can lack predictions. Review recalculations do not write snapshots. Legacy v1 sessions remain readable.
- `observePrediction` checks the original history prefix and exact committed move before comparing the first same-street response per seat, stopping at first opposing bet/raise (included), hero's next turn, or street/hand end. Bets map to aggression (raise). Unreached seats count toward reach scoring but not conditional action scoring; observed zero-modeled-reach seats contribute only to reach. `predictionCalibration` reports counts, low-support decisions, expected/observed actions, five equal-width probability bands, binary reach Brier and four-class action Brier for completed retained hands only, grouped by street and starting seat count. Reports are read-only and descriptive, including correlated observations and noisy estimates; neither calibrates the policy automatically.
- `PreflopDrills` builds ten curated public scenarios using `startBetting`, `playAction` and `actorLegal`. No hidden cards or simulated outcome are required; `preflopReason` explains a selected legal teaching preference. Both raise sizes can express the same strategic direction; sizes are not solver-graded. The separate workspace suspends live bot playback and Auto-Deal without writing drill actions to session history.
- `ManualHandPanel` persists optional `autoDeal` in v1 saves and waits for `PracticeTable.onRevealComplete` even at instant speed/reduced motion/restored settlement. The two-second timer is keyed to the completed hand and canceled on toggle-off, pause, hidden workspace/tab, open current review, error, or reset/manual advancement. `nextSessionConfig` guards busts and rebuys; same-hand deal guard prevents duplicate archive entries. Closed reviews do not launch model workers. Resuming restarts a full two-second dwell.

## Same-street postflop continuation (M17.7)

After the first modeled opposing bet/raise, `responseEV` now plays the rest of the actual betting round to legal closure on all streets. First-response probabilities and calibration windows are unchanged. `postflopHolding` assesses current legal made-hand credibility, recognized nuts and discounted direct-draw potential from only the actor's visible board and four cards. `postflopContinuation` uses eligible call price, crowd and effective SPR to choose fold/call/reraise; recognized nuts never fold. Draw potential is not exact equity and the hero policy is not optimized. Opponents continue with their configured likelihood/sizing model, with action-time observations passed to later-street simulations. Existing optional future rollouts and side-pot settlement remain independent of the public first-response window.

## Folder structure

```text
src/
  engine/       Card definitions, scenario rules, and the equity Web Worker
  components/   PokerTable, PlayingCard, CardPicker, EquityPanel
  hooks/        React-to-worker orchestration (useEquity)
  assets/       Static assets
  App.tsx       Scenario editing and workspace composition
  App.css       Sandbox layout and component styling
  index.css     Global styles and design tokens
  main.tsx      React application entry point
tests/          Scenario and evaluator regression fixtures
```

## Runtime boundaries

- `engine/scenario.ts` is the reusable, UI-independent scenario model: two to ten ordered seats with stable IDs, four editable slots per seat, hero/dealer assignments, five board slots, card uniqueness, position labels, and random dealing. Seat order is clockwise; moving a seat preserves its identity and hand. A completely empty hand represents a uniformly random hand; partially filled hands preserve known cards and sample missing cards.
- `engine/equity.worker.ts` loads pi-poker-eval's WASM and accepts an ordered list of hands and known board cards. All players' results use the request order. Completely unknown hands are passed as empty arrays; their current made-hand description is not available.
- `hooks/useEquity.ts` validates and translates scenario changes to worker requests, uses a worker per uncached calculation, terminates superseded or cancelled workers, and suppresses stale messages. A 32-entry in-memory LRU cache keys results by ordered input and trial count. Partial/dead-card sampling reports measured progress; native WASM calls report indeterminate progress.
- `components/` renders cards, the configurable table, and per-player equity results. It does not calculate poker results.
- `App.tsx` composes the workspace and applies user-initiated scenario edits. CSS arranges seats in two bands with the board between them, wrapping on narrower screens; mobile card selection uses a bottom panel. The picker orders ranks vertically from ace to deuce, filling the first column before the second on two-column layouts. Initial state is a blank two-seat scenario with four-color cards enabled.

- `engine/partialEquity.ts` uses seeded sampling without replacement across all hands and board, then aggregates exact completed-board showdowns. Partial-hand requests use the selected sample count even when exact enumeration might be possible.

## Dead cards and simulation quality

Dead cards are explicitly excluded from manual selection, random dealing and the shared completion sampler. Reserve enough cards for four per seat and five community cards. Dead-card scenarios use the same sampled-showdown path as partial hands; exact enumeration is not yet implemented for those scenarios. Fast, Standard and High precision request 5,000, 30,000 and 100,000 samples respectively; native exact calculations remain exact. Worker results include calculation duration and the UI reports a conservative per-player 95% Hoeffding sampling bound (not model uncertainty).

## Local scenario library

`engine/scenarioLibrary.ts` validates versioned local-storage entries; `components/ScenarioLibrary.tsx` saves named snapshots of scenario and quality, loads, duplicates and deletes them. Storage is browser-local, not synchronized; versioned JSON exports provide manual backups and sharing. Imports validate every entry and merge without overwriting existing IDs. Draft boards can be saved even before they are valid for equity calculation.

## Made-hand intelligence

`engine/madeHand.ts` independently ranks five-card combinations and enumerates exactly two hole and three board cards for fully known hands. PokerTable displays categories immediately and highlights one strongest combination for the selected seat; tied equivalent combinations use the first encountered. `engine/presets.ts` defines five editable educational starting scenarios. Neither feature changes the WASM equity calculation.

## Board intelligence

`engine/boardIntelligence.ts` enumerates legal two-hole/three-board combinations for the theoretical board nuts and each opponent's best possible current hand given fixed hole cards, dead cards and other assigned cards. These are current-street bounds, not future-runout guarantees. A separate intelligence worker computes results and distinguishes board nuts from blocker-dependent unbeatable or tied-best hands. Texture labels describe pairing, suit distribution and whether a made straight is possible by rank structure; they do not estimate strategic wetness or future draws.

## Draw intelligence

`engine/draws.ts` enumerates available next cards for fully known flop/turn hands and tests legal two-hole/three-board combinations. It reports distinct straight and flush completion cards, excludes already-made categories, and labels straight draws with more than eight available completions as wraps. Known assigned and dead cards are excluded. App displays selected-seat draw descriptions and highlights contributing cards and picker completions on hover or selection. These are completion cards, not guaranteed winning outs; nut completion subsets compare the resulting best hand with theoretical board nuts and cache each candidate comparison within the analysis. Next-card probabilities divide distinct available completions by remaining unassigned cards under uniform unknown-card assumptions. Nut subsets describe next-street board nuts, not blocker-relative winning outs or guaranteed showdown wins. `engine/redraws.ts` enumerates next-card rank improvements and unordered flop-to-river pairs that reach a stronger final category when neither card alone reaches that category. Counts are conditional on uniform remaining cards, not winning probabilities. `hooks/useIntelligence.ts` starts a separate worker for board bounds, draws and improvements, terminates superseded work and suppresses stale results. Cheap made-hand highlights remain synchronous.

## Calculation scope

Equity requests use the `PLO` variant, with exact enumeration when at most 20,000 runouts exist and otherwise the selected number of seeded Monte Carlo samples. Equity represents share of a single equal-eligibility pot (ties split). No stacks, betting history, side pots, player ranges or strategic recommendations are modeled yet. Known board cards must form a legal contiguous street (0, 3, 4 or 5). Duplicate cards are prevented in the scenario and disabled in the picker.

Correctness fixtures include hand-derived PLO rule and out-count expectations, multiway splits, dead-card exclusion and a seeded partial-information simulation compared with enumerated completions.

Run `npm test` (Node 24), `npm run lint`, and `npm run build` for lightweight checks. GitHub Actions runs these checks on pushes and pull requests. The app remains browser-only and hosted through Cloudflare Pages.

## Next-card outcomes

`engine/runouts.ts` evaluates each available next card in the intelligence worker. Fully known opponents are compared exactly; partial/unknown opponents use maximum attainable rank bounds. A known superior hand means behind, a possible equal or superior unknown hand means uncertain, and ahead requires beating every bound. Ties are confirmed against known opponents only when all unknown bounds are lower. Improvement is a separate rank comparison. RunoutMatrix displays outcomes and allows applying a card to the next board slot. No future-street equity or opponent-range probabilities are implied.

## Blockers and vulnerability

The intelligence worker enumerates strongest legal two-card combinations after excluding other known/dead cards, then measures how many the selected hand removes. Individual blocker counts overlap; the combined count is a union, not a weighted four-card range probability. Vulnerability enumerates all remaining unordered board completions for a currently outright-leading fully known hand against fully known opponents, reporting final outright wins, ties and losses. It is omitted for unknown opponents and non-leading hands; it measures river outcomes rather than transient losses of lead.

## Starting hand structure and analysis layout

`engine/preflop.ts` describes fully known four-card hands using rank multiplicity, suit groups, ace-high flush potential, high-to-low rank gaps, rundown and wheel connectivity, distinct straight-compatible rank pairs and broadway counts. These are descriptive features rather than a strategic score. PreflopPanel is synchronous and independent of the board worker. App places equity directly below the table and groups additional analyses in native collapsible details sections, with starting-hand structure initially open preflop.

## Weighted ranges

`engine/ranges.ts` enumerates unordered four-card combinations containing fixed cards and excluding blocked cards. Class rules contribute additive nonnegative relative weights; overlapping classes add rather than duplicate combinations. A cumulative-weight sampler supports repeated draws from a single range. RangePreview runs enumeration in a separate worker and shows counts, weight mass and example hands for the selected seat. Seat range rules are optional scenario fields, independently edited and preserved by named local snapshots and scenario JSON. Undefined means uniform; an empty custom rule array means no combinations. Import validates classes, unique rules and finite weights in [0,100]. Equity consumes these rules through `rangeEquity.ts`: independently sample each custom range conditional on fixed cards, reject entire proposals with shared-card collisions, then uniformly complete remaining seats and board. This targets the product of range weights conditioned on legal disjoint assignments, rather than sequentially renormalizing ranges. A 10,000-proposal per-sample cap fails explicitly for difficult or impossible ranges. Fully known hands with custom rules must match those rules. Range-aware equity uses Monte Carlo; card-only intelligence remains unchanged. Coverage is positive-weight combination count divided by C(available cards, 4 minus fixed cards), with total and average relative weight reported separately.

## Multiway range sampling and composition

Constant positive Any hand rules bypass enumeration and are completed uniformly after constrained seats. Identical enumeration inputs share a candidate list during sampler construction; constrained proposals are checked smallest-range-first for earlier collision rejection. The accepted joint distribution remains proportional to the product of weights. The proposal cap remains for rare/impossible assignments. Range preview computes weighted rank presence, exclusive suitedness/pair categories and overlapping class frequencies in its worker; these are marginal seat distributions conditional on known cards, not joint post-collision frequencies.

## Positional and action templates

`rangeTemplates.ts` maps table positions to five groups and produces fresh editable class-weight arrays for Open, Call and Raise. Templates are deliberately illustrative heuristics, not empirical action frequencies or equilibrium ranges. Applying a template replaces the selected seat's rules; saved scenarios persist the resulting weights, not a live link to the template. Position changes do not silently change applied rules. Betting-history inference remains future work.

## Range library and starting stacks

Standalone `plometry.ranges` version 1 JSON stores named class-rule arrays, validated on import and persisted in browser localStorage independently of scenarios. Import appends entries. Optional scenario blinds and seat starting stacks default to 1/2 and 200 chips; validated integer chips are persisted in scenario JSON. Effective stacks are pairwise minima before contributions. No automatic posting, pot accounting or equity weighting by stacks yet.

## Betting ledger

`betting.ts` initializes a chip-conserving ledger from scenario stacks and dealer-relative blinds, caps blind posts at available stacks, records current-street and total contributions, and resets only street contributions on advancement. BettingPanel is an independent manual practice ledger, reset when seat order, stacks, blinds or dealer change; it is not persisted or synchronized with board cards yet. Legal actions, action order, settlement and side pots are subsequent milestones.

## Seat-local betting actions

The betting engine tracks current wager, last full raise, folded status and wager faced at last action. Legal aggression uses additional-chip maximum min(remaining, pot + 2 × amount to call), minimum full raise and short all-in allowance. The practice UI replaces raw transfers with action controls. Turn order, automatic round completion, short-blind and reopening edge cases, board synchronization, uncalled returns and settlement remain unfinished. Do not treat the manual practice ledger as a complete poker game.

## Ordered betting rounds

`playAction` enforces actorId and advances clockwise to seats that still need action, skipping folded/all-in seats. Preflop begins after BB; later streets after dealer. Short all-ins preserve full-raise size, cumulative increases can reopen action, and checked seats may respond to a short opening wager. Completed rounds return unmatched street contributions. `advanceRound` guards manual advancement; the board and settlement are still separate. Low-level applyAction/contribute remain available for fixtures, not ordered gameplay. Further short-blind and short-opening edge-case validation is warranted.

## Manual playable hand and settlement

`manualHand.ts` owns an independent hand snapshot, deals random cards from a shared deck, advances board and betting streets together, runs out all-in boards and settles on folds or river completion. `settlement.ts` builds contribution-tier pots, excludes folded players from eligibility, ranks PLO hands, splits ties with odd chips clockwise from dealer, and returns final stacks. The manual UI shows all cards and controls every seat; it resets stacks each new hand and ignores sandbox card/range selections. Bots, hidden information and persistent bankroll are not implemented. M2.7 pot-weighted equity is separate from settlement.

## Hero-only practice and initial coaching

`bots.ts` chooses stochastic legal actions from public betting state, with three table-wide aggression settings. It never reads private cards. `runBots` advances until hero acts, settlement, or a bounded 100-action batch. ManualHandPanel conceals opponent cards during hero-only play and reveals nonfolded hands at completion; manual mode remains available. Action history is session-local. Immediate pot odds use call/(pot+call), assuming eligibility for the whole pot and no future betting. Action-specific prompts suggest alternative interpretations without asserting inferred ranges. Bot policies are intentionally not hand-aware or strategically calibrated.

## Active decision coaching and hand-aware bots

DecisionCoach builds a sanitized equity scenario with only hero cards and public board, removes folded seats and samples uniform unknown live opponents in the existing equity worker. Call EV is equity × (pot + call) − call, relative to folding; guidance uses conservative sampling uncertainty and suppresses whole-pot EV when hero cannot match all contributions. Future action is not modeled; action-conditioned inference is described below. Bot profiles define aggression/fold parameters and use own-card preflop structure or made-hand category with board texture penalties; no other private holdings enter policy. These are illustrative heuristics, not calibrated strategies.

## Aggression sensitivity and illustrative inference

AggressionCoach compares minimum, midpoint and maximum legal additional-chip sizes for one live opponent. EV = F × pot + (1−F) × [E × (pot + risk + matched) − risk]. Fold probability and called equity are adjustable assumptions; no reraises or future betting. Stack mismatch suppresses estimates. Pure bluff threshold is risk/(pot+risk). Optional inferredRange maps public action history, pot-relative sizing and archetype to additive preflop class weights with a uniform floor; it does not use hidden cards or claim calibrated Bayesian posteriors. The legacy class-weight helper remains available for illustrative fixtures; the live coach now uses the combination-level model below.

## Mixed tables and multiway sensitivity

Per-seat session-local BotOverrides replace default aggression/fold parameters for bot policy and optional range inference. OpponentSetup locks configuration during active hands. Multiway EV enumerates up to 512 independent fold/call subsets, weighting each by assumed per-seat fold probabilities and caller-count equity. All-fold wins existing pot; called branches subtract additional risk and include matched contributions. Unequal effective-stack/side-pot cases are suppressed. Default caller-count equity is a rough power-law extrapolation, editable rather than a calibrated estimate; caller identity, correlated actions, reraises and future betting are omitted.

## Board-aware line narratives and review

BotMove records the public board before each action. lineEvidence accumulates relative value/draw/bluff narrative scores using street, paired/suited/connected texture, size and profile aggression. Scores are normalized relative support, not posterior probabilities, and do not alter combination-level equity weights. Hero checkpoints capture immutable pre-action hand state, earlier history, chosen action and profile configuration. HandReview navigates these checkpoints after settlement and reuses sanitized DecisionCoach; later cards and actions are excluded. Review is session-local; full action replay is not available, but independent counterfactual simulation is described below.

## Combination-level inference and independent alternatives (current behavior)

`actionPolicy.ts` shares the bot's actual aggression/fold thresholds and own-hand strength heuristic with inference. Each simulated bot move carries its action, action-time public board, legal-action context and profile (manual moves do not carry likelihood evidence). Uniform random dealing is the prior; given a candidate joint deal, multiply the conditional probability of every observed bot action. Uniform sizing probabilities cancel because legal sizing bounds depend on public state, not candidate cards. A lazy board/pair category cache preserves the two-hole/three-board PLO rule while avoiding repeated five-card evaluation.

`publicActionInference` builds ordered evidence from public history only; the equity hook includes it in the worker/cache key. `actionEquity.ts` proposes collision-free joint deals with the hero's cards and current board fixed, samples folded opponents as hidden dead cards, excludes them from showdown, and computes self-normalized importance-weighted equity using log scaling. This avoids rejecting all multiway collisions. Worker progress/cancellation still apply. Effective sample size is (sum weights)^2 / sum squared weights; the coach uses 10,000 proposals, shows ESS, suppresses directional and sizing guidance below 200 ESS, and describes ESS-based sampling margins as approximate, not formal confidence intervals. No surviving support yields an explicit error rather than silently falling back. Uniform equity is available as a toggle. The model is conditional on the simulated policies, not a real-player posterior, and does not yet model candidate-action responses or future-street EV.

`counterfactual.ts` clones a hero checkpoint and reuses the same legal betting, settlement and bot engines. HandReview opens CounterfactualBranch independently from the original result, permits a different first action/size and further hero decisions, displays separate history and final stacks, and permits resetting to the checkpoint. It retains the original hidden hole cards (retrospective, not a fresh blind quiz), draws future board cards anew, runs fresh random bot actions and does not import later original actions. Original review and result stay unchanged. One sampled outcome is not an EV comparison. Branches remain session-local.


## Posterior response estimates and seeded practice

Posterior response coaching samples collision-free hidden hands, weights them by observed bot actions when enabled, and evaluates minimum/midpoint/maximum legal wagers using sequential bot response probabilities. Postflop it stops on a reraise (hero folds), while preflop it closes the round with a class-based continuation; immediate-showdown side-pot settlement or optional later streets follow. Per-seat frequencies are conditional on being reached. The original editable sensitivity model remains available. The on-demand estimate uses 600 proposals and a fixed analysis seed; low effective sample size is flagged. Practice hands accept an unsigned 32-bit seed, shared by dealing and bot decisions; identical configuration and hero actions reproduce the sequence. Alternative branches still use fresh randomness.


## Graphical practice table (M16.1–M16.2)

**Current wager presentation (M16.3/M16.6):** PracticeTable renders each current-street contribution as one marker outside its associated seat panel, using a 10-column, three-row clockwise grid on table containers at least 720px wide and an adjacent reserved row below opponents/above hero in compact layouts. The grid reserves the central board, sizes cards by table width, and orients side wagers horizontally inward. Hero remains in the lower center. The exact public ledger value remains the label; wagerChipCount uses a capped logarithmic visual scale in big blinds (up to 12 decorative discs), not chip denominations. The same DOM marker receives action chip flights on all widths. Zero contributions and settled hands retain an empty placement slot rather than a wager marker. The layout effect compares consecutive betting snapshots and animates the completed round’s actual contributions (including the final action, excluding refunded chips) into the pot over 340ms. Instant, reduced-motion and history-jump paths skip collection. A presentation-only collection pause precedes settlement award animation; the central pot and settlement figures remain atomic and unchanged.

Live PracticeTable renders the actual ManualHand state with read-only card faces, concealed opponent cards, hero anchored below the board, wrapped seats, position/dealer, stacks, contributions, pot and active-seat highlighting. Practice controls now sit immediately below the table and reset sizing to the legal minimum after actions. The sandbox remains independent. Opponent actions still execute in batches; animation, full-width mode and graphical review remain future work.


## Paced practice workspace (M16.3–M16.4)

Practice is now the default full-width workspace, with a separate Equity sandbox tab. The live table and action controls sit beside the decision coach on wide screens and stack on smaller screens. Practice state stays mounted across tab switches. Bot playback uses one legal action per timer tick (slow/normal/fast), pause and manual step, or instant batches. Timers clean up on state changes; seeded randomness is consumed only when executing a move. Public action announcements and updated pot/contributions show each step. All-in runouts still advance atomically and chip travel is not animated. Sandbox analysis hooks remain mounted in the background.


## Decision comparison and display units (M11.4/M17.6)

Response EV accumulates importance-weighted net chip contributions for uncontested pots, contested immediate-showdown outcomes (including eligible-pot payouts and wager costs), and folding to further aggression. The existing future-street delta is additive; all four components sum to the candidate EV. The comparison contrasts the highest estimate with the nearest alternative, including zero-EV fold when facing a wager. It requires finite margins and ESS >= 200 for every candidate; a recommendation requires the paired EV lead to exceed the simultaneous sampling margin against every evaluated alternative (legacy rows without pairing use conservative individual interval separation). The largest opponent-action frequency contrast is calculated over all simulated paths (reach probability times conditional action probability), with a five-percentage-point display threshold. It is descriptive, not an isolated causal estimate; component-specific confidence intervals remain future work. The on-demand sensitivity comparison below separately models fold-policy perturbations.

The practice display unit is a local browser preference. Chip amounts remain authoritative in the betting ledger, slider/input values, persisted hand state and worker messages; presentation converts to BB using the current hand's big blind. Advanced analysis and raw sizing inputs retain chip units. Current SPR is remaining effective stack against each funded, live opponent divided by total committed chips (including current-street wagers), not conventional start-of-street SPR. Folded/all-in opponents are excluded from future-betting ratios.

## Matched opponent sensitivity and quick sizing (M11.5/M17.7/M16.2)

The optional sensitivity worker replays the same candidate sizes, seed, historical action likelihoods, fixed proposal count (256 or 768) and fixed posterior batch under the current profile and two variants. Only the selected live, funded opponent's forward fold weights (legacy fold, preflop fold and flop fold when configured) shift by ±0.20 and clamp to [0,1]. Target statistics and historical observations are unchanged. Future rollout is shared with the ordinary response model, and can be disabled using the same setting. Shared random seeds do not imply identical actions after policy paths diverge. The response engine optionally exposes each supported proposal's log weight and candidate net payouts; the sweep verifies proposal indices, log weights and candidate dimensions match. No private opponent cards or future actual runouts enter the public simulation.

Paired self-normalized importance estimates report changes for each candidate and changes in the fixed baseline top-two action gap. For paired payoff differences d and weights w, the mean is sum(w*d)/sum(w); the approximate two-standard-error margin is 2*sqrt(sum(w²*(d-mean)²))/sum(w). Individual EV margins remain the existing ESS-based approximation. The baseline pair is chosen from noisy estimates, so margins are descriptive rather than selection-adjusted; ESS below 200 is flagged. Fixed proposal counts have no wall-clock early stopping, so multiway future rollouts can take longer; the worker is cancellable and is torn down when the panel closes or decision inputs change. Broader aggression/sizing perturbations are implemented as described below; device performance validation remains outstanding.

Quick sizing uses the current legal actor and computes additional chips as call + round(fraction*(current pot + call)), bounded to the existing legal minimum and maximum. The minimum and pot/max buttons select exact engine limits; fraction presets may coincide at short stacks. Selecting a preset updates only the existing sizing control, with actual action execution still separate; chip/BB styling never changes the stake ledger. The legal sizing preview adds the acting seat’s existing current-street contribution to the selected additional chips for the conventional raise-to total. Invalid or out-of-bounds sizes do not produce a preview. The input and engine action still use additional chips; display units are presentation-only.

## Broader sensitivity and predictive response bars (M17.4/M17.6/M17.7)

The matched sensitivity sweep supports fold, aggression and sizing dimensions. Aggression perturbs the base aggression and calibrated preflop/three-bet/flop aggression weights by ±0.20 (bounded [0,1]); the existing sizing distribution also depends on aggression. The optional profile sizingBias defaults to zero for existing profiles, is bounded [-1,1], and changes the large-bucket parameter by 0.4 times bias while preserving the 25% uniform exploration mixture and normalized legal-size probabilities. A sensitivity sweep shifts this bias by ±0.50 without directly changing aggression/fold thresholds. The historical observation profiles and posterior samples remain fixed. Sizing affects simulated later streets and all preflop continuations. Postflop current-street approximation stops at the first opponent aggression. Sizing mode is unavailable on the river or postflop when future streets are disabled. Fitted street-specific sizing overrides shift along with the default in sensitivity sweeps; historical profiles remain fixed. The sensitivity control is hypothetical; the separate per-seat profile editor now controls the persistent base preference.

Sensitivity results include the chosen opponent's current-street conditional responses and reach probability for each candidate and descriptive future aggression events per weighted path, mean additional amount per event, and mean normalized position within the legal min–max range conditional on flexible aggressive sizes. These diagnostics are not paired confidence bounds for event rates or size means. Future path divergence and selection effects can change event mix. The same simulations supply per-seat conditional fold, call, check and bet/raise probabilities; checks are no longer combined with calls. Reach-specific ESS = squared reach-weight sum / sum of squared reach weights, rescaled with importance weights. Selected-size bars use the exact evaluated aggressive size, or passive candidate when aggression is unavailable, never a substitute invalid size. Unreached seats show no probability bar and low reached ESS is flagged. The model stops after first opponent aggression, so conditional distributions are not independent predictions or actual observed player stats.

## Poker-first recommendation and optional evidence (M16.4/M11.2/M11.4/M17.6)

PokerRecommendation is the default live-coach card. The pure pokerAdvice adapter normally selects the highest legal modeled EV (including virtual fold); explicitly labeled premium and close-comparison preflop strategy preferences are exceptions. It uses the existing recommendAction all-alternative paired separation and ESS >= 200 for a confident suggested play; intermediate samples or unseparated results are explicitly tentative, under 20 effective samples or inconsistent/illegal candidates withhold a preference. Exact ties favor the lower-risk candidate without asserting a proven edge. A free check when no aggression is legal is the only noncomparative exception. Table-side emphasis and learning-feedback confidence keep the existing strict recommendation criterion. The adapter takes only the hero's four cards, public board/betting and model rows; it identifies top set, made hands, theoretical nuts, direct draws, position of the check in the betting round, and preflop characteristics. Short poker reasons interpret value, pressure, draw potential, showdown and pot control; they do not claim that a particular unknown holding folds, that completing a draw always wins, or that a non-nut hand is ahead. A sufficiently sampled heads-up modeled check/call tendency can be described conditionally; empirical player-history explanations and calibration are separate next steps.

The response simulation evaluates deduplicated legal minimum, one-third-pot, half-pot, two-thirds-pot, pot/max and the custom selected wager, replacing the arbitrary interval midpoint. Aggression size labels use the increment above the call divided by the pot after matching, with exact street-total amount and explicit all-in sizing. Set suggested size changes the slider only, never executes a poker action. Extra candidates may reduce the number of complete proposals under the same response budget; paired margins account approximately for the larger comparison set. Response work starts independently of the separate equity calculation. The default view is the recommendation plus two disclosures; selected-size opponent response bars automatically open when a seat is focused. All original quantitative comparisons, eligible-pot call analysis, confidence, range bars, line interpretation and sensitivity are available under Detailed analysis. The independent call-settlement worker mounts as needed when details are opened; closing the advanced panel clears an active sensitivity sweep. Numeric per-action EV hints and the additional always-visible opponent-reading prompt were removed, while the latter survives in line interpretation.

## Persistent sizing preferences and observed size ledger (M17.2/M17.4/M17.6)

The per-seat profile editor exposes a default sizingBias on a −100 to +100 display scale (underlying −1 to +1, step 0.05), neutral for legacy profiles. Moving the default slider replaces fitted street-specific sizing overrides, preserving fitted aggression/fold weights and statistical targets. Archetype or table-default resets restore neutral. Edits apply to new hands, reuse the same existing bot and future-rollout sizing distribution and do not directly change the probability of aggression. Sizing can influence later opportunities and realized frequencies, so fitted targets are not guaranteed after a bias change. The version-1 session snapshot already stores complete overrides, including sizingBias; historical observations retain their action-time profile. On reload the blank table setup restores the saved roster/hero/blinds/starting stacks so every opponent editor remains accessible.

ObservedSizing aggregates completed retained hands by seat, street or all streets, and optional hand-specific position. Each valid, flexible bet/raise contributes (additional chips − legal minimum)/(legal maximum − legal minimum), equally weighted per action; minimum = 0%, maximum = 100%, not percent of pot. If min=max, count the fixed wager but exclude it from the mean. Missing or invalid historical bounds are counted separately, never assumed. Bots reuse their recorded action-time context; new hero/manual aggressive actions record public min/max independently of inference observations. No new private evidence is created. The setup shows the aggregate and dashboard displays street splits with counts; observations pool past profiles and are descriptive, not statistical targets or posterior probabilities.

Live response focus is shared by table and coach, not a simulation input. Click or keyboard-toggle a funded, unfolded opponent's name on the table or selected-action response row; the matching seat is highlighted and per-seat response/range rows are filtered. The all-opponents control clears focus, and it falls back when an opponent is folded/all-in or at a new hand. EV, recommendations, public card removal and the actual hidden information remain unchanged. Sensitivity selection stays independent. Focus is ephemeral and does not enter the saved session.

## Versioned river-only showdown policy (M17.4)

The old action policy uses a scalar category/draw strength in its fold and aggression thresholds. On the river, even high card retained a large call interval; draws had already been disabled. `riverPolicy.ts` adds a deterministic assessment of the exact two-hole/three-board made rank, shared board-only pair/trips, texture (straight/flush/full-house threats), relevant dry flush blocker, and conservatively recognized theoretical nuts. The score is a heuristic showdown credibility against betting ranges, not equity. Price is current call divided by eligible committed chips after calling (each contributor capped at actor's post-call total); no outstanding future calls are presumed. Crowd/price/profile/position influence the call interval, with a steep weak/shared-only cap, rare bluff raises, and no fold for recognized nuts. Aggression still precedes call/fold under a single uniform draw. This river policy does not change earlier streets or the existing sizing mixture; premium preflop aces subsequently received their own policy below.

`botMoveForHand` is the private-to-public adapter for live and calibration play. It records the action-time board, public version and price, never holding features. The response model computes river holdings once per reached seat per proposal (sharing the exact rank with holding evidence); future opponent rollouts reuse the actual bot-generated observation context. `holdingLikelihood` recomputes the assessment on sampled private holdings and recorded boards in posterior proposals, independent equity, call settlement and continuation equity. Old unversioned observations retain the legacy scalar policy; malformed versioned calls fail closed. Comparable historical river opportunities require the current version and same profile, while pooled retained HUD/sizing remain descriptive. A board-nuts bet is explained as value seeking even if the modeled branch breakdown shows frequent folds.

See the reproducible audit in [audits/2026-12-28-river-policy.md](audits/2026-12-28-river-policy.md). River parameters and rank threats are heuristic, not a fitted opponent-range or solver model; ambiguous nut ranks and precise line-conditioned bluffing remain future work.

## Premium preflop aces — superseded V1 (M17.4/M17.7/M16.4)

The prior response approximation treated any current-round opponent aggression as an immediate Hero fold, which penalized value raises against aggressive archetypes even with the strongest starting hands. `preflopPolicy.ts` detects exactly two aces, each accompanied by a side card of its suit, in a four-distinct-card hand. Normal opponents strongly prefer legal raises/reraises with this holding (about 99.5% heads-up on the button); zero configured aggression still means no raise. Position uses normalized dealer-relative postflop order, so heads-up BTN/SB is in position even though it acts first preflop. Other holdings continue using the legacy strength heuristic.

Live bot observations record only public preflop policy version and position, not the premium holding flag. `holdingLikelihood` derives that flag independently for each candidate holding; untagged historical observations keep legacy likelihood, and their preflop decisions are excluded from comparable current-policy history but retained in pooled HUD. Response simulation derives each seat's own flag from its sampled cards.

In the V1 implementation, for Hero’s double-suited aces only, `responseEV.ts` samples the first further opponent aggression at a legal size, then closes the round with a fixed Hero pot-reraise/call/check continuation and the same configured opponent policies, recording sampled opponent actions/sizes for future equity. Subsequent legal actions obey the same betting engine and side-pot settlement. Extra random streams are deterministic per joint proposal and shared across candidates. First-pass response bars and reach remain conditional on the first further aggression; the EV branches instead include the resolved round. Future delta still measures subsequent streets only. Sizing sensitivity includes this preflop continuation even with later streets disabled.

`premiumPreflopAdvice.ts` selects a legal raise (pot when comparative size estimates are noisy), even if the approximate EV model favors calling. Deep, already heavily raised multiway pots out of position may defer to a clearly supported passive model preference; no raise is suggested if not legal. `pokerAdvice.ts` explicitly distinguishes strategy from a statistically separated model winner; quiz/live highlights share the preference, and conflicting model-only action feedback is suppressed. This is a deliberately narrow premium-hand prior, not a solved range chart. The fixed continuation is aggressive even in deep games; the other hands' fold-to-aggression approximation and uncalibrated opponent ranges are limitations. See [the audit](audits/2026-12-28-premium-preflop.md).

## Contextual preflop V2, calibrated sizing and independent reports (M17.3/M17.4/M17.7)

`preflopPolicy.ts` classifies legal four-card holdings into exclusive Premium AA, Strong (coordinated high pairs and higher suited rundowns), Playable, Low pairs (both 88 or lower), Speculative, and Weak (including trips/quads in hole cards). Class-specific aggression and continue intervals combine configured/fitted weights, normalized postflop position, field size, price, effective starting stack in BB, and raise tier. Heads-up blind defense is wider against a single open; reraised pots reduce nonpremium aggression/continuation, shallow stacks discount speculative hands, and zero aggression remains literal. These are interpretable strategic priors; exact class cutoffs and targets are synthetic and not population calibrated. `BettingState.preflopRaises` counts legal wager increases (including short all-in increases) from a new hand. Restored older raised hands without the count use Unknown raised until the next hand, not an invented raise count. Version 2 observations store public policy/version, position, raise tier and stack depth only; `holdingLikelihood` independently reclassifies sampled holdings. V1 premium and unversioned historical thresholds are preserved exactly, with only matching current versions counted in comparable history.

`responseEV` closes all preflop paths following first further aggression at a sampled legal size. Hero uses a fixed public-information continuation: premium pot-reraises; strong holdings may raise a single open or short-stack reraise, otherwise call/fold based on class and price. Speculative/weak hands commonly fold expensive reraises. Actual ledger/eligible payouts determine net EV; folded-Hero paths contribute to aggression loss, and optional postflop rollout is skipped when Hero folded. First-opponent-response bars still stop at further aggression. Separate weighted joint isolation statistic requires exactly one opponent calling and remaining, without further aggression, in a multiway initial raise path. A low-pair/strong-hand tie-break only applies when modeled alternatives do not separate, sizes are legal and close, and pot-price/position conditions hold; it labels strategy and shares the action highlight/feedback suppression. The V1 premium exception is retained.

`calibration.ts` uses independent per-hand seeds for identical initial deals across fit candidates, rotating the dealer, and fresh holdout seed (XOR 0x9e3779b9) with twice the training count. The five action goals and optional street-specific mean flexible legal sizing goals fit via two coordinate passes (0.20/0.08 action weights, doubled for sizing). Preflop weights optimize three preflop targets, flop weights optimize two flop targets; sizing optimizes its street target with a small action-fit penalty. For n observations, contribution weight n/(n+20), weighted squared percentage-point residual plus 400 times remaining scarcity weight; missing targets are penalized, not imputed. This is a penalized fitting objective, not the holdout error. `streetSizingBias` overrides the neutral/default sizing bias for a targeted street; same sampling and likelihood function uses the recorded street, and profiles without overrides retain original behavior.

The worker returns a versioned JSON-exportable training/holdout report (configuration, table size, profile, seeds, policy versions, HUD, per-street flexible/fixed/unknown counts, mean position, approximate 95% sampling interval, equal-width size buckets, preflop action counts and split opportunity denominators by class/position/raise tier/stack band/live crowd, river facing-wager splits by legal made rank/price/crowd). Report aggregates only completed simulated hands, no private live holdings. Train/holdout UI shows rates, goals, Wilson intervals, expandable context tables and explicit apply. Table size is fixed per report and separate runs compare sizes. A missing or sparse opportunity is not proof of strategy quality. See [calibration audit](audits/2026-12-28-contextual-calibration.md).

## Villain-aware preflop reasons (M17.6/M11.4)

`preflopVillainAdvice.ts` adds a named reason only with overall and reached-seat ESS ≥ 200. For blind steals in position with no prior voluntary action, require modeled all-fold ≥ 50% and named joint fold ≥ 65%; already-strong hands use value language instead. Strong value raises require joint call ≥ 60%; isolating an opponent additionally requires ≥ 40% joint isolation paths and strong/playable holding. Passive calls may reference a counterfactual largest legal raise with joint opponent reraise ≥ 45%, not assume the alternative was played. Prior corroboration matches current policy, live crowd, raise tier and normalized position within 0.2, first eligible facing-wager opportunity per hand, ≥20 with Wilson majority; price matching and empirical prediction validation remain future work. One or two sentences use ordinary poker language, with no hidden-card or guarantee claims. If support is insufficient, fall back to generic hand-specific reasoning.

## Plain-language starting-hand coaching (M16.4/M11.4)

`preflopReason.ts` supplies the one- or two-sentence reason for both premium-prior and ordinary modeled preflop recommendations. It uses Hero’s own four cards, public betting state and (for ordinary raises) the existing modeled fold-pressure criterion. Features are high pairs (QQ+), two low pairs (both 88 or lower), suit and ace-high-suit potential, duplicate ranks, and connected ranks that fit one five-rank straight window (including the wheel). These coarse teaching categories are not calibrated action ranges or exact equity. Legal actions, price, all-in status, and actual postflop position among live opponents qualify the explanation; free-flop language is conditional if checking does not close the round. A low-pair call explains set potential and pot control; a model-selected low-pair raise instead describes pressure and the risk of bigger sets, not premium value. That initial wording-only pass preserved selection; V2 above adds an explicit, limited starting-hand strategy tie-break, revised posterior action model and preflop continuation. Postflop explanations remain unchanged. This deliberately separates understandable reasoning from future action-policy calibration.

## Opponent-specific advice and compact tendency profiles (M17.6/M11.4)

`opponentContext.ts` derives a presentation-only map for live funded non-hero seats. The live and think-first coach receive only earlier completed retained hands, not the active hand or later review hands. Matching uses recorded action-time policy settings (base/fitted weights and sizing bias, ignoring descriptive targets), street and heads-up versus multiway category. Per hand, count the first recorded legal check-or-aggress opportunity and first facing-wager decision independently. No forced checks, missing action context, incomplete hands or changed policies enter matched counts. Historical majorities require at least 20 comparable opportunities and approximate 95% Wilson lower bound above 50%; they can corroborate a supported simulation prediction but never alter posterior weights, EV or recommendation selection. This matching does not control position, price or exact board texture. Descriptive HUD and observed sizing separately pool all prior policies, as labeled.

`responseHandEvidence.ts` classifies sampled hidden holdings against the hero's current made rank on the public board, once per reached seat per joint proposal. On flop/turn, sample direct straight/flush draw proxies; on all postflop streets, compare exact legal made ranks (ties do not count as weaker). Weighted moments for reached draws, folds with draws, calls and weaker calls rescale with the existing response proposal weights; subset ESS = sum(w)^2 / sum(w^2). Return conditional fractions and joint path fractions for each candidate and seat, with zero-support subsets shown as insufficient. Neither actual hidden cards nor future cards enter this classification. The statistics do not change RNG, payoff calculations, response actions or fixed-count EV; extra classification costs time in budgeted runs.

`pokerAdvice.ts` uses named check/fold/call predictions only with overall and seat ESS >= 200 and at least 65% joint reach/action probability; checks also require modeled current-street further aggression <= 35% before the coach suggests a possible free card. Strong value or pressure reasons can instead cite sampled currently weaker callers or drawing-hand folds, requiring >= 200 effective calls/draw decisions, >= 65% within that subset, and >= 20% weaker-call or >= 15% draw-fold joint path share respectively. History may corroborate the corresponding action tendency. These are heuristic gates, not formal confidence intervals; a weaker made rank can improve, and direct draw completions may not win. Other seats may still act or win. Low ESS or weak/nonmaterial evidence falls back to ordinary poker reasoning. Recommendation uses the full-field legal EV preference with existing tentative/separation rules, except for the explicitly labeled premium preflop strategy described above.

The optional `OpponentProfileSnapshot` sits within selected-action response predictions. A single funded opponent gets a collapsed profile automatically; multiway profiles appear only on focused seat. Configured weights and targets, all-policy retained HUD/sizing, same-policy comparable opportunities and selected-action holding evidence are explicitly separated. Focus and history are not worker inputs. Review without a prior archive displays no historical claims; no persistence migration is needed.

## Paired confidence for ordinary candidate actions (M17.7/M17.8)

Each response proposal now contributes the same weight and one net payoff per candidate (plus zero for the virtual fold when facing a wager) to an online all-pairs accumulator. It tracks first-weight means and squared-weight centered variance using weighted Welford updates, rescaling moments when the maximum log weight changes. For a gap d, approximate SE is sqrt(sum(w²*(d-mean)²))/sum(w). The result attaches directional comparisons to candidate rows, with a two-SE margin for a single pair and three-SE margin for up to 15 unordered pairs (conservative normal union-bound approximation); a wider normal-tail bound is used if the candidate set grows. No extra simulated paths or per-proposal retained arrays are needed. Individual EV margins remain as before. Recommendations and actual decision feedback use paired gaps, require ESS >= 200, and demand separation from all evaluated alternatives, including when fold leads. Missing or inconsistent paired comparisons fail closed; old unpaired callers retain the prior interval rule. The UI displays the nearest EV alternative and expandable all-alternative margins. Adaptive sampling, skewed importance weights and heuristic policy bias mean these are not formal coverage guarantees, solver rankings or comparisons against every possible legal wager.

## Live pot-aware call coaching (M16.4/M2.7/M6.2)

projectCall creates a public counterfactual for the acting player: a legal call, other live players matching the current amount within their remaining stacks, an uncalled-chip refund, and no further betting. It reports exact eligible/ineligible pot amounts and net call cost; break-even share is cost divided by projected eligible chips, not whole-field equity. The call coach runs automatically via a separate cancellable Web Worker (1.2s soft budget, optional 5s refinement). It uses unknown-opponent completions, action likelihood weights and exact settlement, accumulating each pot's expected chip payout and share including ties/odd chips. The manual view shows only the deterministic projection; think-first mode retains its coach reveal gate. The separate response EV model still models further actions. Whole-pot price shortcuts were removed from the live coach headline.

## Graphical showdown and review (M16.5)

**Current multiway pot presentation:** centralPots derives public swept amounts from total minus street contributions during play and uses authoritative award amounts after a hand ends, excluding winners until the staged reveal completes. Each displayed pot has a separate capped decorative chip pile and exact amount; award flights originate from that pile rather than the aggregate total label. The total pot label remains gross committed chips. Side-pot contribution tiers sharing identical eligible seats are merged before allocating odd chips, preventing folded contribution levels from artificially multiplying odd-chip awards. Historical saved settlements are shown as recorded. Pot markers are accessible toggle buttons; their selection highlights eligible seats from the public contribution ledger and resets on a new hand state, without revealing hidden cards.

PracticeTable now displays settlement awards, final stacks, winning categories and selectable winning combinations (exactly two hole and three board cards). Multiple pot winners can be selected individually. Uncontested wins do not expose opponent cards or evaluate a winning combination. HandReview and CounterfactualBranch reuse the graphical table, with previous/next hero checkpoint navigation. Latest actions and pot changes pulse, newly dealt board cards animate, and the discussed opponent is outlined during hero decisions. Reduced-motion preferences disable these animations. Chip travel, separate all-in runout frames and detailed coach-driven card highlights remain pending.


## Continuous practice and usability (M16.6–M16.7)

Continuous practice sessions carry settled stacks forward, rotate the dealer clockwise among surviving seats, and post blinds via beginHand. Busted opponents rebuy for a configurable amount (default 200) or leave when set to zero; hero bust or fewer than two seats stops continuation. Rebuys are tracked as added chips. Next hand is explicit to allow review; previous review is cleared on dealing. New session resets from table setup. Session state is in memory only. Responsive seat wrapping, larger touch targets, visible keyboard focus, accessible seat/card labels and min/mid sizing shortcuts improve usability. Browser/device validation remains pending.


## Session persistence and visual feedback (M16.8)

Local session snapshots store the active hand, RNG cursor, settings, checkpoints and up to 50 earlier completed hands. Reload resumes paused with the same random stream. Dashboard reports retained-hand net chips per seat excluding rebuys; archived hands support graphical review. Local storage is not encrypted and includes simulated private cards; storage failures are reported. Presentation adds seat-local chip motion, optional hero made-hand highlights, and staged terminal board reveal for multi-card jumps. The engine still settles atomically; outer settlement controls and history are not delayed, so the reveal is cosmetic rather than a synchronized runout state machine. Exact chip trajectories and draw-specific coaching highlights remain pending.


## Graphical integration and session analytics (M16.9)

Practice now animates chips from acting seat toward the pot using measured element positions. Multi-street terminal reveals delay next-hand, settlement and review controls until the table finishes its presentation; the engine still settles atomically. Optional straight/flush draw highlighting uses public hero cards and board only; completions are not guaranteed winning outs. Session analytics show retained-hand cumulative net chips, VPIP, PFR, postflop aggression factor and positional net results. Physical-device and browser validation remain outstanding.


## Think-first coaching and usability (M11.1/M16.6)

Optional Think first mode hides decision-coach calculations and interpretation prompts until the learner commits a legal candidate action and nonempty reasoning. The prediction is separate from the actual played action; learners can revise after feedback. Prediction state resets at each decision and is not persisted or graded. Source-level usability review added narrow-screen card sizing, wrapping, touch behavior, accessible quiz controls and an animation API fallback. Draw analysis is memoized for stable scenario inputs. Live browser and device validation remains outstanding.


## Pot-aware coaching and learning journal

On-demand pot-aware call EV samples public-information completions, optionally weights them by observed bot action likelihood, matches current outstanding wagers for other live seats within stack limits, returns uncalled chips and settles each eligible pot with existing exact payout rules. It reports net chips relative to folding, approximate sampling margin and ESS; future action is not modeled. Think-first predictions and reasoning now save to a separate local journal (last 200); review is ungraded and does not yet link to checkpoint recommendations. Storage is local and journal write failures do not interrupt play.


## Context-aware opponent policy (M7.3–M7.9)

Live bots now use dealer-relative position, number of live opponents, current street, call price and effective-stack-to-pot ratio in their shared stochastic action policy. Own-hand strength includes single-suit preflop structure and inexpensive direct straight/flush draw proxies, with extra weight for ace-high flush draws. These are heuristic features, not equity or calibrated bluff frequencies. Public strategic context is stored with action observations; older observations retain legacy thresholds and strength. Posterior likelihood and response simulations use the corresponding policy. Aggressive sizing remains uniform over legal amounts. No opponent private cards or future board enter the policy.


## M17 statistical foundation

Added retained-hand per-seat HUD statistics with position filters and explicit numerator/denominator counts, plus editable VPIP/PFR/3-bet/flop c-bet/fold-to-flop-c-bet targets. Targets are stored but not yet calibrated or used to drive play. RFI/3-bet opportunity measurement is preliminary and bot-only; see design/POKER-STATISTICS.md for definitions, references and outstanding metrics.


## Initial calibration and continuation HUD

Initial calibration fits two legacy weights to VPIP/PFR using 25 candidates and 100 seeded hands each, then evaluates 200 independent holdout hands. All seats play the actual bot policy with rotating dealers and reset stacks; applying the fitted weights is explicit. Other targets are not fitted. Runs are synchronous after a short UI yield and may block on large tables. HUD now tracks continuation opportunities and first responses on flop/turn/river, excluding intervening raises and ending continuation after a raise; historical human check legality is inferred. Seat HUD uses prior completed retained hands, shows opportunity counts and configured goals. Definitions follow PokerTracker statistical reference (https://www.pokertracker.com/guides/PT3/general/statistical-reference-guide), with the stated conservative continuation convention. No claim of calibrated real-world population behavior.


## Contextual fitting and background calibration

Calibration now fits five context weights against VPIP/PFR/3-bet/flop c-bet/fold-to-flop-c-bet using seeded coordinate search with opportunity penalties and independent holdout. Preflop raised-pot proxy uses current wager above big blind; flop weights apply to all flop decisions, not exclusively c-bets. Targets are approximate and coupled. Worker supports cancellation, progress and 100–5000 hands per candidate, with approximate Wilson intervals (not adjusted for within-hand dependence). Live sizing mixes 25% uniform exploration and 75% min/mid/max buckets weighted by hand strength and aggression; observed size likelihood is included in posterior inference when recorded, legacy observations remain action-only. Response EV uses the same action thresholds and stops at reraises. Exact initiative and texture-specific sizing remain pending. Seed replay across policy versions is not guaranteed.


## Dynamic sizing and posterior coaching

Live practice now has a one-chip-step slider bounded by current legal additional-chip minimum and maximum, synchronized with numeric input and size presets. Pot/max selects rather than immediately commits. The adjacent coach automatically recomputes public posterior range buckets and sequential response estimates for min/mid/max and selected legal size using a debounced cancellable worker. Range bars show preflop heuristic strength or postflop made-hand categories, plus overlapping direct flush-draw frequency; they do not identify bluff intent or straight draws. Effective sample sizes are shown. No private opponent cards enter the worker. Estimates retain the immediate-showdown/fold-to-reraise assumptions; browser validation pending.


## Unified action comparison and richer range features

Unified response simulation now includes check or call alongside legal aggressive sizes, using shared posterior proposals and common random numbers. Fold baseline is zero when facing a wager. Every candidate assumes hero folds to any subsequent opponent aggression in the current round and otherwise runs directly to showdown with side-pot settlement; no future betting. Approximate weighted sampling margins are displayed, not solver guarantees. Posterior range bars now include theoretical board nuts, direct straight completions, wraps (>8 available completion cards), ace-high flush draw proxy and conservative missed-turn-draw river proxy (river category below straight). Draws overlap categories; ace-high does not guarantee nut outs. Conditioning toggle provides comparison against uniform holdings. No browser validation yet.


## Table-first interface refinement

Live practice follows a table-first, progressive-disclosure design. Session settings, seeds, model assumptions, range diagnostics, response breakdowns, sensitivity and settlement details are collapsed by default; current action, legal controls, equity, modeled EV and material warnings remain visible. Removed generic instructional copy and restricted opponent prompts to the current street on the player's turn. This is a source-level UI cleanup; live browser/device review remains outstanding.


## Action-control coaching and table polish

Live betting buttons show modeled EV and approximate sampling margins for the current decision and selected size. A candidate is outlined only if its interval separates from every evaluated alternative and all effective sample counts are at least 200; this conservative heuristic is not a statistical proof. Estimates are keyed to decision and size, hidden in manual and think-first modes, and never execute actions. Table styling now uses a deeper felt, compact dark seats, chip markers for street contributions, stronger active-seat emphasis and compact action controls. Source-level changes only; device/browser review pending.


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


M16.6: hero seat now has an independent bottom anchor; community cards have a separate central anchor. Narrow layouts place opponents, board, then hero, based on actual table width. Browser verification pending.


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
