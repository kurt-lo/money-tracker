import { randomUUID } from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { PrimaryButton, Problem, SecondaryButton, TextButton, TextField } from '@/components/controls';
import { useLedger } from '@/components/ledger-provider';
import { Page } from '@/components/page';
import { archiveLabel, createLabel, type LabelSide, renameLabel } from '@/ledger/labels';
import { listCategories, listIncomeLabels } from '@/ledger/queries';

/** Adds an income or expense label, or changes the one given by `id`. */
export default function LabelForm() {
  const { side = 'expense', id } = useLocalSearchParams<{ side?: LabelSide; id?: string }>();
  const { db, save } = useLedger();
  const labels: { id: string; name: string }[] = side === 'income' ? listIncomeLabels(db) : listCategories(db);
  const label = labels.find((l) => l.id === id);
  const [name, setName] = useState(label?.name ?? '');
  const [problem, setProblem] = useState<string | null>(null);
  const [newId] = useState(randomUUID);

  const finish = (message: string | null) => (message ? setProblem(message) : router.back());
  const submit = () =>
    finish(save((d) => (label ? renameLabel(d, side, label.id, name) : createLabel(d, side, newId, name))));

  const archive = () =>
    Alert.alert(
      `Archive ${label!.name}?`,
      'It will be hidden from new entries. Past entries keep it. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Archive', onPress: () => finish(save((d) => archiveLabel(d, side, label!.id))) },
      ],
    );

  return (
    <Page
      title={label ? 'Change label' : `Add an ${side} label`}
      action={<TextButton label="Cancel" onPress={() => router.back()} />}>
      <TextField
        label="Name"
        value={name}
        onChangeText={setName}
        maxLength={40}
        placeholder={side === 'income' ? 'For example, Freelance' : 'For example, Health'}
      />
      <Problem message={problem} />
      <PrimaryButton label={label ? 'Save name' : 'Save label'} onPress={submit} />
      {label && <SecondaryButton label="Archive label" onPress={archive} />}
    </Page>
  );
}
