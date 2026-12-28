import { randomUUID } from 'expo-crypto';
import { router } from 'expo-router';
import { type PropsWithChildren, useRef, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';

import colors from '@/components/colors.json';
import { Choices, IconButton, PrimaryButton, Problem, Rows, Segments, TextField } from '@/components/controls';
import { incomeTypes, sourceLabel } from '@/components/entry-labels';
import { GlassCard } from '@/components/glass-card';
import { Icon, type IconName } from '@/components/icon';
import { Keypad } from '@/components/keypad';
import { LabelChoices } from '@/components/label-choices';
import { incomeLook, labelLooks } from '@/components/label-icon';
import { useLedger } from '@/components/ledger-provider';
import { Page } from '@/components/page';
import { pickDate } from '@/components/pick-date';
import { dayName, today } from '@/ledger/dates';
import {
  createEntry, deleteEntry, type EntryInput, type StartingInput, type Tag, updateEntry,
} from '@/ledger/entries';
import { displayPesos, displayTyped, parsePesos, pressKey, typedPesos } from '@/ledger/money';
import { lastUsedAccountId, listAccounts, listCategories, listIncomeLabels, listSources } from '@/ledger/queries';
import { type SourceChoice, tagsFor } from '@/ledger/tagging';

type Kind = EntryInput['kind'];
type Field = 'account' | 'to' | 'source' | 'note' | null;

const kinds: { value: Kind; label: string }[] = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
  { value: 'transfer', label: 'Transfer' },
];
const badAmount = 'Enter an amount such as 1,500 or 99.50.';

type DetailProps = PropsWithChildren<{
  icon: IconName;
  label: string;
  value: string;
  notes?: string[];
  open?: boolean;
  onPress: () => void;
}>;

/** A line such as "Paid with, Cash" that opens its choices underneath. */
function Detail({ icon, label, value, notes = [], open, onPress, children }: DetailProps) {
  return (
    <View className="gap-2">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={onPress}
        className="min-h-[48px] flex-row items-center gap-3 active:opacity-60">
        <Icon name={icon} color={colors.text.muted} size={20} />
        <Text className="font-body text-base text-muted">{label}</Text>
        <View className="flex-1 items-end">
          <Text className="text-right font-body-semibold text-base text-ink">{value}</Text>
          {notes.map((note) => (
            <Text key={note} className="text-right font-body text-sm text-muted">
              {note}
            </Text>
          ))}
        </View>
        <Icon name="next" color={colors.text.muted} size={18} />
      </Pressable>
      {open && <View className="pb-3">{children}</View>}
    </View>
  );
}

/** The first tag stands for the owner's choice when the amount of an old expense changes. */
const oldChoice = (tags?: Tag[]): SourceChoice =>
  tags?.length ? { kind: 'income', id: tags[0].incomeId } : { kind: 'none' };

