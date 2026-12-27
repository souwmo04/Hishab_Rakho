import { useEffect } from 'react';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

/** Poisha, the little coin who shows people around. Hops now and then, and blinks. */
export function Buddy({ size = 56, happy = false }: { size?: number; happy?: boolean }) {
  const reduced = useReducedMotion();
  const hop = useSharedValue(0);
  const blink = useSharedValue(1);
  useEffect(() => {
    if (reduced) return;
    const up = withTiming(1, { duration: 190, easing: Easing.out(Easing.quad) });
    const down = withTiming(0, { duration: 190, easing: Easing.in(Easing.quad) });
    hop.set(withDelay(500, withRepeat(withSequence(up, down, up, down, withDelay(happy ? 350 : 2400, withTiming(0, { duration: 1 }))), -1)));
    blink.set(withRepeat(withSequence(withDelay(1900, withTiming(0.1, { duration: 70 })), withTiming(1, { duration: 90 })), -1));
    return () => {
      cancelAnimation(hop);
      cancelAnimation(blink);
    };
  }, [blink, happy, hop, reduced]);
  const body = useAnimatedStyle(() => ({
    transformOrigin: 'bottom',
    transform: [{ translateY: -hop.get() * size * 0.16 }, { scaleX: 1 - hop.get() * 0.05 }, { scaleY: 1 + hop.get() * 0.06 }],
  }));
  const eyes = useAnimatedStyle(() => ({ transform: [{ scaleY: blink.get() }] }));
  return (
    <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[{ width: size, height: size }, body]}>
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Circle cx="32" cy="33" r="30" fill="#C77A12" />
        <Circle cx="32" cy="31" r="29" fill="#F9C44A" />
        <Circle cx="32" cy="31" r="23.5" fill="none" stroke="#C77A12" strokeOpacity="0.4" strokeWidth="1.6" strokeDasharray="0.8 4" strokeLinecap="round" />
        <Path d="M11 24 A23 23 0 0 1 27 8.5" fill="none" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="3" strokeLinecap="round" />
        <Ellipse cx="17.5" cy="37" rx="4" ry="2.6" fill="#EE7F5B" fillOpacity="0.75" />
        <Ellipse cx="46.5" cy="37" rx="4" ry="2.6" fill="#EE7F5B" fillOpacity="0.75" />
        <Path d={happy ? 'M23 38 Q32 52 41 38Z' : 'M25 39 Q32 46 39 39'} fill={happy ? '#7A1024' : 'none'} stroke="#4A1A12" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
      <Animated.View style={[{ position: 'absolute', top: size * 0.38, left: 0, width: size, height: size * 0.16 }, eyes]}>
        <Svg width={size} height={size * 0.16} viewBox="0 0 64 10.24">
          <Ellipse cx="23" cy="5" rx="3.4" ry="4.8" fill="#3A140E" />
          <Ellipse cx="41" cy="5" rx="3.4" ry="4.8" fill="#3A140E" />
          <Circle cx="24.2" cy="3.2" r="1.2" fill="#FFFFFF" />
          <Circle cx="42.2" cy="3.2" r="1.2" fill="#FFFFFF" />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}
