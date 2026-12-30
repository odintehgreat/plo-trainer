# Changelog — PLOmetry

Record delivered changes here, newest first. Distinguish implemented behavior from proposed work and note validation limitations.

## 2026-12-29 — M19.1 — Verifiable player-profile development

- Pivoted the ongoing roadmap toward backend archetype credibility, street-specific contracts, legal opportunity measurement, independent validation and opponent-aware coaching.
- Unified simulated/manual/imported HUD on a replay-validated v2 ledger; added steal/defense, limp/cold call, 4-bet and raise-tier responses, c-bet responses and advanced postflop action statistics, AFq/AF distinction, position and context breakdowns. Invalid practice archives are disclosed and excluded; league audits fail closed.
- Added reproducible all-style profile audit across 33,600 seat-balanced replays, matched legal spot tests and a Coach fold-equity contrast regression; expose audit counts through the existing league details and JSON export. No default profile/policy weights changed: later-street c-bet and several multiway defense samples are too thin, and the next phase will tune based on evidence rather than guesswork. See [baseline](audits/2026-12-29-profile-baseline.md).

## 2026-12-29 — M18.4/M18.5 — Chronological empirical fits and case-study journal

- Preserved unambiguous source timestamps; added version 2 normalized restores with exact public ledger validation, namespace-scoped pseudonyms, deduplication/conflict detection, legacy local migration and timestamp recovery on matching reimport. No original names, raw hand histories or salt in exports.
- Added a worker-based earlier/later predictive evaluation: uniform, frozen/current preset, pooled and individual action distributions and conditional flexible sizing; log loss, Brier, top-choice accuracy, size MAE, contextual breakdowns, exact support and JSON export. Earlier-history immediate opponent-response evidence in imported review is explicit, hypothetical and separate from Coach EV. Eligible training-only profile seeds are opt-in. No changes to default private-hand-aware policies.
- Added a case-study journal for 53 hands/192 checkpoints: record action, hypothetical style, optional confidence, review flag and whether guidance was revealed, summarize per concept, retry exact spots with contrasting styles, persist last 500 and export or clear. No outcome-based grade. Lazy-load hand-history workspace.
- Synthetic 600-hand engineering benchmark (420 training / 180 holdout; 1,333 choice-bearing holdout decisions) showed individual fit log loss 0.642 vs 0.680 for preset references, but similar size error and lower top-choice accuracy. No authorized real sample yet. 214 local unit tests passed; previous regression 52631701670 and practice layout 52631701634 passed. New CI pending. See [empirical-fit audit](audits/2026-12-29-empirical-fit.md).

## 2026-12-29 — M18.3/M18.5 — Opponent league and source-linked case collection

- Added seeded cross-play for seven styles and frozen reference presets, duplicate seat-balanced deals, clustered sampling uncertainty, paired BB/100, optional accounting-only rake, opportunity counts and position/starting-hand/result splits. Browser worker supports 2–10 seats, variable depths, mixed fields, cancellation and JSON export. Tight-passive two-seat settings improve all eight preselected held-out comparisons (mean +14.8 BB/100) but still lose against several styles; retain old multiway, passive and loose-passive presets after their trial changes underperformed. See [benchmark audit](audits/2026-12-29-opponent-league.md).
- Expanded the forum studies from one to 53 distinct linked published hands (192 action-time decisions, ten concepts). Study earlier decisions, choose legal actions, change hypothetical opponent style, optionally reveal Coach, actual choice and documented result. No fabricated missing actions, future-board leakage or population calibration from curated examples. See [source inventory](design/FORUM-CASE-LIBRARY.md).

## Real hand-history lab and learning roadmap (M18)

- Introduced local validated PokerStars four-card cash hand-history import, pseudonymized records and JSON export, duplicate detection, and observed player/table-size metrics with opportunity and context breakdowns. Tentative 5–6 seat profile seeds are opt-in; unsupported histories are rejected.
- Added action-time coaching of imported hero decisions and one factual Two Plus Two river-raise study with source and hypothetical styles. Real future cards, opponent cards and outcomes do not enter Coach; incomplete forum examples do not enter frequency estimates. No full real-player data corpus included, and normalized JSON restoration is pending.
- M18 roadmap prioritizes return-aware cross-play and empirical holdout calibration over merely matching aggregate action frequencies. See [regular-player audit](audits/2026-12-29-regular-player-policy.md).

## 2026-12-29 — M17.4/M17.6 — Research-guided regular archetypes and table-aware Coach

