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

/** Adds one keypad press to an amount being typed. Presses that would not make an amount are ignored. */
export function pressKey(text: string, key: string): string {
  if (key === 'delete') return text.slice(0, -1);
  if (key === '.') return text.includes('.') ? text : `${text || '0'}.`;
  const next = text === '0' ? key : text + key;
  return /^\d{1,12}(\.\d{0,2})?$/.test(next) ? next : text;
}

/** The amount being typed, with commas: "1234.5" as ₱1,234.5. */
export function displayTyped(text: string): string {
  const [pesos, centavos] = (text || '0').split('.');
  const grouped = pesos.replace(/\B(?=(\d{3})+$)/g, ',');
  return `₱${grouped}${centavos === undefined ? '' : `.${centavos}`}`;
}

/** Centavos as the owner would type them, for editing. */
export function typedPesos(centavos: number): string {
  return formatPesos(centavos).replace(/[₱,]/g, '').replace(/\.00$/, '');
}
