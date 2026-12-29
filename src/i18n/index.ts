import { en } from "./en.ts";
import { ptBR } from "./pt-BR.ts";
import type { Dictionary, LevelId } from "./types.ts";
import type { LocaleId } from "./locale.ts";

export type { Dictionary, LevelCopy, LevelId, Messages, SideCode } from "./types.ts";
export type { LocaleId };
export {
  LOCALE_IDS,
  LOCALE_LABEL,
  LOCALE_SHORT,
  detectLocale,
  isLocaleId,
  matchLocale,
  migrateLocale,
} from "./locale.ts";

export const FALLBACK_LOCALE: LocaleId = "en";

export const dictionaries: Record<LocaleId, Dictionary> = {
  en,
  "pt-BR": ptBR,
};

export function levelCopy(messages: Dictionary, id: number) {
  if (Object.hasOwn(messages.levels, id)) return messages.levels[id as LevelId];
  return messages.levels[1];
}
