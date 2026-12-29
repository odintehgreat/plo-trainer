# Regular-player policy: qualitative research and initial synthetic audit

## Research basis (read 2026-12-29)

These are strategy discussions and practitioner explanations, not verified samples of a winning player's full hand history. Neither forum reputation nor one posted result establishes skill. Older threads reflect their era; do not use them as current population frequencies.

| Source | Design hypothesis / use |
| --- | --- |
| [Two Plus Two — What kind of hands are worth 3-betting before the flop?](https://forumserver.twoplustwo.com/38/omaha/what-kind-hands-worth-3-betting-before-flop-254061/) | A loose caller and a wide reraising blind change the cutoff's decision. Distinguish players still able to respond, position and vulnerable speculative holdings. |
| [Two Plus Two — PLO100: river raise](https://forumserver.twoplustwo.com/38/omaha/plo100-villain-raises-river-wtf-938488/) | A real described regular raises a river after a checked-through turn. No reliable statistics or result in the indexed excerpt. Use as an unsolved public decision, not proof that a call/fold wins. |
| [Two Plus Two — Omaha beginner notes](https://forumserver.twoplustwo.com/38/omaha/omaha-beginners-notes-free-info-1833492/) | Distinguish bare medium holdings, redraws and blockers when choosing aggressive lines. |
| [Reddit r/poker — Multiway loose-passive games](https://www.reddit.com/r/poker/comments/1czl73e) | Position and nut potential matter in a loose field; thin or dominated draws lose attractiveness, and value becomes more important than speculative bluffs. |
| [PLO Poker Coaching — How to use a HUD](https://www.plopokercoaching.com/articles/how-to-use-a-poker-hud-to-crush-online-cash-games) | Condition RFI and 3-bet on position and players remaining; avoid folding a large fraction of marginal opens to frequent reraises. Postflop rates need far more observations than basic preflop stats. Published illustrative reference bands are not our calibration data. |
| [PLO Poker Coaching — Aggressive opponents](https://www.plopokercoaching.com/articles/how-to-beat-aggressive-poker-players-in-6-simple-steps) | Adapt openings when frequent reraisers remain, defend stronger ranges, use selected traps and redraws rather than always folding to pressure. |
| [PLO Poker Coaching — Bluffing](https://www.plopokercoaching.com/articles/how-to-bluff-in-poker-5-key-concepts) | Blockers and draw quality should support selective aggression; avoid indiscriminate bluffs into players who continue. |
| [PokerNews — Three-bet pots](https://www.pokernews.com/strategy/how-to-crush-three-bet-pots-in-pot-limit-omaha-37191.htm) | Position and range interaction drive sizing; future sizing calibration must distinguish action-time range and board contexts. |
| [PokerStars — saving hand histories](https://www.pokerstars.com/poker/learn/news/pokerstars-hand-replayer-new-tool-allows-players-to-replay-share-and-analyze-poker-hands/) | User-authorized exports provide a feasible first empirical data path. |

Forum search indexing supplied the public facts for the two Two Plus Two example threads; direct page opens were unavailable in the research tool. No bulk collection, copied commentary, personal usernames or invented outcomes. The linked sources are not statistical proof.

## Implemented initial regular policy

- Versioned postflop made-hand credibility, conservative direct-flush/straight-draw potential, recognized nuts and blocker opportunities. Size/price and funded opponents matter. Aggressive styles prefer selective pressure with meaningful equity and larger wagers, and suppress naked air in multiway pots. Passive styles prefer calls when hands have credible value; unsupported river calls remain capped.
- Public initiative, opponent count, position, eligible price, effective stack and configured tight/sticky/aggressive table mix enter decisions. Marginal openings are discounted when multiple funded aggressive responders remain, and tight blinds can make some steals more attractive. Premium aces remain value holdings.
- Same context builder and threshold partition in live bots, response modeling, future rollout and inference. Current presets are experimental; legacy observations preserve their recorded contexts and profiles.
- Coach uses jointly modeled first-reraise probability, reached-seat support, and a narrow close-estimate tie-break; it does not automatically fold all late-position hands against a LAG. The strongest supported draw-fold/weak-call advice still takes priority.

## Seeded self-play readout

Run `node scripts/benchmark-regulars.ts 500`. Each of seven profiles is placed in seat 2 against the current Balanced model, separately at 2 and 6 seats, with 500 independent deal seeds per row (base seed 81279), rotating button and reset stacks. No rake. Reported net is simulated BB/100 ± approximate standard error across independent hands, **not a profitability claim**. Action fits are not optimized for return; 500 hands is very noisy, especially for rare postflop actions.

| Seats | Sampled preset | VPIP | PFR | 3-bet | Flop c-bet | BB/100 ± SE |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2 | Passive | 50% (251/500) | 6% (31/500) | 1% (2/136) | 0% (0/16) | -21.3 ± 8.9 |
| 2 | Balanced | 52% (262/500) | 24% (120/500) | 8% (9/112) | 34% (20/59) | 0.5 ± 12.5 |
| 2 | Aggressive | 50% (252/500) | 27% (134/500) | 10% (8/83) | 40% (27/68) | 18.3 ± 11.8 |
| 2 | Tight-passive | 37% (187/500) | 6% (32/500) | 2% (3/145) | 0% (0/15) | -30.8 ± 7.6 |
| 2 | Loose-passive | 54% (272/500) | 7% (33/500) | 1% (2/139) | 0% (0/18) | -25.6 ± 17.2 |
| 2 | Tight-aggressive | 39% (193/500) | 27% (136/500) | 9% (7/75) | 39% (26/67) | 2.3 ± 11.8 |
| 2 | Loose-aggressive | 55% (277/500) | 32% (161/500) | 12% (10/84) | 38% (31/81) | 29.1 ± 17.2 |
| 6 | Passive | 33% (163/500) | 4% (22/500) | 4% (9/222) | 0% (0/9) | 18.5 ± 24.5 |
| 6 | Balanced | 31% (157/500) | 18% (89/500) | 11% (21/199) | 35% (11/31) | -15.3 ± 34.2 |
| 6 | Aggressive | 34% (169/500) | 20% (101/500) | 13% (21/164) | 41% (17/41) | 1.1 ± 38.8 |
| 6 | Tight-passive | 17% (87/500) | 5% (23/500) | 5% (9/198) | 0% (0/8) | 33.9 ± 21.4 |
| 6 | Loose-passive | 38% (192/500) | 5% (24/500) | 4% (10/230) | 0% (0/9) | -2.9 ± 25.7 |
| 6 | Tight-aggressive | 19% (96/500) | 17% (84/500) | 9% (12/141) | 43% (15/35) | -14.8 ± 14.5 |
| 6 | Loose-aggressive | 39% (194/500) | 24% (118/500) | 12% (20/164) | 41% (19/46) | 46.8 ± 46.4 |

Both passive heads-up archetypes underperform against this particular Balanced opponent in this seed; that is a real problem to investigate, not evidence these styles inherently lose. Several c-bet/river opportunities are sparse. At six seats Balanced PFR is closer to the practitioner illustrative reference range than the prior low-aggression preset, but this does not establish real-reg calibration. The next benchmark should cross all types, stack depths and seeds, compare against earlier/held-out policies, and include rake as a separate simulation assumption. Optimize a style's rationale and reward subject to legal play and empirical support; avoid "winning" by making unrepresentative bots exploit one fixed adversary.
