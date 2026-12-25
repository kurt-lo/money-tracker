import { LinearGradient } from 'expo-linear-gradient';
import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

/** Full-screen soft green and blue background that the glass surfaces sit on. */
export function Screen({ children }: PropsWithChildren) {
  return (
    <View className="flex-1 bg-[#EDF5F2]">
      <LinearGradient
        colors={['#E6F4E4', '#B4EBD5', '#DDF1E6', '#A8DDE8']}
        locations={[0, 0.3, 0.62, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
}
