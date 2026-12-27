const BOOLEANS = new Set(['archived', 'isShortcut']);

/** Converts a snake_case SQLite row into a camelCase model. */
export function toModel<T>(row: object): T {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    const name = key.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
    out[name] = BOOLEANS.has(name) ? value === 1 : value;
  }
  return out as T;
}

export const toModels = <T>(rows: object[]): T[] => rows.map((row) => toModel<T>(row));

/** Trims optional text and stores blank strings as NULL. */
export const clean = (text: string | null | undefined): string | null => text?.trim() || null;
