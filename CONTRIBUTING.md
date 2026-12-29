# Contributing

Issues and pull requests are welcome.

A few boundaries, so a patch does not quietly change the trainer:

- Levels 1–6 are a teaching engine. They are supposed to miss things.
  Do not "fix" them into a stronger search, and do not make them load
  Stockfish.
- Levels 7 and 8 are Stockfish (lite, single-thread, no SharedArrayBuffer,
  no COOP/COEP). Keep the fallback to level 6 when the wasm fails.
- Do not relicense Stockfish, chess.js, or the piece drawings. The split
  in `LICENSE` is intentional: our code is CC0, Stockfish stays GPL-3.0.
- The interface is English and Brazilian Portuguese. A new language is a
  new catalog in `src/i18n/` plus a registration in `index.ts`.
  English is the first paint and the fallback, matching `index.html`.
- Progress lives in `localStorage` under `casa-de-xadrez-v1`. Keep that key
  unless you are deliberately breaking saved games.

Local check:

```bash
npm ci
npm run build
npm run dev
```
