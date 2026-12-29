export type SideCode = "w" | "b";
export type LevelId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type LevelCopy = {
  name: string;
  motto: string;
  knows: readonly string[];
  doesnt: readonly string[];
  practice: string;
};

/** One catalog per language. A new language implements this and is registered. */
export type Dictionary = {
  /** Native name, shown in the language menu. */
  languageName: string;
  /** Short code, shown on the closed control. */
  short: string;
  meta: { title: string; description: string };
  brand: { tagline: string; name: string };
  legal: { source: string; own: string; engine: string };
  language: string;
  levelsWon: string;
  levelMark: (name: string, won: boolean) => string;
  soundOn: string;
  soundOff: string;
  plaque: { start: string; thinking: string; check: string; turn: string };
  status: {
    setup: string;
    thinking: (name: string) => string;
    check: string;
    turn: (side: SideCode) => string;
  };
  promote: string;
  cancel: string;
  you: string;
  intro: string;
  side: (side: SideCode) => string;
  suggest: (name: string) => string;
  allBeaten: (name: string) => string;
  wins: (n: number) => string;
  knows: string;
  misses: string;
  practice: string;
  moves: string;
  start: (side: SideCode) => string;
  undo: string;
  resign: string;
  confirmLoss: string;
  no: string;
  rematch: string;
  newGame: string;
  moveUp: (name: string) => string;
  result: {
    resignedTitle: string;
    resignedDetail: string;
    mateTitle: string;
    mateWinFinal: string;
    mateWin: (name: string) => string;
    mateLoss: (name: string) => string;
    stalemateTitle: string;
    stalemateDetail: string;
    repetitionTitle: string;
    repetitionDetail: string;
    fiftyTitle: string;
    fiftyDetail: string;
    materialTitle: string;
    materialDetail: string;
    drawTitle: string;
    drawDetail: string;
  };
  captured: (label: string, color: SideCode, names: string) => string;
  pieceName: (type: string) => string;
  pieceLabel: (type: string, color: SideCode) => string;
  san: (san: string) => string;
  levels: Record<LevelId, LevelCopy>;
};

export type Messages = Dictionary;
