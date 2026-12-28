# River Lab

Browser-based four-card PLO equity laboratory for 2–10 players. [Open the app](https://plo-trainer-a5o.pages.dev/).

Configure seats, hero, dealer, known or random hole cards, board and dead cards. Choose Fast (5k), Standard (30k) or High precision (100k) simulation quality. Exact results are used where supported; sampled results show a conservative per-player sampling bound. No betting or opponent ranges yet.

## Development

Use Node 24. Run `npm ci`, `npm run dev`, `npm test`, `npm run lint`, and `npm run build`. GitHub Actions runs regression checks on pushes and pull requests; Cloudflare Pages hosts production.

See [AGENTS.md](AGENTS.md), [ROADMAP.md](ROADMAP.md), [ARCHITECTURE.md](ARCHITECTURE.md), and [CHANGELOG.md](CHANGELOG.md).
