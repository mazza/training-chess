import { useEffect, useRef, useState, type ReactNode } from "react";
import type { PieceSymbol, Square } from "chess.js";
import { clsx } from "clsx";
import { PieceSvg } from "./pieces";

export type BoardPiece = {
  square: Square;
  type: PieceSymbol;
  color: "w" | "b";
};

type Ghost = { x: number; y: number; square: Square; size: number };

export function ChessBoard({
  pieces,
  flipped,
  selected,
  targets,
  lastMove,
  checkSquare,
  interactive,
  humanColor,
  plaque,
  pieceLabel,
  overlay,
  onSquare,
  onDrop,
}: {
  pieces: BoardPiece[];
  flipped: boolean;
  selected: Square | null;
  targets: Map<string, boolean>;
  lastMove: { from: Square; to: Square } | null;
  checkSquare: Square | null;
  interactive: boolean;
  humanColor: "w" | "b" | null;
  plaque: string;
  pieceLabel: (type: string, color: "w" | "b") => string;
  overlay?: ReactNode;
  onSquare: (square: Square) => void;
  onDrop: (from: Square, to: Square) => void;
}) {
  const stopDrag = useRef<(() => void) | null>(null);
  const [ghost, setGhost] = useState<Ghost | null>(null);
  useEffect(() => () => stopDrag.current?.(), []);

  const ghostPiece = ghost ? pieces.find((piece) => piece.square === ghost.square) : undefined;

  function squareFromClient(x: number, y: number): Square | null {
    const el = document.elementFromPoint(x, y);
    const node = el?.closest("[data-square]");
    const value = node?.getAttribute("data-square");
    return value ? (value as Square) : null;
  }

  return (
    <div className="board-frame mx-auto w-full max-w-[42rem]">
      <div
        className={clsx("board-touch relative aspect-square w-full", interactive && "cursor-pointer")}
        onPointerDown={(event) => {
          if (!interactive) return;
          if (event.pointerType === "mouse" && event.button !== 0) return;
          const square = (event.target as HTMLElement).closest("[data-square]")?.getAttribute("data-square");
          if (!square) return;
          stopDrag.current?.();
          const own = pieces.some((piece) => piece.square === square && piece.color === humanColor);
          const size = (event.currentTarget as HTMLElement).getBoundingClientRect().width / 8;
          const origin = square as Square;
          const pickedNow = own && selected !== origin;
          if (pickedNow) onSquare(origin);
          const current = {
            id: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            active: false,
            from: own ? origin : null,
            origin,
          };

          const end = () => {
            stopDrag.current = null;
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", up);
            window.removeEventListener("pointercancel", cancel);
            setGhost(null);
          };
          const move = (ev: PointerEvent) => {
            if (ev.pointerId !== current.id) return;
            if (ev.clientX === 0 && ev.clientY === 0) return;
            const dx = ev.clientX - current.x;
            const dy = ev.clientY - current.y;
            if (!current.active && dx * dx + dy * dy < 64) return;
            current.active = true;
            if (!current.from) return;
            setGhost({ x: ev.clientX, y: ev.clientY, square: current.from, size });
          };
          const up = (ev: PointerEvent) => {
            if (ev.pointerId !== current.id) return;
            end();
            const wasDrag = current.active;
            if (wasDrag && current.from) {
              const target = squareFromClient(ev.clientX, ev.clientY);
              if (target && target !== current.from) onDrop(current.from, target);
              return;
            }
            if (wasDrag || pickedNow) return;
            onSquare(current.origin);
          };
          const cancel = (ev: PointerEvent) => {
            if (ev.pointerId !== current.id) return;
            end();
          };
          stopDrag.current = end;
          window.addEventListener("pointermove", move);
          window.addEventListener("pointerup", up);
          window.addEventListener("pointercancel", cancel);
        }}
      >
        <div className="grid h-full w-full grid-cols-8 grid-rows-8">
          {Array.from({ length: 64 }, (_, index) => {
            const col = index % 8;
            const row = Math.floor(index / 8);
            const file = flipped ? 7 - col : col;
            const rank = flipped ? row + 1 : 8 - row;
            const square = (String.fromCharCode(97 + file) + rank) as Square;
            const dark = (file + rank) % 2 === 1;
            const isLast = lastMove?.from === square || lastMove?.to === square;
            const isSelected = selected === square;
            const target = targets.get(square);
            const showFile = row === 7;
            const showRank = col === 0;
            const occupant = pieces.find((piece) => piece.square === square);
            const label = occupant ? `${square}, ${pieceLabel(occupant.type, occupant.color)}` : square;
            return (
              <button
                key={square}
                type="button"
                data-square={square}
                data-selected={isSelected ? "true" : undefined}
                aria-label={label}
                className={clsx(
                  "relative h-full w-full",
                  dark ? "bg-dark-sq" : "bg-light-sq",
                  isSelected && "sq-selected",
                )}
                onClick={(event) => {
                  if (event.detail !== 0) return;
                  onSquare(square);
                }}
              >
                {isLast && <span className="pointer-events-none absolute inset-0 bg-brass/35" />}
                {checkSquare === square && <span className="sq-check pointer-events-none absolute inset-0" />}
                {target === false && (
                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <span className="size-[28%] rounded-full bg-ink/35" />
                  </span>
                )}
                {target === true && (
                  <span className="pointer-events-none absolute inset-[7%] rounded-full border-[3px] border-ink/45" />
                )}
                {showRank && (
                  <span
                    className={clsx(
                      "pointer-events-none absolute top-0.5 left-1 text-2xs font-medium",
                      dark ? "text-ivory/85" : "text-ink/70",
                    )}
                  >
                    {rank}
                  </span>
                )}
                {showFile && (
                  <span
                    className={clsx(
                      "pointer-events-none absolute right-1 bottom-0 text-2xs font-medium",
                      dark ? "text-ivory/85" : "text-ink/70",
                    )}
                  >
                    {String.fromCharCode(97 + file)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="pointer-events-none absolute inset-0">
          {pieces.map((piece) => {
            const file = piece.square.charCodeAt(0) - 97;
            const rank = Number(piece.square[1]);
            const col = flipped ? 7 - file : file;
            const row = flipped ? rank - 1 : 8 - rank;
            const hidden = ghost?.square === piece.square;
            const arrived = lastMove?.to === piece.square;
            return (
              <div
                key={arrived && lastMove ? `${piece.square}:${lastMove.from}` : piece.square}
                className={clsx("absolute size-[12.5%]", arrived && "piece-pop", hidden && "opacity-0")}
                style={{ left: `${col * 12.5}%`, top: `${row * 12.5}%` }}
              >
                <div className="size-full p-[3%]">
                  <PieceSvg type={piece.type} color={piece.color} className="piece-shadow block size-full" />
                </div>
              </div>
            );
          })}
        </div>
        {overlay}
        {ghost && ghostPiece && (
          <div
            className="pointer-events-none fixed z-30 -translate-x-1/2 -translate-y-1/2"
            style={{ left: ghost.x, top: ghost.y, width: ghost.size, height: ghost.size }}
          >
            <PieceSvg type={ghostPiece.type} color={ghostPiece.color} className="piece-shadow size-full" />
          </div>
        )}
      </div>
      <p className="font-display text-brass mt-2 text-center text-sm tracking-wide">{plaque}</p>
    </div>
  );
}
