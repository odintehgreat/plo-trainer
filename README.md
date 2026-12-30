# PLOmetry

Browser-based four-card PLO equity laboratory for 2–10 players. [Open the app](https://plo-trainer-a5o.pages.dev/).

**Auto-Deal** in the Practice toolbar automatically starts the next hand after the settled winner and all pot awards have been displayed for two seconds. It is off by default; enabling it also enables continuous play and resumes playback. Turn it off, pause, open the current decision review, or leave Practice to suspend the automatic deal. The manual **Deal next hand** button remains available; a busted hero or an empty table with rebuys off stops the session. Restored bot sessions still start paused until resumed.

**Preflop drills** is a separate workspace with ten curated legal decisions covering all six starting-hand classes, different positions, stack depths and open/raised/reraised pots. Choose an action or size, then get an immediate plain-English strategic lesson, including why a blind steal is different from a value raise. Drills do not alter your practice bankroll, deal, or history and are not solver grades.

**Prediction calibration** is in the completed-hand Session dashboard. If an exact Coach action/size prediction was ready before you acted, it is saved with that decision and displayed in **Review your decisions → Recorded predictions vs. actual responses**. Compare first same-street opposing actions through the first bet/raise, conditional fold/call/check/raise frequencies, reach, sample support, reliability bands and Brier errors grouped by street and starting table size. Unrecorded decisions are counted separately; the report never feeds future information back into the live Coach.

Modeled EV now plays out additional postflop bets and raises instead of assuming you fold to every raise. The continuation considers current made hands, draws, eligible price, stacks and number of opponents; it is an approximate strategic policy, not solved play. Opponent prediction bars still describe only the first-response window.

The new regular-style opponents play a contextual strategy instead of merely applying a flat aggressive/passive frequency. They consider made-hand credibility, draws, blockers, position, initiative, price, stack and funded opponents. Choose a named archetype under Individual opponents to see its intended game plan and possible weakness. The live coach can caution against marginal late-position raises into several likely reraisers, suggest a supported heads-up draw semi-bluff, or take a cheap card against a persistent caller. All remain experimental policies, not verified population models. Calibration reports include simulated holdout net BB/100 and sampling error; see the [research and regular-player audit](audits/2026-12-29-regular-player-policy.md).

**Hand histories** is a local empirical lab. Paste or select complete English PokerStars four-card PLO cash-game text histories (standard blinds, no antes/straddles). The importer validates the public betting ledger, payouts/rake and cards, rejects unsupported hands, deduplicates and stores pseudonymized action records only in this browser (up to 1,000 hands; raw text and original player names are not saved). Select a player/table-size group to inspect observed VPIP, PFR, RFI, 3-bet, flop c-bet and flop fold-to-c-bet, including opportunity counts and contextual splits. At 5–6 seats, sufficiently separated samples of at least 80 hands may seed an editable opponent preset for the matching practice table size; fit the simulated policy separately. Version 2 pseudonymized JSON export and restore validate the full public ledger and retain namespaced aliases and unambiguous ET/UTC timestamps. Legacy local data migrates; reimport original text in the same browser to recover dates. Backups omit the local salt, so separately salted raw imports cannot be linked or deduplicated across browsers. No real player corpus is bundled.

Open **Coach an imported decision** to study your known holding before a selected original action; later cards, opposing holdings and outcomes stay out of the Coach, and you choose hypothetical opponent styles. Reveal the actual choice afterward. Expand **Earlier-history opponent evidence** to estimate the immediate next real player’s response after a hypothetical legal action, using only hands strictly earlier than the target. The evidence is separate from model EV and only suggests a tendency when comparable player support is sufficient. **Study real forum hands** contains 53 distinct source-linked published hands and 192 action-time decisions, grouped by ten poker concepts. Choose the hand, street decision and hypothetical opponent style, make your choice, then reveal the original choice, optional Coach and reported result separately. Source reads are explicitly anecdotal; unavailable actions/outcomes remain unknown. These curated examples are teaching material, not a verified database of winning players or population frequency data. See the [case library and sources](design/FORUM-CASE-LIBRARY.md). Choose an action, optionally rate confidence and mark **Revisit this decision**, then **Record decision**. **My case-study journal** summarizes concepts, keeps up to 500 local attempts and offers exact-spot retries against different hypothetical opponent styles. This is self-directed practice, not a grade based on the poster’s choice or the winning hand.

**Empirical player fit and chronological holdout** (under Hand histories) trains simple public action and flexible-size predictors on earlier complete dated histories and evaluates later hands with no showdown leakage. Compare uniform, frozen/current synthetic policies, pooled and individual fits using log loss, Brier, accuracy and conditional size error, with breakdowns by street, position, price, initiative, seat count, crowd and player. Sparse personal contexts shrink toward the pool. Export the evaluation as JSON; it is not automatically applied to live bots. In Practice → Individual opponents, the earlier 70% training sample can seed eligible editable profiles; the all-hands option is explicitly descriptive. No authorized real dataset has been supplied yet; the [empirical-fit audit](audits/2026-12-29-empirical-fit.md) documents a synthetic test and limitations.

**Opponent league** (also under Hand histories) compares any of seven named current styles against their frozen baseline from commit `f5920fa`, with one opposing style, all styles or a mixed field. Configure 2–10 seats, effective stack, number of independent deals, seed and an optional example rake deduction. Identical deals rotate the focal player through each seat; the results show paired net BB/100 changes, approximate deal-clustered intervals, opportunity counts and return splits. Export the full report as JSON. The tight-passive two-seat preset now raises strong hands and defends more frequently without increasing its multiway aggression or softening river discipline. Other tested passive changes were not shipped because held-out performance declined. See [league audit](audits/2026-12-29-opponent-league.md).

**Profile behavior audit (M19)** uses the same replayed ledger for imported and practice HUDs, including VPIP, PFR, RFI, limps, cold calls, steals and defense, 3-/4-bets and responses, c-bets and responses on every street, check-raises, donk/probe/delayed continuation, AFq/AF, and conditional action frequencies. Under Hand histories → Opponent league, inspect HUD by position or action counts by street and decision context; export JSON for full current/frozen detail. Offline analysis may use the acting player's own known holding, never private opponent cards in live Coach. Run `npm run benchmark:profiles -- 1200` for a seven-style, two-/six-seat, two-seed JSONL audit; add `--summary` for explicit relative style contracts and insufficient-sample flags. See [archetype methodology](design/OPPONENT-ARCHETYPES.md) and [baseline results](audits/2026-12-29-profile-baseline.md). No real-player population targets are assumed.

In live practice, current-street wagers appear as chip piles on the felt in front of each player, toward the community cards (above hero and below opponents on compact layouts). Piles grow approximately with the wager in big blinds; the adjacent number is the exact committed amount. Remaining stacks stay inside player boxes. Wider tables allocate separate clockwise seat, wager and board cells; narrower tables wrap opponents while reserving a wager row, with hero always below the board. At the end of a betting round, paced playback gathers the chip piles into the central pot; instant and reduced-motion modes clear them without animation. The total pot number includes outstanding wagers, while the graphical main and side-pot piles show only swept chips. At showdown each individual pot shows its exact amount and winner(s), then clears its chips after the award. Select any pot pile to highlight the public list of players eligible to win it. While facing a wager, Detailed analysis shows the projected pot amount you can win, any inaccessible side pots, the break-even share, and sampled call EV versus folding. This showdown-only estimate assumes remaining live players match outstanding bets; it is distinct from the future-action response model.

In live practice the **Coach** gives one suggested poker action (for example, Bet ⅔ pot, Call or Check) with a brief reason in ordinary poker language: value, pressure, draw potential or pot control. When estimates are close or based on a small sample, the coach labels the suggestion tentative; it withholds a preference on severely undersampled results. **Set suggested size** adjusts the existing slider without betting. Open **Opponent predictions** or **Detailed analysis** for the numerical evidence, including pot odds, equity, SPR, EV, paired confidence, ranges and sensitivity. These are model estimates, not solver advice. When enough comparable prior decisions and simulated responses support it, Coach names the relevant opponent (for example, frequent checks or calls from currently weaker hands). In **Opponent predictions**, focus a player and expand **tendency profile** to see their configured style/size preference, observed VPIP/PFR and sizing counts, comparable street check/fold/call/raise history, and sampled holding evidence. Heads-up profiles appear automatically inside that disclosure. Prior observed behavior is separate from live predictions; a sparse history does not override the model. Use **Display amounts** to switch live stacks, wagers, pots and core coaching figures between chips and big blinds; exact sizing inputs remain in chips.

Preflop reasons use one or two plain-English sentences tied to the selected action and the actual starting hand: build the pot with coordinated cards that can make straights and flushes, raise strong pairs with useful side cards and position, call with two low pairs to look for a set without inflating the pot, or fold when the hand is not worth the price. The reason distinguishes postflop position and all-in/capped options. In close modeled decisions, Coach now favors raising coordinated strong hands in position and keeping the pot small with low pairs; decisive numerical comparisons still take precedence (except the existing explicitly labeled premium-aces rule). When response evidence is sufficient, Coach can name a likely blind folder, a value caller, an isolated caller, or a player likely to reraise a larger wager. It does not assume hidden cards or that all opponents behave identically.

With double-suited aces preflop, Coach strongly prefers raising for value, especially on the button heads-up. It defaults to pot when the model cannot distinguish legal raise sizes. If the model disagrees or has a small sample, the recommendation is labeled as preflop strategy rather than a proven EV winner. Opponents also strongly favor raising this premium hand (unless configured with zero aggression). Preflop response EV now plays out legal continuations for every class rather than automatically forfeiting Hero’s wager on a reraise. Villains distinguish premium aces, strong, playable, low-paired, speculative and weak holdings, with adjustments for position, price, effective stack, player count and raise tier. These are fitted synthetic-policy estimates and strategy priors, not solved ranges. See the [premium-preflop audit](audits/2026-12-28-premium-preflop.md).

River opponents now distinguish a real made hand from high card or a pair/trips supplied only by the board. They rarely call substantial wagers with nothing, consider the price and number of opponents, and can still occasionally catch cheap bluffs. Strong made hands and recognized nuts retain realistic continuation options. This is a revised heuristic, not a human-population or solver model. [River policy audit](audits/2026-12-28-river-policy.md) documents the cause, research, and seeded 10,000-hand comparison.

Open **Opponent sensitivity** in the live coach to compare the same legal candidate actions under lower/current/higher fold tendency, aggression or wager-size preference for one opponent. Wager-size sensitivity is available when future-street simulation can occur, or preflop when additional reraises can occur. The visible first-response prediction stops at the first opponent aggression; EV calculations now close the current round with a fixed legal fold/call/reraise strategy. The hypotheses are read-only and do not change the configured players. The comparison holds historical action evidence fixed and uses matched simulation proposals to show action EV, EV changes and the fixed top-two baseline action gap with approximate sampling margins. It can include future streets; refine or cancel the on-demand analysis. The quick sizing row selects minimum, one-third-pot, half-pot, two-thirds-pot or pot/max without placing a wager. Raises use the pot after calling plus the call amount, clamped to legal stack and raise limits.

Behind Detailed analysis, the live coach compares candidate EVs using shared simulated deals and conservative paired sampling margins; it highlights a modeled action only when its lead clears the margin against every evaluated alternative and effective samples are sufficient. Preflop strategy preferences are explicitly separate from that numerical ranking. Expand **Paired action confidence** for the individual gaps. These are approximate statistical comparisons under a heuristic model, not guarantees of optimal play. The sizing slider shows both additional chips and the conventional raise-to street total (also in BB mode); the action button uses the raise-to amount while the ledger still consumes only additional chips.

Open Opponent predictions to see compact, color-coded predicted fold/call/check/bet-or-raise bars beside the table for the selected legal wager (or passive action when no wager is legal). Reach probability is separate from the response distribution conditional on being reached; low effective reached samples and unreached opponents are labeled. These are model predictions, not measured opponent statistics.

Under **Settings → Individual opponents**, set five action-frequency goals and optional mean size goals for each street (0% minimum legal wager, 100% maximum legal wager). Fit on seeded simulated hands, inspect a separate holdout with action/size targets, counts and approximate uncertainty, preflop class/position/raise/stack splits and river made-hand/price splits, and export the full JSON report before explicitly applying fitted weights. The report uses synthetic opponents, not real-player data; sparse categories can miss targets substantially. See the [calibration audit](audits/2026-12-28-contextual-calibration.md).

Under **Settings → Individual opponents**, adjust a player's wager sizing preference from smaller to larger legal bets and raises (neutral by default). Changes apply to new hands and survive a saved-session reload. This is a policy bias, not an aggression frequency or a target wager percentage. Compare it with observed sizing in the editor and **Session dashboard → Observed player HUD statistics**, which reports mean position between the legal minimum (0%) and maximum (100%) for flexible wagers, plus sample counts, forced/fixed sizes and older actions with missing bounds. Select a live opponent's name on the table or a prediction row to focus the per-seat coach; select **All opponents** or toggle that name again to return. The underlying EV still considers the entire table.

The app opens with a blank two-player scenario (or restores the saved practice roster) and four-color deck enabled. Load preset restores the example hand. Configure seats, hero, dealer, known or random hole cards, board and dead cards. Choose Fast (5k), Standard (30k) or High precision (100k) simulation quality. Exact results are used where supported; sampled results show a conservative per-player sampling bound. No betting or opponent ranges yet.

Cancel or retry calculations, revisit cached results, and save named scenarios in the local browser library. Partial/dead-card simulations show measured progress; native calculations show an indeterminate indicator. Saved scenarios do not sync between devices; export a selected scenario or the entire library as JSON and import on another device. Imports merge without replacing existing entries.

Choose an educational preset or build your own. Select a seat to highlight its strongest legal made hand (two hole cards and three community cards).

Board intelligence displays the theoretical nuts, known-card-aware player status and board texture. These describe the current street, not guaranteed showdown outcomes.

On the flop or turn, select a fully known player to see straight and flush draws. Hover or select a draw to highlight contributing cards and available next-card completions; these are not necessarily winning outs. Draw and nut-completion probabilities use the remaining unassigned deck; nut completions reach theoretical board nuts on the next street, not necessarily at showdown.

Hand improvements show next-card redraws and runner-runner probabilities on the flop. Expensive board and draw analysis runs in a separate background worker.

The next-card matrix distinguishes ahead, tied, behind and uncertain outcomes, marks improvements, and lets you deal a selected card. Unknown opponents use conservative bounds rather than assumed hands.

Nut blocker analysis counts strongest available two-card combinations removed by the selected hand. River vulnerability shows exact lead retention, ties and losses when all opponents are known and the selected hand currently leads.

Starting-hand structure describes pairs, suitedness, connectivity, gaps and high cards. Equity remains directly below the table, with deeper analysis in expandable sections.

The range builder lets each seat have independent class weights, conditional combination coverage and example hands. Save or export a scenario to preserve its ranges. Custom ranges now affect simulated showdown equity, including hand versus range and range versus range. Conflicting or empty ranges report errors rather than reverting to uniform hands.

## Development

Use Node 24. Run `npm ci`, `npm run dev`, `npm test`, `npm run lint`, and `npm run build`. GitHub Actions runs regression checks on pushes and pull requests; Cloudflare Pages hosts production.

See [AGENTS.md](AGENTS.md), [ROADMAP.md](ROADMAP.md), [ARCHITECTURE.md](ARCHITECTURE.md), and [CHANGELOG.md](CHANGELOG.md).

The following milestone notes are chronological development history; the current practice and calibration behavior is summarized above.

Range builder composition charts show weighted rank presence, suitedness, pair structure and overlapping hand classes. Multiway equity supports up to ten seats, with explicit errors for incompatible ranges.

The range builder also offers editable illustrative opening, calling and raising templates by position. These are teaching assumptions, not solver charts or measured action frequencies.

Save reusable named ranges independently of scenarios and import/export them as JSON. Configure starting stacks and blinds in the expandable stack panel; effective stacks are shown in chips and big blinds.

The manual betting ledger posts blinds, tracks remaining chips and pot contributions, and advances betting streets. It is a foundation for playable training hands with contextual feedback and opponent-action interpretation, not yet a legal-action simulator.

Betting practice now exposes fold/check/call/bet/raise and pot-limit sizing bounds. Turn order and settlement are not yet enforced. The prioritized roadmap targets a playable coached prototype before advanced opponent modeling.

Betting practice now enforces clockwise action order, skips all-in/folded seats, returns uncalled chips and unlocks the next street only after a round completes. Board dealing and settlement remain separate.

Open **Play a practice hand (manual)** to deal a fresh hand using current table settings, control each seat, automatically deal streets and see showdown payouts. All cards are visible for now; automated opponents and coaching are next.

**Play a practice hand** now defaults to hero-only play against randomized legal-action bots, with three aggression styles, concealed opponent cards, action history, immediate pot odds and opponent-action prompts. Manual mode remains available. Bots do not yet evaluate hand strength.

The live decision coach estimates equity without seeing opponent cards, compares simplified call/fold EV, and explains assumptions. Tight/loose passive/aggressive bot archetypes now respond to their own cards and board texture. These are heuristic training opponents, not solver policies.

Live coaching now offers heads-up bet/raise sensitivity, pure-bluff thresholds and optional action-weighted opponent ranges. Adjust hypothetical fold probability and called equity to explore assumptions; these are not solver recommendations.

Configure individual opponents with archetypes and aggression/fold sliders. Multiway coaching compares legal sizes using adjustable independent response assumptions and equity by caller count; it is a sensitivity exercise, not a solver.

Opponent line interpretation now shows texture-aware value/draw/bluff narrative scores across streets. After a hand, review earlier hero decisions with the original board, betting history and coaching assumptions. Narrative scores are not calibrated probabilities. The decision coach separately estimates board-conditioned equity using the practice bots’ modeled action probabilities. Toggle the model off to compare with uniform equity; the effective sample size warns when estimates are unstable. Folded opponents remain hidden and are sampled as latent dead cards.

In **Review your decisions**, select an earlier hero decision and choose **Try a different action**. The alternative retains the original private deal and public history but samples fresh future cards and bot moves. Play the alternative to settlement without changing the original hand. This is retrospective exploration, not a controlled EV comparison.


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

Added retained-hand per-seat HUD statistics with position filters and explicit numerator/denominator counts, plus editable VPIP/PFR/3-bet/flop c-bet/fold-to-flop-c-bet targets. Targets are stored but not yet calibrated or used to drive play. RFI/3-bet opportunity measurement was preliminary and bot-only at introduction; HUD v2 now replays legal opportunities for all actions; see design/POKER-STATISTICS.md for definitions, references and outstanding metrics.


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
