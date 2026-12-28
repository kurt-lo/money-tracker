import { router, type Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import colors from '@/components/colors.json';
import { Gradient } from '@/components/gradient';
import { Icon, type IconName } from '@/components/icon';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const icons: Record<string, IconName> = { index: 'home', history: 'history', paydays: 'payday' };
const barHeight = 76;
/** How far the Add button rises above the bar. */
const rise = 24;
/** Everything the bar covers, besides the phone's own bar at the bottom. */
export const tabBarSpace = barHeight + rise;

/** The menu bar, with the round Add entry button at its end. */
export function TabBar({ state, descriptors, navigation }: TabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View
      pointerEvents="box-none"
      className="absolute bottom-0 left-0 right-0"
      style={{ paddingTop: rise }}>
      <View
        className="overflow-hidden rounded-t-[30px] border-t border-edge bg-control pl-3 pr-[100px]"
        style={{ height: barHeight + insets.bottom }}>
        <Gradient colors={colors.panel} />
        <View accessibilityRole="tablist" className="flex-row" style={{ height: barHeight }}>
          {state.routes.map((route, i) => {
            const on = state.index === i;
            const label = descriptors[route.key].options.title ?? route.name;
            const press = () => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!on && !event.defaultPrevented) navigation.navigate(route.name, route.params);
            };
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                onPress={press}
                className="flex-1 items-center justify-center gap-0.5">
                <View
                  // Drawn again when it changes. Otherwise Android loses the icon when another tab is chosen.
                  key={on ? 'on' : 'off'}
                  className={`h-10 w-11 items-center justify-center overflow-hidden rounded-xl ${
                    on ? 'border border-button-edge/50' : ''
                  }`}>
                  {on && <Gradient colors={colors.button} />}
                  <Icon name={icons[route.name]} color={on ? colors.text['on-button'] : colors.text.muted} />
                </View>
                <Text
                  maxFontSizeMultiplier={1.3}
                  className={`text-xs ${on ? 'font-body-bold text-ink' : 'font-body-medium text-muted'}`}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add entry"
        onPress={() => router.push('/add')}
        className="absolute right-6 top-0 h-[64px] w-[64px] items-center justify-center overflow-hidden rounded-full active:opacity-80">
        <Gradient colors={colors.add} />
        <Icon name="add" color={colors.text['on-add']} size={30} />
      </Pressable>
    </View>
  );
}
