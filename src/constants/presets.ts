import type { EntryKind, WalletType } from '@/types/models';

/**
 * Starting points only. They are copied into the database once, at onboarding, and from
 * then on the user can rename, recolour, reorder or delete every one of them.
 * Ids are fixed so the same preset on two phones is one record when a backup is merged.
 */
export interface CategoryPreset {
  key: string;
  kind: EntryKind;
  icon: string;
  color: string;
}

const expense = (key: string, icon: string, color: string): CategoryPreset => ({ key, kind: 'expense', icon, color });
const income = (key: string, icon: string, color: string): CategoryPreset => ({ key, kind: 'income', icon, color });

export const CATEGORY_PRESETS = {
  transport: expense('transport', 'bus', 'azure'),
  lunch: expense('lunch', 'utensils', 'brick'),
  snacks: expense('snacks', 'cookie', 'amber'),
  breakfast: expense('breakfast', 'coffee', 'copper'),
  tuition: expense('tuition', 'school', 'iris'),
  books: expense('books', 'book', 'teal'),
  printing: expense('printing', 'printer', 'plum'),
  mobile: expense('mobile', 'phone', 'jade'),
  entertainment: expense('entertainment', 'film', 'rose'),
  groceries: expense('groceries', 'basket', 'moss'),
  rent: expense('rent', 'home', 'iris'),
  electricity: expense('electricity', 'bolt', 'amber'),
  internet: expense('internet', 'wifi', 'teal'),
  shopping: expense('shopping', 'bag', 'plum'),
  health: expense('health', 'health', 'rose'),
  childcare: expense('childcare', 'baby', 'copper'),
  supplies: expense('supplies', 'package', 'copper'),
  staff: expense('staff', 'users', 'azure'),
  software: expense('software', 'laptop', 'iris'),
  pocket_money: income('pocket_money', 'hand_coins', 'jade'),
  salary: income('salary', 'briefcase', 'jade'),
  freelancing: income('freelancing', 'laptop', 'teal'),
  scholarship: income('scholarship', 'award', 'amber'),
  business: income('business', 'store', 'moss'),
  gift: income('gift', 'gift', 'rose'),
  other_income: income('other_income', 'coins', 'azure'),
} satisfies Record<string, CategoryPreset>;

export type PresetKey = keyof typeof CATEGORY_PRESETS;
export type Persona = 'student' | 'employee' | 'freelancer' | 'business' | 'family';

export const PERSONAS: Record<Persona, { icon: string; categories: PresetKey[]; shortcuts: PresetKey[] }> = {
  student: {
    icon: 'school',
    categories: ['transport', 'lunch', 'snacks', 'breakfast', 'tuition', 'books', 'printing', 'mobile', 'entertainment', 'pocket_money', 'scholarship', 'gift', 'other_income'],
    shortcuts: ['transport', 'lunch', 'snacks', 'printing'],
  },
  employee: {
    icon: 'briefcase',
    categories: ['transport', 'lunch', 'groceries', 'rent', 'electricity', 'internet', 'mobile', 'shopping', 'entertainment', 'health', 'salary', 'gift', 'other_income'],
    shortcuts: ['transport', 'lunch', 'groceries', 'mobile'],
  },
  freelancer: {
    icon: 'laptop',
    categories: ['internet', 'software', 'lunch', 'transport', 'groceries', 'rent', 'electricity', 'mobile', 'entertainment', 'freelancing', 'other_income'],
    shortcuts: ['lunch', 'transport', 'internet', 'software'],
  },
  business: {
    icon: 'store',
    categories: ['supplies', 'staff', 'transport', 'rent', 'electricity', 'internet', 'mobile', 'lunch', 'business', 'other_income'],
    shortcuts: ['supplies', 'transport', 'lunch', 'staff'],
  },
  family: {
    icon: 'home',
    categories: ['groceries', 'rent', 'electricity', 'internet', 'transport', 'health', 'tuition', 'childcare', 'shopping', 'entertainment', 'salary', 'business', 'gift', 'other_income'],
    shortcuts: ['groceries', 'transport', 'health', 'shopping'],
  },
};

export interface WalletPreset {
  key: string;
  type: WalletType;
  icon: string;
  color: string;
}

export const WALLET_PRESETS: WalletPreset[] = [
  { key: 'cash', type: 'cash', icon: 'banknote', color: 'jade' },
  { key: 'bkash', type: 'mobile', icon: 'phone', color: 'rose' },
  { key: 'nagad', type: 'mobile', icon: 'phone', color: 'copper' },
  { key: 'rocket', type: 'mobile', icon: 'phone', color: 'plum' },
  { key: 'bank', type: 'bank', icon: 'landmark', color: 'azure' },
  { key: 'credit_card', type: 'card', icon: 'card', color: 'iris' },
];
