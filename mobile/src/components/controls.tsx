import { Pressable, Text, TextInput, type TextInputProps, View } from 'react-native';

type ButtonProps = { label: string; onPress: () => void };

/** The main action on a screen. */
export function PrimaryButton({ label, onPress }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-[56px] items-center justify-center rounded-full bg-accent px-6 active:opacity-80">
      <Text className="font-body-semibold text-lg text-white">{label}</Text>
    </Pressable>
  );
}

export function SecondaryButton({ label, onPress }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-[48px] items-center justify-center rounded-full border border-glass-edge bg-glass px-6 active:opacity-70">
      <Text className="font-body-medium text-base text-ink">{label}</Text>
    </Pressable>
  );
}

/** Plain text that can be pressed, such as Cancel. */
export function TextButton({ label, onPress }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60">
      <Text className="font-body-medium text-base text-ink">{label}</Text>
    </Pressable>
  );
}

type ChoicesProps<T extends string> = {
  options: { value: T; label: string }[];
  selected: T | null;
  onSelect: (value: T) => void;
  /** An extra pill at the end that does something else, such as Add. */
  action?: ButtonProps;
};

/** A row of pills where one is selected. */
export function Choices<T extends string>({ options, selected, onSelect, action }: ChoicesProps<T>) {
  return (
    <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
      {options.map(({ value, label }) => {
        const on = value === selected;
        return (
          <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => onSelect(value)}
            className={`min-h-[44px] justify-center rounded-full border px-5 ${
              on ? 'border-accent bg-accent' : 'border-glass-edge bg-glass'
            }`}>
            <Text className={`font-body-medium text-base ${on ? 'text-white' : 'text-ink'}`}>{label}</Text>
          </Pressable>
        );
      })}
      {action && (
        <Pressable
          accessibilityRole="button"
          onPress={action.onPress}
          className="min-h-[44px] justify-center rounded-full border border-dashed border-accent px-5 active:opacity-60">
          <Text className="font-body-medium text-base text-accent">{action.label}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function TextField({ label, ...input }: TextInputProps & { label: string }) {
  return (
    <View className="gap-2">
      <Text className="font-body-medium text-base text-ink">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#3F5C55"
        className="min-h-[52px] rounded-2xl border border-glass-edge bg-glass px-4 font-body text-lg text-ink"
        {...input}
      />
    </View>
  );
}

/** Explains why something was not saved. */
export function Problem({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <Text accessibilityRole="alert" className="font-body-medium text-base text-danger">
      {message}
    </Text>
  );
}

type RowProps = { title: string; detail?: string; value?: string; onPress?: () => void };

/** One line in a card, with an optional amount on the right. */
export function Row({ title, detail, value, onPress }: RowProps) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessible
      disabled={!onPress}
      onPress={onPress}
      className="min-h-[52px] flex-row items-center justify-between gap-4 active:opacity-60">
      <View className="shrink">
        <Text className="font-body-medium text-base text-ink">{title}</Text>
        {detail && <Text className="font-body text-sm text-muted">{detail}</Text>}
      </View>
      {value && <Text className="font-body-semibold text-lg text-ink">{value}</Text>}
    </Pressable>
  );
}
