import type { PropsWithChildren } from 'react';
import { View } from 'react-native';

import colors from '@/components/colors.json';
import { Gradient } from '@/components/gradient';

/** A raised panel. It has no blur or shadow, so long screens keep scrolling smoothly on Android. */
export function GlassCard({ children, className = '' }: PropsWithChildren<{ className?: string }>) {
  return (
    <View className={`overflow-hidden rounded-3xl border border-edge p-5 ${className}`}>
      <Gradient colors={colors.panel} />
      {children}
    </View>
  );
}
