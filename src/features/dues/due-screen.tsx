import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';

import { Button, IconButton } from '@/components/ui/button';
import { Card, Screen, Section } from '@/components/ui/layout';
import { Reveal } from '@/components/ui/reveal';
import { Sheet } from '@/components/ui/sheet';
import { Stitches } from '@/components/ui/stitches';
import { Txt } from '@/components/ui/txt';
import { deleteDebt, deleteRepayment, getDebt, listRepayments } from '@/database/repositories';
import { useCatalog } from '@/hooks/use-catalog';
import { useI18n } from '@/hooks/use-i18n';
import { useQuery } from '@/hooks/use-query';
import { useColors } from '@/hooks/use-theme';
import { useToday } from '@/hooks/use-today';
import { mutate } from '@/store/app';
import { askConfirm } from '@/store/toast';
import { fonts, space } from '@/theme/tokens';

import { STATUS_LABEL } from './dues-list';
import { RepaymentForm } from './repayment-form';

export function DueScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, money, date, walletName } = useI18n();
  const colors = useColors();
  const router = useRouter();
  const today = useToday();
  const { walletById } = useCatalog();
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const data = useQuery(`due:${id}:${today}`, async (db) => ({ due: await getDebt(db, id, today), repayments: await listRepayments(db, id) }));
  if (!data?.due) return null;
  const { due, repayments } = data;
  const wallet = walletById.get(due.walletId ?? '');

  const remove = async () => {
    if (!(await askConfirm({ title: t('delete_due_q'), body: t('delete_due_body'), confirmLabel: t('delete') }))) return;
    router.back();
    await mutate((db) => deleteDebt(db, id));
  };
  const removeRepayment = async (repaymentId: string) => {
    if (await askConfirm({ title: t('delete_repayment_q'), body: t('delete_repayment_body'), confirmLabel: t('delete') })) {
      await mutate((db) => deleteRepayment(db, repaymentId));
    }
  };

  const facts = [
    { label: t('date'), value: date(due.localDate, 'full') },
    { label: t('due_date'), value: due.dueDate ? date(due.dueDate, 'full') : t('no_due_date') },
    ...(due.reason ? [{ label: t('reason'), value: due.reason }] : []),
    ...(wallet ? [{ label: t(due.direction === 'lent' ? 'due_wallet_lent' : 'due_wallet_borrowed'), value: walletName(wallet) }] : []),
    ...(due.note ? [{ label: t('note'), value: due.note }] : []),
  ];

  return (
    <>
      <Screen
        title={due.person}
        actions={
          <>
            <IconButton icon="edit" label={t('edit')} onPress={() => router.push({ pathname: '/due/form', params: { id } })} />
            <IconButton icon="trash" label={t('delete')} onPress={() => void remove()} />
          </>
        }
        footer={
          due.outstandingMinor > 0 ? (
            <Button
              label={t('record_repayment')}
              onPress={() => {
                setFormKey((k) => k + 1);
                setOpen(true);
              }}
            />
          ) : undefined
        }>
        <View style={{ gap: space.md }}>
          <View>
            <Txt variant="label" tone={due.status === 'overdue' ? 'danger' : due.status === 'settled' ? 'income' : 'inkMuted'}>{t(due.direction === 'lent' ? 'owed_to_you' : 'you_owe')} · {t(STATUS_LABEL[due.status])}</Txt>
            <Txt tabular numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: fonts.heavy, fontSize: 50, lineHeight: 64 }}>{money(due.outstandingMinor)}</Txt>
            <Txt tone="inkMuted">{t('of_total', { amount: money(due.amountMinor) })}</Txt>
          </View>
          <Stitches ratio={due.repaidMinor / due.amountMinor} on={colors.income} label={`${money(due.repaidMinor)} / ${money(due.amountMinor)}`} />
        </View>
        <Card style={{ gap: space.md }}>
          {facts.map((fact) => (
            <View key={fact.label} style={{ flexDirection: 'row', gap: space.lg }}>
              <Txt variant="meta" tone="inkMuted" style={{ flex: 2 }}>{fact.label}</Txt>
              <Txt variant="label" style={{ flex: 3 }}>{fact.value}</Txt>
            </View>
          ))}
        </Card>
        <Section title={t('repayments')}>
          {repayments.length === 0 ? <Txt tone="inkMuted">{t('no_repayments')}</Txt> : null}
          {repayments.map((r) => (
            <Reveal key={r.id} entering={FadeInDown.duration(220)} exiting={FadeOut.duration(140)} layout={LinearTransition.duration(200)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <View style={{ width: 5, height: 28, borderRadius: 3, backgroundColor: colors.income }} />
              <View style={{ flex: 1 }}>
                <Txt variant="amount" tabular>{money(r.amountMinor)}</Txt>
                <Txt variant="meta" tone="inkMuted">{[date(r.localDate, 'full'), walletName(walletById.get(r.walletId ?? ''))].filter(Boolean).join(' · ')}</Txt>
              </View>
              <IconButton icon="trash" size={19} color={colors.inkMuted} label={`${t('delete')}: ${money(r.amountMinor)}`} onPress={() => void removeRepayment(r.id)} />
            </Reveal>
          ))}
        </Section>
      </Screen>
      <Sheet open={open} onClose={() => setOpen(false)} title={t('record_repayment')}>
        <RepaymentForm key={formKey} due={due} onDone={() => setOpen(false)} />
      </Sheet>
    </>
  );
}
