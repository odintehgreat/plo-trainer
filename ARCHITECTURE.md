# Architecture

## Folder structure

```text
src/
  engine/       Pure poker domain types and the equity Web Worker
  components/   Reusable React UI components
  assets/       Static assets
  App.tsx       Sandbox composition and interaction state
  App.css       Sandbox layout and component styling
  index.css     Global styles and design tokens
  main.tsx      React application entry point
```

## Runtime boundaries

- `src/engine/` owns card definitions and poker calculations. The evaluator is
  loaded in `equity.worker.ts`; the UI sends card selections to it and receives
  equity and evaluated-hand descriptions asynchronously.
- `src/components/` contains presentational card and picker components. They
  do not calculate poker results.
- `src/App.tsx` manages the active spot and worker lifecycle, and composes the
  felt table, equity results, and picker.

Equity requests use pi-poker-eval's `PLO` variant with exact results when the
remaining runout count is small, otherwise a seeded Monte Carlo calculation.
