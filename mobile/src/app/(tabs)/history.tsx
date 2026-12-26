import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';

import { Row, SecondaryButton } from '@/components/controls';
import { entryLabels } from '@/components/entry-labels';
import { GlassCard } from '@/components/glass-card';
import {
  type Filters, HistoryFilters, isFiltered, noFilters, toHistoryFilter,
} from '@/components/history-filters';
import { useLedger } from '@/components/ledger-provider';
import { PageTitle, usePageStyle } from '@/components/page';
import { Screen } from '@/components/screen';
import { SpendingSummary } from '@/components/spending-summary';
import { useToday } from '@/components/use-today';
import { dayName } from '@/ledger/dates';
import { displayPesos } from '@/ledger/money';
import { type HistoryDay, listHistory } from '@/ledger/queries';

const pageSize = 60;

function Day({ day }: { day: HistoryDay }) {
  return (
    <GlassCard>
      <View className="flex-row items-center justify-between pb-1">
        <Text accessibilityRole="header" className="font-body-semibold text-lg text-ink">
          {dayName(day.date)}
        </Text>
        <Text className="font-body text-base text-muted">{displayPesos(day.spent)} spent</Text>
      </View>
      {day.entries.map((e) => (
        // A fee is changed through its transfer.
        <Row
          key={e.id}
          {...entryLabels(e)}
          onPress={() => router.push({ pathname: '/entry', params: { id: e.parentId ?? e.id } })}
        />
      ))}
    </GlassCard>
  );
}

export default function History() {
  const { db } = useLedger();
  useToday();
  const [limit, setLimit] = useState(pageSize);
  const [filters, setFilters] = useState(noFilters);
  const filtered = isFiltered(filters);
  const filter = toHistoryFilter(filters);
  const { days, more } = listHistory(db, limit, filter);
  const change = (next: Filters) => {
    setFilters(next);
    setLimit(pageSize);
  };

  return (
    <Screen>
      <FlatList
        data={days}
        keyExtractor={(day) => day.date}
        renderItem={({ item }) => <Day day={item} />}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={usePageStyle(true)}
        ListHeaderComponent={
          <View className="gap-4">
            <PageTitle title="History" />
            <HistoryFilters filters={filters} onChange={change} />
            {filtered && days.length > 0 && <SpendingSummary filter={filter} />}
          </View>
        }
        ListEmptyComponent={
          filtered ? (
            <GlassCard className="gap-3">
              <Text className="font-body text-base text-ink">Nothing matched.</Text>
              <SecondaryButton label="Clear search and filters" onPress={() => change(noFilters())} />
            </GlassCard>
          ) : (
            <GlassCard>
              <Text className="font-body text-base text-ink">Your entries will appear here.</Text>
            </GlassCard>
          )
        }
        onEndReached={() => more && setLimit(limit + pageSize)}
      />
    </Screen>
  );
}
