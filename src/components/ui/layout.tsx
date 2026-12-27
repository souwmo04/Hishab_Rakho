import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useI18n } from '@/hooks/use-i18n';
import { useColors } from '@/hooks/use-theme';
import { GUTTER, radius, space } from '@/theme/tokens';

import { Button, IconButton } from './button';
import { Icon, type IconName } from './icon';
import { Press } from './press';
import { Txt } from './txt';

/** Title bar for pushed screens. */
export function Header({ title, actions }: { title: string; actions?: ReactNode }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  return (
    <View style={{ paddingTop: insets.top + space.xs, paddingHorizontal: space.sm, paddingBottom: space.xs, flexDirection: 'row', alignItems: 'center' }}>
      <IconButton icon="back" label={t('back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <Txt variant="heading" accessibilityRole="header" numberOfLines={1} style={{ flex: 1, marginLeft: space.xs }}>{title}</Txt>
      {actions}
    </View>
  );
}

/** A pushed screen: title bar, scrolling body, optional pinned footer. */
export function Screen({ title, actions, children, footer, gap = space.xxl }: { title: string; actions?: ReactNode; children: ReactNode; footer?: ReactNode; gap?: number }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <Header title={title} actions={actions} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: space.md, paddingBottom: footer ? space.xl : insets.bottom + space.xxxl, gap }}>
        {children}
      </ScrollView>
      {footer ? <View style={{ paddingHorizontal: GUTTER, paddingTop: space.sm, paddingBottom: insets.bottom + space.md }}>{footer}</View> : null}
    </View>
  );
}

/** The salu cover: the one large coloured surface at the top of each main screen. */
export function Cover({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={[{ backgroundColor: colors.cover, paddingTop: insets.top + space.sm, paddingHorizontal: GUTTER, paddingBottom: space.xl }, style]}>{children}</View>
  );
}

export function Section({ title, action, children }: { title: string; action?: { label: string; onPress: () => void }; children: ReactNode }) {
  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 28 }}>
        <Txt variant="heading" accessibilityRole="header" style={{ flex: 1 }}>{title}</Txt>
        {action ? (
          <Press onPress={action.onPress} hitSlop={12}>
            <Txt variant="label" tone="accent">{action.label}</Txt>
          </Press>
        ) : null}
      </View>
      {children}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const colors = useColors();
  return <View style={[{ backgroundColor: colors.sheet, borderRadius: radius.lg, padding: space.lg }, style]}>{children}</View>;
}

export function Rule() {
  return <View style={{ height: 1, backgroundColor: useColors().rule }} />;
}

export function EmptyState({ icon, title, body, action }: { icon: IconName | (string & {}); title: string; body: string; action?: { label: string; onPress: () => void } }) {
  const colors = useColors();
  return (
    <View style={{ alignItems: 'flex-start', gap: space.xs, paddingVertical: space.xl }}>
      <Icon name={icon} size={30} color={colors.margin} />
      <Txt variant="heading" style={{ marginTop: space.sm }}>{title}</Txt>
      <Txt tone="inkMuted">{body}</Txt>
      {action ? <Button label={action.label} onPress={action.onPress} style={{ marginTop: space.md, alignSelf: 'flex-start' }} /> : null}
    </View>
  );
}

/** Navigation row used in settings and lists. */
export function LinkRow({ icon, label, detail, hint, onPress }: { icon: IconName; label: string; detail?: string; hint?: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <Press shrink={0.99} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingVertical: space.sm }}>
      <Icon name={icon} size={21} color={colors.inkMuted} />
      <View style={{ flex: 1 }}>
        <Txt>{label}</Txt>
        {hint ? <Txt variant="meta" tone="inkMuted">{hint}</Txt> : null}
      </View>
      {detail ? <Txt variant="meta" tone="inkMuted">{detail}</Txt> : null}
      <Icon name="right" size={18} color={colors.inkMuted} />
    </Press>
  );
}
