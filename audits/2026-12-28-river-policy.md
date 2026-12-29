# River calling audit — December 28, 2026

## Finding

The previous contextual policy used a single scalar strength on all streets. Draw bonuses already stopped when all five board cards were visible; the bug was not drawing-hand valuation carrying into the river. Even a high-card hand had baseline strength, and the formula `foldCut = 1 − clamp(fold + 0.9*price + 0.2*commitment + 0.035*crowd − 0.65*strength − 0.12*late, 0.01, 0.95)` left a large call interval for weak hands (after subtracting the aggression interval). It also allowed some random raises before considering folding. A loose-passive villain with Ah Qc Jd 3h on Ks 9h 7d 4c 2s, facing 100 into 200 committed chips with a central position and SPR 4, had a 63.77% modeled call probability. The new river policy reduces that to about 0.29%.

The poker principles are standard: on the river all community cards are dealt; calls require enough showdown share at the offered price, not future improvement. In PLO, exactly two private and three community cards must count, and a pair/trips on the board alone need not provide useful showdown value. Small heads-up bets can be caught with weaker holdings or missed-draw blockers, whereas multiway bets warrant more caution. Sources consulted:

- [PokerStars Learn — PLO Rules](https://www.pokerstars.com/poker/learn/lesson/plo-rules/)
- [PokerStars Learn — Value Betting](https://www.pokerstars.com/poker/learn/lesson/value-betting/)
- [OmahaSolve — Catching Bluffs on the River in PLO](https://omahasolve.com/course/catching-bluffs)
- [PokerStrategy — Advanced open-raising](https://www.pokerstrategy.com/strategy/omaha-poker/advanced-open-raising/) (multiway considerations)

These sources support the qualitative design; none supplies empirical population call frequencies or the project's chosen parameters.

## Change

`riverPolicy.ts` uses the actual legal best five-card rank, private-card contribution, board threats, an occasional dry nut-flush blocker, public call price, crowd size, position and configured looseness/aggression. A heuristic showdown credibility score, not estimated equity, determines a size-sensitive calling probability. High card or only shared pair/trips receives an additional steep continuation cap; cheap heads-up calls remain possible and weak bluff raises are rare. Conservative recognized nuts always continue (call or legal raise). The price excludes already committed chips above the actor's post-call contribution cap; no future calls are assumed. All earlier street formulas and sizing mixture remain unchanged.

New bot observations record only public `riverPolicy: 1` and `riverPrice`. Live bot play, calibration, immediate response EV and future-street opponent rollouts use the same version. All posterior likelihood paths recompute private features from *sampled* hands on the action-time board. Records without the marker use the old scalar policy exactly; those older river decisions are not comparable histories for the new coach. No hidden cards or private scores are persisted in observation context. The coach now describes a bet with the board nuts as seeking value even when the outcome contribution split shows many uncontested pots.

## Reproducible seeded audit

Run `npm run benchmark:river -- 5000`. Seed each of 5,000 hands per table size independently, rotating dealer; the second seat is loose-passive and the others aggressive. The revised bots play every street. At each actual river facing-wager opportunity, evaluate both old and new policy probabilities on the **same** known simulated holding, action-time pot and public context. The benchmark uses the revised policy to generate opportunities; legacy probabilities are counterfactual predictions on those opportunities, not observed old-policy frequencies. "Meaningful" means price >= 15% of the eligible committed pot after calling. No human player data or real-world calibration is implied.

| Table | Weak/shared-only decisions | Old expected call | New expected call | New realized calls |
|---|---:|---:|---:|---:|
| 2 seats, all sizes | 49 | 69.09% | 1.68% | 0 |
| 6 seats, all sizes | 172 | 60.90% | 1.60% | 1 |
| 2 seats, meaningful price | 38 | 65.69% | 0.33% | 0 |
| 6 seats, meaningful price | 107 | 52.62% | 0.18% | 0 |

In these 10,000 hands the new bots called zero of 145 meaningful-price weak/shared-only opportunities. They continued every recognized-nut opportunity: 47 calls and 15 raises across 62 decisions. For other made hands, realized calls were 167/339 at two seats and 598/1303 at six seats (plus 8 and 38 raises, respectively). These descriptive samples do not establish an optimal calling strategy. Calls from weaker made hands remain possible; the river policy does not currently infer an opponent's complete betting range, specific line, or population bluff frequency, and ambiguous nut configurations use conservative rank heuristics rather than exhaustive blocker enumeration.

## Verification

The controlled tests cover high-card suppression across all seven styles, cheap heads-up bluff catching, multiway tightening, shared rank vs actual made hand, exact PLO flush/blocker distinction, board danger, recognized nuts, side-pot-aware price, legal probability normalization, legacy likelihood replay, actual live bot decisions and matching sampled predictions. The browser fixture replays a deterministic previous weak-call decision, asserts a fold and folded-card privacy, and retains value-first coaching. Future work: calibrated river wager/hand-class splits, position and line-conditioned bluff-catching, existing sizing calibration/export and independent holdout diagnostics.
