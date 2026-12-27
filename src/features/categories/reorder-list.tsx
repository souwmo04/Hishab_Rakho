import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/components/ui/icon';
import { useI18n } from '@/hooks/use-i18n';
import { useColors } from '@/hooks/use-theme';
import { haptic } from '@/services/haptics';
import { radius } from '@/theme/tokens';

const ROW = 60;

interface RowProps {
  index: number;
  count: number;
  label: string;
  from: SharedValue<number>;
  to: SharedValue<number>;
  drag: SharedValue<number>;
  onMove: (from: number, to: number) => void;
  children: ReactNode;
}

function ReorderRow({ index, count, label, from, to, drag, onMove, children }: RowProps) {
  const { t } = useI18n();
  const colors = useColors();
  const reduced = useReducedMotion();

  const gesture = Gesture.Pan()
    .onStart(() => {
      from.set(index);
      to.set(index);
      drag.set(0);
      scheduleOnRN(haptic.tap);
    })
    .onUpdate((e) => {
      drag.set(e.translationY);
      const target = Math.min(count - 1, Math.max(0, index + Math.round(e.translationY / ROW)));
      if (target !== to.get()) {
        to.set(target);
        scheduleOnRN(haptic.tap);
      }
    })
    .onEnd(() => {
      scheduleOnRN(onMove, index, to.get());
    })
    .onFinalize((_e, success) => {
      if (!success) from.set(-1);
    });

  const style = useAnimatedStyle(() => {
    const active = from.get();
    if (active === index) return { transform: [{ translateY: drag.get() }], zIndex: 2, elevation: 6 };
    const target = to.get();
    const shift = active < 0 ? 0 : index > active && index <= target ? -ROW : index < active && index >= target ? ROW : 0;
    // With no drag in progress the list has just been re-rendered in its new order: do not animate from the old offset.
    return { transform: [{ translateY: active < 0 || reduced ? shift : withTiming(shift, { duration: 160 }) }], zIndex: 1, elevation: 0 };
  });

  return (
    <Animated.View style={[{ height: ROW, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.sheet, borderRadius: radius.md }, style]}>
      {children}
      <GestureDetector gesture={gesture}>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={t('drag', { name: label })}
          accessibilityActions={[{ name: 'decrement', label: t('move_up') }, { name: 'increment', label: t('move_down') }]}
          onAccessibilityAction={(e) => {
            const target = index + (e.nativeEvent.actionName === 'increment' ? 1 : -1);
            if (target >= 0 && target < count) onMove(index, target);
          }}
          style={{ width: 52, height: ROW, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="grip" size={20} color={colors.inkMuted} />
        </View>
      </GestureDetector>
    </Animated.View>
  );
}

/** Fixed-height rows that can be dragged by their handle, or moved with screen reader actions. */
export function ReorderList<T extends { id: string }>({ items, label, renderItem, onReorder }: { items: T[]; label: (item: T) => string; renderItem: (item: T) => ReactNode; onReorder: (ids: string[]) => void }) {
  const from = useSharedValue(-1);
  const to = useSharedValue(-1);
  const drag = useSharedValue(0);
  // The dropped order shows at once and is replaced when the saved list arrives.
  const [pending, setPending] = useState<{ source: T[]; order: T[] } | null>(null);
  const shown = pending?.source === items ? pending.order : items;

  const move = (a: number, b: number) => {
    from.set(-1);
    if (a === b) return;
    const order = [...shown];
    order.splice(b, 0, ...order.splice(a, 1));
    setPending({ source: items, order });
    onReorder(order.map((item) => item.id));
  };

  return (
    <View>
      {shown.map((item, index) => (
        <ReorderRow key={item.id} index={index} count={shown.length} label={label(item)} from={from} to={to} drag={drag} onMove={move}>
          {renderItem(item)}
        </ReorderRow>
      ))}
    </View>
  );
}
