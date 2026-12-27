import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/ui/icon';
import { Press } from '@/components/ui/press';
import { Txt } from '@/components/ui/txt';
import { GuideRing } from '@/features/guide/guide-ring';
import { useI18n } from '@/hooks/use-i18n';
import { useColors } from '@/hooks/use-theme';
import type { MessageKey } from '@/i18n';
import { haptic } from '@/services/haptics';
import { useGuide } from '@/store/guide';
import { radius } from '@/theme/tokens';

/** Five equal slots. The middle one is the add button, not a destination. */
const SLOTS: ({ name: string; icon: IconName; label: MessageKey } | null)[] = [
  { name: 'index', icon: 'home', label: 'tab_home' },
  { name: 'activity', icon: 'activity', label: 'tab_activity' },
  null,
  { name: 'money', icon: 'wallet', label: 'tab_money' },
  { name: 'insights', icon: 'chart', label: 'tab_insights' },
];
const MARK = 28;

export function TabBar({ active, onSelect }: { active: string; onSelect: (name: string) => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const reduced = useReducedMotion();
  const { t } = useI18n();
  const pointAtAdd = useGuide((s) => s.step === 'add');
  const [width, setWidth] = useState(0);
  const slot = width / SLOTS.length;
  const x = SLOTS.findIndex((s) => s?.name === active) * slot + (slot - MARK) / 2;
  const mark = useAnimatedStyle(() => ({ transform: [{ translateX: reduced ? x : withSpring(x, { damping: 24, stiffness: 260 }) }] }));
  return (
    <View style={{ backgroundColor: colors.sheet, borderTopWidth: 1, borderTopColor: colors.rule, paddingBottom: insets.bottom }}>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', height: 64 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 ? <Animated.View style={[{ position: 'absolute', top: -1, width: MARK, height: 4, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, backgroundColor: colors.accent }, mark]} /> : null}
        {SLOTS.map((item) => {
          if (!item) {
            return (
              <View key="add" style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <Press
                  accessibilityLabel={t('add_entry')}
                  shrink={0.9}
                  onPress={() => {
                    haptic.press();
                    router.push('/entry');
                  }}
                  style={{ width: 54, height: 48, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cover }}>
                  <Icon name="add" size={26} color={colors.onCover} strokeWidth={2.5} />
                  {pointAtAdd ? <GuideRing radius={radius.lg + 5} outset={5} /> : null}
                </Press>
              </View>
            );
          }
          const selected = item.name === active;
          return (
            <Press
              key={item.name}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              accessibilityLabel={t(item.label)}
              onPress={() => {
                if (!selected) haptic.tap();
                onSelect(item.name);
              }}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
              <Icon name={item.icon} size={22} color={selected ? colors.accent : colors.inkMuted} strokeWidth={selected ? 2.3 : 1.9} />
              <Txt variant="meta" tone={selected ? 'ink' : 'inkMuted'} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: 12, lineHeight: 17 }}>{t(item.label)}</Txt>
            </Press>
          );
        })}
      </View>
    </View>
  );
}
