import { Chess, type Move, type PieceSymbol, type Square } from "chess.js";
import { levelById, type EvalMode, type Level } from "./levels.ts";

export type AiMove = {
  from: Square;
  to: Square;
  promotion?: "q" | "r" | "b" | "n";
};

const MAT: Record<PieceSymbol, number> = {
  p: 100,
  n: 300,
  b: 300,
  r: 500,
  q: 900,
  k: 0,
};

const MATE = 100_000;
const MATE_BOUND = MATE - 1000;

/** Mate scores stored in the TT are distances from the node, not from the root. */
function toTT(score: number, ply: number): number {
  if (score > MATE_BOUND) return score + ply;
  if (score < -MATE_BOUND) return score - ply;
  return score;
}

function fromTT(score: number, ply: number): number {
  if (score > MATE_BOUND) return score - ply;
  if (score < -MATE_BOUND) return score + ply;
  return score;
}

/**
 * Piece-square tables, index 0 = rank 8 (same as chess.js `board()` rows).
 * Values are from White's point of view; Black mirrors the rank.
 */
const PST: Record<Exclude<PieceSymbol, "k">, number[][]> = {
  p: [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [50, 50, 50, 50, 50, 50, 50, 50],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [5, 5, 10, 25, 25, 10, 5, 5],
    [0, 0, 0, 20, 20, 0, 0, 0],
    [5, -5, -10, 0, 0, -10, -5, 5],
    [5, 10, 10, -20, -20, 10, 10, 5],
    [0, 0, 0, 0, 0, 0, 0, 0],
  ],
  n: [
    [-50, -40, -30, -30, -30, -30, -40, -50],
    [-40, -20, 0, 0, 0, 0, -20, -40],
    [-30, 0, 10, 15, 15, 10, 0, -30],
    [-30, 5, 15, 20, 20, 15, 5, -30],
    [-30, 0, 15, 20, 20, 15, 0, -30],
    [-30, 5, 10, 15, 15, 10, 5, -30],
    [-40, -20, 0, 5, 5, 0, -20, -40],
    [-50, -40, -30, -30, -30, -30, -40, -50],
  ],
  b: [
    [-20, -10, -10, -10, -10, -10, -10, -20],
    [-10, 0, 0, 0, 0, 0, 0, -10],
    [-10, 0, 5, 10, 10, 5, 0, -10],
    [-10, 5, 5, 10, 10, 5, 5, -10],
    [-10, 0, 10, 10, 10, 10, 0, -10],
    [-10, 10, 10, 10, 10, 10, 10, -10],
    [-10, 5, 0, 0, 0, 0, 5, -10],
    [-20, -10, -10, -10, -10, -10, -10, -20],
  ],
  r: [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [5, 10, 10, 10, 10, 10, 10, 5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [0, 0, 0, 5, 5, 0, 0, 0],
  ],
  q: [
    [-20, -10, -10, -5, -5, -10, -10, -20],
    [-10, 0, 0, 0, 0, 0, 0, -10],
    [-10, 0, 5, 5, 5, 5, 0, -10],
    [-5, 0, 5, 5, 5, 5, 0, -5],
    [0, 0, 5, 5, 5, 5, 0, -5],
    [-10, 5, 5, 5, 5, 5, 0, -10],
    [-10, 0, 5, 0, 0, 0, 0, -10],
    [-20, -10, -10, -5, -5, -10, -10, -20],
  ],
};

const KING_MG: number[][] = [
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [20, 20, 0, 0, 0, 0, 20, 20],
  [20, 30, 10, 0, 0, 10, 30, 20],
];

const KING_EG: number[][] = [
  [-50, -40, -30, -20, -20, -30, -40, -50],
  [-30, -20, -10, 0, 0, -10, -20, -30],
  [-30, -10, 20, 30, 30, 20, -10, -30],
  [-30, -10, 30, 40, 40, 30, -10, -30],
  [-30, -10, 30, 40, 40, 30, -10, -30],
  [-30, -10, 20, 30, 30, 20, -10, -30],
  [-30, -30, 0, 0, 0, 0, -30, -30],
  [-50, -30, -30, -30, -30, -30, -30, -50],
];

type TTFlag = "e" | "l" | "u";
type TTEntry = {
  depth: number;
  score: number;
  flag: TTFlag;
  from: Square;
  to: Square;
  promotion?: string;
};

type SearchState = {
  mode: EvalMode;
  deadline: number;
  nodes: number;
  abort: boolean;
  tt: Map<string, TTEntry>;
};

function pst(type: Exclude<PieceSymbol, "k">, color: "w" | "b", row: number, col: number): number {
  const r = color === "w" ? row : 7 - row;
  return PST[type][r]![col]!;
}

function kingPst(table: number[][], color: "w" | "b", row: number, col: number): number {
  const r = color === "w" ? row : 7 - row;
  return table[r]![col]!;
}

function asSquare(file: number, rank: number): Square | null {
  if (file < 0 || file > 7 || rank < 1 || rank > 8) return null;
  return (String.fromCharCode(97 + file) + rank) as Square;
}

function evaluate(chess: Chess, mode: EvalMode): number {
  if (chess.isInsufficientMaterial()) return 0;

  const board = chess.board();
  let mat = 0;
  let queens = 0;
  let score = 0;
  const kings: { color: "w" | "b"; row: number; col: number; sq: Square }[] = [];

  for (let row = 0; row < 8; row++) {
    const rank = board[row]!;
    for (let col = 0; col < 8; col++) {
      const piece = rank[col];
      if (!piece) continue;
      let value = MAT[piece.type];
      mat += value;
      if (piece.type === "q") queens += 1;
      if (piece.type === "k") {
        const sq = asSquare(col, 8 - row);
        if (sq) kings.push({ color: piece.color, row, col, sq });
        continue;
      }
      if (mode !== "material") value += pst(piece.type, piece.color, row, col);
      score += piece.color === "w" ? value : -value;
    }
  }

  const endgame = mode === "full" && (queens === 0 || mat <= 3000);
  const kingTable = endgame ? KING_EG : KING_MG;

  if (mode !== "material") {
    for (const king of kings) {
      let value = kingPst(kingTable, king.color, king.row, king.col);
      if (mode === "full") {
        value += pawnShield(board, king.color, king.row, king.col);
        value -= kingRing(chess, king.color, king.sq);
      }
      score += king.color === "w" ? value : -value;
    }
  }

  if (mode === "full") {
    score += passedPawns(board);
  }

  return chess.turn() === "w" ? score : -score;
}

function pawnShield(
  board: ({ type: PieceSymbol; color: "w" | "b" } | null)[][],
  color: "w" | "b",
  row: number,
  col: number,
): number {
  const dir = color === "w" ? -1 : 1;
  let bonus = 0;
  for (const df of [-1, 0, 1]) {
    const r = row + dir;
    const c = col + df;
    if (r < 0 || r > 7 || c < 0 || c > 7) continue;
    const piece = board[r]?.[c];
    if (piece && piece.type === "p" && piece.color === color) bonus += 14;
  }
  return bonus;
}

function kingRing(chess: Chess, color: "w" | "b", sq: Square): number {
  const enemy = color === "w" ? "b" : "w";
  const file = sq.charCodeAt(0) - 97;
  const rank = Number(sq[1]);
  let hits = 0;
  for (let df = -1; df <= 1; df++) {
    for (let dr = -1; dr <= 1; dr++) {
      const target = asSquare(file + df, rank + dr);
      if (!target) continue;
      if (chess.isAttacked(target, enemy)) hits += df === 0 && dr === 0 ? 2 : 1;
    }
  }
  return hits * 6;
}

function passedPawns(board: ({ type: PieceSymbol; color: "w" | "b" } | null)[][]): number {
  let score = 0;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row]?.[col];
      if (!piece || piece.type !== "p") continue;
      const dir = piece.color === "w" ? -1 : 1;
      let passed = true;
      for (let df = -1; df <= 1 && passed; df++) {
        const c = col + df;
        if (c < 0 || c > 7) continue;
        for (let r = row + dir; r >= 0 && r < 8; r += dir) {
          const other = board[r]?.[c];
          if (other && other.type === "p" && other.color !== piece.color) {
            passed = false;
            break;
          }
        }
      }
      if (!passed) continue;
      const steps = piece.color === "w" ? 7 - row : row;
      const bonus = 18 + steps * 10;
      score += piece.color === "w" ? bonus : -bonus;
    }
  }
  return score;
}

