import { AnekBangla_400Regular } from '@expo-google-fonts/anek-bangla/400Regular';
import { AnekBangla_500Medium } from '@expo-google-fonts/anek-bangla/500Medium';
import { AnekBangla_600SemiBold } from '@expo-google-fonts/anek-bangla/600SemiBold';
import { AnekBangla_700Bold } from '@expo-google-fonts/anek-bangla/700Bold';
import { AnekBangla_800ExtraBold } from '@expo-google-fonts/anek-bangla/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useCallback, useEffect, useState } from 'react';
import { Modal, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { FeedbackHost } from '@/components/ui/feedback';
import { GuideLayer } from '@/features/guide/guide-layer';
import { NameSheet } from '@/features/settings/name-sheet';
import { openAppDatabase } from '@/database/expo';
import { useCountOpens } from '@/hooks/use-count-opens';
import { useI18n } from '@/hooks/use-i18n';
import { useColors, useIsDark } from '@/hooks/use-theme';
import { clearExports } from '@/services/backup/files';
import { loadLock, useLock } from '@/services/lock';
import { watchAccount } from '@/store/account';
import { attachDatabase, loadLook, nextOpen, useApp } from '@/store/app';

import { Problem } from './error-screens';
import { LockScreen } from './lock-screen';
import { OpeningScene } from './opening/opening-scene';
import { useAutoLock } from './use-auto-lock';

void SplashScreen.preventAutoHideAsync();

export function RootLayout() {
  const [fontsReady, fontError] = useFonts({ AnekBangla_400Regular, AnekBangla_500Medium, AnekBangla_600SemiBold, AnekBangla_700Bold, AnekBangla_800ExtraBold });
  const [checked, setChecked] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const locked = useLock((s) => s.locked);
  const db = useApp((s) => s.db);
  const onboarded = useApp((s) => s.settings.onboarded);
  const colors = useColors();
  const dark = useIsDark();
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const [opening, setOpening] = useState(!reduced);
  const [opens, setOpens] = useState(0);
  const opened = useCallback(() => setOpening(false), []);
  useAutoLock();

  useEffect(() => {
    clearExports();
    Promise.all([loadLook(), loadLock(), nextOpen().then(setOpens, () => undefined)]).then(() => setChecked(true), () => setFailed(true));
  }, [attempt]);

  // The encrypted database is opened only after the lock has been passed.
  useEffect(() => {
    if (!checked || locked || db) return;
    openAppDatabase().then(attachDatabase).catch((error: unknown) => {
      console.error('Could not open the database', error);
      setFailed(true);
    });
  }, [attempt, checked, db, locked]);

  useCountOpens(!!db && !locked && !opening);
  useEffect(() => (db ? watchAccount() : undefined), [db]);

  const settled = (fontsReady || !!fontError) && (failed || (checked && (locked || !!db)));
  useEffect(() => {
    // The opening cover hides the splash screen itself, once it is drawn underneath.
    if (settled && !opening) SplashScreen.hide();
  }, [opening, settled]);
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.page);
  }, [colors.page]);

  if (!settled) return null;

  const retry = () => {
    setFailed(false);
    setAttempt((n) => n + 1);
  };
  let content;
  if (failed) content = <Problem title={t('db_error_title')} body={t('db_error_body')} onRetry={retry} />;
  else if (!db) content = <LockScreen />;
  else {
    content = (
      <>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.page }, animation: 'slide_from_right' }}>
          <Stack.Protected guard={onboarded}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="entry" options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="wallet/[id]" />
            <Stack.Screen name="wallet/form" />
            <Stack.Screen name="due/[id]" />
            <Stack.Screen name="due/form" />
            <Stack.Screen name="budgets" />
            <Stack.Screen name="categories" />
            <Stack.Screen name="category-form" />
            <Stack.Screen name="settings" />
            <Stack.Screen name="app-lock" />
            <Stack.Screen name="backup" />
          </Stack.Protected>
          <Stack.Protected guard={!onboarded}>
            <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
          </Stack.Protected>
        </Stack>
        {onboarded && !opening ? <GuideLayer /> : null}
        <NameSheet />
        <FeedbackHost />
        {/* A Modal, so it also covers any open sheet when the app locks again. */}
        <Modal visible={locked} animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => undefined}>
          <LockScreen />
        </Modal>
      </>
    );
  }
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <View style={{ flex: 1, backgroundColor: colors.page }}>{content}</View>
        {opening ? <OpeningScene opens={opens} onDone={opened} /> : null}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
