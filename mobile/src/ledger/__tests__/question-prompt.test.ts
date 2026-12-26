import { type ModelReply, readDate, understand } from '../question-prompt';

const labels = {
  income: ['Salary', 'Bonus', 'Freelance', 'Gift'],
  expense: ['Food', 'Fare', 'Bills', 'Health', 'Gift'],
};
const income = (words = '', label = ''): ModelReply => ({ ask: 'income', label, words });
const expense = (words = '', label = ''): ModelReply => ({ ask: 'expense', label, words });

test.each([
  ['saan napunta sweldo ko nung Nov 1?', 11, 1],
  ['yung sahod ko nung 15 november', 11, 15],
  ['sahod ko nung 15 ng nobyembre', 11, 15],
  ['mga sahod ko nung disyembre', 12, 0],
  ['saan napunta 13th month ko', 0, 0],
  ['may natira pa ba sa freelance ko nung dec 10?', 12, 10],
  ['salary ko nung May 30', 5, 30],
  ['may natira pa ba', 0, 0],
  ['decide for me', 0, 0],
])('reads the date in "%s"', (question, month, day) => {
  expect(readDate(question)).toEqual({ month, day });
});

test.each<[string, ModelReply, object]>([
  ['anong income ginamit ko sa pagkain', expense('pagkain'), { ask: 'expense', label: 'Food', words: '' }],
  ['saan napunta sahod ko', income('', 'Bonus'), { ask: 'income', label: 'Salary' }],
  // A label the owner made is found by its name.
  ['saan napunta lahat ng freelance ko', income(), { label: 'Freelance' }],
  // Only an income label is named, so the question cannot be about an expense.
  ['what did I spend my bonus on', expense('bonus', 'Gift'), { ask: 'income', label: 'Bonus', words: '' }],
  ['which salary paid for Netflix?', expense('Netflix'), { ask: 'expense', label: '', words: 'netflix' }],
  ['saan napunta yung gift', income('', 'Gift'), { ask: 'income', label: 'Gift' }],
  // Words that the model made up are dropped.
  ['ano pinambayad ko sa Meralco?', expense('Meralco constructor'), { words: 'meralco' }],
])('understands "%s"', (question, reply, expected) => {
  expect(understand(question, reply, labels)).toMatchObject(expected);
});

test('dates and very short words are not searched for', () => {
  expect(understand('saan napunta sweldo ko nung Nov 1?', income('Nov 1'), labels)).toMatchObject({ words: '' });
  expect(understand('lahat ng freelance ko', income('lahat ng ko'), labels)).toMatchObject({ words: 'lahat' });
});

test('telling the app to change something is unsupported, whatever the model says', () => {
  for (const text of ['add 200 expense for lunch', 'Palitan mo yung sweldo ko', 'please delete my Nov 1 salary']) {
    expect(understand(text, expense('lunch'), labels)).toEqual({ ask: 'unsupported' });
  }
  expect(understand('ano nabago sa bills', expense('', 'Bills'), labels)).toMatchObject({ label: 'Bills' });
});

test('an unsupported question stays unsupported', () => {
  expect(understand('delete my Nov 1 salary', { ask: 'unsupported' }, labels)).toEqual({ ask: 'unsupported' });
});
