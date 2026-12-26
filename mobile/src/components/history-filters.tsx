import { useState } from 'react';
import { Text, View } from 'react-native';

import { Choices, Row, SecondaryButton, TextField } from '@/components/controls';
import { GlassCard } from '@/components/glass-card';
import { useLedger } from '@/components/ledger-provider';
import { pickDate } from '@/components/pick-date';
import { type DateRange, type DateText, type PeriodName, periodRange, shortDate } from '@/ledger/dates';
import { type HistoryFilter, listAccounts, listCategories } from '@/ledger/queries';

type Period = PeriodName | 'all' | 'custom';
export type Filters = { period: Period; dates: DateRange; accountId: string; categoryId: string; search: string };

const periods: { value: Period; label: string }[] = [
  { value: 'all', label: 'All dates' },
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'this_week', label: 'This week' },
  { value: 'last_week', label: 'Last week' },
  { value: 'this_month', label: 'This month' },
  { value: 'last_month', label: 'Last month' },
  { value: 'custom', label: 'Choose dates' },
];

/** Always shown. The rest are under Filters. */
const quick: Period[] = ['all', 'today', 'this_week'];

export const noFilters = (): Filters => ({
  period: 'all', dates: periodRange('this_month'), accountId: '', categoryId: '', search: '',
});

export const isFiltered = (f: Filters) =>
  f.period !== 'all' || !!f.accountId || !!f.categoryId || !!f.search.trim();

export function toHistoryFilter({ period, dates, accountId, categoryId, search }: Filters): HistoryFilter {
  const range = period === 'all' ? undefined : period === 'custom' ? dates : periodRange(period);
  return { range, accountId, categoryId, search };
}

type Props = { filters: Filters; onChange: (filters: Filters) => void };

/** Search and the usual periods, with more periods, accounts and labels under Filters. */
export function HistoryFilters({ filters, onChange }: Props) {
  const { db } = useLedger();
  const [open, setOpen] = useState(false);
  const set = (change: Partial<Filters>) => onChange({ ...filters, ...change });
  const { dates } = filters;
  // Moving one end past the other moves both, so the range is never backwards.
  const setFrom = (from: DateText) => set({ dates: { from, to: from > dates.to ? from : dates.to } });
  const setTo = (to: DateText) => set({ dates: { from: to < dates.from ? to : dates.from, to } });

  const nameOf = (list: { id: string; name: string }[], id: string) => list.find((x) => x.id === id)?.name;
  const accounts = listAccounts(db);
  const categories = listCategories(db);
  // Closed, the button still says what is being shown.
  const chosen = [
    periods.find((p) => p.value === filters.period && !quick.includes(p.value))?.label,
    nameOf(accounts, filters.accountId),
    nameOf(categories, filters.categoryId),
  ].filter(Boolean);
  const options = (all: string, list: { id: string; name: string }[]) =>
    [{ value: '', label: all }, ...list.map((x) => ({ value: x.id, label: x.name }))];

  return (
    <View className="gap-3">
      <TextField
        label="Search"
        placeholder="Notes, labels, accounts"
        autoCorrect={false}
        returnKeyType="search"
        value={filters.search}
        onChangeText={(search) => set({ search })}
      />
      <Choices
        options={periods.filter((p) => quick.includes(p.value))}
        selected={filters.period}
        onSelect={(period) => set({ period })}
      />
      <SecondaryButton
        label={open ? 'Hide filters' : chosen.length > 0 ? `Filters: ${chosen.join(', ')}` : 'Filters'}
        onPress={() => setOpen(!open)}
      />
      {open && (
        <GlassCard className="gap-3">
          <Text className="font-body-medium text-base text-ink">More periods</Text>
          <Choices options={periods.filter((p) => !quick.includes(p.value))} selected={filters.period} onSelect={(period) => set({ period })} />
          {filters.period === 'custom' && (
            <View>
              <Row title="From" value={shortDate(dates.from)} onPress={() => pickDate(dates.from, setFrom)} />
              <Row title="To" value={shortDate(dates.to)} onPress={() => pickDate(dates.to, setTo)} />
            </View>
          )}
          <Text className="font-body-medium text-base text-ink">Account</Text>
          <Choices
            options={options('All accounts', accounts)}
            selected={filters.accountId}
            onSelect={(accountId) => set({ accountId })}
          />
          <Text className="font-body-medium text-base text-ink">Expense label</Text>
          <Choices
            options={options('All expense labels', categories)}
            selected={filters.categoryId}
            onSelect={(categoryId) => set({ categoryId })}
          />
        </GlassCard>
      )}
    </View>
  );
}
