import { randomUUID } from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { accountKinds } from '@/components/account-kinds';
import {
  Choices, PrimaryButton, Problem, SecondaryButton, TextButton, TextField,
} from '@/components/controls';
import { useLedger } from '@/components/ledger-provider';
import { Page } from '@/components/page';
import { type AccountKind, archiveAccount, createAccount, renameAccount } from '@/ledger/accounts';
import { today } from '@/ledger/dates';
import { parsePesos } from '@/ledger/money';
import { listAccounts } from '@/ledger/queries';

/** Adds an account, or changes the one given by `id`. */
export default function AccountForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { db, save } = useLedger();
  const account = listAccounts(db).find((a) => a.id === id);
  const [name, setName] = useState(account?.name ?? '');
  const [kind, setKind] = useState<AccountKind>('bank');
  const [start, setStart] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  // Made once, so pressing Save twice cannot add two accounts.
  const [newIds] = useState(() => ({ account: randomUUID(), entry: randomUUID() }));

  const finish = (message: string | null) => (message ? setProblem(message) : router.back());

  const submit = () => {
    if (account) return finish(save((d) => renameAccount(d, account.id, name)));
    const amount = start.trim() ? parsePesos(start) : 0;
    if (amount === null) return setProblem('Enter an amount such as 1,500 or 99.50.');
    finish(
      save((d) =>
        createAccount(d, {
          id: newIds.account,
          name,
          kind,
          start: amount > 0 ? { entryId: newIds.entry, amount, date: today() } : undefined,
        }),
      ),
    );
  };

  const archive = () =>
    Alert.alert(
      `Archive ${account!.name}?`,
      'It will be hidden from new entries. Its history stays. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Archive', onPress: () => finish(save((d) => archiveAccount(d, account!.id))) },
      ],
    );

  return (
    <Page
      title={account ? 'Change account' : 'Add an account'}
      action={<TextButton label="Cancel" onPress={() => router.back()} />}>
      {!account && <Choices options={accountKinds} selected={kind} onSelect={setKind} />}
      <TextField label="Name" value={name} onChangeText={setName} maxLength={60} placeholder="For example, BPI" />
      {!account && (
        <TextField
          label={kind === 'credit_card' ? 'Amount you already owe' : 'Money in it now'}
          value={start}
          onChangeText={setStart}
          keyboardType="decimal-pad"
          placeholder="0"
        />
      )}
      <Problem message={problem} />
      <PrimaryButton label={account ? 'Save name' : 'Save account'} onPress={submit} />
      {account && <SecondaryButton label="Archive account" onPress={archive} />}
    </Page>
  );
}
