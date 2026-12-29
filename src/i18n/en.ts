import type { Messages } from "./types";

const PIECES: Record<string, string> = {
  p: "pawn",
  n: "knight",
  b: "bishop",
  r: "rook",
  q: "queen",
  k: "king",
};

export const en = {
  languageName: "English",
  short: "EN",
  meta: {
    title: "Chess",
    description:
      "Training Chess. A simple game against the computer, to learn by playing. Eight opponents, from the one that only captures what it can reach up to a master engine, each one saying what it knows — and what it still cannot see.",
  },
  brand: { tagline: "Training Chess", name: "Chess" },
  legal: { source: "Source", own: "Game code CC0", engine: "Stockfish GPL-3.0" },
  language: "Language",
  levelsWon: "Levels beaten",
  levelMark: (name, won) => (won ? `${name}, beaten` : name),
  soundOn: "Turn sound off",
  soundOff: "Turn sound on",
  plaque: {
    start: "Starting position",
    thinking: "Computer thinking…",
    check: "Check",
    turn: "Your turn",
  },
  status: {
    setup: "Pick a color and read what each opponent can do.",
    thinking: (name) => `${name} is choosing a move.`,
    check: "Your king is in check. Only moves that get out of it count.",
    turn: (side) =>
      side === "w"
        ? "White to move. Tap a piece, then a square."
        : "Black to move. Tap a piece, then a square.",
  },
  promote: "Promote the pawn to",
  cancel: "Cancel",
  you: "You",
  intro:
    "The rules are the same at all eight levels. What changes is judgment — and each text says exactly what the opponent knows and what it still cannot see.",
  side: (side) => (side === "w" ? "White" : "Black"),
  suggest: (name) => `Beat ${name} before moving up. You can skip, if you want.`,
  allBeaten: (name) => `You have already beaten all eight. ${name} is still here for another game.`,
  wins: (n) => (n <= 0 ? "no wins" : n === 1 ? "1 win" : `${n} wins`),
  knows: "What it knows",
  misses: "What it misses",
  practice: "How to practice",
  moves: "Moves",
  start: (side) => (side === "w" ? "Start with white" : "Start with black"),
  undo: "Undo move",
  resign: "Resign",
  confirmLoss: "Confirm loss",
  no: "No",
  rematch: "Rematch",
  newGame: "New game",
  moveUp: (name) => `Move up to ${name}`,
  result: {
    resignedTitle: "You resigned",
    resignedDetail: "This game counts as a loss at this level. Rematch whenever you like.",
    mateTitle: "Checkmate",
    mateWinFinal:
      "You beat Master. There is no stronger opponent on this board. From here the work is yours: longer calculation, endgames, and openings.",
    mateWin: (name) =>
      `${name} had no way out. The next one knows one thing more — read what changes before you move up.`,
    mateLoss: (name) =>
      `${name} closed the game. The loss almost always came from what this level knows how to do, not from a hidden trick.`,
    stalemateTitle: "Stalemate",
    stalemateDetail:
      "The king is not in check, but there is no legal move. That is a draw, not a win — a classic mistake when you are ahead.",
    repetitionTitle: "Threefold repetition",
    repetitionDetail: "The same position appeared three times. Draw.",
    fiftyTitle: "Fifty-move rule",
    fiftyDetail: "Fifty moves with no capture and no pawn move. Draw.",
    materialTitle: "Insufficient material",
    materialDetail: "There is not enough material to force mate. A technical draw.",
    drawTitle: "Draw",
    drawDetail: "The game ended in a draw.",
  },
  captured: (label, color, names) =>
    `${label}, captured ${color === "w" ? "white" : "black"} pieces: ${names || "none"}`,
  pieceName: (type) => PIECES[type] ?? "piece",
  pieceLabel: (type, color) => `${color === "w" ? "white" : "black"} ${PIECES[type] ?? "piece"}`,
  san: (san) => san,
  levels: {
    1: {
      name: "Recruit",
      motto: "Moves the pieces and captures whatever is in reach.",
      knows: [
        "The board enforces the rules for both sides: an illegal move, castling through check, or leaving the king in check simply does not happen.",
        "If any capture is legal, it captures. It does not matter whether that is a pawn or a queen, or whether its own piece is left hanging.",
        "If there is nothing to capture, it picks any legal move at random — king, queen, or whatever promotion.",
      ],
      doesnt: [
        "It does not know the value of the pieces.",
        "It does not look at the next move.",
        "It does not develop, look for check, or castle on purpose. If it castles, that was the random draw.",
      ],
      practice:
        "Put one of your pieces, protected, in its way. It captures, you recapture, and the material is yours. Repeat. No combination needed: a defended lure is enough.",
    },
    2: {
      name: "Collector",
      motto: "Always takes the piece of highest value.",
      knows: [
        "It knows the classic values: pawn 1, knight 3, bishop 3, rook 5, queen 9. Knight and bishop are equal.",
        "Among legal captures, it chooses the highest value. If several tie, it draws one at random.",
        "Promoting to a queen counts as a large gain, so it promotes when that is worth more than any capture.",
      ],
      doesnt: [
        "It does not check whether the captured piece is defended. It will give up the queen for a protected pawn if that is the biggest prize.",
        "It does not see your recapture.",
        "With nothing to capture, it moves at random. There is no opening and no plan.",
      ],
      practice:
        "Offer the queen or the rook on a defended square. It cannot resist the value. While there is no lure, develop in peace: it has no plan.",
    },
    3: {
      name: "Cautious",
      motto: "Does not land its own piece in harm's way.",
      knows: [
        "It uses the same values as the Collector.",
        "After imagining the move, it only checks whether you can take the piece it just moved — on the square where it landed, or en passant. If that recapture loses material, it refuses the move.",
        "So the simple lure stops working: a protected queen is no longer a magnet.",
      ],
      doesnt: [
        "It only thinks about the piece it just moved. If the queen is attacked and it pushes a pawn, it does not notice the queen is falling.",
        "It does not see forks, pins, or double attacks. It does not calculate two moves.",
        "Among moves with the same balance, it picks any of them. Center and development do not exist.",
      ],
      practice:
        "Attack two things at once: a knight fork, a skewer, a discovered attack. It will not choose to save the more valuable piece. Pinning a piece against the queen also works — it may step away without understanding the pin.",
    },
    4: {
      name: "Accountant",
      motto: "Sees your reply and settles the exchange.",
      knows: [
        "It calculates two steps: its move and your reply. If the reply is a capture, it follows only captures until the exchange ends.",
        "It understands a fair trade. It does not think it won the rook if your pawn recaptures, and it does not leave a piece en prise.",
        "It sees mate in one. When material is equal, the tie-break prefers a central pawn or a knight and bishop, and avoids bringing out the queen or the king. That is a habit, not an opening. If it still ties, it draws at random.",
      ],
      doesnt: [
        "It does not see a threat that is not a capture yet. The fork you are setting up for the next move goes unnoticed.",
        "It does not judge squares, files, king safety, or pawns.",
        "It does not castle as a plan. It only castles if that is the only way not to lose material.",
      ],
      practice:
        "Prepare a blow that does not capture yet: the knight that will fork king and rook next move, the bishop lining up with the queen. It only reacts once the piece is already falling. Ordinary development already puts you ahead, because in the opening — with nothing to capture — it nearly picks at random.",
    },
    5: {
      name: "Apprentice",
      motto: "Plays short tactics and likes the center.",
      knows: [
        "It calculates three steps: its move, your reply, and one more move of its own. It does not stop an exchange halfway.",
        "It can carry out a short tactic: a fork it plays itself, a piece already en prise, a simple mate in two.",
        "Besides material, it prefers pieces and pawns in the center and the king away from the middle in the opening. A knight on the rim is worth less. Among nearly equal moves, it varies a little.",
      ],
      doesnt: [
        "It does not see a threat that still needs a quiet move. A fork you can play on your turn, it sees. A fork you still have to prepare — the piece is not on the square yet — the count stops before that jump.",
        "King safety is only a table of squares: it does not look at a pawn shield or a piece attacking the castled king.",
        "In the endgame it still leaves the king in the corner. It does not know passed pawns, open files, or opposition.",
      ],
      practice:
        "Do not leave a piece en prise: it takes it, and it also does not fall for a fork that is already set. Win by setting the threat for the following move, or with a plan short calculation cannot measure — an open file, a pawn majority, the king in the center in the endgame.",
    },
    6: {
      name: "Club",
      motto: "Chess from someone who already goes to the club.",
      knows: [
        "It calculates four steps: its move, yours, its move again, and yours. If the search runs past about two seconds, it keeps the best it has found. At the end of the line, it resolves the captures.",
        "It sees a one-move threat: the fork you are about to play, the piece that falls if it ignores it. It also sees what it is preparing itself.",
        "It judges material, the square of each piece, the pawn shield in front of the king, and the passed pawn. In the endgame it brings the king to the center. In the opening it develops and castles because a king in the middle scores badly — not because it memorized a line. Among nearly equal moves, it varies a little.",
      ],
      doesnt: [
        "It has no repertoire. The move order can look odd, as long as the evaluation approves.",
        "It misses a long combination and a fine endgame: exact opposition, zugzwang, a positional exchange sacrifice.",
        "It is not a master. One precise move, without hanging anything, still decides the game.",
      ],
      practice:
        "Play solid. Fight for the center, castle, do not offer a piece. The advantage usually comes from the structure — its isolated pawn, your majority — and from a better endgame, not from a one-move trick. If you win here, you are past the basics.",
    },
    7: {
      name: "Tournament",
      motto: "A real engine, held back to a strength you can still beat.",
      knows: [
        "This is Stockfish, not the teaching program. It understands tactics, pawn structure, king safety, and endgames.",
        "Its strength is capped near 1750 Elo, so it plays a solid tournament game and still misses things when the position gets sharp.",
        "It looks at the whole board. It will not take a defended piece just because that piece is worth more.",
      ],
      doesnt: [
        "The cap is real: with little time it does not search as deep as the engine with the brakes off.",
        "There is no opening book here. The move order can look odd even when the idea is sound.",
        "It is not unbeatable. A clear plan and accurate calculation still win.",
      ],
      practice:
        "Play the whole game. Hang nothing, castle, and look for the moment its shorter search misses a shot. If you win, you are past the club exercises.",
    },
    8: {
      name: "Master",
      motto: "The engine, with the brakes off.",
      knows: [
        "The same Stockfish, with no Elo cap. It searches as deep as the time allows.",
        "It punishes a loose piece, a weak king, and a bad pawn ending. There is no planted blind spot to exploit.",
        "It plays the endgame for real: passed pawns, an active king, and the trade that favors it.",
      ],
      doesnt: [
        "It is not a teacher. Nothing on this level was left there for you to exploit on purpose.",
        "It thinks for only a couple of seconds, so a very long combination can slip past. That is time, not a lesson.",
        "It has no opening repertoire. You will not beat it by reciting a trap it does not know.",
      ],
      practice:
        "Use it to measure your own play, or when you want an opponent that does not cooperate. A win here is a real result, not the next exercise.",
    },
  },
} satisfies Messages;
