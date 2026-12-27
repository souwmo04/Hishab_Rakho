import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Keypad } from '@/components/keypad';
import { DateSheet, pickTime, WalletSheet } from '@/components/pickers';
import { Button, IconButton } from '@/components/ui/button';
import { Chip, Field, Input } from '@/components/ui/fields';
import { Icon } from '@/components/ui/icon';
import { Press } from '@/components/ui/press';
import { Reveal } from '@/components/ui/reveal';
import { Segmented } from '@/components/ui/segmented';
import { Sheet } from '@/components/ui/sheet';
import { Txt } from '@/components/ui/txt';
import { useCatalog } from '@/hooks/use-catalog';
import { useI18n } from '@/hooks/use-i18n';
import { useColors, useHue } from '@/hooks/use-theme';
import { deleteEntry, recordTransaction, recordTransfer } from '@/services/entries';
import { Buddy } from '@/features/guide/buddy';
import { useGuide } from '@/store/guide';
import { showToast } from '@/store/toast';
import { fonts, GUTTER, radius, space } from '@/theme/tokens';
import type { Transaction, Transfer } from '@/types/models';
import { combine, toLocalDate } from '@/utils/date';
import { newId } from '@/utils/id';
import { minorToInput, parseMoney, pressKey } from '@/utils/money';

import { AmountDisplay } from './amount-display';

type Mode = 'expense' | 'income' | 'transfer';
type OpenSheet = 'wallet' | 'toWallet' | 'date' | 'details' | null;

interface EntryFormProps {
  transaction: Transaction | null;
  transfer: Transfer | null;
  recentCategoryIds: string[];
  initialCategoryId: string | null;
  initialWalletId: string | null;
  initialMode: Mode;
}

