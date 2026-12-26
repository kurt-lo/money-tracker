/** A calendar date in Philippine time, written as YYYY-MM-DD. */
export type DateText = string;
export type DateRange = { from: DateText; to: DateText };
export type PeriodName =
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'last_week'
  | 'this_month'
  | 'last_month';

const months = [
  'January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December',
];

// Dates are handled as UTC midnights so the phone's own time zone never matters.
const text = (date: Date): DateText => date.toISOString().slice(0, 10);

/** Today in the Philippines, which is UTC+8 all year. */
export function today(now: Date = new Date()): DateText {
  return text(new Date(now.getTime() + 8 * 60 * 60 * 1000));
}

/** First and last day of a period. Weeks start on Monday. */
export function periodRange(period: PeriodName, now: Date = new Date()): DateRange {
  const current = new Date(`${today(now)}T00:00:00Z`);
  const [y, m, d] = [current.getUTCFullYear(), current.getUTCMonth(), current.getUTCDate()];
  const monday = d - ((current.getUTCDay() + 6) % 7);
  const range = (from: number, to: number) => ({
    from: text(new Date(from)),
    to: text(new Date(to)),
  });
  switch (period) {
    case 'today':
      return range(Date.UTC(y, m, d), Date.UTC(y, m, d));
    case 'yesterday':
      return range(Date.UTC(y, m, d - 1), Date.UTC(y, m, d - 1));
    case 'this_week':
      return range(Date.UTC(y, m, monday), Date.UTC(y, m, monday + 6));
    case 'last_week':
      return range(Date.UTC(y, m, monday - 7), Date.UTC(y, m, monday - 1));
    case 'this_month':
      return range(Date.UTC(y, m, 1), Date.UTC(y, m + 1, 0));
    case 'last_month':
      return range(Date.UTC(y, m - 1, 1), Date.UTC(y, m, 0));
  }
}

/** For example, "November 1". */
export function monthAndDay(date: DateText): string {
  const [, month, day] = date.split('-').map(Number);
  return `${months[month - 1]} ${day}`;
}

/** For example "Nov". */
export const monthName = (month: number): string => months[month - 1].slice(0, 3);

/** For example "Nov 1", or "Nov 1, 2025" when it is not this year. */
export function shortDate(date: DateText, now: Date = new Date()): string {
  const [year, month, day] = date.split('-').map(Number);
  const text = `${monthName(month)} ${day}`;
  return date.slice(0, 4) === today(now).slice(0, 4) ? text : `${text}, ${year}`;
}

/** Today, Yesterday or a short date. */
export function dayName(date: DateText, now: Date = new Date()): string {
  if (date === today(now)) return 'Today';
  if (date === periodRange('yesterday', now).from) return 'Yesterday';
  return shortDate(date, now);
}

/** For example "Today" or "Dec 21 to Dec 27". */
export function rangeName({ from, to }: DateRange, now: Date = new Date()): string {
  return from === to ? dayName(from, now) : `${shortDate(from, now)} to ${shortDate(to, now)}`;
}
