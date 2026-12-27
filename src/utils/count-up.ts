/** What a counter shows at `progress` (0 to 1): quick at first, then settling on whole taka until the exact end. */
export function countUpValue(minor: number, progress: number): number {
  if (progress >= 1) return minor;
  const eased = 1 - (1 - Math.max(0, progress)) ** 3;
  const value = minor * eased;
  return minor >= 10_000 ? Math.floor(value / 100) * 100 : Math.floor(value);
}

/** Small totals count briefly; large ones get time to be enjoyed. */
export const countUpMs = (minor: number): number => (minor <= 0 ? 0 : Math.min(1500, 700 + Math.log10(minor) * 130));
