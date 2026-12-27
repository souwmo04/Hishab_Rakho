import { View } from 'react-native';

import { useI18n } from '@/hooks/use-i18n';
import { useColors } from '@/hooks/use-theme';
import { haptic } from '@/services/haptics';
import { radius } from '@/theme/tokens';

import { Icon } from './ui/icon';
import { Press } from './ui/press';
import { Txt } from './ui/txt';

const ROWS = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9']];

export function Keypad({ onKey, corner = '.', keyHeight = 56 }: { onKey: (key: string) => void; corner?: '.' | null; keyHeight?: number }) {
  const { num, t } = useI18n();
  const colors = useColors();
  const rows = [...ROWS, [corner, '0', 'del']];
  return (
    <View style={{ gap: 6 }}>
      {rows.map((row, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 6 }}>
          {row.map((key, j) =>
            key === null ? (
              <View key={j} style={{ flex: 1 }} />
            ) : (
              <Press
                key={j}
                shrink={0.94}
                accessibilityLabel={key === 'del' ? t('delete_key') : num(key)}
                onPress={() => {
                  haptic.tap();
                  onKey(key);
                }}
                onLongPress={key === 'del' ? () => onKey('clear') : undefined}
                style={{ flex: 1, height: keyHeight, borderRadius: radius.md, backgroundColor: colors.sheet, alignItems: 'center', justifyContent: 'center' }}>
                {key === 'del' ? <Icon name="backspace" size={24} color={colors.ink} /> : <Txt variant="title" allowFontScaling={false}>{num(key)}</Txt>}
              </Press>
            ),
          )}
        </View>
      ))}
    </View>
  );
}
