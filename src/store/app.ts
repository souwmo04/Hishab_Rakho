import { getLocales } from 'expo-localization';
import * as SecureStore from 'expo-secure-store';
import { create } from 'zustand';

import type { Db } from '@/database/db';
import { readSettings, writeSetting } from '@/database/repositories';
import type { Language } from '@/i18n';
import type { WeekStart } from '@/utils/date';
import type { Digits } from '@/utils/money';

export interface Settings {
  onboarded: boolean;
  /** The first-open guide was finished or closed. */
  guideSeen: boolean;
  /** Screens whose first-visit tip was shown. */
  tipsSeen: string[];
  /** What the app calls the user. Empty until they say. */
  userName: string;
  language: Language;
  digits: Digits;
  theme: 'system' | 'light' | 'dark';
  weekStart: WeekStart;
  haptics: boolean;
  hideAmounts: boolean;
  budgetAlerts: boolean;
}

const deviceLanguage: Language = getLocales()[0]?.languageCode === 'bn' ? 'bn' : 'en';

const DEFAULTS: Settings = {
  onboarded: false,
  guideSeen: false,
  tipsSeen: [],
  userName: '',
  language: deviceLanguage,
  digits: deviceLanguage === 'bn' ? 'bangla' : 'latin',
  theme: 'system',
  weekStart: 0,
  haptics: true,
  hideAmounts: false,
  budgetAlerts: true,
};

interface AppState {
  db: Db | null;
  settings: Settings;
  /** Bumped after every write. Screens re-read what they show when it changes. */
  dataVersion: number;
}

export const useApp = create<AppState>(() => ({ db: null, settings: DEFAULTS, dataVersion: 0 }));

/** Language and theme are needed on the lock screen, before the database may be opened. */
const LOOK_KEY = 'hishab.look';

export async function loadLook(): Promise<void> {
  const saved = await SecureStore.getItemAsync(LOOK_KEY);
  if (!saved) return;
  const { language, digits, theme } = JSON.parse(saved) as Pick<Settings, 'language' | 'digits' | 'theme'>;
  useApp.setState((s) => ({ settings: { ...s.settings, language, digits, theme } }));
}

const OPENS_KEY = 'hishab.opens';

/** How many times the app had been started before, so the opening scene can change every time. */
export async function nextOpen(): Promise<number> {
  const opens = Number(await SecureStore.getItemAsync(OPENS_KEY)) || 0;
  void SecureStore.setItemAsync(OPENS_KEY, String(opens + 1)).catch(() => undefined);
  return opens;
}

export async function attachDatabase(db: Db): Promise<void> {
  const saved = await readSettings(db);
  const settings: Record<string, unknown> = { ...useApp.getState().settings };
  for (const key of Object.keys(DEFAULTS)) if (saved[key] !== undefined) settings[key] = JSON.parse(saved[key]);
  useApp.setState({ db, settings: settings as unknown as Settings });
}

export function getDb(): Db {
  const { db } = useApp.getState();
  if (!db) throw new Error('database_not_open');
  return db;
}

export async function setSettings(patch: Partial<Settings>): Promise<void> {
  const settings = { ...useApp.getState().settings, ...patch };
  useApp.setState({ settings });
  for (const [key, value] of Object.entries(patch)) await writeSetting(getDb(), key, JSON.stringify(value));
  if (patch.language || patch.digits || patch.theme) {
    const { language, digits, theme } = settings;
    await SecureStore.setItemAsync(LOOK_KEY, JSON.stringify({ language, digits, theme }));
  }
}

/** Runs a write, then tells every screen to refresh. */
export async function mutate<T>(work: (db: Db) => Promise<T>): Promise<T> {
  const result = await work(getDb());
  useApp.setState((s) => ({ dataVersion: s.dataVersion + 1 }));
  return result;
}
