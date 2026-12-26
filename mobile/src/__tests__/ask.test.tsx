import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Alert, AppState } from 'react-native';

import { LedgerError } from '@/ledger/errors';
import type { ModelReply } from '@/ledger/question-prompt';
import { type NamedEntry, openNamedLedger } from '@/ledger/testing/named-ledger';

import cases from '../../../shared/cases/questions.json';
import { answer, openTab, press, type } from './helpers/app';

let mockLedger: ReturnType<typeof openNamedLedger>;
const mockModel = {
  added: true,
  addModel: jest.fn(),
  removeModel: jest.fn(() => { mockModel.added = false; }),
  open: jest.fn(),
  ask: jest.fn<Promise<ModelReply | null>, [string]>(),
  cancel: jest.fn(),
  close: jest.fn(async () => {}),
};
jest.mock('@expo-google-fonts/onest', () => ({ useFonts: () => [true, null] }));
jest.mock('expo-crypto', () => jest.requireActual('node:crypto'));
jest.mock('@/ledger/expo-database', () => ({ openPhoneDatabase: () => mockLedger.db }));
jest.mock('@/components/model-file', () => ({
  supportedModel: { name: 'model.gguf', page: 'https://example.com' },
  hasModel: () => mockModel.added,
  addModel: (onStep: unknown) => mockModel.addModel(onStep),
  removeModel: () => mockModel.removeModel(),
}));
jest.mock('@/components/question-model', () => ({
  openQuestionModel: (labels: unknown) => {
    mockModel.open(labels);
    return { ask: mockModel.ask, cancel: mockModel.cancel, close: mockModel.close };
  },
}));

const reply = (side: 'income' | 'expense', label = '', words = ''): ModelReply => ({ ask: side, label, words });
/** Asks a question that the stand-in model answers with the reply. */
async function ask(question: string, result: ModelReply | null) {
  mockModel.ask.mockResolvedValueOnce(result);
  await type('Your question', question);
  await press('Ask');
}
const openAsk = async () => {
  await renderRouter('./src/app', { initialUrl: '/' });
  await openTab('Paydays');
  await press('Ask about your money');
};
let before: unknown;
const records = () => [mockLedger.balances(), mockLedger.left(), mockLedger.totals(), mockLedger.count('entries')];

beforeEach(async () => {
  jest.clearAllMocks();
  mockModel.ask.mockReset();
  mockModel.added = true;
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  mockLedger = openNamedLedger();
  for (const a of cases.accounts) mockLedger.account(a.id, a.kind);
  cases.incomeLabels.forEach(mockLedger.incomeLabel);
  cases.expenseLabels.forEach(mockLedger.category);
  for (const e of cases.entries) mockLedger.create(e as NamedEntry);
  before = records();
  await openAsk();
});

afterEach(() => expect(records()).toEqual(before));

test('one payday shows its trace with the same amount as Paydays', async () => {
  await ask('saan napunta sweldo ko nung Nov 1?', reply('income', 'Salary'));
  expect(screen.getByText('I understood: Money that came in: Salary, Nov 1')).toBeTruthy();
  expect(screen.getByRole('header', { name: /^Salary, Nov 1/ })).toBeTruthy();
  expect(screen.getByText('₱9,500')).toBeTruthy();
  expect(screen.getByText('left of ₱15,000 stored in BPI')).toBeTruthy();
  expect(screen.getByRole('button', { name: /Meralco/ })).toBeTruthy();
  await press('Back');
  expect(screen.getByRole('button', { name: /^Salary, Nov 1.*₱9,500 left of ₱15,000/ })).toBeTruthy();
});

test('a whole label shows its totals', async () => {
  await ask('saan napunta lahat ng freelance ko?', reply('income', 'Freelance'));
  expect(screen.getByText(/^left of .* that came in$/)).toBeTruthy();
  await ask('saan galing pinambili ko ng food?', reply('expense', 'Food'));
  expect(screen.getByText('spent, all dates')).toBeTruthy();
  expect(screen.getByRole('header', { name: 'Paid for by' })).toBeTruthy();
});

test('an expense shows what paid for it, or that it is not tagged', async () => {
  await ask('ano pinambayad ko sa Meralco?', reply('expense', '', 'Meralco'));
  expect(screen.getByText(/^Paid from Salary, Nov 1/)).toBeTruthy();
  await ask('saan galing pinambili ko ng sapatos?', reply('expense', '', 'sapatos'));
  expect(screen.getByText('This is not tagged to any income.')).toBeTruthy();
});

