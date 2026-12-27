import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { CoverStatusBar } from '@/components/ui/cover-status-bar';
import { Icon } from '@/components/ui/icon';
import { Cover, Rule } from '@/components/ui/layout';
import { Press } from '@/components/ui/press';
import { RollingAmount } from '@/components/ui/rolling-amount';
import { Segmented } from '@/components/ui/segmented';
import { Txt } from '@/components/ui/txt';
import { debtTotals } from '@/database/repositories';
import { useCatalog } from '@/hooks/use-catalog';
import { amountEnd, CoverScene } from '@/features/app/cover-scene';
import { useI18n } from '@/hooks/use-i18n';
import { useQuery } from '@/hooks/use-query';
import { useColors, useHue } from '@/hooks/use-theme';
import { GUTTER, radius, space } from '@/theme/tokens';
import type { WalletWithBalance } from '@/types/models';
import { formatMoney } from '@/utils/money';

import { DuesList } from '../dues/dues-list';

type Tab = 'wallets' | 'lent' | 'borrowed';

function WalletRow({ wallet, last }: { wallet: WalletWithBalance; last: boolean }) {
  const { t, money, walletName } = useI18n();
  const colors = useColors();
  const hue = useHue();
  const router = useRouter();
  const type = t(`type_${wallet.type}`);
  const owedOnCard = wallet.type === 'card' && wallet.balanceMinor < 0;
  return (
    <>
      <Press shrink={0.99} onPress={() => router.push({ pathname: '/wallet/[id]', params: { id: wallet.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 72, paddingHorizontal: space.lg }}>
        <Icon name={wallet.icon} size={24} color={hue(wallet.color)} />
        <View style={{ flex: 1 }}>
          <Txt numberOfLines={1}>{walletName(wallet)}</Txt>
          {type === walletName(wallet) ? null : <Txt variant="meta" tone="inkMuted">{type}</Txt>}
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Txt variant="amount" tabular tone={wallet.balanceMinor < 0 && !owedOnCard ? 'danger' : 'ink'}>{money(owedOnCard ? -wallet.balanceMinor : wallet.balanceMinor)}</Txt>
          {owedOnCard ? <Txt variant="meta" tone="inkMuted">{t('owed_on_card')}</Txt> : null}
        </View>
      </Press>
      {last ? null : <View style={{ marginLeft: 52, backgroundColor: colors.sheet }}><Rule /></View>}
    </>
  );
}

function WalletList() {
  const { t, walletName } = useI18n();
  const colors = useColors();
  const router = useRouter();
  const { wallets, archivedWallets } = useCatalog();
  const [showArchived, setShowArchived] = useState(false);
  return (
    <View style={{ gap: space.lg }}>
      <View style={{ borderRadius: radius.lg, backgroundColor: colors.sheet, overflow: 'hidden' }}>
        {wallets.map((w, i) => <WalletRow key={w.id} wallet={w} last={i === wallets.length - 1} />)}
      </View>
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <Button kind="secondary" icon="add" label={t('add_wallet')} onPress={() => router.push('/wallet/form')} style={{ flex: 1 }} />
        <Button kind="secondary" icon="transfer" label={t('move_money')} onPress={() => router.push({ pathname: '/entry', params: { kind: 'transfer' } })} style={{ flex: 1 }} />
      </View>
      {archivedWallets.length ? (
        <View>
          <Press onPress={() => setShowArchived((v) => !v)} accessibilityState={{ expanded: showArchived }} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: space.xs }}>
            <Txt variant="label" tone="inkMuted">{t('archived')}</Txt>
            <Icon name={showArchived ? 'up' : 'down'} size={16} color={colors.inkMuted} />
          </Press>
          {showArchived
            ? archivedWallets.map((w) => (
                <Press key={w.id} onPress={() => router.push({ pathname: '/wallet/[id]', params: { id: w.id } })} style={{ minHeight: 48, justifyContent: 'center' }}>
                  <Txt tone="inkMuted">{walletName(w)}</Txt>
                </Press>
              ))
            : null}
        </View>
      ) : null}
    </View>
  );
}

export function MoneyScreen() {
  const { t, money, digits, hideAmounts } = useI18n();
  const colors = useColors();
  const params = useLocalSearchParams<{ tab?: Tab }>();
  const [tab, setTab] = useState<Tab>(params.tab ?? 'wallets');
  const { wallets } = useCatalog();
  const dues = useQuery('debt-totals', debtTotals);
  const heading = t(tab === 'wallets' ? 'total_available' : tab === 'lent' ? 'owed_to_you' : 'you_owe');
  const amount = tab === 'wallets' ? wallets.reduce((n, w) => n + w.balanceMinor, 0) : ((tab === 'lent' ? dues?.lentMinor : dues?.borrowedMinor) ?? 0);
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <CoverStatusBar />
      <Cover>
        <CoverScene coinTop={24} amountTo={amountEnd(hideAmounts ? '' : formatMoney(amount), 54)} />
        <Txt pointerEvents="none" variant="heading" tone="onCoverMuted">{heading}</Txt>
        <RollingAmount size={54} text={hideAmounts ? '৳••••' : formatMoney(amount)} spoken={`${heading}: ${money(amount)}`} color={colors.onCover} digits={digits} />
      </Cover>
      <ScrollView contentContainerStyle={{ padding: GUTTER, paddingBottom: space.xxxl, gap: space.xl }}>
        <Segmented value={tab} onChange={setTab} options={[{ value: 'wallets', label: t('wallets') }, { value: 'lent', label: t('owed_to_you') }, { value: 'borrowed', label: t('you_owe') }]} />
        {tab === 'wallets' ? <WalletList /> : <DuesList direction={tab} />}
      </ScrollView>
    </View>
  );
}
