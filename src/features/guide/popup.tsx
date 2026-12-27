import type { ReactNode } from 'react';
import { View } from 'react-native';
import { ZoomIn } from 'react-native-reanimated';

import { Reveal } from '@/components/ui/reveal';
import { Txt } from '@/components/ui/txt';
import { useColors } from '@/hooks/use-theme';
import { radius, space } from '@/theme/tokens';

import { Buddy } from './buddy';

/** A small speech bubble from Poisha. `pointer` is where its arrow sits, measured from the bubble's left edge. */
export function Bubble({ title, body, pointer, children }: { title: string; body: string; pointer?: { side: 'top' | 'bottom'; x: number }; children?: ReactNode }) {
  const colors = useColors();
  return (
    <Reveal entering={ZoomIn.springify().damping(17).stiffness(210)} style={{ transformOrigin: pointer ? `${pointer.x}px ${pointer.side === 'top' ? '0%' : '100%'}` : 'center' }}>
      {pointer ? <View style={{ position: 'absolute', left: pointer.x - 11, [pointer.side]: -9, width: 22, height: 22, borderRadius: 4, backgroundColor: colors.sheet, transform: [{ rotate: '45deg' }] }} /> : null}
      <View style={{ backgroundColor: colors.sheet, borderRadius: radius.xl, padding: space.lg, gap: space.md, elevation: 6 }}>
        <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Buddy />
          <View style={{ flex: 1 }}>
            <Txt variant="heading" accessibilityRole="header">{title}</Txt>
            <Txt tone="inkMuted">{body}</Txt>
          </View>
        </View>
        {children}
      </View>
    </Reveal>
  );
}

/** A centred card for the start, the end and the one request to save the account. */
export function Popup({ title, body, happy, children }: { title: string; body: string; happy?: boolean; children: ReactNode }) {
  const colors = useColors();
  return (
    <View pointerEvents="box-none" style={{ flex: 1, justifyContent: 'center', paddingHorizontal: space.xxl }}>
      <Reveal entering={ZoomIn.springify().damping(15).stiffness(190)} style={{ backgroundColor: colors.sheet, borderRadius: radius.xl, paddingHorizontal: space.xl, paddingBottom: space.xl, alignItems: 'center' }}>
        <View style={{ marginTop: -46 }}><Buddy size={96} happy={happy} /></View>
        <Txt variant="title" align="center" accessibilityRole="header" style={{ marginTop: space.md }}>{title}</Txt>
        <Txt tone="inkMuted" align="center" style={{ marginTop: space.xs }}>{body}</Txt>
        <View style={{ alignSelf: 'stretch', gap: space.sm, marginTop: space.xl }}>{children}</View>
      </Reveal>
    </View>
  );
}
