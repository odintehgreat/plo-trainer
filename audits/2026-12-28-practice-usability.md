# Practice usability source audit

Scope: React components and CSS, not rendered browser testing. Previous CI for d760e457ce53649248c6d2176c02dbfa3e0e0ef8 passed.

- Narrow viewport: smaller cards below 380px, wrapping community cards, bounded grid children.
- Input: 44px quiz labels, native radio controls, labeled reasoning field, visible existing keyboard focus.
- Motion: existing reduced-motion guard; fallback if Web Animations API is unavailable.
- Coaching: optional prediction before model feedback; no forced actual action.

Outstanding: verify 2, 6 and 10 seats at 320, 390, 820 and 1440px; keyboard navigation, all-in runout, refresh, and reduced motion in a real browser. No claim of visual pass.

## Follow-up: grid and multiway pots

- GitHub Actions 52378766229 passed both Chromium and WebKit after the seat-grid change, covering the 2–10-seat matrix at 390/820/1440/1920px, wager geometry, collection, consecutive hands and seeded settlement. Previous run 52377694744 reported overlaps at 1920px with 5/7/8 seats.
- The new fixture uses a legal seeded five-seat preflop checkpoint with one folded player and three separate pots, testing hidden cards, pot-specific awards, chip cleanup, final stacks, next-hand gating and geometry under normal and reduced motion at 390/1920px. Unit tests cover exact payout/refund/conservation and nine possible tiers with ten seats. New browser results remain pending; physical tablet testing is outstanding.

- Follow-up: prior multiway workflow 52379971746 passed both engines. Added capped-call coaching and keyboard pot-selection checks at 390/1920px, including hidden-card invariance and exact deterministic EV. New browser run pending.

## Follow-up: decision comparison and display units

- Capped-call and keyboard-pot-selection browser workflow 52381326005 passed in Chromium and WebKit; regression 52381326128 passed.
- Added BB toggle checks at 390/1920px in the capped-call fixture: stack, total pot, eligible-pot projection, call price and EV convert while the underlying raw pot is unchanged; switching back restores chip labels. New browser CI pending. Local build and 125 tests passed; lint completed with existing warnings. Physical device testing remains outstanding.

## Follow-up: sensitivity and sizing controls

- Previous regression 52383656490 passed. In layout run 52383656375 Chromium passed; WebKit failed at the multiway animation assertion (no award nodes remained when read after waiting). The new observer starts before the call and records real award DOM insertions, rather than inspecting transient elements in a later query. It still asserts each pot/winner pair, pre-award piles and final settlement. This does not establish that the WebKit failure is fixed until rerun.
- Added heads-up pot shortcut checks for raw slider values and no committed chips, including switching BB mode, across the viewport matrix. Capped-call fixture exercises the sensitivity panel with matched call/fold candidate rows and read-only ledger, plus clear control. Future rollout and weighting tested in engine fixtures; the river browser fixture does not exercise later streets. Local build, lint with existing warnings and 130 tests passed; latest browser CI and physical device verification pending.

## Follow-up: paired confidence and raise-to presentation

- Prior regression 52384659255 passed. Both layout jobs of 52384659256 reached the capped-call sensitivity fixture and timed out at the exact Opponent accessible label; earlier payout and pot-fraction checks did not report failures before that point. Explicit aria-label added; new execution is required to confirm.
- New browser assertions check raw additional-size slider, derived street-total preview in chips and BB, paired confidence table on the capped call, and sensitivity selection. Local build, 135 tests and lint (existing warnings) passed; browser rerun, deployment and physical tablet validation pending.

## Follow-up: broader sensitivity and response predictions

- Previous regression 52388441458 passed. Both browsers in layout run 52388441413 reached sensitivity clear, then reported one result still mounted rather than zero. The updated event explicitly clears the result, guards rendering by active selection, and waits for detachment in the test. Earlier raise-to and paired confidence assertions passed before that failure.
- Browser assertions cover selected-size bar normalization on a seeded heads-up opening, conditional/reach labels for capped-call seats, aggression sensitivity result and unavailable sizing mode on river, and read-only pot ledger. Engine fixtures cover normalized probabilities, exact size selection, checks versus calls, future-only sizing effect and matched aggression response changes. Local build, lint (existing warnings) and 138 tests passed. New cross-browser CI and physical tablet tests pending.

## Follow-up: persistent sizing and opponent focus

- Prior regression 52449884440 passed. Both Chromium and WebKit layout jobs (52449884564) reached the river sizing-option assertion. Local Chromium reproduced the discrepancy: the native HTML option's disabled property was true, while Playwright's generic isDisabled returned false. The regression now checks the native property.
- A focused local Chromium smoke test at 390px passed the sizing slider edit and session reload, restored three-seat roster and per-seat bias, keyboard seat focus, prediction-row focus/clear, unchanged comparison text, and hidden-card invariant. Added corresponding automated cross-browser assertions; full viewport/browser matrix and physical-device review remain pending.


## Follow-up: simplified poker-first coach

- Prior regression 52457284553 passed; Chromium layout job 162277446371 timed out at aggression sensitivity's column header, while WebKit job 162277446721 timed out waiting for a 340ms collection node. Use explicit column scope and header text for the former and observe real collection-node insertions before the action for the latter. Neither is claimed fixed across both browsers until rerun.
- Focused Chromium smoke at 390/1920px verified the recommendation, collapsed numerical diagnostics and selected-response disclosure, capped-call eligibility, focus preserving EV and hidden information, and the aggression sensitivity result. A separate deterministic 390px river nuts fixture displayed Bet pot with a value rationale; Set suggested size changed the slider without changing the pot. Latest full viewport matrix, WebKit verification and physical-device review remain pending.
