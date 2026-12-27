import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

const roundRect = ({ x, y, width: w, height: h }: Rect, r: number) =>
  `M${x + r} ${y}H${x + w - r}a${r} ${r} 0 0 1 ${r} ${r}V${y + h - r}a${r} ${r} 0 0 1 ${-r} ${r}H${x + r}a${r} ${r} 0 0 1 ${-r} ${-r}V${y + r}a${r} ${r} 0 0 1 ${r} ${-r}Z`;

/** Darkens everything but one real control, which stays usable: touches pass through the hole only. */
export function Spotlight({ hole, corner }: { hole: Rect | null; corner: number }) {
  const { width: w, height: h } = useWindowDimensions();
  const reduced = useReducedMotion();
  const pulse = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    pulse.set(withRepeat(withTiming(1, { duration: 1100 }), -1));
    return () => cancelAnimation(pulse);
  }, [pulse, reduced]);
  const ring = useAnimatedStyle(() => ({ opacity: 1 - pulse.get(), transform: [{ scaleX: 1 + pulse.get() * (hole ? 26 / hole.width : 0) }, { scaleY: 1 + pulse.get() * (hole ? 26 / hole.height : 0) }] }));
  const all = `M0 0H${w}V${h}H0Z`;
  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <Svg pointerEvents="none" width={w} height={h} style={StyleSheet.absoluteFill}>
        <Path d={hole ? all + roundRect(hole, corner) : all} fillRule="evenodd" fill="#0E0508" fillOpacity={0.68} />
      </Svg>
      {hole ? (
        <>
          {[
            { left: 0, top: 0, width: w, height: hole.y },
            { left: 0, top: hole.y + hole.height, width: w, height: h - hole.y - hole.height },
            { left: 0, top: hole.y, width: hole.x, height: hole.height },
            { left: hole.x + hole.width, top: hole.y, width: w - hole.x - hole.width, height: hole.height },
          ].map((box, i) => <View key={i} onStartShouldSetResponder={() => true} style={[{ position: 'absolute' }, box]} />)}
          <View pointerEvents="none" style={{ position: 'absolute', left: hole.x, top: hole.y, width: hole.width, height: hole.height, borderRadius: corner, borderWidth: 3, borderColor: '#F6B93B' }} />
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: hole.x, top: hole.y, width: hole.width, height: hole.height, borderRadius: corner, borderWidth: 3, borderColor: '#F6B93B' }, ring]} />
        </>
      ) : <View onStartShouldSetResponder={() => true} style={StyleSheet.absoluteFill} />}
    </View>
  );
}
