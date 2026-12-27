import type { Db } from './db';

/**
 * Append-only. Never edit a migration that has shipped: add a new one.
 * Each entry runs in one transaction together with its version bump.
 */
export const MIGRATIONS: string[] = [
  /* 1: initial schema */ `
  CREATE TABLE settings (
    key   TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  ) WITHOUT ROWID;

  CREATE TABLE wallets (
    id            TEXT PRIMARY KEY NOT NULL,
    name          TEXT,
    preset_key    TEXT,
    type          TEXT NOT NULL CHECK (type IN ('cash','mobile','bank','card','other')),
    icon          TEXT NOT NULL,
    color         TEXT NOT NULL,
    opening_minor INTEGER NOT NULL DEFAULT 0 CHECK (typeof(opening_minor) = 'integer'),
    sort_order    INTEGER NOT NULL DEFAULT 0,
    archived      INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0,1)),
    updated_at    INTEGER NOT NULL DEFAULT 0,
    CHECK (name IS NOT NULL OR preset_key IS NOT NULL)
  );

  CREATE TABLE categories (
    id            TEXT PRIMARY KEY NOT NULL,
    kind          TEXT NOT NULL CHECK (kind IN ('expense','income')),
    name          TEXT,
    preset_key    TEXT,
    icon          TEXT NOT NULL,
    color         TEXT NOT NULL,
    is_shortcut   INTEGER NOT NULL DEFAULT 0 CHECK (is_shortcut IN (0,1)),
    default_minor INTEGER CHECK (default_minor IS NULL OR (typeof(default_minor) = 'integer' AND default_minor > 0)),
    sort_order    INTEGER NOT NULL DEFAULT 0,
    archived      INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0,1)),
    updated_at    INTEGER NOT NULL DEFAULT 0,
    CHECK (name IS NOT NULL OR preset_key IS NOT NULL)
  );

  CREATE TABLE transactions (
    id           TEXT PRIMARY KEY NOT NULL,
    kind         TEXT NOT NULL CHECK (kind IN ('expense','income')),
    amount_minor INTEGER NOT NULL CHECK (typeof(amount_minor) = 'integer' AND amount_minor > 0),
    wallet_id    TEXT NOT NULL REFERENCES wallets(id) ON DELETE RESTRICT,
    category_id  TEXT REFERENCES categories(id) ON DELETE SET NULL,
    occurred_at  INTEGER NOT NULL,
    local_date   TEXT NOT NULL CHECK (local_date GLOB '????-??-??'),
    description  TEXT,
    note         TEXT,
    updated_at   INTEGER NOT NULL
  );
  CREATE INDEX idx_tx_date     ON transactions(local_date, kind);
  CREATE INDEX idx_tx_time     ON transactions(occurred_at);
  CREATE INDEX idx_tx_wallet   ON transactions(wallet_id);
  CREATE INDEX idx_tx_category ON transactions(category_id, local_date);

  CREATE TABLE wallet_transfers (
    id             TEXT PRIMARY KEY NOT NULL,
    from_wallet_id TEXT NOT NULL REFERENCES wallets(id) ON DELETE RESTRICT,
    to_wallet_id   TEXT NOT NULL REFERENCES wallets(id) ON DELETE RESTRICT,
    amount_minor   INTEGER NOT NULL CHECK (typeof(amount_minor) = 'integer' AND amount_minor > 0),
    occurred_at    INTEGER NOT NULL,
    local_date     TEXT NOT NULL CHECK (local_date GLOB '????-??-??'),
    note           TEXT,
    updated_at     INTEGER NOT NULL,
    CHECK (from_wallet_id <> to_wallet_id)
  );
  CREATE INDEX idx_transfer_time ON wallet_transfers(occurred_at);
  CREATE INDEX idx_transfer_from ON wallet_transfers(from_wallet_id);
  CREATE INDEX idx_transfer_to   ON wallet_transfers(to_wallet_id);

  CREATE TABLE debts (
    id           TEXT PRIMARY KEY NOT NULL,
    direction    TEXT NOT NULL CHECK (direction IN ('lent','borrowed')),
    person       TEXT NOT NULL CHECK (length(trim(person)) > 0),
    amount_minor INTEGER NOT NULL CHECK (typeof(amount_minor) = 'integer' AND amount_minor > 0),
    wallet_id    TEXT REFERENCES wallets(id) ON DELETE RESTRICT,
    occurred_at  INTEGER NOT NULL,
    local_date   TEXT NOT NULL CHECK (local_date GLOB '????-??-??'),
    due_date     TEXT CHECK (due_date IS NULL OR due_date GLOB '????-??-??'),
    reason       TEXT,
    note         TEXT,
    updated_at   INTEGER NOT NULL
  );
  CREATE INDEX idx_debt_direction ON debts(direction, occurred_at);
  CREATE INDEX idx_debt_wallet    ON debts(wallet_id);

  CREATE TABLE repayments (
    id           TEXT PRIMARY KEY NOT NULL,
    debt_id      TEXT NOT NULL REFERENCES debts(id) ON DELETE CASCADE,
    amount_minor INTEGER NOT NULL CHECK (typeof(amount_minor) = 'integer' AND amount_minor > 0),
    wallet_id    TEXT REFERENCES wallets(id) ON DELETE RESTRICT,
    occurred_at  INTEGER NOT NULL,
    local_date   TEXT NOT NULL CHECK (local_date GLOB '????-??-??'),
    note         TEXT,
    updated_at   INTEGER NOT NULL
  );
  CREATE INDEX idx_repay_debt   ON repayments(debt_id);
  CREATE INDEX idx_repay_wallet ON repayments(wallet_id);

  CREATE TABLE budgets (
    id          TEXT PRIMARY KEY NOT NULL,
    period      TEXT NOT NULL CHECK (period IN ('daily','weekly','monthly')),
    category_id TEXT REFERENCES categories(id) ON DELETE CASCADE,
    limit_minor INTEGER NOT NULL CHECK (typeof(limit_minor) = 'integer' AND limit_minor > 0),
    updated_at  INTEGER NOT NULL
  );
  CREATE UNIQUE INDEX idx_budget_scope ON budgets(period, ifnull(category_id, ''));

  CREATE TABLE backup_log (
    id         TEXT PRIMARY KEY NOT NULL,
    action     TEXT NOT NULL CHECK (action IN ('export','restore')),
    target     TEXT NOT NULL CHECK (target IN ('file','drive')),
    records    INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );

  /* A repayment can never exceed what is still owed. */
  CREATE TRIGGER repayment_limit_insert BEFORE INSERT ON repayments
  WHEN NEW.amount_minor + (SELECT ifnull(sum(amount_minor),0) FROM repayments WHERE debt_id = NEW.debt_id)
     > (SELECT amount_minor FROM debts WHERE id = NEW.debt_id)
  BEGIN SELECT RAISE(ABORT, 'repayment_exceeds_debt'); END;

  CREATE TRIGGER debt_amount_floor BEFORE UPDATE OF amount_minor ON debts
  WHEN NEW.amount_minor < (SELECT ifnull(sum(amount_minor),0) FROM repayments WHERE debt_id = NEW.id)
  BEGIN SELECT RAISE(ABORT, 'debt_below_repaid'); END;

  /* The ledger. Balances are always derived from it and never stored. */
  CREATE VIEW ledger AS
    SELECT id AS source_id, 'opening' AS source, id AS wallet_id, opening_minor AS delta_minor FROM wallets
    UNION ALL
    SELECT id, 'transaction', wallet_id, CASE kind WHEN 'income' THEN amount_minor ELSE -amount_minor END FROM transactions
    UNION ALL
    SELECT id, 'transfer', from_wallet_id, -amount_minor FROM wallet_transfers
    UNION ALL
    SELECT id, 'transfer', to_wallet_id, amount_minor FROM wallet_transfers
    UNION ALL
    SELECT id, 'debt', wallet_id, CASE direction WHEN 'borrowed' THEN amount_minor ELSE -amount_minor END
      FROM debts WHERE wallet_id IS NOT NULL
    UNION ALL
    SELECT r.id, 'repayment', r.wallet_id, CASE d.direction WHEN 'lent' THEN r.amount_minor ELSE -r.amount_minor END
      FROM repayments r JOIN debts d ON d.id = r.debt_id WHERE r.wallet_id IS NOT NULL;

  /* Everything that happened, newest-first queries read from here. */
  CREATE VIEW activity AS
    SELECT id, 'transaction' AS source, kind, amount_minor, wallet_id, NULL AS to_wallet_id, category_id,
           NULL AS debt_id, NULL AS person, occurred_at, local_date, description, note FROM transactions
    UNION ALL
    SELECT id, 'transfer', 'transfer', amount_minor, from_wallet_id, to_wallet_id, NULL,
           NULL, NULL, occurred_at, local_date, NULL, note FROM wallet_transfers
    UNION ALL
    SELECT id, 'debt', direction, amount_minor, wallet_id, NULL, NULL,
           id, person, occurred_at, local_date, reason, note FROM debts
    UNION ALL
    SELECT r.id, 'repayment', CASE d.direction WHEN 'lent' THEN 'repaid_in' ELSE 'repaid_out' END, r.amount_minor,
           r.wallet_id, NULL, NULL, d.id, d.person, r.occurred_at, r.local_date, d.reason, r.note
      FROM repayments r JOIN debts d ON d.id = r.debt_id;
  `,
];

export async function migrate(db: Db, migrations: string[] = MIGRATIONS): Promise<void> {
  const row = await db.get<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  if (current > migrations.length) {
    // Data written by a newer app version. Refuse to touch it.
    throw new Error('database_newer_than_app');
  }
  for (let version = current; version < migrations.length; version++) {
    await db.tx(async () => {
      await db.exec(migrations[version]);
      await db.exec(`PRAGMA user_version = ${version + 1}`);
    });
  }
}
