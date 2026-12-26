/** A broken rule, with a message that the app can show to the owner as it is. */
export class LedgerError extends Error {
  name = 'LedgerError';
}

export function fail(message: string): never {
  throw new LedgerError(message);
}
