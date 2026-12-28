# Development instructions

- Read ROADMAP.md, ARCHITECTURE.md and CHANGELOG.md before substantive changes.
- Discuss proposed features and architectural changes with the owner before implementation; roadmap entries alone do not authorize work.
- Keep poker calculations separate from presentation. Preserve responsive background processing and correct PLO rules (exactly two hole cards and three board cards).
- Prefer small, maintainable changes and reuse existing functionality rather than duplicating it.
- Run applicable build, lint and behavioral checks; report actual results and any unverified behavior.
- Update ARCHITECTURE.md for architectural changes and CHANGELOG.md for delivered changes. Keep ROADMAP.md focused on future work.
- Preserve unrelated changes; do not commit secrets or generated dependencies.
