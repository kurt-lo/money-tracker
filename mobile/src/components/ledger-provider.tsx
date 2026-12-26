import { createContext, type PropsWithChildren, useContext, useState } from 'react';
import { Text } from 'react-native';

import { Page } from '@/components/page';
import type { Database } from '@/ledger/database';
import { LedgerError } from '@/ledger/errors';
import { openPhoneDatabase } from '@/ledger/expo-database';

type Ledger = {
  db: Database;
  /** Makes a change and refreshes every screen. Returns a message to show if it was refused. */
  save(change: (db: Database) => void): string | null;
};
const LedgerContext = createContext<Ledger | null>(null);

function open(): { db: Database } | { problem: string } {
  try {
    return { db: openPhoneDatabase('money.db') };
  } catch (error) {
    console.error(error);
    return { problem: error instanceof LedgerError ? error.message : 'Close the app and try again.' };
  }
}

export function LedgerProvider({ children }: PropsWithChildren) {
  const [opened] = useState(open);
  const [, setChanges] = useState(0);

  if ('problem' in opened) {
    return (
      <Page title="Your records could not be opened">
        <Text className="font-body text-base text-ink">{opened.problem}</Text>
      </Page>
    );
  }

  const save: Ledger['save'] = (change) => {
    try {
      change(opened.db);
    } catch (error) {
      if (error instanceof LedgerError) return error.message;
      console.error(error);
      return 'Something went wrong. Nothing was saved.';
    }
    setChanges((n) => n + 1);
    return null;
  };
  // A new value each time, so screens read the records again after every change.
  return <LedgerContext value={{ db: opened.db, save }}>{children}</LedgerContext>;
}

export function useLedger(): Ledger {
  const ledger = useContext(LedgerContext);
  if (!ledger) throw new Error('useLedger needs a LedgerProvider.');
  return ledger;
}