function DetailButton({ icon, iconColor, label, value, onPress }: { icon: string; iconColor?: string; label: string; value: string; onPress: () => void }) {
  const colors = useColors();
  return (
    <Press onPress={onPress} accessibilityLabel={`${label}: ${value}`} style={{ flex: 1, minHeight: 52, borderRadius: radius.md, borderWidth: 1, borderColor: colors.rule, paddingHorizontal: space.md, justifyContent: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name={icon} size={16} color={iconColor ?? colors.inkMuted} />
        <Txt variant="label" numberOfLines={1} style={{ flex: 1 }}>{value}</Txt>
      </View>
    </Press>
  );
}

export function EntryForm({ transaction, transfer, recentCategoryIds, initialCategoryId, initialWalletId, initialMode }: EntryFormProps) {
  const router = useRouter();
  const colors = useColors();
  const hue = useHue();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { t, categoryName, walletName, relativeDate, time, plainMoney } = useI18n();
  const { wallets, walletById, categories, categoryById } = useCatalog();
  const editing = transaction ?? transfer;

  const initialCategory = categoryById.get(transaction?.categoryId ?? initialCategoryId ?? '');
  // The id exists before the first save, so a repeated tap updates the same record.
  const [id] = useState(() => editing?.id ?? newId());
  const [mode, setMode] = useState<Mode>(transfer ? 'transfer' : (transaction?.kind ?? initialCategory?.kind ?? initialMode));
  const [text, setText] = useState(() => {
    const minor = editing?.amountMinor ?? initialCategory?.defaultMinor;
    return minor ? minorToInput(minor) : '';
  });
  const [categoryId, setCategoryId] = useState<string | null>(initialCategory?.id ?? null);
  const [walletId, setWalletId] = useState(transaction?.walletId ?? transfer?.fromWalletId ?? initialWalletId ?? wallets[0]?.id ?? '');
  const [toWalletId, setToWalletId] = useState(transfer?.toWalletId ?? wallets.find((w) => w.id !== walletId)?.id ?? '');
  const [at, setAt] = useState(() => editing?.occurredAt ?? Date.now());
  const [description, setDescription] = useState(transaction?.description ?? '');
  const [note, setNote] = useState(editing?.note ?? '');
  const [sheet, setSheet] = useState<OpenSheet>(null);
  /** True while the amount came from the category's usual amount, so the first key replaces it. */
  const [suggested, setSuggested] = useState(!editing && !!initialCategory?.defaultMinor);
  const saving = useRef(false);
  const guide = useGuide((s) => (editing ? s.step === 'edit' && 'guide_edit_hint' : s.step === 'add' && 'guide_add_hint'));

  const amount = parseMoney(text) ?? 0;
  const localDate = toLocalDate(at);
  const pinned = new Map(recentCategoryIds.map((cid, i) => [cid, i]));
  const choices = categories
    .filter((c) => c.kind === mode)
    .sort((a, b) => (pinned.get(a.id) ?? 99) - (pinned.get(b.id) ?? 99));
  // An archived or deleted-from-list category still shows while editing an old entry.
  const current = categoryById.get(categoryId ?? '');
  if (current && current.kind === mode && !choices.includes(current)) choices.unshift(current);

  const canTransfer = wallets.length > 1;
  const valid = amount > 0 && !!walletId && (mode !== 'transfer' || (canTransfer && walletId !== toWalletId));

  const onKey = (key: string) => {
    if (key === 'clear') setText('');
    else setText((now) => pressKey(suggested && key !== 'del' ? '' : now, key));
    setSuggested(false);
  };

  const chooseCategory = (next: string) => {
    const same = next === categoryId;
    setCategoryId(same ? null : next);
    const usual = categoryById.get(next)?.defaultMinor;
    if (!same && usual && (!text || suggested)) {
      setText(minorToInput(usual));
      setSuggested(true);
    } else if (suggested) {
      setText('');
      setSuggested(false);
    }
  };

  const save = async () => {
    if (!valid || saving.current) return;
    saving.current = true;
    try {
      if (mode === 'transfer') {
        await recordTransfer({ id, fromWalletId: walletId, toWalletId, amountMinor: amount, occurredAt: at, localDate, note }, !editing);
      } else {
        await recordTransaction({ id, kind: mode, amountMinor: amount, walletId, categoryId: current?.kind === mode ? categoryId : null, occurredAt: at, localDate, description, note }, !editing);
      }
      router.back();
    } catch {
      saving.current = false;
      showToast(t('save_failed'), { tone: 'error' });
    }
  };

  const remove = async () => {
    if (!editing) return;
    router.back();
    await deleteEntry({ id: editing.id, source: transfer ? 'transfer' : 'transaction' });
  };

  const wallet = walletById.get(walletId);
  const toWallet = walletById.get(toWalletId);
  const details = [description, note].map((s) => s.trim()).filter(Boolean).join(' · ');
  const saveLabel = editing ? t('save_changes') : t(mode === 'transfer' ? 'save_transfer' : mode === 'income' ? 'save_income' : 'save_expense');

  return (
    <View style={{ flex: 1, backgroundColor: colors.page, paddingTop: insets.top + space.xs, paddingBottom: insets.bottom + space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.sm, gap: space.xs }}>
        <IconButton icon="close" label={t('close')} onPress={() => router.back()} />
        <View style={{ flex: 1 }}>
          {editing ? (
            <Txt variant="heading">{t('edit_entry')}</Txt>
          ) : (
            <Segmented value={mode} onChange={setMode} options={(['expense', 'income', 'transfer'] as const).map((value) => ({ value, label: t(value) }))} />
          )}
        </View>
        {editing ? <IconButton icon="trash" label={t('delete')} color={colors.danger} onPress={() => void remove()} /> : <View style={{ width: 12 }} />}
      </View>
      {guide ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginHorizontal: GUTTER, marginTop: space.sm, paddingVertical: space.sm, paddingHorizontal: space.md, borderRadius: 18, backgroundColor: colors.sheet, borderWidth: 2, borderColor: colors.marigold }}>
          <Buddy size={38} />
          <Txt variant="label" accessibilityLiveRegion="polite" style={{ flex: 1 }}>{t(guide)}</Txt>
        </View>
      ) : null}

      <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: GUTTER, minHeight: 84 }}>
        <AmountDisplay text={text} suggested={suggested} label={`${t('amount')}: ${plainMoney(amount)}`} tone={mode === 'income' ? 'income' : 'ink'} />
      </View>

      <Reveal key={mode} entering={FadeIn.duration(180)} exiting={FadeOut.duration(80)} layout={LinearTransition} style={{ marginBottom: space.md }}>
        {mode === 'transfer' ? (
          <View style={{ paddingHorizontal: GUTTER, gap: space.sm }}>
            {canTransfer || transfer ? null : <Txt tone="inkMuted">{t('need_two_wallets')}</Txt>}
            {canTransfer || transfer ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <DetailButton icon={wallet?.icon ?? 'wallet'} iconColor={hue(wallet?.color)} label={t('from_wallet')} value={walletName(wallet)} onPress={() => setSheet('wallet')} />
                <Icon name="right" size={20} color={colors.inkMuted} />
                <DetailButton icon={toWallet?.icon ?? 'wallet'} iconColor={hue(toWallet?.color)} label={t('to_wallet')} value={walletName(toWallet)} onPress={() => setSheet('toWallet')} />
              </View>
            ) : (
              <Button kind="secondary" icon="add" label={t('add_wallet')} onPress={() => router.push('/wallet/form')} />
            )}
            {canTransfer && walletId === toWalletId ? <Txt variant="meta" tone="danger">{t('same_wallet')}</Txt> : null}
          </View>
        ) : (
          // Half a row peeks out, so it is clear that more categories follow.
          <ScrollView persistentScrollbar keyboardShouldPersistTaps="handled" style={{ maxHeight: height > 740 && !guide ? 178 : 100 }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingHorizontal: GUTTER }}>
            {choices.map((c) => (
              <Chip key={c.id} icon={c.icon} iconColor={hue(c.color)} label={categoryName(c)} selected={c.id === categoryId} onPress={() => chooseCategory(c.id)} />
            ))}
            <Chip icon="add" label={t('new_category')} onPress={() => router.push({ pathname: '/category-form', params: { kind: mode } })} />
          </ScrollView>
        )}
      </Reveal>

      <View style={{ paddingHorizontal: GUTTER, gap: space.md }}>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {mode === 'transfer' ? null : <DetailButton icon={wallet?.icon ?? 'wallet'} iconColor={hue(wallet?.color)} label={t('wallet')} value={walletName(wallet)} onPress={() => setSheet('wallet')} />}
          <DetailButton icon="calendar" label={t('date')} value={relativeDate(localDate)} onPress={() => setSheet('date')} />
          <DetailButton icon="note" label={t('details')} value={details || t('note')} onPress={() => setSheet('details')} />
        </View>
        <Keypad onKey={onKey} keyHeight={height > 800 ? 58 : height > 680 ? 50 : 44} />
        <Button label={saveLabel} disabled={!valid} onPress={() => void save()} style={{ minHeight: 56 }} />
      </View>

      <WalletSheet open={sheet === 'wallet'} onClose={() => setSheet(null)} wallets={wallets} selected={walletId} onSelect={(next) => next && setWalletId(next)} title={mode === 'transfer' ? t('from_wallet') : undefined} />
      <WalletSheet open={sheet === 'toWallet'} onClose={() => setSheet(null)} wallets={wallets} selected={toWalletId} onSelect={(next) => next && setToWalletId(next)} title={t('to_wallet')} />
      <DateSheet open={sheet === 'date'} onClose={() => setSheet(null)} value={localDate} onSelect={(next) => next && setAt(combine(next, new Date(at)))} />
      <Sheet open={sheet === 'details'} onClose={() => setSheet(null)} title={t('details')} footer={<Button label={t('done')} onPress={() => setSheet(null)} />}>
        {mode === 'transfer' ? null : (
          <Field label={t('description')}>
            <Input value={description} onChangeText={setDescription} placeholder={t('description_hint')} maxLength={120} autoFocus />
          </Field>
        )}
        <Field label={t('note')}>
          <Input value={note} onChangeText={setNote} placeholder={t('note_hint')} maxLength={500} multiline autoFocus={mode === 'transfer'} />
        </Field>
        <Field label={t('time')}>
          <Press onPress={() => pickTime(new Date(at), (next) => setAt(combine(localDate, next)))} style={{ minHeight: 52, borderRadius: radius.md, backgroundColor: colors.sunken, justifyContent: 'center', paddingHorizontal: space.md }}>
            <Txt style={{ fontFamily: fonts.medium }}>{time(at)}</Txt>
          </Press>
        </Field>
      </Sheet>
    </View>
  );
}
