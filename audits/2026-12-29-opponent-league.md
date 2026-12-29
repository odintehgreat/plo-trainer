# Win-rate-aware regular-player league (M18.3)

December 29, 2026. Starting commit: **f5920fa20c541c52b7e9e61aed7259eebf74306a**. Frozen reference retains the seven exact preset settings from that commit. This is an experiment in competitive synthetic policies, not a solver, verified real-reg population fit, or profitability prediction.

## Method

Every independent deck deal rotates the focal policy through all seats, with the dealer rotated across deals. Stacks reset each replay; common deal/runout and independent seat-action streams separate luck from policy behavior. Legal PLO actions, boards, showdown and payouts use the normal engine. At two seats, reversing a matchup on identical deals exactly negates chip return (validated in all current matrix cells with no rake). Same-style no-rake duplicate cells total zero. Six-seat cells measure one focal against five instances of the chosen opponent, not a zero-sum two-player matrix. Approximate intervals use sample variation between distinct deal blocks, not individual replays. Paired changes subtract candidate and reference returns for the same blocks. Seed sharing makes cells dependent, so mean changes below are descriptive; no pooled significance claim. Optional rake is an illustrative 5% / 3 BB cap no-flop-no-drop payout deduction, not part of betting strategy. All reported runs below are no-rake.

Commands (Node 24, JSONL standard output):

- `npm run benchmark:league -- tune 600`: 27 comparisons, 9 repeated-use reference runs, 21,600 actual hand replays; HU 100 BB vs frozen Balanced, LAG and TAG, seed 81279; candidate aggression factors .75/1/1.3.
- `npm run benchmark:league -- tight 600`: 30 comparisons, six repeated-use reference runs, 21,600 actual replays; HU 100 BB at independent training seeds 81279 and 198421 vs the same three opposing types. Five value/defense variants.
- `npm run benchmark:league -- candidate 600`: 54 paired comparisons, 64,800 replays, new seed 3791879511, depths 25/100 BB, 2/6 seats, frozen Balanced, Aggressive, Tight-passive, Loose-aggressive and mixed (6-seat only). Candidate presets are the three finalists **before** restriction/reversion. `compare` instead evaluates the final live profiles.
- `npm run benchmark:league -- matrix 120`: final current seven-by-seven at 2/6 seats, 25/100 BB, seeds 81279 and 3791879511, plus frozen Balanced and mixed six-seat reference fields. 476 cells × 120 replays = 57,120 legal hands. Each cell has 60 distinct HU deals or 20 six-seat deals; very noisy per-cell estimates. Reusing holdout seed in the descriptive matrix is not another independent holdout.

An earlier fixed-focal-seat pilot was discarded because seat-specific card luck biased comparative win rates. Duplicate deal blocks corrected this; no earlier numbers are used here.

## Training and held-out candidate comparison

The .75 factor beat the frozen Passive (+3.92 BB/100) and Loose-passive (+1.94) on the training panel, but Tight-passive declined (-0.42). Targeted tight-passive variants found a better value/defense compromise: .22 preflop aggression, .40 preflop fold weight, .16 three-bet, .13 flop aggression, .55 flop fold. It gained +16.76 BB/100 on the two-seed training panel. All weights are internal inputs, NOT action-rate percentages.

| Style | Seats | Cells | Frozen BB/100 | Proposed BB/100 | Mean paired change | Improved cells |
|---|---:|---:|---:|---:|---:|---:|
| Passive | 2 | 8 | -21.46 | -23.00 | -1.54 | 2/8 |
| Passive | 6 | 10 | -3.19 | -12.34 | -9.15 | 2/10 |
| Loose-passive | 2 | 8 | -15.50 | -17.94 | -2.44 | 4/8 |
| Loose-passive | 6 | 10 | -3.30 | -9.53 | -6.23 | 2/10 |
| Tight-passive | 2 | 8 | -33.50 | -18.71 | +14.79 | 8/8 |
| Tight-passive | 6 | 10 | -2.13 | -4.43 | -2.30 | 3/10 |

Tight-passive heads-up detail (same independent holdout seed, 300 distinct decks per cell):

