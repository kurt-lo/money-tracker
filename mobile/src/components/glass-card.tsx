import type { PropsWithChildren } from 'react';
import { View } from 'react-native';

/** Translucent card without blur, so long screens keep scrolling smoothly on Android. */
export function GlassCard({ children, className = '' }: PropsWithChildren<{ className?: string }>) {
  return (
    <View className={`rounded-3xl border border-glass-edge bg-glass p-5 ${className}`}>
      {children}
    </View>
  );
}
