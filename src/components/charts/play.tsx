import { useIsFocused } from 'expo-router';
import { createContext, use, useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ScrollView, useWindowDimensions, View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';

/**
 * Charts draw themselves when they come into view, not when the screen loads, and draw again on each
 * visit to the screen. `play` is 0 until a chart is first seen, then counts up with every replay.
 */
const PlayContext = createContext(1);
export const usePlay = () => use(PlayContext);

type Listener = () => void;
const ScrollContext = createContext<Set<Listener> | null>(null);

export function ChartScroll(props: ScrollViewProps) {
  const [listeners] = useState(() => new Set<Listener>());
  return (
    <ScrollContext value={listeners}>
      <ScrollView {...props} scrollEventThrottle={64} onScroll={() => listeners.forEach((check) => check())} />
    </ScrollContext>
  );
}

export function InView({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const listeners = use(ScrollContext);
  const focused = useIsFocused();
  const { height } = useWindowDimensions();
  const box = useRef<ComponentRef<typeof View>>(null);
  const waiting = useRef(true);
  const [play, setPlay] = useState(0);

  const check = useCallback(() => {
    if (!waiting.current) return;
    box.current?.measureInWindow((_x, y, _w, h) => {
      // Seen once a good part of it is above the tab bar.
      if (!waiting.current || h === 0 || y > height - 90 - Math.min(h / 3, 120)) return;
      waiting.current = false;
      setPlay((n) => n + 1);
    });
  }, [height]);

  useEffect(() => {
    if (!focused) return;
    waiting.current = true;
    listeners?.add(check);
    const frame = requestAnimationFrame(check);
    return () => {
      cancelAnimationFrame(frame);
      listeners?.delete(check);
    };
  }, [check, focused, listeners]);

  return (
    <View ref={box} collapsable={false} onLayout={check} style={style}>
      <PlayContext value={play}>{children}</PlayContext>
    </View>
  );
}