/** Adds an entry, or changes the one given. */
export function EntryForm({ entry }: { entry?: EntryInput | StartingInput }) {
  const { db, save } = useLedger();
  const old = entry && entry.kind !== 'starting' ? entry : undefined;
  const oldFee = old?.kind === 'transfer' ? old.fee : undefined;
  // The part that comes from an income: the expense itself, or the fee of a transfer.
  const oldTagged = old?.kind === 'expense' ? old : oldFee;

  // Made once, so pressing Save twice cannot add two entries.
  const [ids] = useState(() => ({ entry: entry?.id ?? randomUUID(), fee: oldFee?.id ?? randomUUID() }));
  const [kind, setKind] = useState<Kind>(old?.kind ?? 'expense');
  const [typed, setTyped] = useState(entry ? typedPesos(entry.amount) : '');
  const [date, setDate] = useState(entry?.date ?? today());
  const [note, setNote] = useState(entry?.note ?? '');
  const [accountId, setAccountId] = useState(() => old?.accountId ?? lastUsedAccountId(db));
  const [toId, setToId] = useState(old?.kind === 'transfer' ? old.toAccountId : null);
  const [categoryId, setCategoryId] = useState(old?.kind === 'expense' ? old.categoryId : null);
  // A built-in type, or the ID of an own label.
  const [incomeLabelId, setIncomeLabelId] = useState<string>(
    old?.kind === 'income' ? (old.labelId ?? old.incomeType) : 'salary');
  const [fee, setFee] = useState(oldFee ? typedPesos(oldFee.amount) : '');
  const [choice, setChoice] = useState<SourceChoice>(oldTagged ? oldChoice(oldTagged.tags) : { kind: 'suggested' });
  const [choiceChanged, setChoiceChanged] = useState(false);
  const [open, setOpen] = useState<Field>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const starting = entry?.kind === 'starting';
  const allAccounts = listAccounts(db);
  const accounts = allAccounts.filter(
    (a) => (!a.archived || a.id === old?.accountId || a.id === toId) &&
      !(kind === 'income' && a.kind === 'credit_card'),
  );
  const account = accounts.find((a) => a.id === accountId) ?? accounts[0];
  const to = accounts.find((a) => a.id === toId && a.id !== account?.id);
  const lookOf = labelLooks(listCategories(db));
  const categories = listCategories(db).filter(
    (c) => !c.archived || (old?.kind === 'expense' && c.id === old.categoryId),
  );

  const incomeLabels = listIncomeLabels(db).filter(
    (l) => !l.archived || (old?.kind === 'income' && l.id === old.labelId),
  );
  const incomeType = incomeTypes.find((t) => t.value === incomeLabelId)?.value;

  const amount = parsePesos(typed) ?? 0;
  const feeAmount = fee.trim() ? parsePesos(fee) : 0;
  const taggedAmount = kind === 'expense' ? amount : kind === 'transfer' ? (feeAmount ?? 0) : 0;
  const sources = listSources(db, oldTagged?.id ?? null);
  // Keep an old split exactly as it was until the amount or the income changes.
  const unchanged = oldTagged && !choiceChanged && taggedAmount === oldTagged.amount;
  const oldTags = oldTagged?.tags ?? [];
  const { tags, untagged } = unchanged
    ? { tags: oldTags, untagged: taggedAmount - oldTags.reduce((sum, t) => sum + t.amount, 0) }
    : tagsFor(sources, taggedAmount, choice);

  const sourceOf = (id: string) => sources.find((s) => s.id === id)!;
  const chosen = choice.kind === 'none' ? undefined
    : tags[0] ? sourceOf(tags[0].incomeId)
    : choice.kind === 'income' ? sources.find((s) => s.id === choice.id) : sources[0];
  const sourceNotes = [
    ...(tags.length === 1 && untagged === 0
      ? [`${displayPesos(sourceOf(tags[0].incomeId).left - tags[0].amount)} left after this`]
      : tags.map((t) => `${displayPesos(t.amount)} from ${sourceLabel(sourceOf(t.incomeId))}`)),
    ...(untagged > 0 && choice.kind !== 'none' ? [`${displayPesos(untagged)} untagged`] : []),
  ];

  const toggle = (field: Field) => setOpen(open === field ? null : field);
  // A second quick tap on Save must not also leave the screen behind this one.
  const closed = useRef(false);
  const finish = (message: string | null) => {
    if (message) return setProblem(message);
    if (closed.current) return;
    closed.current = true;
    router.back();
  };

  const submit = () => {
    const common = { id: ids.entry, amount, date, note };
    if (starting) return finish(save((d) => updateEntry(d, { ...common, kind: 'starting' })));
    if (kind === 'transfer' && feeAmount === null) return setProblem(badAmount);
    // An empty choice is refused by the ledger with a message such as "Choose a label."
    const from = account?.id ?? '';
    const input: EntryInput =
      kind === 'income' ? {
          ...common, kind, accountId: from,
          incomeType: incomeType ?? 'extra', labelId: incomeType ? null : incomeLabelId,
        }
      : kind === 'expense' ? { ...common, kind, accountId: from, categoryId: categoryId ?? '', tags }
      : {
          ...common, kind, accountId: from, toAccountId: to?.id ?? '',
          fee: feeAmount ? { id: ids.fee, amount: feeAmount, tags } : null,
        };
    finish(save((d) => (entry ? updateEntry(d, input) : createEntry(d, input))));
  };

  const remove = () =>
    Alert.alert(
      'Delete this entry?',
      old?.kind === 'income'
        ? 'Expenses that came from it will stay, but become untagged. This cannot be undone.'
        : 'Balances and totals will be updated. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => finish(save((d) => deleteEntry(d, ids.entry))) },
      ],
    );

  if (!entry && allAccounts.every((a) => a.archived)) {
    return (
      <Page title="Add entry" back="Cancel">
        <GlassCard>
          <Text className="font-body text-base text-ink">Add an account first, so entries have somewhere to go.</Text>
        </GlassCard>
        <PrimaryButton label="Add an account" onPress={() => router.replace('/account')} />
      </Page>
    );
  }

  const accountChoices = (without?: string) =>
    accounts.filter((a) => a.id !== without).map((a) => ({ value: a.id, label: a.name }));
  const word = starting ? 'changes' : kind;

  return (
    <Page
      title={entry ? 'Change entry' : 'Add entry'}
      back="Cancel"
      action={entry && <IconButton icon="remove" label="Delete entry" onPress={remove} />}
      footer={
        <>
          <Problem message={problem} />
          <PrimaryButton label={`Save ${word}`} onPress={submit} />
        </>
      }>
      {!entry && (
        <Segments
          options={kinds}
          selected={kind}
          onSelect={(value) => {
            setKind(value);
            setOpen(null);
            setProblem(null);
          }}
        />
      )}
      <Text
        accessibilityLabel={`Amount ${displayTyped(typed)}`}
        adjustsFontSizeToFit
        numberOfLines={1}
        className="text-center font-body-bold text-[56px] leading-[64px] text-ink">
        {displayTyped(typed)}
      </Text>

      {!starting && kind === 'expense' && (
        <LabelChoices
          key="expense"
          side="expense"
          options={categories.map((c) => ({ value: c.id, label: c.name, look: lookOf(c.id) }))}
          selected={categoryId}
          onSelect={(id) => {
            setCategoryId(id);
            setProblem(null);
          }}
        />
      )}
      {!starting && kind === 'income' && (
        <LabelChoices
          key="income"
          side="income"
          options={[
            ...incomeTypes.map((t) => ({ ...t, look: incomeLook(false, t.label) })),
            ...incomeLabels.map((l) => ({ value: l.id, label: l.name, look: incomeLook(true, l.name) })),
          ]}
          selected={incomeLabelId}
          onSelect={setIncomeLabelId}
        />
      )}

      <GlassCard className="py-1.5">
        <Rows>
          {!starting && (
            <Detail
              icon="cash"
              label={kind === 'income' ? 'Stored in' : kind === 'expense' ? 'Paid with' : 'From'}
              value={account?.name ?? 'Choose an account'}
              open={open === 'account'}
              onPress={() => toggle('account')}>
              <Choices
                options={accountChoices()}
                selected={account?.id ?? null}
                onSelect={(id) => {
                  setAccountId(id);
                  setOpen(null);
                }}
              />
            </Detail>
          )}
          {kind === 'transfer' && (
            <Detail
              icon="transfer"
              label="To"
              value={to?.name ?? 'Choose an account'}
              open={open === 'to'}
              onPress={() => toggle('to')}>
              <Choices
                options={accountChoices(account?.id)}
                selected={to?.id ?? null}
                onSelect={(id) => {
                  setToId(id);
                setProblem(null);
                  setOpen(null);
                }}
              />
            </Detail>
          )}
          {!starting && (kind === 'expense' || taggedAmount > 0) && (
            <Detail
              icon="payday"
              label={kind === 'expense' ? 'Came from' : 'Fee came from'}
              value={chosen ? sourceLabel(chosen) : 'No income'}
              notes={sourceNotes}
              open={open === 'source'}
              onPress={() => toggle('source')}>
              <Choices
                options={[
                  ...sources.map((s) => ({ value: s.id, label: `${sourceLabel(s)} (${displayPesos(s.left)})` })),
                  { value: 'none', label: 'No income' },
                ]}
                selected={chosen?.id ?? 'none'}
                onSelect={(id) => {
                  setChoice(id === 'none' ? { kind: 'none' } : { kind: 'income', id });
                  setChoiceChanged(true);
                  setOpen(null);
                }}
              />
            </Detail>
          )}
          <Detail icon="calendar" label="Date" value={dayName(date)} onPress={() => pickDate(date, setDate)} />
          <Detail
            icon="note"
            label="Note"
            value={note.trim() || 'None'}
            open={open === 'note'}
            onPress={() => toggle('note')}>
            <TextField
              autoFocus
              label="Note (optional)"
              value={note}
              onChangeText={setNote}
              onSubmitEditing={() => setOpen(null)}
              maxLength={500}
              placeholder="For example, Lunch"
            />
          </Detail>
        </Rows>
      </GlassCard>

      {!starting && kind === 'transfer' && (
        <TextField
          label="Fee (optional)"
          value={fee}
          onChangeText={setFee}
          keyboardType="decimal-pad"
          placeholder="0"
        />
      )}
      <Keypad
        onPress={(key) => {
          setTyped((text) => pressKey(text, key));
          setProblem(null);
        }}
      />
    </Page>
  );
}
