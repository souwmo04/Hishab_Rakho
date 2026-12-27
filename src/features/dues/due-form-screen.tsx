import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { DateSheet, WalletSheet } from '@/components/pickers';
import { Button } from '@/components/ui/button';
import { Chip, Field, Input, MoneyInput, PickerField } from '@/components/ui/fields';
import { Screen } from '@/components/ui/layout';
import { Segmented } from '@/components/ui/segmented';
import { getDebt, knownPeople, saveDebt } from '@/database/repositories';
import { useCatalog } from '@/hooks/use-catalog';
import { useI18n } from '@/hooks/use-i18n';
import { useQuery } from '@/hooks/use-query';
import { useHue } from '@/hooks/use-theme';
import { useToday } from '@/hooks/use-today';
import { haptic } from '@/services/haptics';
import { mutate } from '@/store/app';
import { showToast } from '@/store/toast';
import { space } from '@/theme/tokens';
import type { DebtDirection, DebtWithProgress, LocalDate } from '@/types/models';
import { combine } from '@/utils/date';
import { newId } from '@/utils/id';

function DueForm({ due, people, initialDirection }: { due: DebtWithProgress | null; people: string[]; initialDirection: DebtDirection }) {
  const { t, date, relativeDate, walletName } = useI18n();
  const router = useRouter();
  const hue = useHue();
  const today = useToday();
  const { wallets, walletById } = useCatalog();
  const [id] = useState(() => due?.id ?? newId());
  const [direction, setDirection] = useState<DebtDirection>(due?.direction ?? initialDirection);
  const [person, setPerson] = useState(due?.person ?? '');
  const [amount, setAmount] = useState<number | null>(due?.amountMinor ?? null);
  const [walletId, setWalletId] = useState<string | null>(due ? due.walletId : (wallets[0]?.id ?? null));
  const [localDate, setLocalDate] = useState<LocalDate>(due?.localDate ?? today);
  const [dueDate, setDueDate] = useState<LocalDate | null>(due?.dueDate ?? null);
  const [reason, setReason] = useState(due?.reason ?? '');
  const [note, setNote] = useState(due?.note ?? '');
  const [touched, setTouched] = useState(false);
  const [sheet, setSheet] = useState<'wallet' | 'date' | 'due' | null>(null);
  const wallet = walletById.get(walletId ?? '');
  const tooLow = !!due && !!amount && amount < due.repaidMinor;
  const suggestions = people.filter((p) => p !== person && p.toLocaleLowerCase().includes(person.trim().toLocaleLowerCase())).slice(0, 5);

  const save = async () => {
    setTouched(true);
    if (!person.trim() || !amount || tooLow) return;
    // Keep the original clock time unless the day itself changed.
    const occurredAt = due && due.localDate === localDate ? due.occurredAt : combine(localDate, new Date());
    try {
      await mutate((db) => saveDebt(db, { id, direction, person, amountMinor: amount, walletId, occurredAt, localDate, dueDate, reason, note }));
      haptic.success();
      router.back();
    } catch {
      showToast(t('save_failed'), { tone: 'error' });
    }
  };

  return (
    <Screen title={t(due ? 'edit_due' : 'add_due')} gap={space.xl} footer={<Button label={t('save')} onPress={() => void save()} />}>
      {due ? null : <Segmented value={direction} onChange={setDirection} options={[{ value: 'lent', label: t('i_lent') }, { value: 'borrowed', label: t('i_borrowed') }]} />}
      <Field label={t('person')} error={touched && !person.trim() ? t('person_required') : null}>
        <Input value={person} onChangeText={setPerson} placeholder={t('person_hint')} maxLength={60} autoFocus={!due} autoCapitalize="words" />
        {!due && suggestions.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.xs }}>
            {suggestions.map((p) => <Chip key={p} label={p} onPress={() => setPerson(p)} />)}
          </View>
        ) : null}
      </Field>
      <Field label={t('amount')} error={touched && !amount ? t('amount_required') : tooLow ? t('below_repaid') : null}>
        <MoneyInput label={t('amount')} initial={amount} onChange={setAmount} />
      </Field>
      <Field label={t(direction === 'lent' ? 'due_wallet_lent' : 'due_wallet_borrowed')}>
        <PickerField icon={wallet?.icon ?? 'uncategorized'} iconColor={wallet ? hue(wallet.color) : undefined} value={wallet ? walletName(wallet) : t('no_wallet')} onPress={() => setSheet('wallet')} />
      </Field>
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <View style={{ flex: 1 }}>
          <Field label={t('date')}><PickerField value={relativeDate(localDate)} onPress={() => setSheet('date')} /></Field>
        </View>
        <View style={{ flex: 1 }}>
          <Field label={t('due_date')}><PickerField muted={!dueDate} value={dueDate ? date(dueDate, 'short') : t('no_due_date')} onPress={() => setSheet('due')} /></Field>
        </View>
      </View>
      <Field label={`${t('reason')} (${t('optional')})`}><Input value={reason} onChangeText={setReason} placeholder={t('reason_hint')} maxLength={120} /></Field>
      <Field label={`${t('note')} (${t('optional')})`}><Input value={note} onChangeText={setNote} placeholder={t('note_hint')} maxLength={500} multiline /></Field>
      <WalletSheet open={sheet === 'wallet'} onClose={() => setSheet(null)} wallets={wallets} selected={walletId} onSelect={setWalletId} noneLabel={t('no_wallet')} />
      <DateSheet open={sheet === 'date'} onClose={() => setSheet(null)} value={localDate} onSelect={(d) => d && setLocalDate(d)} />
      <DateSheet open={sheet === 'due'} onClose={() => setSheet(null)} value={dueDate} onSelect={setDueDate} clearLabel={t('no_due_date')} title={t('due_date')} />
    </Screen>
  );
}

export function DueFormScreen() {
  const { id, direction } = useLocalSearchParams<{ id?: string; direction?: DebtDirection }>();
  const today = useToday();
  const { ready } = useCatalog();
  const data = useQuery(`due-form:${id ?? ''}`, async (db) => ({ due: id ? await getDebt(db, id, today) : null, people: await knownPeople(db) }));
  return data && ready ? <DueForm due={data.due} people={data.people} initialDirection={direction ?? 'lent'} /> : null;
}
