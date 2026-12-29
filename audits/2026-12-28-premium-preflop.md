# Premium preflop aces audit — 2026-12-28

## Problem and strategic reference

A player reported Coach recommended calling with double-suited aces on the heads-up button. The legacy model valued every first further opponent aggression as a complete loss of Hero's initial wager. This was a poor approximation for a premium hand that can comfortably continue, particularly against aggressive opponents. The bot's generic strength/aggression formula also raised these holdings too infrequently. Heads-up preflop action order is not postflop position: BTN/SB acts first before the flop but has position afterward.

- [PokerStars Learn — PLO starting hands](https://www.pokerstars.com/poker/learn/lesson/starting-hands-in-pot-limit-omaha-plo/): suited/connected side cards matter; double-suited aces are premium.
- [PokerNews — Playing Pocket Aces in Pot-Limit Omaha](https://www.pokernews.com/strategy/playing-pocket-aces-in-pot-limit-omaha-34655.htm): aces vary by structure; consider position, stack depth and how much can enter preflop.

These are strategic references, not evidence for exact opponent action percentages or a proof that pot is universally optimal.

## Reproduction and corrected results

Hero As Ah Js Th, two players, dealer/Hero seat 1, 1/2 blinds, 200 starting stacks, call 1 additional chip or raise 3–5 additional chips (pot raise-to 6). No observed action evidence, uniform hidden opponent range, common 600 proposals, seed 42, no future betting, unbounded wall clock. Legacy results measured at parent 680d762126db446ccc2dcc698b11c0c44e3ad0d7; current script: `npm run benchmark:preflop -- 600`.

| Opponent | Legacy call EV | Legacy pot-raise EV | Revised call EV | Revised pot-raise EV | New Coach |
|---|---:|---:|---:|---:|---|
| Passive | — | — | 1.96 | 4.28 | Raise pot |
| Balanced | 1.25 | 1.29 | 5.24 | 9.11 | Raise pot |
| Aggressive | 0.72 | −0.22 | 10.59 | 18.62 | Raise pot |
| Tight-passive | — | — | 2.00 | 4.25 | Raise pot |
| Loose-passive | 1.71 | 2.81 | 2.23 | 4.60 | Raise pot |
| Tight-aggressive | — | — | 9.72 | 17.82 | Raise pot |
| Loose-aggressive | 0.54 | −0.69 | 16.06 | 24.94 | Raise pot |

EV is incremental chips versus folding, within each simulation's fixed continuation model; dashes denote unmeasured legacy styles. All seven revised raw rankings put the pot raise first; Balanced and Tight-aggressive still receive the strategy/no-clear-separation label rather than a proven EV winner. The very large absolute EVs against aggressive opponents reflect uncalibrated opponent reraising and the changed continuation, not actual expected poker profit. Future-street simulation can change values and has time-dependent ESS.

## Implementation and validation

- Versioned exact four-card premium classification, public position/context, private reassessment in likelihood. Standard heads-up button styles place about 99.5% of probability on a legal raise; explicit zero aggression is preserved. Nonpremium holdings and legacy observations use the original thresholds.
- Hero's legal preflop continuation raises pot or calls when no raise is legal, including capped stacks. Sampling first opponent aggression at a legal size and closing the betting round fixes the automatic forfeiture. First-pass response bars stop at further aggression; branch EV reflects the resolved path. Side pots, action legality and private-card sanitization use existing mechanisms.
- Coach and think-first highlight strongly prefer raising these hands; default pot if size rankings are noisy. A clearly supported alternative in deep heavily raised multiway pots out of position may override the preference. Explicit note if strategy and modeled EV disagree; no fake confidence or contradictory action grades.
- Regression cases include all seven configured styles, button, BB facing open, facing three-bet, multiway limped button, short-stack capped call, likelihood versioning, deterministic replay, paired payoff identities, future rollout and sizing sensitivity. The browser workflow also exercises these saved sessions on mobile and desktop.

## Limits and next steps

Other preflop hand classes and the normal current-street fold-to-aggression baseline remain heuristic. No solver equivalence, calibrated preflop charts, or empirical human frequencies are claimed. A fixed aggressive premium continuation can overcommit deep or inflate value against excess bluffing. Calibrate actual opening, cold-call, three-bet, four-bet and continue distributions by hand class, position, raise tier, stack depth and player count; then generalize same-street decision continuation to more holdings and streets.
