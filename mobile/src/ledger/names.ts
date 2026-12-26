/** Text as compared for duplicates and search. SQLite only ignores case for A to Z, so "Ñ" needs this. */
export function comparable(text: string): string {
  return text.trim().normalize('NFC').toLowerCase();
}