- Added V1 regular-player policy: credible value and draws, selective blockers/pressure, public initiative, eligible price, SPR, field size and configured aggressive/sticky/tight funded opponents. Tight and passive styles keep meaningful defense/value distinctions; LAG pressure is selective and larger-size biased. New default presets have contextual weights. Old action-time likelihood records remain compatible; existing custom overrides without an archetype remain legacy until a preset is chosen.
- Coach uses supported joint reraises to discourage marginal late-position opens into multiple aggressive seats, preserving clear EV and premium hands. Added heads-up semi-bluff and sticky-opponent pot-control reasons. Presets expose their intended game plan and potential weaknesses.
- Added seeded, two-/six-seat [regular-player audit](audits/2026-12-29-regular-player-policy.md) across seven archetypes with action opportunities and net BB/100 ± SE; simulation-only, no rake. Passive HU underperformance and sparse later-street opportunities are explicit follow-ups. Calibration reports now include holdout simulated chip return.
- Fixed the ambiguous previous Auto-Deal browser test locator (both layouts had reached the recorded fold comparison but selected both the header and data cell). Current visual verification pending.

## 2026-12-29 — M17.7 — Complete postflop response rounds

- Every postflop candidate now samples the first opposing aggression at a legal size and completes that street; Hero uses a fixed own-card made-hand, draw, eligible-price and stack policy to fold/call/reraise. The public first-response forecast still stops at first aggression, and the existing optional future-street simulation starts only after the round closes. Settlement and paired comparisons use actual final contributions, including side pots and refunds.
- New tests cover legal nutted reraises, weak folds, affordably priced draws, and a seeded river royal-flush simulation that never forfeits chips to a raise. This is a heuristic, not an equilibrium or exact draw-equity estimate.

## 2026-12-28 — M17.5/M17.8/M17.9, M12.2 — Response calibration, preflop drills and Auto-Deal

- Record exact action/size response forecasts with proposal and ESS support at the live hero decision; preserve optional snapshots in archived checkpoints. First actual response per eligible opponent is scored only in the original same-street first-aggression window. New per-decision comparison and grouped dashboard report show missing decisions, reach, expected and observed counts, five reliability bins and separate reach/action Brier errors. No hindsight feeds the Coach.
- Added ten legal preflop drills covering all six classes, position, stack and wager tiers, with immediate action-specific plain-English teaching, including a blind-steal contrast; no change to real session history or stacks. Lessons are heuristic, not solver grades.
- Added opt-in Auto-Deal in the practice toolbar: wait two full seconds after settled winner/awards, then rotate to the next hand. Toggle-off, pause, current review, document/workspace visibility, manual deal and bust conditions suspend/cancel it. Persist preference in legacy-compatible saves, retain paused bot-session restoration, and avoid starting hidden review workers.
- Added statistical, drill, Auto-Deal eligibility and save compatibility unit tests plus Chromium/WebKit integration fixtures for exact prediction persistence, first winner dwell, cancellation and drill isolation. Prior regression 52474065798 and Chromium layout passed; prior WebKit layout 52474065701 failed with a browser internal error during reload. Persistence fixture now closes/reopens within the same storage context; new browser CI is required to confirm. Local build and lint (existing warnings) passed; 189 tests passed.

## 2026-12-28 — M17.3/M17.4/M17.6/M17.7 — Contextual preflop strategy, sizing calibration and villain coaching

- Added V2 preflop holding classes, exact public wager-increase tier, position, price, player count, effective starting stack and wider single-open heads-up blind defense. Live, sampled response and posterior policies use the same class assessment without persisting private card features; V1 and unversioned likelihoods remain compatible. Every preflop response path now models legal further aggression and a fixed Hero class continuation. Explicit close-comparison strategy tie-break favors raising strong coordinated holdings in position and keeping the pot small with low pairs; decisive comparisons and the existing premium-AA prior remain distinguishable.
- Fit five action goals and optional per-street mean legal-range sizing targets in a worker. Sparse-target weighting, separate preflop/flop objectives, independent per-hand training seeds and independent doubled holdout. New report includes action/size goals and achieved counts/intervals, three size buckets, preflop class/position/raise tier/stack/crowd, river made rank/price/crowd splits and JSON export before explicit apply. Street biases are stored and replayed with historical policy; sizing sensitivity includes every preflop class.
- Coach can name a supported villain for a blind steal, frequent value calls, observed joint isolation paths, or likely reraises against a larger hypothetical wager. First-response ESS and reach gate every claim; same-policy comparable raise-tier/position history can corroborate. Insufficient evidence preserves the short hand-specific reason.
- Seeded 500-hand/candidate benchmark with 1,000 holdout hands per table size: fitted PFR 22.6% HU and 20.9% six seats (goal 20%); mean preflop legal-range sizing 61.1% at both (goal 60%). Prior/fitted action and sizing counts, remaining sparse postflop errors and limitations in [contextual calibration audit](audits/2026-12-28-contextual-calibration.md). All seven premium-AA modeled pot-raise comparisons still lead calls; fixed 600-proposal fixture favors strong raises and low-pair pot control across three profiles.
- Prior regression 52471898991 and Chromium/WebKit layout 52471898938 passed. Local build, lint (existing warnings), 181 tests passed, including seven new class, version/sizing, holdout, villain and seeded Coach regressions. Added cross-browser calibrate/export/apply fixture. Current browser CI and deployment not yet independently verified.

