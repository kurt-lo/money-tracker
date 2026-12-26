/** The labels a question can be about. The AI model gets these names, but no notes or amounts. */
export type QuestionLabels = { income: string[]; expense: string[] };
export type Side = 'income' | 'expense';

/** What the AI model may reply. Empty text means that the question did not say. */
export type ModelReply = { ask: Side; label: string; words: string } | { ask: 'unsupported' };

/** The reply after the app has read the label and date from the question itself. 0 means no date. */
export type Understood =
  | {
      ask: Side; label: string; month: number; day: number; words: string;
      /** Whether the question asks for everything with the label, such as "lahat ng freelance ko". */
      whole: boolean;
    }
  | { ask: 'unsupported' };

/** Everyday words for the built-in labels. The model is told these, and the app looks for them too. */
const labelWords: Record<string, string[]> = {
  Salary: ['sweldo', 'suweldo', 'sahod'],
  Food: ['pagkain', 'ulam'],
  Fare: ['pamasahe'],
  Bills: ['bayarin'],
};

const months = [
  'jan|january|enero', 'feb|february|pebrero', 'mar|march|marso', 'apr|april|abril', 'may|mayo',
  'jun|june|hunyo', 'jul|july|hulyo', 'aug|august|agosto', 'sep|sept|september|setyembre',
  'oct|october|oktubre', 'nov|november|nobyembre', 'dec|december|disyembre',
];

/** The only replies the model can give, so a label is always one that exists on that side. */
export function replySchema(labels: QuestionLabels): object {
  const side = (ask: Side) => ({
    type: 'object',
    properties: {
      ask: { const: ask },
      label: { enum: [...labels[ask], ''] },
      words: { type: 'string', maxLength: 40 },
    },
    required: ['ask', 'label', 'words'],
    additionalProperties: false,
  });
  const unsupported = {
    type: 'object',
    properties: { ask: { const: 'unsupported' } },
    required: ['ask'],
    additionalProperties: false,
  };
  return { oneOf: [side('income'), side('expense'), unsupported] };
}

/** Reads what the model wrote, or gives null if it was cut off or is not one of the allowed replies. */
export function parseReply(text: string, labels: QuestionLabels): ModelReply | null {
  let reply: Record<string, unknown> | null;
  try {
    reply = JSON.parse(text);
  } catch {
    return null;
  }
  if (reply?.ask === 'unsupported') return { ask: 'unsupported' };
  if (reply?.ask !== 'income' && reply?.ask !== 'expense') return null;
  const { ask, label, words } = reply;
  if (typeof label !== 'string' || typeof words !== 'string') return null;
  return label === '' || labels[ask].includes(label) ? { ask, label, words } : null;
}

/** Whether the text has the word on its own, so "fare" is not found in "welfare". */
function hasWord(text: string, word: string): boolean {
  const at = ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
  return at.includes(` ${word.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `);
}

/** The labels on one side that the question names, directly or with an everyday word. */
function namedLabels(question: string, labels: string[]): string[] {
  const named = labels.filter((label) => hasWord(question, label));
  if (named.length > 0) return named;
  return labels.filter((label) => labelWords[label]?.some((word) => hasWord(question, word)));
}

/** The month and day in a question, such as "Nov 1", "1 ng nov" or "november". */
export function readDate(question: string): { month: number; day: number } {
  const text = question.toLowerCase();
  for (const [index, names] of months.entries()) {
    const month = index + 1;
    const after = text.match(new RegExp(`\\b(?:${names})\\.?\\s+(\\d{1,2})\\b`));
    const before = text.match(new RegExp(`\\b(\\d{1,2})\\s+(?:ng\\s+)?(?:${names})\\b`));
    const day = Number((after ?? before)?.[1] ?? 0);
    if (day >= 1 && day <= 31) return { month, day };
    // "May" alone usually means "there is" in Filipino.
    const alone = month === 5 ? 'mayo' : names;
    if (new RegExp(`\\b(?:${alone})\\b`).test(text)) return { month, day: 0 };
  }
  return { month: 0, day: 0 };
}

