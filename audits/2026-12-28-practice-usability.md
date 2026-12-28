# Practice usability source audit

Scope: React components and CSS, not rendered browser testing. Previous CI for d760e457ce53649248c6d2176c02dbfa3e0e0ef8 passed.

- Narrow viewport: smaller cards below 380px, wrapping community cards, bounded grid children.
- Input: 44px quiz labels, native radio controls, labeled reasoning field, visible existing keyboard focus.
- Motion: existing reduced-motion guard; fallback if Web Animations API is unavailable.
- Coaching: optional prediction before model feedback; no forced actual action.

Outstanding: verify 2, 6 and 10 seats at 320, 390, 820 and 1440px; keyboard navigation, all-in runout, refresh, and reduced motion in a real browser. No claim of visual pass.
