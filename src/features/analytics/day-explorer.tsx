import { useState } from 'react';
import { View } from 'react-native';
import { FadeIn } from 'react-native-reanimated';

import { Calendar } from '@/components/calendar';
import { LedgerPage } from '@/components/ledger-list';
import { Card, Section } from '@/components/ui/layout';
import { Reveal } from '@/components/ui/reveal';
import { Txt } from '@/components/ui/txt';
import { dailyExpense, listActivity } from '@/database/repositories';
import { useI18n } from '@/hooks/use-i18n';
import { useQuery } from '@/hooks/use-query';
import { space } from '@/theme/tokens';
import type { LocalDate } from '@/types/models';
import { monthRange } from '@/utils/date';

/** A month of spending as a heat map; choosing a day opens its page of the ledger. */
export function DayExplorer({ today }: { today: LocalDate }) {
  const { t, money, relativeDate } = useI18n();
  const [month, setMonth] = useState(today);
  const [day, setDay] = useState(today);
  const range = monthRange(month);
  const values = useQuery(`heat:${range.from}`, (db) => dailyExpense(db, range));
  const items = useQuery(`day:${day}`, (db) => listActivity(db, { from: day, to: day, limit: 200 }));
  const spent = items?.reduce((n, i) => n + (i.kind === 'expense' ? i.amountMinor : 0), 0) ?? 0;
  return (
    <Section title={t('calendar')}>
      <Card style={{ padding: space.md }}>
        <Calendar from={day} today={today} values={values ?? new Map()} onMonthChange={setMonth} onPick={setDay} />
      </Card>
      <View style={{ flexDirection: 'row', marginTop: space.sm }}>
        <Txt variant="body" style={{ flex: 1 }}>{relativeDate(day)}</Txt>
        {spent ? <Txt variant="amount" tabular>{money(spent)}</Txt> : null}
      </View>
      <Reveal key={day} entering={FadeIn.duration(180)}>
        {!items ? null : items.length ? <LedgerPage items={items} /> : <Txt tone="inkMuted">{t('nothing_that_day')}</Txt>}
      </Reveal>
    </Section>
  );
}
