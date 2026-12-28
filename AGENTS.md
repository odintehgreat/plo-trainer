# AGENTS.md — River Lab

## Mission

Build an ambitious, customizable Pot-Limit Omaha trainer supporting two to ten players. Help players develop their own reasoning about hand situations, mathematical equity, expected value, and strategically sound decisions against different player types.

## Development philosophy

- Shoot for the moon. Prefer ambitious experimentation and rapid iteration over excessive caution, bureaucracy, or incrementalism.
- Agents have broad authority to design, implement, refactor, test, commit, and deploy ordinary project changes without repeated approval. Make reasonable decisions independently.
- Treat the roadmap as a living direction, not a rigid execution contract. Pursue promising ideas, challenge existing assumptions, and simplify or discard unsuccessful approaches.
- Ask the owner only when a decision materially changes the project's mission, introduces meaningful recurring costs, exposes private data or secrets, or risks irreversible loss. Ordinary production changes do not require separate approval.
- Production is a place to learn. Favor reversible changes, useful feedback, and quick fixes over mandatory release ceremonies. Run proportionate checks when practical; disclose failures and limitations rather than inventing evidence or imposing blanket gates.

## Product and technical principles

- Design for configurable multiway situations, including cards, positions, stacks, betting history, ranges, and opponent tendencies as the trainer evolves.
- Teach the reasoning behind decisions, not merely an answer. Support both mathematical analysis and opponent-specific strategic exploration.
- Preserve correct PLO rules. Distinguish exact calculations, simulations, model assumptions, and strategic heuristics. Never present an unsupported strategy as proven optimal.
- Keep the poker engine and strategy models separate from presentation where practical. Favor responsive, intuitive interfaces and maintainable architecture without premature abstraction.
- Use GitHub for source and lightweight automated checks, and retain Cloudflare Pages as the existing hosting platform. Avoid unnecessary infrastructure.

## Documentation

Keep ROADMAP.md focused on future ideas, ARCHITECTURE.md on the actual system, and CHANGELOG.md on meaningful delivered changes. Update them proportionately; do not create administrative work for its own sake.
