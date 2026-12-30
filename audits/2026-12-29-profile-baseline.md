# 2026-12-29 — M19.1 archetype behavior baseline

Baseline policies (regular v1, existing preflop policy; no preset changes). 33,600 focal seat replays, 1,200 per style/table/seed, 100 BB, no rake. Seeds 600259 and 998917; HU frozen Balanced, six-max frozen Balanced/Tight-passive/Loose-passive/Tight-aggressive/Loose-aggressive. Focal profiles rotate through every seat for each deal (600 distinct deals per HU cell, 200 per six-max cell). Shared deals across styles and within duplicate blocks are dependent. Reproduce with `npm run benchmark:profiles -- 1200`, or `--summary` for contract rows. HUD v2; the table sums two seeds for readability, but contracts require both seeds independently. No authorized real-player data; this is a synthetic engineering baseline, not a population target.

## 2 seats — pooled descriptive frequencies

| Style | VPIP | PFR | 3-bet | Flop c-bet | Flop fold to c-bet | Turn c-bet | River c-bet | Flop Aggressive action | Turn Aggressive action | River Aggressive action |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Loose-aggressive | 56.2% (1350/2400) | 34.1% (819/2400) | 10.5% (40/380) | 45.5% (186/409) | 60.0% (36/60) | 55.3% (21/38) | 22.2% (2/9) | 30.0% (430/1435) | 30.1% (289/959) | 21.9% (150/686) |
| Tight-aggressive | 38.7% (928/2400) | 28.5% (685/2400) | 9.4% (33/352) | 40.5% (133/328) | 81.2% (39/48) | 51.7% (15/29) | 50.0% (4/8) | 23.9% (275/1153) | 24.8% (172/694) | 18.2% (87/479) |
| Loose-passive | 54.3% (1304/2400) | 6.0% (144/2400) | 2.4% (15/626) | 9.9% (7/71) | 56.5% (78/138) | — | — | 3.6% (64/1776) | 5.6% (83/1490) | 5.9% (79/1332) |
| Tight-passive | 43.4% (1041/2400) | 16.0% (385/2400) | 3.7% (20/539) | 17.1% (30/175) | 82.0% (82/100) | 16.7% (1/6) | — | 7.6% (104/1373) | 4.7% (47/996) | 6.2% (53/856) |
| Balanced | 52.3% (1255/2400) | 24.2% (581/2400) | 7.8% (42/539) | 37.3% (100/268) | 75.0% (75/100) | 28.6% (6/21) | 0.0% (0/1) | 19.9% (292/1470) | 14.8% (149/1009) | 13.4% (104/779) |
| Aggressive | 52.0% (1247/2400) | 28.3% (680/2400) | 9.9% (38/383) | 42.3% (141/333) | 67.2% (43/64) | 50.0% (15/30) | 42.9% (3/7) | 25.8% (376/1455) | 27.2% (267/981) | 19.8% (137/693) |
| Passive | 50.2% (1205/2400) | 5.0% (120/2400) | 2.4% (15/615) | 8.8% (5/57) | 64.2% (95/148) | — | — | 3.3% (56/1721) | 5.0% (68/1350) | 5.0% (60/1190) |

## 6 seats — pooled descriptive frequencies

| Style | VPIP | PFR | 3-bet | Flop c-bet | Flop fold to c-bet | Turn c-bet | River c-bet | Flop Aggressive action | Turn Aggressive action | River Aggressive action |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Loose-aggressive | 37.5% (899/2400) | 22.6% (542/2400) | 14.0% (99/709) | 35.0% (97/277) | 60.7% (17/28) | 50.0% (12/24) | 66.7% (4/6) | 25.4% (214/842) | 25.2% (151/599) | 21.4% (99/463) |
| Tight-aggressive | 18.8% (452/2400) | 16.0% (385/2400) | 8.0% (51/635) | 28.4% (55/194) | 76.5% (13/17) | 43.8% (7/16) | 66.7% (2/3) | 21.1% (100/473) | 21.5% (69/321) | 20.3% (49/241) |
| Loose-passive | 36.1% (867/2400) | 5.0% (121/2400) | 4.0% (40/1011) | 2.9% (2/69) | 55.6% (45/81) | — | — | 3.8% (37/966) | 5.5% (44/795) | 4.0% (28/706) |
| Tight-passive | 15.3% (367/2400) | 4.8% (115/2400) | 4.1% (36/888) | 1.6% (1/61) | 65.6% (21/32) | — | — | 2.5% (12/478) | 6.3% (24/382) | 3.9% (12/306) |
| Balanced | 28.7% (688/2400) | 15.4% (370/2400) | 9.4% (84/893) | 26.2% (51/195) | 59.6% (28/47) | 38.5% (5/13) | 50.0% (2/4) | 17.9% (124/692) | 10.9% (54/494) | 9.4% (37/395) |
| Aggressive | 33.1% (795/2400) | 19.2% (462/2400) | 12.4% (87/701) | 31.8% (76/239) | 64.7% (22/34) | 57.9% (11/19) | 60.0% (3/5) | 21.9% (175/798) | 24.6% (139/565) | 19.2% (83/433) |
| Passive | 30.5% (731/2400) | 4.5% (108/2400) | 3.7% (36/975) | 1.7% (1/58) | 59.7% (46/77) | — | — | 3.5% (29/839) | 5.3% (35/665) | 3.9% (22/570) |

