import { Pressable, Text, View } from 'react-native';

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
              className="h-[50px] flex-1 items-center justify-center rounded-full border border-glass-edge bg-glass active:opacity-60">
              <Text className={`font-body-medium text-ink ${key === 'delete' ? 'text-base' : 'text-2xl'}`}>
                {key === 'delete' ? 'Delete' : key}
              </Text>
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}
