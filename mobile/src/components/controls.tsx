import { Children, type PropsWithChildren, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, TextInput, type TextInputProps, View } from 'react-native';

import colors from '@/components/colors.json';
import { Gradient } from '@/components/gradient';
import { Icon, type IconName } from '@/components/icon';
import { type LabelLook, LabelMark } from '@/components/label-icon';

type ButtonProps = { label: string; onPress: () => void };

/** The main action on a screen. */
export function PrimaryButton({ label, onPress }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-[56px] items-center justify-center overflow-hidden rounded-2xl border border-button-edge/50 px-6 active:opacity-80">
      <Gradient across colors={colors.button} />
      <Text className="py-2 text-center font-body-semibold text-lg text-on-button">{label}</Text>
    </Pressable>
  );
}

export function SecondaryButton({ label, onPress }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-[50px] items-center justify-center rounded-2xl border border-edge bg-control px-6 active:opacity-70">
      <Text className="py-2 text-center font-body-medium text-base text-ink">{label}</Text>
    </Pressable>
  );
}

/** Plain text that can be pressed. `name` is read aloud when the text alone is not clear, such as "Add". */
export function TextButton({ label, name, onPress }: ButtonProps & { name?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      onPress={onPress}
      className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60">
      <Text className="text-center font-body-medium text-base text-accent">{label}</Text>
    </Pressable>
  );
}

type IconButtonProps = ButtonProps & {
  icon: IconName;
  /** Bright, for going back or sending. Others are dark. */
  bright?: boolean;
  /** A dot that shows something is switched on. */
  dot?: boolean;
};

/** A square button with only an icon. The label is read aloud. */
export function IconButton({ icon, label, onPress, bright = false, dot = false }: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={`h-[46px] w-[46px] items-center justify-center overflow-hidden rounded-2xl active:opacity-70 ${
        bright ? 'border border-button-edge/50' : 'border border-edge bg-control'
      }`}>
      {bright && <Gradient colors={colors.button} />}
      <Icon name={icon} />
      {dot && <View className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-accent" />}
    </Pressable>
  );
}

/** One line that scrolls sideways, up to the edges of the screen. */
export function OneLine({ children }: PropsWithChildren) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      className="-mx-5 grow-0"
      contentContainerClassName="px-5">
      {children}
    </ScrollView>
  );
}

type Option<T extends string> = { value: T; label: string };
type ChoicesProps<T extends string> = {
  options: Option<T>[];
  selected: T | null;
  onSelect: (value: T) => void;
  /** One line that scrolls sideways, instead of wrapping. */
  oneLine?: boolean;
  /** Shown before the choices, such as filters that can be removed. */
  children?: ReactNode;
};

const chip = 'min-h-[44px] justify-center overflow-hidden rounded-2xl border px-4 py-1.5';

/** Buttons where one is selected. */
export function Choices<T extends string>({ options, selected, onSelect, oneLine, children }: ChoicesProps<T>) {
  const list = (
    <View accessibilityRole="radiogroup" className={`flex-row gap-2 ${oneLine ? '' : 'flex-wrap'}`}>
      {children}
      {options.map(({ value, label }) => {
        const on = value === selected;
        return (
          <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => onSelect(value)}
            className={`${chip} pr-3 ${on ? 'border-button-edge/50' : 'border-edge bg-control'}`}>
            {on && <Gradient colors={colors.button} />}
            {/* With larger text, Android can make the box a hair too narrow and hide the last word. The space
                at the end gives it room. */}
            <Text className={`font-body-medium text-base ${on ? 'text-on-button' : 'text-ink'}`}>{`${label} `}</Text>
          </Pressable>
        );
      })}
    </View>
  );
  return oneLine ? <OneLine>{list}</OneLine> : list;
}