## Two-seed relative contracts

Direction is first style > second style; each needs ≥50 opportunities per seed. Thin denominators or missing entries are insufficient, not failures.

| Comparison | Metric | HU | 6-max |
|---|---|---|---|
| Loose-aggressive > Tight-aggressive | VPIP | aligned | aligned |
| Loose-passive > Tight-passive | VPIP | aligned | aligned |
| Loose-aggressive > Loose-passive | PFR | aligned | aligned |
| Loose-aggressive > Loose-passive | 3-bet | aligned | aligned |
| Tight-aggressive > Tight-passive | PFR | aligned | aligned |
| Tight-aggressive > Tight-passive | 3-bet | aligned | aligned |
| Tight-passive > Loose-passive | Flop fold to c-bet | aligned | insufficient |
| Loose-aggressive > Loose-passive | Flop Aggressive action | aligned | aligned |
| Tight-aggressive > Tight-passive | Flop Aggressive action | aligned | aligned |
| Loose-aggressive > Loose-passive | Flop c-bet | insufficient | insufficient |
| Loose-aggressive > Loose-passive | Turn Aggressive action | aligned | aligned |
| Tight-aggressive > Tight-passive | Turn Aggressive action | aligned | aligned |
| Loose-aggressive > Loose-passive | Turn c-bet | insufficient | insufficient |
| Loose-aggressive > Loose-passive | River Aggressive action | aligned | aligned |
| Tight-aggressive > Tight-passive | River Aggressive action | aligned | aligned |
| Loose-aggressive > Loose-passive | River c-bet | insufficient | insufficient |
| Aggressive > Balanced | PFR | aligned | aligned |
| Balanced > Passive | PFR | aligned | aligned |
| Aggressive > Passive | Flop Aggressive action | aligned | aligned |
| Balanced > Passive | Flop Aggressive action | aligned | aligned |
| Loose-passive > Tight-passive | Flop Call facing wager | aligned | insufficient |
| Aggressive > Passive | Turn Aggressive action | aligned | aligned |
| Balanced > Passive | Turn Aggressive action | aligned | aligned |
| Loose-passive > Tight-passive | Turn Call facing wager | aligned | insufficient |
| Aggressive > Passive | River Aggressive action | aligned | aligned |
| Balanced > Passive | River Aggressive action | aligned | aligned |
| Loose-passive > Tight-passive | River Call facing wager | insufficient | insufficient |

## Findings and next experiments

- Loose vs tight VPIP and aggressive vs passive PFR/3-bet and all-action aggression directions are supported in both fields. LAG turn and river aggression are higher than loose-passive, but strict later-street continuation is extremely thin; never infer double/triple barrel accuracy from this.
- Six-max LAG VPIP 37.5%, PFR 22.6% (15-point gap); heads-up LAG VPIP 56.2%, PFR 34.1%. Inspect why/where the policy calls rather than raises before choosing revised weights. Six-max tight-passive flop c-bet 1/61 across two seeds and heads-up passive profiles rarely reach continuation opportunities. Assess value missed in matched scenarios, rather than forcing frequencies.
- Matched legal fixtures verify aggression differences on every street, stronger draw pressure toward tight than sticky players, expensive river air call below 1%, and Coach estimates greater fold equity on the identical IP nut-flush draw against tight-passive than loose-passive. The last test is a model contrast, not a recommendation guarantee.
- The six-max LAG and loose-passive observed rates fall below the current tentative imported-profile VPIP cutoffs (40%, and LAG PFR 24%). Those classification cutoffs are themselves provisional, not externally validated; do not tune solely to satisfy them.
- The baseline does not establish profitable play, population realism or statistically significant differences. Next separate preflop positional/holding/price decisions and run new candidate/holdout panels. Build controlled legal prefixes to test rare flop/turn/river situations separately from natural HUD frequencies.
