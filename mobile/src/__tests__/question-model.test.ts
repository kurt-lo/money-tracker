import { openQuestionModel } from '@/components/question-model';

const mockFiles = new Map<string, string>();
jest.mock('expo-file-system', () => ({
  Paths: { document: 'doc', cache: 'cache' },
  File: class {
    uri: string;
    constructor(folder: string, name: string) { this.uri = `${folder}/${name}`; }
    get exists() { return mockFiles.has(this.uri); }
    textSync() { return mockFiles.get(this.uri); }
    write(text: string) { mockFiles.set(this.uri, text); }
    delete() { mockFiles.delete(this.uri); }
  },
}));

type Result = { text: string; interrupted: boolean };
const reply = '{"ask":"expense","label":"Food","words":""}';
const mockEngine = {
  completion: jest.fn<Promise<Result>, [{ messages: { content: string }[]; n_predict: number }]>(),
  stopCompletion: jest.fn(async () => {}),
  loadSession: jest.fn(async () => ({})),
  saveSession: jest.fn(async (path: string) => void mockFiles.set(path, 'memory')),
  release: jest.fn(async () => {}),
};
const mockInit = jest.fn(async () => mockEngine);
jest.mock('llama.rn', () => ({ initLlama: () => mockInit() }));

const labels = { income: ['Salary'], expense: ['Food'] };
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
/** The questions that reached the engine. The empty one is only for reading the instructions. */
const asked = () => mockEngine.completion.mock.calls.map(([p]) => p.messages[1].content);

beforeEach(() => {
  jest.clearAllMocks();
  mockFiles.clear();
  mockInit.mockImplementation(async () => mockEngine);
  mockEngine.completion.mockImplementation(async () => ({ text: reply, interrupted: false }));
});

test('reads the instructions once, and again only when a label changes', async () => {
  await openQuestionModel(labels).ask('saan galing pagkain');
  expect(asked()).toEqual(['', 'saan galing pagkain']);
  await openQuestionModel(labels).ask('second');
  expect(mockEngine.loadSession).toHaveBeenCalledTimes(1);
  expect(asked().slice(2)).toEqual(['second']);
  await openQuestionModel({ ...labels, income: ['Salary', 'Freelance'] }).ask('third');
  expect(asked().slice(3)).toEqual(['', 'third']);
});

test('gives the reply, or a message when it is not a whole reply', async () => {
  const model = openQuestionModel(labels);
  expect(await model.ask('pagkain')).toEqual({ ask: 'expense', label: 'Food', words: '' });
  mockEngine.completion.mockResolvedValueOnce({ text: '{"ask":"exp', interrupted: false });
  await expect(model.ask('cut off')).rejects.toThrow('could not finish');
  mockEngine.completion.mockRejectedValueOnce(new Error('native'));
  await expect(model.ask('broken')).rejects.toThrow('could not finish');
  expect(await model.ask('works again')).toMatchObject({ label: 'Food' });
});

test('a model that cannot load says so', async () => {
  mockInit.mockRejectedValueOnce(new Error('out of memory'));
  const model = openQuestionModel(labels);
  await expect(model.ask('pagkain')).rejects.toThrow('could not be loaded');
  await model.close();
  expect(mockEngine.release).not.toHaveBeenCalled();
});

test('cancelling while loading keeps loading, but the question is never asked', async () => {
  const model = openQuestionModel(labels);
  const answer = model.ask('cancelled');
  model.cancel();
  expect(await answer).toBeNull();
  await settle();
  expect(mockEngine.stopCompletion).not.toHaveBeenCalled();
  expect(asked()).toEqual(['']);
  expect(await model.ask('next')).toMatchObject({ label: 'Food' });
});

test('cancelling a running question stops the engine before the next one starts', async () => {
  const model = openQuestionModel(labels);
  await model.ask('first');
  let finish = (_: Result) => {};
  mockEngine.completion.mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
  const slow = model.ask('slow');
  await settle();
  model.cancel();
  expect(await slow).toBeNull();
  expect(mockEngine.stopCompletion).toHaveBeenCalledTimes(1);
  const next = model.ask('next');
  await settle();
  expect(asked().at(-1)).toBe('slow');
  finish({ text: '', interrupted: true });
  expect(await next).toMatchObject({ label: 'Food' });
});

test('closing while loading waits, then frees the memory', async () => {
  let loaded = () => {};
  mockInit.mockImplementationOnce(() => new Promise((resolve) => { loaded = () => resolve(mockEngine); }));
  const model = openQuestionModel(labels);
  const answer = model.ask('too late');
  await settle();
  const closed = model.close();
  expect(await answer).toBeNull();
  expect(mockEngine.release).not.toHaveBeenCalled();
  // The next one waits for this one, so two are never in memory together.
  const next = openQuestionModel(labels);
  await settle();
  expect(mockInit).toHaveBeenCalledTimes(1);
  loaded();
  await closed;
  expect(mockEngine.release).toHaveBeenCalledTimes(1);
  expect(await next.ask('next')).toMatchObject({ label: 'Food' });
  expect(asked()).not.toContain('too late');
});

test('closing before loading starts never loads it', async () => {
  await openQuestionModel(labels).close();
  await settle();
  expect(mockInit).not.toHaveBeenCalled();
});