/** An active filter. Pressing it removes the filter. */
export function RemovableChip({ label, onPress }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Remove filter ${label}`}
      onPress={onPress}
      className={`${chip} flex-row items-center gap-2 border-accent bg-well active:opacity-70`}>
      <Text className="font-body-medium text-base text-accent">{label}</Text>
      <Icon name="close" color={colors.text.accent} size={16} />
    </Pressable>
  );
}

/** Two or three views of the same screen, side by side. */
export function Segments<T extends string>({ options, selected, onSelect }: ChoicesProps<T>) {
  return (
    <View accessibilityRole="radiogroup" className="flex-row rounded-2xl border border-line bg-well p-1">
      {options.map(({ value, label }) => {
        const on = value === selected;
        return (
          <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => onSelect(value)}
            className="min-h-[44px] flex-1 items-center justify-center overflow-hidden rounded-xl px-1">
            {on && <Gradient colors={colors.button} />}
            <Text
              className={`text-center text-base ${
                on ? 'font-body-semibold text-on-button' : 'font-body-medium text-muted'
              }`}>
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

type LabelTileProps = ButtonProps & { look: LabelLook; selected?: boolean; narrow?: boolean };

/** A label as an icon with its name below. With `selected` it is a choice, otherwise a button. */
export function LabelTile({ label, look, selected, narrow = false, onPress }: LabelTileProps) {
  const choice = selected !== undefined;
  return (
    <Pressable
      accessibilityRole={choice ? 'radio' : 'button'}
      accessibilityState={choice ? { checked: selected } : undefined}
      accessibilityLabel={label}
      onPress={onPress}
      className={`${narrow ? 'w-[72px]' : 'w-1/5'} items-center gap-1 active:opacity-70`}>
      <View
        // Drawn again when it changes, as in the menu bar.
        key={selected ? 'on' : 'off'}
        className={`h-[56px] w-[56px] items-center justify-center overflow-hidden rounded-2xl border ${
          selected ? 'border-button-edge/50' : 'border-edge bg-control'
        }`}>
        {selected && <Gradient colors={colors.button} />}
        <LabelMark look={look} size={25} color={selected ? colors.text['on-button'] : look.color} />
      </View>
      <Text
        numberOfLines={2}
        // Larger than this, one long word no longer fits under the icon.
        maxFontSizeMultiplier={1.15}
        className={`text-center text-[13px] leading-[18px] text-ink ${
          selected ? 'font-body-bold' : 'font-body-medium'
        }`}>
        {label}
      </Text>
    </Pressable>
  );
}

type TextFieldProps = TextInputProps & {
  label: string;
  /** Shown inside the field, instead of the label above it. The label is still read aloud. */
  icon?: IconName;
};

export function TextField({ label, icon, ...input }: TextFieldProps) {
  return (
    <View className="gap-2">
      {!icon && <Text className="font-body-medium text-base text-ink">{label}</Text>}
      <View className="min-h-[52px] flex-row items-center gap-3 rounded-2xl border border-edge bg-well px-4">
        {icon && <Icon name={icon} color={colors.text.muted} size={20} />}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.text.muted}
          selectionColor={colors.text.accent}
          className="min-h-[50px] flex-1 font-body text-lg text-ink"
          {...input}
        />
      </View>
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

/** Lines between rows. */
export function Rows({ children }: PropsWithChildren) {
  return Children.toArray(children).map((child, index) => (
    <View key={index} className={index > 0 ? 'border-t border-line' : ''}>
      {child}
    </View>
  ));
}

type RowProps = {
  title: string;
  detail?: string;
  value?: string;
  valueColor?: string;
  icon?: ReactNode;
  /** Shows that pressing opens another screen. Lists of entries leave it out to stay calm. */
  arrow?: boolean;
  onPress?: () => void;
};

/** One line in a list, with an optional icon on the left and amount on the right. */
export function Row({ title, detail, value, valueColor, icon, arrow, onPress }: RowProps) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessible
      // Said in full, so the letter of an own label is not read as part of its name.
      accessibilityLabel={[title, detail, value].filter(Boolean).join(', ')}
      disabled={!onPress}
      onPress={onPress}
      className="min-h-[52px] flex-row items-center gap-3 py-2 active:opacity-60">
      {icon}
      <View className="flex-1">
        <Text className="font-body-medium text-base text-ink">{title}</Text>
        {detail && <Text className="font-body text-sm text-muted">{detail}</Text>}
      </View>
      {value && (
        <Text className="font-body-semibold text-lg text-ink" style={valueColor ? { color: valueColor } : undefined}>
          {value}
        </Text>
      )}
      {arrow && <Icon name="next" color={colors.text.muted} size={18} />}
    </Pressable>
  );
}

/** A small dark square for an icon that is not a label. */
export function IconTile({ name }: { name: IconName }) {
  return (
    <View className="h-[42px] w-[42px] items-center justify-center rounded-xl border border-edge bg-control">
      <Icon name={name} color={colors.text.accent} />
    </View>
  );
}

/** The name of a part of a screen, with an optional button beside it. */
export function Heading({ text, children }: PropsWithChildren<{ text: string }>) {
  return (
    <View className="flex-row items-center justify-between gap-4">
      <Text accessibilityRole="header" className="shrink font-body-semibold text-lg text-ink">
        {text}
      </Text>
      {children}
    </View>
  );
}