const BIG_PAWN = 4;
const EP_CAPTURE = 8;

type RawMove = {
  color: "w" | "b";
  from: number;
  to: number;
  piece: PieceSymbol;
  captured?: PieceSymbol;
  promotion?: PieceSymbol;
  flags: number;
};

/** Internal move generator of chess.js 1.4.0. The package is pinned so these fields stay put. */
type FastChess = {
  _moves: () => RawMove[];
  _makeMove: (move: RawMove) => void;
  _undoMove: () => RawMove | null;
  _incPositionCount: () => void;
  _decPositionCount: (hash: bigint) => void;
  _hash: bigint;
};

function squareOf(index: number): Square {
  const file = index & 7;
  const rank = 8 - (index >> 4);
  return (String.fromCharCode(97 + file) + rank) as Square;
}

function asFast(chess: Chess): FastChess {
  return chess as unknown as FastChess;
}

function rawMoves(chess: Chess): RawMove[] {
  return asFast(chess)._moves();
}

function make(chess: Chess, move: RawMove) {
  const fast = asFast(chess);
  fast._makeMove(move);
  fast._incPositionCount();
}

function unmake(chess: Chess) {
  const fast = asFast(chess);
  const hash = fast._hash;
  fast._undoMove();
  fast._decPositionCount(hash);
}