## 2026-12-28 — M16.4/M11.4 — Plain-English preflop coaching

- Replaced generic preflop action reasons with one or two sentences about the specific four cards: coordinated straight/flush potential, high pairs and useful side cards, low pairs and set potential, disconnected cards or duplicate ranks. Value raising and position, pressure, keeping the pot small, free flops, expensive calls and capped/all-in decisions receive distinct explanations. No change to numeric estimates, selection policy, villain behavior or postflop coaching.
- Added four regression tests covering reasons, actual action preservation, heads-up postflop position, caps, all actions and concise phrasing. Strengthened the premium browser fixture to assert top-set/nut-flush reasoning. Local production build, lint (existing warnings) and 174 tests passed. Previous regression 52470832271 and layout 52470832311 both passed; current CI/deployment pending.

## 2026-12-28 — M17.4/M17.7/M16.4 — Premium preflop aces

- Corrected the automatic loss of Hero's wager at the first further opponent aggression for double-suited aces preflop. Legal continuation samples reraises and sizes and plays out the round, using a fixed premium-hand value raising/calling policy; future-street rollouts remain optional. First-pass prediction bars still stop at the first further aggression.
- All normal bot archetypes now strongly favor raising/reraising double-suited aces, particularly on the button heads-up. Zero configured aggression remains respected. Versioned observations store public context only; legacy preflop likelihoods retain their original interpretation.
- Coach uses an explicit premium-hand strategy preference with legal cap and deep multiway exception, defaults to pot when sizes are unresolved, and discloses any model disagreement or low samples. Action highlight and feedback follow the same preference; preflop sizing sensitivity works with future streets disabled.
- Seeded audit (`npm run benchmark:preflop -- 600`): heads-up BTN As Ah Js Th, all seven opponent archetypes rank pot raise above call; prior aggressive/loose-aggressive models had preferred calling. Compare [audit](audits/2026-12-28-premium-preflop.md). This is a narrow heuristic, not calibrated starting-hand ranges or optimal play.
- Prior regression 52464883905 and Chromium/WebKit layout 52464883952 passed. Local build, lint (existing warnings), 170 tests including eight new regressions passed. Added cross-browser saved-session checks for button, BB, three-bet, multiway and capped call; local browser unavailable, so live-interface CI/deployment verification pending.

## 2026-12-28 — M17.4/M11.4 — River showdown-aware opponent decisions

- Fixed high-card and shared-board-only river overcalling: the prior generic scalar fold formula left large call intervals after draws were already disabled. New river-only policy evaluates legal PLO made ranks, board threats, cheap bluff catches, eligible committed-pot price, multiple opponents and style. Recognized nuts never fold; occasional cheap heads-up weak calls and blocker bluffs remain. Earlier streets and the conditional sizing mixture are unchanged.
- Live, calibration, posterior likelihood, response and future opponent simulations share the versioned policy. Old observations retain their original likelihood; legacy river decisions no longer count as comparable current-policy history. No private features persisted. Coach continues to describe aggressive plays with board nuts as value seeking rather than pure fold pressure.
- Seeded audit (`npm run benchmark:river -- 5000`): matched old/new probabilities across 10,000 complete simulated hands, 145 meaningful-price board-only/high-card opportunities with zero actual new calls, and 62 recognized-nut opportunities all continued. Legacy/new projected call averages for meaningful weak hands: heads-up 65.69% → 0.33% (38 opportunities); six seats 52.62% → 0.18% (107). See the river audit for definitions, sources, actual counts and limitations; no empirical human calibration.
- Previous regression 52462508423 and Chromium/WebKit layout 52462508343 passed. Local build, lint (existing warnings), 162 tests and targeted Chromium smoke at 390/1920px passed: deterministic formerly loose river call now folds, hidden cards remain private, and nuts value recommendation/set-size retained. Added cross-browser fixture. Latest full CI and deployment pending.

## 2026-12-28 — M17.6/M11.4 — Opponent-specific coaching and focused tendency profiles

