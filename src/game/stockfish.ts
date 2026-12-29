import engineUrl from "stockfish/bin/stockfish-19-lite-single.js?url";
import wasmUrl from "stockfish/bin/stockfish-19-lite-single.wasm?url";
import { levelById } from "./levels";
import type { AiMove } from "./search";

const BOOT_MS = 20_000;
const MOVE_MS = 10_000;

export type StockfishEngine = {
  think(uciMoves: string[], level: number): Promise<AiMove>;
  newGame(): void;
  dispose(): void;
  readonly alive: boolean;
};

/**
 * Single-threaded Stockfish (lite). Loaded only when this function runs,
 * so levels 1–6 never fetch the wasm. No SharedArrayBuffer and no COOP/COEP.
 */
export function createStockfish(): StockfishEngine {
  const worker = new Worker(
    `${import.meta.env.BASE_URL}stockfish-boot.js#${encodeURIComponent(wasmUrl)},${encodeURIComponent(engineUrl)}`,
  );
  let alive = true;
  let fresh = true;
  let booted = false;
  const lines: string[] = [];
  const waiters: Array<(line: string) => void> = [];
  let tail: Promise<void> = Promise.resolve();

  worker.addEventListener("message", (event: MessageEvent<unknown>) => {
    if (typeof event.data !== "string") return;
    for (const raw of event.data.split("\n")) {
      const line = raw.trim();
      if (!line) continue;
      const waiter = waiters.shift();
      if (waiter) waiter(line);
      else lines.push(line);
    }
  });

  function fail(error: Error): never {
    alive = false;
    worker.terminate();
    for (const waiter of waiters.splice(0)) waiter("");
    throw error;
  }

  function send(command: string) {
    worker.postMessage(command);
  }

  function readLine(timeoutMs: number): Promise<string> {
    const queued = lines.shift();
    if (queued) return Promise.resolve(queued);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const index = waiters.indexOf(deliver);
        if (index >= 0) waiters.splice(index, 1);
        reject(new Error("tempo esgotado"));
      }, timeoutMs);
      const deliver = (line: string) => {
        clearTimeout(timer);
        resolve(line);
      };
      waiters.push(deliver);
    });
  }

  async function until(prefix: string, timeoutMs: number): Promise<string> {
    const deadline = performance.now() + timeoutMs;
    while (alive) {
      const left = deadline - performance.now();
      if (left <= 0) fail(new Error("tempo esgotado"));
      const line = await readLine(left);
      if (!alive) fail(new Error("encerrado"));
      if (!line) fail(new Error("encerrado"));
      if (line.startsWith(prefix)) return line;
    }
    fail(new Error("encerrado"));
  }

  async function boot() {
    if (booted) return;
    send("uci");
    await until("uciok", BOOT_MS);
    send("setoption name Hash value 16");
    send("isready");
    await until("readyok", BOOT_MS);
    booted = true;
  }

  async function go(uciMoves: string[], level: number): Promise<AiMove> {
    if (!alive) throw new Error("worker encerrado");
    const spec = levelById(level);
    if (spec.kind !== "stockfish") throw new Error("nível sem Stockfish");
    try {
      await boot();
      if (fresh) {
        fresh = false;
        send("ucinewgame");
        send("isready");
        await until("readyok", MOVE_MS);
      }
      send(
        spec.limitStrength
          ? "setoption name UCI_LimitStrength value true"
          : "setoption name UCI_LimitStrength value false",
      );
      if (spec.limitStrength && spec.elo) send(`setoption name UCI_Elo value ${spec.elo}`);
      send("isready");
      await until("readyok", MOVE_MS);
      const moves = uciMoves.join(" ");
      send(moves ? `position startpos moves ${moves}` : "position startpos");
      send(`go movetime ${spec.budgetMs}`);
      const line = await until("bestmove", MOVE_MS);
      const match = /^bestmove\s+([a-h][1-8])([a-h][1-8])([qrbn])?/i.exec(line);
      if (!match) throw new Error("sem lance");
      const move: AiMove = {
        from: match[1] as AiMove["from"],
        to: match[2] as AiMove["to"],
      };
      if (match[3]) move.promotion = match[3].toLowerCase() as AiMove["promotion"];
      return move;
    } catch (error) {
      if (alive) fail(error instanceof Error ? error : new Error("falha no Stockfish"));
      throw error;
    }
  }

  worker.addEventListener("error", () => {
    if (!alive) return;
    alive = false;
    worker.terminate();
    for (const waiter of waiters.splice(0)) waiter("");
  });

  return {
    get alive() {
      return alive;
    },
    think(uciMoves, level) {
      const run = tail.then(() => go(uciMoves, level));
      tail = run.then(
        () => undefined,
        () => undefined,
      );
      return run;
    },
    newGame() {
      fresh = true;
    },
    dispose() {
      if (!alive) return;
      alive = false;
      try {
        send("quit");
      } catch {
        /* already gone */
      }
      worker.terminate();
      for (const waiter of waiters.splice(0)) waiter("");
    },
  };
}
