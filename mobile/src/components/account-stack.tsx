import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { accountBalance, accountKindLabel } from '@/components/account-kinds';
import { entryLabels } from '@/components/entry-labels';
import { useLedger } from '@/components/ledger-provider';
import { dayName } from '@/ledger/dates';
import { type Account, listHistory } from '@/ledger/queries';

// From the front card to the back.
const looks = [
  { background: '#0B6B54', text: 'text-white' },
  { background: '#2A7A66', text: 'text-white' },
  { background: '#BDE5D4', text: 'text-ink' },
];
const visible = 4;

/** Accounts as overlapping cards. Tapping one brings it to the front, and tapping the front one opens it. */
export function AccountStack({ accounts }: { accounts: Account[] }) {
  const { db } = useLedger();
  const scroll = useRef<ScrollView>(null);
  const [frontId, setFrontId] = useState<string | null>(null);
  // Larger text needs more of each card showing.
  const step = Math.round(64 * Math.max(1, useWindowDimensions().fontScale));
  const frontHeight = step * 2;

  const front = accounts.find((a) => a.id === frontId) ?? accounts[0];
  const cards = [...accounts.filter((a) => a !== front).reverse(), front];
  // A transfer says more than its fee.
  const latest = listHistory(db, 1, { accountId: front.id }).days[0]?.entries.find((e) => !e.parentId);
  const labels = latest && entryLabels(latest);

  return (
    <ScrollView
      ref={scroll}
      nestedScrollEnabled
      scrollEnabled={cards.length > visible}
      style={{ maxHeight: step * (visible - 1) + frontHeight }}
      contentContainerStyle={{ height: step * (cards.length - 1) + frontHeight }}
      // Starts at the front card, which is at the bottom.
      onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}>
      {cards.map((a, i) => {
        const depth = cards.length - 1 - i;
        const look = looks[Math.min(depth, looks.length - 1)];
        return (
          <Pressable
            key={a.id}
            accessibilityRole="button"
            accessibilityHint={depth === 0 ? 'Opens this account' : 'Brings this account to the front'}
            onPress={() => {
              if (depth === 0) return router.push({ pathname: '/account', params: { id: a.id } });
              setFrontId(a.id);
              scroll.current?.scrollToEnd();
            }}
            style={{
              position: 'absolute',
              top: i * step,
              left: Math.min(depth, visible - 1) * 8,
              right: Math.min(depth, visible - 1) * 8,
              // Reaches under the next card, so its rounded corners show this one.
              height: depth === 0 ? frontHeight : step + 32,
              backgroundColor: look.background,
            }}
            className="rounded-3xl border border-white/40 px-5 pt-3">
            <View className="flex-row justify-between gap-4">
              <View className="shrink">
                <Text numberOfLines={1} className={`font-body-semibold text-lg leading-6 ${look.text}`}>
                  {a.name}
                </Text>
                <Text numberOfLines={1} className={`font-body text-sm leading-5 ${look.text}`}>
                  {accountKindLabel(a.kind)}
                </Text>
              </View>
              <Text className={`font-body-bold text-xl leading-6 ${look.text}`}>{accountBalance(a)}</Text>
            </View>
            {depth === 0 && latest && (
              <Text numberOfLines={1} className="absolute bottom-4 left-5 right-5 font-body text-sm text-white">
                {`${dayName(latest.date)}: ${labels!.title}, ${labels!.value}`}
              </Text>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
