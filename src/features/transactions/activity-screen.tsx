import { FlashList } from '@shopify/flash-list';
import { useDeferredValue, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLedgerRow } from '@/components/ledger-list';
import { CategorySheet, RangeSheet, WalletSheet } from '@/components/pickers';
import { Chip, Input } from '@/components/ui/fields';
import { EmptyState } from '@/components/ui/layout';
import { Txt } from '@/components/ui/txt';
import { listActivity, summarizeActivity, type ActivityFilter, type ActivityKindFilter } from '@/database/repositories';
import { useCatalog } from '@/hooks/use-catalog';
import { useI18n } from '@/hooks/use-i18n';
import { useQuery } from '@/hooks/use-query';
import { useColors } from '@/hooks/use-theme';
import type { MessageKey } from '@/i18n';
import { GUTTER, space } from '@/theme/tokens';
import type { ActivityItem, LocalDate } from '@/types/models';

const PAGE = 60;
const KINDS: { value: ActivityKindFilter; label: MessageKey }[] = [
  { value: 'all', label: 'all' }, { value: 'expense', label: 'expense' }, { value: 'income', label: 'income' },
  { value: 'transfer', label: 'transfer' }, { value: 'debt', label: 'dues' },
];

type ListRow = { type: 'day'; date: LocalDate; spent: number } | { type: 'item'; item: ActivityItem };

function groupByDay(items: ActivityItem[]): ListRow[] {
  const spent = new Map<LocalDate, number>();
  for (const i of items) if (i.kind === 'expense') spent.set(i.localDate, (spent.get(i.localDate) ?? 0) + i.amountMinor);
  const rows: ListRow[] = [];
  let day = '';
  for (const item of items) {
    if (item.localDate !== day) {
      day = item.localDate;
      rows.push({ type: 'day', date: day, spent: spent.get(day) ?? 0 });
    }
    rows.push({ type: 'item', item });
  }
  return rows;
}

export function ActivityScreen() {
  const { t, money, date, relativeDate, categoryName, walletName } = useI18n();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { categories, categoryById, wallets, archivedWallets, walletById } = useCatalog();
  const renderEntry = useLedgerRow({ guided: true });

  const [searchText, setSearch] = useState('');
  const search = useDeferredValue(searchText);
  const [kind, setKind] = useState<ActivityKindFilter>('all');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [walletId, setWalletId] = useState<string | null>(null);
  const [range, setRange] = useState<{ from: LocalDate; to: LocalDate } | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [sheet, setSheet] = useState<'category' | 'wallet' | 'range' | null>(null);

  const needle = search.trim().toLocaleLowerCase();
  const searchCategoryIds = needle ? [...categoryById.values()].filter((c) => categoryName(c).toLocaleLowerCase().includes(needle)).map((c) => c.id) : [];
  const filter: ActivityFilter = { search, searchCategoryIds, kind, categoryId, walletId, from: range?.from, to: range?.to };
  const filtered = !!needle || kind !== 'all' || !!categoryId || !!walletId || !!range;
  const data = useQuery(JSON.stringify([filter, limit]), async (db) => ({
    items: await listActivity(db, { ...filter, limit }),
    summary: await summarizeActivity(db, filter),
  }));

  const rows = groupByDay(data?.items ?? []);
  const clear = () => {
    setSearch('');
    setKind('all');
    setCategoryId(null);
    setWalletId(null);
    setRange(null);
  };
  const wallet = walletById.get(walletId ?? '');
  const category = categoryById.get(categoryId ?? '');

  return (
    <View style={{ flex: 1, backgroundColor: colors.page, paddingTop: insets.top + space.md }}>
      <View style={{ paddingHorizontal: GUTTER, gap: space.md }}>
        <Txt variant="title" accessibilityRole="header">{t('activity')}</Txt>
        <Input value={searchText} onChangeText={setSearch} placeholder={t('search_hint')} accessibilityLabel={t('search')} returnKeyType="search" />
      </View>
      <View style={{ paddingVertical: space.md }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: GUTTER, gap: space.sm }}>
          {filtered ? <Chip icon="close" label={t('clear')} onPress={clear} /> : null}
          <Chip icon="calendar" selected={!!range} label={range ? `${date(range.from)} – ${date(range.to)}` : t('any_time')} onPress={() => setSheet('range')} />
          {KINDS.map(({ value, label }) => <Chip key={value} label={t(label)} selected={kind === value} onPress={() => setKind(value)} />)}
          <Chip icon="shapes" selected={!!categoryId} label={categoryId === 'none' ? t('uncategorized') : category ? categoryName(category) : t('category')} onPress={() => setSheet('category')} />
          <Chip icon="wallet" selected={!!walletId} label={wallet ? walletName(wallet) : t('wallet')} onPress={() => setSheet('wallet')} />
        </ScrollView>
      </View>

      {data && data.summary.count > 0 && filtered ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg, paddingHorizontal: GUTTER, paddingBottom: space.sm }}>
          <Txt variant="label">{t('results', { n: data.summary.count })}</Txt>
          {data.summary.expenseMinor ? <Txt variant="label" tone="inkMuted">{t('spent')} {money(data.summary.expenseMinor)}</Txt> : null}
          {data.summary.incomeMinor ? <Txt variant="label" tone="income">{t('received')} {money(data.summary.incomeMinor)}</Txt> : null}
        </View>
      ) : null}

      <FlashList
        data={rows}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(row) => (row.type === 'day' ? row.date : `${row.item.source}-${row.item.id}`)}
        getItemType={(row) => row.type}
        onEndReachedThreshold={0.6}
        onEndReached={() => {
          if (data && data.items.length >= limit) setLimit((n) => n + PAGE);
        }}
        contentContainerStyle={{ paddingBottom: space.xxxl }}
        renderItem={({ item: row }) =>
          row.type === 'item' ? (
            renderEntry(row.item)
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: GUTTER, paddingTop: space.lg, paddingBottom: space.sm }}>
              <Txt variant="label" accessibilityRole="header" style={{ flex: 1 }}>{relativeDate(row.date)}</Txt>
              {row.spent ? <Txt variant="label" tone="inkMuted" tabular>{money(row.spent)}</Txt> : null}
            </View>
          )
        }
        ListEmptyComponent={
          data ? (
            <View style={{ paddingHorizontal: GUTTER }}>
              {filtered ? (
                <EmptyState icon="search" title={t('no_matches')} body={t('no_matches_hint')} action={{ label: t('clear_filters'), onPress: clear }} />
              ) : (
                <EmptyState icon="activity" title={t('activity_empty')} body={t('activity_empty_hint')} />
              )}
            </View>
          ) : null
        }
      />

      <CategorySheet open={sheet === 'category'} onClose={() => setSheet(null)} categories={[...categories, { id: 'none', kind: 'expense', name: t('uncategorized'), presetKey: null, icon: 'uncategorized', color: '', isShortcut: false, defaultMinor: null, sortOrder: 0, archived: false }]} selected={categoryId} onSelect={setCategoryId} noneLabel={t('all')} />
      <WalletSheet open={sheet === 'wallet'} onClose={() => setSheet(null)} wallets={[...wallets, ...archivedWallets]} selected={walletId} onSelect={setWalletId} noneLabel={t('all')} />
      <RangeSheet open={sheet === 'range'} onClose={() => setSheet(null)} onSelect={(from, to) => setRange({ from, to })} />
    </View>
  );
}
