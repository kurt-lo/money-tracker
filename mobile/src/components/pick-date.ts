import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';

import type { DateText } from '@/ledger/dates';

/** Opens Android's calendar. UTC on both sides keeps the day the same in any time zone. */
export function pickDate(current: DateText, onPick: (date: DateText) => void): void {
  DateTimePickerAndroid.open({
    value: new Date(`${current}T00:00:00Z`),
    mode: 'date',
    timeZoneName: 'UTC',
    onValueChange: (_event, date) => onPick(date.toISOString().slice(0, 10)),
  });
}
