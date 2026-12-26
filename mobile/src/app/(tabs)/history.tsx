import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';

import { Row } from '@/components/controls';
import { entryLabels } from '@/components/entry-labels';
import { GlassCard } from '@/components/glass-card';
import { useLedger } from '@/components/ledger-provider';
import { PageTitle, usePageStyle } from '@/components/page';
import { Screen } from '@/components/screen';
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
  const [limit, setLimit] = useState(pageSize);
  const { days, more } = listHistory(db, limit);
  return (
    <Screen>
      <FlatList
        data={days}
        keyExtractor={(day) => day.date}
        renderItem={({ item }) => <Day day={item} />}
        contentContainerStyle={usePageStyle(true)}
        ListHeaderComponent={<PageTitle title="History" />}
        ListEmptyComponent={
          <GlassCard>
            <Text className="font-body text-base text-ink">Your entries will appear here.</Text>
          </GlassCard>
        }
        onEndReached={() => more && setLimit(limit + pageSize)}
      />
    </Screen>
  );
}
