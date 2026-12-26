import { addModel, hasModel, removeModel, supportedModel } from '@/components/model-file';

type Stored = { size: number; md5: string };
const mockFiles = new Map<string, Stored>();
const mockPhone = { free: 9e9, picked: null as Stored | null, copyFails: false };
jest.mock('expo-file-system', () => {
  class File {
    uri: string;
    constructor(...parts: string[]) { this.uri = parts.join('/'); }
    get exists() { return mockFiles.has(this.uri); }
    get size() { return mockFiles.get(this.uri)?.size ?? null; }
    get md5() { return mockFiles.get(this.uri)?.md5 ?? null; }
    delete() { mockFiles.delete(this.uri); }
    async copy(to: File) {
      mockFiles.set(to.uri, mockFiles.get(this.uri)!);
      if (mockPhone.copyFails) throw new Error('disk');
    }
    async move(to: File) {
      mockFiles.set(to.uri, mockFiles.get(this.uri)!);
      mockFiles.delete(this.uri);
      this.uri = to.uri;
    }
    static async pickFileAsync() {
      if (!mockPhone.picked) return { canceled: true, result: null };
      mockFiles.set('download', mockPhone.picked);
      return { canceled: false, result: new File('download') };
    }
  }
  return { File, Paths: { document: 'doc', cache: 'cache', get availableDiskSpace() { return mockPhone.free; } } };
});

const good: Stored = { size: supportedModel.size, md5: supportedModel.md5 };
const model = 'doc/question-model.gguf';
const memory = ['cache/question-memory.bin', 'cache/question-memory.txt'];
const add = () => addModel(() => {});
/** The files in the app, without the owner's own download. */
const inApp = () => [...mockFiles.keys()].filter((name) => name !== 'download');

beforeEach(() => {
  mockFiles.clear();
  Object.assign(mockPhone, { free: 9e9, picked: good, copyFails: false });
});

test('the right file is copied and checked, and the download is kept', async () => {
  const steps: string[] = [];
  expect(await addModel((step) => steps.push(step))).toBe(true);
  expect(steps).toEqual(['Copying the file…', 'Checking the file…']);
  expect(inApp()).toEqual([model]);
  expect(mockFiles.has('download')).toBe(true);
  expect(hasModel()).toBe(true);
});

test('it can be added, removed and added again', async () => {
  await add();
  memory.forEach((name) => mockFiles.set(name, good));
  removeModel();
  expect(inApp()).toEqual([]);
  await add();
  expect(inApp()).toEqual([model]);
  await add();
  expect(inApp()).toEqual([model]);
});

test('a wrong, incomplete or damaged file is refused and the working model stays', async () => {
  await add();
  memory.forEach((name) => mockFiles.set(name, good));
  const before = [...mockFiles].filter(([name]) => name !== 'download');
  mockPhone.picked = { size: 500, md5: 'x' };
  await expect(add()).rejects.toThrow('not the right file, or its download did not finish');
  mockPhone.picked = { size: supportedModel.size, md5: 'x' };
  await expect(add()).rejects.toThrow('damaged');
  Object.assign(mockPhone, { picked: good, copyFails: true });
  await expect(add()).rejects.toThrow('disk');
  Object.assign(mockPhone, { copyFails: false, free: 1e9 });
  await expect(add()).rejects.toThrow('not enough space');
  expect([...mockFiles].filter(([name]) => name !== 'download')).toEqual(before);
});

test('cancelling the picker changes nothing', async () => {
  mockPhone.picked = null;
  expect(await add()).toBe(false);
  expect(inApp()).toEqual([]);
});
