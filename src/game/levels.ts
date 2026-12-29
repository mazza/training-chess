export type EvalMode = "material" | "pst" | "full";
export type LevelKind = "hungry" | "greedy" | "cautious" | "search" | "stockfish";
export type TieBreak = "none" | "develop" | "close";

/** Engine parameters only. The teaching copy lives in `src/i18n/` and must stay true to these. */
export type Level = {
  id: number;
  kind: LevelKind;
  depth: number;
  mode: EvalMode;
  budgetMs: number;
  tie: TieBreak;
  /** When tie is "close", randomize among root moves within this many centipawns. */
  closeCp: number;
  /** Stockfish only. When true, `elo` caps the engine. */
  limitStrength?: boolean;
  elo?: number;
};

export const LEVELS: Level[] = [
  { id: 1, kind: "hungry", depth: 0, mode: "material", budgetMs: 0, tie: "none", closeCp: 0 },
  { id: 2, kind: "greedy", depth: 0, mode: "material", budgetMs: 0, tie: "none", closeCp: 0 },
  { id: 3, kind: "cautious", depth: 0, mode: "material", budgetMs: 0, tie: "none", closeCp: 0 },
  { id: 4, kind: "search", depth: 2, mode: "material", budgetMs: 800, tie: "develop", closeCp: 0 },
  { id: 5, kind: "search", depth: 3, mode: "pst", budgetMs: 1400, tie: "close", closeCp: 12 },
  { id: 6, kind: "search", depth: 4, mode: "full", budgetMs: 2000, tie: "close", closeCp: 6 },
  { id: 7, kind: "stockfish", depth: 0, mode: "full", budgetMs: 1100, tie: "none", closeCp: 0, limitStrength: true, elo: 1750 },
  { id: 8, kind: "stockfish", depth: 0, mode: "full", budgetMs: 1650, tie: "none", closeCp: 0, limitStrength: false },
];

export function levelById(id: number): Level {
  return LEVELS.find((level) => level.id === id) ?? LEVELS[0]!;
}
