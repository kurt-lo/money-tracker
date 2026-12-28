import { router } from 'expo-router';
import { type PropsWithChildren, type ReactNode, useState } from 'react';
import { Animated, KeyboardAvoidingView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/controls';
import { Screen, type Slant } from '@/components/screen';
import { tabBarSpace } from '@/components/tab-bar';

/** How wide text can be before it reaches the slanted shape, as a part of the space inside a page. */
export const slantTextWidth = '56%';

type TitleProps = {
  title: string;
  /** Leaves the screen. Cancel is for forms, where something typed is lost. */
  back?: 'Back' | 'Cancel';
  /** A button opposite the title. */
  action?: ReactNode;
  /** Keeps the title off the slanted shape. */
  narrow?: boolean;
};

type Props = PropsWithChildren<Partial<TitleProps> & {
  /** Leaves room for the menu bar. */
  tab?: boolean;
  slant?: Slant;
  /** Stays at the bottom while the rest scrolls, above the keyboard. */
  footer?: ReactNode;
}>;

/** Space around the content of a screen, clear of the menu bar. `Screen` keeps it clear of the status bar. */
export function usePageStyle(tab: boolean) {
  const insets = useSafeAreaInsets();
  return {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: insets.bottom + (tab ? tabBarSpace + 16 : 24),
  };
}

export function PageTitle({ title, back, action, narrow }: TitleProps) {
  if (!back) {
    return (
      <View className="min-h-[46px] flex-row items-center justify-between gap-4">
        <Text accessibilityRole="header" className="shrink font-body-bold text-3xl text-ink">
          {title}
        </Text>
        {action}
      </View>
    );
  }
  return (
    <View className="min-h-[46px] flex-row items-center gap-3">
      <View className="flex-row items-center gap-3" style={narrow ? { width: slantTextWidth } : { flex: 1 }}>
        <IconButton bright icon={back === 'Back' ? 'back' : 'close'} label={back} onPress={() => router.back()} />
        <Text accessibilityRole="header" className="flex-1 font-body-semibold text-xl text-ink">
          {title}
        </Text>
      </View>
      {narrow && <View className="flex-1" />}
      {action}
    </View>
  );
}

/** A scrolling screen, usually with a title. */
export function Page({ title, back, action, tab = false, slant, footer, children }: Props) {
  const style = usePageStyle(tab);
  const insets = useSafeAreaInsets();
  const [scrolled] = useState(() => new Animated.Value(0));
  return (
    <Screen slant={slant} scrolled={scrolled}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <Animated.ScrollView
          style={{ flex: 1 }}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrolled } } }], { useNativeDriver: true })}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ ...style, gap: 16, ...(footer ? { paddingBottom: 16 } : null) }}>
          {title && <PageTitle title={title} back={back} action={action} narrow={slant === 'details'} />}
          {children}
        </Animated.ScrollView>
        {footer && (
          <View className="gap-2 px-5 pt-2" style={{ paddingBottom: insets.bottom + 12 }}>
            {footer}
          </View>
        )}
      </KeyboardAvoidingView>
    </Screen>
  );
}
