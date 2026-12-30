# AGENTS.md — PLOmetry

## Mission

Build an ambitious, customizable Pot-Limit Omaha trainer supporting two to ten players. Help players develop their own reasoning about hand situations, mathematical equity, expected value, and strategically sound decisions against different player types. Prioritize the end-to-end playable training experience: simulated tables of two to ten players, contextual feedback on strong candidate actions, and prompts to interpret opponents’ moves. Preserve independent reasoning and distinguish model-based suggestions from proven optimal play.

## Development philosophy

- Shoot for the moon. Prefer ambitious experimentation and rapid iteration over excessive caution, bureaucracy, or incrementalism.
- Agents have broad authority to design, implement, refactor, test, commit, and deploy ordinary project changes without repeated approval. Make reasonable decisions independently.
- The practice baseline is established. Prioritize backend opponent-profile realism, auditable behavior on every street, reproducible comparisons and opponent-aware coaching. Keep the interface compact; add visual controls mainly to expose useful evidence.
- Treat the roadmap as a living direction, not a rigid execution contract. Pursue promising ideas, challenge existing assumptions, and simplify or discard unsuccessful approaches.
- Ask the owner only when a decision materially changes the project's mission, introduces meaningful recurring costs, exposes private data or secrets, or risks irreversible loss. Ordinary production changes do not require separate approval.
- Production is a place to learn. Favor reversible changes, useful feedback, and quick fixes over mandatory release ceremonies. Run proportionate checks when practical; disclose failures and limitations rather than inventing evidence or imposing blanket gates.

## Product and technical principles

- Design for configurable multiway situations, including cards, positions, stacks, betting history, ranges, and opponent tendencies as the trainer evolves.
- Teach the reasoning behind decisions, not merely an answer. Support both mathematical analysis and opponent-specific strategic exploration.
- Preserve correct PLO rules. Measure real legal opportunities, not just configured aggression weights; verify each archetype with matched decision tests, independent simulation seeds and held-out authorized histories when available. Flag sparse or contradictory behavior instead of claiming realism. Distinguish exact calculations, simulations, model assumptions, and strategic heuristics. Never present an unsupported strategy as proven optimal.
- Keep live practice visually comparable to a commercial poker client: table and actions first, compact situation-specific coaching second. Lead the live coach with one poker-native suggested action and a short plain-English reason; label tentative preferences honestly. Keep methodology, setup and advanced diagnostics behind optional disclosures; keep material uncertainty and errors visible.
- Keep the poker engine and strategy models separate from presentation where practical. Favor responsive, intuitive interfaces and maintainable architecture without premature abstraction.
- Use GitHub for source and lightweight automated checks, and retain Cloudflare Pages as the existing hosting platform. Avoid unnecessary infrastructure.

## Documentation

Keep ROADMAP.md focused on future ideas, ARCHITECTURE.md on the actual system, and CHANGELOG.md on meaningful delivered changes. Update them proportionately; do not create administrative work for its own sake.

Keep AGENTS.md concise: target no more than 150 lines and enforce a hard maximum of 250 lines, including blank lines. Before exceeding the limit, consolidate redundant instructions or relocate project details to ARCHITECTURE.md, ROADMAP.md, CHANGELOG.md, design/ or audits/ as appropriate. Add permanent instructions only for recurring problems or genuinely important project-wide expectations; do not turn isolated mistakes into standing rules.

## Closing every implementation

After completing any implementation, end the summary with two concise, actionable recommendations:

- **Next roadmap item:** Consult the current ROADMAP.md and identify the most useful next incremental development item, including its milestone ID where applicable. In 1–2 plain-English sentences, explain how you would get started and what the first useful deliverable would be. Consider dependencies and actual project progress rather than blindly following numerical order.
- **Might be nice to:** Suggest one worthwhile opportunity beyond the immediate roadmap step, drawing on what you learned during implementation. It may add functionality, improve architecture, refine UI/UX, address a bug, strengthen correctness, or improve performance. Briefly explain why it would be valuable and how you would approach it.

Keep both recommendations specific, grounded in the current project, and free of unnecessary technical jargon. Favor genuinely useful ideas over filler, and do not turn these recommendations into approval gates or mandatory additional work.
