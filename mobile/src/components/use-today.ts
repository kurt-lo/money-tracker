import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { type DateText, today } from '@/ledger/dates';

function subscribe(onChange: () => void) {
  const subscription = AppState.addEventListener('change', onChange);
  return () => subscription.remove();
}

/** Today's date. Refreshes the screen when the app is opened again on another day. */
export const useToday = (): DateText => useSyncExternalStore(subscribe, () => today());