- Coach now names an opponent when adequately sampled model responses support checking for a possible free card, seeking value from calls, or pressure through folds. Previous completed same-policy, same-street, heads-up/multiway first-opportunity counts may corroborate the prediction when sufficiently supported. Sparse history and mixed/changed policy evidence do not drive advice.
- The response model tracks sampled direct draws that fold and currently weaker made hands that call using conditional subset ESS and material joint path shares. This uses only current public board and sampled hidden holdings, does not introduce new random draws or alter fixed-count EV, and never claims actual cards, winning outs, or guaranteed behavior. General poker reasons remain when evidence is weak. Added classification may reduce proposals within the fixed time budget; latency is not yet benchmarked.
- Inside the optional selected-action predictions, open the focused villain's tendency profile (automatically offered heads-up) for configured policy/targets/sizing, pooled retained VPIP/PFR/c-bet and sizing counts, comparable opportunity counts, and modeled holding evidence. Whole-table EV and recommendation do not depend on focus or historical dashboard statistics. No archive migration.
- Previous regression 52460538616 and both Chromium/WebKit layout jobs in 52460538659 passed. Local build, lint (existing warnings), 155 tests and focused Chromium smoke at 390/1920px passed for multiway capped calls, heads-up nuts value bets, optional profiles, focus, unchanged recommendation and hidden-card privacy. Added focused-profile assertions to the cross-browser regression. Latest full CI and deployment pending.

## 2026-12-28 — M16.4/M11.2/M11.4/M17.6 — Poker-first coaching

- The default coach gives one modeled action with a short poker reason: value, pressure, draw potential, pot control or showdown. An uncertain lead is explicitly tentative; severely undersampled or invalid estimates withhold advice. Reasons use only hero cards, public situation and simulated outcomes, including sufficiently sampled heads-up calls/checks; they do not prove actual villain holdings or strategy optimality.
- Standard candidate wagers now include minimum, one-third, half, two-thirds and full pot/max plus the exact custom size; labels use poker-native fractions, all-ins and raise-to totals. Selecting the suggestion sets the size without wagering. Removed always-visible numerical action-button EV hints and moved the separate opponent prompt and all preserved numerical diagnostics into optional details. Focus automatically opens opponent predictions.
- Prior regression 52457284553 passed; Chromium layout 52457284435 reached aggression sensitivity and timed out on its header, WebKit timed out observing transient chip collection. Added explicit column-header scope/text assertion and a pre-action collection insertion observer. Added recommendation and non-committing size browser checks. Focused Chromium smoke passed at 390/1920px for the nuts call, details, focus and aggression sensitivity, plus a heads-up river nuts value-bet/set-size fixture at 390px. Local production build, lint (existing warnings) and 149 tests passed. Full latest cross-browser runs and deployment pending.

## 2026-12-28 — M17.2/M17.4/M17.6 — Persistent sizing profiles and opponent focus

- Added per-seat smaller/neutral/larger wager bias control, preserving fitted weights, target statistics, saved session overrides and historical profile evidence. Restored saved practice roster in table setup so multiway opponent editors survive reload.
- Added completed-hand observed sizing means in normalized legal-range units, by seat and street with position filters and separate fixed/unknown counts. New human/manual aggressive actions capture public legal bounds; existing bot observations supply their own. No change to legal action rules.
- Added synchronized keyboard-accessible seat and prediction-row focus, all-opponents reset and distinct seat highlight; per-seat response/range presentation only, with full-field EV, privacy and independent sensitivity unchanged.
- Regression run 52449884440 passed. Both browser jobs in 52449884564 reached the river sizing-option assertion, which used the generic disabled locator; switched to the native option property. Added focus/reload/privacy browser assertions and three unit tests. Local build, lint (existing warnings), 141 tests and focused 390px Chromium smoke (profile reload/multiway focus/unchanged EV/privacy/native disabled option) passed. Full latest CI/deployment pending.

## 2026-12-28 — M17.4/M17.6/M17.7 — Aggression and sizing sensitivity, predictive bars

- Matched opponent sensitivity now supports fold, aggression and future-street wager sizing, retaining historical evidence and current profiles. Shows predictive response changes and future aggression/size diagnostics alongside EV changes. Aggression modifies the existing size mixture indirectly; isolated sizing perturbations do not alter immediate response odds.
- Added selected-action response bars for each opponent with separate reach probability, conditional fold/call/check/bet-or-raise frequencies, unreached states and reach-specific low-ESS warnings. No private hands exposed or betting rules changed.
- Prior regression 52388441458 passed; both layout jobs in 52388441413 reached the clear-sensitivity assertion and read the result before it unmounted. Clear now hides results immediately; browser test waits for detachment. Added graphical response and aggression-mode assertions. Local build, lint (existing warnings) and 138 tests passed; latest browser/deployment validation pending.

## 2026-12-28 — M17.7/M17.8/M16.2 — Paired action confidence and raise-to sizing

