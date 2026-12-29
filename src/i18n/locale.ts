export const LOCALE_IDS = ["en", "pt-BR"] as const;
export type LocaleId = (typeof LOCALE_IDS)[number];

export const LOCALE_SHORT: Record<LocaleId, string> = { en: "EN", "pt-BR": "PT" };
export const LOCALE_LABEL: Record<LocaleId, string> = { en: "English", "pt-BR": "Português" };

export function isLocaleId(value: string): value is LocaleId {
  return (LOCALE_IDS as readonly string[]).includes(value);
}

/** Accept a previously stored `pt` id as Brazilian Portuguese. */
export function migrateLocale(value: unknown): LocaleId | null {
  if (value === "pt") return "pt-BR";
  return typeof value === "string" && isLocaleId(value) ? value : null;
}

function cleanTags(languages: readonly unknown[]): string[] {
  const tags: string[] = [];
  for (const item of languages) {
    if (typeof item !== "string") continue;
    const tag = item.trim().replaceAll("_", "-");
    if (tag) tags.push(tag);
  }
  return tags;
}

/** Walk preferred tags in order. Exact id wins; otherwise the registered language variant does. */
export function matchLocale(languages: readonly unknown[], ids: readonly string[] = LOCALE_IDS): string | null {
  const tags = cleanTags(languages);
  const exact = (tag: string) => ids.find((id) => id.toLowerCase() === tag.toLowerCase()) ?? null;
  for (let i = 0; i < tags.length; i++) {
    const tag = tags[i]!;
    const hit = exact(tag);
    if (hit) return hit;
    const primary = tag.toLowerCase().split("-")[0] ?? "";
    if (!primary) continue;
    const variants = ids.filter((id) => {
      const lower = id.toLowerCase();
      return lower === primary || lower.startsWith(`${primary}-`);
    });
    if (variants.length === 0) continue;
    if (variants.length === 1) return variants[0]!;
    for (let j = i + 1; j < tags.length; j++) {
      const later = exact(tags[j]!);
      if (later && variants.some((id) => id.toLowerCase() === later.toLowerCase())) return later;
    }
    return variants[0]!;
  }
  return null;
}

export function detectLocale(languages: readonly unknown[]): LocaleId {
  const hit = matchLocale(languages, LOCALE_IDS);
  return hit && isLocaleId(hit) ? hit : "en";
}
