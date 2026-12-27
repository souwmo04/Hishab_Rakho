import type { LocalDate } from '@/types/models';
import { parseLocalDate } from '@/utils/date';

export type Language = 'en' | 'bn';

const MONTHS: Record<Language, string[]> = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  bn: ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'],
};
const MONTHS_SHORT: Record<Language, string[]> = {
  en: MONTHS.en.map((m) => m.slice(0, 3)),
  bn: ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রি', 'মে', 'জুন', 'জুলা', 'আগ', 'সেপ্ট', 'অক্টো', 'নভে', 'ডিসে'],
};
export const WEEKDAYS: Record<Language, string[]> = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  bn: ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'],
};
export const WEEKDAYS_SHORT: Record<Language, string[]> = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  bn: ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'],
};

export type DateStyle = 'day' | 'short' | 'full' | 'month' | 'monthShort' | 'weekday';

/** Hermes ships partial Intl data on some Android versions, so names are bundled. Digits stay Latin here. */
export function dateText(date: LocalDate, style: DateStyle, language: Language): string {
  const d = parseLocalDate(date);
  const [y, m, day] = [d.getFullYear(), d.getMonth(), d.getDate()];
  switch (style) {
    case 'day': return String(day);
    case 'short': return `${day} ${MONTHS_SHORT[language][m]}`;
    case 'full': return `${day} ${MONTHS[language][m]} ${y}`;
    case 'month': return `${MONTHS[language][m]} ${y}`;
    case 'monthShort': return MONTHS_SHORT[language][m];
    case 'weekday': return WEEKDAYS_SHORT[language][d.getDay()];
  }
}

export function timeText(at: number, language: Language): string {
  const d = new Date(at);
  const h = d.getHours();
  const clock = `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (language === 'en') return `${clock} ${h < 12 ? 'AM' : 'PM'}`;
  const part = h < 4 ? 'রাত' : h < 6 ? 'ভোর' : h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' : h < 18 ? 'বিকাল' : h < 20 ? 'সন্ধ্যা' : 'রাত';
  return `${part} ${clock}`;
}
