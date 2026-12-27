import { useState } from 'react';

import { WalletSheet } from '@/components/pickers';
import { Button } from '@/components/ui/button';
import { Chip, Field, MoneyInput, PickerField } from '@/components/ui/fields';
import { addRepayment } from '@/database/repositories';
import { useCatalog } from '@/hooks/use-catalog';
import { useI18n } from '@/hooks/use-i18n';
import { useHue } from '@/hooks/use-theme';
import { haptic } from '@/services/haptics';
import { mutate } from '@/store/app';
import { showToast } from '@/store/toast';
import type { DebtWithProgress } from '@/types/models';
import { toLocalDate } from '@/utils/date';
import { newId } from '@/utils/id';

export function RepaymentForm({ due, onDone }: { due: DebtWithProgress; onDone: () => void }) {
  const { t, plainMoney, walletName } = useI18n();
  const hue = useHue();
  const { wallets, walletById } = useCatalog();
  const [id] = useState(newId);
  const [amount, setAmount] = useState<number | null>(null);
  const [version, setVersion] = useState(0);
  const [walletId, setWalletId] = useState<string | null>(due.walletId);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const wallet = walletById.get(walletId ?? '');
  const tooMuch = !!amount && amount > due.outstandingMinor;

  const save = async () => {
    if (!amount || tooMuch || busy) return;
    setBusy(true);
    const now = Date.now();
    try {
      await mutate((db) => addRepayment(db, { id, debtId: due.id, amountMinor: amount, walletId, occurredAt: now, localDate: toLocalDate(now), note: null }));
      haptic.success();
      onDone();
      showToast(t('repayment_saved', { amount: plainMoney(amount) }));
    } catch {
      setBusy(false);
      showToast(t('save_failed'), { tone: 'error' });
    }
  };

  return (
    <>
      <Field label={t('amount')} error={tooMuch ? t('too_much', { amount: plainMoney(due.outstandingMinor) }) : null}>
        <MoneyInput key={version} label={t('amount')} initial={amount} onChange={setAmount} autoFocus={version === 0} />
      </Field>
      <Chip
        icon="check"
        label={`${t('settle_full')} · ${plainMoney(due.outstandingMinor)}`}
        selected={amount === due.outstandingMinor}
        onPress={() => {
          setAmount(due.outstandingMinor);
          setVersion((v) => v + 1);
        }}
      />
      <Field label={t(due.direction === 'lent' ? 'repay_into' : 'repay_from')}>
        <PickerField icon={wallet?.icon ?? 'uncategorized'} iconColor={wallet ? hue(wallet.color) : undefined} value={wallet ? walletName(wallet) : t('no_wallet')} onPress={() => setPicking(true)} />
      </Field>
      <Button label={t('save')} disabled={!amount || tooMuch || busy} onPress={() => void save()} />
      <WalletSheet open={picking} onClose={() => setPicking(false)} wallets={wallets} selected={walletId} onSelect={setWalletId} noneLabel={t('no_wallet')} />
    </>
  );
}
