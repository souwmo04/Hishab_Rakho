import { translate, type MessageKey, type Params } from '@/i18n';
import { dateText, timeText, WEEKDAYS, WEEKDAYS_SHORT, type DateStyle } from '@/i18n/dates';
import { useApp, type Settings } from '@/store/app';
import type { Category, LocalDate, Wallet } from '@/types/models';
import { addDays, toLocalDate } from '@/utils/date';
import { compactMoney, formatMoney, localizeDigits, type FormatOptions } from '@/utils/money';

const HIDDEN = '৳••••';

export function createI18n({ language, digits, hideAmounts }: Pick<Settings, 'language' | 'digits' | 'hideAmounts'>) {
  const t = (key: MessageKey, params?: Params) => translate(language, digits, key, params);
  const num = (value: string | number) => localizeDigits(String(value), digits);
  const nameOf = (item: Pick<Category | Wallet, 'name' | 'presetKey'>, prefix: 'c' | 'w') =>
    item.name ?? t(`${prefix}_${item.presetKey}` as MessageKey);
  return {
    t,
    num,
    language,
    digits,
    hideAmounts,
    /** Formats an amount, or masks it when the user has hidden amounts. */
    money: (minor: number, options?: FormatOptions) => (hideAmounts ? HIDDEN : formatMoney(minor, { digits, ...options })),
    /** Always readable: for amounts the user is typing or just entered. */
    plainMoney: (minor: number, options?: FormatOptions) => formatMoney(minor, { digits, ...options }),
    compact: (minor: number) => (hideAmounts ? '••' : compactMoney(minor, digits, { k: t('unit_k'), l: t('unit_l'), cr: t('unit_cr') })),
    date: (date: LocalDate, style: DateStyle = 'short') => num(dateText(date, style, language)),
    relativeDate: (date: LocalDate) => {
      const today = toLocalDate(new Date());
      if (date === today) return t('today');
      if (date === addDays(today, -1)) return t('yesterday');
      return `${num(dateText(date, 'weekday', language))}, ${num(dateText(date, 'short', language))}${date.slice(0, 4) === today.slice(0, 4) ? '' : ` ${num(date.slice(0, 4))}`}`;
    },
    time: (at: number) => num(timeText(at, language)),
    weekdays: WEEKDAYS[language],
    weekdaysShort: WEEKDAYS_SHORT[language],
    categoryName: (c: Pick<Category, 'name' | 'presetKey'> | null | undefined) => (c ? nameOf(c, 'c') : t('uncategorized')),
    walletName: (w: Pick<Wallet, 'name' | 'presetKey'> | null | undefined) => (w ? nameOf(w, 'w') : ''),
  };
}

export type I18n = ReturnType<typeof createI18n>;

export function useI18n(): I18n {
  const language = useApp((s) => s.settings.language);
  const digits = useApp((s) => s.settings.digits);
  const hideAmounts = useApp((s) => s.settings.hideAmounts);
  return createI18n({ language, digits, hideAmounts });
}
