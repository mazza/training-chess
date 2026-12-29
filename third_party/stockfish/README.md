# Stockfish (not our code)

This directory does not contain the engine. It keeps the license we have
to ship with it.

The app loads the lite single-threaded WebAssembly build from the npm
package `stockfish@19.0.2`:

- `stockfish/bin/stockfish-19-lite-single.js`
- `stockfish/bin/stockfish-19-lite-single.wasm`

That package is Stockfish 19 compiled to WASM by
[stockfish.js](https://github.com/nmrugg/stockfish.js) (Nathan Rugg).
Stockfish itself lives at
[official-stockfish/Stockfish](https://github.com/official-stockfish/Stockfish).

Both are **GPL-3.0**. `COPYING.txt` is the license text that ships inside
the npm package. Do not relicense these files, and do not drop this notice
when you redistribute the built site.

Levels 1–6 never download the wasm. Levels 7 and 8 do.
