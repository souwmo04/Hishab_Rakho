import type { Category, EntryKind } from '@/types/models';

import type { Db } from '../db';
import { clean, toModels } from '../rows';

export async function listCategories(db: Db, includeArchived = false): Promise<Category[]> {
  return toModels(await db.all(`SELECT * FROM categories ${includeArchived ? '' : 'WHERE archived = 0'} ORDER BY sort_order, id`));
}

/** Category ids by most recent use, for ordering the entry screen. */
export async function recentCategoryIds(db: Db, kind: EntryKind, limit = 4): Promise<string[]> {
  const rows = await db.all<{ category_id: string }>(
    `SELECT category_id FROM transactions WHERE kind = ? AND category_id IS NOT NULL
     GROUP BY category_id ORDER BY max(occurred_at) DESC LIMIT ?`,
    [kind, limit],
  );
  return rows.map((r) => r.category_id);
}

export async function saveCategory(db: Db, c: Category, now = Date.now()): Promise<void> {
  await db.run(
    `INSERT INTO categories (id, kind, name, preset_key, icon, color, is_shortcut, default_minor, sort_order, archived, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(id) DO UPDATE SET name=excluded.name, preset_key=excluded.preset_key, icon=excluded.icon, color=excluded.color,
       is_shortcut=excluded.is_shortcut, default_minor=excluded.default_minor, sort_order=excluded.sort_order,
       archived=excluded.archived, updated_at=excluded.updated_at`,
    [c.id, c.kind, clean(c.name), c.presetKey, c.icon, c.color, c.isShortcut ? 1 : 0, c.defaultMinor, c.sortOrder, c.archived ? 1 : 0, now],
  );
}

export async function reorderCategories(db: Db, ids: string[], now = Date.now()): Promise<void> {
  await db.tx(async () => {
    for (const [index, id] of ids.entries()) {
      await db.run('UPDATE categories SET sort_order = ?, updated_at = ? WHERE id = ? AND sort_order <> ?', [index, now, id, index]);
    }
  });
}

export async function categoryUsage(db: Db, id: string): Promise<number> {
  const row = await db.get<{ n: number }>('SELECT count(*) AS n FROM transactions WHERE category_id = ?', [id]);
  return row?.n ?? 0;
}

/** Deletes the category; its transactions are kept and become uncategorised, or move to `moveToId`. */
export async function deleteCategory(db: Db, id: string, moveToId: string | null = null, now = Date.now()): Promise<void> {
  await db.tx(async () => {
    await db.run('UPDATE transactions SET category_id = ?, updated_at = ? WHERE category_id = ?', [moveToId, now, id]);
    await db.run('DELETE FROM categories WHERE id = ?', [id]);
  });
}
