import { useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { FadeInUp, LinearTransition } from 'react-native-reanimated';

import { LedgerPage } from '@/components/ledger-list';
import { ChartScroll, InView } from '@/components/charts/play';
import { CoverStatusBar } from '@/components/ui/cover-status-bar';
import { Icon } from '@/components/ui/icon';
import { Card, EmptyState, Section } from '@/components/ui/layout';
import { Press } from '@/components/ui/press';
import { Reveal } from '@/components/ui/reveal';
import { Txt } from '@/components/ui/txt';
import { useCatalog } from '@/hooks/use-catalog';
import { useI18n } from '@/hooks/use-i18n';
import { useColors, useHue } from '@/hooks/use-theme';
import { GUTTER, radius, space } from '@/theme/tokens';

import { BudgetRow } from '../budgets/budget-row';
import { SpendingCover } from './spending-cover';
import { useDashboard, type Dashboard } from './use-dashboard';

function QuickAdd() {
  const { t, categoryName, plainMoney } = useI18n();
  const { categories } = useCatalog();
  const colors = useColors();
  const hue = useHue();
  const router = useRouter();
  const shortcuts = categories.filter((c) => c.kind === 'expense' && c.isShortcut);
  return (
    <Section title={t('quick_add')} action={{ label: t('customize'), onPress: () => router.push('/categories') }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {shortcuts.map((c) => (
          <Press
            key={c.id}
            onPress={() => router.push({ pathname: '/entry', params: { categoryId: c.id } })}
            style={{ width: '48.7%', flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 60, borderRadius: radius.md, backgroundColor: colors.sheet, paddingHorizontal: space.md }}>
            <Icon name={c.icon} color={hue(c.color)} />
            <View style={{ flex: 1 }}>
              <Txt variant="label" numberOfLines={1}>{categoryName(c)}</Txt>
              {c.defaultMinor ? <Txt variant="meta" tone="inkMuted">{plainMoney(c.defaultMinor)}</Txt> : null}
            </View>
          </Press>
        ))}
      </View>
    </Section>
  );
}

function CashFlow({ data }: { data: Dashboard }) {
  const { t, money, hideAmounts } = useI18n();
  const { expenseMinor, incomeMinor } = data.monthTotals;
  const net = incomeMinor - expenseMinor;
  const cells = [
    { label: t('in_this_month'), text: money(incomeMinor), tone: 'income' as const },
    { label: t('out_this_month'), text: money(expenseMinor), tone: 'ink' as const },
    { label: t('net_this_month'), text: money(net, { sign: 'always' }), tone: net > 0 && !hideAmounts ? ('income' as const) : ('ink' as const) },
  ];
  return (
    <Card style={{ gap: space.lg }}>
      <View>
        <Txt variant="label" tone="inkMuted">{t('available')}</Txt>
        <Txt variant="figure" tabular adjustsFontSizeToFit numberOfLines={1}>{money(data.balance)}</Txt>
      </View>
      <View style={{ flexDirection: 'row', gap: space.md }}>
        {cells.map((cell) => (
          <View key={cell.label} style={{ flex: 1 }}>
            <Txt variant="meta" tone="inkMuted" numberOfLines={1} adjustsFontSizeToFit>{cell.label}</Txt>
            <Txt variant="amount" tone={cell.tone} tabular numberOfLines={1} adjustsFontSizeToFit>{cell.text}</Txt>
          </View>
        ))}
      </View>
    </Card>
  );
}

function WalletStrip() {
  const { t, money, walletName } = useI18n();
  const { wallets } = useCatalog();
  const colors = useColors();
  const hue = useHue();
  const router = useRouter();
  return (
    <Section title={t('wallets')} action={{ label: t('see_all'), onPress: () => router.navigate('/money') }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -GUTTER }} contentContainerStyle={{ paddingHorizontal: GUTTER, gap: space.sm }}>
        {wallets.map((w) => (
          <Press
            key={w.id}
            onPress={() => router.push({ pathname: '/wallet/[id]', params: { id: w.id } })}
            style={{ minWidth: 136, borderRadius: radius.md, backgroundColor: colors.sheet, padding: space.md, gap: space.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Icon name={w.icon} size={18} color={hue(w.color)} />
              <Txt variant="label" tone="inkMuted" numberOfLines={1}>{walletName(w)}</Txt>
            </View>
            <Txt variant="amount" tabular tone={w.balanceMinor < 0 ? 'danger' : 'ink'}>{money(w.balanceMinor)}</Txt>
          </Press>
        ))}
      </ScrollView>
    </Section>
  );
}

export function DashboardScreen() {
  const { t } = useI18n();
  const colors = useColors();
  const router = useRouter();
  const data = useDashboard();
  const { ready } = useCatalog();
  if (!data || !ready) return <View style={{ flex: 1, backgroundColor: colors.cover }} />;
  const categoryBudgets = data.budgets.filter((b) => b.categoryId !== null).slice(0, 3);
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <CoverStatusBar />
      <ChartScroll showsVerticalScrollIndicator={false}>
        {/* Overscroll and the area behind the cover stay red. */}
        <View style={{ position: 'absolute', top: -600, left: 0, right: 0, height: 600, backgroundColor: colors.cover }} />
        <InView><SpendingCover data={data} /></InView>
        <Reveal layout={LinearTransition.duration(220)} style={{ padding: GUTTER, paddingTop: space.xl, paddingBottom: space.xxxl, gap: space.xxl }}>
          <QuickAdd />
          <CashFlow data={data} />
          <Section title={t('recent')} action={data.recent.length ? { label: t('see_all'), onPress: () => router.navigate('/activity') } : undefined}>
            {data.recent.length ? (
              <Reveal key={data.recent[0].id} entering={FadeInUp.duration(220)}>
                <LedgerPage items={data.recent} showDate />
              </Reveal>
            ) : (
              <EmptyState icon="activity" title={t('home_empty')} body={t('home_empty_hint')} />
            )}
          </Section>
          <WalletStrip />
          <Section title={t('budgets')} action={{ label: data.budgets.length ? t('see_all') : t('add_budget'), onPress: () => router.push('/budgets') }}>
            {categoryBudgets.length ? (
              <InView>
                <Card style={{ gap: space.xl }}>
                  {categoryBudgets.map((b) => <BudgetRow key={b.id} budget={b} />)}
                </Card>
              </InView>
            ) : data.budgets.length ? null : (
              <Txt tone="inkMuted">{t('budget_empty_hint')}</Txt>
            )}
          </Section>
        </Reveal>
      </ChartScroll>
    </View>
  );
}
