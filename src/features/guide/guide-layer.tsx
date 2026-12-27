import { usePathname, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, StyleSheet, useWindowDimensions, View } from 'react-native';
import { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { GoogleButton } from '@/components/ui/google-button';
import { Press } from '@/components/ui/press';
import { Reveal } from '@/components/ui/reveal';
import { Txt } from '@/components/ui/txt';
import { listActivity } from '@/database/repositories';
import { useAccountWork } from '@/features/settings/use-sign-in';
import { useI18n } from '@/hooks/use-i18n';
import { useQuery } from '@/hooks/use-query';
import { useColors } from '@/hooks/use-theme';
import { useAccount } from '@/store/account';
import { useApp } from '@/store/app';
import { endGuide, guideNext, guideTargets, markTip, startGuide, useGuide } from '@/store/guide';
import { openNameSheet } from '@/store/name-sheet';
import { useOpens } from '@/store/opens';
import { showToast } from '@/store/toast';
import { GUTTER, radius, space } from '@/theme/tokens';

import { Confetti } from './confetti';
import { Bubble, Popup } from './popup';
import { Spotlight, type Rect } from './spotlight';
import { GUIDE_PATH, PRACTICE, tipFor, WORTH_SAVING, type GuideStep, type Tip } from './steps';

const TAB_BAR = 64;
const same = (a: Rect | null, b: Rect | null) => a === b || (!!a && !!b && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height);

/** Follows a real control on screen, also while its list loads, scrolls or reorders. */
function useTarget(name: 'add' | 'entry', outset: number): Rect | null {
  const [rect, setRect] = useState<Rect | null>(null);
  useEffect(() => {
    const look = () => {
      const view = guideTargets.get(name);
      if (!view) return setRect(null);
      view.measureInWindow((x, y, width, height) => {
        const next = width > 0 && height > 0 ? { x: Math.max(0, x - outset), y: y - outset, width: width + outset * 2, height: height + outset * 2 } : null;
        setRect((now) => (same(now, next) ? now : next));
      });
    };
    look();
    const timer = setInterval(look, 200);
    return () => clearInterval(timer);
  }, [name, outset]);
  return rect;
}

function Dots({ step }: { step: GuideStep }) {
  const { t } = useI18n();
  const colors = useColors();
  const at = PRACTICE.indexOf(step);
  return (
    <View accessible accessibilityLabel={t('guide_progress', { n: at + 1, total: PRACTICE.length })} style={{ flex: 1, flexDirection: 'row', gap: 6 }}>
      {PRACTICE.map((key, i) => <View key={key} style={{ width: i === at ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: i <= at ? colors.marigold : colors.stitchOff }} />)}
    </View>
  );
}

/** One thing to do, pointing at the real control. Doing it moves the guide on. */
function Practice({ step }: { step: 'add' | 'edit' | 'remove' }) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const target = useTarget(step === 'add' ? 'add' : 'entry', step === 'add' ? 7 : 0);
  if (!target) return null;
  const above = target.y > height / 2;
  const x = Math.min(width - GUTTER * 2 - 40, Math.max(40, target.x + target.width / 2 - GUTTER));
  return (
    <>
      <Spotlight hole={target} corner={step === 'add' ? radius.lg + 7 : radius.sm} />
      <View pointerEvents="box-none" style={[{ position: 'absolute', left: GUTTER, right: GUTTER }, above ? { bottom: height - target.y + 24 } : { top: Math.max(insets.top, target.y + target.height + 24) }]}>
        <Bubble key={step} title={t(`guide_${step}`)} body={t(`guide_${step}_body`)} pointer={{ side: above ? 'bottom' : 'top', x }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
            <Dots step={step} />
            {step === 'remove' ? null : <Quiet label={t('guide_stop')} onPress={endGuide} />}
            <Quiet label={t(step === 'remove' ? 'guide_keep' : 'guide_skip')} onPress={guideNext} />
          </View>
        </Bubble>
      </View>
    </>
  );
}

function Quiet({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} hitSlop={8} style={{ minHeight: 44, justifyContent: 'center' }}>
      <Txt variant="label" tone="accent">{label}</Txt>
    </Press>
  );
}

