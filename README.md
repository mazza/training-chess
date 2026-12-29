# Training Chess

[**Play**](https://mazza.github.io/training-chess/)

A chess trainer against the computer. Eight opponents. Each one tells you what it already understands and what it still cannot see, from the first capture up to Stockfish.

![Training Chess, English interface](docs/tela.png)

## Play

Open the [site](https://mazza.github.io/training-chess/). Pick a color and a level. Drag a piece, or tap the source square and then the target. Tap the same piece again to let go.

The record stays in this browser (`localStorage`, key `casa-de-xadrez-v1`). There is no account. A different device does not carry the record.

English is the first paint and the fallback. Brazilian Portuguese follows when the browser asks for `pt`. The selector switches language at any time. In Portuguese the title is *Xadrez* and the tagline is *Treinando Xadrez*.

## Levels

| | Name | What you face |
| --- | --- | --- |
| 1 | Recruit | Captures only what it can reach. |
| 2 | Collector | Starts to want material. |
| 3 | Cautious | Steps back from a bad trade. |
| 4 | Accountant | Counts material more carefully. |
| 5 | Apprentice | A short search, still with holes. |
| 6 | Club | The ceiling of the teaching engine. |
| 7 | Tournament | Stockfish 19 lite, strength capped near 1750, about 1.1 s. |
| 8 | Master | The same Stockfish, no Elo cap, about 1.6 s. |

Levels 1–6 never download the WebAssembly. Stockfish is loaded only on 7 and 8: lite, one thread, no `SharedArrayBuffer`, no COOP/COEP headers. If the file fails to load, that game continues on level 6 and does not retry until the next game.

## Run it

Node 22.

```bash
npm ci
npm run dev
```

Serves `http://127.0.0.1:5173`.

```bash
npm run build
npm run preview
```

A local build uses `/` as the base. The published site is served from `/training-chess/`.

## Layout

- React 19 and Vite. The game runs entirely in the browser.
- [chess.js](https://github.com/jhlywa/chess.js) 1.4.0 owns the rules.
- Levels 1–6 are our own negamax, in a worker (`src/game/search.ts`).
- Levels 7–8 speak UCI to Stockfish (`src/game/stockfish.ts`): `uci`, `ucinewgame`, `position`, `go movetime`.
- Pieces: the Meridian set, public domain, by Martin Sedlák.
- `src/i18n/` is typed English and Brazilian Portuguese. English is the first paint and the fallback.

## License

Not a single license.

**The game we wrote is CC0 1.0.** Teaching engine, board, translations, sounds. Text in [`LICENSES/CC0-1.0.txt`](LICENSES/CC0-1.0.txt). You may use it, including in a closed-source program, as long as you do **not** ship it together with Stockfish.

**Stockfish is GPL-3.0 and remains GPL-3.0.** The CC0 dedication does not reach the engine, the wasm, or the [stockfish.js](https://github.com/nmrugg/stockfish.js) port. The license text is [`third_party/stockfish/COPYING.txt`](third_party/stockfish/COPYING.txt).

**The published site combines the two, so that combination is distributed under GPL-3.0.** If you redistribute the site, or a fork that still loads Stockfish, you must keep the notices and offer the corresponding source: this repository at the build commit, the lockfile pin `stockfish@19.0.2`, and the upstream Stockfish and stockfish.js sources.

chess.js is BSD-2-Clause. The full split is in [`LICENSE`](LICENSE).

## Credits

Daniel de Mazza C. Mendes. The Stockfish authors. Nathan Rugg and stockfish.js. Jeff Hlywa, chess.js. Martin Sedlák, Meridian pieces.
