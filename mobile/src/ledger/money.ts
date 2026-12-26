/** Writes centavos as pesos, for example 145000 as ₱1,450.00. */
export function formatPesos(centavos: number): string {
  const digits = String(Math.abs(centavos)).padStart(3, '0');
  const pesos = digits.slice(0, -2).replace(/\B(?=(\d{3})+$)/g, ',');
  return `${centavos < 0 ? '-' : ''}₱${pesos}.${digits.slice(-2)}`;
}

/** Pesos for screens, without centavos when there are none: ₱1,450 or ₱99.50. */
export function displayPesos(centavos: number): string {
  return formatPesos(centavos).replace(/\.00$/, '');
}

/** Reads an amount the owner typed, such as "1,500" or "99.5". Returns null if it is not one. */
export function parsePesos(text: string): number | null {
  const match = /^(\d{1,12})(?:\.(\d{0,2}))?$/.exec(text.replace(/[,\s₱]/g, ''));
  return match && Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
}
