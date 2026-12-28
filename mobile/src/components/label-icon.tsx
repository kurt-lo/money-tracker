import { Text, View } from 'react-native';

import colors from '@/components/colors.json';
import { Icon, type IconName } from '@/components/icon';
import type { Category, HistoryEntry } from '@/ledger/queries';

export type LabelLook = { color: string; icon?: IconName; letter?: string };

const defaults: Record<string, LabelLook> = {
  Bills: { color: colors.labels.Bills, icon: 'bills' },
  Food: { color: colors.labels.Food, icon: 'food' },
  Other: { color: colors.labels.Other, icon: 'other' },
  Fare: { color: colors.labels.Fare, icon: 'fare' },
};
const firstLetter = (name: string) => [...name.trim()][0]?.toUpperCase() ?? '?';

/** The color and icon of each expense label. Names are always shown too, so neither stands alone. */
export function labelLooks(categories: Category[]): (id: string) => LabelLook {
  const own = categories.filter((c) => !c.isDefault);
  const looks = new Map(categories.map((c) => [
    c.id,
    c.isDefault
      ? defaults[c.name]
      : { color: colors.ownLabels[own.indexOf(c) % colors.ownLabels.length], letter: firstLetter(c.name) },
  ]));
  return (id) => looks.get(id) ?? defaults.Other;
}

/** Built-in income labels share an icon. The owner's own show their first letter. */
export const incomeLook = (own: boolean, name: string): LabelLook =>
  own ? { color: colors.text.accent, letter: firstLetter(name) } : { color: colors.text.accent, icon: 'income' };

export function entryLook(e: HistoryEntry, lookOf: (id: string) => LabelLook): LabelLook {
  switch (e.kind) {
    case 'expense': return lookOf(e.categoryId!);
    case 'income': return { color: colors.text.accent, icon: 'income' };
    case 'transfer': return { color: colors.text.muted, icon: 'transfer' };
    default: return { color: colors.text.muted, icon: 'credit_card' };
  }
}

/** The icon or letter alone. Screen readers skip it, because the name is beside it. */
export function LabelMark({ look, size = 22, color = look.color }: { look: LabelLook; size?: number; color?: string }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {look.icon ? (
        <Icon name={look.icon} color={color} size={size} />
      ) : (
        <Text allowFontScaling={false} className="font-body-bold text-xl" style={{ color }}>
          {look.letter}
        </Text>
      )}
    </View>
  );
}

/** The mark on a small square, at the start of a row. */
export function LabelIcon({ look }: { look: LabelLook }) {
  return (
    <View
      className="h-[42px] w-[42px] items-center justify-center rounded-xl"
      style={{ backgroundColor: `${look.color}1A` }}>
      <LabelMark look={look} />
    </View>
  );
}
