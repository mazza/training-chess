import { useEffect, useRef, useState } from "react";
import { Chess, type PieceSymbol, type Square } from "chess.js";
import { Check, Flag, RotateCcw, Volume2, VolumeX, X } from "lucide-react";
import { clsx } from "clsx";
import { ChessBoard, type BoardPiece } from "./board";
import { PieceSvg } from "./pieces";
import { LEVELS, levelById, type Level } from "@/game/levels";
import { createEngine, type Engine } from "@/game/engine";
import type { StockfishEngine } from "@/game/stockfish";
import type { AiMove } from "@/game/search";
import {
  detectLocale,
  dictionaries,
  FALLBACK_LOCALE,
  isLocaleId,
  levelCopy,
  LOCALE_IDS,
  migrateLocale,
  type LevelCopy,
  type LocaleId,
  type Messages,
} from "@/i18n";
import { defaultProgress, loadProgress, saveProgress, type Progress, type Side } from "@/game/storage";
import { playCue, setSoundMuted, unlockAudio } from "@/game/audio";

type Phase = "setup" | "play" | "over";
type Outcome = "win" | "loss" | "draw";
type Result =
  | { kind: "mate" | "resign"; winner: Side }
  | { kind: "stalemate" | "repetition" | "fifty" | "material" | "draw" };

const SOURCE = "https://github.com/mazza/training-chess";

const SHOW: Record<Exclude<PieceSymbol, "k">, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const PROMO: Array<"q" | "r" | "b" | "n"> = ["q", "r", "b", "n"];

function describe(chess: Chess): Result {
  if (chess.isCheckmate()) return { kind: "mate", winner: chess.turn() === "w" ? "b" : "w" };
  if (chess.isStalemate()) return { kind: "stalemate" };
  if (chess.isThreefoldRepetition()) return { kind: "repetition" };
  if (chess.isDrawByFiftyMoves()) return { kind: "fifty" };
  if (chess.isInsufficientMaterial()) return { kind: "material" };
  return { kind: "draw" };
}

function outcomeOf(result: Result, human: Side): Outcome {
  if (result.kind === "resign") return "loss";
  if (result.kind === "mate") return result.winner === human ? "win" : "loss";
  return "draw";
}

function resultCopy(result: Result, human: Side, levelId: number, t: Messages): { title: string; detail: string; outcome: Outcome } {
  const name = levelCopy(t, levelId).name;
  if (result.kind === "resign") {
    return { title: t.result.resignedTitle, detail: t.result.resignedDetail, outcome: "loss" };
  }
  if (result.kind === "mate") {
    const win = result.winner === human;
    if (win) {
      return {
        title: t.result.mateTitle,
        detail: levelId === LEVELS[LEVELS.length - 1]!.id ? t.result.mateWinFinal : t.result.mateWin(name),
        outcome: "win",
      };
    }
    return { title: t.result.mateTitle, detail: t.result.mateLoss(name), outcome: "loss" };
  }
  const table = {
    stalemate: [t.result.stalemateTitle, t.result.stalemateDetail],
    repetition: [t.result.repetitionTitle, t.result.repetitionDetail],
    fifty: [t.result.fiftyTitle, t.result.fiftyDetail],
    material: [t.result.materialTitle, t.result.materialDetail],
    draw: [t.result.drawTitle, t.result.drawDetail],
  } as const;
  const [title, detail] = table[result.kind];
  return { title, detail, outcome: "draw" };
}

function takenPieces(
  history: { color: Side; captured?: PieceSymbol }[],
  victim: Side,
): PieceSymbol[] {
  const out: PieceSymbol[] = [];
  for (const move of history) {
    if (move.captured && move.color !== victim) out.push(move.captured);
  }
  const rank: Record<string, number> = { q: 0, r: 1, b: 2, n: 3, p: 4 };
  out.sort((a, b) => (rank[a] ?? 9) - (rank[b] ?? 9));
  return out;
}

