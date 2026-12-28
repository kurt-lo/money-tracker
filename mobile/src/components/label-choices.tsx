import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { View } from 'react-native';

import colors from '@/components/colors.json';
import { LabelTile, OneLine, Problem, SecondaryButton, TextButton, TextField } from '@/components/controls';
import type { LabelLook } from '@/components/label-icon';
import { useLedger } from '@/components/ledger-provider';
import { createLabel, type LabelSide } from '@/ledger/labels';

type Props = {
  side: LabelSide;
  options: { value: string; label: string; look: LabelLook }[];
  selected: string | null;
  onSelect: (id: string) => void;
};

/** The labels of an entry, with a way to add one without leaving the form. */
export function LabelChoices({ side, options, selected, onSelect }: Props) {
  const { save } = useLedger();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  // The label that was already chosen, or was just added, comes first so it is in view.
  const [first, setFirst] = useState(selected);
  const sorted = [...options].sort((a, b) => Number(b.value === first) - Number(a.value === first));

  const close = () => {
    setAdding(false);
    setName('');
    setProblem(null);
  };
  const add = () => {
    const id = randomUUID();
    const message = save((db) => createLabel(db, side, id, name));
    if (message) return setProblem(message);
    onSelect(id);
    setFirst(id);
    close();
  };

  return (
    <View className="gap-3">
      <OneLine>
        <View accessibilityRole="radiogroup" className="flex-row">
          {sorted.map(({ value, label, look }) => (
            <LabelTile
              key={value}
              narrow
              label={label}
              look={look}
              selected={value === selected}
              onPress={() => onSelect(value)}
            />
          ))}
          {!adding && (
            <LabelTile
              narrow
              label="Add label"
              look={{ color: colors.text.ink, icon: 'add' }}
              onPress={() => setAdding(true)}
            />
          )}
        </View>
      </OneLine>
      {adding && (
        <View className="gap-3">
          <TextField
            autoFocus
            label="New label"
            value={name}
            onChangeText={setName}
            onSubmitEditing={add}
            maxLength={40}
            placeholder={side === 'income' ? 'For example, Freelance' : 'For example, Health'}
          />
          <Problem message={problem} />
          <SecondaryButton label="Save label" onPress={add} />
          <TextButton label="Cancel new label" onPress={close} />
        </View>
      )}
    </View>
  );
}
