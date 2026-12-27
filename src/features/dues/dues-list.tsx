import { useRouter } from 'expo-router';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card, EmptyState } from '@/components/ui/layout';
import { Press } from '@/components/ui/press';
import { Stitches } from '@/components/ui/stitches';
import { Txt } from '@/components/ui/txt';
import { listDebts } from '@/database/repositories';
import { useI18n } from '@/hooks/use-i18n';
import { useQuery } from '@/hooks/use-query';
import { useColors } from '@/hooks/use-theme';
import { useToday } from '@/hooks/use-today';
import type { MessageKey } from '@/i18n';
import { space } from '@/theme/tokens';
import type { DebtDirection, DebtStatus, DebtWithProgress } from '@/types/models';

export const STATUS_LABEL: Record<DebtStatus, MessageKey> = { open: 'status_open', partial: 'status_partial', settled: 'status_settled', overdue: 'status_overdue' };

function DueCard({ due }: { due: DebtWithProgress }) {
  const { t, money, date } = useI18n();
  const colors = useColors();
  const router = useRouter();
  const settled = due.status === 'settled';
  const status = t(STATUS_LABEL[due.status]);
  const when = settled || !due.dueDate ? date(due.localDate) : t('due_on', { date: date(due.dueDate) });
  return (
    <Press shrink={0.985} onPress={() => router.push({ pathname: '/due/[id]', params: { id: due.id } })}>
      <Card style={{ gap: space.md, opacity: settled ? 0.72 : 1 }}>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Txt variant="heading" numberOfLines={1}>{due.person}</Txt>
            <Txt variant="meta" tone="inkMuted" numberOfLines={1}>{due.reason ? `${due.reason} · ${when}` : when}</Txt>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Txt variant="heading" tabular>{money(settled ? due.amountMinor : due.outstandingMinor)}</Txt>
            <Txt variant="meta" tone={due.status === 'overdue' ? 'danger' : settled ? 'income' : 'inkMuted'}>{status}</Txt>
          </View>
        </View>
        {due.repaidMinor > 0 && !settled ? (
          <Stitches ratio={due.repaidMinor / due.amountMinor} label={`${status}: ${money(due.repaidMinor)} / ${money(due.amountMinor)}`} on={colors.income} />
        ) : null}
      </Card>
    </Press>
  );
}

export function DuesList({ direction }: { direction: DebtDirection }) {
  const { t } = useI18n();
  const router = useRouter();
  const today = useToday();
  const dues = useQuery(`dues:${direction}:${today}`, (db) => listDebts(db, direction, today));
  const add = () => router.push({ pathname: '/due/form', params: { direction } });
  if (!dues) return null;
  if (!dues.length) {
    return <EmptyState icon="hand_coins" title={t(`dues_${direction}_empty`)} body={t(`dues_${direction}_hint`)} action={{ label: t('add_due'), onPress: add }} />;
  }
  return (
    <View style={{ gap: space.md }}>
      <Button kind="secondary" icon="add" label={t('add_due')} onPress={add} />
      {dues.map((due) => <DueCard key={due.id} due={due} />)}
    </View>
  );
}
