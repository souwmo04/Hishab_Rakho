/** Domain models. Every `*Minor` value is an integer number of poisha (1/100 taka). */

export type EntryKind = 'expense' | 'income';
export type WalletType = 'cash' | 'mobile' | 'bank' | 'card' | 'other';
export type DebtDirection = 'lent' | 'borrowed';
export type BudgetPeriod = 'daily' | 'weekly' | 'monthly';

/** Calendar date in the user's timezone, `YYYY-MM-DD`. */
export type LocalDate = string;

interface Named {
  id: string;
  /** Text the user typed. Null while the item still uses a translated preset name. */
  name: string | null;
  presetKey: string | null;
  icon: string;
  color: string;
  sortOrder: number;
  archived: boolean;
}

export interface Wallet extends Named {
  type: WalletType;
  openingMinor: number;
}

export interface WalletWithBalance extends Wallet {
  balanceMinor: number;
}

export interface Category extends Named {
  kind: EntryKind;
  isShortcut: boolean;
  defaultMinor: number | null;
}

export interface Transaction {
  id: string;
  kind: EntryKind;
  amountMinor: number;
  walletId: string;
  categoryId: string | null;
  occurredAt: number;
  localDate: LocalDate;
  description: string | null;
  note: string | null;
}

export interface Transfer {
  id: string;
  fromWalletId: string;
  toWalletId: string;
  amountMinor: number;
  occurredAt: number;
  localDate: LocalDate;
  note: string | null;
}

export interface Debt {
  id: string;
  direction: DebtDirection;
  person: string;
  amountMinor: number;
  /** When set, lending/borrowing moved money in or out of this wallet. */
  walletId: string | null;
  occurredAt: number;
  localDate: LocalDate;
  dueDate: LocalDate | null;
  reason: string | null;
  note: string | null;
}

export type DebtStatus = 'open' | 'partial' | 'settled' | 'overdue';

export interface DebtWithProgress extends Debt {
  repaidMinor: number;
  outstandingMinor: number;
  status: DebtStatus;
}

export interface Repayment {
  id: string;
  debtId: string;
  amountMinor: number;
  walletId: string | null;
  occurredAt: number;
  localDate: LocalDate;
  note: string | null;
}

export interface Budget {
  id: string;
  period: BudgetPeriod;
  categoryId: string | null;
  limitMinor: number;
}

export interface BudgetWithSpend extends Budget {
  spentMinor: number;
}

/** One line in the history: a transaction, transfer, debt or repayment. */
export interface ActivityItem {
  id: string;
  source: 'transaction' | 'transfer' | 'debt' | 'repayment';
  kind: 'expense' | 'income' | 'transfer' | 'lent' | 'borrowed' | 'repaid_in' | 'repaid_out';
  amountMinor: number;
  walletId: string | null;
  toWalletId: string | null;
  categoryId: string | null;
  debtId: string | null;
  person: string | null;
  occurredAt: number;
  localDate: LocalDate;
  description: string | null;
  note: string | null;
}
