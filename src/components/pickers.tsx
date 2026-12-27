import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';

import { useI18n } from '@/hooks/use-i18n';
import { useHue } from '@/hooks/use-theme';
import { useToday } from '@/hooks/use-today';
import type { Category, LocalDate, WalletWithBalance } from '@/types/models';

import { Calendar } from './calendar';
import { Button } from './ui/button';
import { OptionRow } from './ui/fields';
import { Sheet } from './ui/sheet';
import { Txt } from './ui/txt';

export function WalletSheet({ open, onClose, wallets, selected, onSelect, noneLabel, title }: {
  open: boolean;
  onClose: () => void;
  wallets: WalletWithBalance[];
  selected: string | null;
  onSelect: (id: string | null) => void;
  noneLabel?: string;
  title?: string;
}) {
  const { t, money, walletName } = useI18n();
  const hue = useHue();
  const pick = (id: string | null) => {
    onSelect(id);
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title={title ?? t('choose_wallet')}>
      <>
        {wallets.map((w) => (
          <OptionRow key={w.id} icon={w.icon} iconColor={hue(w.color)} label={walletName(w)} detail={money(w.balanceMinor)} selected={w.id === selected} onPress={() => pick(w.id)} />
        ))}
        {noneLabel ? <OptionRow icon="uncategorized" label={noneLabel} selected={selected === null} onPress={() => pick(null)} /> : null}
      </>
    </Sheet>
  );
}

export function CategorySheet({ open, onClose, categories, selected, onSelect, noneLabel, title }: {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  selected: string | null;
  onSelect: (id: string | null) => void;
  noneLabel?: string;
  title?: string;
}) {
  const { t, categoryName } = useI18n();
  const hue = useHue();
  const pick = (id: string | null) => {
    onSelect(id);
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title={title ?? t('category')}>
      <>
        {noneLabel ? <OptionRow icon="shapes" label={noneLabel} selected={selected === null} onPress={() => pick(null)} /> : null}
        {categories.map((c) => (
          <OptionRow key={c.id} icon={c.icon} iconColor={hue(c.color)} label={categoryName(c)} selected={c.id === selected} onPress={() => pick(c.id)} />
        ))}
      </>
    </Sheet>
  );
}

export function DateSheet({ open, onClose, value, onSelect, clearLabel, title }: {
  open: boolean;
  onClose: () => void;
  value: LocalDate | null;
  onSelect: (date: LocalDate | null) => void;
  clearLabel?: string;
  title?: string;
}) {
  const { t } = useI18n();
  const today = useToday();
  const pick = (date: LocalDate | null) => {
    onSelect(date);
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title={title ?? t('choose_date')}>
      <Calendar from={value} today={today} onPick={pick} />
      {clearLabel ? <Button kind="secondary" label={clearLabel} onPress={() => pick(null)} /> : null}
    </Sheet>
  );
}

/** Two taps choose a range; the second tap may be earlier than the first. */
export function RangeSheet({ open, onClose, onSelect }: { open: boolean; onClose: () => void; onSelect: (from: LocalDate, to: LocalDate) => void }) {
  const { t, date } = useI18n();
  const today = useToday();
  const [first, setFirst] = useState<LocalDate | null>(null);
  const [second, setSecond] = useState<LocalDate | null>(null);
  const [from, to] = first && second ? [first, second].sort() : [first, first];
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('select_range')}
      footer={
        <Button
          label={t('apply')}
          disabled={!from || !to}
          onPress={() => {
            if (from && to) onSelect(from, to);
            onClose();
          }}
        />
      }>
      <Txt tone="inkMuted">{from && to ? `${date(from, 'full')} – ${date(to, 'full')}` : t('select_range')}</Txt>
      <Calendar
        from={from}
        to={to}
        today={today}
        onPick={(day) => {
          if (first && !second) setSecond(day);
          else {
            setFirst(day);
            setSecond(null);
          }
        }}
      />
    </Sheet>
  );
}

export function pickTime(current: Date, onPick: (time: Date) => void): void {
  DateTimePickerAndroid.open({ mode: 'time', value: current, onValueChange: (_event, time) => onPick(time) });
}