- Main response EV now accumulates all candidate pair differences from the same weighted proposals, including virtual fold. Uses stable online moments and conservative simultaneous approximate normal margins. Highlighting requires separation from every evaluated alternative and sufficient ESS; learning feedback uses the same comparison rule. Ordinary individual EV margins remain visible, alongside expandable paired EV gaps.
- Sizing controls show additional chips and the conventional raise-to street total, including BB display; raw input and ledger remain additional chips. Corrected the explicit accessible name for the sensitivity opponent selector.
- Local production build, lint (existing warnings) and all 135 tests passed. Prior regression 52384659255 passed; both layout jobs in 52384659256 reached the sensitivity opponent selector and timed out. New paired-confidence and raise-to browser checks added, results and deployment pending.

## 2026-12-28 — M11.5/M17.7/M16.2 — Paired sensitivity and quick sizing

- On-demand opponent sensitivity now supports future streets or showdown-only, shares matched posterior proposals across one opponent's lower/current/higher fold-policy variants, and shows each candidate's EV, paired EV changes and fixed baseline top-two action gap with approximate sampling margins. Historical evidence remains fixed; not a forecast of real-world frequency changes or optimal strategy.
- Added minimum, one-third, half, two-thirds and pot/max shortcuts, selecting legal additional-chip amounts without placing a wager. Handles call-before-raise arithmetic, short all-ins and BB display.
- Added five unit tests covering paired weighting, policy bounds, seeded future-rollout comparison, legal pot fractions and stack caps. Local build, lint with existing warnings and 130 tests passed. Prior regression 52383656490 passed; Chromium layout passed but WebKit 52383656375 failed on a transient payout-node read. Changed the test to record actual insertion events before the call and added sizing/sensitivity browser coverage. New browser/deployment results pending.

## 2026-12-28 — M11.4/M17.6/M16.4 — Decision explanations and BB display

- Candidate-action comparisons now explain the modeled EV gap through additive outcome contributions and relevant opponent-response contrasts, with explicit uncertainty and side-pot context. This is a descriptive simulation breakdown, not proof of optimal play or a causal sensitivity analysis.
- Added a persistent chips/BB switch for the practice table and core coach, with raw chip sizing preserved; current effective SPR is displayed for funded opponents. Advanced panels and historical summaries may still use chips.
- Added four unit tests for comparison, uncertainty, unit conversion and SPR plus an EV decomposition invariant. Local build, lint (existing warnings) and all 125 tests passed. Previous regression 52381326128 and capped-call Chromium/WebKit run 52381326005 passed. Expanded BB browser checks and deployment verification pending.

## 2026-12-28 — M16.4/M2.7/M6.2 — Live eligible-pot coaching

- Replaced the whole-pot call/fold shortcut and on-demand side-pot calculation with an automatic public projection and cancellable background estimate. Shows actual call cost, eligible/ineligible projected chips, weighted break-even share, call/fold EV, approximate uncertainty, and expandable per-pot expected payouts. Uses exact settlement with sampled hidden hands; other live players are assumed to match outstanding bets and no further betting occurs. The future-action response model remains separate; manual mode displays the public projection and think-first still hides coaching until commitment.
- Pot piles are keyboard-accessible toggle buttons. A selected main/side pot outlines only its publicly eligible players; selection clears on hand-state changes.
- Capped river fixture: 5-chip call, 45 eligible chips, 30 ineligible, 11.1% break-even share, known nuts +40 chip EV; tests also cover actual short-blind price, weighted payout invariants and private-card rejection. Prior regression 52379971723 and both-browser multiway visual run 52379971746 passed. Local build and 121 tests passed; lint succeeded with existing warnings. New capped-call and selectable-pot browser checks/deployment pending.

## 2026-12-28 — M16.5/M16.6/M5.7 — Multiway pot piles and settlement validation

- Added graphical main/side-pot piles for swept chips, exact amounts and separate award origins. Total pot continues to include current-street wagers without drawing them twice. Winners remain unavailable until staged reveals, and paid piles clear.
- Added deterministic legal five-seat all-in fixture: 20/18/10 chip pots pay three different players, four unmatched chips return, and the folded opponent stays hidden. Verified nine distinct tiers at ten seats. Fixed an odd-chip defect by merging adjacent contribution tiers with identical eligibility (folded contribution levels are not independent side pots); a tied 14-chip pot now splits 7/7 rather than 8/6.
- Both browser engines passed prior responsive grid run 52378766229 and regression run 52378766102 passed. New browser fixture resumes a real saved checkpoint and checks animated/reduced-motion pot payout, exact stacks, privacy, and geometry at 390/1920px. Local 117 tests and production build passed; lint passed with existing warnings. New browser and deployment confirmation pending.

## 2026-12-28 — M16.6/M16.3 — Responsive seat grid and chip collection