function rawToAi(move: RawMove): AiMove {
  return {
    from: squareOf(move.from),
    to: squareOf(move.to),
    promotion: move.promotion as AiMove["promotion"],
  };
}

function moveGain(move: Move): number {
  let score = 0;
  if (move.captured) score += MAT[move.captured];
  if (move.promotion) score += MAT[move.promotion] - MAT.p;
  return score;
}

function pick(pool: Move[], rng: () => number): Move {
  const index = Math.floor(rng() * pool.length);
  return pool[Math.min(pool.length - 1, Math.max(0, index))] ?? pool[0]!;
}

function toAi(move: Move): AiMove {
  return {
    from: move.from,
    to: move.to,
    promotion: move.promotion as AiMove["promotion"],
  };
}

function hungry(moves: Move[], rng: () => number): Move {
  const captures = moves.filter((move) => move.captured);
  return pick(captures.length > 0 ? captures : moves, rng);
}

function greedy(moves: Move[], rng: () => number): Move {
  let best = Number.NEGATIVE_INFINITY;
  let pool: Move[] = [];
  for (const move of moves) {
    const score = moveGain(move);
    if (score > best) {
      best = score;
      pool = [move];
    } else if (score === best) pool.push(move);
  }
  return pick(pool, rng);
}

function cautious(chess: Chess, moves: Move[], rng: () => number): Move {
  let best = Number.NEGATIVE_INFINITY;
  let pool: Move[] = [];
  for (const move of moves) {
    let score = moveGain(move);
    chess.move(move);
    const replies = chess.moves({ verbose: true });
    for (const reply of replies) {
      if (!reply.captured) continue;
      chess.move(reply);
      const still = chess.get(move.to);
      const lost = !still || still.color !== move.color;
      chess.undo();
      if (lost) {
        score -= MAT[move.promotion ?? move.piece];
        break;
      }
    }
    chess.undo();
    if (score > best) {
      best = score;
      pool = [move];
    } else if (score === best) pool.push(move);
  }
  return pick(pool, rng);
}

function developScore(move: RawMove): number {
  const from = squareOf(move.from);
  const to = squareOf(move.to);
  const home = move.color === "w" ? "1" : "8";
  const pawnHome = move.color === "w" ? "2" : "7";
  let score = 0;
  if ((move.piece === "n" || move.piece === "b") && from[1] === home) score += 4;
  if (move.piece === "p" && from[1] === pawnHome && (to[0] === "d" || to[0] === "e")) {
    score += 5;
    if (move.flags & BIG_PAWN) score += 2;
  }
  if (move.piece === "q") score -= 3;
  if (move.piece === "k") score -= 4;
  return score;
}

function orderScore(move: RawMove, hint: TTEntry | undefined): number {
  let score = 0;
  const from = squareOf(move.from);
  const to = squareOf(move.to);
  if (hint && hint.from === from && hint.to === to && (hint.promotion ?? undefined) === move.promotion) {
    score += 50_000;
  }
  if (move.captured) score += 10 * MAT[move.captured] - MAT[move.piece];
  if (move.promotion) score += 800;
  if (move.flags & EP_CAPTURE) score += 90;
  return score;
}

function tick(state: SearchState): boolean {
  state.nodes += 1;
  if ((state.nodes & 511) === 0 && performance.now() > state.deadline) state.abort = true;
  return state.abort;
}