test('several incomes can be chosen from, with the total of the label', async () => {
  await ask('saan napunta yung bonus ko?', reply('income', 'Bonus'));
  expect(screen.getByText('Which one do you mean?')).toBeTruthy();
  expect(screen.getAllByRole('button', { name: /^Bonus, / })).toHaveLength(2);
  await press(/^All Bonus/);
  expect(screen.getByRole('header', { name: 'Bonus' })).toBeTruthy();
  await press('Back');
  expect(screen.getByText('Which one do you mean?')).toBeTruthy();
});

test('a label used on both sides asks which one', async () => {
  await ask('saan napunta yung gift?', reply('income', 'Gift'));
  expect(screen.getByText(/two labels named Gift/)).toBeTruthy();
  await press('Spending');
  expect(screen.getByText('I understood: Spending: Gift')).toBeTruthy();
  expect(screen.getByText('spent, all dates')).toBeTruthy();
});

test('questions it cannot answer show examples, and nothing is changed', async () => {
  await ask('kaya ko ba bumili ng phone?', { ask: 'unsupported' });
  expect(screen.getByText(/I cannot answer that/)).toBeTruthy();
  // The model may misread this one, so the app itself refuses it.
  await ask('delete my Nov 1 salary', reply('income', 'Salary'));
  expect(screen.getByText(/I cannot answer that/)).toBeTruthy();
  await press('Saan galing pinambili ko ng food?');
  expect(screen.getByDisplayValue('Saan galing pinambili ko ng food?')).toBeTruthy();
  await ask('saan galing pinambili ng shampoo?', reply('expense', '', 'shampoo'));
  expect(screen.getByText(/No record matches/)).toBeTruthy();
  await ask('saan galing pinambili ng shampoo?', reply('expense', 'Food', 'shampoo'));
  expect(screen.getByText(/No record has “shampoo” in its note/)).toBeTruthy();
});

test('a question can be cancelled', async () => {
  let finish = (_: null) => {};
  mockModel.ask.mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
  mockModel.cancel.mockImplementationOnce(() => finish(null));
  await type('Your question', 'saan napunta sweldo ko?');
  // Not press(), because that would wait for the answer.
  await act(async () => { fireEvent.press(screen.getByRole('button', { name: 'Ask' })); });
  expect(screen.queryByRole('button', { name: 'Ask' })).toBeNull();
  await press('Cancel');
  expect(screen.getByRole('button', { name: 'Ask' })).toBeTruthy();
  expect(screen.queryByText(/I understood/)).toBeNull();
});

test('a model that cannot load says so, is loaded again, and the rest keeps working', async () => {
  mockModel.ask.mockRejectedValueOnce(new LedgerError('The AI model could not be loaded.'));
  await type('Your question', 'saan napunta sweldo ko nung Nov 1?');
  await press('Ask');
  expect(screen.getByRole('alert')).toHaveTextContent(/could not be loaded/);
  expect(mockModel.close).toHaveBeenCalledTimes(1);
  await ask('saan napunta sweldo ko nung Nov 1?', reply('income', 'Salary'));
  expect(mockModel.open).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole('alert')).toBeNull();
  await press('Back');
  await press(/^Salary, Nov 1\b.*left of/);
  expect(screen.getByRole('header', { name: /^Salary, Nov 1/ })).toBeTruthy();
});

test('the model is closed when the owner leaves the app or the screen', async () => {
  const change = jest.mocked(AppState.addEventListener).mock.calls
    .filter(([event]) => event === 'change').at(-1)![1] as (state: string) => void;
  await act(async () => change('background'));
  expect(mockModel.close).toHaveBeenCalledTimes(1);
  await act(async () => change('active'));
  expect(mockModel.open).toHaveBeenCalledTimes(2);
  await press('Back');
  expect(mockModel.close).toHaveBeenCalledTimes(2);
});

test('the model can be removed and added again', async () => {
  await press('Remove the AI model');
  await answer('Cancel');
  expect(mockModel.removeModel).not.toHaveBeenCalled();
  await answer('Remove');
  expect(mockModel.close.mock.invocationCallOrder[0]).toBeLessThan(mockModel.removeModel.mock.invocationCallOrder[0]);
  expect(screen.getByText(/Download model\.gguf/)).toBeTruthy();
  mockModel.addModel.mockRejectedValueOnce(new LedgerError('That is not the right file.'));
  await press('Add the AI model');
  expect(screen.getByRole('alert')).toHaveTextContent('That is not the right file.');
  mockModel.addModel.mockResolvedValueOnce(false);
  await press('Add the AI model');
  expect(screen.getByRole('button', { name: 'Add the AI model' })).toBeTruthy();
  mockModel.addModel.mockResolvedValueOnce(true);
  await press('Add the AI model');
  expect(screen.getByLabelText('Your question')).toBeTruthy();
});
