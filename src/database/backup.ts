import type { Db, SqlValue } from './db';

/** Parents come before children so foreign keys resolve while rows are inserted in order. */
const TABLES = {
  wallets: ['id', 'name', 'preset_key', 'type', 'icon', 'color', 'opening_minor', 'sort_order', 'archived', 'updated_at'],
  categories: ['id', 'kind', 'name', 'preset_key', 'icon', 'color', 'is_shortcut', 'default_minor', 'sort_order', 'archived', 'updated_at'],
  transactions: ['id', 'kind', 'amount_minor', 'wallet_id', 'category_id', 'occurred_at', 'local_date', 'description', 'note', 'updated_at'],
  wallet_transfers: ['id', 'from_wallet_id', 'to_wallet_id', 'amount_minor', 'occurred_at', 'local_date', 'note', 'updated_at'],
  debts: ['id', 'direction', 'person', 'amount_minor', 'wallet_id', 'occurred_at', 'local_date', 'due_date', 'reason', 'note', 'updated_at'],
  repayments: ['id', 'debt_id', 'amount_minor', 'wallet_id', 'occurred_at', 'local_date', 'note', 'updated_at'],
  budgets: ['id', 'period', 'category_id', 'limit_minor', 'updated_at'],
} as const;

type TableName = keyof typeof TABLES;
type Row = Record<string, SqlValue>;
export type Snapshot = Record<TableName, Row[]>;

const NAMES = Object.keys(TABLES) as TableName[];

export async function takeSnapshot(db: Db): Promise<Snapshot> {
  // One transaction, so the snapshot can never contain half of a concurrent write.
  return db.tx(async () => {
    const out = {} as Snapshot;
    for (const name of NAMES) out[name] = await db.all<Row>(`SELECT ${TABLES[name].join(', ')} FROM ${name} ORDER BY id`);
    return out;
  });
}

export const countRecords = (s: Snapshot): number => NAMES.reduce((n, name) => n + s[name].length, 0);

/** Checks an untrusted file's shape. Unknown tables and columns are dropped, never executed. */
export function parseSnapshot(value: unknown): Snapshot {
  if (typeof value !== 'object' || value === null) throw new Error('backup_invalid');
  const input = value as Record<string, unknown>;
  const out = {} as Snapshot;
  for (const name of NAMES) {
    const rows = input[name] ?? [];
    if (!Array.isArray(rows)) throw new Error('backup_invalid');
    out[name] = rows.map((raw: unknown) => {
      if (typeof raw !== 'object' || raw === null) throw new Error('backup_invalid');
      const source = raw as Record<string, unknown>;
      if (typeof source.id !== 'string' || !source.id) throw new Error('backup_invalid');
      const row: Row = {};
      for (const column of TABLES[name]) {
        const cell = source[column] ?? null;
        if (cell !== null && typeof cell !== 'string' && typeof cell !== 'number') throw new Error('backup_invalid');
        row[column] = cell;
      }
      return row;
    });
  }
  return out;
}

export interface MergeReport {
  /** Not on this phone yet. */
  added: number;
  /** Already here and identical. */
  unchanged: number;
  /** Here with different contents. Kept or replaced depending on the user's choice. */
  conflicts: number;
  /** Would break a rule (for example a repayment larger than its debt), so left out. */
  skipped: number;
}

export type ConflictPolicy = 'keep_phone' | 'use_backup';

const same = (name: TableName, a: Row, b: Row) => TABLES[name].every((c) => c === 'updated_at' || a[c] === b[c]);

class DryRun extends Error {}

/** Rows per statement. SQLite allows at least 999 values in one. */
const CHUNK = 50;

/**
 * Adds a backup to this phone's records, matching by id. Restoring the same file twice
 * changes nothing. Runs in one transaction: it applies completely or not at all.
 */
export async function mergeSnapshot(
  db: Db,
  snapshot: Snapshot,
  { policy = 'keep_phone', dryRun = false }: { policy?: ConflictPolicy; dryRun?: boolean } = {},
): Promise<MergeReport> {
  const report: MergeReport = { added: 0, unchanged: 0, conflicts: 0, skipped: 0 };
  try {
    await db.tx(async () => {
      for (const name of NAMES) {
        const columns = TABLES[name];
        const local = new Map((await db.all<Row>(`SELECT ${columns.join(', ')} FROM ${name}`)).map((r) => [r.id as string, r]));
        const insert = `INSERT INTO ${name} (${columns.join(', ')}) VALUES `;
        const one = `(${columns.map(() => '?').join(',')})`;
        const update = ` ON CONFLICT(id) DO UPDATE SET ${columns.filter((c) => c !== 'id').map((c) => `${c}=excluded.${c}`).join(', ')}`;
        const save = (rows: Row[]) => db.run(insert + rows.map(() => one).join(',') + update, rows.flatMap((row) => columns.map((c) => row[c])));
        const pending: { row: Row; isNew: boolean }[] = [];
        for (const row of snapshot[name]) {
          const mine = local.get(row.id as string);
          if (mine && same(name, mine, row)) {
            report.unchanged++;
            continue;
          }
          const untouchedPreset = mine?.updated_at === 0;
          if (mine && !untouchedPreset) {
            report.conflicts++;
            if (policy === 'keep_phone') continue;
          }
          pending.push({ row, isNew: !mine || untouchedPreset });
        }
        // Many rows in one statement restore years of records in moments instead of minutes.
        for (let i = 0; i < pending.length; i += CHUNK) {
          const chunk = pending.slice(i, i + CHUNK);
          try {
            await save(chunk.map((p) => p.row));
            report.added += chunk.filter((p) => p.isNew).length;
          } catch {
            // SQLite undid the whole statement: find the rows that cannot be stored and keep the rest.
            for (const { row, isNew } of chunk) {
              try {
                await save([row]);
                if (isNew) report.added++;
              } catch {
                report.skipped++;
              }
            }
          }
        }
      }
      if (dryRun) throw new DryRun();
    });
  } catch (error) {
    if (!(error instanceof DryRun)) throw error;
  }
  return report;
}

/** Empties this phone for another account. Settings stay; children go before the rows they point to. */
export async function eraseRecords(db: Db): Promise<void> {
  await db.tx(async () => {
    for (const name of [...NAMES].reverse()) await db.run(`DELETE FROM ${name}`);
    await db.run('DELETE FROM backup_log');
  });
}

export async function logBackup(db: Db, id: string, action: 'export' | 'restore', target: 'file' | 'drive', records: number): Promise<void> {
  await db.run('INSERT INTO backup_log (id, action, target, records, created_at) VALUES (?,?,?,?,?)', [id, action, target, records, Date.now()]);
}

export async function lastBackupAt(db: Db): Promise<number | null> {
  const row = await db.get<{ at: number | null }>(`SELECT max(created_at) AS at FROM backup_log WHERE action = 'export'`);
  return row?.at ?? null;
}
