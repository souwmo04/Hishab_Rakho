import { useLocalSearchParams, useRouter } from 'expo-router';
import { View } from 'react-native';

import { LedgerPage } from '@/components/ledger-list';
import { Button, IconButton } from '@/components/ui/button';
import { EmptyState, Screen, Section } from '@/components/ui/layout';
import { Txt } from '@/components/ui/txt';
import { getWallet, listActivity } from '@/database/repositories';
import { useI18n } from '@/hooks/use-i18n';
import { useQuery } from '@/hooks/use-query';
import { space } from '@/theme/tokens';

const RECENT = 100;

export function WalletScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, money, walletName } = useI18n();
  const router = useRouter();
  const data = useQuery(`wallet:${id}`, async (db) => ({ wallet: await getWallet(db, id), items: await listActivity(db, { walletId: id, limit: RECENT }) }));
  if (!data?.wallet) return null;
  const { wallet, items } = data;
  const owed = wallet.type === 'card' && wallet.balanceMinor < 0;
  return (
    <Screen title={walletName(wallet)} actions={<IconButton icon="edit" label={t('edit_wallet')} onPress={() => router.push({ pathname: '/wallet/form', params: { id } })} />}>
      <View>
        <Txt variant="label" tone="inkMuted">{t(owed ? 'owed_on_card' : 'available')}</Txt>
        <Txt tabular style={{ fontFamily: 'AnekBangla_800ExtraBold', fontSize: 46, lineHeight: 60 }} adjustsFontSizeToFit numberOfLines={1}>{money(owed ? -wallet.balanceMinor : wallet.balanceMinor)}</Txt>
        {wallet.balanceMinor < 0 && !owed ? <Txt variant="meta" tone="danger">{t('negative_hint')}</Txt> : null}
      </View>
      {wallet.archived ? null : (
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <Button icon="add" label={t('expense')} onPress={() => router.push({ pathname: '/entry', params: { walletId: id } })} style={{ flex: 1 }} />
          <Button kind="secondary" icon="transfer" label={t('move_money')} onPress={() => router.push({ pathname: '/entry', params: { walletId: id, kind: 'transfer' } })} style={{ flex: 1 }} />
        </View>
      )}
      <Section title={t('activity')}>
        {items.length ? <LedgerPage items={items} showDate /> : <EmptyState icon="activity" title={t('wallet_empty')} body={t('activity_empty_hint')} />}
      </Section>
    </Screen>
  );
}
