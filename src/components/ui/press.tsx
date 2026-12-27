import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface PressProps extends Omit<PressableProps, 'style' | 'children'> {
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  /** How far the control shrinks while held. 1 turns it off. */
  shrink?: number;
}

/** Every tappable surface in the app: a small spring on press, and a button role by default. */
export function Press({ style, shrink = 0.97, onPressIn, onPressOut, disabled, children, ...props }: PressProps) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const to = (value: number) => {
    if (!reduced && shrink !== 1) scale.set(withSpring(value, { damping: 22, stiffness: 420 }));
  };
  return (
    <AnimatedPressable
      accessibilityRole="button"
      disabled={disabled}
      {...props}
      onPressIn={(e) => {
        to(shrink);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        to(1);
        onPressOut?.(e);
      }}
      style={[style, animated, disabled ? { opacity: 0.45 } : null]}>
      {children}
    </AnimatedPressable>
  );
}