- Prior visual run 52377694744 failed in both Chromium and WebKit for 1920px layouts with 5, 7 and 8 seats due to wager overlap; the other matrix cases did not report failures. Replaced absolute elliptical placement with reserved clockwise grid cells for wider containers, scaled cards, and adjacent reserved wager rows on compact tables. The hero stays bottom-center; the dealer is indicated on the seat.
- Added 340ms end-of-round wager collection flights, using ledger deltas to include the final contribution and exclude refunded excess. No changes to betting or settlement arithmetic. Instant playback, reduced motion and nonconsecutive action histories skip the flights; the payout sequence pauses before starting award flights.
- Added unit fixtures for 2–10-seat layout allocation, final calls, refunds, instant/history jumps and award timing. Browser tests now check felt bounds, reduced-motion clearing and actual animated collection. Local production build and 113 tests passed; lint exited successfully with existing warnings. Prior regression CI 52377694754 passed; new visual checks and deployment not yet independently verified.

## 2026-12-28 — M16.3/M16.6 — Felt-level wager chips

- Replaced seat-contained mobile wagers and single-token desktop markers with a single visible felt-level pile for each current-street contribution. Hero’s piles sit between hero and board; opponents’ piles sit inward on wide tables and below their boxes on compact tables. Chip count scales approximately by big blinds, capped at 12; the exact amount remains visible. Final stack, pot, award and betting calculation semantics are unchanged.
- Added a wager sizing unit test and expanded the two-browser matrix to check wager geometry, exact blind values, growth after a legal raise and street-transition clearing. Fixed the nested setup-summary selector. Local build and 109 tests passed; lint exited successfully with existing warnings. Browser results and live deployment not independently verified.

## 2026-12-28 — M8.4/M8.7 and M11.6

- Added action-time board, legal context and profile likelihoods shared with simulated bot policy; the coach now conditions actual candidate four-card deals on recorded actions (including folded seats), with uniform comparison and effective sample-size warnings.
- Added independent retrospective counterfactual branches from hero checkpoints: different first action or size, fresh future cards and bot moves, separate history and settlement, reset without changing the original result.
- Local validation: 78 automated tests passed, production build passed, lint exited successfully with existing hook-dependency/state warnings. Browser smoke test was blocked by a missing Chromium executable; deployment not independently verified. Importance-sampling uncertainty, real-player calibration, complete replay and action-response EV remain ongoing.

## 2026-12-28 — Initial M8.4–M8.6 and M10.6/M10.7/M11.8

- Recorded action-time public boards and added sequential texture-aware narrative support for value, draws and bluffs.
- Added hero decision checkpoints and post-hand review with historical coaching. Added narrative regression fixture. Previous two CI runs passed; latest CI pending. Full combination-level inference and full replay remain unfinished.

## 2026-12-28 — M6.9/M6.10 and M7.10/M7.11

- Added multiway fold/call subset EV, sizing comparison and editable caller-count equity assumptions.
- Added per-seat custom opponent profiles, mixed tables and inference integration. Added regression fixtures; prior two CI runs passed, new CI pending. Side-pot and correlated-response modeling remain unfinished.

## 2026-12-28 — M6.3–M6.5 and initial M8.1–M8.3

- Added heads-up aggression EV sensitivity and bluff thresholds, plus optional archetype/action/size-weighted ranges and visible assumptions.
- Added mathematical and range validation fixtures. Prior latest CI passed after a failed intermediate run; new CI pending. Multiway response modeling and calibrated inference remain unfinished.

## 2026-12-28 — M6.2/M11.2 initial decision coach and M7.1/M7.2 archetypes

- Added sanitized live equity, call/fold EV, sampling-aware guidance and explicit side-pot/future-action limitations.
- Added hand-aware bot archetypes and private-information isolation fixtures. Previous two CI runs passed; new CI pending.

## 2026-12-28 — M10.1–M10.4, M6.1 and M11.7 playable coaching prototype

- Added hero-only play, three stochastic bot styles, hidden cards, action history, immediate pot odds and opponent-action prompts.
- Added seeded multiway completion fixtures. Bots are public-state heuristics, not strategic models; pot odds assume whole-pot eligibility. Previous two CI runs passed; new CI pending.

## 2026-12-28 — M5.7 and initial M10.1 playable hand

- Added main/side-pot settlement, split payouts and odd-chip allocation; added independent manual hand with synchronized streets and automatic showdown.
- Added regression fixtures. All cards visible and all seats manually controlled; CI pending.

## 2026-12-28 — M5.6/M5.8 ordered betting

- Added ordered action progression, short-all-in reopening rules, uncalled returns and round completion controls.
- Added heads-up and multiway fixtures. Previous two CI runs succeeded; new CI pending. Board synchronization and settlement remain pending.

## 2026-12-28 — M5.4/M5.5 legal actions and pot-limit sizing

- Added seat-local action validation, minimum and maximum aggression sizes, fold state and practice controls.
- Prioritized playable coaching vertical slice in ROADMAP and AGENTS. Full round control and settlement remain pending; new CI pending.

