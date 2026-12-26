import type { PropsWithChildren, ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Screen } from '@/components/screen';

type Props = PropsWithChildren<{
  title?: string;
  /** Shown opposite the title, such as Cancel. */
  action?: ReactNode;
  /** Leaves room for the floating menu bar. */
  tab?: boolean;
}>;

/** A scrolling screen, usually with a title. */
export function Page({ title, action, tab = false, children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Screen>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          gap: 16,
          paddingHorizontal: 20,
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + (tab ? 112 : 24),
        }}>
        {title && (
          <View className="min-h-[44px] flex-row items-center justify-between gap-4">
            <Text accessibilityRole="header" className="shrink font-body-bold text-2xl text-ink">
              {title}
            </Text>
            {action}
          </View>
        )}
        {children}
      </ScrollView>
    </Screen>
  );
}
