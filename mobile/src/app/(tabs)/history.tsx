import { router } from 'expo-router';
import { useState } from 'react';
import { SectionList, Text, View } from 'react-native';

import colors from '@/components/colors.json';
import { Row, SecondaryButton } from '@/components/controls';
import { entryLabels } from '@/components/entry-labels';
import { GlassCard } from '@/components/glass-card';
import {
  type Filters, HistoryFilters, isFiltered, noFilters, toHistoryFilter,
} from '@/components/history-filters';
import { entryLook, LabelIcon, labelLooks } from '@/components/label-icon';
import { useLedger } from '@/components/ledger-provider';
import { PageTitle, usePageStyle } from '@/components/page';
import { Screen } from '@/components/screen';
import { SpendingSummary } from '@/components/spending-summary';
import { useToday } from '@/components/use-today';
import { dayName } from '@/ledger/dates';
import { displayPesos } from '@/ledger/money';
import { type HistoryEntry, listCategories, listHistory } from '@/ledger/queries';

const pageSize = 60;
const amountColors: Partial<Record<HistoryEntry['kind'], string>> = {
  income: colors.text.accent, transfer: colors.text.muted,
};

export default function History() {
  const { db } = useLedger();
  useToday();
  const [limit, setLimit] = useState(pageSize);
  const [filters, setFilters] = useState(noFilters);
  const filtered = isFiltered(filters);
  const filter = toHistoryFilter(filters);
  const { days, more } = listHistory(db, limit, filter);
  const lookOf = labelLooks(listCategories(db));
  const change = (next: Filters) => {
    setFilters(next);
    setLimit(pageSize);
  };

  return (
    <Screen>
      <SectionList
        sections={days.map((day) => ({ ...day, data: day.entries }))}
        keyExtractor={(e) => e.id}
        stickySectionHeadersEnabled={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={usePageStyle(true)}
        renderSectionHeader={({ section }) => (
          <View className="flex-row items-center justify-between gap-4 pb-1 pt-5">
            <Text accessibilityRole="header" className="font-body-semibold text-lg text-ink">
              {dayName(section.date)}
            </Text>
            <Text className="font-body text-sm text-muted">{displayPesos(section.spent)} spent</Text>
          </View>
        )}
        renderItem={({ item: e, index }) => (
          <View className={index > 0 ? 'border-t border-line' : ''}>
            <Row
              {...entryLabels(e)}
              icon={<LabelIcon look={entryLook(e, lookOf)} />}
              valueColor={amountColors[e.kind]}
              // A fee is changed through its transfer.
              onPress={() => router.push({ pathname: '/entry', params: { id: e.parentId ?? e.id } })}
            />
          </View>
        )}
        ListHeaderComponent={
          <View className="gap-4">
            <PageTitle title="History" />
            <HistoryFilters filters={filters} onChange={change} />
            {filtered && days.length > 0 && <SpendingSummary filter={filter} />}
          </View>
        }
        ListEmptyComponent={
          <GlassCard className="mt-4 gap-3">
            <Text className="font-body text-base text-ink">
              {filtered ? 'Nothing matched.' : 'Your entries will appear here.'}
            </Text>
            {filtered && <SecondaryButton label="Clear search and filters" onPress={() => change(noFilters())} />}
          </GlassCard>
        }
        onEndReached={() => more && setLimit(limit + pageSize)}
      />
    </Screen>
  );
}
