import type { Digits } from '@/utils/money';
import { localizeDigits } from '@/utils/money';

import { bn } from './bn';
import type { Language } from './dates';
import { en, type MessageKey, type Messages } from './en';

export type { Language, MessageKey };

const MESSAGES: Record<Language, Messages> = { en, bn };

export type Params = Record<string, string | number>;

export function translate(language: Language, digits: Digits, key: MessageKey, params?: Params): string {
  const text = MESSAGES[language][key];
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = params[name] ?? '';
    return typeof value === 'number' ? localizeDigits(String(value), digits) : value;
  });
}