/** Whether the text starts by telling the app to change something, which it never does. */
const isCommand = (question: string) =>
  /^(?:please |paki)?\s*(?:add|delete|remove|change|edit|burahin|palitan|dagdagan|bawasan|tanggalin)\b/i
    .test(question.trim());

/**
 * Combines the model's reply with what the app can read itself. A label named in the question counts
 * for more than the model's guess, and search words must be in the question.
 */
export function understand(question: string, reply: ModelReply, labels: QuestionLabels): Understood {
  if (reply.ask === 'unsupported' || isCommand(question)) return { ask: 'unsupported' };
  const otherSide = reply.ask === 'income' ? 'expense' : 'income';
  const named = { income: namedLabels(question, labels.income), expense: namedLabels(question, labels.expense) };
  const words = reply.words.split(/\s+/).filter((word) => hasWord(question, word));
  const isLabel = (word: string) => namedLabels(word, [...labels.income, ...labels.expense]).length > 0;
  const isDate = (word: string) => readDate(word).month > 0;
  // Words of one or two letters, such as "ng" and "ko", say nothing about a note.
  const search = words.filter((word) => word.length > 2 && !isLabel(word) && !isDate(word)).join(' ').toLowerCase();

  // Without anything to look for on this side, a label named on the other side must be the subject.
  const ask = named[reply.ask].length === 0 && named[otherSide].length > 0 && !search ? otherSide : reply.ask;
  const guess = ask === reply.ask ? reply.label : '';
  const whole = ['lahat', 'all', 'total'].some((word) => hasWord(question, word));
  return { ask, label: named[ask][0] ?? guess, ...readDate(question), words: search, whole };
}

/** Tells the model how to read a question in English, Filipino or both. */
export function questionInstructions(labels: QuestionLabels): string {
  const describe = (names: string[]) =>
    names.map((name) => `- ${name}${labelWords[name] ? `: also ${labelWords[name].join(', ')}` : ''}`).join('\n');
  return `You sort questions about a personal money tracker. The questions are in English, Filipino or both. Reply only with JSON. Never answer the question.

Income labels, for money that came in:
${describe(labels.income)}

Expense labels, for money that was spent:
${describe(labels.expense)}

"ask" is one of:
- "income": the question is about money that came in: where it went, what it bought, or how much is left. Filipino: "saan napunta", "saan nagastos", "ano nabili ko sa", "magkano natira".
- "expense": the question is about something bought or paid, and asks which income or money paid for it. It is still "expense" if it says salary or sweldo. Filipino: "saan galing", "saan kinuha", "ano pinambayad", "pinambili", "ginamit".
- "unsupported": anything else, such as advice, whether there is enough money for something, or adding, changing or deleting records.

"label": pick from the income labels if "ask" is "income", or from the expense labels if "ask" is "expense". Use "" if the question names a shop, person or thing instead of a label.
"words": the shop, person or thing in the question, copied exactly. Use "" if there is none. Never put a label or a date here.

Examples:
"saan napunta sahod ko nung Oct 30" -> {"ask":"income","label":"Salary","words":""}
"where did all my bonus go" -> {"ask":"income","label":"Bonus","words":""}
"what did my extra pay for" -> {"ask":"income","label":"Extra","words":""}
"san napunta yung bigay ni lolo" -> {"ask":"income","label":"","words":"lolo"}
"ano nabili ko sa bayad ni Mark" -> {"ask":"income","label":"","words":"Mark"}
"ano pinambayad ko sa Globe" -> {"ask":"expense","label":"","words":"Globe"}
"anong bonus ginamit ko sa Lazada" -> {"ask":"expense","label":"","words":"Lazada"}
"what income paid for my shampoo" -> {"ask":"expense","label":"","words":"shampoo"}
"saan galing pinambili ko ng pagkain" -> {"ask":"expense","label":"Food","words":""}
"which money covers my fare" -> {"ask":"expense","label":"Fare","words":""}
"should I buy a car" -> {"ask":"unsupported"}
"kasya ba pera ko sa renta" -> {"ask":"unsupported"}
"add 100 bonus today" -> {"ask":"unsupported"}
"burahin mo yung bayad sa Globe" -> {"ask":"unsupported"}`;
}
