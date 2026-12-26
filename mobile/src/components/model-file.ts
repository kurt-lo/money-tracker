import { File, Paths } from 'expo-file-system';

import { fail } from '@/ledger/errors';

/** The only AI model that the app was tested with. See docs/ai-model.md. */
export const supportedModel = {
  name: 'Qwen3-1.7B-Q4_K_M.gguf',
  page: 'https://huggingface.co/lm-kit/qwen-3-1.7b-instruct-gguf/tree/main',
  size: 1282439360,
  md5: '8bf89824518ed391e461daf2d178d7b6',
};

/** The model that the owner added. It stays in the app's private storage and out of backups. */
export const modelFile = new File(Paths.document, 'question-model.gguf');
/** A model that is still being copied or checked. */
const newFile = new File(Paths.document, 'question-model.new');

// Reading the instructions takes far longer than a question, so the model's memory of them is kept.
// The text file says which instructions the memory is for, because they change with the labels.
export const memoryFile = new File(Paths.cache, 'question-memory.bin');
export const memoryTextFile = new File(Paths.cache, 'question-memory.txt');

const remove = (...files: File[]) => files.forEach((file) => file.exists && file.delete());

export const forgetInstructions = (): void => remove(memoryTextFile, memoryFile);

export const hasModel = (): boolean => modelFile.exists;

/**
 * Lets the owner pick the model and copies it into the app. Returns false if they cancel.
 * A model that is already there is only replaced after the new file was checked.
 */
export async function addModel(onStep: (step: string) => void): Promise<boolean> {
  const { result, canceled } = await File.pickFileAsync();
  if (canceled) return false;
  if (result.size !== supportedModel.size) {
    fail(`That is not the right file, or its download did not finish. Choose ${supportedModel.name}.`);
  }
  remove(newFile);
  if (Paths.availableDiskSpace < supportedModel.size * 1.1) {
    fail('There is not enough space on this phone. Free up 1.5 GB and try again.');
  }
  try {
    onStep('Copying the file…');
    await result.copy(newFile);
    onStep('Checking the file…');
    // Checking holds up the app for some seconds, so let the message appear first.
    await new Promise((resolve) => setTimeout(resolve, 100));
    if (newFile.md5 !== supportedModel.md5) fail('That file is damaged. Download it again.');
    remove(modelFile);
    forgetInstructions();
    // Moving changes the path of the file object, so use one that is not kept.
    await new File(newFile.uri).move(modelFile);
  } finally {
    remove(newFile);
  }
  return true;
}

export function removeModel(): void {
  forgetInstructions();
  remove(newFile, modelFile);
}
