/**
 * Money is always an integer number of minor units (poisha). Parsing works on the
 * digits as text, so no amount ever passes through floating-point arithmetic.
 */
export interface Currency {
  code: string;
  symbol: string;
  /** Digits after the decimal point. */
  decimals: number;
  /** `lakh` groups as 12,34,567; `thousand` groups as 1,234,567. */
  grouping: 'lakh' | 'thousand';
}

export const CURRENCIES = {
  BDT: { code: 'BDT', symbol: '৳', decimals: 2, grouping: 'lakh' },
} as const satisfies Record<string, Currency>;

export type Digits = 'latin' | 'bangla';

const BANGLA = '০১২৩৪৫৬৭৮৯';
/** ৳99,99,99,999.99 — far below Number.MAX_SAFE_INTEGER even when summed. */
export const MAX_MINOR = 99_999_999_999;

export function localizeDigits(text: string, digits: Digits): string {
  return digits === 'bangla' ? text.replace(/[0-9]/g, (d) => BANGLA[Number(d)]) : text;
}

export function latinDigits(text: string): string {
  return text.replace(/[০-৯]/g, (d) => String(BANGLA.indexOf(d)));
}

function group(whole: string, grouping: Currency['grouping']): string {
  if (whole.length <= 3) return whole;
  if (grouping === 'thousand') return whole.replace(/\B(?=(\d{3})+$)/g, ',');
  const head = whole.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',');
  return `${head},${whole.slice(-3)}`;
}

export interface FormatOptions {
  digits?: Digits;
  currency?: Currency;
  /** `auto` shows a minus only; `always` also shows a plus. */
  sign?: 'auto' | 'always' | 'never';
  symbol?: boolean;
}

export function formatMoney(minor: number, options: FormatOptions = {}): string {
  const { digits = 'latin', currency = CURRENCIES.BDT, sign = 'auto', symbol = true } = options;
  const scale = 10 ** currency.decimals;
  const abs = Math.abs(Math.trunc(minor));
  const fraction = abs % scale;
  const whole = group(String((abs - fraction) / scale), currency.grouping);
  const tail = fraction ? `.${String(fraction).padStart(currency.decimals, '0')}` : '';
  const prefix = sign === 'never' || minor === 0 ? '' : minor < 0 ? '−' : sign === 'always' ? '+' : '';
  return prefix + (symbol ? currency.symbol : '') + localizeDigits(whole + tail, digits);
}

/** Short axis/legend form: 950, 1.5K, 2.3L (lakh), 1.2Cr. */
export function compactMoney(minor: number, digits: Digits, units: { k: string; l: string; cr: string }): string {
  const taka = Math.abs(minor) / 100;
  const [value, unit] =
    taka >= 1e7 ? [taka / 1e7, units.cr] : taka >= 1e5 ? [taka / 1e5, units.l] : taka >= 1e3 ? [taka / 1e3, units.k] : [taka, ''];
  const text = value >= 100 || !unit ? String(Math.round(value)) : String(Math.round(value * 10) / 10);
  return localizeDigits(text, digits) + unit;
}

/** Accepts Latin or Bangla digits and separators. Returns null for anything that is not an amount. */
export function parseMoney(input: string, currency: Currency = CURRENCIES.BDT): number | null {
  const text = latinDigits(input).replace(/[,\s৳]/g, '');
  const match = /^(\d*)(?:\.(\d*))?$/.exec(text);
  if (!match || (!match[1] && !match[2])) return null;
  if ((match[2] ?? '').length > currency.decimals) return null;
  const minor = Number(match[1] || '0') * 10 ** currency.decimals + Number((match[2] ?? '').padEnd(currency.decimals, '0') || '0');
  return minor <= MAX_MINOR ? minor : null;
}

/** Editable text for an amount, e.g. 15050 → "150.50", 1000 → "10". */
export function minorToInput(minor: number): string {
  return formatMoney(minor, { symbol: false }).replace(/,/g, '');
}

/** Applies one keypad press to an amount being typed. Ignores presses that would make it invalid. */
export function pressKey(current: string, key: string): string {
  if (key === 'del') return current.slice(0, -1);
  if (key === '.') return current.includes('.') ? current : `${current || '0'}.`;
  const next = current === '0' ? key.replace(/^0+/, '') || '0' : current + key;
  return parseMoney(next) === null ? current : next;
}

/** Rounds to whole taka, for averages, where poisha would only suggest a precision that is not there. */
export const wholeTaka = (minor: number): number => Math.round(minor / 100) * 100;
