import type { PropsWithChildren } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Polygon, Stop } from 'react-native-svg';

import colors from '@/components/colors.json';
import { Gradient } from '@/components/gradient';

/**
 * The slanted blue shape. White text is hard to read on its light part, so these corners leave the left
 * side free. `slantTextWidth` in page.tsx keeps text inside it.
 */
const shapes = { home: '76,0 100,0 100,78 36,78', details: '78,0 100,0 100,44 56,44' };
export type Slant = keyof typeof shapes;

type Props = PropsWithChildren<{
  slant?: Slant;
  /** How far the page is scrolled. The shape moves with it, so a list never passes over the light part. */
  scrolled?: Animated.Value;
}>;

/** Full-screen dark background. */
export function Screen({ slant, scrolled, children }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-night">
      <Gradient colors={colors.page} />
      {slant && (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            scrolled && { transform: [{ translateY: Animated.multiply(scrolled, -1) }] },
          ]}>
          <Svg testID="slant" style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id="slant" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={colors.slant.from} />
                <Stop offset="0.4" stopColor={colors.slant.middle} />
                <Stop offset="0.75" stopColor={colors.slant.to} />
                <Stop offset="1" stopColor={colors.slant.to} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Polygon points={shapes[slant]} fill="url(#slant)" />
          </Svg>
        </Animated.View>
      )}
      {/* Scrolled content stops below the clock and battery. */}
      <View className="flex-1" style={{ paddingTop: insets.top }}>
        {children}
      </View>
    </View>
  );
}
