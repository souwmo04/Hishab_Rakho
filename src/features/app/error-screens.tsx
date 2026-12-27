import type { ErrorBoundaryProps } from 'expo-router';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Txt } from '@/components/ui/txt';
import { useI18n } from '@/hooks/use-i18n';
import { useColors } from '@/hooks/use-theme';
import { GUTTER, space } from '@/theme/tokens';

export function Problem({ title, body, onRetry }: { title: string; body: string; onRetry: () => void }) {
  const colors = useColors();
  const { t } = useI18n();
  return (
    <View style={{ flex: 1, backgroundColor: colors.page, justifyContent: 'center', paddingHorizontal: GUTTER, gap: space.sm }}>
      <Icon name="alert" size={32} color={colors.accent} />
      <Txt variant="title">{title}</Txt>
      <Txt tone="inkMuted">{body}</Txt>
      <Button label={t('try_again')} onPress={onRetry} style={{ alignSelf: 'flex-start', marginTop: space.lg }} />
    </View>
  );
}

export function AppErrorBoundary({ retry }: ErrorBoundaryProps) {
  const { t } = useI18n();
  return <Problem title={t('error_title')} body={t('error_body')} onRetry={() => void retry()} />;
}
