import type { Category } from '@/ledger/queries';

const defaults: Record<string, string> = { Bills: '#0B6B54', Food: '#E58A2B', Other: '#3A85B8', Fare: '#7DB94A' };
const others = ['#8A5FB5', '#C9506B', '#B8961F', '#2F9C95', '#6B6FC4', '#A3623A'];

/** A color for each category. Names are always shown beside them, so color never stands alone. */
export function categoryColors(categories: Category[]): (id: string) => string {
  const own = categories.filter((c) => !c.isDefault);
  const colors = new Map(categories.map((c) => [
    c.id, c.isDefault ? defaults[c.name] : others[own.indexOf(c) % others.length],
  ]));
  return (id) => colors.get(id) ?? others[0];
}
