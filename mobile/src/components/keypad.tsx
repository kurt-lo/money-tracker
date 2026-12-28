import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/icon';

const rows = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['.', '0', 'delete']];

export function Keypad({ onPress }: { onPress: (key: string) => void }) {
  return (
    <View className="gap-2">
      {rows.map((row) => (
        <View key={row[0]} className="flex-row gap-2">
          {row.map((key) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={key === '.' ? 'Decimal point' : key === 'delete' ? 'Delete digit' : key}
              onPress={() => onPress(key)}
              className="h-[46px] flex-1 items-center justify-center rounded-2xl border border-edge bg-control active:opacity-60">
              {key === 'delete' ? (
                <Icon name="delete" size={26} />
              ) : (
                <Text maxFontSizeMultiplier={1.5} className="font-body-medium text-2xl text-ink">{key}</Text>
              )}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}
