import { CATEGORY_PRESETS, PERSONAS, WALLET_PRESETS, type Persona } from '@/constants/presets';

import type { Db } from './db';

/**
 * Copies the chosen starting set into the user's own tables. `updated_at = 0` marks a row as
 * untouched, which lets a later restore bring in the customised version from a backup.
 */
export async function seed(db: Db, persona: Persona, walletKeys: string[]): Promise<void> {
  const { categories, shortcuts } = PERSONAS[persona];
  await db.tx(async () => {
    for (const [index, key] of categories.entries()) {
      const c = CATEGORY_PRESETS[key];
      await db.run(
        'INSERT OR IGNORE INTO categories (id, kind, preset_key, icon, color, is_shortcut, sort_order) VALUES (?,?,?,?,?,?,?)',
        [`preset-${key}`, c.kind, key, c.icon, c.color, shortcuts.includes(key) ? 1 : 0, index],
      );
    }
    for (const [index, w] of WALLET_PRESETS.entries()) {
      if (!walletKeys.includes(w.key)) continue;
      await db.run('INSERT OR IGNORE INTO wallets (id, preset_key, type, icon, color, sort_order) VALUES (?,?,?,?,?,?)', [
        `wallet-${w.key}`, w.key, w.type, w.icon, w.color, index,
      ]);
    }
  });
}
