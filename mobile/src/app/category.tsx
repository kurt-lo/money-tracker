import { randomUUID } from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { PrimaryButton, Problem, SecondaryButton, TextButton, TextField } from '@/components/controls';
import { useLedger } from '@/components/ledger-provider';
import { Page } from '@/components/page';
import { archiveCategory, createCategory, renameCategory } from '@/ledger/categories';
import { listCategories } from '@/ledger/queries';

/** Adds a category, or changes the one given by `id`. */
export default function CategoryForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { db, save } = useLedger();
  const category = listCategories(db).find((c) => c.id === id);
  const [name, setName] = useState(category?.name ?? '');
  const [problem, setProblem] = useState<string | null>(null);
  const [newId] = useState(randomUUID);

  const finish = (message: string | null) => (message ? setProblem(message) : router.back());
  const submit = () =>
    finish(save((d) => (category ? renameCategory(d, category.id, name) : createCategory(d, newId, name))));

  const archive = () =>
    Alert.alert(
      `Archive ${category!.name}?`,
      'It will be hidden from new entries. Past expenses keep it. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Archive', onPress: () => finish(save((d) => archiveCategory(d, category!.id))) },
      ],
    );

  return (
    <Page
      title={category ? 'Change category' : 'Add a category'}
      action={<TextButton label="Cancel" onPress={() => router.back()} />}>
      <TextField label="Name" value={name} onChangeText={setName} maxLength={40} placeholder="For example, Health" />
      <Problem message={problem} />
      <PrimaryButton label={category ? 'Save name' : 'Save category'} onPress={submit} />
      {category && <SecondaryButton label="Archive category" onPress={archive} />}
    </Page>
  );
}
