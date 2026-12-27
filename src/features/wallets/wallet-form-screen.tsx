import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ColorPicker, IconPicker } from '@/components/style-picker';
import { Button } from '@/components/ui/button';
import { Chip, Field, Input, MoneyInput } from '@/components/ui/fields';
import { Screen } from '@/components/ui/layout';
import { deleteWallet, getWallet, saveWallet, walletUsage } from '@/database/repositories';
import { useCatalog } from '@/hooks/use-catalog';
import { useI18n } from '@/hooks/use-i18n';
import { useQuery } from '@/hooks/use-query';
import { mutate } from '@/store/app';
import { askConfirm, showToast } from '@/store/toast';
import { space } from '@/theme/tokens';
import type { Wallet, WalletType } from '@/types/models';
import { newId } from '@/utils/id';

const TYPES: { value: WalletType; icon: string }[] = [
  { value: 'cash', icon: 'banknote' }, { value: 'mobile', icon: 'phone' }, { value: 'bank', icon: 'landmark' }, { value: 'card', icon: 'card' }, { value: 'other', icon: 'wallet' },
];

function WalletForm({ wallet, usage }: { wallet: Wallet | null; usage: number }) {
  const { t, walletName } = useI18n();
  const router = useRouter();
  const { wallets } = useCatalog();
  const [id] = useState(() => wallet?.id ?? newId());
  const original = wallet ? walletName(wallet) : '';
  const [name, setName] = useState(original);
  const [type, setType] = useState<WalletType>(wallet?.type ?? 'cash');
  const [icon, setIcon] = useState(wallet?.icon ?? 'banknote');
  const [color, setColor] = useState(wallet?.color ?? 'jade');
  const [opening, setOpening] = useState<number | null>(wallet?.openingMinor ?? null);
  const [touched, setTouched] = useState(false);
  const error = touched && !name.trim() ? t('name_required') : null;
  // A card usually starts with money owed, so its starting balance is stored as negative.
  const signed = (type === 'card' ? -1 : 1) * Math.abs(opening ?? 0);

  const write = async (patch: Partial<Wallet> = {}) => {
    // An unchanged preset name stays a preset, so it keeps following the app language.
    const renamed = !wallet?.presetKey || name.trim() !== original;
    try {
      await mutate((db) =>
        saveWallet(db, {
          id, type, icon, color, name: renamed ? name : null, presetKey: renamed ? null : (wallet?.presetKey ?? null),
          openingMinor: signed || 0, sortOrder: wallet?.sortOrder ?? 100 + wallets.length, archived: wallet?.archived ?? false, ...patch,
        }),
      );
      return true;
    } catch {
      showToast(t('save_failed'), { tone: 'error' });
      return false;
    }
  };
  const save = async () => {
    setTouched(true);
    if (name.trim() && (await write())) router.back();
  };
  const isLast = !wallet?.archived && wallets.length <= 1;
  const removeOrArchive = async () => {
    if (isLast) return showToast(t('last_wallet'), { tone: 'warning' });
    if (usage > 0) {
      if (await askConfirm({ title: t('archive_wallet'), body: t('wallet_in_use', { n: usage }), confirmLabel: t('archive_wallet') })) {
        if (await write({ archived: true })) router.dismissTo('/money');
      }
    } else if (await askConfirm({ title: t('delete_wallet_q'), body: t('delete_wallet_body'), confirmLabel: t('delete') })) {
      await mutate((db) => deleteWallet(db, id));
      router.dismissTo('/money');
    }
  };

  return (
    <Screen title={t(wallet ? 'edit_wallet' : 'add_wallet')} gap={space.xl} footer={<Button label={t('save')} onPress={() => void save()} />}>
      <Field label={t('wallet_name')} error={error}>
        <Input value={name} onChangeText={setName} placeholder={t('wallet_name_hint')} maxLength={40} autoFocus={!wallet} />
      </Field>
      <Field label={t('type')}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {TYPES.map((option) => (
            <Chip
              key={option.value}
              icon={option.icon}
              label={t(`type_${option.value}`)}
              selected={option.value === type}
              onPress={() => {
                setType(option.value);
                if (TYPES.some((o) => o.icon === icon)) setIcon(option.icon);
              }}
            />
          ))}
        </View>
      </Field>
      <Field label={type === 'card' ? t('owed_on_card') : t('opening_balance')} hint={t('opening_hint')}>
        <MoneyInput label={t('opening_balance')} initial={opening === null ? null : Math.abs(opening)} onChange={setOpening} />
      </Field>
      <Field label={t('color')}><ColorPicker value={color} onChange={setColor} /></Field>
      <Field label={t('icon')}><IconPicker value={icon} hueName={color} onChange={setIcon} /></Field>
      {wallet?.archived ? (
        <Button kind="secondary" label={t('restore_wallet')} onPress={() => void write({ archived: false }).then((ok) => ok && router.back())} />
      ) : wallet ? (
        <Button kind="danger" label={t(usage > 0 ? 'archive_wallet' : 'delete')} onPress={() => void removeOrArchive()} />
      ) : null}
    </Screen>
  );
}

export function WalletFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const data = useQuery(`wallet-form:${id ?? ''}`, async (db) => ({ wallet: id ? await getWallet(db, id) : null, usage: id ? await walletUsage(db, id) : 0 }));
  return data ? <WalletForm wallet={data.wallet} usage={data.usage} /> : null;
}
