# PLOmetry — Founding product vision and milestone design

2026-12-28 · Founding design snapshot, not a binding specification. Product name updated to PLOmetry after the founding design; milestone snapshot otherwise retained. The living execution direction remains [ROADMAP.md](../ROADMAP.md).

## Product vision

PLOmetry is a customizable PLO laboratory, strategic simulator and interactive poker coach, not merely an equity calculator or conventional GTO trainer. Explore how mathematically sound play changes with position, ranges, stacks, betting history and opponent tendencies. Teach reasoning rather than memorization. Support two to ten players, initially four-card PLO.

## Development philosophy

Shoot for the moon. Deliver useful vertical slices, experiment in production, reorder milestones freely, and discard unsuccessful approaches. Keep approval and validation proportionate under AGENTS.md. No fixed dates or mandatory release gates.

## Five phases and intended outcomes

| Phase | Milestones | Outcome |
|---|---|---|
| I — Poker laboratory | M1–M3 | Construct arbitrary multiway card situations, calculate reliable equity, explain hand strength and draws. |
| II — Strategic analysis | M4–M6 | Model realistic ranges and legal betting histories, compare decisions using explicit EV assumptions. |
| III — Opponent intelligence | M7–M9 | Give every opponent a configurable personality, infer ranges dynamically, compare exploitative adjustments. |
| IV — Interactive training | M10–M12 | Play complete simulated hands, receive reasoning-based feedback, and practice weaknesses through adaptive drills. |
| V — Advanced research | M13–M15 | Explore tractable strategy solving, run reproducible experiments, and deliver a polished cross-device product. |

## Four layers of intelligence

1. Mathematical foundation: rules, probabilities, game state.
2. Opponent modeling: how particular opponents are likely to behave.
3. Strategic layer: which decisions are profitable under explicit assumptions.
4. Educational layer: what the player should understand and learn.

Keep these responsibilities distinct so each can evolve independently.

## Illustrative product concepts

### Opponent profiles

Editable archetypes: nit, tight-aggressive, loose-aggressive, calling station, maniac, and balanced reference model. Expose looseness, aggression, calling tendency, street-specific bluffing, sizing, positional awareness and draw-chasing. Archetypes are hypotheses, not empirical claims.

### Coaching example

Four-player flop: Js 9h 2s; hero on button holds As Ks Qh Td; pot 30 BB, hero 100 BB remaining; opponents check. Offer check or bets of 10, 20 or 30 BB. Explain nut flush draw, wrap, position, fold equity, continuing ranges and check-raise risk. Compare alternatives under stated assumptions rather than claiming an optimal action without calculation.

### Learning profile

Track preflop selection, pot odds/equity, draws, position, multiway strategy, blocker bluffing, exploitative adjustments and sizing. Recommend targeted drills based on observed mistakes; scores should be grounded in actual practice evidence.

### Research example

A zero-showdown-equity river bluff of 20 BB into 30 BB against one opponent has EV = 30f - 20(1-f), with break-even fold frequency 40%, assuming no further action. Let users sweep parameters and visualize sensitivity. Extend to multiway models only with explicit response assumptions.

## Founding milestone snapshot

# Roadmap — PLOmetry

## Vision

A customizable four-card Pot-Limit Omaha laboratory, strategic simulator and interactive coach for two to ten players. Teach mathematical and opponent-dependent reasoning rather than presenting unsupported prescriptions. Current baseline: browser-based heads-up equity sandbox, React/TypeScript/Vite and WASM worker, hosted on Cloudflare Pages.

This is a living, ambitious roadmap, not a gated execution contract. Milestones may overlap, be reordered, split or discarded. Ordinary implementation is autonomous under AGENTS.md. Prefer useful vertical slices and proportionate validation. No dates or mandatory release gates are implied.

## M1 — Multiway table and scenario customization

- [ ] M1.1 — 2–10 seats.
- [ ] M1.2 — Dynamic layout.
- [ ] M1.3 — Add/remove/reposition.
- [ ] M1.4 — Hero/button/positions.
- [ ] M1.5 — Known/unknown/partial cards.
- [ ] M1.6 — Randomization.
- [ ] M1.7 — Card validation.
- [ ] M1.8 — Reusable scenario model.
- [ ] M1.9 — Responsive UI.

## M2 — Advanced equity engine

- [ ] M2.1 — Multiway equity.
- [ ] M2.2 — Exact enumeration.
- [ ] M2.3 — Monte Carlo.
- [ ] M2.4 — Partial information.
- [ ] M2.5 — Dead cards.
- [ ] M2.6 — Wins/ties/equity.
- [ ] M2.7 — Side pots.
- [ ] M2.8 — Accuracy/confidence.
- [ ] M2.9 — Cancellation/progress/cache.
- [ ] M2.10 — Correctness fixtures.

