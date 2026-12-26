import type { Tag } from './entries';

export type Source = { id: string; date: string; createdAt: string; left: number };

/**
 * The tags to suggest for an expense: the selected income first, then the oldest ones with
 * money left. Whatever they cannot cover is untagged.
 */
export function proposeTags(
  sources: Source[],
  amount: number,
  selectedId: string | null = null,
): { tags: Tag[]; untagged: number } {
  const order = (s: Source) => `${s.id === selectedId ? 0 : 1} ${s.date} ${s.createdAt} ${s.id}`;
  const sorted = [...sources].sort((a, b) => (order(a) < order(b) ? -1 : 1));
  const tags: Tag[] = [];
  let untagged = amount;
  for (const source of sorted) {
    const used = Math.min(source.left, untagged);
    if (used <= 0) continue;
    tags.push({ incomeId: source.id, amount: used });
    untagged -= used;
  }
  return { tags, untagged };
}

/** Which income the owner chose: the suggested one, a specific one, or none. */
export type SourceChoice = { kind: 'suggested' } | { kind: 'income'; id: string } | { kind: 'none' };

export function tagsFor(sources: Source[], amount: number, choice: SourceChoice) {
  if (choice.kind === 'none') return { tags: [], untagged: amount };
  return proposeTags(sources, amount, choice.kind === 'income' ? choice.id : null);
}
