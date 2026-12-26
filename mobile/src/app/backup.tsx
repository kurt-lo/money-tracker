import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Text } from 'react-native';

import { pickFile, saveToFolder, shareFile } from '@/components/backup-files';
import { PrimaryButton, Problem, SecondaryButton, TextButton } from '@/components/controls';
import { GlassCard } from '@/components/glass-card';
import { useLedger } from '@/components/ledger-provider';
import { Page } from '@/components/page';
import { backupName, countRecords, createBackup, readBackup, restoreBackup } from '@/ledger/backup';
import { createCsv, csvName } from '@/ledger/csv';
import { shortDate, today } from '@/ledger/dates';
import { LedgerError } from '@/ledger/errors';
import { withTemporaryDatabase } from '@/ledger/expo-database';

const count = (n: number, one: string, many: string) => `${n.toLocaleString('en')} ${n === 1 ? one : many}`;
const describe = (n: { accounts: number; entries: number }) =>
  `${count(n.accounts, 'account', 'accounts')} and ${count(n.entries, 'entry', 'entries')}`;

export default function BackupScreen() {
  const { db, save } = useLedger();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  /** Runs one action at a time and shows how it went. */
  const run = (work: () => Promise<string | null>, failure: string) => async () => {
    if (busy) return;
    setBusy(true);
    setDone(null);
    setProblem(null);
    try {
      setDone(await work());
    } catch (error) {
      if (!(error instanceof LedgerError)) console.error(error);
      setProblem(error instanceof LedgerError ? error.message : failure);
    } finally {
      setBusy(false);
    }
  };

  const saveBackup = run(async () => {
    const name = backupName();
    return (await saveToFolder(name, createBackup(db))) ? `Saved as ${name}.` : null;
  }, 'The backup could not be saved. Try another folder.');

  const share = run(async () => {
    await shareFile(backupName(), createBackup(db));
    return null;
  }, 'The backup could not be shared.');

  const shareCsv = run(async () => {
    await shareFile(csvName(), createCsv(db), 'csv');
    return null;
  }, 'The spreadsheet could not be shared.');

  const saveCsv = run(async () => {
    const name = csvName();
    return (await saveToFolder(name, createCsv(db), 'csv')) ? `Saved as ${name}.` : null;
  }, 'The spreadsheet could not be saved. Try another folder.');

  const restore = run(async () => {
    const text = await pickFile();
    if (text === null) return null;
    const backup = withTemporaryDatabase((temporary) => readBackup(text, temporary));
    const { rows } = backup;
    const incoming = describe({ accounts: rows.accounts.length, entries: rows.entries.length });
    const made = shortDate(today(new Date(backup.createdAt)));
    Alert.alert(
      'Replace all records on this phone?',
      `The backup from ${made} has ${incoming}. It will replace the ${describe(countRecords(db))} on this phone. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Replace',
          style: 'destructive',
          onPress: () => {
            const message = save((d) => restoreBackup(d, backup));
            setProblem(message);
            setDone(message ? null : `Restored ${incoming}.`);
          },
        },
      ],
    );
    return null;
  }, 'That file could not be read. Your records have not changed.');

  return (
    <Page title="Backup and restore" action={<TextButton label="Back" onPress={() => router.back()} />}>
      <GlassCard className="gap-3">
        <Text className="font-body text-base text-ink">
          Your records are only on this phone. Keep a copy somewhere else, such as your computer or cloud storage.
        </Text>
        <Text className="font-body text-base text-ink">
          When saving to a folder, Documents works well. Android does not allow some folders, such as Download.
        </Text>
        <Text className="font-body text-base text-ink">
          Backup files are not encrypted, so anyone who opens one can read your records.
        </Text>
      </GlassCard>
      <PrimaryButton label="Share a backup" onPress={share} />
      <SecondaryButton label="Save a backup to a folder" onPress={saveBackup} />
      <SecondaryButton label="Restore a backup" onPress={restore} />
      <GlassCard>
        <Text accessibilityRole="header" className="font-body-semibold text-lg text-ink">
          Spreadsheet
        </Text>
        <Text className="mt-1 font-body text-base text-ink">
          Opens in Excel or Google Sheets. It cannot be restored, so keep making backups too.
        </Text>
      </GlassCard>
      <SecondaryButton label="Share a spreadsheet" onPress={shareCsv} />
      <SecondaryButton label="Save a spreadsheet to a folder" onPress={saveCsv} />
      {done && (
        <Text accessibilityLiveRegion="polite" className="font-body-medium text-base text-ink">
          {done}
        </Text>
      )}
      <Problem message={problem} />
    </Page>
  );
}