function materialFor(chess: Chess, human: Side): number {
  let white = 0;
  for (const row of chess.board()) {
    for (const piece of row) {
      if (!piece || piece.type === "k") continue;
      white += piece.color === "w" ? SHOW[piece.type] : -SHOW[piece.type];
    }
  }
  return human === "w" ? white : -white;
}

export function ChessGame() {
  const chessRef = useRef(new Chess());
  const engineRef = useRef<Engine | null>(null);
  const fishRef = useRef<StockfishEngine | null>(null);
  const fishFailed = useRef(false);
  const movesRef = useRef<HTMLOListElement>(null);
  const recorded = useRef(false);
  const phaseRef = useRef<Phase>("setup");
  const humanRef = useRef<Side>("w");
  const levelRef = useRef(1);

  const [version, setVersion] = useState(0);
  const [phase, setPhase] = useState<Phase>("setup");
  const [color, setColor] = useState<Side>("w");
  const [levelId, setLevelId] = useState(1);
  const [soundOn, setSoundOn] = useState(true);
  const [progress, setProgress] = useState<Progress>(defaultProgress());
  const [thinking, setThinking] = useState(false);
  const [selected, setSelected] = useState<Square | null>(null);
  const [promo, setPromo] = useState<{ from: Square; to: Square } | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [confirmResign, setConfirmResign] = useState(false);
  const [locale, setLocale] = useState<LocaleId>(FALLBACK_LOCALE);
  const t = dictionaries[locale];

  phaseRef.current = phase;
  humanRef.current = color;
  levelRef.current = levelId;

  const recordRef = useRef<(outcome: Outcome) => void>(() => {});
  recordRef.current = (outcome) => {
    if (recorded.current) return;
    recorded.current = true;
    const id = levelRef.current;
    setProgress((prev) => {
      const next: Progress = {
        ...prev,
        wins: { ...prev.wins },
        losses: { ...prev.losses },
        draws: { ...prev.draws },
        color: humanRef.current,
        level: id,
        sound: soundOn,
      };
      const bag = outcome === "win" ? next.wins : outcome === "loss" ? next.losses : next.draws;
      bag[id] = (bag[id] ?? 0) + 1;
      saveProgress(next);
      return next;
    });
  };

  useEffect(() => {
    const saved = loadProgress();
    setProgress(saved);
    setColor(saved.color);
    setLevelId(saved.level);
    setSoundOn(saved.sound);
    setSoundMuted(!saved.sound);
    const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
    setLocale(migrateLocale(saved.locale) ?? detectLocale(languages));
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t.meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", t.meta.description);
  }, [locale, t]);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "visible") unlockAudio();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      engineRef.current?.dispose();
      engineRef.current = null;
      fishRef.current?.dispose();
      fishRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (phase !== "play") return;
    const chess = chessRef.current;
    if (chess.isGameOver() || chess.turn() === humanRef.current) {
      setThinking(false);
      return;
    }
    let cancel = false;
    setThinking(true);
    const verbose = chess.history({ verbose: true });
    const uci = verbose.map((move) => move.from + move.to + (move.promotion ?? ""));
    const sans = chess.history();
    const fen = chess.fen();
    const level = levelRef.current;
    const fishLevel = levelById(level).kind === "stockfish";
    const started = performance.now();

    const apply = (move: AiMove) => {
      if (cancel || phaseRef.current !== "play" || chessRef.current.fen() !== fen) return;
      const played = safeMove(chessRef.current, move.from, move.to, move.promotion);
      if (played) finishTurn(Boolean(played.captured));
      else firstLegal();
    };

    const firstLegal = () => {
      if (cancel || phaseRef.current !== "play" || chessRef.current.fen() !== fen) return;
      const fallback = chessRef.current.moves({ verbose: true })[0];
      if (!fallback) return;
      const played = safeMove(chessRef.current, fallback.from, fallback.to, fallback.promotion);
      if (played) finishTurn(Boolean(played.captured));
    };

    const own = (id: number) => {
      if (!engineRef.current || !engineRef.current.alive) engineRef.current = createEngine();
      return engineRef.current.think(sans, id);
    };

    const request = (async () => {
      if (!fishLevel || fishFailed.current) return own(fishLevel ? 6 : level);
      try {
        if (!fishRef.current?.alive) {
          fishRef.current?.dispose();
          const { createStockfish } = await import("@/game/stockfish");
          if (cancel) throw new Error("cancelado");
          fishRef.current = createStockfish();
        }
        if (cancel) throw new Error("cancelado");
        return await fishRef.current.think(uci, level);
      } catch (error) {
        if (cancel) throw error;
        fishFailed.current = true;
        fishRef.current?.dispose();
        fishRef.current = null;
        return own(6);
      }
    })();

    request
      .then(async (move) => {
        const wait = 280 - (performance.now() - started);
        if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
        apply(move);
      })
      .catch(() => {
        if (engineRef.current && !engineRef.current.alive) engineRef.current = null;
        firstLegal();
      })
      .finally(() => {
        if (!cancel) setThinking(false);
      });

    return () => {
      cancel = true;
    };
    // finishTurn is stable enough for this effect: it only touches refs and setState.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, version]);

  useEffect(() => {
    if (!promo) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPromo(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [promo]);

  useEffect(() => {
    const node = movesRef.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
  }, [version, phase]);

  function finishTurn(capture: boolean) {
    const chess = chessRef.current;
    if (chess.isGameOver()) {
      const next = describe(chess);
      setResult(next);
      setPhase("over");
      recordRef.current(outcomeOf(next, humanRef.current));
      playCue("end");
    } else if (chess.isCheck()) playCue("check");
    else if (capture) playCue("capture");
    else playCue("move");
    setSelected(null);
    setPromo(null);
    setConfirmResign(false);
    setVersion((value) => value + 1);
  }

  function begin(nextLevel = levelId, nextColor = color) {
    chessRef.current.reset();
    recorded.current = false;
    fishFailed.current = false;
    fishRef.current?.newGame();
    setColor(nextColor);
    setLevelId(nextLevel);
    setSelected(null);
    setPromo(null);
    setResult(null);
    setConfirmResign(false);
    setPhase("play");
    setVersion((value) => value + 1);
    setProgress((prev) => {
      const next = { ...prev, color: nextColor, level: nextLevel, sound: soundOn };
      saveProgress(next);
      return next;
    });
    unlockAudio();
  }

  function toSetup() {
    chessRef.current.reset();
    setSelected(null);
    setPromo(null);
    setResult(null);
    setConfirmResign(false);
    setPhase("setup");
    setThinking(false);
    setVersion((value) => value + 1);
  }

  function playFrom(from: Square, to: Square) {
    const chess = chessRef.current;
    const options = chess.moves({ square: from, verbose: true }).filter((move) => move.to === to);
    if (options.length === 0) return;
    if (options.some((move) => move.promotion)) {
      setSelected(from);
      setPromo({ from, to });
      return;
    }
    const played = safeMove(chess, from, to);
    if (!played) return;
    finishTurn(Boolean(played.captured));
  }

  function onSquare(square: Square) {
    if (phase !== "play" || thinking || promo) return;
    unlockAudio();
    const chess = chessRef.current;
    if (chess.turn() !== color) return;
    const piece = chess.get(square);
    if (piece && piece.color === color) {
      setSelected(selected === square ? null : square);
      return;
    }
    if (!selected) return;
    const options = chess.moves({ square: selected, verbose: true }).filter((move) => move.to === square);
    if (options.length === 0) {
      setSelected(null);
      return;
    }
    playFrom(selected, square);
  }

  function undo() {
    if (thinking || phase === "over") return;
    const chess = chessRef.current;
    const history = chess.history({ verbose: true });
    let lastHuman = -1;
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i]?.color === color) {
        lastHuman = i;
        break;
      }
    }
    if (lastHuman < 0) return;
    while (chess.history().length > lastHuman) chess.undo();
    setResult(null);
    setSelected(null);
    setPromo(null);
    setConfirmResign(false);
    setPhase("play");
    setVersion((value) => value + 1);
  }

  function resign() {
    if (phase !== "play" || thinking) return;
    setResult({ kind: "resign", winner: color === "w" ? "b" : "w" });
    setPhase("over");
    setConfirmResign(false);
    setPromo(null);
    setSelected(null);
    recordRef.current("loss");
    playCue("end");
  }

  function chooseLocale(next: string) {
    if (!isLocaleId(next) || next === locale) return;
    setLocale(next);
    setProgress((prev) => {
      const saved = { ...prev, locale: next };
      saveProgress(saved);
      return saved;
    });
  }

  const chess = chessRef.current;
  void version;
  const level = levelById(levelId);
  const history = chess.history();
  const verbose = chess.history({ verbose: true });
  const last = verbose[verbose.length - 1];
  const pieces: BoardPiece[] = [];
  const grid = chess.board();
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = grid[row]?.[col];
      if (!piece) continue;
      const square = (String.fromCharCode(97 + col) + (8 - row)) as Square;
      pieces.push({ square, type: piece.type, color: piece.color });
    }
  }

  const targets = new Map<string, boolean>();
  if (selected && phase === "play" && !thinking && !promo) {
    for (const move of chess.moves({ square: selected, verbose: true })) {
      targets.set(move.to, Boolean(move.captured));
    }
  }
  const checkSquare = chess.isCheck() ? (chess.findPiece({ type: "k", color: chess.turn() })[0] ?? null) : null;
  const lesson = levelCopy(t, level.id);
  const copy = result ? resultCopy(result, color, level.id, t) : null;
  const ahead = materialFor(chess, color);
  const captured = takenPieces(verbose, color === "w" ? "b" : "w");
  const lost = takenPieces(verbose, color);
  const suggested = LEVELS.find((item) => (progress.wins[item.id] ?? 0) === 0);

  let plaque = t.plaque.start;
  let status = t.status.setup;
  if (phase === "play" && thinking) {
    plaque = t.plaque.thinking;
    status = t.status.thinking(lesson.name);
  } else if (phase === "play" && chess.isCheck()) {
    plaque = t.plaque.check;
    status = t.status.check;
  } else if (phase === "play") {
    plaque = t.plaque.turn;
    status = t.status.turn(color);
  } else if (phase === "over" && copy) {
    plaque = copy.title;
    status = copy.detail;
  }

  const pairs: { n: number; white?: string; black?: string }[] = [];
  for (let i = 0; i < history.length; i += 2) {
    pairs.push({
      n: i / 2 + 1,
      white: history[i] ? t.san(history[i]!) : undefined,
      black: history[i + 1] ? t.san(history[i + 1]!) : undefined,
    });
  }

  return (
    <main className="safe-pad mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 pt-4 lg:px-8 lg:pt-8">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div>
          <p className="text-brass text-xs font-medium tracking-widest uppercase">{t.brand.tagline}</p>
          <h1 className="font-display text-fg text-3xl leading-none font-medium">{t.brand.name}</h1>
          <p className="text-muted mt-2 text-xs">
            <a className="hover:text-brass underline decoration-line underline-offset-2" href={SOURCE}>
              {t.legal.source}
            </a>
            <span aria-hidden="true"> · </span>
            <a
              className="hover:text-brass underline decoration-line underline-offset-2"
              href={`${SOURCE}/blob/main/LICENSE`}
            >
              {t.legal.own}
            </a>
            <span aria-hidden="true"> · </span>
            <a
              className="hover:text-brass underline decoration-line underline-offset-2"
              href={`${SOURCE}/blob/main/third_party/stockfish/COPYING.txt`}
            >
              {t.legal.engine}
            </a>
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <ol className="flex gap-1" aria-label={t.levelsWon}>
            {LEVELS.map((item) => {
              const won = (progress.wins[item.id] ?? 0) > 0;
              const name = levelCopy(t, item.id).name;
              return (
                <li
                  key={item.id}
                  title={t.levelMark(name, won)}
                  className={clsx("size-2.5 rounded-full", won ? "bg-brass" : "bg-line")}
                />
              );
            })}
          </ol>
          <label className="sr-only" htmlFor="locale">
            {t.language}
          </label>
          <select
            id="locale"
            value={locale}
            aria-label={t.language}
            title={t.languageName}
            onChange={(event) => chooseLocale(event.target.value)}
            className="border-line bg-surface text-fg h-11 rounded-full border px-3 text-sm"
          >
            {LOCALE_IDS.map((id) => (
              <option key={id} value={id}>
                {dictionaries[id].short}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="border-line bg-surface text-fg inline-flex size-11 items-center justify-center rounded-full border"
            aria-label={soundOn ? t.soundOn : t.soundOff}
            aria-pressed={soundOn}
            onClick={() => {
              const next = !soundOn;
              setSoundOn(next);
              setSoundMuted(!next);
              if (next) unlockAudio();
              setProgress((prev) => {
                const saved = { ...prev, sound: next };
                saveProgress(saved);
                return saved;
              });
            }}
          >
            {soundOn ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
          </button>
        </div>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,42rem)_minmax(18rem,1fr)]">
        <ChessBoard
          pieces={pieces}
          flipped={color === "b"}
          selected={selected}
          targets={targets}
          lastMove={last ? { from: last.from, to: last.to } : null}
          checkSquare={checkSquare}
          interactive={phase === "play" && !thinking && !promo}
          humanColor={phase === "play" ? color : null}
          plaque={plaque}
          pieceLabel={t.pieceLabel}
          onSquare={onSquare}
          onDrop={(from, to) => {
            if (phase !== "play" || thinking || promo) return;
            unlockAudio();
            if (chessRef.current.turn() !== color) return;
            playFrom(from, to);
          }}
          overlay={
            promo ? (
              <div
                className="absolute inset-0 z-20 flex items-center justify-center bg-ink/55 p-4"
                onClick={() => setPromo(null)}
              >
                <div
                  className="border-line bg-surface w-full max-w-xs rounded-2xl border p-3"
                  onClick={(event) => event.stopPropagation()}
                >
                  <p className="text-fg mb-2 text-center text-sm">{t.promote}</p>
                  <div className="grid grid-cols-4 gap-2">
                    {PROMO.map((type) => (
                      <button
                        key={type}
                        type="button"
                        className="bg-light-sq flex size-14 items-center justify-center rounded-xl"
                        aria-label={t.pieceName(type)}
                        onClick={() => {
                          const played = safeMove(chessRef.current, promo.from, promo.to, type);
                          if (played) finishTurn(Boolean(played.captured));
                        }}
                      >
                        <PieceSvg type={type} color={color} className="size-10" />
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="text-muted mt-2 w-full text-sm"
                    onClick={() => setPromo(null)}
                  >
                    {t.cancel}
                  </button>
                </div>
              </div>
            ) : null
          }
        />

        <aside className="border-line bg-surface flex flex-col gap-4 rounded-2xl border p-4">
          <p className="text-fg text-sm leading-relaxed" aria-live="polite">
            {thinking && <span className="thinking-dot bg-brass mr-2 inline-block size-2 rounded-full align-middle" />}
            {status}
          </p>

          {phase !== "setup" && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Captured
                label={t.you}
                pieces={captured}
                color={color === "w" ? "b" : "w"}
                advantage={ahead > 0 ? ahead : 0}
                pieceName={t.pieceName}
                capturedLabel={t.captured}
              />
              <Captured
                label={lesson.name}
                pieces={lost}
                color={color}
                advantage={ahead < 0 ? -ahead : 0}
                pieceName={t.pieceName}
                capturedLabel={t.captured}
              />
            </div>
          )}

          {phase === "setup" ? (
            <Setup
              color={color}
              levelId={levelId}
              progress={progress}
              suggested={suggested}
              onColor={(next) => {
                setColor(next);
                setProgress((prev) => {
                  const saved = { ...prev, color: next };
                  saveProgress(saved);
                  return saved;
                });
              }}
              onLevel={(id) => {
                setLevelId(id);
                setProgress((prev) => {
                  const saved = { ...prev, level: id };
                  saveProgress(saved);
                  return saved;
                });
              }}
              t={t}
            />
          ) : (
            <Lesson copy={lesson} t={t} />
          )}

          {copy && phase === "over" && (
            <div className="border-brass/50 bg-brass/10 rounded-2xl border p-4">
              <h2 className="font-display text-fg text-2xl leading-tight">{copy.title}</h2>
              <p className="text-fg mt-2 text-sm leading-relaxed">{copy.detail}</p>
              {copy.outcome === "win" && level.id < LEVELS.length && (
                <button
                  type="button"
                  className="bg-brass text-ink mt-3 inline-flex h-11 items-center rounded-full px-4 text-sm font-semibold"
                  onClick={() => begin(level.id + 1, color)}
                >
                  {t.moveUp(levelCopy(t, level.id + 1).name)}
                </button>
              )}
            </div>
          )}

          {pairs.length > 0 && (
            <div>
              <h2 className="text-muted mb-2 text-xs font-medium tracking-widest uppercase">{t.moves}</h2>
              <ol ref={movesRef} className="grid max-h-40 grid-cols-1 gap-x-4 overflow-y-auto text-sm sm:grid-cols-2">
                {pairs.map((pair) => (
                  <li key={pair.n} className="flex gap-2">
                    <span className="text-muted w-6 text-right">{pair.n}.</span>
                    <span className="text-fg w-14">{pair.white}</span>
                    <span className="text-fg">{pair.black}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <div className="bg-bg/95 sticky bottom-0 -mx-4 flex flex-wrap gap-2 border-t border-transparent px-4 py-3">
            {phase === "setup" ? (
              <button
                type="button"
                className="bg-brass text-ink inline-flex h-12 flex-1 items-center justify-center rounded-full px-5 font-semibold"
                onClick={() => begin()}
              >
                {t.start(color)}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="border-line bg-bg-raised text-fg inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm disabled:opacity-40"
                  onClick={undo}
                  disabled={thinking || phase === "over" || verbose.filter((move) => move.color === color).length === 0}
                >
                  <RotateCcw className="size-4" />
                  {t.undo}
                </button>
                {phase === "play" && !confirmResign && (
                  <button
                    type="button"
                    className="border-line bg-bg-raised text-fg inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm disabled:opacity-40"
                    onClick={() => setConfirmResign(true)}
                    disabled={thinking}
                  >
                    <Flag className="size-4" />
                    {t.resign}
                  </button>
                )}
                {confirmResign && phase === "play" && (
                  <>
                    <button
                      type="button"
                      className="bg-danger text-ivory inline-flex h-11 items-center rounded-full px-4 text-sm font-semibold"
                      onClick={resign}
                    >
                      {t.confirmLoss}
                    </button>
                    <button
                      type="button"
                      className="text-muted inline-flex h-11 items-center px-2 text-sm"
                      onClick={() => setConfirmResign(false)}
                    >
                      {t.no}
                    </button>
                  </>
                )}
                {phase === "over" && (
                  <button
                    type="button"
                    className="bg-brass text-ink inline-flex h-11 items-center rounded-full px-4 text-sm font-semibold"
                    onClick={() => begin()}
                  >
                    {t.rematch}
                  </button>
                )}
                <button
                  type="button"
                  className="text-muted ml-auto inline-flex h-11 items-center px-2 text-sm"
                  onClick={toSetup}
                >
                  {t.newGame}
                </button>
              </>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}

function Setup({
  color,
  levelId,
  progress,
  suggested,
  onColor,
  onLevel,
  t,
}: {
  color: Side;
  levelId: number;
  progress: Progress;
  suggested: Level | undefined;
  onColor: (color: Side) => void;
  onLevel: (id: number) => void;
  t: Messages;
}) {
  const selected = levelById(levelId);
  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted text-sm leading-relaxed">{t.intro}</p>
      <div className="grid grid-cols-2 gap-2">
        {(["w", "b"] as const).map((side) => (
          <button
            key={side}
            type="button"
            aria-pressed={color === side}
            onClick={() => onColor(side)}
            className={clsx(
              "flex h-14 items-center justify-center gap-2 rounded-2xl border text-sm font-medium",
              color === side ? "border-brass bg-surface-2 text-fg" : "border-line bg-bg-raised text-muted",
            )}
          >
            <span className="bg-light-sq flex size-8 items-center justify-center rounded-lg">
              <PieceSvg type="k" color={side} className="size-7" />
            </span>
            {t.side(side)}
          </button>
        ))}
      </div>
      {suggested && suggested.id !== levelId && (progress.wins[levelId] ?? 0) === 0 && (
        <p className="text-brass text-sm">{t.suggest(levelCopy(t, suggested.id).name)}</p>
      )}
      {!suggested && <p className="text-brass text-sm">{t.allBeaten(levelCopy(t, LEVELS[LEVELS.length - 1]!.id).name)}</p>}
      <ul className="flex flex-col gap-2">
        {LEVELS.map((item) => {
          const open = item.id === selected.id;
          const wins = progress.wins[item.id] ?? 0;
          const copy = levelCopy(t, item.id);
          return (
            <li key={item.id}>
              <button
                type="button"
                aria-pressed={open}
                onClick={() => onLevel(item.id)}
                className={clsx(
                  "w-full rounded-2xl border p-3 text-left",
                  open ? "border-brass bg-surface-2" : "border-line bg-bg-raised",
                )}
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-fg font-medium">
                    <span className="text-brass mr-2">{item.id}</span>
                    {copy.name}
                  </span>
                  <span className="text-muted text-xs">{t.wins(wins)}</span>
                </span>
                <span className="text-muted mt-1 block text-sm">{copy.motto}</span>
              </button>
              {open && <Lesson copy={copy} t={t} />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Lesson({ copy, t }: { copy: LevelCopy; t: Messages }) {
  return (
    <div className="mt-2 flex flex-col gap-3 px-1">
      <section>
        <h3 className="text-brass mb-1 flex items-center gap-1.5 text-xs font-medium tracking-widest uppercase">
          <Check className="size-3.5" />
          {t.knows}
        </h3>
        <ul className="text-fg flex flex-col gap-1.5 text-sm leading-relaxed">
          {copy.knows.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>
      <section>
        <h3 className="text-danger mb-1 flex items-center gap-1.5 text-xs font-medium tracking-widest uppercase">
          <X className="size-3.5" />
          {t.misses}
        </h3>
        <ul className="text-muted flex flex-col gap-1.5 text-sm leading-relaxed">
          {copy.doesnt.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>
      <section>
        <h3 className="text-fg mb-1 text-xs font-medium tracking-widest uppercase">{t.practice}</h3>
        <p className="text-fg text-sm leading-relaxed">{copy.practice}</p>
      </section>
    </div>
  );
}

function Captured({
  label,
  pieces,
  color,
  advantage,
  pieceName,
  capturedLabel,
}: {
  label: string;
  pieces: PieceSymbol[];
  color: Side;
  advantage: number;
  pieceName: (type: string) => string;
  capturedLabel: (label: string, color: Side, names: string) => string;
}) {
  const names = pieces.map(pieceName).join(", ");
  return (
    <div className="flex min-h-8 items-center gap-1">
      <span className="text-muted shrink-0 text-xs">{label}</span>
      <span className="flex flex-wrap">
        {pieces.map((type, index) => (
          <span key={`${type}-${index}`} className="bg-light-sq -mr-1 flex size-5 items-center justify-center rounded-sm">
            <PieceSvg type={type} color={color} className="size-4" />
          </span>
        ))}
      </span>
      {advantage > 0 && <span className="text-brass text-xs font-medium">+{advantage}</span>}
      <span className="sr-only">{capturedLabel(label, color, names)}</span>
    </div>
  );
}

function safeMove(chess: Chess, from: Square, to: Square, promotion?: string) {
  try {
    return chess.move({
      from,
      to,
      promotion: promotion as "q" | "r" | "b" | "n" | undefined,
    });
  } catch {
    return null;
  }
}
