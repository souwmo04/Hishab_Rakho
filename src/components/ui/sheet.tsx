import { useEffect, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { useI18n } from '@/hooks/use-i18n';
import { useColors } from '@/hooks/use-theme';
import { GUTTER, radius, space } from '@/theme/tokens';

import { Txt } from './txt';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  /** Stays visible below the scrolling content. */
  footer?: ReactNode;
}

export function Sheet({ open, onClose, title, children, footer }: SheetProps) {
  const colors = useColors();
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [mounted, setMounted] = useState(open);
  const y = useSharedValue(height);
  if (open && !mounted) setMounted(true);

  useEffect(() => {
    if (open) {
      y.set(reduced ? 0 : withSpring(0, { damping: 30, stiffness: 280 }));
    } else if (mounted) {
      y.set(withTiming(height, { duration: reduced ? 0 : 200 }, (finished) => {
        if (finished) scheduleOnRN(setMounted, false);
      }));
    }
  }, [height, mounted, open, reduced, y]);

  const drag = Gesture.Pan()
    .onUpdate((e) => {
      y.set(Math.max(0, e.translationY));
    })
    .onEnd((e) => {
      if (e.translationY > 110 || e.velocityY > 900) scheduleOnRN(onClose);
      else y.set(withSpring(0, { damping: 30, stiffness: 280 }));
    });

  const panel = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  const scrim = useAnimatedStyle(() => ({ opacity: interpolate(y.get(), [0, height * 0.6], [1, 0], 'clamp') }));

  if (!mounted) return null;
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }, scrim]}>
            <Pressable accessibilityLabel={t('close')} accessibilityRole="button" style={{ flex: 1 }} onPress={onClose} />
          </Animated.View>
          <Animated.View
            accessibilityViewIsModal
            style={[{ backgroundColor: colors.sheet, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, maxHeight: height * 0.86, flexShrink: 1 }, panel]}>
            <GestureDetector gesture={drag}>
              <View style={{ paddingTop: space.md, paddingBottom: title ? space.sm : space.md, paddingHorizontal: GUTTER }}>
                <View style={{ alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: colors.stitchOff }} />
                {title ? <Txt variant="heading" accessibilityRole="header" style={{ marginTop: space.md }}>{title}</Txt> : null}
              </View>
            </GestureDetector>
            <ScrollView bounces={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: GUTTER, paddingBottom: footer ? space.lg : insets.bottom + space.xl, gap: space.lg }}>
              {children}
            </ScrollView>
            {footer ? <View style={{ paddingHorizontal: GUTTER, paddingTop: space.sm, paddingBottom: insets.bottom + space.lg }}>{footer}</View> : null}
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}