## 2026-12-28 — M5.2/M5.3 contributions and streets

- Added automatic blind posting, chip-conserving manual betting ledger and street progression, with regression fixtures.
- Clarified playable coaching as the product priority in AGENTS and ROADMAP. Prior three CI runs succeeded; new CI pending. Ledger is not yet synchronized with board or saved scenarios.

## 2026-12-28 — M4.11 range library and M5.1 stacks

- Added reusable local range library, validated standalone JSON import/export, configurable blinds and starting stacks, and pairwise effective stacks.
- Added portability and validation fixtures. Betting contributions and pot accounting remain future work; CI pending.

## 2026-12-28 — M4.5/M4.6 positional and action ranges

- Added five positional groups and three editable action templates, current-seat mapping, preview and explicit apply controls.
- Verified the preceding five GitHub Actions runs succeeded. New regression fixtures added; latest CI pending.

## 2026-12-28 — M4.9/M4.10 multiway ranges and visualization

- Added uniform-range fast path, shared candidate enumeration and restrictive-first collision checks, with ten-seat and incompatible-range regression fixtures.
- Added interactive weighted composition charts. Charts are seat-local, not joint conditional distributions. Previous CI passed; new CI pending.

## 2026-12-28 — M4.7/M4.8 range equity

- Connected seat ranges to the equity worker and cache key, using collision-conditioned weighted Monte Carlo and uniform completion of unconstrained cards.
- Added explicit empty/conflicting range errors and regression fixtures. Other intelligence tools remain card-only; previous CI passed, new CI pending.

## 2026-12-28 — M4.2 range builder and M4.4 coverage

- Added independent seat range rules, scenario save/import/export validation, reset controls and conditional coverage percentages with weight summaries.
- Equity integration remains pending. Previous CI passed; new regression fixtures and CI pending.

## 2026-12-28 — M4.1 weighted ranges and M4.3 filters

- Added weighted unordered four-card enumeration, class filters, fixed-card and blocker constraints, cumulative sampling and background range preview.
- Preview is not yet integrated into equity or saved scenarios. Added regression fixtures; previous CI passed, new CI pending.

## 2026-12-28 — M3.11 starting-hand structure and analysis organization

- Added descriptive preflop features and regression fixtures, completing the initial M3 milestone.
- Moved equity directly below the table and organized deeper analyses into collapsible sections. Previous CI passed; new CI and browser layout validation pending.

## 2026-12-28 — M3.7 blockers and M3.9 vulnerability

- Added nut-combination removal counts and exact river vulnerability against fully known opponents, with regression fixtures.
- Fixed the previous CI TypeScript narrowing error in runout classification; previous tests passed but build failed. New CI pending.

## 2026-12-28 — M3.6 clean/dirty outs and M3.10 runout matrix

- Added next-card outcome classification, conservative unknown-opponent bounds, draw outcome counts and an interactive matrix with deal action.
- Corrected the M3.5 failing backdoor flush fixture: 44 ordinary flush pairs plus one straight-flush pair, not 45 ordinary flushes. New CI pending.

## 2026-12-28 — M3.5 redraws/backdoors and background analysis

- Added next-card rank improvements and exact unordered runner-runner category counts.
- Moved expensive board bounds and draw analysis into a cancellable background worker; added regression fixtures. CI and browser performance validation pending.

## 2026-12-28 — M3.4 nut draws and probabilities

- Added theoretical next-street nut completion subsets and uniform next-card probabilities, with selectable picker highlights.
- Added regression fixtures for paired-board and lower flush completions, and corrected hover/click selection conflict. Previous M3.3 CI passed; new validation pending.

## 2026-12-28 — M3.3 draws and interactive highlights

- Added legal next-card straight/flush completion enumeration and wrap labels, excluding known and dead cards.
- Added selected-seat draw descriptions and interactive contributing-card and picker highlights, plus regression fixtures.
- Previous M3.2/M3.8 CI passed; new CI and browser verification pending.

## 2026-12-28 — M3.2 nuts and M3.8 board texture

- Added theoretical board nuts and opponent-specific maximum made-hand bounds respecting known cards and dead cards.
- Added pairing, suit and straight-possibility texture labels and regression fixtures.
- Previous M3.1 CI passed; new CI and browser performance verification pending.

## 2026-12-28 — M3.1 made hands and educational presets

- Added independent legal five-card ranking, immediate made-hand categories and selected-seat card highlights.
- Added five editable educational presets and regression fixtures. CI and browser verification pending.

## 2026-12-28 — Card picker quality of life

- Default to four-color cards and a blank two-player scenario; retain the example preset.
- Fill rank rows vertically before starting a second picker column.
- Browser layout and CI validation pending.

