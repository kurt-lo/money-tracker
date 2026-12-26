import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { View } from 'react-native';

import { Choices, Problem, SecondaryButton, TextButton, TextField } from '@/components/controls';
import { useLedger } from '@/components/ledger-provider';
import { createLabel, type LabelSide } from '@/ledger/labels';

type Props = {
  side: LabelSide;
  options: { value: string; label: string }[];
  selected: string | null;
  onSelect: (id: string) => void;
};

/** The labels of an entry, with a way to add one without leaving the form. */
export function LabelChoices({ side, options, selected, onSelect }: Props) {
  const { save } = useLedger();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [problem, setProblem] = useState<string | null>(null);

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
    close();
  };

  return (
    <View className="gap-3">
      <Choices
        options={options}
        selected={selected}
        onSelect={onSelect}
        action={adding ? undefined : { label: 'Add label', onPress: () => setAdding(true) }}
      />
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