| Stack | Field | Frozen | Proposed | Change | 95% paired interval |
|---:|---|---:|---:|---:|---|
| 25 BB | Balanced | -34.6 | -15.7 | +18.9 | +10.4 to +27.3 |
| 25 BB | Aggressive | -44.8 | -34.2 | +10.6 | -3.9 to +25.2 |
| 25 BB | Tight-passive | 0.0 | 10.8 | +10.8 | +5.2 to +16.3 |
| 25 BB | Loose-aggressive | -47.9 | -28.4 | +19.6 | +3.9 to +35.2 |
| 100 BB | Balanced | -37.5 | -14.2 | +23.3 | +14.9 to +31.7 |
| 100 BB | Aggressive | -48.1 | -38.3 | +9.8 | -7.0 to +26.6 |
| 100 BB | Tight-passive | 0.0 | 10.6 | +10.6 | +5.0 to +16.2 |
| 100 BB | Loose-aggressive | -55.0 | -40.2 | +14.8 | -0.9 to +30.5 |

Tight-passive HU PFR rose from 6.2% to 16.6%, VPIP from 34.9% to 40.7%. That means defending the small pots and raising worthwhile value, rather than calling strong river pressure indiscriminately. **Ship only the tight-passive two-seat variant**: the other passive variants and multiway weights did not generalize; preserve the earlier presets in all those contexts. The heads-up branch reproduces the tested weights; the six-seat branch is identical to the frozen preset by construction and unit tests. Shared model thresholds, action-time contexts and sensitivity use the same settings. This deployment decision is informed by holdout results, so a new untouched panel must assess the final selected policy before making stronger claims.

## Final matrix

Each number averages the four depth/seed cells for the stated current-policy matchup (480 total replays, 240 independent HU or 80 independent six-seat decks). Column is the opposing style; row is focal BB/100. Cells share deal seeds, and no individual cell is a reliable rank.

### 2 seats

| Focal | P | B | A | TP | LP | TAG | LAG | Mean |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Passive | +0.0 | -11.0 | -30.6 | +3.1 | -0.5 | +8.4 | -10.6 | -5.9 |
| Balanced | +11.0 | +0.0 | -16.3 | +18.9 | -2.8 | +38.1 | -20.9 | +4.0 |
| Aggressive | +30.6 | +16.3 | +0.0 | +45.2 | +2.2 | +36.3 | -51.9 | +11.3 |
| Tight-passive | -3.1 | -18.9 | -45.2 | +0.0 | -10.9 | -18.7 | -55.4 | -21.8 |
| Loose-passive | +0.5 | +2.8 | -2.2 | +10.9 | +0.0 | +17.1 | -2.7 | +3.8 |
| Tight-aggressive | -8.4 | -38.1 | -36.3 | +18.7 | -17.1 | +0.0 | -85.6 | -23.8 |
| Loose-aggressive | +10.6 | +20.9 | +51.9 | +55.4 | +2.7 | +85.6 | +0.0 | +32.4 |

### 6 seats

| Focal | P | B | A | TP | LP | TAG | LAG | Mean |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Passive | -0.0 | -10.1 | -16.9 | +7.3 | -3.8 | -20.1 | -27.2 | -10.1 |
| Balanced | +19.0 | -0.0 | -6.1 | +11.9 | +24.9 | -11.0 | -35.5 | +0.5 |
| Aggressive | +36.7 | -0.6 | -0.0 | +42.5 | +47.7 | -2.0 | -33.7 | +13.0 |
| Tight-passive | -0.4 | -14.2 | -16.2 | +0.0 | +1.0 | -16.5 | -17.7 | -9.2 |
| Loose-passive | +3.6 | -3.4 | -14.1 | +13.6 | -0.0 | -18.0 | -25.9 | -6.3 |
| Tight-aggressive | +41.5 | +17.1 | +3.9 | +6.8 | +34.3 | +0.0 | -15.9 | +12.6 |
| Loose-aggressive | +57.9 | +37.7 | +15.4 | +47.1 | +39.4 | +14.2 | +0.0 | +30.3 |


The LAG policy dominates this specific synthetic field; TAG still loses substantially at HU and gains at six seats. Tight-passive's weakness is materially reduced on the holdout but remains exploitable; it is not a winning modeled reg yet. Passive/loose-passive improvement trials were rejected. Future work should inspect preflop fold loss, initiative/position, costly calls, missed thin value and actual continuation decisions, investigate match-specific counters, and validate against new independent deals/lineups and time-separated authorized real histories. Opportunity counters for recognized nuts folds, credible value bets, premium opens and costly board-only river calls are diagnostic heuristics, not exact EV errors. Large losses may be correct plays. Multiway fields, rake sensitivity, stack distributions and live opponent adaptation remain incompletely characterized.

## Verification

Unit fixtures enforce matched deal rotation, heads-up reciprocity, clustered uncertainty, rake chip conservation, deterministic replay, frozen profiles and the two-seat-only branch. Browser integration exercises a selectable match and result table. Local system Chromium launch was unavailable (binary missing); GitHub's Chromium/WebKit workflow is the browser verification path.