function Guide({ step }: { step: GuideStep }) {
  const { t } = useI18n();
  const restore = useGuide((s) => s.restore);
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      endGuide();
      return true;
    });
    return () => back.remove();
  }, []);
  if (step === 'add' || step === 'edit' || step === 'remove') return <Practice step={step} />;
  const finish = async () => {
    await restore?.();
    guideNext();
  };
  return (
    <>
      <Reveal entering={FadeIn.duration(200)} style={StyleSheet.absoluteFill}><Spotlight hole={null} corner={0} /></Reveal>
      <Popup title={t(`guide_${step}`)} body={t(step === 'end' && restore ? 'guide_end_removed' : `guide_${step}_body`)} happy>
        <Button label={t(step === 'start' ? 'guide_go' : 'guide_done')} onPress={guideNext} />
        {step === 'start' ? <Button kind="ghost" label={t('guide_later')} onPress={endGuide} /> : null}
        {step === 'end' && restore ? <Button kind="ghost" label={t('guide_restore')} onPress={() => void finish()} /> : null}
      </Popup>
      {step === 'end' ? <Confetti /> : null}
    </>
  );
}

/** A small hint the first time a screen is opened. It blocks nothing, and leaving the screen dismisses it too. */
function TipBubble({ tip, tabbed }: { tip: Tip; tabbed: boolean }) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    let visible = false;
    const timer = setTimeout(() => {
      visible = true;
      setShown(true);
    }, 700);
    return () => {
      clearTimeout(timer);
      if (visible) markTip(tip);
    };
  }, [tip]);
  if (!shown) return null;
  return (
    <Reveal entering={FadeInDown.duration(260)} pointerEvents="box-none" style={{ position: 'absolute', left: GUTTER, right: GUTTER, bottom: insets.bottom + (tabbed ? TAB_BAR : 0) + space.md }}>
      <Bubble title={t(`tip_${tip}`)} body={t(`tip_${tip}_body`)}>
        <Button kind="secondary" style={{ minHeight: 46 }} label={t('got_it')} onPress={() => markTip(tip)} />
      </Bubble>
    </Reveal>
  );
}

/** Asked once, when there is something to lose. */
function SaveAccount() {
  const { t } = useI18n();
  const router = useRouter();
  const { busy, enter } = useAccountWork();
  const [shown, setShown] = useState(false);
  const enough = useQuery('worth-saving', async (db) => (await listActivity(db, { limit: WORTH_SAVING })).length >= WORTH_SAVING);
  useEffect(() => {
    if (!enough) return;
    // After the total has finished counting.
    const timer = setTimeout(() => setShown(true), 2200);
    return () => clearTimeout(timer);
  }, [enough]);
  if (!shown) return null;
  const signIn = async () => {
    const copy = await enter();
    if (copy === undefined) return;
    markTip('save');
    // The account section shows what the account holds and asks before adding it.
    if (copy) return router.push('/settings');
    showToast(t('signed_in'));
    openNameSheet();
  };
  return (
    <>
      <Reveal entering={FadeIn.duration(200)} style={StyleSheet.absoluteFill}><Spotlight hole={null} corner={0} /></Reveal>
      <Popup title={t('save_account')} body={t('save_account_body')}>
        <GoogleButton label={t(busy ? 'working' : 'continue_google')} disabled={busy} onPress={() => void signIn()} />
        <Button kind="ghost" label={t('guide_later')} disabled={busy} onPress={() => markTip('save')} />
      </Popup>
    </>
  );
}

/** Above all screens: the guide, the tips and the request to save the account. Never more than one at a time. */
export function GuideLayer() {
  const path = usePathname();
  const router = useRouter();
  const step = useGuide((s) => s.step);
  const seen = useApp((s) => s.settings.guideSeen);
  const tipsSeen = useApp((s) => s.settings.tipsSeen);
  const opens = useOpens((s) => s.count);
  const signedIn = useAccount((s) => s.account !== null);
  const moved = useRef<GuideStep | null>(null);

  useEffect(() => {
    if (!seen && opens > 0 && !useGuide.getState().step) startGuide();
  }, [opens, seen]);

  // Once per step, and only after the entry screen has closed.
  useEffect(() => {
    if (!step) {
      moved.current = null;
      return;
    }
    if (path === '/entry' || moved.current === step) return;
    moved.current = step;
    if (GUIDE_PATH[step] !== path) router.navigate(GUIDE_PATH[step]);
  }, [path, router, step]);

  if (opens === 0) return null;
  if (step) return GUIDE_PATH[step] === path ? <View pointerEvents="box-none" style={StyleSheet.absoluteFill}><Guide key={step} step={step} /></View> : null;
  if (!seen) return null;
  const tip = tipFor(path, tipsSeen, false);
  if (tip) return <TipBubble key={tip} tip={tip} tabbed={tip === 'activity' || tip === 'money' || tip === 'insights'} />;
  if (path === '/' && !signedIn && !tipsSeen.includes('save')) return <View pointerEvents="box-none" style={StyleSheet.absoluteFill}><SaveAccount key={opens} /></View>;
  return null;
}
