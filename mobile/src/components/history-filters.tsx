import { useState } from 'react';
import { Text, View } from 'react-native';

import {
  Choices, Heading, IconButton, PrimaryButton, RemovableChip, Row, TextButton, TextField,
} from '@/components/controls';
import { useLedger } from '@/components/ledger-provider';
import { pickDate } from '@/components/pick-date';
import { Sheet } from '@/components/sheet';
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

/** Always shown above the list. All of them are in the panel. */
const quick: Period[] = ['all', 'today', 'this_week', 'this_month'];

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

/** Search and the usual periods, with every period, account and label in a panel. */
export function HistoryFilters({ filters, onChange }: Props) {
  const { db } = useLedger();
  const [open, setOpen] = useState(false);
  const set = (change: Partial<Filters>) => onChange({ ...filters, ...change });
  const { dates } = filters;
  // Moving one end past the other moves both, so the range is never backwards.
  const setFrom = (from: DateText) => set({ dates: { from, to: from > dates.to ? from : dates.to } });
  const setTo = (to: DateText) => set({ dates: { from: to < dates.from ? to : dates.from, to } });

  const accounts = listAccounts(db);
  const categories = listCategories(db);
  const nameOf = (list: { id: string; name: string }[], id: string) => list.find((x) => x.id === id)?.name;
  const options = (all: string, list: { id: string; name: string }[]) =>
    [{ value: '', label: all }, ...list.map((x) => ({ value: x.id, label: x.name }))];

  const period = periods.find((p) => p.value === filters.period)!.label;
  // Filters that are not among the periods above the list.
  const others: { label: string; remove: Partial<Filters> }[] = [
    { label: quick.includes(filters.period) ? undefined : period, remove: { period: 'all' as const } },
    { label: nameOf(accounts, filters.accountId), remove: { accountId: '' } },
    { label: nameOf(categories, filters.categoryId), remove: { categoryId: '' } },
  ].flatMap(({ label, remove }) => (label ? [{ label, remove }] : []));
  const active = [
    ...(filters.period !== 'all' && quick.includes(filters.period) ? [period] : []),
    ...others.map((o) => o.label),
  ];

  return (
    <View className="gap-3">
      <View className="flex-row items-center gap-3">
        <View className="flex-1">
          <TextField
            label="Search"
            icon="search"
            placeholder="Notes, labels, accounts"
            autoCorrect={false}
            returnKeyType="search"
            value={filters.search}
            onChangeText={(search) => set({ search })}
          />
        </View>
        <IconButton
          icon="filters"
          label={active.length > 0 ? `Filters: ${active.join(', ')}` : 'Filters'}
          dot={active.length > 0}
          onPress={() => setOpen(true)}
        />
      </View>
      <Choices
        oneLine
        options={periods.filter((p) => quick.includes(p.value))}
        selected={filters.period}
        onSelect={(value) => set({ period: value })}>
        {others.map(({ label, remove }, index) => (
          // An account and a label can have the same name.
          <RemovableChip key={index} label={label} onPress={() => set(remove)} />
        ))}
      </Choices>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        footer={<PrimaryButton label="Show entries" onPress={() => setOpen(false)} />}>
        <View className="flex-row items-center justify-between">
          <Text accessibilityRole="header" className="font-body-bold text-2xl text-ink">
            Filters
          </Text>
          <TextButton label="Clear" onPress={() => onChange({ ...noFilters(), search: filters.search })} />
        </View>
        <Heading text="Dates" />
        <Choices options={periods} selected={filters.period} onSelect={(value) => set({ period: value })} />
        {filters.period === 'custom' && (
          <View>
            <Row arrow title="From" value={shortDate(dates.from)} onPress={() => pickDate(dates.from, setFrom)} />
            <Row arrow title="To" value={shortDate(dates.to)} onPress={() => pickDate(dates.to, setTo)} />
          </View>
        )}
        <Heading text="Account" />
        <Choices
          options={options('All accounts', accounts)}
          selected={filters.accountId}
          onSelect={(accountId) => set({ accountId })}
        />
        <Heading text="Expense label" />
        <Choices
          options={options('All expense labels', categories)}
          selected={filters.categoryId}
          onSelect={(categoryId) => set({ categoryId })}
        />
      </Sheet>
    </View>
  );
}