## 2026-12-28 — M2.10 correctness fixtures and portable scenarios

- Added hand-derived PLO correctness cases, multiway splits, known river outs, dead-card exclusion and a seeded partial-information reference comparison.
- Added versioned JSON export/import for selected scenarios or the whole library, with validation and collision-safe merging.
- Previous M2.9 CI passed; new revision validation pending.

## 2026-12-28 — M2.9 calculation management and scenario library

- Added worker termination on cancellation or changed inputs, retry, measured partial/dead-card simulation progress and indeterminate native progress, plus a bounded 32-entry result cache.
- Added named local scenario snapshots with save, load, duplicate and delete; validates persisted cards and seat assignments.
- Added library regression fixture. CI and live deployment not yet verified.

## 2026-12-28 — PLOmetry rebrand

- Renamed the product from River Lab to PLOmetry across the application, metadata, package identity and documentation; replaced the starter favicon. Existing repository and Cloudflare deployment URLs remain unchanged.
- Branding-only revision; runtime validation pending CI.

## 2026-12-28 — M2.5 dead cards and M2.8 quality controls

- Added editable dead cards, deck capacity checks, and exclusion from manual and simulated dealing.
- Added 5k/30k/100k quality presets, worker calculation timing and conservative per-player sampling bounds. Dead-card scenarios currently use simulation.
- Added two regression fixtures. Previous M2.4 GitHub Actions run succeeded; this revision has not yet been executed or deployment verified.

## 2026-12-28 — M2.4 partial information and CI

- Added seeded uniform completion of partially known hands and remaining board cards, with shared deck exclusion and per-player showdown aggregation.
- Added regression fixtures and GitHub Actions workflow for Node 24 tests, lint and build. Local dependency installation unavailable; CI and production deployment not yet verified. Partial-hand requests use simulation rather than exact enumeration.

## 2026-12-28 — M1 multiway scenario foundation / M2 multiway equity

- Added configurable 2–10-player table with stable seat identities, hero/dealer assignments, clockwise positions, seat addition/removal/reordering, card editing, random hands, and street dealing.
- Fully known and fully unknown hands now calculate in the existing WASM worker; partial hands prompt completion or clearing. All players receive win, tie and equity shares. Removed decorative fixed pot/stack values until real betting state exists.
- Extracted a pure scenario model, table and equity components, and a worker hook that coalesces queued requests and ignores stale results.
- Added dependency-free Node test command with initial scenario and multiway equity regression fixtures.
- Build and lint passed; 9/9 automated tests passed. Chromium production-build smoke test covered desktop ten-player simulations and exact equity, seat changes, and mobile picker/card validation; no observed page errors. No real betting, opponent ranges, partial-hand equity or side pots yet.

## 2026-12-28 — Documentation foundation

- Established ROADMAP.md, AGENTS.md and CHANGELOG.md alongside the existing ARCHITECTURE.md.
- Existing baseline: React/TypeScript/Vite heads-up PLO equity sandbox with a WebAssembly evaluator running in a Web Worker.
- Documentation-only changes; application runtime and mathematical accuracy were not tested as part of this update.


## Posterior response estimates and seeded practice

Posterior response coaching samples collision-free hidden hands, weights them by observed bot actions when enabled, and evaluates minimum/midpoint/maximum legal wagers using sequential bot response probabilities. It stops on a reraise (hero folds), otherwise settles an immediate showdown including side pots. Per-seat frequencies are conditional on being reached. The original editable sensitivity model remains available. The on-demand estimate uses 600 proposals and a fixed analysis seed; low effective sample size is flagged. Practice hands accept an unsigned 32-bit seed, shared by dealing and bot decisions; identical configuration and hero actions reproduce the sequence. Alternative branches still use fresh randomness.


## Graphical practice table (M16.1–M16.2)

Live PracticeTable renders the actual ManualHand state with read-only card faces, concealed opponent cards, hero anchored below the board, wrapped seats, position/dealer, stacks, contributions, pot and active-seat highlighting. Practice controls now sit immediately below the table and reset sizing to the legal minimum after actions. The sandbox remains independent. Opponent actions still execute in batches; animation, full-width mode and graphical review remain future work.


## Paced practice workspace (M16.3–M16.4)

Practice is now the default full-width workspace, with a separate Equity sandbox tab. The live table and action controls sit beside the decision coach on wide screens and stack on smaller screens. Practice state stays mounted across tab switches. Bot playback uses one legal action per timer tick (slow/normal/fast), pause and manual step, or instant batches. Timers clean up on state changes; seeded randomness is consumed only when executing a move. Public action announcements and updated pot/contributions show each step. All-in runouts still advance atomically and chip travel is not animated. Sandbox analysis hooks remain mounted in the background.


## Graphical showdown and review (M16.5)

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
