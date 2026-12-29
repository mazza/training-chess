import { useId } from "react";
import type { PieceSymbol } from "chess.js";
import { PIECE_ART } from "./piece-art";

function scope(markup: string, uid: string) {
  return markup
    .replace(/\bid="([^"]+)"/g, (_, id: string) => `id="${uid}${id}"`)
    .replace(/url\(#([^)]+)\)/g, (_, id: string) => `url(#${uid}${id})`)
    .replace(/href="#([^"]+)"/g, (_, id: string) => `href="#${uid}${id}"`);
}

export function PieceSvg({
  type,
  color,
  className,
}: {
  type: PieceSymbol;
  color: "w" | "b";
  className?: string;
}) {
  const uid = `p${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const markup = scope(PIECE_ART[`${color}${type}`] ?? "", uid);
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}