function qsearch(chess: Chess, state: SearchState, alpha: number, beta: number, ply: number, qply: number): number {
  if (tick(state)) return evaluate(chess, state.mode);

  const moves = rawMoves(chess);
  if (moves.length === 0) return chess.isCheck() ? -MATE + ply : 0;
  if (chess.isDrawByFiftyMoves() || chess.isThreefoldRepetition()) return 0;

  const inCheck = chess.isCheck();
  if (!inCheck) {
    const stand = evaluate(chess, state.mode);
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
  }

  if (qply >= 4) return evaluate(chess, state.mode);

  const forcing = inCheck ? moves : moves.filter((move) => move.captured || move.promotion);
  if (!inCheck && forcing.length === 0) return alpha;

  forcing.sort((a, b) => orderScore(b, undefined) - orderScore(a, undefined));
  for (const move of forcing) {
    if (state.abort) return alpha;
    make(chess, move);
    const score = -qsearch(chess, state, -beta, -alpha, ply + 1, qply + 1);
    unmake(chess);
    if (score >= beta) return score;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

function negamax(chess: Chess, state: SearchState, depth: number, alpha: number, beta: number, ply: number): number {
  if (tick(state)) return evaluate(chess, state.mode);
  if (depth === 0) return qsearch(chess, state, alpha, beta, ply, 0);

  const hash = chess.hash();
  const stored = state.tt.get(hash);

  if (chess.isDrawByFiftyMoves() || chess.isThreefoldRepetition()) {
    const terminal = rawMoves(chess);
    if (terminal.length === 0) return chess.isCheck() ? -MATE + ply : 0;
    return 0;
  }

  if (stored && stored.depth >= depth) {
    const score = fromTT(stored.score, ply);
    if (stored.flag === "e") return score;
    if (stored.flag === "l" && score >= beta) return score;
    if (stored.flag === "u" && score <= alpha) return score;
  }

  const moves = rawMoves(chess);
  if (moves.length === 0) return chess.isCheck() ? -MATE + ply : 0;

  const alphaStart = alpha;
  moves.sort((a, b) => orderScore(b, stored) - orderScore(a, stored));

  let best = Number.NEGATIVE_INFINITY;
  let bestMove = moves[0]!;
  for (const move of moves) {
    if (state.abort) break;
    make(chess, move);
    const score = -negamax(chess, state, depth - 1, -beta, -alpha, ply + 1);
    unmake(chess);
    if (state.abort) break;
    if (score > best) {
      best = score;
      bestMove = move;
    }
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }

  if (!state.abort && best > Number.NEGATIVE_INFINITY) {
    let flag: TTFlag = "u";
    if (best >= beta) flag = "l";
    else if (best > alphaStart) flag = "e";
    state.tt.set(hash, {
      depth,
      score: toTT(best, ply),
      flag,
      from: squareOf(bestMove.from),
      to: squareOf(bestMove.to),
      promotion: bestMove.promotion,
    });
  }

  return best === Number.NEGATIVE_INFINITY ? evaluate(chess, state.mode) : best;
}

type Scored = { move: RawMove; score: number; exact: boolean };

function searchRoot(
  chess: Chess,
  state: SearchState,
  depth: number,
  spread: number,
): { scored: Scored[]; complete: boolean } {
  const moves = rawMoves(chess);
  const hint = state.tt.get(chess.hash());
  moves.sort((a, b) => orderScore(b, hint) - orderScore(a, hint));

  const scored: Scored[] = [];
  let alpha = Number.NEGATIVE_INFINITY;
  const beta = Number.POSITIVE_INFINITY;
  let complete = true;
  // Shallow depths stay on a full window so equal-material ties are real
  // scores (level 4, the Accountant, breaks those ties by development).
  const fullWindow = depth <= 3;

  for (const move of moves) {
    if (state.abort) {
      complete = false;
      break;
    }
    const bound = alpha;
    const windowAlpha = fullWindow ? Number.NEGATIVE_INFINITY : alpha;
    make(chess, move);
    const score = -negamax(chess, state, depth - 1, -beta, -windowAlpha, 1);
    unmake(chess);
    if (state.abort) {
      complete = false;
      break;
    }
    const exact = fullWindow || bound === Number.NEGATIVE_INFINITY || score > bound;
    scored.push({ move, score, exact });
    if (score > alpha) alpha = score;
  }

  scored.sort((a, b) => b.score - a.score);

  // A narrow window only proves an upper bound. Re-search moves that might
  // still sit inside the randomization band, so level 6 can vary among them.
  if (complete && spread > 0) {
    const top = scored[0]?.score ?? 0;
    if (Math.abs(top) < MATE_BOUND) {
      const floor = top - spread - 1;
      for (const item of scored) {
        if (item.exact || top - item.score > spread) continue;
        if (state.abort || performance.now() > state.deadline) break;
        make(chess, item.move);
        const score = -negamax(chess, state, depth - 1, Number.NEGATIVE_INFINITY, -floor, 1);
        unmake(chess);
        if (state.abort) break;
        item.score = score;
        item.exact = score > floor;
      }
      scored.sort((a, b) => b.score - a.score);
    }
  }

  const best = scored[0];
  if (best && complete && !state.abort) {
    state.tt.set(chess.hash(), {
      depth,
      score: toTT(best.score, 0),
      flag: "e",
      from: squareOf(best.move.from),
      to: squareOf(best.move.to),
      promotion: best.move.promotion,
    });
  }

  return { scored, complete };
}

function chooseSearch(chess: Chess, level: Level, rng: () => number): AiMove {
  const moves = rawMoves(chess);
  const state: SearchState = {
    mode: level.mode,
    deadline: performance.now() + Math.max(40, level.budgetMs),
    nodes: 0,
    abort: false,
    tt: new Map(),
  };

  let bestList: Scored[] = moves.map((move) => ({ move, score: 0, exact: true }));
  const maxDepth = Math.max(1, level.depth);
  let reached = 0;

  for (let depth = 1; depth <= maxDepth; depth++) {
    if (performance.now() > state.deadline && depth > 1) break;
    state.abort = false;
    const result = searchRoot(chess, state, depth, level.tie === "close" ? level.closeCp : 0);
    if (result.scored.length === 0 || !result.complete) break;
    bestList = result.scored;
    reached = depth;
    const top = bestList[0]?.score ?? 0;
    if (Math.abs(top) > MATE - 500) break;
    if (performance.now() > state.deadline) break;
  }

  if (typeof process !== "undefined" && process.env.CHESS_DEBUG) {
    console.log(
      `L${level.id} reached ${reached}/${maxDepth} nodes ${state.nodes} ${bestList
        .slice(0, 8)
        .map((item) => `${squareOf(item.move.from)}${squareOf(item.move.to)}:${item.score}`)
        .join(" ")}`,
    );
  }

  const topScore = bestList[0]?.score ?? 0;
  let pool = bestList.filter((item) => item.exact);
  if (pool.length === 0) pool = bestList;
  if (level.tie === "develop") {
    const equal = pool.filter((item) => item.score === topScore);
    const source = equal.length > 0 ? equal : pool;
    let bestDev = Number.NEGATIVE_INFINITY;
    let devPool: Scored[] = [];
    for (const item of source) {
      const dev = developScore(item.move);
      if (dev > bestDev) {
        bestDev = dev;
        devPool = [item];
      } else if (dev === bestDev) devPool.push(item);
    }
    pool = devPool.length > 0 ? devPool : source;
  } else if (level.tie === "close" && Math.abs(topScore) < MATE_BOUND) {
    const window = pool.filter((item) => topScore - item.score <= level.closeCp);
    if (window.length > 0) pool = window;
  } else {
    const equal = pool.filter((item) => item.score === topScore);
    if (equal.length > 0) pool = equal;
  }

  const index = Math.min(pool.length - 1, Math.max(0, Math.floor(rng() * pool.length)));
  return rawToAi(pool[index]!.move);
}

/**
 * Pick a move for `levelId`. Restores `chess` to the position it was given.
 * `rng` defaults to Math.random; tests can pass () => 0 to take the first tied move.
 */
export function chooseMove(chess: Chess, levelId: number, rng: () => number = Math.random): AiMove {
  const level = levelById(levelId);
  const guard = chess.history().length;
  try {
    const moves = chess.moves({ verbose: true });
    if (moves.length === 0) throw new Error("sem lances legais");
    let move: AiMove;
    if (level.kind === "hungry") move = toAi(hungry(moves, rng));
    else if (level.kind === "greedy") move = toAi(greedy(moves, rng));
    else if (level.kind === "cautious") move = toAi(cautious(chess, moves, rng));
    else if (level.kind === "search") move = chooseSearch(chess, level, rng);
    else throw new Error("nível sem motor próprio");
    return move;
  } finally {
    while (chess.history().length > guard) chess.undo();
  }
}
