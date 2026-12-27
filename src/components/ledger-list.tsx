import { useRouter } from 'expo-router';
import { memo, useEffect, useRef, type ComponentRef } from 'react';
import { View } from 'react-native';
import Swipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';

import { useCatalog } from '@/hooks/use-catalog';
import { useI18n, type I18n } from '@/hooks/use-i18n';
import { useColors, useHue } from '@/hooks/use-theme';
import { deleteEntry } from '@/services/entries';
import { setGuideTarget, useGuide } from '@/store/guide';
import { fonts, space, type Colors } from '@/theme/tokens';
import type { ActivityItem } from '@/types/models';
import { toLocalDate } from '@/utils/date';

import { Icon } from './ui/icon';
import { Press } from './ui/press';
import { Txt } from './ui/txt';

type Catalog = ReturnType<typeof useCatalog>;

/** Whether money came in, went out, or only moved. */
function direction(kind: ActivityItem['kind']): 'in' | 'out' | 'moved' {
  if (kind === 'income' || kind === 'borrowed' || kind === 'repaid_in') return 'in';
  return kind === 'transfer' ? 'moved' : 'out';
}

export function describeItem(item: ActivityItem, catalog: Catalog, i18n: I18n) {
  const { t, categoryName, walletName } = i18n;
  const wallet = walletName(catalog.walletById.get(item.walletId ?? ''));
  const person = item.person ?? '';
  switch (item.kind) {
    case 'transfer':
      return { title: item.note ?? t('moved'), detail: `${wallet} → ${walletName(catalog.walletById.get(item.toWalletId ?? ''))}`, icon: 'transfer', hue: null };
    case 'lent':
      return { title: t('lent_to', { person }), detail: item.description ?? wallet, icon: 'hand_coins', hue: null };
    case 'borrowed':
      return { title: t('borrowed_from', { person }), detail: item.description ?? wallet, icon: 'hand_coins', hue: null };
    case 'repaid_in':
      return { title: t('repaid_by', { person }), detail: item.description ?? wallet, icon: 'hand_coins', hue: null };
    case 'repaid_out':
      return { title: t('repaid_to', { person }), detail: item.description ?? wallet, icon: 'hand_coins', hue: null };
    default: {
      const category = catalog.categoryById.get(item.categoryId ?? '');
      const name = categoryName(category);
      return {
        title: item.description ?? name,
        detail: item.description ? `${name} · ${wallet}` : (item.note ?? wallet),
        icon: category?.icon ?? 'uncategorized',
        hue: category?.color ?? null,
      };
    }
  }
}

interface RowProps {
  item: ActivityItem;
  catalog: Catalog;
  i18n: I18n;
  colors: Colors;
  iconColor: string;
  /** For lists without day headings: entries from earlier days show their date instead of the time. */
  showDate?: boolean;
  /** Only one list may answer the guide, as the same entry can be on several screens. */
  guided?: boolean;
}

const Row = memo(function Row({ item, catalog, i18n, colors, iconColor, showDate, guided }: RowProps) {
  const router = useRouter();
  const guide = useGuide((s) => (guided && s.entryId === item.id && (s.step === 'edit' || s.step === 'remove') ? s.step : null));
  const swipe = useRef<SwipeableMethods>(null);
  const place = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (!guide) return;
    setGuideTarget('entry', place.current);
    return () => setGuideTarget('entry', null);
  }, [guide]);
  useEffect(() => {
    if (guide !== 'remove') return;
    // The guide shows the swipe by doing it, and leaves the bin open to press.
    const timer = setTimeout(() => swipe.current?.openRight(), 900);
    return () => clearTimeout(timer);
  }, [guide]);
  const { title, detail, icon } = describeItem(item, catalog, i18n);
  const flow = direction(item.kind);
  const amount = i18n.money(item.amountMinor);
  const open = () => {
    if (item.source === 'transaction') router.push({ pathname: '/entry', params: { id: item.id } });
    else if (item.source === 'transfer') router.push({ pathname: '/entry', params: { transferId: item.id } });
    else router.push({ pathname: '/due/[id]', params: { id: item.debtId! } });
  };
  const time = i18n.time(item.occurredAt).split(' ');
  // Bangla puts the part of day first ("সকাল ৯:০৫"), English puts it last ("9:05 AM").
  const [clock, part] = showDate && item.localDate !== toLocalDate(new Date()) ? i18n.date(item.localDate).split(' ') : i18n.language === 'bn' ? [time[1], time[0]] : time;
  const row = (
    <Press
      shrink={1}
      onPress={open}
      accessibilityLabel={`${title}, ${amount}, ${detail}`}
      style={{ flexDirection: 'row', backgroundColor: colors.sheet, minHeight: 66 }}>
      <View style={{ width: 58, alignItems: 'flex-end', justifyContent: 'center', paddingRight: 9 }}>
        <Txt variant="meta" tone="inkMuted" tabular maxFontSizeMultiplier={1.1} style={{ fontSize: 13, lineHeight: 17 }}>{clock}</Txt>
        <Txt variant="meta" tone="inkMuted" maxFontSizeMultiplier={1.1} style={{ fontSize: 11.5, lineHeight: 16 }}>{part}</Txt>
      </View>
      <View style={{ width: 1.5, backgroundColor: colors.margin }} />
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingLeft: space.md, paddingRight: space.lg, borderBottomWidth: 1, borderBottomColor: colors.rule }}>
        <Icon name={icon} size={20} color={iconColor} />
        <View style={{ flex: 1 }}>
          <Txt numberOfLines={1} style={{ lineHeight: 22 }}>{title}</Txt>
          {detail ? <Txt variant="meta" tone="inkMuted" numberOfLines={1} style={{ lineHeight: 18 }}>{detail}</Txt> : null}
        </View>
        <Txt variant="amount" tabular tone={flow === 'in' ? 'income' : flow === 'moved' ? 'inkMuted' : 'ink'} style={{ fontFamily: fonts.semibold }}>
          {flow === 'in' && !i18n.hideAmounts ? `+${amount}` : amount}
        </Txt>
      </View>
    </Press>
  );
  if (item.source !== 'transaction' && item.source !== 'transfer') return row;
  return (
    <View ref={place} collapsable={false}>
      <Swipeable
        ref={swipe}
        friction={1.6}
        rightThreshold={56}
        overshootRight={false}
        renderRightActions={() => (
          <Press
            accessibilityLabel={i18n.t('delete')}
            onPress={() => void deleteEntry(item)}
            shrink={1}
            style={{ width: 76, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.danger }}>
            <Icon name="trash" color={colors.sheet} />
          </Press>
        )}>
        {row}
      </Swipeable>
    </View>
  );
});

export function useLedgerRow({ guided = false } = {}) {
  const catalog = useCatalog();
  const i18n = useI18n();
  const colors = useColors();
  const hue = useHue();
  return function renderRow(item: ActivityItem, showDate = false) {
    return <Row item={item} catalog={catalog} i18n={i18n} colors={colors} showDate={showDate} guided={guided} iconColor={hue(catalog.categoryById.get(item.categoryId ?? '')?.color)} />;
  };
}

/** A short, non-virtualised page of entries for cards and day views. */
export function LedgerPage({ items, showDate }: { items: ActivityItem[]; showDate?: boolean }) {
  const row = useLedgerRow();
  const colors = useColors();
  return (
    <View style={{ borderRadius: 18, overflow: 'hidden', backgroundColor: colors.sheet }}>
      {items.map((item) => (
        <View key={`${item.source}-${item.id}`}>{row(item, showDate)}</View>
      ))}
    </View>
  );
}
