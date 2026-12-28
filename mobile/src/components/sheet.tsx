import type { PropsWithChildren, ReactNode } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import colors from '@/components/colors.json';
import { Gradient } from '@/components/gradient';

type Props = PropsWithChildren<{ open: boolean; onClose: () => void; footer: ReactNode }>;

/** A panel that slides up over the screen. The phone's back button and a tap above it close it. */
export function Sheet({ open, onClose, footer, children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={open}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/60">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
          className="min-h-[80px] flex-1"
        />
        <View className="max-h-[85%] overflow-hidden rounded-t-[32px] border-t border-edge bg-control">
          <Gradient colors={colors.panel} />
          <ScrollView className="shrink grow-0" contentContainerClassName="gap-3 px-5 pb-4 pt-5">
            {children}
          </ScrollView>
          <View className="px-5 pt-2" style={{ paddingBottom: insets.bottom + 16 }}>
            {footer}
          </View>
        </View>
      </View>
    </Modal>
  );
}
