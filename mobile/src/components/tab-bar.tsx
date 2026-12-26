import { router, type Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const icons: Record<string, string> = {
  index: 'M4 10.5 12 4l8 6.5V20h-5.5v-6h-5v6H4Z',
  history: 'M4 6h16M4 12h16M4 18h10',
  paydays: 'M3 6h18v12H3ZM3 10.5h18',
};

function Icon({ path, color, size = 24 }: { path: string; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={path} stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}

/** Floating menu bar with the round Add entry button beside it. */
export function TabBar({ state, descriptors, navigation }: TabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View
      pointerEvents="box-none"
      style={{ bottom: insets.bottom + 12 }}
      className="absolute left-4 right-4 flex-row items-center gap-3">
      <View accessibilityRole="tablist" className="h-[68px] flex-1 flex-row rounded-full border border-glass-edge bg-bar px-2">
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
              className="flex-1 items-center justify-center gap-1">
              <Icon path={icons[route.name]} color={on ? '#0B6B54' : '#3F5C55'} />
              <Text className={`text-xs ${on ? 'font-body-bold text-accent' : 'font-body-medium text-muted'}`}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add entry"
        onPress={() => router.push('/add')}
        className="h-[68px] w-[68px] items-center justify-center rounded-full bg-accent active:opacity-80">
        <Icon path="M12 5v14M5 12h14" color="#FFFFFF" size={30} />
      </Pressable>
    </View>
  );
}
