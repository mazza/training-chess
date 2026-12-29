import { LEVELS } from "./levels";

export type Side = "w" | "b";

export type Progress = {
  wins: Record<number, number>;
  losses: Record<number, number>;
  draws: Record<number, number>;
  color: Side;
  level: number;
  sound: boolean;
  /** Set only when the player picks a language. Absent means "detect next visit". */
  locale?: string;
};

const KEY = "casa-de-xadrez-v1";

function clampLevel(level: unknown): number {
  if (typeof level !== "number" || !Number.isInteger(level)) return 1;
  if (level < 1 || level > LEVELS.length) return 1;
  return level;
}

export function defaultProgress(): Progress {
  return { wins: {}, losses: {}, draws: {}, color: "w", level: 1, sound: true };
}

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultProgress();
    const parsed = JSON.parse(raw) as Partial<Progress>;
    const base = defaultProgress();
    return {
      wins: parsed.wins ?? base.wins,
      losses: parsed.losses ?? base.losses,
      draws: parsed.draws ?? base.draws,
      color: parsed.color === "b" ? "b" : "w",
      level: clampLevel(parsed.level),
      sound: parsed.sound !== false,
      locale: typeof parsed.locale === "string" ? parsed.locale : undefined,
    };
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(progress: Progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    /* private mode */
  }
}
