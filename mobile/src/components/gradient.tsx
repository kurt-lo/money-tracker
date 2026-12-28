import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';

type Props = { colors: { from: string; to: string }; across?: boolean };

/** Fills the view it is in. That view needs overflow-hidden if its corners are round. */
export function Gradient({ colors: { from, to }, across = false }: Props) {
  return (
    <LinearGradient
      colors={[from, to]}
      start={{ x: 0, y: 0 }}
      end={{ x: across ? 1 : 0.3, y: 1 }}
      style={StyleSheet.absoluteFill}
    />
  );
}
