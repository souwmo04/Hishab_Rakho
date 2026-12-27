export const NAME_MAX = 30;

/** One tidy line, short enough for the greeting. A letter is never cut from its vowel sign. */
export function cleanName(raw: string): string {
  const line = raw.replace(/[\p{Cc}\s]+/gu, ' ').trim();
  return (line.match(/\P{M}\p{M}*/gu) ?? []).slice(0, NAME_MAX).join('').trim();
}