## M3 — Hand and board intelligence

- [ ] M3.1 — Made hands.
- [ ] M3.2 — Nuts.
- [ ] M3.3 — Draws/wraps.
- [ ] M3.4 — Nut draws.
- [ ] M3.5 — Redraws/backdoors.
- [ ] M3.6 — Clean/dirty outs.
- [ ] M3.7 — Blockers.
- [ ] M3.8 — Board texture.
- [ ] M3.9 — Vulnerability.
- [ ] M3.10 — Runout visualization.
- [ ] M3.11 — Preflop structure.

## M4 — Ranges

- [ ] M4.1 — Weighted four-card ranges.
- [ ] M4.2 — Builder.
- [ ] M4.3 — Hand-class filters.
- [ ] M4.4 — Percentage/weights.
- [ ] M4.5 — Positional ranges.
- [ ] M4.6 — Opening/calling/raising ranges.
- [ ] M4.7 — Hand vs range.
- [ ] M4.8 — Range vs range.
- [ ] M4.9 — Multiway card removal.
- [ ] M4.10 — Visualization.
- [ ] M4.11 — Import/export.

## M5 — Betting mechanics

- [ ] M5.1 — Blinds/stacks.
- [ ] M5.2 — Contributions.
- [ ] M5.3 — Streets.
- [ ] M5.4 — Legal actions.
- [ ] M5.5 — Pot-limit bounds.
- [ ] M5.6 — All-ins/reopening.
- [ ] M5.7 — Side pots.
- [ ] M5.8 — Action order.
- [ ] M5.9 — Editable history.
- [ ] M5.10 — Rake/antes.
- [ ] M5.11 — Undo/branching.

## M6 — Decision mathematics

- [ ] M6.1 — Pot odds.
- [ ] M6.2 — Call/fold EV.
- [ ] M6.3 — Bet/raise EV.
- [ ] M6.4 — Fold equity.
- [ ] M6.5 — Bluff thresholds.
- [ ] M6.6 — SPR.
- [ ] M6.7 — Implied odds.
- [ ] M6.8 — Realization.
- [ ] M6.9 — Sizing comparison.
- [ ] M6.10 — Multiway responses.
- [ ] M6.11 — Future-street trees.
- [ ] M6.12 — Sensitivity.

## M7 — Opponent profiles

- [ ] M7.1 — Extensible profiles.
- [ ] M7.2 — Archetypes.
- [ ] M7.3 — Preflop looseness/aggression.
- [ ] M7.4 — Call/fold/raise.
- [ ] M7.5 — Street bluff tendencies.
- [ ] M7.6 — Position.
- [ ] M7.7 — Draw chasing.
- [ ] M7.8 — Sizing.
- [ ] M7.9 — Stack sensitivity.
- [ ] M7.10 — Custom profiles.
- [ ] M7.11 — Mixed tables.

## M8 — Range inference

- [ ] M8.1 — Profile priors.
- [ ] M8.2 — Action updates.
- [ ] M8.3 — Sizing likelihood.
- [ ] M8.4 — Board updates.
- [ ] M8.5 — Bluff/value distributions.
- [ ] M8.6 — Multi-street history.
- [ ] M8.7 — Bayesian updates.
- [ ] M8.8 — Uncertainty.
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
- [ ] M9.9 — Modeled EV.
- [ ] M9.10 — Assumption sensitivity.
- [ ] M9.11 — Explanations.

## M10 — Playable simulation

- [ ] M10.1 — Full hand play.
- [ ] M10.2 — Configurable bots.
- [ ] M10.3 — Stochastic legal decisions.
- [ ] M10.4 — Hidden cards.
- [ ] M10.5 — Adjustable table difficulty.
- [ ] M10.6 — Replay.
- [ ] M10.7 — Decision checkpoints.
- [ ] M10.8 — Repeatable seeds.
- [ ] M10.9 — Batch simulation.

## M11 — Interactive coaching

- [ ] M11.1 — Decision quizzes.
- [ ] M11.2 — Action and sizing feedback.
- [ ] M11.3 — EV comparison.
- [ ] M11.4 — Explain reasoning.
- [ ] M11.5 — Reveal assumptions.
- [ ] M11.6 — Counterfactual branches.
- [ ] M11.7 — Hints.
- [ ] M11.8 — Post-hand review.
- [ ] M11.9 — Misconception detection.

## M12 — Personalized learning

- [ ] M12.1 — Scenario library.
- [ ] M12.2 — Topic curriculum.
- [ ] M12.3 — Difficulty progression.
- [ ] M12.4 — Spaced practice.
- [ ] M12.5 — Skill tracking.
- [ ] M12.6 — Weakness reports.
- [ ] M12.7 — Custom drills.
- [ ] M12.8 — Local persistence and export.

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

